"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Spinner } from "@/components/ui/form";
import { deleteReviewAction } from "../../actions";

export function DeleteReview({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const small = "inline-flex min-h-10 items-center justify-center gap-2 px-3 text-[12px] font-bold uppercase tracking-[0.08em]";

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${small} border border-mocha/30 hover:border-mocha`}>
        <Trash2 className="size-4" aria-hidden="true" />
        Supprimer
      </button>
    );
  }

  function confirm() {
    setError(null);
    startTransition(async () => {
      try {
        const r = await deleteReviewAction({ id, reason });
        if (!r.ok) setError(r.error);
      } catch {
        setError("Erreur réseau. Réessaie.");
      }
    });
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      <label className="sr-only" htmlFor={`reason-${id}`}>
        Motif de la suppression (facultatif)
      </label>
      <input
        id={`reason-${id}`}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={200}
        placeholder="Motif (facultatif)"
        className="min-h-10 min-w-0 flex-1 border-2 border-mocha/25 bg-ivory px-3 text-[14px] focus:border-mocha focus:outline-none sm:w-56"
      />
      <button type="button" onClick={confirm} disabled={pending} className={`${small} btn-salmon`}>
        {pending ? <Spinner /> : null}
        Confirmer
      </button>
      <button type="button" onClick={() => setOpen(false)} disabled={pending} className={`${small} border border-mocha/30`}>
        Annuler
      </button>
      {error ? (
        <p className="w-full text-[13px] font-semibold" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
