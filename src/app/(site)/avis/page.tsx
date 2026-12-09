import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHero } from "@/components/site/page-hero";
import { images } from "@/content/images";
import { getPublicSettings } from "@/server/services/settings";
import { listPublicReviews } from "@/server/services/reviews";
import { ReviewWall } from "./review-wall";

export const metadata: Metadata = {
  title: "Avis",
  description: "Laisse un avis anonyme sur le Gala des Adolescents et lis ceux des autres, en direct.",
};

export default function ReviewsPage() {
  return (
    <>
      <PageHero
        title="Vos avis"
        subtitle="Dis-nous tout, sans ton nom."
        image={images.table.src}
        alt={images.table.alt}
        crumb="Avis"
      />
      <section className="bg-ivory px-6 py-16 sm:px-8 lg:py-24" data-tone="salmon">
        <div className="mx-auto max-w-[1100px]">
          <Suspense fallback={<WallSkeleton />}>
            <LiveReviews />
          </Suspense>
        </div>
      </section>
    </>
  );
}

async function LiveReviews() {
  await connection();
  const [settings, reviews] = await Promise.all([getPublicSettings(), listPublicReviews()]);
  return <ReviewWall initial={reviews} open={settings.reviewsOpen} />;
}

function WallSkeleton() {
  return (
    <div className="grid gap-14 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-20" aria-busy="true" aria-label="Chargement des avis">
      <div className="h-[460px] bg-beige" />
      <div className="space-y-4">
        <div className="h-9 w-2/3 bg-beige" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse bg-beige motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}
