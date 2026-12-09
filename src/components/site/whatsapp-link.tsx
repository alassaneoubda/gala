import { WhatsAppIcon } from "@/components/ui/icons";

export const WHATSAPP_LABEL = "Voir photos & vidéos sur WhatsApp";

type Variant = "solid" | "outline-ivory" | "outline-mocha" | "nav";

const base =
  "inline-flex items-center justify-center gap-2.5 text-center font-bold uppercase tracking-[0.12em] transition-[background-color,color,border-color,box-shadow,transform] duration-300 ease-(--ease-out-expo)";

const styles: Record<Variant, string> = {
  solid: "btn-salmon min-h-14 px-7 py-3 text-[13px]",
  "outline-ivory": "min-h-14 border-2 border-ivory px-7 py-3 text-[13px] text-ivory hover:bg-ivory hover:text-mocha",
  "outline-mocha": "min-h-14 border-2 border-mocha px-7 py-3 text-[13px] text-mocha hover:bg-mocha hover:text-ivory",
  nav: "min-h-10 border border-current px-4 py-2 text-[12px] hover:bg-salmon hover:border-salmon hover:text-white",
};

/**
 * The WhatsApp channel button shown on every page. Until the organiser saves the link
 * in the admin, it renders as a plain notice rather than a button that does nothing.
 */
export function WhatsAppLink({
  url,
  variant = "solid",
  label = WHATSAPP_LABEL,
  className = "",
}: {
  url: string;
  variant?: Variant;
  label?: string;
  className?: string;
}) {
  if (!url) {
    const size = variant === "nav" ? "min-h-10 px-4 py-2 text-[12px]" : "min-h-14 px-7 py-3 text-[12px]";
    return (
      <span
        className={`${base} ${size} border-2 border-dashed border-current opacity-80 ${className}`}
        aria-disabled="true"
        title="Le lien de la chaîne sera publié par les organisateurs"
      >
        <WhatsAppIcon className="size-5 shrink-0" />
        <span>{variant === "nav" ? "Photos bientôt" : "Photos & vidéos : lien bientôt disponible"}</span>
      </span>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${base} ${styles[variant]} ${className}`}
      aria-label={variant === "nav" ? `${WHATSAPP_LABEL} (nouvel onglet)` : undefined}
    >
      <WhatsAppIcon className="size-5 shrink-0" />
      <span>{label}</span>
    </a>
  );
}
