"use client";

import type { Copy } from "@/content/ar";
import { business } from "@/lib/business";
import { prepare, go } from "@/lib/flow";
import { idFor, type Lang } from "@/lib/format";
import { DEMO_MODE, messageLines } from "@/lib/message";
import { startAgain, useReport } from "@/lib/report";
import { Ltr } from "./Ltr";

/** The message as it is written, and after the button, how it looks when it arrives. */
export function MessagePreview({ lang, c }: { lang: Lang; c: Pick<Copy, "message" | "preview" | "zones" | "name" | "hero"> }) {
  const id = idFor(lang);
  const { zones, car, insurance, photos, done } = useReport();
  const lines = messageLines({ zones, car, insurance, photos: photos.length }, c.message, c.zones, lang);
  const p = c.preview;

  return (
    <div id={id("message")} className="message scroll-mt-3" data-done={done || undefined}>
      <h2 id={id("message-h")} tabIndex={-1} className="mb-3 text-xl leading-snug font-bold text-petrol outline-none">
        {done ? p.heading : p.live}
      </h2>
      <div className="chat">
        <div className="chat-head">
          <svg viewBox="0 0 32 32" aria-hidden="true" className="size-10 shrink-0">
            <circle cx="16" cy="16" r="16" fill="var(--color-primer)" />
            <path d="M11 9.500q0-3 5-3t5 3v13q0 3-5 3t-5-3zM12.200 13q3.800-1.500 7.600 0l-1 3.200h-5.600zM13 21.500h6" fill="none" stroke="var(--color-petrol)" strokeWidth="1.600" />
          </svg>
          <p className="min-w-0 leading-tight">
            <span className="block font-semibold">{c.name}</span>
            <Ltr>{business.phone_display}</Ltr>
          </p>
        </div>
        <div className="chat-body">
          <div id={id("bubble")} className="bubble">
            {lines.map((line) => (
              <p key={line} className={line.startsWith("•") ? "bubble-damage" : ""}>
                <bdi>{line}</bdi>
              </p>
            ))}
          </div>
        </div>
      </div>
      {done && DEMO_MODE ? (
        <div className="mt-4">
          <p className="font-semibold">{p.demo}</p>
          <p className="mt-1">{p.reminder}</p>
          <button
            type="button"
            className="btn btn-line mt-4 w-full"
            onClick={() => {
              startAgain();
              go(id("damage"), { focus: id("zone-front_bumper"), block: "start" });
            }}
          >
            {p.again}
          </button>
        </div>
      ) : (
        <button type="button" id={id("prepare")} className="btn btn-petrol mt-4 w-full" onClick={() => prepare(lang)}>
          {c.hero.prepare}
        </button>
      )}
    </div>
  );
}
