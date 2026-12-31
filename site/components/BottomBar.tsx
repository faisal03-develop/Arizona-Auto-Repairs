"use client";

import type { Copy } from "@/content/ar";
import { telHref } from "@/lib/business";
import { next } from "@/lib/flow";
import { plural, type Lang } from "@/lib/format";
import { useReport } from "@/lib/report";
import { Text } from "./Ltr";

/** Phones only: how many areas are chosen, and the next thing to do. */
export function BottomBar({ lang, c }: { lang: Lang; c: Pick<Copy, "picker" | "hero" | "preview"> }) {
  const { zones, car, done } = useReport();
  const n = zones.length;
  return (
    <div className="bottom-bar on-petrol">
      <a href={telHref} aria-label={c.hero.call} className="bar-call">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
          <path d="M5 3h4l2 5-2.500 2a12 12 0 0 0 5.500 5.500l2-2.500 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </a>
      <p className="bar-count" data-on={n > 0 || undefined}>
        <span key={n}>
          <Text>{n ? plural(n, c.picker.chosen, lang) : (c.picker.chosen.zero ?? "")}</Text>
        </span>
      </p>
      <button type="button" className="bar-next" onClick={() => next(lang)}>
        {done ? c.preview.live : n && car.trim() ? c.hero.prepare : c.picker.next}
      </button>
    </div>
  );
}
