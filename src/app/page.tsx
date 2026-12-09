import Link from "next/link";
import { MessageCircleHeart, Vote } from "lucide-react";
import { Ornament } from "@/components/ornament";
import { WhatsAppButton } from "@/components/whatsapp-button";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="flex flex-col items-center pb-10 pt-6 text-center">
        <h1 className="font-display text-[clamp(2.25rem,9.6vw,3.6rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.01em] text-balance">
          Gala des
          <br />
          Adolescents
        </h1>
        <Ornament className="mt-6" />
        <p className="mt-5 font-display text-xl font-semibold italic leading-snug text-balance sm:text-2xl">
          Adolescent, Visionnaire et Responsable
        </p>

        <dl className="mt-8 grid w-full grid-cols-2 overflow-hidden rounded-2xl bg-beige text-left">
          <div className="border-b border-r border-mocha/15 px-4 py-3">
            <dt className="text-xs font-bold uppercase tracking-wider text-mocha/75">Dates</dt>
            <dd className="mt-0.5 text-base font-bold">24–25 décembre</dd>
          </div>
          <div className="border-b border-mocha/15 px-4 py-3">
            <dt className="text-xs font-bold uppercase tracking-wider text-mocha/75">Horaires</dt>
            <dd className="tabular mt-0.5 text-base font-bold">20h00 – 06h00</dd>
          </div>
          <div className="col-span-2 px-4 py-3">
            <dt className="text-xs font-bold uppercase tracking-wider text-mocha/75">Lieu</dt>
            <dd className="mt-0.5 text-base font-bold">Salle Royale de Grand-Bassam</dd>
          </div>
        </dl>
      </section>

      <nav aria-label="Actions" className="flex flex-col gap-4">
        <Link
          href="/voter"
          className="btn-salmon flex min-h-24 items-center justify-center gap-3 rounded-2xl px-5 text-xl font-extrabold uppercase tracking-wide"
        >
          <Vote className="size-7 shrink-0" strokeWidth={2.25} aria-hidden="true" />
          Voter pour le défilé
        </Link>
        <Link
          href="/avis"
          className="flex min-h-20 flex-col items-center justify-center rounded-2xl border-2 border-mocha bg-beige px-5 py-3 text-mocha transition-transform duration-150 ease-out-expo active:scale-[0.99]"
        >
          <span className="flex items-center gap-3 text-lg font-extrabold uppercase tracking-wide">
            <MessageCircleHeart className="size-6 shrink-0" strokeWidth={2.25} aria-hidden="true" />
            Donner mon avis
          </span>
          <span className="text-sm font-semibold text-mocha/80">Anonyme, sans ton nom</span>
        </Link>
        <WhatsAppButton />
      </nav>
    </div>
  );
}
