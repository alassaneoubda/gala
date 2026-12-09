import type { Metadata } from "next";
import { Download } from "lucide-react";
import { PageTitle, Panel } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/services/admin-auth";
import { reviewCounts } from "@/server/services/reviews";
import { getResults } from "@/server/services/votes";
import { LiveVotes } from "./live-votes";
import { ResetPanel } from "./reset-panel";

export const metadata: Metadata = { title: "Votes" };
export const instant = false;

export default async function VotesPage() {
  await requireAdminPage();
  const [results, reviews] = await Promise.all([getResults(), reviewCounts()]);

  return (
    <>
      <PageTitle
        title="Votes"
        lead="Classement en direct, mis à jour toutes les 4 secondes. Les ex æquo partagent le même rang."
        actions={
          <a
            href="/api/admin/export"
            download
            className="btn-salmon inline-flex min-h-12 items-center gap-2 px-5 text-[13px] font-bold uppercase tracking-[0.08em]"
          >
            <Download className="size-4" aria-hidden="true" />
            Exporter (CSV)
          </a>
        }
      />
      <div className="space-y-6">
        <LiveVotes initial={{ ...results, reviews }} />
        <Panel title="Remettre les votes à zéro">
          <ResetPanel />
        </Panel>
      </div>
    </>
  );
}
