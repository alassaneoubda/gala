import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { GalleryCarousel } from "@/components/site/home/gallery-carousel";
import { ZigzagRow } from "@/components/site/home/zigzag-row";
import { WhatsAppLink } from "@/components/site/whatsapp-link";
import { CubeLink } from "@/components/ui/cube-link";
import { RingCta } from "@/components/ui/ring-cta";
import { SectionHeading } from "@/components/ui/section-heading";
import { images } from "@/content/images";
import { getPublicSettings } from "@/server/services/settings";

const actionLink =
  "inline-flex min-h-14 items-center gap-3 px-7 text-[13px] font-bold uppercase tracking-[0.12em] btn-salmon";

export default async function HomePage() {
  const s = await getPublicSettings();

  return (
    <>
      {/* Hero: full-screen photo under the transparent header */}
      <section className="relative isolate flex h-svh max-h-[900px] min-h-[560px] items-center justify-center overflow-hidden bg-mocha text-ivory" data-tone="salmon">
        <Image src={images.hero.src} alt={images.hero.alt} fill priority sizes="100vw" placeholder="blur" className="-z-10 object-cover" />
        <div className="absolute inset-0 -z-10 bg-mocha/60" aria-hidden="true" />
        <div className="px-6 text-center">
          <h1 className="font-display text-[2.75rem] font-bold leading-[1.08] sm:text-[3.4rem] lg:text-[4rem]">{s.eventTitle}</h1>
          <p className="mx-auto mt-5 max-w-[30ch] font-accent text-[1.45rem] leading-snug sm:text-[2rem]">{s.theme}</p>
          <p className="mt-7 text-[13px] font-semibold uppercase tracking-[0.18em]">
            {s.dates} · {s.venue}
          </p>
        </div>
        <a href="#le-gala" className="absolute bottom-24 left-1/2 -translate-x-1/2 lg:bottom-10" aria-label="Faire défiler vers la présentation">
          <span className="relative block h-[42px] w-[26px] rounded-full border-2 border-ivory" aria-hidden="true">
            <span className="mouse-wheel absolute left-1/2 top-2 block h-2 w-[3px] rounded-full bg-ivory" />
          </span>
        </a>
      </section>

      {/* Info row + presentation */}
      <section id="le-gala" className="bg-ivory" data-tone="salmon" aria-labelledby="le-gala-titre">
        <div className="mx-auto max-w-[1100px] px-6 py-20 sm:px-8 lg:py-28">
          <div data-reveal className="flex flex-col gap-10 border-b border-mocha/15 pb-14 lg:flex-row lg:items-center lg:justify-between">
            <dl className="grid gap-8 sm:grid-cols-3 sm:gap-12">
              <div>
                <dt className="text-[16px] font-semibold text-salmon">Date</dt>
                <dd className="mt-1 text-[15px]">{s.dates}</dd>
              </div>
              <div>
                <dt className="text-[16px] font-semibold text-salmon">Horaires</dt>
                <dd className="mt-1 text-[15px] tabular">{s.hours}</dd>
              </div>
              <div>
                <dt className="text-[16px] font-semibold text-salmon">Lieu</dt>
                <dd className="mt-1 text-[15px]">{s.venue}</dd>
              </div>
            </dl>
            <CubeLink href="/voter" icon={<ArrowRight className="size-4" aria-hidden="true" />}>
              Voter pour le défilé
            </CubeLink>
          </div>

          <div className="grid gap-14 pt-14 lg:grid-cols-2 lg:gap-20">
            <div data-reveal>
              <SectionHeading id="le-gala-titre">Le Gala</SectionHeading>
              <p className="mt-5 text-[15px] leading-[1.75]">
                Le {s.eventTitle} réunit les jeunes pour une nuit de fête, du soir du 24 décembre jusqu&apos;au petit matin du 25 :
                se retrouver, défiler, voter pour son participant préféré et garder des souvenirs à partager.
              </p>
            </div>
            <div data-reveal style={{ ["--reveal-delay" as string]: "120ms" }}>
              <SectionHeading>Le Thème</SectionHeading>
              <p className="mt-5 text-[15px] leading-[1.75]">
                « {s.theme} » : trois mots pour dire qui nous sommes, ce que nous voyons pour demain et la manière dont nous
                voulons agir. Chaque partie de la soirée en porte un.
              </p>
            </div>
          </div>
        </div>
      </section>

      <ZigzagRow title="Adolescent" lead="Être soi, ensemble." photo={images.adolescents} field="mocha">
        <p>
          L&apos;adolescence n&apos;est pas une salle d&apos;attente. C&apos;est le moment où l&apos;on apprend qui l&apos;on est, avec ses amis, sa
          famille et sa foi. Ce soir, on la célèbre telle qu&apos;elle est : pleine d&apos;énergie, de questions et de rires.
        </p>
      </ZigzagRow>

      <ZigzagRow title="Visionnaire" lead="Voir plus loin que ce soir." photo={images.amis} field="salmon" reverse>
        <p>
          Être visionnaire, c&apos;est oser imaginer demain : ses études, ses projets, la personne que l&apos;on veut devenir. Le gala est
          une invitation à rêver grand et à se donner les moyens d&apos;y arriver.
        </p>
      </ZigzagRow>

      <ZigzagRow title="Responsable" lead="Agir pour soi et pour les autres." photo={images.groupe} field="mocha">
        <p>
          Une vision ne vaut que par les choix de chaque jour. Être responsable, c&apos;est tenir parole, prendre soin des autres et
          assumer ses actes, sur la piste comme dans la vie.
        </p>
      </ZigzagRow>

      <ZigzagRow
        id="defile"
        title="Le Défilé"
        lead="Ils défilent, c'est toi qui votes."
        photo={images.podium}
        field="salmon"
        reverse
        action={
          <Link href="/voter" className={actionLink}>
            Voter pour le défilé
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      >
        <p>
          Chaque participant défile sous un numéro. Pas de photo, pas de nom : tu votes uniquement avec le numéro de ton préféré.
        </p>
        <p>Un numéro WhatsApp, un vote : chaque vote est vérifié par le serveur, impossible de voter deux fois.</p>
      </ZigzagRow>

      <ZigzagRow
        id="ton-avis"
        title="Ton avis"
        lead="Dis-nous tout, sans ton nom."
        photo={images.table}
        field="mocha"
        action={
          <Link href="/avis" className={actionLink}>
            Donner mon avis
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      >
        <p>
          Un moment préféré, une idée pour l&apos;an prochain, un merci ? Laisse un avis anonyme : pas de nom, pas d&apos;email, pas de
          numéro, juste tes mots.
        </p>
      </ZigzagRow>

      <ZigzagRow
        id="photos"
        title="Photos & vidéos"
        lead="Revis la soirée sur WhatsApp."
        photo={images.arche}
        field="salmon"
        reverse
        action={<WhatsAppLink url={s.whatsappChannelUrl} />}
      >
        <p>
          Les photos et les vidéos du gala sont partagées sur la chaîne WhatsApp. Abonne-toi pour les retrouver dès qu&apos;elles
          sont publiées.
        </p>
      </ZigzagRow>

      {/* Gallery on salmon */}
      <section className="bg-salmon py-20 lg:py-28" data-tone="mocha" aria-labelledby="galerie-titre">
        <div className="mx-auto mb-12 max-w-[1100px] px-6 sm:px-8">
          <SectionHeading id="galerie-titre" tone="ivory" center>
            L&apos;esprit de la soirée
          </SectionHeading>
          <p className="mx-auto mt-4 max-w-[52ch] text-center text-[15px] text-ivory">
            Photos d&apos;illustration. Les vraies photos du gala seront publiées sur la chaîne WhatsApp.
          </p>
        </div>
        <GalleryCarousel
          photos={[images.defile, images.tapisJeune, images.robe, images.jeune, images.tapisTenue, images.masques, images.honneur, images.piste]}
        />
      </section>

      {/* In brief */}
      <section id="infos" className="bg-beige px-6 py-20 sm:px-8 lg:py-28" data-tone="salmon" aria-labelledby="infos-titre">
        <div data-reveal className="mx-auto max-w-[760px] text-center">
          <SectionHeading id="infos-titre" center size="lg">
            Le Gala en bref
          </SectionHeading>
          <p className="mx-auto mt-6 max-w-[58ch] text-[15px] leading-[1.75]">
            Tout ce qu&apos;il faut savoir pour la soirée, sur une seule page. Garde-la ouverte : le vote et les avis se font ici,
            depuis ton téléphone.
          </p>
          <dl className="mt-12 grid gap-px bg-mocha/15 text-left sm:grid-cols-2">
            {[
              ["Date", s.dates],
              ["Horaires", s.hours],
              ["Lieu", s.venue],
              ["Thème", s.theme],
              ["Vote", "Avec le numéro du participant, un vote par personne"],
              ["Avis", "Anonymes, visibles par tous"],
            ].map(([term, value]) => (
              <div key={term} className="bg-beige p-6">
                <dt className="text-[13px] font-bold uppercase tracking-[0.12em] text-salmon">{term}</dt>
                <dd className="mt-2 text-[15px]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Ring CTAs */}
      <section className="bg-ivory px-6 py-20 lg:py-28" data-tone="salmon" aria-label="Participer">
        <div className="mx-auto flex max-w-[900px] flex-col items-center justify-center gap-12 sm:flex-row sm:gap-16">
          <div data-reveal>
            <RingCta href="/voter" overline="Allez, vote !" title="Voter pour le défilé" ring="salmon" />
          </div>
          <div data-reveal style={{ ["--reveal-delay" as string]: "120ms" }}>
            <RingCta href="/avis" overline="Dis-nous tout" title="Donner mon avis" ring="mocha" />
          </div>
        </div>
      </section>

      {/* Image tiles (reference: previous / next project) */}
      <nav className="grid sm:grid-cols-2" aria-label="Aller plus loin" data-tone="salmon">
        <Tile href="/#infos" title="Infos pratiques" caption="Date, horaires, lieu" photo={images.hero} />
        {s.whatsappChannelUrl ? (
          <Tile href={s.whatsappChannelUrl} external title="Photos WhatsApp" caption="Rejoindre la chaîne" photo={images.piste} />
        ) : (
          <Tile href="/#photos" title="Photos WhatsApp" caption="Lien bientôt disponible" photo={images.piste} />
        )}
      </nav>
    </>
  );
}

function Tile({
  href,
  title,
  caption,
  photo,
  external = false,
}: {
  href: string;
  title: string;
  caption: string;
  photo: (typeof images)[keyof typeof images];
  external?: boolean;
}) {
  const content = (
    <>
      <Image
        src={photo.src}
        alt=""
        fill
        sizes="(min-width: 640px) 50vw, 100vw"
        placeholder="blur"
        className="-z-10 object-cover transition-transform duration-[1.2s] ease-(--ease-out-expo) group-hover:scale-105"
      />
      <span className="absolute inset-0 -z-10 bg-mocha/65 transition-colors duration-500 group-hover:bg-mocha/45" aria-hidden="true" />
      <span className="text-center">
        <span className="block font-display text-[1.9rem] leading-tight">{title}</span>
        <span className="mt-2 inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em]">
          {caption}
          {external ? <ArrowUpRight className="size-4" aria-hidden="true" /> : <ArrowRight className="size-4" aria-hidden="true" />}
        </span>
      </span>
    </>
  );
  const className = "group relative isolate flex h-[300px] items-center justify-center overflow-hidden text-ivory lg:h-[380px]";
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {content}
    </a>
  ) : (
    <Link href={href} className={className}>
      {content}
    </Link>
  );
}
