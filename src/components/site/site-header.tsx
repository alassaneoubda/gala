"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { WhatsAppLink } from "@/components/site/whatsapp-link";

export const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/#le-gala", label: "Le Gala" },
  { href: "/voter", label: "Voter" },
  { href: "/avis", label: "Avis" },
  { href: "/#infos", label: "Infos" },
] as const;

type Tone = "salmon" | "mocha";

export function SiteHeader({ title, whatsappUrl }: { title: string; whatsappUrl: string }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [tone, setTone] = useState<Tone>("salmon");
  const progressRef = useRef<HTMLSpanElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(y > 40);
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;

      // The bar takes the tone of the section currently under the header.
      const probe = 70;
      let current: Tone = "salmon";
      for (const el of document.querySelectorAll<HTMLElement>("[data-tone]")) {
        const r = el.getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) current = el.dataset.tone as Tone;
      }
      setTone(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : !href.includes("#") && pathname.startsWith(href));
  const solid = scrolled;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color,height] duration-500 ease-(--ease-out-expo) ${
        solid ? "h-14 bg-ivory text-mocha shadow-header" : "h-[72px] bg-transparent text-ivory"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1300px] items-center justify-between gap-6 px-5 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-display text-[1.15rem] font-bold leading-none sm:text-[1.3rem]"
          aria-label={`${title}, accueil`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG, no optimisation needed */}
          <img src="/logo.svg" alt="" width={34} height={34} className="size-8 shrink-0 sm:size-[34px]" />
          {title}
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-8 lg:flex">
          <ul className="flex items-center gap-7">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="relative py-2 text-[13px] font-bold uppercase tracking-[0.08em] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-salmon after:transition-transform after:duration-300 hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <WhatsAppLink url={whatsappUrl} variant="nav" label="Photos & vidéos" />
        </nav>

        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className="-mr-2 grid size-12 place-items-center lg:hidden"
          aria-label="Ouvrir le menu"
          aria-haspopup="dialog"
        >
          <Menu className="size-7" strokeWidth={1.75} />
        </button>
      </div>

      <span className="absolute inset-x-0 bottom-0 h-[3px] overflow-hidden" aria-hidden="true">
        <span
          ref={progressRef}
          className={`block h-full origin-left scale-x-0 transition-colors duration-500 ${tone === "mocha" ? "bg-mocha" : "bg-salmon"} ${
            solid ? "opacity-100" : "opacity-0"
          }`}
        />
      </span>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(86vw,380px)] max-w-none bg-mocha p-0 text-ivory backdrop:bg-mocha/60 open:flex open:flex-col"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="flex h-[72px] items-center justify-between px-6">
          <span className="font-display text-lg font-bold">{title}</span>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="-mr-2 grid size-12 place-items-center"
            aria-label="Fermer le menu"
            autoFocus
          >
            <X className="size-7" strokeWidth={1.75} />
          </button>
        </div>
        <nav aria-label="Navigation mobile" className="flex flex-1 flex-col justify-between px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6">
          <ul className="space-y-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => dialogRef.current?.close()}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="block border-b border-ivory/15 py-4 font-display text-[1.75rem] leading-tight aria-[current=page]:text-salmon"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <WhatsAppLink url={whatsappUrl} variant="solid" className="mt-10 w-full" />
        </nav>
      </dialog>
    </header>
  );
}
