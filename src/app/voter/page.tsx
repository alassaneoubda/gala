import type { Metadata } from "next";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { db } from "@/lib/db";
import { MAX_PARTICIPANTS } from "@/lib/config";
import { readVisitorId } from "@/lib/session";
import { VoteForm } from "./vote-form";

export const metadata: Metadata = { title: "Voter pour le défilé — Gala des Adolescents" };

async function hasAlreadyVoted() {
  const visitorId = await readVisitorId();
  if (!visitorId) return false;
  try {
    const rows = await db()`SELECT 1 FROM votes WHERE voter_id = ${visitorId} LIMIT 1`;
    return rows.length > 0;
  } catch {
    return false;
  }
}

async function VoteSection() {
  const alreadyVoted = await hasAlreadyVoted();
  return <VoteForm alreadyVoted={alreadyVoted} max={MAX_PARTICIPANTS} />;
}

export default function VotePage() {
  return (
    <div className="flex flex-col gap-6">
      <BackLink />
      <h1 className="font-display text-4xl font-extrabold uppercase leading-[1.08] tracking-[-0.01em] sm:text-5xl">
        Vote pour le défilé
      </h1>
      <Suspense fallback={<div aria-hidden="true" className="h-[27rem] animate-pulse rounded-3xl bg-beige" />}>
        <VoteSection />
      </Suspense>
    </div>
  );
}
