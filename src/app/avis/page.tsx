import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { BackLink } from "@/components/back-link";
import { REVIEW_MAX_LENGTH } from "@/lib/config";
import { db } from "@/lib/db";
import { AutoRefresh } from "./auto-refresh";
import { ReviewForm } from "./review-form";

export const metadata: Metadata = { title: "Donner mon avis — Gala des Adolescents" };

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Abidjan",
});

async function ReviewList() {
  await connection();
  const rows = await db()`
    SELECT id, content, created_at FROM reviews ORDER BY created_at DESC LIMIT 100
  `;
  const reviews = rows.map((r) => ({
    id: Number(r.id),
    content: String(r.content),
    time: timeFormat.format(new Date(r.created_at)),
  }));

  return (
    <>
      <h2 id="reviews-title" className="font-display text-2xl font-extrabold">
        Les avis du gala
        <span className="tabular ml-2 font-sans text-base font-bold text-mocha/75">{reviews.length}</span>
      </h2>
      {reviews.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-mocha/30 px-5 py-8 text-center text-base font-semibold">
          Aucun avis pour l&apos;instant. Sois le premier à écrire le tien.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {reviews.map((review) => (
            <li key={review.id} className="rounded-2xl bg-beige px-5 py-4">
              <p className="whitespace-pre-line break-words text-lg font-medium leading-relaxed">
                {review.content}
              </p>
              <p className="tabular mt-2 text-sm font-bold text-mocha/70">{review.time}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ReviewListSkeleton() {
  return (
    <>
      <h2 id="reviews-title" className="font-display text-2xl font-extrabold">
        Les avis du gala
      </h2>
      <div aria-hidden="true" className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-beige" />
        ))}
      </div>
    </>
  );
}

export default function ReviewsPage() {
  return (
    <div className="flex flex-col gap-6">
      <BackLink />
      <div>
        <h1 className="font-display text-4xl font-extrabold uppercase leading-[1.08] tracking-[-0.01em] sm:text-5xl">
          Ton avis
        </h1>
        <p className="mt-3 text-lg font-semibold">Anonyme : ton nom n&apos;apparaît nulle part.</p>
      </div>

      <ReviewForm maxLength={REVIEW_MAX_LENGTH} />

      <section aria-labelledby="reviews-title" className="mt-4 flex flex-col gap-4">
        <Suspense fallback={<ReviewListSkeleton />}>
          <ReviewList />
        </Suspense>
      </section>
      <AutoRefresh seconds={20} />
    </div>
  );
}
