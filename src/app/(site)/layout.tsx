import { MobileBar } from "@/components/site/mobile-bar";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getPublicSettings } from "@/server/services/settings";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const settings = await getPublicSettings();
  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-salmon focus:px-5 focus:py-3 focus:text-white"
      >
        Aller au contenu
      </a>
      <SiteHeader title={settings.eventTitle} whatsappUrl={settings.whatsappChannelUrl} />
      <main id="contenu" className="relative z-10 bg-ivory">
        {children}
      </main>
      <SiteFooter settings={settings} />
      <MobileBar whatsappUrl={settings.whatsappChannelUrl} />
    </>
  );
}
