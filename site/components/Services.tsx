"use client";

import { useEffect, useRef, useState } from "react";
import type { Copy } from "@/content/ar";
import { idFor, type Lang } from "@/lib/format";
import { calm, clamp } from "@/lib/gl";
import { CHAPTERS, repair, type Draw, type ToolAt } from "@/lib/repair";
import { getReport, subscribe, useReport } from "@/lib/report";
import { EXAMPLE } from "@/lib/zones";
import { Pic } from "./Pic";

/** The five services, told by one car. Scrolling repairs the panels the visitor has marked. */
export function Services({ lang, t }: { lang: Lang; t: Copy["services"] }) {
  const id = idFor(lang);
  const { zones } = useReport();
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLParagraphElement>(null);
  const sander = useRef<HTMLDivElement>(null);
  const gun = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [flat, setFlat] = useState(false); // no WebGL: show the still pictures instead

  useEffect(() => {
    if (calm() || flat) return;
    const box = scene.current!, cv = canvas.current!;
    let draw: Draw | null = null, on = true, near = false, asked = false, frame = 0, now = -1, was = -1;

    const goal = () => clamp(-box.getBoundingClientRect().top / Math.max(1, box.offsetHeight - innerHeight));
    const put = (el: HTMLElement, at: ToolAt, size: number, nose: [number, number], turn: number) => {
      const s = at.scale * size;
      el.style.opacity = String(at.on);
      el.style.transform = `translate(${at.x - nose[0] * s}px, ${at.y - nose[1] * s}px) rotate(${turn}deg) scale(${s})`;
      el.style.transformOrigin = `0 0`;
    };
    function tick() {
      frame = 0;
      if (!on || !draw) return;
      const to = goal();
      now = now < 0 || Math.abs(to - now) > 0.25 ? to : now + (to - now) * 0.18;
      if (Math.abs(to - now) < 0.0002) now = to;
      const width = cv.clientWidth, height = cv.clientHeight, dpr = Math.min(devicePixelRatio, width < 900 ? 2 : 1.5);
      const w = Math.round(width * dpr), h = Math.round(height * dpr);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      // the free part of the screen: below the words on a phone, beside them on a wide screen
      const r = text.current!.getBoundingClientRect(), v = cv.getBoundingClientRect();
      const wide = width >= 1024;
      const room = wide
        ? { width, height, x: lang === "ar" ? 24 : r.right - v.left + 24, y: 24, w: (lang === "ar" ? r.left - v.left : width - (r.right - v.left)) - 48, h: height - 48 }
        : { width, height, x: 0, y: r.bottom - v.top + 4, w: width, h: note.current!.offsetTop - (r.bottom - v.top) - 10 };
      const tools = draw(now, getReport().zones.length ? getReport().zones : EXAMPLE, room);
      put(sander.current!, tools.sander, 0.46, [60, 70], 0);
      put(gun.current!, tools.gun, 0.5, [20, 75], 0);
      const s = CHAPTERS.findLastIndex((c) => now >= c - 0.004);
      if (s !== was) setStep((was = s));
      if (near && now !== to) frame = requestAnimationFrame(tick);
    }
    const wake = () => {
      if (near && draw && !frame) frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (near && !asked) {
          asked = true;
          repair(cv)
            .then((d) => {
              if (!on) return;
              if (!d) return setFlat(true);
              draw = d;
              cv.dataset.ready = "";
              wake();
            })
            .catch(() => on && setFlat(true));
        }
        wake();
      },
      { rootMargin: "120% 0px" },
    );
    io.observe(box);
    const stop = subscribe(wake);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      on = false;
      cancelAnimationFrame(frame);
      io.disconnect();
      stop();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, [flat, lang]);

  return (
    <section id={id("services")} aria-labelledby={id("services-h")}>
      <div ref={scene} className="repair" data-flat={flat || undefined}>
        <div className="repair-view">
          <canvas ref={canvas} aria-hidden="true" className="repair-canvas" />
          <div ref={sander} aria-hidden="true" className="repair-tool" style={{ width: 150, height: 210 }}>
            <Pic name="sander" widths={[300]} ratio={[150, 210]} lazy className="size-full max-w-none" />
          </div>
          <div ref={gun} aria-hidden="true" className="repair-tool" style={{ width: 230, height: 150 }}>
            <Pic name="gun" widths={[460]} ratio={[230, 150]} lazy className="size-full max-w-none" />
          </div>
          <div className="wrap repair-layout">
            <div ref={text} className="repair-text">
              <h2 id={id("services-h")} className="repair-title">
                {t.heading}
              </h2>
              <ol className="repair-list">
                {t.items.map((s, i) => (
                  <li key={s.name} data-now={i === step || undefined} data-past={i < step || undefined}>
                    <Pic name={`still-${i + 1}`} widths={[480]} ratio={[4, 3]} lazy className="repair-still" />
                    <h3>{s.name}</h3>
                    <p>{s.what}</p>
                  </li>
                ))}
              </ol>
              <p className="repair-whose">{zones.length ? t.yours : t.example}</p>
            </div>
          </div>
          <p ref={note} className="repair-note">{t.note}</p>
        </div>
      </div>
    </section>
  );
}
