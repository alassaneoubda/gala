"use client";

import { useState, useTransition, type FormEvent } from "react";
import { RotateCcw } from "lucide-react";
import { Alert, inputClass, Spinner } from "@/components/ui/form";
import { resetVotesAction, type ActionResult } from "../../actions";

export function ResetPanel() {
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const typed = confirmation.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toUpperCase() === "REINITIALISER";

  function submit(e: FormEvent) {
    e.preventDefault();
    setResult(null);
    startTransition(async () => {
      try {
        const r = await resetVotesAction({ confirmation, password });
        setResult(r);
        if (r.ok) {
          setConfirmation("");
          setPassword("");
        }
      } catch {
        setResult({ ok: false, error: "Erreur réseau. Réessaie." });
      }
    });
  }

  return (
    <form onSubmit={submit} className="max-w-[560px] space-y-5">
      <p className="text-[15px] leading-relaxed">
        Supprime <strong className="font-semibold">tous les votes</strong> et les votes WhatsApp en attente, et rend les codes déjà
        utilisés à nouveau valables. C&apos;est irréversible. Le classement actuel est gardé dans le journal.
      </p>
      <div>
        <label htmlFor="reset-confirm" className="block text-[14px] font-semibold">
          Tape <span className="tabular">RÉINITIALISER</span> pour confirmer
        </label>
        <input
          id="reset-confirm"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          className={`${inputClass} mt-2 uppercase`}
        />
      </div>
      <div>
        <label htmlFor="reset-password" className="block text-[14px] font-semibold">
          Ton mot de passe
        </label>
        <input
          id="reset-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          className={`${inputClass} mt-2`}
        />
      </div>
      {result ? <Alert tone={result.ok ? "success" : "error"}>{result.ok ? result.message : result.error}</Alert> : null}
      <button
        type="submit"
        disabled={!typed || !password || pending}
        className="inline-flex min-h-12 items-center gap-2 border-2 border-mocha bg-mocha px-5 text-[13px] font-bold uppercase tracking-[0.08em] text-ivory transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
      >
        {pending ? <Spinner /> : <RotateCcw className="size-4" aria-hidden="true" />}
        Remettre à zéro
      </button>
    </form>
  );
}
