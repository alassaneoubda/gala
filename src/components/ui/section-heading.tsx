import type { ReactNode } from "react";

/** Playfair title over the reference's 100 × 3 px divider. */
export function SectionHeading({
  children,
  as: Tag = "h2",
  center = false,
  tone = "mocha",
  size = "md",
  id,
}: {
  children: ReactNode;
  as?: "h1" | "h2" | "h3";
  center?: boolean;
  tone?: "mocha" | "ivory";
  size?: "md" | "lg";
  id?: string;
}) {
  return (
    <div className={center ? "text-center" : undefined}>
      <Tag
        id={id}
        className={`font-display font-normal ${tone === "ivory" ? "text-ivory" : "text-mocha"} ${
          size === "lg" ? "text-[2rem] leading-[1.2] sm:text-[2.5rem] sm:leading-[1.25]" : "text-[1.75rem] leading-[1.25] sm:text-[1.8rem]"
        }`}
      >
        {children}
      </Tag>
      <span className={`divider ${center ? "divider-center" : ""}`} aria-hidden="true" />
    </div>
  );
}
