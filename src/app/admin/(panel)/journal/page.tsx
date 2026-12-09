import type { Metadata } from "next";
import { formatDateTime, PageTitle } from "@/components/admin/ui";
import { formatParticipant } from "@/lib/format";
import { requireAdminPage } from "@/server/services/admin-auth";
import { AUDIT_LABELS, listAudit } from "@/server/services/audit";

export const metadata: Metadata = { title: "Journal" };
export const instant = false;

const FIELD_LABELS: Record<string, string> = {
  eventTitle: "nom",
  theme: "thème",
  dates: "dates",
  hours: "horaires",
  venue: "lieu",
  whatsappChannelUrl: "lien chaîne WhatsApp",
  galaWhatsappNumber: "numéro WhatsApp",
  maxParticipants: "participants",
  voteOpen: "vote ouvert",
  voteMode: "mode de vote",
  reviewsOpen: "avis ouverts",
};

function show(value: unknown): string {
  if (value === true) return "oui";
  if (value === false) return "non";
  if (value === "" || value === null || value === undefined) return "vide";
  return String(value);
}

/** Human summary of the JSON details; values are rendered as text, never as markup. */
function summary(action: string, details: unknown): string | null {
  if (!details || typeof details !== "object") return null;
  const d = details as Record<string, unknown>;
  switch (action) {
    case "settings.updated":
      return Object.entries(d)
        .map(([k, change]) => {
          const c = change as { from?: unknown; to?: unknown };
          return `${FIELD_LABELS[k] ?? k} : ${show(c.from)} → ${show(c.to)}`;
        })
        .join(" · ");
    case "votes.reset": {
      const ranking = (d.ranking as { rank: number; participant: number; votes: number }[] | undefined) ?? [];
      const top = ranking.slice(0, 3).map((r) => `${r.rank}. ${formatParticipant(r.participant)} (${r.votes})`).join(", ");
      return `${show(d.deletedVotes)} votes supprimés${top ? ` · podium : ${top}` : ""}`;
    }
    case "votes.exported":
      return `${show(d.total)} votes`;
    case "codes.generated":
      return `lot « ${show(d.batch)} » · ${show(d.count)} codes`;
    case "codes.revoked":
      return `lot « ${show(d.batch)} » · ${show(d.count)} codes`;
    case "review.deleted":
      return d.reason ? `motif : ${show(d.reason)}` : null;
    case "admin.login_failed":
      return `identifiant : ${show(d.username)}`;
    default:
      return null;
  }
}

export default async function JournalPage() {
  await requireAdminPage();
  const entries = await listAudit(200);

  return (
    <>
      <PageTitle title="Journal" lead="Les 200 dernières actions d'administration. Les adresses IP ne sont conservées que sous forme d'empreinte." />
      {entries.length === 0 ? (
        <p className="border-2 border-dashed border-mocha/25 px-5 py-12 text-center text-[15px]">Aucune action enregistrée.</p>
      ) : (
        <ol className="divide-y divide-mocha/10 bg-beige">
          {entries.map((e) => {
            const detail = summary(e.action, e.details);
            const failed = e.action === "admin.login_failed";
            return (
              <li key={e.id} className="grid gap-1 px-5 py-4 sm:grid-cols-[170px_1fr] sm:gap-6">
                <time dateTime={e.createdAt.toISOString()} className="text-[13px] tabular">
                  {formatDateTime(e.createdAt)}
                </time>
                <div>
                  <p className="text-[15px]">
                    <span className={`font-semibold ${failed ? "text-salmon" : ""}`}>{AUDIT_LABELS[e.action] ?? e.action}</span>
                    {e.admin ? <span> · {e.admin.username}</span> : null}
                  </p>
                  {detail ? <p className="mt-0.5 text-[13px] [overflow-wrap:anywhere]">{detail}</p> : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
