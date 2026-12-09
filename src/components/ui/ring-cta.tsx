import Link from "next/link";

/** Big ring call-to-action: the outline morphs and the content grows on hover. */
export function RingCta({
  href,
  overline,
  title,
  ring = "salmon",
}: {
  href: string;
  overline: string;
  title: string;
  ring?: "salmon" | "mocha";
}) {
  return (
    <Link
      href={href}
      className="ring-cta outline-offset-8"
      style={{ ["--ring" as string]: ring === "salmon" ? "var(--color-salmon)" : "var(--color-mocha)" }}
    >
      <span className="ring-cta-content block px-8">
        <span className="block font-display text-[1.6rem] leading-tight text-mocha sm:text-[1.9rem]">{overline}</span>
        <span className="mt-3 block text-[12px] font-bold uppercase tracking-[0.16em] text-mocha">{title}</span>
      </span>
    </Link>
  );
}
