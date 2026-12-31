"use client";

import type { Copy } from "@/content/ar";
import { business } from "@/lib/business";
import { fill, formatTime } from "@/lib/format";
import { openState } from "@/lib/hours";
import { useNow } from "@/lib/useNow";
import { Text } from "./Ltr";

export function OpenNow({ t, days, className = "" }: { t: Copy["open"]; days: Copy["days"]; className?: string }) {
  const now = useNow();
  let text = "\u00a0"; // keeps the line's height until the browser knows the time
  let open = false;
  if (now) {
    const s = openState(business.hours, business.timezone, now);
    open = s.open;
    if (s.open) text = fill(t.now, { time: formatTime(s.closesAt) });
    else if (s.nextDay) text = fill(s.inDays === 0 ? t.today : t.later, { day: days[s.nextDay], time: formatTime(s.opensAt) });
  }
  return (
    <p className={`flex items-start gap-2.5 font-semibold ${className}`}>
      <span aria-hidden="true" className={`mt-[0.45em] size-3 shrink-0 rounded-full border-2 border-petrol ${open ? "bg-petrol" : ""}`} />
      <span>
        <Text>{text}</Text>
      </span>
    </p>
  );
}
