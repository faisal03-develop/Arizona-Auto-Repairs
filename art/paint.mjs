// Colour, shine and wear. look: "petrol", "amber", "metal", "primer". Dust and small marks stop it looking new.
import { clamp, fbm, mix, noise, smooth, blur, hash } from "./sculpt.mjs";
import { M } from "./car.mjs";
import { CX, outline } from "./shape.mjs";
const lerp = (a, b, t) => a.map((q, i) => mix(q, b[i], t));
const SAND = [0.42, 0.34, 0.25], STEEL = [0.27, 0.275, 0.285], GREY = [0.27, 0.3, 0.3], FILLER = [0.36, 0.28, 0.235];
export const COAT = { petrol: [0.004, 0.058, 0.078], amber: [0.95, 0.225, 0.0004], shine: [0.0012, 0.043, 0.053] };

/** What you can see through the glass: dashboard, wheel on the left, seats, rear shelf. */
function inside(x, y) {
  const u = x - CX, seat = (cx, cy, w, h) => smooth(1.5, -1.5, Math.hypot(Math.max(Math.abs(u - cx) - w + 6, 0), Math.max(Math.abs(y - cy) - h + 6, 0)) - 6);
  let c = 0.006;
  c = mix(c, 0.03, smooth(262, 256, y + 0.002 * u * u) * smooth(215, 235, y)); // dashboard
  c = mix(c, 0.012, smooth(3, 1, Math.abs(y - 252 + 0.002 * u * u)));
  const w = Math.hypot(u + 38, (y - 270) * 1.5);
  c = mix(c, 0.06, smooth(1.6, 0.6, Math.abs(w - 17)));
  c = mix(c, 0.04, smooth(6, 4, w));
  for (const sx of [-38, 38]) { c = mix(c, 0.05, seat(sx, 296, 22, 16)); c = mix(c, 0.05, seat(sx, 372, 24, 13)); c = mix(c, 0.055, seat(sx, 505, 17, 9)); }
  c = mix(c, 0.035, smooth(516, 520, y) * smooth(556, 552, y)); // rear shelf
  if (y > 516) for (const sx of [-42, 42]) c = mix(c, 0.012, smooth(9, 8, Math.hypot(u - sx, (y - 534) * 1.4)));
  return c;
}

