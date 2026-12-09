import Image from "next/image";
import type { ReactNode } from "react";
import type { Photo } from "@/content/images";

/**
 * 50/50 row: text panel on beige, photo framed on a solid colour field.
 * Sides alternate; on phones the text comes first, then the photo.
 */
export function ZigzagRow({
  id,
  title,
  lead,
  children,
  photo,
  field,
  reverse = false,
  action,
}: {
  id?: string;
  title: string;
  lead: string;
  children: ReactNode;
  photo: Photo;
  field: "mocha" | "salmon";
  reverse?: boolean;
  action?: ReactNode;
}) {
  return (
    <section id={id} className="grid lg:min-h-[640px] lg:grid-cols-2" data-tone={field === "mocha" ? "salmon" : "mocha"} aria-labelledby={id ? `${id}-titre` : undefined}>
      <div className={`flex items-center bg-beige px-6 py-16 sm:px-12 lg:px-[8%] lg:py-24 ${reverse ? "lg:order-2" : ""}`}>
        <div data-reveal className="max-w-[540px]">
          <h2 id={id ? `${id}-titre` : undefined} className="font-display text-[2.25rem] leading-[1.2] text-mocha sm:text-[2.5rem] sm:leading-[1.25]">
            {title}
          </h2>
          <span className="divider" aria-hidden="true" />
          <p className="mt-5 font-accent text-[1.25rem] leading-snug text-mocha sm:text-[1.4rem]">{lead}</p>
          <div className="mt-5 space-y-4 text-[15px] leading-[1.75] text-mocha sm:text-justify sm:hyphens-auto">{children}</div>
          {action ? <div className="mt-9">{action}</div> : null}
        </div>
      </div>
      <div className={`flex items-center justify-center px-6 py-12 sm:px-12 lg:p-[7%] ${field === "mocha" ? "bg-mocha" : "bg-salmon"}`}>
        <div data-reveal style={{ ["--reveal-delay" as string]: "120ms" }} className="relative aspect-[4/5] w-full max-w-[460px] shadow-lift">
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 1024px) 36vw, 90vw"
            placeholder="blur"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}
