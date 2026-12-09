"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Save } from "lucide-react";
import { Panel } from "@/components/admin/ui";
import { Alert, buttonClass, inputClass, Spinner } from "@/components/ui/form";
import { saveSettingsAction, type ActionResult } from "../../actions";

type Values = {
  eventTitle: string;
  theme: string;
  dates: string;
  hours: string;
  venue: string;
  whatsappChannelUrl: string;
  galaWhatsappNumber: string;
  maxParticipants: string;
  voteOpen: boolean;
  voteMode: "WHATSAPP" | "CODE" | "BOTH";
  reviewsOpen: boolean;
};

function Field({ id, label, hint, children }: { id: string; label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-semibold">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="mt-0.5 text-[13px]">
          {hint}
        </p>
      ) : null}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-5 border-b border-mocha/10 py-4 last:border-0">
      <span>
        <span className="block text-[15px] font-semibold">{label}</span>
        <span className="mt-0.5 block text-[13px]">{hint}</span>
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-salmon ${
          checked ? "bg-salmon" : "bg-mocha/30"
        }`}
      >
        <span className={`absolute top-1 size-5 rounded-full bg-ivory transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`} />
      </span>
    </label>
  );
}

export function SettingsForm({ initial, integrations }: { initial: Values; integrations: { whatsappApi: boolean; turnstile: boolean } }) {
  const [v, setV] = useState(initial);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof Values>(key: K, value: Values[K]) => setV((prev) => ({ ...prev, [key]: value }));
  const text = (key: Exclude<keyof Values, "voteOpen" | "reviewsOpen" | "voteMode">, extra: Record<string, unknown> = {}) => ({
    id: key,
    value: v[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value),
    className: inputClass,
    ...extra,
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await saveSettingsAction(v));
      } catch {
        setResult({ ok: false, error: "Erreur réseau. Réessaie." });
      }
    });
  }

  const whatsappVote = v.voteMode !== "CODE";

  return (
    <form onSubmit={submit} className="space-y-6">
      <Panel title="Vote et avis">
        <Toggle checked={v.voteOpen} onChange={(x) => set("voteOpen", x)} label="Vote ouvert" hint="Les invités peuvent voter depuis la page Voter." />
        <Toggle checked={v.reviewsOpen} onChange={(x) => set("reviewsOpen", x)} label="Avis ouverts" hint="Les invités peuvent publier un avis anonyme." />
        <fieldset className="pt-4">
          <legend className="text-[15px] font-semibold">Manière de voter</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {(
              [
                ["WHATSAPP", "WhatsApp", "Un vote par numéro WhatsApp"],
                ["CODE", "Codes", "Un vote par code distribué"],
                ["BOTH", "Les deux", "Au choix de l'invité"],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className={`flex cursor-pointer flex-col border-2 px-4 py-3 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-salmon ${
                  v.voteMode === value ? "border-mocha bg-mocha text-ivory" : "border-mocha/25 hover:border-mocha"
                }`}
              >
                <input type="radio" name="voteMode" value={value} checked={v.voteMode === value} onChange={() => set("voteMode", value)} className="sr-only" />
                <span className="text-[14px] font-bold">{label}</span>
                <span className="text-[12px]">{hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field id="maxParticipants" label="Nombre de participants au défilé" hint="Les numéros valides vont de 1 à ce nombre.">
            <input {...text("maxParticipants", { inputMode: "numeric", className: `${inputClass} tabular` })} />
          </Field>
          <Field
            id="galaWhatsappNumber"
            label="Numéro WhatsApp du gala"
            hint="Format international sans +, ex. 2250700000000. Reçoit les messages de vote."
          >
            <input {...text("galaWhatsappNumber", { inputMode: "tel", className: `${inputClass} tabular` })} />
          </Field>
        </div>
        {whatsappVote && !integrations.whatsappApi ? (
          <div className="mt-5">
            <Alert tone="info">
              L&apos;API WhatsApp n&apos;est pas encore configurée sur le serveur (variables WHATSAPP_… sur Vercel, voir le README). Sans elle, les
              messages de vote ne sont pas reçus.
            </Alert>
          </div>
        ) : null}
      </Panel>

      <Panel title="Photos & vidéos">
        <Field
          id="whatsappChannelUrl"
          label="Lien de la chaîne ou du groupe WhatsApp"
          hint="Affiché sur toutes les pages (bouton « Voir photos & vidéos sur WhatsApp »). Laisser vide pour afficher « bientôt »."
        >
          <input {...text("whatsappChannelUrl", { type: "url", placeholder: "https://whatsapp.com/channel/…" })} />
        </Field>
      </Panel>

      <Panel title="L'événement">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="eventTitle" label="Nom">
            <input {...text("eventTitle", { maxLength: 80 })} />
          </Field>
          <Field id="theme" label="Thème">
            <input {...text("theme", { maxLength: 120 })} />
          </Field>
          <Field id="dates" label="Dates">
            <input {...text("dates", { maxLength: 80 })} />
          </Field>
          <Field id="hours" label="Horaires">
            <input {...text("hours", { maxLength: 80 })} />
          </Field>
          <div className="sm:col-span-2">
            <Field id="venue" label="Lieu">
              <input {...text("venue", { maxLength: 120 })} />
            </Field>
          </div>
        </div>
      </Panel>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-4 border-t border-mocha/15 bg-ivory px-4 py-4 sm:mx-0 sm:px-0">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? <Spinner /> : <Save className="size-4" aria-hidden="true" />}
          Enregistrer
        </button>
        {result ? (
          <div className="min-w-0 flex-1">
            <Alert tone={result.ok ? "success" : "error"}>{result.ok ? result.message : result.error}</Alert>
          </div>
        ) : null}
      </div>
    </form>
  );
}
