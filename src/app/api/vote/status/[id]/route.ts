import { readVisitorToken } from "@/server/security/visitor";
import { uuidSchema } from "@/server/validation";
import { getIntentStatus } from "@/server/services/votes";

const noStore = { "Cache-Control": "no-store" };

export async function GET(_request: Request, ctx: RouteContext<"/api/vote/status/[id]">) {
  const { id } = await ctx.params;
  if (!uuidSchema.safeParse(id).success) return Response.json({ error: "not_found" }, { status: 404, headers: noStore });

  const token = await readVisitorToken();
  const status = token ? await getIntentStatus(id, token) : null;
  if (!status) return Response.json({ error: "not_found" }, { status: 404, headers: noStore });
  return Response.json(status, { headers: noStore });
}
