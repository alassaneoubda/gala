import { connection } from "next/server";
import { listPublicReviews } from "@/server/services/reviews";

/**
 * Polled by every open "Avis" page. A short CDN cache absorbs the crowd:
 * 200 open phones cost the database about one query every 5 seconds.
 */
export async function GET() {
  await connection();
  const reviews = await listPublicReviews();
  return Response.json(
    { reviews },
    { headers: { "Cache-Control": "public, s-maxage=5, stale-while-revalidate=10" } },
  );
}
