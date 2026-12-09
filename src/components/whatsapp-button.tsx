import { Camera } from "lucide-react";
import { WHATSAPP_URL } from "@/lib/config";

export function WhatsAppButton({ compact = false }: { compact?: boolean }) {
  const size = compact ? "min-h-14 text-base" : "min-h-20 text-lg";
  const base = `flex w-full items-center justify-center gap-3 rounded-2xl px-5 font-extrabold uppercase tracking-wide ${size}`;

  if (!WHATSAPP_URL) {
    return (
      <span
        aria-disabled="true"
        className={`${base} border-2 border-dashed border-mocha/40 bg-beige text-mocha/80`}
      >
        <Camera className="size-6 shrink-0" strokeWidth={2.25} aria-hidden="true" />
        Lien WhatsApp bientôt disponible
      </span>
    );
  }

  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`${base} bg-mocha text-ivory shadow-[0_6px_18px_-6px_rgb(111_78_55/0.5)] transition-transform duration-150 ease-out-expo active:scale-[0.99]`}
    >
      <Camera className="size-6 shrink-0" strokeWidth={2.25} aria-hidden="true" />
      Voir photos &amp; vidéos sur WhatsApp
    </a>
  );
}
