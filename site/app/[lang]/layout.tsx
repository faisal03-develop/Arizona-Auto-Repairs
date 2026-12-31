import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { IBM_Plex_Sans_Arabic, IBM_Plex_Sans } from "next/font/google";
import "../globals.css";

const plexar = IBM_Plex_Sans_Arabic({ weight: ["400", "600", "700"], subsets: ["arabic", "latin"], variable: "--f-plexar", display: "swap" });
const plex = IBM_Plex_Sans({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--f-plex", display: "swap", preload: false });

const LANGS = ["ar", "en"];

export const metadata: Metadata = {
  title: "Arizona Auto Repairs Workshop | Concept",
  description: "Concept website by Faisal. Not the official site.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#0B4F5C" };

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!LANGS.includes(lang)) notFound();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${plexar.variable} ${plex.variable}`}>
      <body>{children}</body>
    </html>
  );
}
