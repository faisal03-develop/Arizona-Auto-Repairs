// Builds the car as a height map with materials, and the damage as dents in the same metal.
import { box, circle, clamp, fbm, Field, hash, mix, noise, poly, smooth } from "./sculpt.mjs";
import { CX, E, full, half, heightAt, other, outline, ZONES, ZONE_KEYS } from "./shape.mjs";

export const M = { ground: 1, paint: 2, glass: 3, rubber: 4, plastic: 5, lamp: 6, red: 7, chrome: 8, blind: 9, paper: 10, tape: 11, cast: 12, tank: 13, blue: 14, dark: 15, steel: 16, petrol: 17 };
/** A line with a width, as a shape. */
export const line = (pts, w) => {
  const f = (x, y) => {
    let d = 1e9;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], ex = bx - ax, ey = by - ay;
      const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1));
      d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t));
    }
    return d - w;
  };
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  f.bb = [Math.min(...xs) - w, Math.min(...ys) - w, Math.max(...xs) + w, Math.max(...ys) + w];
  return f;
};
/** Calls fn once for every point within reach of a line, with its distance. */
const follow = (f, pts, reach, fn) => {
  const near = new Map();
  for (let i = 0; i < pts.length - 1; i++) {
    const l = line([pts[i], pts[i + 1]], 0);
    f.each(l.bb, reach, (x, y, k) => { const d = l(x, y); if (d < reach && d < (near.get(k)?.[2] ?? 1e9)) near.set(k, [x, y, d]); });
  }
  for (const [k, [x, y, d]] of near) fn(x, y, k, d);
};
const inset = (shape, d) => { const f = (x, y) => shape(x, y) + d; f.bb = shape.bb; return f; };
const both = (fn) => { fn((x) => CX + x, 1); fn((x) => CX - x, -1); };
export const zoneShape = Object.fromEntries(ZONE_KEYS.map((k) => [k, poly(ZONES[k])]));

// ---- damage. Each zone has its own kind. x, y in drawing units, sizes in the same.
const D = {
  // [x, y, long, short, turn, depth]
  dents: [
    [258, 92, 40, 30, 0.7, 15], [222, 74, 34, 17, 0.1, 8], // front bumper, right corner
    [205, 128, 46, 30, -0.5, 8.5], [150, 176, 30, 20, 0.6, 4], // bonnet
    [204, 402, 32, 25, 0.4, 6.5], [158, 340, 13, 11, 0.4, 1.7], [176, 446, 9, 8, 0, 1], [214, 330, 9, 8, 0, 1.1], // roof
    [81, 300, 60, 13, 1.57, 5], [78, 170, 28, 17, 1.4, 7], // left side, front
    [80, 455, 42, 14, 1.6, 6], [80, 560, 26, 18, 1.5, 6],
    [280, 172, 44, 20, 1.5, 9], [279, 322, 34, 12, 1.57, 4],
    [281, 440, 44, 13, 1.55, 6], [276, 575, 24, 16, 1.4, 5],
    [150, 606, 36, 20, 0.2, 8], [216, 590, 15, 12, 0.4, 1.7], // boot
    [128, 640, 40, 20, -0.2, 11], [232, 651, 24, 12, 0.1, 5], // rear bumper
  ],
  // buckled folds: a crest with a valley beside it
  folds: [
    [[236, 104], [212, 128], [176, 142], [144, 170]], [[232, 112], [226, 150], [212, 178]],
    [[120, 600], [150, 611], [190, 606]], [[272, 128], [277, 172], [272, 214]], [[236, 84], [262, 96], [274, 118]],
    [[100, 636], [130, 645], [165, 646]], [[82, 420], [84, 456], [80, 492]], [[278, 410], [276, 442], [280, 470]],
  ],
  // scrapes: [points, width]
  scrapes: [
    [[[238, 76], [262, 90], [276, 110]], 8], [[[206, 68], [232, 73]], 4],
    [[[71.500, 268], [71, 300], [71.500, 352]], 2.4], [[[75, 285], [74, 340]], 1.2], [[[74, 150], [72, 190]], 3.5],
    [[[72, 420], [71, 470]], 3], [[[74, 540], [77, 575]], 4],
    [[[287, 150], [289, 196]], 4.5], [[[288, 290], [288, 356]], 1.8],
    [[[288, 410], [288, 480]], 2.4], [[[284, 402], [285, 492]], 1],
    [[[106, 644], [128, 652], [156, 654]], 6],
  ],
  cracks: [{ zone: "windscreen", at: [214, 250], reach: 74, seed: 3 }, { zone: "rear_window", at: [146, 520], reach: 66, seed: 8 }],
};
/** Star cracks: spokes that bend, joined by broken rings. */
function crackLines({ at: [cx, cy], reach, seed }) {
  const out = [], spokes = 13, r = (i) => hash(seed * 97 + i);
  const ends = [];
  for (let i = 0; i < spokes; i++) {
    let a = ((i + r(i) * 0.7) / spokes) * 6.283, x = cx, y = cy;
    const pts = [[x, y]], far = reach * (0.35 + 0.85 * r(i + 40));
    for (let k = 0; k < 7; k++) { a += (r(i * 9 + k + 80) - 0.5) * 0.35; x += (Math.cos(a) * far) / 7; y += (Math.sin(a) * far * 0.8) / 7; pts.push([x, y]); }
    ends.push(pts); out.push(pts);
  }
  for (const [ring, k] of [[0.7, 1], [1.4, 2], [2.4, 3]].entries()) void ring, void k;
  for (const k of [1, 2, 3]) for (let i = 0; i < spokes; i++) if (r(i * 5 + k * 31) > 0.12 * k) out.push([ends[i][k], ends[(i + 1) % spokes][k]]);
  return out;
}

