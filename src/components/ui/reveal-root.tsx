"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const KEYFRAMES: Keyframe[] = [
  { opacity: 0, transform: "translateY(75px)" },
  { opacity: 1, transform: "none" },
];

// Module-level so elements kept across client navigations are not animated twice.
const revealed = new WeakSet<Element>();

/**
 * Elements marked data-reveal rise into place when they enter the viewport.
 * Content stays visible without JavaScript: the hidden state only applies once html.js is set.
 * Optional per-element delay through the --reveal-delay custom property (e.g. "120ms").
 */
export function RevealRoot() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("js");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || revealed.has(entry.target)) continue;
          revealed.add(entry.target);
          const delay = parseFloat(getComputedStyle(entry.target).getPropertyValue("--reveal-delay")) || 0;
          entry.target.animate(KEYFRAMES, { duration: 900, delay, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const watch = () =>
      document.querySelectorAll("[data-reveal]").forEach((el) => {
        if (!revealed.has(el)) observer.observe(el);
      });
    watch();

    // Content streamed in later (Suspense) gets picked up too.
    const mutations = new MutationObserver(watch);
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, [pathname]);

  return null;
}
