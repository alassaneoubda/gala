/** Shared by server and client: "7" → "N°07". */
export function formatParticipant(n: number): string {
  return `N°${String(n).padStart(2, "0")}`;
}

export function formatVoterCode(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}

export function plural(n: number, one: string, many: string): string {
  return `${n.toLocaleString("fr-FR")} ${n > 1 ? many : one}`;
}
