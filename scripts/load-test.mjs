// Usage: node --env-file=.env.local scripts/load-test.mjs [concurrency]
// Simulates N people voting at the same moment, then removes the test votes.
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const n = Number(process.argv[2] ?? 200);
const ids = Array.from({ length: n }, () => randomUUID());

await sql`SELECT 1`;

const started = performance.now();
const results = await Promise.allSettled(
  ids.map((id, i) => {
    const t0 = performance.now();
    return sql`
      INSERT INTO votes (voter_id, participant) VALUES (${id}, ${(i % 20) + 1})
      ON CONFLICT (voter_id) DO NOTHING RETURNING participant
    `.then(() => performance.now() - t0);
  }),
);
const total = performance.now() - started;

const durations = results.filter((r) => r.status === "fulfilled").map((r) => r.value).sort((a, b) => a - b);
const failures = results.filter((r) => r.status === "rejected");
const pct = (p) => Math.round(durations[Math.min(durations.length - 1, Math.floor(p * durations.length))]);

const [{ count }] = await sql`SELECT count(*)::int AS count FROM votes WHERE voter_id = ANY(${ids})`;
const dup = await sql`
  INSERT INTO votes (voter_id, participant) VALUES (${ids[0]}, 1)
  ON CONFLICT (voter_id) DO NOTHING RETURNING participant
`;

await sql`DELETE FROM votes WHERE voter_id = ANY(${ids})`;

console.log({
  concurrency: n,
  totalMs: Math.round(total),
  p50: pct(0.5),
  p95: pct(0.95),
  max: pct(1),
  failures: failures.length,
  firstFailure: failures[0]?.reason?.message,
  cause: String(failures[0]?.reason?.sourceError?.cause ?? failures[0]?.reason?.cause ?? ""),
  stored: count,
  duplicateRejected: dup.length === 0,
});