function ground(f) { f.H.fill(0); f.M.fill(M.ground); }

/** hurt: 0 or 1. masked: paper over everything. */
export function car({ s = 2, hurt = false, masked = false, open = false, area = { w: 360, h: 720 } } = {}) {
  const f = new Field({ ...area, s });
  ground(f);
  const mirrors = [];
  // body
  f.each([60, 50, 300, 670], 0, (x, y, k) => {
    const h = heightAt(x, y);
    if (h > 0) { f.H[k] = h; f.M[k] = M.paint; }
  });

  // ---- lamps, grille and dark trim, set into the surface
  const skin = (shape, mat, { sink = 0, soft = 0.8, tone } = {}) => f.press(shape, -sink, { soft, mat, tone });
  const inBody = (shape) => { const g = (x, y) => Math.max(shape(x, y), outline(x, y) + 2.2); g.bb = shape.bb; return g; };
  skin(inBody(poly(half([[-46, 58], [46, 58], [44, 70], [-44, 70]]), 1)), M.plastic, { sink: 3, tone: (x, y) => (Math.sin(x * 1.5) > 0.2 ? 0.8 : -0.4) });
  both((m, d) => {
    const lamp = inBody(poly([[m(52), 73], [m(70), 79], [m(90), 92], [m(102), 111], [m(97), 113], [m(82), 102], [m(64), 91], [m(50), 85]], 2.5));
    skin(lamp, M.rubber, { sink: 1.2 });
    skin(inset(lamp, 1.3), M.lamp, { sink: -0.5, tone: (x, y) => { const u = Math.abs(x - CX); return Math.max(0.9 * smooth(6.5, 4.5, Math.hypot(u - 70, y - 86)), 0.8 * smooth(6, 4, Math.hypot(u - 86, y - 97))) - 0.35 * smooth(8.5, 7, Math.min(Math.hypot(u - 70, y - 86), Math.hypot(u - 86, y - 97))); } });
    const tail = inBody(poly([[m(66), 644], [m(82), 636], [m(98), 621], [m(103), 625], [m(97), 640], [m(80), 650], [m(64), 653]], 2));
    skin(tail, M.rubber, { sink: 1 });
    skin(inset(tail, 1.1), M.red, { sink: -0.4, tone: (x) => (Math.sin(x * 2.2) > 0 ? 0.25 : 0) });
    void d;
  });

  // ---- glass, each pane in its black rubber
  const pane = (pts, rubber = 2.2) => {
    const sh = poly(pts);
    skin(sh, M.rubber, { sink: 1, soft: 0.6 });
    skin(inset(sh, rubber), M.glass, { sink: -0.25, soft: 0.6 });
    return inset(sh, rubber);
  };
  const shrink = (e, da, dy) => e.map(([a, y]) => [a - da, y + dy]);
  const bent = (e, edge) => e.filter(([a]) => a <= edge); // stops before the corner
  const screen = [...full(shrink(bent(E.cowl, 80), 0, 9)), ...half(shrink(E.pillarA.slice(5, -5), 5.5, 0)), ...half(bent(E.roofFront, 58).reverse().map(([a, y]) => [a, y - 1.5])), ...other(bent(E.roofFront, 58).slice(1).map(([a, y]) => [a, y - 1.5])), ...other(shrink(E.pillarA.slice(5, -5), 5.5, 0)).reverse()];
  pane(screen, 2.6);
  const rearPane = [...full(bent(E.roofRear, 56).map(([a, y]) => [a, y + 2])), ...half(shrink(E.pillarC.slice(4, -6), 6.5, 0)), ...half(bent(E.bootFront, 72).reverse().map(([a, y]) => [a, y - 5])), ...other(bent(E.bootFront, 72).slice(1).map(([a, y]) => [a, y - 5])), ...other(shrink(E.pillarC.slice(4, -6), 6.5, 0)).reverse()];
  pane(rearPane, 2.6);
  both((m) => {
    // side glass with the thin roof rail above and the door top below
    const p = (l) => l.map(([a, y]) => [m(a), y]);
    pane(p([[84.500, 262], [76, 296], [74.500, 330], [74.500, 380], [91.500, 380], [91.500, 330], [89, 272]]), 1.6);
    pane(p([[74.500, 388], [74.500, 430], [72.500, 470], [76, 494], [88, 494], [91.500, 440], [91.500, 388]]), 1.6);
    // bright strip along the bottom of the glass
    f.press(line(p([[89, 262], [92.800, 330], [92.800, 440], [89, 498]]), 0.7), 0.7, { soft: 0.4, mat: M.chrome });
  });
  // dark cowl under the screen, and the wipers
  f.press(poly([...full(shrink(bent(E.cowl, 82), 0, 0.6)), ...full(shrink(bent(E.cowl, 80), 0, 9.5)).reverse()]), -2.5, { soft: 0.8, mat: M.plastic, tone: (x) => (Math.sin(x * 1.9) > 0.3 ? -0.5 : 0.2) });
  const lie = (x, y, up) => heightAt(x, y) + up;
  const rod = (a, b, r, up, mat) => {
    const n = 14, pts = Array.from({ length: n + 1 }, (_, i) => [mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]);
    for (let i = 0; i < n; i++) f.tube([pts[i], pts[i + 1]], r, lie(...pts[i], up), mat);
  };
  if (!masked) for (const [px, tx] of [[118, 188], [196, 262]]) {
    f.prism(circle(px, 224 + ((px - CX) / 60) ** 2, 3), lie(px, 226, 1.4), M.plastic, { bevel: 1 });
    rod([px, 224], [tx - 14, 232.500], 1, 1.4, M.plastic);
    rod([px + 8, 229 + ((px - CX) / 70) ** 2], [tx, 233 + ((tx - CX) / 70) ** 2], 1.1, 1, M.rubber);
  }
  // door mirrors on short arms
  both((m) => {
    f.prism(poly([[m(100), 246], [m(114), 243], [m(114), 252], [m(100), 256]], 1), 106, M.plastic, { bevel: 2 });
    const sh = poly([[m(113), 239], [m(124), 239], [m(131), 243], [m(133), 250], [m(129), 256], [m(114), 258]], 2.4);
    mirrors.push(sh);
    f.prism(sh, 118, M.paint, { bevel: 8, top: (x, y) => -0.05 * (y - 246) ** 2 * 0.25 });
    f.press(line([[m(114), 257], [m(129), 255.500]], 1.2), -3, { soft: 0.5, mat: M.plastic });
  });

  // ---- shut lines
  const gap = (pts, w = 0.55, deep = 3.2) => follow(f, pts, w + 0.5, (x, y, k, d) => {
    if (f.M[k] === M.ground) return;
    const t = smooth(w + 0.45, w - 0.45, d);
    f.H[k] -= deep * t;
    if (t > 0.5) f.M[k] = M.blind;
  });
  gap(full(E.bonnetFront)); gap(full(E.bootRear)); gap(full(E.bootFront.filter(([a]) => a < 79)).map(([x, y]) => [x, y + 3]));
  both((m) => {
    const p = (l) => l.map(([a, y]) => [m(a), y]);
    gap(p(E.bonnetSide)); gap(p(E.bumperSide)); gap(p(E.bootSide.filter(([, y]) => y > 551))); gap(p(E.bumperRear));
    gap(p([[93, 262], [100, 266], [106, 272], [111, 276]])); // front door, front edge
    gap(p([[70, 384], [92, 384], [111, 384]]), 0.7);
    gap(p([[92, 494], [98, 497], [104, 488], [108, 478], [111, 474]]));
    f.press(line(p([[60, 304], [62.500, 340], [63, 390], [61.500, 440], [58, 468]]), 0.7), -1.6, { soft: 0.5, mat: M.rubber }); // roof joints
    // door handles
    for (const y of [358, 462]) {
      const z = heightAt(m(101.500), y);
      f.press(box(m(101.500), y, 7, 17, 3), -2.2, { soft: 1 });
      f.prism(box(m(101.800), y, 3.4, 18, 1.6), z + 1.7, M.paint, { bevel: 1.4 });
    }
  });
  // fuel flap on the right, aerial on the roof, washer jets
  const flap = box(CX + 97, 520, 12, 17, 3.5);
  f.press((() => { const g = (x, y) => Math.abs(flap(x, y)) - 0.4; g.bb = flap.bb; return g; })(), -1.6, { soft: 0.4, mat: M.blind });
  if (!masked) {
    f.prism(poly([[CX - 3.500, 474], [CX, 454], [CX + 3.500, 474]], 1.4), 178, M.paint, { bevel: 4, top: (x, y) => -Math.abs(x - CX) * 1.2 + (y - 474) * 0.3 });
    for (const x of [142, 218]) f.prism(box(x, 205, 5, 3, 1.2), heightAt(x, 205) + 1, M.plastic, { bevel: 0.8 });
  }

  if (open) bay(f);

  // which zone, for every point
  f.Z = new Uint8Array(f.W * f.HT);
  ZONE_KEYS.forEach((k, i) => {
    const p = ZONES[k];
    for (let row = 0; row < f.HT; row++) {
      const y = f.y0 + (row + 0.5) / s, xs = [];
      for (let a = 0, b = p.length - 1; a < p.length; b = a++) if (p[a][1] > y !== p[b][1] > y) xs.push(p[a][0] + ((y - p[a][1]) / (p[b][1] - p[a][1])) * (p[b][0] - p[a][0]));
      xs.sort((q, w) => q - w);
      for (let a = 0; a + 1 < xs.length; a += 2)
        for (let col = Math.max(0, Math.ceil((xs[a] - f.x0) * s - 0.5)); col <= Math.min(f.W - 1, (xs[a + 1] - f.x0) * s - 0.5); col++) if (f.M[row * f.W + col] !== M.ground) f.Z[row * f.W + col] = i + 1;
    }
  });
  // hairline cracks between two outlines belong to a neighbour
  for (let round = 0; round < 4 * s; round++) {
    const was = f.Z.slice();
    for (let q = f.W; q < f.Z.length - f.W; q++) if (!was[q] && f.M[q] !== M.ground) f.Z[q] = was[q - 1] || was[q + 1] || was[q - f.W] || was[q + f.W];
  }

  // paint surface before the damage, so the filler and the bare metal know where to go
  f.S = new Float32Array(f.W * f.HT); // scrapes, 0 to 1
  f.Dm = new Float32Array(f.W * f.HT); // how much a place was hurt
  f.K = new Float32Array(f.W * f.HT); // cracks in glass
  for (const [cx, cy, a, b, rot, deep] of D.dents) {
    const c = Math.cos(rot), q = Math.sin(rot), R = Math.max(a, b) * 1.9;
    f.each([cx - R, cy - R, cx + R, cy + R], 0, (x, y, k) => {
      const m = f.M[k];
      if (m === M.ground || m === M.glass) return;
      const dx = x - cx, dy = y - cy, warp = 1 + 0.5 * (noise(x * 0.04 + cx, y * 0.04) - 0.5);
      const r = Math.hypot((dx * c + dy * q) / a, (-dx * q + dy * c) / b) * warp;
      if (r > 1.35) return;
      const pit = r < 1 ? (1 - r * r) ** 2 : 0, lip = Math.exp(-(((r - 1.02) / 0.22) ** 2));
      f.Dm[k] = Math.max(f.Dm[k], smooth(1.35, 0.1, r));
      if (!hurt) return;
      const wrinkle = noise(x * 0.045 + 9, y * 0.045 + cx);
      f.H[k] += deep * 0.8 * (-pit * (0.75 + 0.5 * wrinkle) + 0.035 * lip);
    });
  }
  for (const pts of D.folds) {
    const l = line(pts, 0);
    f.each(l.bb, 26, (x, y, k) => {
      if (f.M[k] === M.ground || f.M[k] === M.glass) return;
      const d = l(x, y), n = (noise(x * 0.08, y * 0.08) - 0.5) * 3;
      f.Dm[k] = Math.max(f.Dm[k], 0.6 * smooth(12, 2, d));
      if (!hurt) return;
      const along = smooth(0, 14, Math.hypot(x - pts[0][0], y - pts[0][1])) * smooth(0, 14, Math.hypot(x - pts.at(-1)[0], y - pts.at(-1)[1]));
      f.H[k] += along * (2.7 * Math.exp(-Math.abs(d + n * 0.3) / 2.6) - 1.5 * Math.exp(-(((d - 8) / 5) ** 2)));
    });
  }
  for (const [i, [pts, w]] of D.scrapes.entries()) {
    const l = line(pts, 0), [ax, ay] = pts[0], [bx, by] = pts.at(-1), ang = Math.atan2(by - ay, bx - ax);
    f.each(l.bb, w + 2, (x, y, k) => {
      if (![M.paint, M.plastic, M.lamp, M.red].includes(f.M[k])) return;
      const d = l(x, y), u = x * Math.cos(ang) + y * Math.sin(ang), v = -x * Math.sin(ang) + y * Math.cos(ang);
      const grain = 0.62 * noise(u * 0.05 + i * 7, v * 1.5) + 0.38 * noise(u * 0.16, v * 3.4 + i);
      const t = smooth(0.44, 0.6, grain + 0.32 * (1 - d / w) - 0.12) * smooth(w + 1.5, w * 0.5, d);
      f.Dm[k] = Math.max(f.Dm[k], 0.55 * smooth(w + 6, 0, d));
      if (hurt) { f.S[k] = Math.max(f.S[k], t); f.H[k] -= 0.35 * t; }
    });
  }
  if (hurt) for (const c of D.cracks) {
    for (const pts of crackLines(c)) {
      follow(f, pts, 1, (x, y, k, d) => { if (f.M[k] === M.glass && ZONE_KEYS[f.Z[k] - 1] === c.zone) f.K[k] = Math.max(f.K[k], smooth(0.55, 0.1, d)); });
    }
    f.each([c.at[0] - 14, c.at[1] - 14, c.at[0] + 14, c.at[1] + 14], 0, (x, y, k) => {
      if (f.M[k] !== M.glass) return;
      const r = Math.hypot(x - c.at[0], y - c.at[1]);
      f.K[k] = Math.max(f.K[k], smooth(0.5, 0.75, noise(x * 1.3, y * 1.3) + 0.45 * smooth(11, 1, r)) * smooth(13, 5, r));
      f.H[k] -= 2.4 * smooth(9, 0, r);
    });
  }

  if (masked) {
    // brown paper taped down along every panel edge, with folds and a sag where the glass is
    const over = new Float32Array(f.H);
    f.each([36, 50, 324, 670], 0, (x, y, k) => {
      if (f.M[k] === M.ground) return;
      const z = f.Z[k];
      // straight folds in a few directions, the way creased paper lies
      const fold = (q, long) => { const a = hash(z * 13 + q * 5) * 3.14, u = x * Math.cos(a) + y * Math.sin(a); return Math.abs((((u / long + hash(z * 3 + q)) % 1) + 1) % 1 - 0.5) * long * (0.6 + 0.8 * noise(x * 0.02 + q * 9, y * 0.02 + z)); };
      const h = heightAt(x, y);
      over[k] = Math.max(f.H[k], h > 0 ? h : f.H[k]) + 1 + 0.16 * fold(1, 74) + 0.13 * fold(2, 47) + 0.11 * fold(3, 31) + 0.1 * fold(4, 19) + 0.5 * noise(x * 0.12 + z, y * 0.12);
      f.M[k] = M.paper;
    });
    f.H = over;
    const strip = (pts, w) => { follow(f, pts, w, (x, y, k) => { if (f.M[k] === M.ground) return; f.H[k] = heightAt(x, y) > 0 ? heightAt(x, y) + 3.4 + 0.5 * noise(x * 0.6, y * 0.6) : f.H[k] + 0.3; f.M[k] = M.tape; f.T[k] = noise(x * 0.2, y * 0.2) - 0.5; }); };
    for (const k of ZONE_KEYS) strip([...ZONES[k], ZONES[k][0]], 3.4);
  }
  f.mirrors = mirrors;
  return f;
}

