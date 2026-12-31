import type { Metadata } from "next";
import Link from "next/link";
import ar from "@/content/ar";
import en from "@/content/en";
import { ConceptLabel } from "@/components/ConceptLabel";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arizona Auto Repairs Workshop | Concept",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <ConceptLabel text={ar.concept} />
        <main className="wrap section">
          <h1 className="h2">{ar.missing.heading}</h1>
          <p className="mt-4">
            <Link href="/ar" className="link">
              {ar.missing.home}
            </Link>
          </p>
          <p lang="en" dir="ltr" className="mt-8">
            {en.missing.heading}. {en.concept}{" "}
            <Link href="/en" className="link">
              {en.missing.home}
            </Link>
          </p>
        </main>
      </body>
    </html>
  );
}
