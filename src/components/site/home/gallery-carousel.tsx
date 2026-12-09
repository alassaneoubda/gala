"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Photo } from "@/content/images";

/** Centred slides with the neighbours peeking in, dash pagination (reference gallery). */
export function GalleryCarousel({ photos }: { photos: Photo[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      { root: track, threshold: 0.6 },
    );
    track.querySelectorAll("li").forEach((li) => observer.observe(li));
    return () => observer.disconnect();
  }, []);

  const goTo = useCallback((index: number) => {
    const track = trackRef.current;
    const slide = track?.children[(index + photos.length) % photos.length] as HTMLElement | undefined;
    if (!track || !slide) return;
    track.scrollTo({ left: slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2, behavior: "smooth" });
  }, [photos.length]);

  return (
    <div className="relative" role="region" aria-roledescription="carrousel" aria-label="Galerie d'illustration">
      <ul
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-[11vw] pb-2 [scrollbar-width:none] sm:gap-6 sm:px-[24vw] [&::-webkit-scrollbar]:hidden"
        tabIndex={0}
        aria-label="Photos, faire défiler horizontalement"
      >
        {photos.map((photo, i) => (
          <li
            key={photo.alt}
            data-index={i}
            aria-roledescription="diapositive"
            aria-label={`${i + 1} sur ${photos.length}`}
            className={`relative aspect-[4/5] w-[78vw] shrink-0 snap-center overflow-hidden transition-[opacity,transform] duration-700 ease-(--ease-out-expo) sm:aspect-[3/2] sm:w-[52vw] ${
              i === active ? "opacity-100" : "scale-[0.94] opacity-60"
            }`}
          >
            <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 640px) 52vw, 78vw" placeholder="blur" className="object-cover" />
          </li>
        ))}
      </ul>

      <div className="mt-8 flex items-center justify-center gap-6">
        <button
          type="button"
          onClick={() => goTo(active - 1)}
          className="grid size-12 place-items-center border-2 border-ivory text-ivory transition-colors hover:bg-ivory hover:text-salmon"
          aria-label="Photo précédente"
        >
          <ChevronLeft className="size-5" />
        </button>
        <ol className="flex items-center gap-2" aria-label="Choisir une photo">
          {photos.map((photo, i) => (
            <li key={photo.alt}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Afficher la photo ${i + 1}`}
                aria-current={i === active ? "true" : undefined}
                className="grid h-8 place-items-center"
              >
                <span className={`block h-[3px] bg-ivory transition-all duration-500 ${i === active ? "w-10" : "w-4 opacity-50"}`} />
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => goTo(active + 1)}
          className="grid size-12 place-items-center border-2 border-ivory text-ivory transition-colors hover:bg-ivory hover:text-salmon"
          aria-label="Photo suivante"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}
