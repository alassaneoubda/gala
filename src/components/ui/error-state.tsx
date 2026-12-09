"use client";

import { RotateCcw } from "lucide-react";
import { buttonClass } from "@/components/ui/form";

/** Shown by error.tsx boundaries. Server errors carry no details to the browser, only a digest. */
export function ErrorState({ retry, title = "La page n'a pas pu se charger" }: { retry: () => void; title?: string }) {
  return (
    <div className="mx-auto max-w-[520px] px-6 py-24 text-center" role="alert">
      <p className="font-display text-[1.9rem] leading-tight text-mocha">{title}</p>
      <span className="divider divider-center" aria-hidden="true" />
      <p className="text-[15px] leading-relaxed">
        La connexion au serveur a été interrompue. Vérifie ta connexion internet, puis réessaie. Aucune donnée n&apos;a été perdue.
      </p>
      <button type="button" onClick={() => retry()} className={`${buttonClass} mt-8`}>
        <RotateCcw className="size-4" aria-hidden="true" />
        Réessayer
      </button>
    </div>
  );
}
