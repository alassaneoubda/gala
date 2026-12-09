import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Manrope } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppBar } from "@/components/whatsapp-bar";
import "./globals.css";

const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  weight: ["600", "800"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

export const metadata: Metadata = {
  title: "Gala des Adolescents",
  description:
    "Adolescent, Visionnaire et Responsable — 24-25 décembre, Salle Royale de Grand-Bassam. Vote pour le défilé et donne ton avis.",
};

export const viewport: Viewport = {
  themeColor: "#6F4E37",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${bodoni.variable} ${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ivory text-mocha">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-36 pt-8">
          {children}
        </main>
        <WhatsAppBar />
      </body>
    </html>
  );
}
