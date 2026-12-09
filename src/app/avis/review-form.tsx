"use client";

import { useActionState, useState, startTransition } from "react";
import { Send } from "lucide-react";
import { postReview, type ReviewState } from "@/app/actions";

const initial: ReviewState = { status: "idle" };

export function ReviewForm({ maxLength }: { maxLength: number }) {
  const [content, setContent] = useState("");
  const [state, action, pending] = useActionState(async (prev: ReviewState, formData: FormData) => {
    const result = await postReview(prev, formData);
    if (result.status === "success") setContent("");
    return result;
  }, initial);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="flex flex-col gap-4 rounded-3xl bg-beige p-5"
    >
      <label htmlFor="content" className="text-lg font-bold">
        Qu&apos;as-tu pensé du gala ?
      </label>
      <textarea
        id="content"
        name="content"
        required
        rows={4}
        maxLength={maxLength}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Écris ici…"
        aria-describedby="content-help"
        className="w-full resize-y rounded-2xl border-2 border-mocha/30 bg-ivory px-4 py-3 text-lg font-medium leading-relaxed text-mocha placeholder:text-mocha/45 focus:border-mocha focus:outline-none"
      />
      <div id="content-help" className="flex items-center justify-between gap-3 text-sm font-semibold">
        <span role="status" className="font-bold">
          {state.status === "success" && content === "" && "Merci, ton avis est publié !"}
          {state.status === "error" && state.message}
        </span>
        <span className="tabular shrink-0 text-mocha/70">
          {content.length}/{maxLength}
        </span>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="btn-salmon flex min-h-16 items-center justify-center gap-3 rounded-2xl text-xl font-extrabold uppercase tracking-wider"
      >
        <Send className="size-6" strokeWidth={2.25} aria-hidden="true" />
        {pending ? "Envoi…" : "Envoyer"}
      </button>
    </form>
  );
}
