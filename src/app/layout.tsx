import type { Metadata, Viewport } from "next";
import { Playfair_Display, Poppins, Quicksand } from "next/font/google";
import { RevealRoot } from "@/components/ui/reveal-root";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "600", "700"],
});

const quicksand = Quicksand({
  variable: "--font-quicksand",
  subsets: ["latin"],
  weight: ["500"],
});

export const metadata: Metadata = {
  title: { default: "Gala des Adolescents", template: "%s · Gala des Adolescents" },
  description:
    "Adolescent, Visionnaire et Responsable. 24 – 25 décembre, 20h – 06h, Salle Royale de Grand-Bassam. Vote pour le défilé, donne ton avis, retrouve les photos sur WhatsApp.",
};

export const viewport: Viewport = {
  themeColor: "#6F4E37",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${playfair.variable} ${poppins.variable} ${quicksand.variable} antialiased`}>
      <body className="min-h-svh">
        <RevealRoot />
        {children}
      </body>
    </html>
  );
}
