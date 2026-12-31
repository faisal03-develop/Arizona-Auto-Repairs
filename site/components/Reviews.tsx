"use client";

import { useState } from "react";
import type { Copy } from "@/content/ar";
import { fill, idFor, type Lang } from "@/lib/format";
import { Text } from "./Ltr";

const ALL = 622;
const COUNTS = { stars: 597, clean: 35, quick: 25, accident: 7 } as const;
type Key = keyof typeof COUNTS;

/** 622 small cars seen from above, one for each review. The chosen ones are painted. */
function Park({ across, chosen, id, rtl, className }: { across: number; chosen: number; id: string; rtl: boolean; className: string }) {
  const rows = Math.ceil(ALL / across), w = 14, h = 26;
  const cars = (n: number) => {
    const full = Math.floor(n / across), rest = n - full * across;
    return (
      <>
        <rect width={across * w} height={full * h} className="park-rows" />
        <rect y={full * h} width={rest * w} height={h} className="park-rows" />
      </>
    );
  };
  return (
    <svg viewBox={`0 0 ${across * w} ${rows * h}`} aria-hidden="true" className={className} style={rtl ? { transform: "scaleX(-1)" } : undefined}>
      <defs>
        {["plain", "full"].map((k) => (
          <pattern key={k} id={`${id}-${k}`} width={w} height={h} patternUnits="userSpaceOnUse">
            <path d="M3 5.500Q3 2.500 7 2.500T11 5.500V20.500Q11 23.500 7 23.500T3 20.500z" className={`park-${k}`} />
            <path d="M4.300 9.200Q7 7.800 9.700 9.200L9 11.700H5zM4.600 18.600Q7 19.600 9.400 18.600L8.800 16.900H5.200z" className={`park-${k}-glass`} />
          </pattern>
        ))}
      </defs>
      <g fill={`url(#${id}-plain)`}>{cars(ALL)}</g>
      <g fill={`url(#${id}-full)`}>{cars(chosen)}</g>
    </svg>
  );
}

export function Reviews({ lang, t }: { lang: Lang; t: Copy["reviews"] }) {
  const id = idFor(lang);
  const [pick, setPick] = useState<Key>("stars");
  return (
    <section id={id("reviews")} aria-labelledby={id("reviews-h")} className="later">
      <div className="wrap section">
        <h2 id={id("reviews-h")} className="h2 max-w-[16ch]">
          <Text>{t.heading}</Text>
        </h2>
        <p className="mt-5 max-w-[60ch] text-lg">
          <Text>{t.line}</Text>
        </p>
        <p id={id("reviews-each")} className="mt-8 text-quiet">
          {t.each}
        </p>
        <div role="group" aria-labelledby={id("reviews-each")} className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(COUNTS) as Key[]).map((k) => (
            <button key={k} type="button" aria-pressed={pick === k} onClick={() => setPick(k)} className="pick">
              {t.picks[k]} <b className="font-bold">{COUNTS[k]}</b>
            </button>
          ))}
        </div>
        <div role="img" aria-label={fill(t.picture, { n: COUNTS[pick], what: t.picks[pick] })} className="mt-6">
          <Park across={26} chosen={COUNTS[pick]} id={id("park-s")} rtl={lang === "ar"} className="w-full md:hidden" />
          <Park across={52} chosen={COUNTS[pick]} id={id("park-l")} rtl={lang === "ar"} className="hidden w-full md:block" />
        </div>
      </div>
    </section>
  );
}
