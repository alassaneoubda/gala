"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircleHeart, Vote } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/icons";

const item =
  "flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors";

/** Fixed bottom bar on phones (reference: APPELER / EMAIL / DEVIS). */
export function MobileBar({ whatsappUrl }: { whatsappUrl: string }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Actions rapides"
      className="fixed inset-x-0 bottom-0 z-40 flex h-[calc(64px+env(safe-area-inset-bottom))] bg-mocha pb-[env(safe-area-inset-bottom)] text-ivory shadow-header lg:hidden"
    >
      <Link href="/voter" aria-current={pathname === "/voter" ? "page" : undefined} className={`${item} bg-salmon text-white`}>
        <Vote className="size-6" strokeWidth={1.75} aria-hidden="true" />
        Voter
      </Link>
      <Link href="/avis" aria-current={pathname === "/avis" ? "page" : undefined} className={`${item} aria-[current=page]:text-salmon`}>
        <MessageCircleHeart className="size-6" strokeWidth={1.75} aria-hidden="true" />
        Avis
      </Link>
      {whatsappUrl ? (
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={item} aria-label="Voir photos et vidéos sur WhatsApp (nouvel onglet)">
          <WhatsAppIcon className="size-6" />
          Photos
        </a>
      ) : (
        <span className={`${item} opacity-50`} aria-disabled="true" title="Lien WhatsApp bientôt disponible">
          <WhatsAppIcon className="size-6" />
          Bientôt
        </span>
      )}
    </nav>
  );
}
