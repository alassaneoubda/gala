"use client";

import Link from "next/link";
import { ArrowRight, CircleAlert } from "lucide-react";
import type { AdminLiveSnapshot } from "@/app/api/admin/results/route";
import { ActionButton } from "@/components/admin/action-button";
import { RankingTable } from "@/components/admin/ranking-table";
import { formatDateTime, Panel, Stat } from "@/components/admin/ui";
import { useLiveSnapshot } from "@/components/admin/use-live-snapshot";
import { setVoteOpenAction } from "../actions";

const MODE_LABEL = { WHATSAPP: "WhatsApp", CODE: "Codes", BOTH: "WhatsApp et codes" } as const;

export function LiveDashboard({
  initial,
  voteOpen,
  voteMode,
  reviewsOpen,
  maxParticipants,
  warnings,
}: {
  initial: AdminLiveSnapshot;
  voteOpen: boolean;
  voteMode: keyof typeof MODE_LABEL;
  reviewsOpen: boolean;
  maxParticipants: number;
  warnings: string[];
}) {
  const { data, error } = useLiveSnapshot(initial);

  return (
    <div className="space-y-6">
      {warnings.length ? (
        <ul className="space-y-2">
          {warnings.map((w) => (
            <li key={w} className="flex items-start gap-3 border-l-4 border-salmon bg-beige px-4 py-3 text-[14px] leading-relaxed">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-salmon" aria-hidden="true" />
              {w}
            </li>
          ))}
        </ul>
      ) : null}

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="flex items-center gap-2.5 font-display text-[1.5rem]">
              <span className={`block size-3 rounded-full ${voteOpen ? "pulse-dot bg-salmon" : "bg-mocha/40"}`} aria-hidden="true" />
              Vote {voteOpen ? "ouvert" : "fermé"}
            </p>
            <p className="mt-1 text-[14px]">
              Mode : {MODE_LABEL[voteMode]} · {maxParticipants} participants · Avis {reviewsOpen ? "ouverts" : "fermés"}
            </p>
          </div>
          <ActionButton
            run={() => setVoteOpenAction(!voteOpen)}
            confirm={voteOpen ? "Fermer le vote ?" : "Ouvrir le vote ?"}
            variant={voteOpen ? "outline" : "primary"}
          >
            {voteOpen ? "Fermer le vote" : "Ouvrir le vote"}
          </ActionButton>
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-live="polite">
        <Stat label="Votes au total" value={data.total} accent hint={`WhatsApp ${data.byMethod.whatsapp} · Codes ${data.byMethod.code}`} />
        <Stat label="Votants uniques" value={data.total} hint="Un votant = un vote (un numéro WhatsApp ou un code)." />
        <Stat label="Avis publiés" value={data.reviews.published} />
        <Stat label="Avis supprimés" value={data.reviews.deleted} />
      </div>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
        <span>
          {data.pendingIntents} vote{data.pendingIntents > 1 ? "s" : ""} WhatsApp en attente de message
        </span>
        <span aria-live="polite">{error ?? `Mis à jour : ${formatDateTime(data.generatedAt)}`}</span>
      </p>

      <Panel title="Classement (5 premiers)">
        <RankingTable ranking={data.ranking} limit={5} />
        <Link
          href="/admin/votes"
          className="mt-5 inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold underline decoration-salmon decoration-2 underline-offset-4"
        >
          Classement complet, export et remise à zéro
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Panel>
    </div>
  );
}
