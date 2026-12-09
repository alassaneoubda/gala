import type { ReactNode } from "react";

export function PageTitle({ title, lead, actions }: { title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[2rem] leading-tight sm:text-[2.3rem]">{title}</h1>
        <span className="divider" aria-hidden="true" />
        {lead ? <p className="max-w-[62ch] text-[15px] leading-relaxed">{lead}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`bg-beige p-5 sm:p-7 ${className}`}>
      {title ? <h2 className="mb-5 font-display text-[1.35rem] leading-tight">{title}</h2> : null}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, accent = false }: { label: string; value: ReactNode; hint?: ReactNode; accent?: boolean }) {
  return (
    <div className={`p-4 sm:p-5 ${accent ? "bg-salmon text-white" : "bg-beige"}`}>
      <p className={`text-[13px] font-semibold leading-snug ${accent ? "" : "text-mocha"}`}>{label}</p>
      <p className="mt-2 font-display text-[2rem] font-bold leading-none tabular sm:text-[2.4rem]">{value}</p>
      {hint ? <p className="mt-2 text-[12px] leading-snug">{hint}</p> : null}
    </div>
  );
}

const dateTime = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "Africa/Abidjan",
});

export function formatDateTime(value: Date | string): string {
  return dateTime.format(typeof value === "string" ? new Date(value) : value);
}
