import "server-only";
import { unstable_rethrow } from "next/navigation";

export const SERVER_UNAVAILABLE = "Le serveur ne répond pas pour le moment. Réessaie dans quelques secondes.";

/**
 * Server Actions return a readable error instead of crashing the page when the database is
 * unreachable. Next.js control flow (redirect, notFound) is rethrown untouched.
 */
export async function withServerErrors<T extends { ok: boolean }>(
  run: () => Promise<T>,
  fallback: (message: string) => T,
): Promise<T> {
  try {
    return await run();
  } catch (error) {
    unstable_rethrow(error);
    console.error("[server action]", error);
    return fallback(SERVER_UNAVAILABLE);
  }
}
