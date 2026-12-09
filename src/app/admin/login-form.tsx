"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const initial: LoginState = { error: null };

export function LoginForm() {
  const [state, action, pending] = useActionState(login, initial);

  return (
    <form action={action} className="flex flex-col gap-4 rounded-3xl bg-beige p-6">
      <label htmlFor="password" className="text-lg font-bold">
        Mot de passe
      </label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        aria-invalid={Boolean(state.error)}
        aria-describedby={state.error ? "login-error" : undefined}
        className="h-14 rounded-2xl border-2 border-mocha/30 bg-ivory px-4 text-lg font-semibold text-mocha focus:border-mocha focus:outline-none"
      />
      {state.error && (
        <p id="login-error" role="alert" className="font-bold">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn-salmon min-h-14 rounded-2xl text-lg font-extrabold uppercase tracking-wider"
      >
        {pending ? "Vérification…" : "Entrer"}
      </button>
    </form>
  );
}
