"use client";

import { useState, useTransition, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { Alert, buttonClass, inputClass, Spinner } from "@/components/ui/form";
import { changePasswordAction, type ActionResult } from "../../actions";

const MIN = 10;

export function PasswordForm() {
  const [values, setValues] = useState({ current: "", next: "", confirm: "" });
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const mismatch = values.confirm.length > 0 && values.next !== values.confirm;

  function submit(e: FormEvent) {
    e.preventDefault();
    setResult(null);
    startTransition(async () => {
      try {
        const r = await changePasswordAction(values);
        setResult(r);
        if (r.ok) setValues({ current: "", next: "", confirm: "" });
      } catch {
        setResult({ ok: false, error: "Erreur réseau. Réessaie." });
      }
    });
  }

  const field = (key: keyof typeof values, label: string, autoComplete: string, hint?: string) => (
    <div>
      <label htmlFor={`pw-${key}`} className="block text-[14px] font-semibold">
        {label}
      </label>
      {hint ? <p className="mt-0.5 text-[13px]">{hint}</p> : null}
      <input
        id={`pw-${key}`}
        type="password"
        autoComplete={autoComplete}
        value={values[key]}
        maxLength={200}
        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
        aria-invalid={key === "confirm" && mismatch ? true : undefined}
        className={`${inputClass} mt-2`}
      />
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-5">
      {field("current", "Mot de passe actuel", "current-password")}
      {field("next", "Nouveau mot de passe", "new-password", `Au moins ${MIN} caractères. Une phrase de plusieurs mots est idéale.`)}
      {field("confirm", "Confirme le nouveau mot de passe", "new-password")}
      {mismatch ? <p className="text-[13px] font-semibold">Les deux mots de passe ne correspondent pas.</p> : null}
      {result ? <Alert tone={result.ok ? "success" : "error"}>{result.ok ? result.message : result.error}</Alert> : null}
      <button
        type="submit"
        disabled={pending || !values.current || values.next.length < MIN || values.next !== values.confirm}
        className={buttonClass}
      >
        {pending ? <Spinner /> : <KeyRound className="size-4" aria-hidden="true" />}
        Changer le mot de passe
      </button>
    </form>
  );
}
