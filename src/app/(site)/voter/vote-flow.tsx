"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { ArrowRight, Check, Copy, KeyRound, RotateCcw } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/icons";
import { Alert, buttonClass, FieldError, ghostButtonClass, inputClass, Spinner } from "@/components/ui/form";
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from "@/components/ui/turnstile";
import { formatParticipant } from "@/lib/format";
import { startWhatsappVote, voteByCode, type StartWhatsappResult } from "./actions";

type Mode = "WHATSAPP" | "CODE" | "BOTH";
type Intent = Extract<StartWhatsappResult, { ok: true }>;
type FinalStatus = "CONFIRMED" | "DUPLICATE" | "EXPIRED" | "REJECTED";

const STORAGE_KEY = "gala-vote-intent";
const POLL_MS = 2500;
const NETWORK_ERROR = "Connexion impossible. Vérifie ta connexion internet et réessaie.";
const TURNSTILE_PENDING = "Vérification anti-robot en cours, réessaie dans un instant.";

export function VoteFlow({ mode, maxParticipants, channelUrl }: { mode: Mode; maxParticipants: number; channelUrl: string }) {
  const [tab, setTab] = useState<"WHATSAPP" | "CODE">(mode === "CODE" ? "CODE" : "WHATSAPP");
  const [locked, setLocked] = useState(false);

  return (
    <div>
      {mode === "BOTH" && !locked ? (
        <div role="tablist" aria-label="Manière de voter" className="mb-8 grid grid-cols-2 border-2 border-mocha">
          {(
            [
              ["WHATSAPP", "Par WhatsApp", <WhatsAppIcon key="i" className="size-4" />],
              ["CODE", "Avec un code", <KeyRound key="i" className="size-4" aria-hidden="true" />],
            ] as const
          ).map(([value, label, icon]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={`inline-flex min-h-12 items-center justify-center gap-2 text-[13px] font-bold uppercase tracking-[0.1em] transition-colors duration-300 ${
                tab === value ? "bg-mocha text-ivory" : "text-mocha hover:bg-mocha/10"
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
      ) : null}
      {tab === "WHATSAPP" ? (
        <WhatsappVote maxParticipants={maxParticipants} channelUrl={channelUrl} onLock={setLocked} />
      ) : (
        <CodeVote maxParticipants={maxParticipants} channelUrl={channelUrl} onLock={setLocked} />
      )}
    </div>
  );
}

// ─── Participant field ─────────────────────────────────────────────────

function clientParticipantError(value: string, max: number): string | null {
  if (!value.trim()) return "Indique le numéro du participant.";
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) return `Le numéro doit être entre 1 et ${max}.`;
  return null;
}

function ParticipantField({
  value,
  onChange,
  error,
  max,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  max: number;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block font-display text-[1.35rem] text-mocha">
        Numéro du participant
      </label>
      <p id={`${id}-hint`} className="mt-1 text-[14px]">
        De 1 à {max}, annoncé pendant le défilé.
      </p>
      <div className="mt-4 flex items-stretch">
        <span className="flex items-center bg-mocha px-5 font-display text-[1.6rem] text-ivory" aria-hidden="true">
          N°
        </span>
        <input
          id={id}
          name="participant"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          maxLength={3}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 3))}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint${error ? ` ${id}-err` : ""}`}
          className={`${inputClass} min-h-16 border-l-0 font-display text-[2rem] tabular`}
          placeholder="07"
        />
      </div>
      <FieldError id={`${id}-err`}>{error}</FieldError>
    </div>
  );
}

// ─── WhatsApp ──────────────────────────────────────────────────────────

const noopSubscribe = () => () => {};

function parseStoredIntent(raw: string | null): Intent | null {
  try {
    if (!raw) return null;
    const intent = JSON.parse(raw) as Intent;
    // A few minutes of grace: the server has the final word on expiry.
    if (new Date(intent.expiresAt).getTime() < Date.now() - 5 * 60_000) return null;
    return intent;
  } catch {
    return null;
  }
}

type WaPhase = { kind: "form" } | { kind: "waiting"; intent: Intent } | { kind: "result"; status: FinalStatus; participant: number };

function WhatsappVote({ maxParticipants, channelUrl, onLock }: { maxParticipants: number; channelUrl: string; onLock: (v: boolean) => void }) {
  // A pending vote survives a reload (WhatsApp may have replaced the tab on some phones).
  const storedRaw = useSyncExternalStore(noopSubscribe, () => sessionStorage.getItem(STORAGE_KEY), () => null);
  const stored = useMemo(() => parseStoredIntent(storedRaw), [storedRaw]);
  const [chosen, setPhase] = useState<WaPhase | null>(null);
  const phase: WaPhase = chosen ?? (stored ? { kind: "waiting", intent: stored } : { kind: "form" });
  const [participant, setParticipant] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [pending, startTransition] = useTransition();
  const turnstile = useRef<TurnstileHandle>(null);

  useEffect(() => {
    onLock(phase.kind !== "form");
  }, [phase.kind, onLock]);

  const finish = useCallback((status: FinalStatus, n: number) => {
    sessionStorage.removeItem(STORAGE_KEY);
    setPhase({ kind: "result", status, participant: n });
  }, []);

  const restart = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setError(null);
    setPhase({ kind: "form" });
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const invalid = clientParticipantError(participant, maxParticipants);
    setFieldError(invalid);
    if (invalid) return;
    if (TURNSTILE_SITE_KEY && !token) {
      setError(TURNSTILE_PENDING);
      return;
    }
    startTransition(async () => {
      try {
        const result = await startWhatsappVote({ participant, turnstile: token });
        if (result.ok) {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
          setPhase({ kind: "waiting", intent: result });
        } else if (result.field === "participant") {
          setFieldError(result.error);
        } else {
          setError(result.error);
        }
      } catch {
        setError(NETWORK_ERROR);
      } finally {
        turnstile.current?.reset();
      }
    });
  }

  if (phase.kind === "waiting") return <WhatsappWaiting intent={phase.intent} onFinish={finish} onCancel={restart} />;
  if (phase.kind === "result") return <VoteResult status={phase.status} participant={phase.participant} channelUrl={channelUrl} onRestart={restart} />;

  return (
    <form onSubmit={submit} noValidate className="space-y-7">
      <ParticipantField value={participant} onChange={setParticipant} error={fieldError} max={maxParticipants} disabled={pending} />
      <p className="text-[14px] leading-relaxed">
        Ton vote est confirmé par un message WhatsApp envoyé depuis ton téléphone : un numéro WhatsApp, un vote. Ton numéro
        n&apos;est jamais affiché ni conservé en clair.
      </p>
      <Turnstile ref={turnstile} action="vote" onToken={setToken} />
      {error ? <Alert>{error}</Alert> : null}
      <button type="submit" className={`${buttonClass} w-full`} disabled={pending}>
        {pending ? <Spinner /> : <WhatsAppIcon className="size-5" />}
        {pending ? "Préparation…" : "Continuer sur WhatsApp"}
      </button>
    </form>
  );
}

function useCountdown(expiresAt: string): number {
  const target = new Date(expiresAt).getTime();
  const [left, setLeft] = useState(() => Math.max(0, target - Date.now()));
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);
  return left;
}

function WhatsappWaiting({
  intent,
  onFinish,
  onCancel,
}: {
  intent: Intent;
  onFinish: (status: FinalStatus, participant: number) => void;
  onCancel: () => void;
}) {
  const left = useCountdown(intent.expiresAt);
  const [unstable, setUnstable] = useState(false);
  const [copied, setCopied] = useState(false);
  const number = new URL(intent.waLink).pathname.replace(/\D/g, "");
  const expired = left === 0;

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;

    async function poll() {
      try {
        const res = await fetch(`/api/vote/status/${intent.intentId}`, { cache: "no-store" });
        if (res.status === 404) {
          onCancel();
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { status: FinalStatus | "PENDING"; participant: number };
        failures = 0;
        setUnstable(false);
        if (data.status !== "PENDING") {
          onFinish(data.status, data.participant);
          return;
        }
      } catch {
        failures += 1;
        if (failures >= 2) setUnstable(true);
      }
      if (!stopped) timer = setTimeout(poll, document.visibilityState === "visible" ? POLL_MS : POLL_MS * 4);
    }

    function onVisible() {
      if (document.visibilityState !== "visible" || stopped) return;
      clearTimeout(timer);
      poll();
    }

    poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [intent.intentId, onFinish, onCancel]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(intent.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const minutes = Math.floor(left / 60_000);
  const seconds = Math.floor((left % 60_000) / 1000);

  return (
    <div className="space-y-7">
      <div className="text-center">
        <p className="text-[14px] font-semibold">Ton choix</p>
        <p className="font-display text-[3.4rem] font-bold leading-none text-salmon tabular">{formatParticipant(intent.participant)}</p>
      </div>

      <ol className="space-y-4 text-[15px] leading-relaxed">
        {[
          "Appuie sur le bouton : WhatsApp s'ouvre avec le message déjà écrit.",
          "Envoie le message sans le modifier.",
          "Reviens sur cette page : la confirmation s'affiche toute seule.",
        ].map((step, i) => (
          <li key={step} className="flex gap-4">
            <span className="flex size-8 shrink-0 items-center justify-center bg-mocha font-display text-[1.1rem] text-ivory" aria-hidden="true">
              {i + 1}
            </span>
            <span className="pt-1">{step}</span>
          </li>
        ))}
      </ol>

      {expired ? (
        <Alert>La référence a expiré. Recommence pour obtenir un nouveau message.</Alert>
      ) : (
        <a href={intent.waLink} target="_blank" rel="noopener noreferrer" className={`${buttonClass} w-full`}>
          <WhatsAppIcon className="size-5" />
          Envoyer sur WhatsApp
        </a>
      )}

      <div className="border-2 border-mocha/20 bg-ivory p-4">
        <p className="text-[13px] font-semibold">Le bouton ne marche pas ? Envoie ce message au +{number} :</p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <code className="font-sans text-[15px] font-semibold text-mocha [overflow-wrap:anywhere]">{intent.message}</code>
          <button
            type="button"
            onClick={copy}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 border-2 border-mocha px-3 text-[12px] font-bold uppercase tracking-[0.1em] transition-colors hover:bg-mocha hover:text-ivory"
          >
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? "Copié" : "Copier"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 text-[14px]" aria-live="polite">
        <p className="flex items-center gap-2.5">
          {!expired ? <span className="pulse-dot block size-2.5 rounded-full bg-salmon" aria-hidden="true" /> : null}
          {unstable ? "Connexion instable, on réessaie…" : expired ? "Vérification finale…" : "En attente de ton message WhatsApp"}
        </p>
        {!expired ? (
          <p className="tabular" aria-live="off">
            Valable encore {minutes}:{String(seconds).padStart(2, "0")}
          </p>
        ) : null}
      </div>

      <button type="button" onClick={onCancel} className="inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold underline decoration-salmon decoration-2 underline-offset-4">
        <RotateCcw className="size-4" aria-hidden="true" />
        Changer de numéro (n&apos;envoie pas l&apos;ancien message)
      </button>
    </div>
  );
}

// ─── Code ──────────────────────────────────────────────────────────────

function formatCodeInput(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 8);
  return clean.length > 4 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean;
}

type CodePhase = "form" | "confirm" | "done";

function CodeVote({ maxParticipants, channelUrl, onLock }: { maxParticipants: number; channelUrl: string; onLock: (v: boolean) => void }) {
  const [phase, setPhase] = useState<CodePhase>("form");
  const [participant, setParticipant] = useState("");
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<{ participant?: string | null; code?: string | null; form?: string | null }>({});
  const [token, setToken] = useState("");
  const [voted, setVoted] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const turnstile = useRef<TurnstileHandle>(null);
  const codeId = useId();

  useEffect(() => {
    onLock(phase !== "form");
  }, [phase, onLock]);

  function review(e: FormEvent) {
    e.preventDefault();
    const participantError = clientParticipantError(participant, maxParticipants);
    const codeError = code.replace("-", "").length === 8 ? null : "Le code contient 8 caractères, par exemple K7PM-3XQA.";
    setErrors({ participant: participantError, code: codeError });
    if (!participantError && !codeError) setPhase("confirm");
  }

  function confirm() {
    if (TURNSTILE_SITE_KEY && !token) {
      setErrors({ form: TURNSTILE_PENDING });
      return;
    }
    setErrors({});
    startTransition(async () => {
      try {
        const result = await voteByCode({ participant, code, turnstile: token });
        if (result.ok) {
          setVoted(result.participant);
          setPhase("done");
        } else {
          setPhase(result.field === "turnstile" || !result.field ? "confirm" : "form");
          setErrors(
            result.field === "participant" ? { participant: result.error } : result.field === "code" ? { code: result.error } : { form: result.error },
          );
        }
      } catch {
        setErrors({ form: NETWORK_ERROR });
      } finally {
        turnstile.current?.reset();
      }
    });
  }

  if (phase === "done" && voted !== null) {
    return (
      <VoteResult
        status="CONFIRMED"
        participant={voted}
        channelUrl={channelUrl}
        onRestart={() => {
          setPhase("form");
          setParticipant("");
          setCode("");
          setVoted(null);
        }}
        anotherLabel="Voter avec un autre code"
      />
    );
  }

  return (
    <div className="space-y-7">
      {phase === "form" ? (
        <form onSubmit={review} noValidate className="space-y-7">
          <ParticipantField value={participant} onChange={setParticipant} error={errors.participant} max={maxParticipants} />
          <div>
            <label htmlFor={codeId} className="block font-display text-[1.35rem] text-mocha">
              Ton code de vote
            </label>
            <p id={`${codeId}-hint`} className="mt-1 text-[14px]">
              Les 8 caractères reçus des organisateurs.
            </p>
            <input
              id={codeId}
              name="code"
              value={code}
              onChange={(e) => setCode(formatCodeInput(e.target.value))}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={9}
              placeholder="XXXX-XXXX"
              aria-invalid={errors.code ? true : undefined}
              aria-describedby={`${codeId}-hint${errors.code ? ` ${codeId}-err` : ""}`}
              className={`${inputClass} mt-4 min-h-16 text-center font-display text-[1.8rem] uppercase tracking-[0.2em] tabular`}
            />
            <FieldError id={`${codeId}-err`}>{errors.code}</FieldError>
          </div>
          {errors.form ? <Alert>{errors.form}</Alert> : null}
          <button type="submit" className={`${buttonClass} w-full`}>
            Vérifier mon choix
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </form>
      ) : (
        <div className="space-y-7">
          <div className="text-center">
            <p className="text-[14px] font-semibold">Tu votes pour</p>
            <p className="font-display text-[3.4rem] font-bold leading-none text-salmon tabular">{formatParticipant(Number(participant))}</p>
            <p className="mt-3 text-[14px]">
              avec le code <span className="font-semibold tabular">{code}</span>. Le vote est définitif.
            </p>
          </div>
          {errors.form ? <Alert>{errors.form}</Alert> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => setPhase("form")} className={ghostButtonClass} disabled={pending}>
              Modifier
            </button>
            <button type="button" onClick={confirm} className={buttonClass} disabled={pending}>
              {pending ? <Spinner /> : <Check className="size-4" aria-hidden="true" />}
              {pending ? "Envoi…" : "Confirmer mon vote"}
            </button>
          </div>
        </div>
      )}
      <Turnstile ref={turnstile} action="vote-code" onToken={setToken} />
    </div>
  );
}

// ─── Result ────────────────────────────────────────────────────────────

function VoteResult({
  status,
  participant,
  channelUrl,
  onRestart,
  anotherLabel,
}: {
  status: FinalStatus;
  participant: number;
  channelUrl: string;
  onRestart: () => void;
  /** Offers another vote right away (shared phone with several printed codes). */
  anotherLabel?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const copy: Record<FinalStatus, { title: string; body: ReactNode }> = {
    CONFIRMED: {
      title: "Merci, ton vote est enregistré",
      body: (
        <>
          Tu as voté pour le <strong className="font-semibold">{formatParticipant(participant)}</strong>. Un seul vote par personne : il est
          définitif.
        </>
      ),
    },
    DUPLICATE: {
      title: "Ce numéro WhatsApp a déjà voté",
      body: "Un seul vote par numéro : ton premier vote reste valable, celui-ci n'a pas été compté.",
    },
    EXPIRED: {
      title: "Le délai est dépassé",
      body: "La référence n'est valable que 15 minutes et aucun message n'est arrivé à temps. Recommence, c'est rapide.",
    },
    REJECTED: {
      title: "Le vote est fermé",
      body: "Ton message est arrivé alors que le vote était fermé : il n'a pas été compté.",
    },
  };
  const ok = status === "CONFIRMED";

  return (
    <div className="text-center" role="status">
      <svg viewBox="0 0 64 64" className="seal-in mx-auto size-24" aria-hidden="true">
        <circle cx="32" cy="32" r="30" className={ok ? "fill-salmon" : "fill-mocha"} />
        {ok ? (
          <path d="M20 33 l8 8 l16 -18" fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="draw-check stroke-white" />
        ) : (
          <path d="M32 18 v18 M32 45 v1" fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-ivory" />
        )}
      </svg>
      <h2 ref={heading} tabIndex={-1} className="mt-6 font-display text-[1.9rem] leading-tight text-mocha">
        {copy[status].title}
      </h2>
      <span className="divider divider-center" aria-hidden="true" />
      <p className="mx-auto max-w-[40ch] text-[15px] leading-relaxed">{copy[status].body}</p>
      <div className="mt-8 grid gap-3">
        {ok ? (
          <>
            <Link href="/avis" className={buttonClass}>
              Donner mon avis
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            {channelUrl ? (
              <a href={channelUrl} target="_blank" rel="noopener noreferrer" className={ghostButtonClass}>
                <WhatsAppIcon className="size-5" />
                Voir photos & vidéos sur WhatsApp
              </a>
            ) : null}
            {anotherLabel ? (
              <button type="button" onClick={onRestart} className="min-h-11 text-[14px] font-semibold underline decoration-salmon decoration-2 underline-offset-4">
                {anotherLabel}
              </button>
            ) : null}
          </>
        ) : status === "EXPIRED" ? (
          <button type="button" onClick={onRestart} className={buttonClass}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Recommencer
          </button>
        ) : (
          <Link href="/" className={ghostButtonClass}>
            Retour à l&apos;accueil
          </Link>
        )}
      </div>
    </div>
  );
}
