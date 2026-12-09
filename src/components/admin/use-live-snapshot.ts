"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AdminLiveSnapshot } from "@/app/api/admin/results/route";

export type LiveState = { data: AdminLiveSnapshot; error: string | null };

/** Polls the admin results every few seconds while the tab is visible. */
export function useLiveSnapshot(initial: AdminLiveSnapshot, intervalMs = 4000): LiveState {
  const [state, setState] = useState<LiveState>({ data: initial, error: null });
  const router = useRouter();

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function poll() {
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch("/api/admin/results", { cache: "no-store" });
          if (res.status === 401) {
            router.replace("/admin/login");
            return;
          }
          if (!res.ok) throw new Error(String(res.status));
          const data = (await res.json()) as AdminLiveSnapshot;
          if (!stopped) setState({ data, error: null });
        } catch {
          if (!stopped) setState((s) => ({ ...s, error: "Connexion perdue, nouvel essai…" }));
        }
      }
      if (!stopped) timer = setTimeout(poll, intervalMs);
    }

    function onVisible() {
      if (document.visibilityState === "visible" && !stopped) {
        clearTimeout(timer);
        poll();
      }
    }

    timer = setTimeout(poll, intervalMs);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [intervalMs, router]);

  return state;
}
