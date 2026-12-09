import { formatParticipant } from "@/lib/format";
import { getAdmin } from "@/server/services/admin-auth";
import { audit } from "@/server/services/audit";
import { getResults, votesForExport } from "@/server/services/votes";

/** Neutralises spreadsheet formula injection and quotes every cell. */
function cell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

const row = (values: (string | number)[]) => values.map(cell).join(";");

/** The session cookie is SameSite=Strict, so another site cannot trigger this download. */
export async function GET() {
  const admin = await getAdmin();
  if (!admin) return new Response("Unauthorized", { status: 401 });

  const [results, votes] = await Promise.all([getResults(), votesForExport()]);
  const generated = new Date();
  const lines = [
    row(["Classement", "Participant", "Votes", "Part (%)"]),
    ...results.ranking.map((r) => row([r.rank, formatParticipant(r.participant), r.votes, (r.share * 100).toFixed(1)])),
    "",
    row(["Total des votes", results.total]),
    row(["Par WhatsApp", results.byMethod.whatsapp]),
    row(["Par code", results.byMethod.code]),
    row(["Export généré le", generated.toLocaleString("fr-FR", { timeZone: "Africa/Abidjan" })]),
    "",
    row(["Détail : heure du vote", "Participant", "Méthode"]),
    ...votes.map((v) =>
      row([
        v.createdAt.toLocaleString("fr-FR", { timeZone: "Africa/Abidjan" }),
        formatParticipant(v.participant),
        v.method === "WHATSAPP" ? "WhatsApp" : "Code",
      ]),
    ),
  ];

  await audit(admin.id, "votes.exported", { total: results.total });

  const stamp = generated.toISOString().slice(0, 16).replace(/[:T]/g, "-");
  // BOM so Excel opens the accents correctly; ";" is Excel's separator in French locales.
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="votes-gala-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
