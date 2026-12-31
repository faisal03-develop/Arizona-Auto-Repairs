import type { Copy } from "@/content/ar";
import { business, PLUS_CODE, telHref } from "@/lib/business";
import { idFor, type Lang } from "@/lib/format";
import { CopyCode } from "./CopyCode";
import { Hours } from "./Hours";
import { Ltr, Text } from "./Ltr";

export function Visit({ lang, c }: { lang: Lang; c: Pick<Copy, "visit" | "days" | "hero"> }) {
  const id = idFor(lang), t = c.visit;
  return (
    <section id={id("visit")} aria-labelledby={id("visit-h")} className="later border-t border-line/60">
      <div className="wrap section grid gap-x-16 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 id={id("visit-h")} className="h2">
            {t.heading}
          </h2>
          <p className="mt-5 text-lg">
            <Text>{t.line}</Text>
          </p>
          <p className="plate" dir="ltr">
            {PLUS_CODE}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a href={business.map_url} target="_blank" rel="noopener noreferrer" className="btn btn-petrol">
              {t.map}
            </a>
            <CopyCode code={`${PLUS_CODE} Sharjah`} text={t.copy} done={t.copied} />
          </div>
          <a href={telHref} className="link mt-5 inline-flex min-h-11 flex-wrap items-center gap-x-2 text-lg font-semibold">
            {c.hero.call} <Ltr>{business.phone_display}</Ltr>
          </a>
        </div>
        <div className="lg:col-span-7">
          <h3 className="mb-4 text-xl font-bold text-petrol">{t.hours}</h3>
          <Hours t={t} days={c.days} />
        </div>
      </div>
    </section>
  );
}
