import { notFound } from "next/navigation";
import ar from "@/content/ar";
import en from "@/content/en";
import { business, telHref } from "@/lib/business";
import { LANGS, type Lang } from "@/lib/format";
import { BottomBar } from "@/components/BottomBar";
import { ConceptLabel } from "@/components/ConceptLabel";
import { DamagePicker } from "@/components/DamagePicker";
import { Header } from "@/components/Header";
import { InsuranceSteps } from "@/components/InsuranceSteps";
import { Ltr, Text } from "@/components/Ltr";
import { OpenNow } from "@/components/OpenNow";
import { Pic } from "@/components/Pic";
import { Reviews } from "@/components/Reviews";
import { Services } from "@/components/Services";
import { Visit } from "@/components/Visit";

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang: param } = await params;
  if (!LANGS.includes(param as Lang)) notFound();
  const lang = param as Lang;
  const c = lang === "ar" ? ar : en;

  return (
    <>
      <ConceptLabel text={c.concept} />
      <Header name={c.name} other={c.otherLang} lang={lang} />
      <main>
        <section id={`picker-${lang}`} aria-labelledby={`picker-h-${lang}`}>
          <DamagePicker
            lang={lang}
            c={{ zones: c.zones, picker: c.picker, form: c.form, message: c.message, preview: c.preview, name: c.name, hero: c.hero }}
            intro={
              <>
                <h1 id={`picker-h-${lang}`} className="h1">
                  {c.hero.headline}
                </h1>
                <p className="mt-2 max-w-[40ch] text-lg lg:mt-4 lg:text-xl">{c.hero.line}</p>
                <OpenNow t={c.open} days={c.days} className="mt-4 hidden lg:flex" />
                <a href={telHref} className="btn btn-line mt-6 hidden flex-wrap gap-x-2 lg:inline-flex">
                  {c.hero.call} <Ltr>{business.phone_display}</Ltr>
                </a>
                <p className="mt-6 hidden text-quiet lg:block">
                  <Text>{c.hero.hurt}</Text>
                </p>
              </>
            }
            under={
              <div className="mb-6 text-center lg:hidden">
                <p className="text-quiet">
                  <Text>{c.hero.hurt}</Text>
                </p>
                <OpenNow t={c.open} days={c.days} className="mt-2 justify-center" />
              </div>
            }
            picture={<Pic name="shine" widths={[560, 840]} ratio={[1, 2]} sizes="(min-width: 1024px) 400px, 360px" priority className="block w-full" />}
          />
        </section>
        <Services lang={lang} t={c.services} />
        <InsuranceSteps lang={lang} t={c.insurance} />
        <Reviews lang={lang} t={c.reviews} />
        <Visit lang={lang} c={{ visit: c.visit, days: c.days, hero: c.hero }} />
      </main>
      <footer className="on-petrol bg-petrol-deep pb-20 text-panel lg:pb-0">
        <div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-2 py-8">
          <p>{c.name}</p>
          <p>{c.footer}</p>
        </div>
      </footer>
      <BottomBar lang={lang} c={{ picker: c.picker, hero: c.hero, preview: c.preview }} />
    </>
  );
}
