import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** Shorter photo hero for inner pages, with the reference's breadcrumb. */
export function PageHero({
  title,
  subtitle,
  image,
  alt,
  crumb,
}: {
  title: string;
  subtitle: string;
  image: StaticImageData;
  alt: string;
  crumb: string;
}) {
  return (
    <section className="relative isolate flex min-h-[54svh] items-end overflow-hidden bg-mocha text-ivory" data-tone="salmon">
      <Image src={image} alt={alt} fill priority sizes="100vw" placeholder="blur" className="-z-10 object-cover" />
      <div className="absolute inset-0 -z-10 bg-mocha/70" aria-hidden="true" />
      <div className="mx-auto w-full max-w-[1100px] px-6 pb-14 pt-32 sm:px-8 sm:pb-20">
        <nav aria-label="Fil d'Ariane">
          <ol className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em]">
            <li>
              <Link href="/" className="hover:text-salmon">
                Accueil
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current="page">{crumb}</li>
          </ol>
        </nav>
        <h1 className="mt-5 font-display text-[2.5rem] font-bold leading-[1.1] sm:text-[3.2rem]">{title}</h1>
        <p className="mt-4 max-w-[34ch] font-accent text-[1.3rem] leading-snug sm:text-[1.6rem]">{subtitle}</p>
      </div>
    </section>
  );
}
