"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { LogOut, RotateCcw, Trash2 } from "lucide-react";
import type { AdminSnapshot } from "@/app/api/admin/results/route";
import { formatParticipant } from "@/lib/config";
import { deleteReview, logout, resetVotes } from "./actions";

const POLL_MS = 3000;

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "Africa/Abidjan",
});

export function Dashboard() {
  const [data, setData] = useState<AdminSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [pending, startTransition] = useTransition();

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/results", { cache: "no-store" });
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
      setUpdatedAt(new Date());
      setError(null);
    } catch {
      setError("Connexion perdue, nouvelle tentative dans 3 secondes…");
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const id = setInterval(load, POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [load]);

  const max = data?.results[0]?.votes ?? 0;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-4">
        <h1 className="font-display text-4xl font-extrabold uppercase leading-[1.08]">Classement</h1>
        <form action={logout}>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-mocha/80 hover:text-mocha"
          >
            <LogOut className="size-4" strokeWidth={2.5} aria-hidden="true" />
            Quitter
          </button>
        </form>
      </div>

      <section className="rounded-3xl bg-mocha px-6 py-5 text-ivory">
        <p className="text-sm font-bold uppercase tracking-wider text-ivory/80">Total des votes</p>
        <p className="tabular mt-1 font-display text-6xl font-extrabold leading-none" aria-live="polite">
          {data ? data.total : "…"}
        </p>
        <p className="tabular mt-3 text-sm font-semibold text-ivory/75">
          {error ?? (updatedAt ? `En direct · mis à jour à ${timeFormat.format(updatedAt)}` : "Chargement…")}
        </p>
      </section>

      <section aria-labelledby="ranking-title" className="flex flex-col gap-3">
        <h2 id="ranking-title" className="sr-only">
          Votes par numéro
        </h2>
        {data && data.results.length === 0 && (
          <p className="rounded-2xl border-2 border-dashed border-mocha/30 px-5 py-8 text-center font-semibold">
            Aucun vote pour l&apos;instant.
          </p>
        )}
        <ol className="flex flex-col gap-2">
          {data?.results.map((row, index) => (
            <li
              key={row.participant}
              className={`relative overflow-hidden rounded-2xl ${index === 0 ? "bg-salmon/25" : "bg-beige"}`}
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 bg-mocha/10 transition-[width] duration-700 ease-out-expo"
                style={{ width: `${max ? (row.votes / max) * 100 : 0}%` }}
              />
              <div className="relative flex items-center gap-4 px-4 py-3">
                <span className="tabular w-7 text-right text-sm font-bold text-mocha/70">{index + 1}</span>
                <span className="tabular font-display text-2xl font-extrabold">
                  {formatParticipant(row.participant)}
                </span>
                <span className="tabular ml-auto text-lg font-extrabold">
                  {row.votes} vote{row.votes > 1 ? "s" : ""}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl border-2 border-mocha/25 p-5">
        <h2 className="font-display text-xl font-extrabold">Remise à zéro</h2>
        <p className="mt-1 text-sm font-semibold text-mocha/80">
          Efface tous les votes. À utiliser uniquement après les tests, avant le gala.
        </p>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!window.confirm("Effacer TOUS les votes ? Cette action est définitive.")) return;
            startTransition(async () => {
              await resetVotes();
              await load();
            });
          }}
          className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-mocha px-4 font-extrabold uppercase tracking-wide text-mocha hover:bg-beige disabled:opacity-60"
        >
          <RotateCcw className="size-5" strokeWidth={2.5} aria-hidden="true" />
          Remettre à zéro
        </button>
      </section>

      <section aria-labelledby="moderation-title" className="flex flex-col gap-3">
        <h2 id="moderation-title" className="font-display text-2xl font-extrabold">
          Avis à modérer
          <span className="tabular ml-2 font-sans text-base font-bold text-mocha/75">
            {data?.reviews.length ?? 0}
          </span>
        </h2>
        {data && data.reviews.length === 0 && (
          <p className="font-semibold text-mocha/80">Aucun avis publié.</p>
        )}
        <ul className="flex flex-col gap-2">
          {data?.reviews.map((review) => (
            <li key={review.id} className="flex items-start gap-3 rounded-2xl bg-beige px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-line break-words font-medium">{review.content}</p>
                <p className="tabular mt-1 text-xs font-bold text-mocha/70">
                  {timeFormat.format(new Date(review.createdAt))}
                </p>
              </div>
              <button
                type="button"
                disabled={pending}
                aria-label="Supprimer cet avis"
                onClick={() => {
                  if (!window.confirm("Supprimer cet avis ?")) return;
                  startTransition(async () => {
                    await deleteReview(review.id);
                    await load();
                  });
                }}
                className="grid size-11 shrink-0 place-items-center rounded-xl text-mocha hover:bg-salmon/25 disabled:opacity-60"
              >
                <Trash2 className="size-5" strokeWidth={2.25} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
