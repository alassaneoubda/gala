import { getAdmin } from "@/server/services/admin-auth";
import { reviewCounts } from "@/server/services/reviews";
import { getResults, type VoteResults } from "@/server/services/votes";

export type AdminLiveSnapshot = VoteResults & { reviews: { published: number; deleted: number } };

/** Polled by the admin dashboard. The session is checked on every call. */
export async function GET() {
  const admin = await getAdmin();
  if (!admin) return Response.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });

  const [results, reviews] = await Promise.all([getResults(), reviewCounts()]);
  const body: AdminLiveSnapshot = { ...results, reviews };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
