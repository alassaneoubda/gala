import { db } from "@/lib/db";
import { isAdmin } from "@/lib/session";

export type AdminSnapshot = {
  total: number;
  results: { participant: number; votes: number }[];
  reviews: { id: number; content: string; createdAt: string }[];
};

export async function GET() {
  if (!(await isAdmin())) {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }

  const sql = db();
  const [results, reviews] = await Promise.all([
    sql`
      SELECT participant, count(*)::int AS votes
      FROM votes
      GROUP BY participant
      ORDER BY votes DESC, participant ASC
    `,
    sql`
      SELECT id, content, created_at
      FROM reviews
      ORDER BY created_at DESC
      LIMIT 200
    `,
  ]);

  const snapshot: AdminSnapshot = {
    total: results.reduce((sum, r) => sum + Number(r.votes), 0),
    results: results.map((r) => ({ participant: Number(r.participant), votes: Number(r.votes) })),
    reviews: reviews.map((r) => ({
      id: Number(r.id),
      content: String(r.content),
      createdAt: new Date(r.created_at).toISOString(),
    })),
  };

  return Response.json(snapshot, { headers: { "Cache-Control": "no-store" } });
}
