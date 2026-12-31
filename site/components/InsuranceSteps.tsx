"use client";

import { useEffect, useRef, useState } from "react";
import type { Copy } from "@/content/ar";
import { idFor, type Lang } from "@/lib/format";
import { calm, clamp } from "@/lib/gl";
import { useReport } from "@/lib/report";
import { EXAMPLE } from "@/lib/zones";
import { Marked } from "./CarTop";
import { Pic } from "./Pic";
import { Text } from "./Ltr";

const GATE = 3; // the car waits here, at step 4, until the insurer says yes

export function InsuranceSteps({ lang, t }: { lang: Lang; t: Copy["insurance"] }) {
  const id = idFor(lang);
  const { zones } = useReport();
  const list = useRef<HTMLOListElement>(null);
  const car = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [near, setNear] = useState(false); // the picture of the damage loads only when the car is close

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setNear(true), io.disconnect()), { rootMargin: "150% 0px" });
    io.observe(list.current!);
    return () => io.disconnect();
  }, []);

  // The car drives down the lane as the page scrolls, and stops at the barrier.
  useEffect(() => {
    const steps = [...list.current!.children] as HTMLElement[], el = car.current!;
    if (calm()) return;
    let frame = 0, near = false, y = -1;
    const tick = () => {
      frame = 0;
      const box = list.current!.getBoundingClientRect(), long = el.offsetHeight;
      const eye = innerHeight * 0.6 - box.top; // the line on the screen the car follows
      const gate = steps[GATE].offsetTop + steps[GATE].offsetHeight - 8;
      const lifted = eye > gate + 70;
      let to = clamp(eye - long / 2, 0, box.height - long);
      if (!lifted) to = Math.min(to, gate - long - 12);
      y = y < 0 ? to : y + (to - y) * 0.14;
      if (Math.abs(to - y) < 0.3) y = to;
      el.style.transform = `translateY(${y}px)`;
      setOpen(lifted);
      const nose = y + long * 0.8;
      setAt(Math.max(0, steps.findLastIndex((s) => s.offsetTop <= nose)));
      if (near && y !== to) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (near && !frame) frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => ((near = e.isIntersecting), wake()), { rootMargin: "20% 0px" });
    io.observe(list.current!);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, []);

  return (
    <section id={id("insurance")} aria-labelledby={id("insurance-h")} className="later on-petrol bg-petrol text-panel">
      <div className="wrap section grid gap-x-16 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 id={id("insurance-h")} className="h2 text-panel lg:sticky lg:top-16">
            {t.heading}
          </h2>
        </div>
        <div className="lg:col-span-7">
          <div className="lane">
            <div className="lane-road" aria-hidden="true">
              <div ref={car} className="lane-car" data-fixed={at === t.steps.length - 1 || undefined}>
                <Pic name="clean-down" widths={[240]} ratio={[1, 2]} lazy className="block w-full" />
                <Pic name="shine-down" widths={[240]} ratio={[1, 2]} lazy className="lane-new block w-full" />
                <svg viewBox="0 0 360 720">
                  {near && <Marked zones={zones.length ? zones : EXAMPLE} id={`lane-${lang}`} />}
                </svg>
              </div>
            </div>
            <ol ref={list} className="lane-steps">
              {t.steps.map((s, i) => (
                <li key={s} data-now={i === at || undefined}>
                  <span aria-hidden="true" className="lane-number">
                    {i + 1}
                  </span>
                  <p>{s}</p>
                  {i === GATE && (
                    <span aria-hidden="true" className="gate" data-open={open || undefined}>
                      <i />
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-10 text-lg font-semibold">
            <Text>{t.bring}</Text>
          </p>
          <p className="mt-3">{t.note}</p>
        </div>
      </div>
    </section>
  );
}
