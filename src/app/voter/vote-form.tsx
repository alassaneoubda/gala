"use client";

import { startTransition, useActionState } from "react";
import { castVote, type VoteState } from "@/app/actions";

const initial: VoteState = { status: "idle" };

export function VoteForm({ alreadyVoted, max }: { alreadyVoted: boolean; max: number }) {
  const [state, action, pending] = useActionState(castVote, initial);

  if (state.status === "success") {
    return <Confirmation title="Merci, ton vote a bien été compté !" />;
  }
  if (alreadyVoted || state.status === "already") {
    return <Confirmation title="Tu as déjà voté. Merci !" />;
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="flex flex-col gap-5 rounded-3xl bg-beige p-6"
    >
      <label htmlFor="participant" className="text-xl font-bold leading-snug text-balance">
        Entre le numéro de la personne pour qui tu veux voter
      </label>
      <input
        id="participant"
        name="participant"
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={3}
        autoComplete="off"
        required
        placeholder="00"
        aria-invalid={state.status === "error"}
        aria-describedby={state.status === "error" ? "vote-error" : undefined}
        className="tabular h-28 w-full rounded-2xl border-2 border-mocha/30 bg-ivory text-center font-display text-7xl font-extrabold text-mocha placeholder:text-mocha/25 focus:border-mocha focus:outline-none"
      />
      {state.status === "error" && (
        <p id="vote-error" role="alert" className="text-base font-bold">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn-salmon min-h-20 rounded-2xl text-2xl font-extrabold uppercase tracking-wider"
      >
        {pending ? "Envoi…" : "Voter"}
      </button>
      <p className="text-center text-sm font-semibold text-mocha/80">
        Numéros de 1 à {max} · un seul vote par personne
      </p>
    </form>
  );
}

function Confirmation({ title }: { title: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-6 rounded-3xl bg-beige px-6 py-12 text-center">
      <svg viewBox="0 0 64 64" className="seal-in size-24" aria-hidden="true">
        <circle cx="32" cy="32" r="30" className="fill-salmon" />
        <path
          d="M20 33l8 8 16-17"
          fill="none"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="draw-check"
        />
      </svg>
      <p className="font-display text-3xl font-extrabold leading-tight text-balance">{title}</p>
    </div>
  );
}