export function paint(f, { look = "petrol", dust = 1, hurt = true } = {}) {
  const { W, HT, s, H, x0, y0 } = f, n = W * HT;
  const C = (f.C = new Uint8Array(n * 4)), P = (f.P = new Uint8Array(n * 2));
  // "shine" is the petrol car as it leaves the shop: new lacquer, no dust, no chips. The amber panels lie on
  // that car on the first screen, so they get the same lacquer.
  const fresh = look === "shine" || look === "amber", painted = look === "petrol" || fresh;
  if (fresh) dust = 0;
  // orange peel in the lacquer, roughness in primer, grain in the ground
  for (let j = 0, i = 0; j < HT; j++) for (let k = 0; k < W; k++, i++) {
    const x = x0 + (k + 0.5) / s, y = y0 + (j + 0.5) / s, m = f.M[i];
    if (m === M.paint) H[i] += fresh ? 0 : painted ? 0.014 * noise(x * 0.9, y * 0.9) + 0.05 * fbm(x * 0.05, y * 0.05, 2) : 0.05 * noise(x * 2.4, y * 2.4);
    if (m === M.paper) H[i] += 0.12 * noise(x * 1.8, y * 1.8);
  }
  const low = blur(H, W, HT, 2.4 * s);
  for (let j = 0, i = 0; j < HT; j++) for (let k = 0; k < W; k++, i++) {
    const x = x0 + (k + 0.5) / s, y = y0 + (j + 0.5) / s, m = f.M[i], t = f.T[i];
    const big = fbm(x * 0.018 + 4, y * 0.018, 4), mid = fbm(x * 0.09, y * 0.09 + 12, 4), fine = noise(x * 2.1, y * 2.1);
    const nook = clamp((low[i] - H[i]) * 0.5), side = smooth(16, 3, -outline(x, y)) * (f.Z ? 1 : 0);
    let c = [0.5, 0.5, 0.5], ro = 0.9, me = 0, coat = 0;
    let dirt = dust * (0.05 + 0.13 * smooth(0.42, 0.7, big * 0.6 + mid * 0.4) + 0.32 * nook + 0.14 * side);
    // no dusty clouds on the lacquer: this is a car that leaves a paint shop
    if (m === M.paint && painted) dirt = dust * (0.015 + 0.02 * mid + 0.3 * nook + 0.09 * side);
    const glassy = f.Z?.[i] === 3 || f.Z?.[i] === 9;
    if (m === M.ground) { c = [0.8, 0.8, 0.8]; dirt = 0; }
    else if (m === M.paint) {
      if (painted) {
        c = look === "amber" ? [0.86, 0.182, 0.0003] : COAT[look].slice(); // deeper under the bright lamps
        me = look === "shine" ? 0.5 : look === "petrol" ? 0.42 : 0.12; ro = fresh ? 0.36 : 0.42; coat = 1;
        if (look === "petrol") c = lerp(c, [0.008, 0.11, 0.14], 0.35);
        // stone chips on the nose, swirl marks from washing
        if (!fresh && y < 150 && noise(x * 0.9, y * 0.9) > 0.93 && noise(x * 0.12, y * 0.12) > 0.45) { c = GREY; coat = 0.3; me = 0; }
        const cut = f.S[i];
        if (cut > 0) {
          const deep = smooth(0.55, 0.95, cut);
          c = lerp(c, lerp([0.36, 0.38, 0.38], [0.6, 0.6, 0.6], deep), cut); me = mix(me, deep * 0.8, cut); ro = mix(ro, 0.5, cut); coat *= 1 - cut;
        }
        // dirt packs into the folds
        if (hurt) dirt += 0.5 * f.Dm[i] * smooth(0.5, 0.75, mid) * (f.S[i] > 0 ? 0.6 : 0.25) * (look === "amber" ? 0.45 : 1);
      } else if (look === "primer") {
        c = [0.29, 0.325, 0.325].map((q) => q * (0.93 + 0.1 * mid + 0.05 * fine)); ro = 0.72; dirt *= 0.1;
        const mist = smooth(0.62, 0.68, noise(x * 1.7, y * 1.7) * 0.6 + mid * 0.4); c = c.map((q) => q * (1 - 0.12 * mist)); // guide coat
      } else {
        // sanded back: petrol, a ring of primer, a dark ring of base coat, then steel with filler in the low places
        const rag = fbm(x * 0.11 + 40, y * 0.11, 4) - 0.5, near = clamp(f.Dm[i] * 1.15 + 0.75 * rag * smooth(0, 0.35, f.Dm[i]));
        // the sander turns as it goes, so the scratches run in short arcs
        const arc = (q, k) => { const g = 6.283 * noise(x * 0.028 + q * 31, y * 0.028 + q * 17) * 1.6, co = Math.cos(g), si = Math.sin(g); return noise((x * co + y * si) * 0.13 + q * 7, (y * co - x * si) * k); };
        const swirl = clamp(0.5 + 1.1 * (0.4 * arc(1, 2.4) + 0.35 * arc(2, 3.1) + 0.25 * arc(3, 1.7) - 0.5));
        c = lerp(COAT.petrol, [0.055, 0.12, 0.13], 0.8).map((q) => q * (0.75 + 0.55 * swirl)); ro = 0.62; me = 0;
        const grey = smooth(0.12, 0.2, near), dark = smooth(0.27, 0.32, near), bare = smooth(0.33, 0.4, near);
        c = lerp(c, GREY.map((q) => q * (0.85 + 0.3 * swirl)), grey); c = lerp(c, [0.12, 0.13, 0.13], dark);
        c = lerp(c, STEEL.map((q) => q * (0.3 + 1.35 * swirl)), bare); me = 0.95 * bare; ro = mix(ro, 0.36 + 0.2 * swirl, bare);
        const fill = smooth(0.8, 0.86, f.Dm[i] * 1.1 + 0.9 * (fbm(x * 0.03 + 80, y * 0.11, 4) - 0.5)) * smooth(0.5, 0.62, near);
        c = lerp(c, FILLER.map((q) => q * (0.86 + 0.22 * swirl)), fill); me *= 1 - fill; ro = mix(ro, 0.85, fill); dirt *= 0.25;
      }
    } else if (m === M.glass) {
      const v = inside(x, y); c = [v, v * 1.02, v * 1.04]; ro = 0.4; coat = 1; dirt *= 0.35;
      if (look === "amber" && glassy) { c = lerp(COAT.amber, c, 0.12).map((q) => q * (0.6 + 6 * v)); }
      const cr = f.K[i]; if (cr) { c = lerp(c, [0.75, 0.78, 0.78], cr * 0.95); coat *= 1 - 0.7 * cr; ro = 0.8; }
    } else if (m === M.rubber) { c = [0.012, 0.012, 0.013]; ro = 0.6; }
    else if (m === M.plastic) { const g = 0.017 + 0.022 * Math.max(0, t); c = [g, g, g]; ro = 0.5; }
    else if (m === M.blind) { c = [0.003, 0.003, 0.004]; dirt *= 0.4; }
    else if (m === M.chrome) { c = [0.7, 0.7, 0.71]; ro = 0.22; me = 1; dirt *= 0.4; }
    else if (m === M.lamp) { const g = 0.34 + 0.42 * t + 0.05 * Math.sin(x * 2.4); c = [g, g, g * 1.03].map((q) => clamp(q, 0.03, 0.9)); me = 0.5; ro = 0.35; coat = 1; if (f.S[i] > 0) { c = lerp(c, [0.7, 0.7, 0.7], f.S[i]); coat *= 0.4; } }
    else if (m === M.red) { c = [0.3 + 0.25 * t, 0.006, 0.008]; ro = 0.4; coat = 1; }
    else if (m === M.paper) { c = [0.4, 0.27, 0.155].map((q) => q * (0.86 + 0.16 * mid + 0.1 * noise(x * 0.25, y * 2.6) + 0.06 * fine)); ro = 0.85; dirt = 0; }
    else if (m === M.tape) { c = [0.78, 0.74, 0.6].map((q) => q * (0.94 + 0.16 * t)); ro = 0.7; dirt = 0; }
    else if (m === M.dark) { c = [0.02, 0.021, 0.022]; ro = 0.55; }
    else if (m === M.cast) { c = [0.42, 0.42, 0.43].map((q) => q * (0.8 + 0.3 * fine)); ro = 0.42; me = 0.9; }
    else if (m === M.steel) { c = [0.5, 0.49, 0.47]; ro = 0.35; me = 1; }
    else if (m === M.tank) { c = [0.5, 0.51, 0.49]; ro = 0.4; coat = 0.6; }
    else if (m === M.blue) { c = [0.03, 0.12, 0.42]; ro = 0.4; coat = 0.6; }
    else if (m === M.petrol) { c = COAT.petrol; ro = 0.35; coat = 1; }
    // in the primer picture lamps, glass and trim stay under paper
    dirt = clamp(dirt, 0, 0.75);
    c = lerp(c, SAND, dirt * 0.55); ro = mix(ro, 0.95, dirt); coat *= 1 - 0.75 * dirt; me *= 1 - dirt;
    for (let q = 0; q < 3; q++) C[i * 4 + q] = Math.round(255 * Math.sqrt(clamp(c[q])));
    C[i * 4 + 3] = Math.round(255 * clamp(ro, 0.05, 1));
    P[i * 2] = Math.round(255 * clamp(me)); P[i * 2 + 1] = Math.round(255 * clamp(coat));
  }
  void hash;
  return f;
}