/** The engine bay, with the bonnet off. */
function bay(f) {
  const hole = inset(zoneShape.bonnet, 1.5);
  f.each(hole.bb, 0, (x, y, k) => { if (hole(x, y) < 0) { f.H[k] = 40; f.M[k] = M.dark; f.T[k] = 0; } });
  const inHole = (sh) => { const g = (x, y) => Math.max(sh(x, y), hole(x, y) + 0.8); g.bb = sh.bb; return g; };
  const block = (cx, cy, w, h, r, z, mat, o = {}) => f.prism(inHole(box(cx, cy, w, h, r, o.rot ?? 0)), z, mat, { bevel: 2.5, ...o });
  const hose = (pts, r, z, mat = M.rubber, o = {}) => f.tube(bend(pts), r, z, mat, o);
  // inner wings with strut mounts, front panel with the lock, bulkhead
  both((m) => {
    f.prism(inHole(poly([[m(90), 100], [m(66), 104], [m(63), 150], [m(56), 170], [m(58), 206], [m(90), 226]], 3)), 84, M.paint, { bevel: 4, top: (x, y) => -0.02 * Math.abs(y - 160) });
    f.prism(circle(m(72), 184, 13), 92, M.dark, { bevel: 3 });
    f.prism(circle(m(72), 184, 6), 95, M.steel, { bevel: 2 });
    for (let i = 0; i < 3; i++) f.bolt(m(72) + 9.5 * Math.cos(i * 2.094 + 0.5), 184 + 9.5 * Math.sin(i * 2.094 + 0.5), 92, 1.7, { mat: M.steel });
    for (let y = 112; y < 222; y += 18) f.bolt(m(82), y, 86, 1.5, { mat: M.steel });
  });
  block(CX, 97, 150, 13, 4, 86, M.dark, { top: (x) => (Math.abs(((x + 400) % 14) - 7) < 1 ? 1 : 0) });
  block(CX, 95, 16, 9, 2, 90, M.steel); f.bolt(CX - 5, 95, 90, 1.5, { mat: M.steel }); f.bolt(CX + 5, 95, 90, 1.5, { mat: M.steel });
  block(CX, 109, 118, 11, 3, 78, M.plastic, { top: (x) => 0.7 * Math.sin(x * 1.4) }); // radiator top
  f.prism(circle(CX - 40, 109, 5.500), 86, M.dark, { bevel: 1.5 });
  block(CX, 221, 170, 12, 3, 88, M.dark);
  // engine, under a ribbed cover
  block(CX - 4, 160, 92, 66, 6, 72, M.cast);
  for (const [x, y] of [[132, 134], [132, 186], [222, 134], [222, 186]]) f.bolt(x, y, 72, 2.6, { mat: M.steel });
  block(CX - 4, 160, 76, 54, 7, 88, M.plastic, { bevel: 5, top: (x, y) => { const v = Math.abs(((x + 400) % 12) - 6); return (Math.abs(y - 160) < 17 ? 1.7 * smooth(4.4, 3.2, v) : 0) - 0.0016 * (x - 176) ** 2; } });
  for (const x of [146, 206]) for (const y of [139, 181]) f.bolt(x, y, 86.5, 2.2, { mat: M.steel });
  f.prism(circle(190, 184, 6.500), 93, M.dark, { bevel: 1.5, top: (x, y) => 0.8 * Math.sign(Math.sin(Math.atan2(y - 184, x - 190) * 8)) }); // oil cap
  // air box and its hose on the driver's right, battery and fuse box on the left
  block(232, 128, 36, 34, 5, 88, M.dark, { top: (x) => (Math.abs(((x + 400) % 7) - 3.5) < 1 ? 1.3 : 0) });
  for (const [x, y] of [[217, 114], [247, 114], [217, 142], [247, 142]]) f.prism(box(x, y, 4, 7, 1), 91, M.steel, { bevel: 0.8 });
  hose([[232, 145], [232, 168], [214, 176]], 7.500, 78, M.rubber, { mod: (q) => 1.1 * Math.sin(q * 1.5) });
  block(124, 130, 30, 40, 2, 86, M.dark); block(124, 130, 25, 35, 1.5, 88, M.tank, { bevel: 1 });
  f.prism(circle(118, 118, 3.6), 92, M.steel, { bevel: 1 }); f.prism(circle(118, 142, 3.6), 92, M.steel, { bevel: 1 });
  f.prism(box(124, 130, 32, 5, 1), 91, M.steel, { bevel: 0.8 });
  block(118, 164, 20, 22, 2.5, 87, M.plastic, { top: (x, y) => (Math.abs(y - 164) < 0.8 ? -1 : 0) });
  // bottles
  f.prism(inHole(poly([[238, 196], [262, 200], [260, 216], [240, 214]], 3)), 88, M.tank, { bevel: 4 }); f.prism(circle(250, 206, 5), 93, M.dark, { bevel: 1.2 });
  f.prism(circle(246, 164, 5.500), 90, M.blue, { bevel: 1.4 }); f.prism(circle(118, 200, 7), 86, M.tank, { bevel: 3 }); f.prism(circle(118, 200, 4.500), 91, M.dark, { bevel: 1.2 });
  // hoses and wires
  hose([[148, 109], [146, 124], [134, 150], [140, 170]], 3.6, 74); hose([[214, 112], [206, 126], [204, 136]], 3.6, 76);
  hose([[118, 118], [100, 122], [100, 150], [112, 160]], 1.700, 84, M.red); hose([[118, 142], [108, 154], [112, 176], [130, 192]], 1.7, 84);
  hose([[128, 172], [128, 206], [170, 208], [226, 204], [240, 186]], 2.4, 80); hose([[104, 206], [150, 213], [230, 212]], 1.5, 84);
  hose([[212, 190], [226, 196], [240, 176], [246, 160]], 1.5, 82);
}
const bend = (p) => { const out = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], c = p[i + 1], m = (u, v, t) => [mix(u[0], v[0], t), mix(u[1], v[1], t)]; const s = m(b, a, 0.42), e = m(b, c, 0.42); for (let k = 0; k <= 8; k++) { const t = k / 8; out.push(m(m(s, b, t), m(b, e, t), t)); } } out.push(p.at(-1)); return out; };

