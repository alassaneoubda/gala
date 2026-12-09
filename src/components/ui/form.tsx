import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";

export const inputClass =
  "block w-full min-h-13 rounded-none border-2 border-mocha/25 bg-ivory px-4 py-3 text-[16px] font-normal text-mocha placeholder:text-mocha/45 transition-colors duration-200 hover:border-mocha/45 focus:border-mocha focus:outline-none aria-invalid:border-salmon";

export const buttonClass =
  "btn-salmon inline-flex min-h-14 items-center justify-center gap-3 px-7 text-[13px] font-bold uppercase tracking-[0.12em]";

export const ghostButtonClass =
  "inline-flex min-h-14 items-center justify-center gap-2 border-2 border-mocha px-7 text-[13px] font-bold uppercase tracking-[0.12em] text-mocha transition-colors duration-300 hover:bg-mocha hover:text-ivory disabled:opacity-55";

export function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-2 text-[14px] font-semibold text-mocha" role="alert">
      <CircleAlert className="mt-0.5 size-4 shrink-0 text-salmon" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const Icon = tone === "success" ? CircleCheck : CircleAlert;
  return (
    <div
      className={`flex items-start gap-3 border-l-4 bg-ivory px-4 py-3 text-[14px] leading-relaxed ${tone === "info" ? "border-mocha" : "border-salmon"}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <Icon className={`mt-0.5 size-5 shrink-0 ${tone === "info" ? "text-mocha" : "text-salmon"}`} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <LoaderCircle className={`${className} animate-spin motion-reduce:animate-none`} aria-hidden="true" />;
}
