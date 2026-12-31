"use client";

import { useRef, useState } from "react";
import type { Copy } from "@/content/ar";
import { idFor, type Lang } from "@/lib/format";
import { calm } from "@/lib/gl";
import { toggleZone, useReport } from "@/lib/report";
import { PATHS } from "@/lib/zone-paths";
import { SPOT, THIN, ZONES, type ZoneKey } from "@/lib/zones";
import { LightBoard } from "./LightBoard";
import { Tick } from "./Tick";

/** The chosen panels: the same car, dented and amber, seen through the shape of each panel. */
export function Marked({ zones, id, from }: { zones: ZoneKey[]; id: string; from?: Partial<Record<ZoneKey, [number, number]>> }) {
  return zones.map((z) => {
    const [x, y] = from?.[z] ?? SPOT[z];
    return (
      <g key={z} clipPath={`url(#${id}-${z})`}>
        <clipPath id={`${id}-${z}`}>
          <path d={PATHS[z]} />
        </clipPath>
        <clipPath id={`${id}-${z}-grow`}>
          <circle className="grow" cx={x} cy={y} r="420" />
        </clipPath>
        <g clipPath={`url(#${id}-${z}-grow)`}>
          <path d={PATHS[z]} className="fill-amber" />
          <image href="/paint/dented-840.webp" width="360" height="720" />
        </g>
      </g>
    );
  });
}

export function CarTop({ lang, t, label, picture }: { lang: Lang; t: Copy["zones"]; label: string; picture: React.ReactNode }) {
  const id = idFor(lang);
  const { zones, problems } = useReport();
  const stage = useRef<HTMLDivElement>(null);
  const [from, setFrom] = useState<Partial<Record<ZoneKey, [number, number]>>>({});
  // big panels first, so the thin ones lie on top with their wider touch area
  const order = [...ZONES].sort((a, b) => Number(THIN.includes(a)) - Number(THIN.includes(b)));

  function choose(z: ZoneKey, at?: [number, number]) {
    const spot = at ?? SPOT[z];
    setFrom((f) => ({ ...f, [z]: spot }));
    if (!zones.includes(z) && !calm()) {
      // the car takes the knock
      const dx = (180 - spot[0]) / 60, dy = (360 - spot[1]) / 110;
      stage.current?.animate(
        [{ transform: "none" }, { transform: `translate(${dx * 2.2}px, ${dy * 2.2}px)` }, { transform: `translate(${-dx}px, ${-dy}px)` }, { transform: "none" }],
        { duration: 340, easing: "cubic-bezier(.2,.8,.3,1)" },
      );
    }
    toggleZone(z);
  }

  return (
    <div ref={stage} className="car" dir="ltr">
      {picture}
      <svg viewBox="0 0 360 720" role="group" aria-label={label} aria-describedby={problems.includes("zones") ? id("zones-error") : undefined} className="car-zones">
        <Marked zones={zones} id={`mark-${lang}`} from={from} />
        {order.map((z) => {
          const on = zones.includes(z), [x, y] = SPOT[z];
          return (
            <g
              key={z}
              id={id(`zone-${z}`)}
              role="checkbox"
              aria-checked={on}
              aria-label={t[z]}
              tabIndex={0}
              className="zone"
              data-thin={THIN.includes(z) || undefined}
              onClick={(e) => {
                const r = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
                // a screen reader's click has no position of its own
                choose(z, e.detail ? [((e.clientX - r.left) / r.width) * 360, ((e.clientY - r.top) / r.height) * 720] : undefined);
              }}
              onKeyDown={(e) => {
                if (e.key !== " " && e.key !== "Enter") return;
                e.preventDefault();
                choose(z);
              }}
            >
              <path d={PATHS[z]} className="zone-hit" />
              <path d={PATHS[z]} className="zone-ring" />
              {!on && <path d={`M${x - 6} ${y}h12M${x} ${y - 6}v12`} className="zone-plus" />}
            </g>
          );
        })}
      </svg>
      <LightBoard />
      {zones.map((z) => (
        <span key={z} aria-hidden="true" dir="auto" className="tag" data-side={z.startsWith("left") ? "left" : z.startsWith("right") ? "right" : undefined} style={{ left: `${SPOT[z][0] / 3.6}%`, top: `${SPOT[z][1] / 7.2}%` }}>
          <Tick />
          {t[z]}
        </span>
      ))}
    </div>
  );
}
