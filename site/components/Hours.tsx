"use client";

import type { Copy } from "@/content/ar";
import { business } from "@/lib/business";
import { fill, formatTime } from "@/lib/format";
import { shopNow, type DayKey } from "@/lib/hours";
import { useNow } from "@/lib/useNow";
import { Text } from "./Ltr";

const WEEK: DayKey[] = ["sat", "sun", "mon", "tue", "wed", "thu", "fri"];
const FROM = 7, TO = 20;
const hour = (t: string) => Number(t.slice(0, 2)) + Number(t.slice(3)) / 60;
const at = (h: number) => `${((h - FROM) / (TO - FROM)) * 100}%`;

/** The week on one time line. The break in the middle of the day is what people get wrong. */
export function Hours({ t, days }: { t: Copy["visit"]; days: Copy["days"] }) {
  const now = useNow();
  const shop = now ? shopNow(business.timezone, now) : null;
  const h = shop ? shop.minutes / 60 : 0;
  return (
    <div className="hours">
      <div className="hours-scale" aria-hidden="true">
        {["08:00", "13:00", "16:00", "19:30"].map((x) => (
          <span key={x} style={{ insetInlineStart: at(hour(x)) }}>
            <bdi dir="ltr">{formatTime(x)}</bdi>
          </span>
        ))}
      </div>
      <div className="hours-gap" aria-hidden="true">
        <span style={{ insetInlineStart: at(13), width: `${(3 / (TO - FROM)) * 100}%` }}>
          <b>{t.midday}</b>
        </span>
      </div>
      <ul>
        {WEEK.map((d) => {
          const slots = business.hours[d], today = shop?.day === d;
          return (
            <li key={d} data-today={today || undefined}>
              <span className="hours-day">{days[d]}</span>
              <span className="sr-only">{slots.length ? slots.map(([a, b]) => fill(t.to, { a: formatTime(a), b: formatTime(b) })).join(", ") : t.closed}</span>
              <span className="hours-line" aria-hidden="true">
                {slots.map(([a, b]) => (
                  <i key={a} style={{ insetInlineStart: at(hour(a)), width: `${((hour(b) - hour(a)) / (TO - FROM)) * 100}%` }} />
                ))}
                {!slots.length && <em>{t.closed}</em>}
                {today && h > FROM && h < TO && (
                  <b style={{ insetInlineStart: at(h) }}>
                    <span>{t.now}</span>
                  </b>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 font-semibold">
        <Text>{t.hours1}</Text>
      </p>
      <p className="font-semibold">{t.hours2}</p>
      <p className="mt-2 text-quiet">{t.note}</p>
    </div>
  );
}
