// Integration test of the vote rules against the real database.
// Usage: npm run test:votes   (wipes votes, intents and the test code batch; never run it during the event)
import assert from "node:assert/strict";
import { prisma } from "@/server/db/prisma";
import { getSettings, saveSettings } from "@/server/services/settings";
import {
  confirmFromWhatsapp,
  createWhatsappIntent,
  generateCodes,
  getIntentStatus,
  getResults,
  parseReference,
  resetVotes,
  voteWithCode,
} from "@/server/services/votes";

const BATCH = "test-auto";
const original = await getSettings();
let failures = 0;

async function step(name: string, fn: () => Promise<void>) {
  const t = Date.now();
  try {
    await fn();
    console.log(`✔ ${name} (${Date.now() - t} ms)`);
  } catch (error) {
    failures++;
    console.log(`✘ ${name}\n  ${(error as Error).message}`);
  }
}

const phone = (i: number) => `22507${String(10_000_000 + i).slice(-8)}`;

try {
  await resetVotes();
  await saveSettings({ voteOpen: true, voteMode: "BOTH", maxParticipants: 30, galaWhatsappNumber: "2250700000000" });

  await step("référence lue dans le message pré-rempli ou tapé à la main", async () => {
    assert.equal(parseReference("VOTE N°07 · réf K7M4Q2"), "K7M4Q2");
    assert.equal(parseReference("vote 7 ref: k7m4q2"), "K7M4Q2");
    assert.equal(parseReference("k7m4q2"), "K7M4Q2");
    assert.equal(parseReference("bonjour"), null);
  });

  await step("numéro de participant hors plage refusé", async () => {
    const r = await createWhatsappIntent(31, "tok-x");
    assert.deepEqual(r, { ok: false, error: "participant" });
  });

  await step("40 téléphones différents votent en même temps → 40 votes", async () => {
    const intents = await Promise.all(
      Array.from({ length: 40 }, (_, i) => createWhatsappIntent((i % 5) + 1, `tok-${i}`)),
    );
    const outcomes = await Promise.all(
      intents.map((it, i) => {
        assert.ok(it.ok);
        return confirmFromWhatsapp(phone(i), it.message, `wamid.multi.${i}`);
      }),
    );
    assert.equal(outcomes.filter((o) => o.kind === "confirmed").length, 40);
    assert.equal((await getResults()).total, 40);
  });

  await step("le navigateur voit son vote confirmé, un autre navigateur ne voit rien", async () => {
    const it = await createWhatsappIntent(3, "tok-status");
    assert.ok(it.ok);
    assert.equal((await getIntentStatus(it.intentId, "tok-status"))?.status, "PENDING");
    await confirmFromWhatsapp(phone(500), it.message, "wamid.status");
    assert.equal((await getIntentStatus(it.intentId, "tok-status"))?.status, "CONFIRMED");
    assert.equal(await getIntentStatus(it.intentId, "tok-autre"), null);
  });

  await step("le même téléphone envoie 15 votes simultanés → 1 seul compté", async () => {
    const intents = await Promise.all(Array.from({ length: 15 }, (_, i) => createWhatsappIntent(9, `tok-dup-${i}`)));
    const outcomes = await Promise.all(
      intents.map((it, i) => {
        assert.ok(it.ok);
        return confirmFromWhatsapp(phone(999), it.message, `wamid.dup.${i}`);
      }),
    );
    assert.equal(outcomes.filter((o) => o.kind === "confirmed").length, 1);
    assert.equal(outcomes.filter((o) => o.kind === "duplicate").length, 14);
  });

  await step("webhook rejoué par Meta (même message) → ignoré", async () => {
    const it = await createWhatsappIntent(4, "tok-replay");
    assert.ok(it.ok);
    const first = await confirmFromWhatsapp(phone(700), it.message, "wamid.replay");
    const second = await confirmFromWhatsapp(phone(700), it.message, "wamid.replay");
    assert.equal(first.kind, "confirmed");
    assert.equal(second.kind, "already_processed");
  });

  await step("référence expirée refusée", async () => {
    const it = await createWhatsappIntent(2, "tok-exp");
    assert.ok(it.ok);
    await prisma.voteIntent.update({ where: { id: it.intentId }, data: { expiresAt: new Date(Date.now() - 1000) } });
    assert.equal((await confirmFromWhatsapp(phone(800), it.message, "wamid.exp")).kind, "expired");
  });

  await step("un code utilisé 15 fois en même temps → 1 seul vote", async () => {
    const [code] = await generateCodes(3, BATCH);
    const results = await Promise.all(Array.from({ length: 15 }, () => voteWithCode(6, code)));
    assert.equal(results.filter((r) => r.ok).length, 1);
    assert.ok(results.filter((r) => !r.ok).every((r) => !r.ok && r.error === "used_code"));
  });

  await step("code inconnu refusé, saisie en minuscules sans tiret acceptée", async () => {
    assert.deepEqual(await voteWithCode(6, "AAAA-AAAA"), { ok: false, error: "invalid_code" });
    const [code] = await generateCodes(1, BATCH);
    assert.ok((await voteWithCode(6, code.replace("-", "").toLowerCase())).ok);
  });

  await step("vote fermé → refusé, y compris pour une référence déjà émise", async () => {
    const it = await createWhatsappIntent(1, "tok-closed");
    assert.ok(it.ok);
    await saveSettings({ voteOpen: false });
    assert.equal((await confirmFromWhatsapp(phone(900), it.message, "wamid.closed")).kind, "closed");
    assert.deepEqual(await createWhatsappIntent(1, "tok-closed-2"), { ok: false, error: "closed" });
    await saveSettings({ voteOpen: true });
  });

  await step("classement calculé depuis la base, ex æquo au même rang", async () => {
    const r = await getResults();
    assert.equal(r.total, 40 + 1 + 1 + 1 + 1 + 1);
    assert.equal(r.byMethod.code, 2);
    const sum = r.ranking.reduce((s, row) => s + row.votes, 0);
    assert.equal(sum, r.total);
    for (let i = 1; i < r.ranking.length; i++) {
      if (r.ranking[i].votes === r.ranking[i - 1].votes) assert.equal(r.ranking[i].rank, r.ranking[i - 1].rank);
    }
  });

  await step("réinitialisation : tout est remis à zéro, les codes redeviennent utilisables", async () => {
    const { deletedVotes } = await resetVotes();
    assert.ok(deletedVotes > 0);
    assert.equal((await getResults()).total, 0);
    assert.equal(await prisma.voterCode.count({ where: { batch: BATCH, usedAt: { not: null } } }), 0);
  });
} finally {
  await resetVotes();
  await prisma.voterCode.deleteMany({ where: { batch: BATCH } });
  const { id: _id, updatedAt: _u, ...restore } = original;
  await saveSettings(restore);
  await prisma.$disconnect();
}

console.log(failures ? `\n${failures} test(s) en échec` : "\nTous les tests de vote passent.");
process.exitCode = failures ? 1 : 0;
