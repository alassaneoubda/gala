"use client";

import type { AdminLiveSnapshot } from "@/app/api/admin/results/route";
import { RankingTable } from "@/components/admin/ranking-table";
import { formatDateTime, Panel, Stat } from "@/components/admin/ui";
import { useLiveSnapshot } from "@/components/admin/use-live-snapshot";

export function LiveVotes({ initial }: { initial: AdminLiveSnapshot }) {
  const { data, error } = useLiveSnapshot(initial);

  return (
    <>
      <div className="grid grid-cols-3 gap-3 sm:gap-4" aria-live="polite">
        <Stat label="Votes au total" value={data.total} accent />
        <Stat label="Par WhatsApp" value={data.byMethod.whatsapp} />
        <Stat label="Par code" value={data.byMethod.code} />
      </div>
      <Panel title="Classement">
        <RankingTable ranking={data.ranking} />
        <p className="mt-4 text-[13px]" aria-live="polite">
          {error ?? `Mis à jour : ${formatDateTime(data.generatedAt)}`} · {data.pendingIntents} en attente de message WhatsApp
        </p>
      </Panel>
    </>
  );
}
