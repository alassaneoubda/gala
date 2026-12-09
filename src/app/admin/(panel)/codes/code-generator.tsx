"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Download, KeyRound, Printer } from "lucide-react";
import { Alert, buttonClass, ghostButtonClass, inputClass, Spinner } from "@/components/ui/form";
import { generateCodesAction } from "../../actions";

type Generated = { batch: string; codes: string[] };

export function CodeGenerator() {
  const [count, setCount] = useState("50");
  const [batch, setBatch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<Generated | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const r = await generateCodesAction({ count, batch });
        if (r.ok && r.data) {
          setGenerated(r.data);
          setBatch("");
        } else if (!r.ok) setError(r.error);
      } catch {
        setError("Erreur réseau. Réessaie.");
      }
    });
  }

  function download() {
    if (!generated) return;
    const csv = "\uFEFF" + ["Code", ...generated.codes].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `codes-${generated.batch.replace(/[^\p{L}\p{N}_-]+/gu, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[140px_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="code-count" className="block text-[14px] font-semibold">
            Nombre
          </label>
          <input
            id="code-count"
            inputMode="numeric"
            value={count}
            onChange={(e) => setCount(e.target.value.replace(/\D/g, "").slice(0, 4))}
            className={`${inputClass} mt-2 tabular`}
          />
        </div>
        <div>
          <label htmlFor="code-batch" className="block text-[14px] font-semibold">
            Nom du lot
          </label>
          <input
            id="code-batch"
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
            maxLength={40}
            placeholder="ex. Table d'accueil"
            className={`${inputClass} mt-2`}
          />
        </div>
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? <Spinner /> : <KeyRound className="size-4" aria-hidden="true" />}
          Générer
        </button>
      </form>
      {error ? <Alert>{error}</Alert> : null}

      {generated ? (
        <div className="border-2 border-mocha bg-ivory p-5 print:border-0 print:p-0" id="codes-imprimables">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <p className="text-[15px]">
              <strong className="font-semibold">{generated.codes.length} codes</strong> pour « {generated.batch} ». Télécharge-les ou
              imprime-les maintenant : ils ne seront plus affichables ensuite (seule leur empreinte est enregistrée).
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={download} className={`${ghostButtonClass} min-h-11 px-4`}>
                <Download className="size-4" aria-hidden="true" />
                CSV
              </button>
              <button type="button" onClick={() => window.print()} className={`${ghostButtonClass} min-h-11 px-4`}>
                <Printer className="size-4" aria-hidden="true" />
                Imprimer
              </button>
            </div>
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5 print:grid-cols-4">
            {generated.codes.map((c) => (
              <li key={c} className="border border-dashed border-mocha/40 px-2 py-3 text-center font-semibold tracking-[0.12em] tabular">
                {c}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
