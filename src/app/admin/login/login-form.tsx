"use client";

import { useActionState } from "react";
import { LogIn } from "lucide-react";
import { Alert, buttonClass, inputClass, Spinner } from "@/components/ui/form";
import { loginAction } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);

  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="username" className="block text-[14px] font-semibold">
          Identifiant
        </label>
        <input id="username" name="username" autoComplete="username" required maxLength={40} className={`${inputClass} mt-2`} />
      </div>
      <div>
        <label htmlFor="password" className="block text-[14px] font-semibold">
          Mot de passe
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={200}
          className={`${inputClass} mt-2`}
        />
      </div>
      {state && !state.ok ? <Alert>{state.error}</Alert> : null}
      <button type="submit" className={`${buttonClass} w-full`} disabled={pending}>
        {pending ? <Spinner /> : <LogIn className="size-4" aria-hidden="true" />}
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
