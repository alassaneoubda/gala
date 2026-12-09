import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { SectionHeading } from "@/components/ui/section-heading";
import { images } from "@/content/images";
import { getPublicSettings } from "@/server/services/settings";
import { VoteFlow } from "./vote-flow";

export const metadata: Metadata = {
  title: "Voter pour le défilé",
  description: "Vote pour ton participant préféré du défilé, avec son numéro. Un numéro WhatsApp, un vote.",
};

export default async function VotePage() {
  const s = await getPublicSettings();
  const whatsapp = s.voteMode !== "CODE";

  return (
    <>
      <PageHero
        title="Voter pour le défilé"
        subtitle="Un numéro, un vote, et c'est toi qui décides."
        image={images.podium.src}
        alt={images.podium.alt}
        crumb="Voter"
      />

      <section className="bg-ivory px-6 py-16 sm:px-8 lg:py-24" data-tone="salmon" aria-labelledby="voter-titre">
        <div className="mx-auto grid max-w-[1100px] gap-14 lg:grid-cols-[1fr_minmax(0,500px)] lg:gap-20">
          <div className="lg:order-2">
            <div className="bg-beige p-6 shadow-[var(--shadow-header)] sm:p-10">
              <h2 id="voter-titre" className="sr-only">
                Ton vote
              </h2>
              {s.voteOpen ? (
                <VoteFlow mode={s.voteMode} maxParticipants={s.maxParticipants} channelUrl={s.whatsappChannelUrl} />
              ) : (
                <div className="text-center">
                  <Clock className="mx-auto size-12 text-salmon" strokeWidth={1.5} aria-hidden="true" />
                  <p className="mt-5 font-display text-[1.8rem] leading-tight text-mocha">Le vote n&apos;est pas encore ouvert</p>
                  <span className="divider divider-center" aria-hidden="true" />
                  <p className="mx-auto max-w-[36ch] text-[15px] leading-relaxed">
                    Il ouvrira pendant la soirée, au moment du défilé. Garde cette page sous la main et reviens quand les
                    organisateurs l&apos;annoncent.
                  </p>
                  <Link
                    href="/avis"
                    className="mt-8 inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold underline decoration-salmon decoration-2 underline-offset-4"
                  >
                    En attendant, donne ton avis
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="lg:order-1 lg:pt-4">
            <SectionHeading>Comment ça marche</SectionHeading>
            <ol className="mt-8 space-y-6">
              {[
                ["Repère le numéro", "Chaque participant défile sous un numéro. Pas de nom, pas de photo : seulement le numéro."],
                whatsapp
                  ? ["Confirme sur WhatsApp", "Le site prépare un message. Tu l'envoies depuis ton WhatsApp, ça ne coûte rien de plus que ta connexion."]
                  : ["Saisis ton code", "Les organisateurs te remettent un code personnel de 8 caractères, valable pour un seul vote."],
                ["C'est enregistré", "La confirmation s'affiche sur cette page. Ton vote est définitif."],
              ].map(([title, body], i) => (
                <li key={title} className="flex gap-5">
                  <span className="font-display text-[2.2rem] leading-none text-salmon tabular" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="font-display text-[1.25rem] text-mocha">{title}</p>
                    <p className="mt-1 text-[15px] leading-relaxed">{body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-12 border-t border-mocha/15 pt-8">
              <p className="font-display text-[1.25rem] text-mocha">Un vote juste</p>
              <ul className="mt-4 space-y-3 text-[15px] leading-relaxed">
                <li className="flex gap-3">
                  <span className="mt-2.5 block size-1.5 shrink-0 bg-salmon" aria-hidden="true" />
                  {whatsapp ? "Un seul vote par numéro WhatsApp, vérifié par le serveur." : "Un seul vote par code, vérifié par le serveur."}
                </li>
                <li className="flex gap-3">
                  <span className="mt-2.5 block size-1.5 shrink-0 bg-salmon" aria-hidden="true" />
                  {whatsapp
                    ? "Ton numéro n'est jamais affiché : il est transformé en empreinte illisible avant d'être enregistré."
                    : "Le code n'est pas lié à ton identité."}
                </li>
                <li className="flex gap-3">
                  <span className="mt-2.5 block size-1.5 shrink-0 bg-salmon" aria-hidden="true" />
                  Les résultats sont annoncés par les organisateurs pendant la soirée.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