/** An orbital sander from above. 150 x 210 units, pad centre at 60, 70. */
export function sander(s) {
  const f = new Field({ w: 150, h: 210, s }); ground(f);
  f.prism(circle(60, 70, 40), 9, M.dark, { bevel: 2 }); f.prism(circle(60, 70, 38.500), 13, M.rubber, { bevel: 4 });
  f.prism(circle(60, 70, 33), 26, M.plastic, { bevel: 8, top: (x, y) => 1.1 * smooth(0.25, 0.5, Math.abs(Math.sin(Math.atan2(y - 70, x - 60) * 9))) * smooth(32, 27, Math.hypot(x - 60, y - 70)) * smooth(18, 22, Math.hypot(x - 60, y - 70)) });
  f.tube(bend([[60, 70], [76, 104], [98, 150], [112, 240]]), (q) => mix(13, 8.500, smooth(20, 70, q)), 20, M.dark, { mod: (q) => (q > 62 ? 0.9 * Math.sin(q * 1.1) : 0) });
  f.tube([[73, 98], [82, 118]], 14, 21, M.cast, { cap: false });
  f.prism(circle(60, 70, 23), 46, M.petrol, { bevel: 12, top: (x, y) => -0.012 * ((x - 60) ** 2 + (y - 70) ** 2) });
  f.prism(circle(60, 70, 8), 49, M.cast, { bevel: 2 }); f.bolt(60, 70, 49, 3, { mat: M.steel, washer: 0 });
  f.prism(box(47, 46, 9, 17, 4, -0.55), 38, M.dark, { bevel: 3 });
  return f;
}
/** A spray gun with the cup on top, from above. It points to the left. 210 x 150 units, nozzle at 20, 75. */
export function gun(s) {
  const f = new Field({ w: 230, h: 150, s }); ground(f);
  f.tube([[18, 75], [30, 75]], 9, 34, M.chrome, { cap: false }); f.prism(box(22, 75, 9, 27, 3), 42, M.cast, { bevel: 3 });
  f.tube([[28, 75], [62, 75]], (q) => mix(11, 13, q / 34), 34, M.cast, { cap: false, mod: (q) => (q < 10 ? 0.8 * Math.sign(Math.sin(q * 2.2)) : 0) });
  f.tube([[60, 75], [150, 75]], (q) => mix(14, 10, q / 90), 32, M.cast);
  f.tube([[104, 75], [112, 82], [122, 104]], 3.6, 30, M.steel); // trigger
  f.prism(circle(150, 75, 8.500), 44, M.steel, { bevel: 2, top: (x, y) => 0.7 * Math.sign(Math.sin(Math.atan2(y - 75, x - 150) * 14)) });
  f.tube(bend([[140, 75], [166, 76], [186, 84], [244, 96]]), (q) => (q < 26 ? 9 : 6), 24, M.rubber, { mod: (q) => 0.3 * Math.sin(q * 1.8) });
  f.tube([[160, 76], [168, 77]], 8, 26, M.steel, { cap: false });
  // cup: clear plastic with the paint inside, screw lid
  f.prism(circle(84, 75, 34), 70, M.tank, { bevel: 7 }); f.prism(circle(84, 75, 30.500), 74, M.petrol, { bevel: 2 });
  f.prism(circle(84, 75, 24), 79, M.dark, { bevel: 3, top: (x, y) => { const r = Math.hypot(x - 84, y - 75); return 1.2 * smooth(0.35, 0.6, Math.abs(Math.sin(Math.atan2(y - 75, x - 84) * 10))) * smooth(15, 18, r); } });
  f.prism(circle(84, 75, 5), 84, M.steel, { bevel: 2 });
  return f;
}
