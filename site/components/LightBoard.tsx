"use client";

import { useEffect, useRef } from "react";
import { BOARD, calm, clamp, pause, picture, start, zoneMask } from "@/lib/gl";
import { getReport, subscribe } from "@/lib/report";
import { SPOT, ZONES, type ZoneKey } from "@/lib/zones";

// Body shops find dents with a striped light: its lines run straight over a good panel and bend over
// a dent. Here the lines follow the mouse. On a touch screen they follow the page as it scrolls, and
// glide to a panel when it is tapped. Without WebGL the page simply has no light.
const FRAGMENT = `precision highp float; varying vec2 v; uniform sampler2D slopes, zones; uniform vec2 at; uniform float power;
${BOARD}
void main(){
  vec2 u=v*vec2(360.,720.); float hurt=texture2D(zones,v).r, shine=tile(slopes,v,2.,0.);
  float l=board(u,slope(leans(slopes,v,hurt)),at,vec2(104.,62.),14.)*smoothstep(.2,.95,shine);
  // colour never above its own opacity: some browsers drop pixels that are pure added light
  float a=min(l*power*.78,1.); gl_FragColor=vec4(vec3(.86,.97,1.)*a,a);
}`;

export function LightBoard() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (calm()) return;
    const canvas = ref.current!, stage = canvas.parentElement!;
    let on = true, frame = 0, seen = true, steered = 0, begun = 0;
    let draw: ((x: number, y: number, p: number) => void) | null = null;
    const amount = Object.fromEntries(ZONES.map((z) => [z, getReport().zones.includes(z) ? 1 : 0])) as Record<ZoneKey, number>;
    let mask: ReturnType<typeof zoneMask>, before = getReport().zones;
    const now = { x: 180, y: -80, p: 0 }, goal = { x: 180, y: -80, p: 0 };

    // where the light rests: the part of the car in the middle of the screen
    const rest = () => {
      const r = stage.getBoundingClientRect();
      goal.x = 180;
      goal.y = clamp(((innerHeight * 0.52 - r.top) / r.height) * 720, 90, 640);
    };
    function tick(ms: number) {
      frame = 0;
      if (!draw || !on) return;
      if (!begun) begun = ms;
      const age = ms - begun;
      if (age < 1900) {
        // one slow pass from nose to tail as a welcome
        const t = age / 1900;
        now.x = 180;
        now.y = -70 + 860 * t;
        now.p = 1;
        if (age > 1840) now.p = 0;
      } else {
        const pull = steered ? 0.2 : 0.07;
        now.x += (goal.x - now.x) * pull;
        now.y += (goal.y - now.y) * pull;
        now.p += (goal.p - now.p) * 0.08;
      }
      let moving = age < 1900 || Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > 0.3 || Math.abs(goal.p - now.p) > 0.01;
      for (const z of ZONES) {
        const to = getReport().zones.includes(z) ? 1 : 0;
        if (amount[z] !== to) {
          amount[z] = Math.abs(to - amount[z]) < 0.02 ? to : amount[z] + (to - amount[z]) * 0.14;
          moving = true;
        }
      }
      draw(now.x, now.y, now.p);
      if (moving && seen) frame = requestAnimationFrame(tick);
    }
    const wake = () => {
      if (draw && seen && !frame) frame = requestAnimationFrame(tick);
    };

    async function begin() {
      const g = start(canvas, FRAGMENT);
      if (!g) return;
      const slopes = await picture("slope").catch(() => null);
      if (!slopes || !on) return;
      await pause();
      if (!on) return;
      canvas.width = Math.min(900, Math.round(stage.clientWidth * Math.min(devicePixelRatio, 2)));
      canvas.height = canvas.width * 2;
      g.texture(0, "slopes", slopes);
      slopes.close();
      new Image().src = "/paint/dented-840.webp"; // ready for the first tap
      await pause();
      if (!on) return;
      mask = zoneMask(270);
      g.texture(1, "zones", mask((z) => [amount[z], 0, 0]));
      draw = (x, y, p) => {
        g.update(1, mask((z) => [amount[z], 0, 0]));
        g.set("at", x, y);
        g.set("power", p);
        g.draw();
      };
      rest();
      goal.p = 0.85;
      wake();
    }
    // wait until the page has settled, or someone starts using it
    const events = ["pointermove", "pointerdown", "keydown", "scroll"] as const;
    let asked = false;
    const go = () => {
      if (asked) return;
      asked = true;
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, go));
      begin();
    };
    const timer = setTimeout(go, 3200);
    events.forEach((e) => window.addEventListener(e, go, { passive: true }));

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = stage.getBoundingClientRect();
      steered = 1;
      goal.x = ((e.clientX - r.left) / r.width) * 360;
      goal.y = ((e.clientY - r.top) / r.height) * 720;
      goal.p = 1;
      wake();
    };
    const leave = () => {
      steered = 0;
      goal.p = 0.85;
      rest();
      wake();
    };
    const scroll = () => {
      if (steered) return;
      rest();
      wake();
    };
    const stop = subscribe(() => {
      const zones = getReport().zones, fresh = zones.find((z) => !before.includes(z));
      before = zones;
      if (fresh && !steered) [goal.x, goal.y] = SPOT[fresh];
      wake();
    });
    const io = new IntersectionObserver(([e]) => ((seen = e.isIntersecting), wake()));
    io.observe(stage);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      on = false;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, go));
      stop();
      io.disconnect();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="light-board" />;
}
