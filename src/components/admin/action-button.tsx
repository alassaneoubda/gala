"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Check, CircleAlert } from "lucide-react";
import { Spinner } from "@/components/ui/form";
import type { ActionResult } from "@/app/admin/actions";

const styles = {
  primary: "btn-salmon",
  outline: "border-2 border-mocha text-mocha hover:bg-mocha hover:text-ivory",
  quiet: "border border-mocha/30 text-mocha hover:border-mocha",
} as const;

/**
 * Runs a Server Action, with an optional two-step confirmation, and reports the outcome.
 * The action re-checks the admin session itself; this component only drives the UI.
 */
export function ActionButton({
  run,
  children,
  confirm,
  variant = "outline",
  size = "md",
}: {
  run: () => Promise<ActionResult>;
  children: ReactNode;
  confirm?: string;
  variant?: keyof typeof styles;
  size?: "sm" | "md";
}) {
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const sizing = size === "sm" ? "min-h-10 px-3 text-[12px]" : "min-h-12 px-5 text-[13px]";
  const base = `inline-flex items-center justify-center gap-2 font-bold uppercase tracking-[0.08em] transition-colors disabled:opacity-55 ${sizing}`;

  function execute() {
    setAsking(false);
    startTransition(async () => {
      try {
        setResult(await run());
      } catch {
        setResult({ ok: false, error: "Erreur réseau. Réessaie." });
      }
    });
  }

  return (
    <div className="inline-flex flex-col items-start gap-2">
      {asking ? (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirmation">
          <span className="text-[13px] font-semibold">{confirm}</span>
          <button type="button" onClick={execute} className={`${base} ${styles.primary}`}>
            Oui
          </button>
          <button type="button" onClick={() => setAsking(false)} className={`${base} ${styles.quiet}`}>
            Annuler
          </button>
        </div>
      ) : (
        <button type="button" disabled={pending} onClick={() => (confirm ? setAsking(true) : execute())} className={`${base} ${styles[variant]}`}>
          {pending ? <Spinner /> : null}
          {children}
        </button>
      )}
      {result ? (
        <p className="flex items-center gap-1.5 text-[13px] font-semibold" role={result.ok ? "status" : "alert"}>
          {result.ok ? <Check className="size-4 text-salmon" aria-hidden="true" /> : <CircleAlert className="size-4 text-salmon" aria-hidden="true" />}
          {result.ok ? result.message : result.error}
        </p>
      ) : null}
    </div>
  );
}
