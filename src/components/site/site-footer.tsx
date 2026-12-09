import Link from "next/link";
import type { PublicSettings } from "@/server/services/settings";
import { WhatsAppLink } from "@/components/site/whatsapp-link";

/**
 * On large screens the footer is sticky at the bottom behind the page,
 * so it is revealed as the last section scrolls away (reference behaviour).
 */
export function SiteFooter({ settings }: { settings: PublicSettings }) {
  return (
    <footer className="z-0 bg-mocha text-ivory lg:sticky lg:bottom-0" data-tone="salmon">
      <div className="mx-auto grid max-w-[1300px] gap-12 px-6 pb-32 pt-16 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:pb-16 lg:pt-20">
        <div>
          <h2 className="text-[14px] font-bold uppercase tracking-[0.1em]">{settings.eventTitle}</h2>
          <p className="mt-5 text-[15px]">{settings.theme}</p>
          <p className="mt-3 text-[15px]">Une nuit de fête, de défilé et de partage pour les adolescents.</p>
        </div>

        <div>
          <h2 className="text-[14px] font-bold uppercase tracking-[0.1em]">Infos pratiques</h2>
          <dl className="mt-5 space-y-3 text-[15px]">
            <div>
              <dt className="sr-only">Date</dt>
              <dd>{settings.dates}</dd>
            </div>
            <div>
              <dt className="sr-only">Horaires</dt>
              <dd>{settings.hours}</dd>
            </div>
            <div>
              <dt className="sr-only">Lieu</dt>
              <dd>{settings.venue}</dd>
            </div>
          </dl>
        </div>

        <nav aria-label="Liens du pied de page">
          <h2 className="text-[14px] font-bold uppercase tracking-[0.1em]">Participer</h2>
          <ul className="mt-5 space-y-3 text-[15px]">
            <li>
              <Link href="/voter" className="underline-offset-4 hover:text-salmon hover:underline">
                Voter pour le défilé
              </Link>
            </li>
            <li>
              <Link href="/avis" className="underline-offset-4 hover:text-salmon hover:underline">
                Donner mon avis
              </Link>
            </li>
            <li>
              <Link href="/#infos" className="underline-offset-4 hover:text-salmon hover:underline">
                Infos pratiques
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="text-[14px] font-bold uppercase tracking-[0.1em]">Photos & vidéos</h2>
          <p className="mt-5 text-[15px]">Les photos et vidéos de la soirée sont partagées sur la chaîne WhatsApp du gala.</p>
          <WhatsAppLink url={settings.whatsappChannelUrl} variant="solid" className="mt-6 w-full sm:w-auto" />
        </div>
      </div>
      <div className="border-t border-ivory/15">
        <p className="mx-auto max-w-[1300px] px-6 py-6 text-[13px] sm:px-8">
          {settings.eventTitle} · {settings.venue}
        </p>
      </div>
    </footer>
  );
}
