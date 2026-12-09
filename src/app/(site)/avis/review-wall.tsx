"use client";

import { useCallback, useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { Send } from "lucide-react";
import { Alert, buttonClass, FieldError, inputClass, Spinner } from "@/components/ui/form";
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from "@/components/ui/turnstile";
import { plural } from "@/lib/format";
import { publishReview } from "./actions";

type Review = { id: string; content: string; createdAt: string };

const MAX = 500;
const MIN = 3;
const POLL_MS = 8000;
// Our own review is shown at once; the polled list (CDN-cached a few seconds) catches up within this delay.
const OWN_GRACE_MS = 30_000;

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Abidjan",
});

export function ReviewWall({ initial, open }: { initial: Review[]; open: boolean }) {
  const [reviews, setReviews] = useState(initial);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [stale, setStale] = useState(false);
  const own = useRef(new Map<string, { review: Review; at: number }>());
  const known = useRef(new Set(initial.map((r) => r.id)));

  const merge = useCallback((server: Review[]) => {
    const ids = new Set(server.map((r) => r.id));
    const now = Date.now();
    const extra: Review[] = [];
    for (const [id, { review, at }] of own.current) {
      if (ids.has(id) || now - at > OWN_GRACE_MS) own.current.delete(id);
      else extra.push(review);
    }
    const next = [...extra, ...server].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const added = next.filter((r) => !known.current.has(r.id)).map((r) => r.id);
    next.forEach((r) => known.current.add(r.id));
    if (added.length) setFresh(new Set(added));
    setReviews(next);
  }, []);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function poll() {
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch("/api/reviews");
          if (!res.ok) throw new Error(String(res.status));
          const data = (await res.json()) as { reviews: Review[] };
          if (!stopped) {
            merge(data.reviews);
            setStale(false);
          }
        } catch {
          if (!stopped) setStale(true);
        }
      }
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    }

    function onVisible() {
      if (document.visibilityState === "visible" && !stopped) {
        clearTimeout(timer);
        poll();
      }
    }

    timer = setTimeout(poll, POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [merge]);

  const onPublished = useCallback(
    (review: Review) => {
      own.current.set(review.id, { review, at: Date.now() });
      merge(reviews.filter((r) => r.id !== review.id));
    },
    [merge, reviews],
  );

  return (
    <div className="grid gap-14 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-20">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="bg-beige p-6 shadow-[var(--shadow-header)] sm:p-10">
          <h2 className="font-display text-[1.8rem] leading-tight text-mocha">Laisse ton avis</h2>
          <span className="divider" aria-hidden="true" />
          {open ? (
            <ReviewForm onPublished={onPublished} />
          ) : (
            <p className="text-[15px] leading-relaxed">Les avis sont fermés pour le moment. Tu peux toujours lire ceux déjà publiés.</p>
          )}
        </div>
      </div>

      <section aria-labelledby="avis-liste">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="avis-liste" className="font-display text-[1.8rem] leading-tight text-mocha">
            Ce qu&apos;ils en disent
          </h2>
          <p className="flex items-center gap-2 text-[13px]" aria-live="polite">
            <span className={`block size-2 rounded-full ${stale ? "bg-mocha/40" : "pulse-dot bg-salmon"}`} aria-hidden="true" />
            {stale ? "Connexion perdue, nouvel essai bientôt" : `${plural(reviews.length, "avis", "avis")} · en direct`}
          </p>
        </div>
        <span className="divider" aria-hidden="true" />

        {reviews.length === 0 ? (
          <div className="mt-6 border-2 border-dashed border-mocha/25 px-6 py-14 text-center">
            <p className="font-display text-[1.4rem] text-mocha">Pas encore d&apos;avis</p>
            <p className="mt-2 text-[15px]">Le premier message, c&apos;est peut-être le tien.</p>
          </div>
        ) : (
          <ul className="mt-6 space-y-4">
            {reviews.map((r) => (
              <li key={r.id} className={`bg-beige px-6 py-5 ${fresh.has(r.id) ? "review-in" : ""}`}>
                <p className="whitespace-pre-line text-[15px] leading-relaxed text-mocha [overflow-wrap:anywhere]">{r.content}</p>
                <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-salmon">
                  <time dateTime={r.createdAt}>{timeFormat.format(new Date(r.createdAt))}</time>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ReviewForm({ onPublished }: { onPublished: (r: Review) => void }) {
  const [content, setContent] = useState("");
  const [website, setWebsite] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();
  const turnstile = useRef<TurnstileHandle>(null);
  const id = useId();
  const length = content.trim().length;
  const near = length > MAX - 50;

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    const invalid = length < MIN ? "Écris au moins quelques mots." : length > MAX ? `Ton avis dépasse ${MAX} caractères.` : null;
    setFieldError(invalid);
    if (invalid) return;
    if (TURNSTILE_SITE_KEY && !token) {
      setError("Vérification anti-robot en cours, réessaie dans un instant.");
      return;
    }
    startTransition(async () => {
      try {
        const result = await publishReview({ content, website, turnstile: token });
        if (result.ok) {
          setContent("");
          setSuccess(true);
          onPublished(result.review);
        } else {
          setError(result.error);
        }
      } catch {
        setError("Connexion impossible. Vérifie ta connexion internet et réessaie.");
      } finally {
        turnstile.current?.reset();
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <p className="text-[14px] leading-relaxed">
        Anonyme : pas de nom, pas d&apos;email, pas de numéro. Les liens ne sont pas acceptés. Les messages irrespectueux sont retirés.
      </p>
      <div>
        <label htmlFor={id} className="block text-[14px] font-semibold text-mocha">
          Ton message
        </label>
        <textarea
          id={id}
          name="content"
          rows={6}
          value={content}
          maxLength={MAX + 100}
          disabled={pending}
          onChange={(e) => {
            setContent(e.target.value);
            setSuccess(false);
          }}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={`${id}-count${fieldError ? ` ${id}-err` : ""}`}
          className={`${inputClass} mt-2 resize-y leading-relaxed`}
          placeholder="Mon moment préféré, une idée, un merci…"
        />
        <div className="mt-2 flex justify-end">
          <p id={`${id}-count`} className={`text-[13px] tabular ${length > MAX ? "font-bold text-salmon" : ""}`} aria-live={near ? "polite" : "off"}>
            {length} / {MAX}
          </p>
        </div>
        <FieldError id={`${id}-err`}>{fieldError}</FieldError>
      </div>

      <div className="absolute -left-[9999px] size-px overflow-hidden" aria-hidden="true">
        <label>
          Site web
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      <Turnstile ref={turnstile} action="review" onToken={setToken} />
      {error ? <Alert>{error}</Alert> : null}
      {success ? <Alert tone="success">Merci ! Ton avis est publié.</Alert> : null}
      <button type="submit" className={`${buttonClass} w-full`} disabled={pending}>
        {pending ? <Spinner /> : <Send className="size-4" aria-hidden="true" />}
        {pending ? "Publication…" : "Publier mon avis"}
      </button>
    </form>
  );
}
