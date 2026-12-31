"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { idFor, type Lang } from "@/lib/format";

// The two languages differ in height, so remember the section on screen and its offset,
// not the raw scroll position.
let place: { id: string; top: number } | null = null;

function rememberPlace() {
  const sections = [...document.querySelectorAll<HTMLElement>("main > section[id]")].filter((s) => s.offsetParent);
  const current = sections.findLast((s) => s.getBoundingClientRect().top <= 80);
  place = { id: current?.id.replace(/-\w+$/, "") ?? "", top: current?.getBoundingClientRect().top ?? 0 };
}

/** Shows the name of the other language, in that language. */
export function LangSwitch({ text, lang }: { text: string; lang: Lang }) {
  const link = useRef<HTMLAnchorElement>(null);
  const to: Lang = lang === "ar" ? "en" : "ar";

  useLayoutEffect(() => {
    if (!place) return;
    const { id, top } = place;
    place = null;
    const section = id ? document.getElementById(idFor(lang)(id)) : null;
    if (section) window.scrollBy({ top: section.getBoundingClientRect().top - top, behavior: "instant" });
    link.current?.focus({ preventScroll: true });
  }, [lang]);

  return (
    <Link ref={link} href={`/${to}`} lang={to} hrefLang={to} dir={to === "ar" ? "rtl" : "ltr"} scroll={false} prefetch onNavigate={rememberPlace} className="lang">
      {text}
    </Link>
  );
}
