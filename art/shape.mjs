// The shape of the car, seen from above, front at the top. 360 x 720 units, about 8 mm each.
// The eleven zones, the shut lines between panels and the drawing all come from the same edges.
import { clamp, mix, smooth } from "./sculpt.mjs";
export const CX = 180;
const W = 112;

/** A smooth curve through points [x, value]. */
export function curve(pts) {
  const n = pts.length, s = [], m = [];
  for (let i = 0; i < n - 1; i++) s.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]));
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1] + m[0] * (x - pts[0][0]);
    if (x >= pts[n - 1][0]) return pts[n - 1][1] + m[n - 1] * (x - pts[n - 1][0]);
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

const halfWidth = curve([[56, 104], [100, 107], [150, 111.5], [215, 109.5], [380, 109], [470, 110], [535, 112], [600, 108], [664, 102]]);
/** Distance to the outline of the body, negative inside. */
export const outline = (x, y) => {
  const a = Math.abs(x - CX), v = a / W;
  const nose = 60 + 17 * v ** 2.3 + 9 * v ** 8, tail = 661 - 11 * v ** 2.6 - 8 * v ** 10;
  const m = Math.max(nose - y, y - tail), c = a - halfWidth(y), r = 27;
  return Math.hypot(Math.max(m + r, 0), Math.max(c + r, 0)) + Math.min(Math.max(m, c) + r, 0) - r;
};
outline.bb = [60, 55, 300, 665];

// ---- edges between panels, right half: [distance from the middle, y]
const spline = (pts, n = 8) => {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, q = (j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
      out.push([q(0), q(1)]);
    }
  }
  return [...out, pts.at(-1)];
};
/** Where the outline crosses a level y. */
const edgeAt = (y) => { let a = 60, b = 125; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; outline(CX + m, y) < 0 ? (a = m) : (b = m); } return a; };
const rim = (y0, y1, n) => Array.from({ length: n + 1 }, (_, i) => { const y = mix(y0, y1, i / n); return [edgeAt(y), y]; });
// the ends of the car, from the middle out to the side
const endRim = (front, y1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const ang = (i / n) * 1.32; // walk outwards on rays from inside the car
  const oy = front ? 160 : 560, dx = Math.sin(ang), dy = (front ? -1 : 1) * Math.cos(ang);
  let a = 20, b = 170;
  for (let k = 0; k < 40; k++) { const m = (a + b) / 2; outline(CX + dx * m, oy + dy * m) < 0 ? (a = m) : (b = m); }
  return [dx * a, oy + dy * a];
}).filter(([, y]) => (front ? y < y1 - 1 : y > y1 + 1));

export const E = {
  bonnetFront: spline([[0, 86], [30, 87], [58, 91], [76, 99]]),
  bonnetSide: spline([[76, 99], [84, 118], [88, 150], [88, 190], [86, 224]]),
  cowl: spline([[0, 212], [30, 213.5], [62, 218], [86, 224]]),
  bumperSide: spline([[76, 99], [90, 110], [102, 119], [edgeAt(124), 124]]),
  pillarA: spline([[86, 224], [78, 252], [70, 282], [66, 298]]),
  roofFront: spline([[0, 285], [30, 287], [52, 291.5], [66, 298]]),
  roofSide: spline([[66, 298], [69, 340], [69.500, 390], [68, 440], [64, 474]]),
  roofRear: spline([[0, 487], [30, 485.5], [50, 481.5], [64, 474]]),
  pillarC: spline([[64, 474], [70, 500], [78, 530], [82, 548]]),
  bootFront: spline([[0, 563], [34, 561.5], [62, 556.5], [82, 548]]),
  bootSide: spline([[82, 548], [84, 580], [82, 610], [76, 632]]),
  bootRear: spline([[0, 643], [30, 642], [56, 638.500], [76, 632]]),
  bumperRear: spline([[76, 632], [90, 626], [102, 618], [edgeAt(612), 612]]),
  split: [[69.500, 384], [edgeAt(384), 384]],
};
const back = (p) => p.slice().reverse();
const mirror = (p) => back(p).map(([a, y]) => [-a, y]);
const whole = (p) => [...mirror(p), ...p.slice(1)]; // left end to right end
// door mirrors belong to the front side panel
const MIRROR = [[edgeAt(238), 238], [119, 236], [131, 239], [135.500, 246], [133, 255], [124, 260], [edgeAt(262), 262]];
const side1 = [...E.bonnetSide, ...E.pillarA.slice(1), ...E.roofSide.filter(([, y]) => y > 298 && y < 384), ...E.split, ...rim(376, 270, 8), ...back(MIRROR), ...rim(230, 128, 8), ...back(E.bumperSide)];
const side2 = [...E.split.slice(0, 1), ...E.roofSide.filter(([, y]) => y > 384), ...E.pillarC.slice(1), ...E.bootSide.slice(1), ...E.bumperRear.slice(1), ...back(rim(392, 606, 14)), E.split[1]];
const flip = (p) => p.map(([a, y]) => [-a, y]);
const front = endRim(true, 124, 16), rear = endRim(false, 612, 16);
const HALF = {
  front_bumper: [...whole(front), ...back(E.bumperSide), ...back(whole(E.bonnetFront)).slice(1), ...flip(E.bumperSide).slice(1)],
  bonnet: [...whole(E.bonnetFront), ...E.bonnetSide.slice(1), ...back(whole(E.cowl)).slice(1), ...back(flip(E.bonnetSide)).slice(1, -1)],
  windscreen: [...whole(E.cowl), ...E.pillarA.slice(1), ...back(whole(E.roofFront)).slice(1), ...back(flip(E.pillarA)).slice(1, -1)],
  roof: [...whole(E.roofFront), ...E.roofSide.slice(1), ...back(whole(E.roofRear)).slice(1), ...back(flip(E.roofSide)).slice(1, -1)],
  left_front: flip(side1),
  right_front: side1,
  left_rear: flip(side2),
  right_rear: side2,
  rear_window: [...whole(E.roofRear), ...E.pillarC.slice(1), ...back(whole(E.bootFront)).slice(1), ...back(flip(E.pillarC)).slice(1, -1)],
  boot: [...whole(E.bootFront), ...E.bootSide.slice(1), ...back(whole(E.bootRear)).slice(1), ...back(flip(E.bootSide)).slice(1, -1)],
  rear_bumper: [...whole(E.bootRear), ...E.bumperRear.slice(1), ...back(whole(rear)), ...back(flip(E.bumperRear)).slice(0, -1)],
};
/** Outline of every zone in drawing units. "left" is the driver's left, which is the left of the drawing. */
export const ZONES = Object.fromEntries(Object.entries(HALF).map(([k, p]) => [k, p.map(([a, y]) => [CX + a, y])]));
export const ZONE_KEYS = Object.keys(ZONES);
export const half = (p) => p.map(([a, y]) => [CX + a, y]);
export const other = (p) => p.map(([a, y]) => [CX - a, y]);
export const full = (p) => whole(p).map(([a, y]) => [CX + a, y]);

// ---- height
const middle = curve([[58, 46], [62, 66], [68, 79], [80, 89], [100, 96], [150, 106], [212, 115], [250, 119], [400, 122], [520, 131], [566, 135], [620, 137], [640, 134], [650, 120], [657, 92], [662, 56]]);
const roofLine = curve([[285, 170], [310, 175], [360, 178.500], [420, 177], [487, 168]]);
const smin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return mix(b, a, h) - k * h * (1 - h); };
const interp = (pts, a) => { a = Math.abs(a); for (let i = 1; i < pts.length; i++) if (a <= pts[i][0]) return mix(pts[i - 1][1], pts[i][1], (a - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts.at(-1)[1]; };
export const heightAt = (x, y) => {
  const a = Math.abs(x - CX), d = -outline(x, y);
  if (d <= 0) return -200;
  // lower body: crowned bonnet and boot, shoulders over the wheels, sides that turn under
  const t = clamp(d / 17), e = 1 - t;
  let low = middle(y) - 7 * (a / 95) ** 2.4;
  const wing = smooth(96, 140, y) * smooth(262, 200, y) + smooth(490, 540, y) * smooth(650, 600, y);
  low += 4.5 * wing * Math.exp(-(((a - 97) / 9) ** 2));
  // two crease lines run forward along the bonnet, one line along the boot
  const crease = mix(38, 62, smooth(90, 212, y));
  low += 1.9 * smooth(92, 120, y) * smooth(214, 190, y) * smooth(-9, 2, a - crease) * (1 - smooth(4, 30, a - crease));
  low -= 1.6 * smooth(566, 585, y) * smooth(640, 620, y) * Math.exp(-(((a - 62) / 12) ** 2));
  low -= 58 * (1 - Math.sqrt(1 - e * e)) + 1.7 * smooth(5.5, 4.2, d);
  // cabin: roof, two screens and the side glass, each a plane that bends into the next
  const ws = interp(E.cowl, a), rs = interp(E.bootFront, a);
  const roof = roofLine(y) - 5.5 * (a / 66) ** 2.2;
  const wind = 114 + (y - ws) * 0.8 - 0.0008 * a * a;
  const rear = 133 + (rs - y) * 0.52 - 0.0008 * a * a;
  const belt = curve_belt(y);
  const side = 121 + (belt - a) * 2.35;
  const cab = smin(smin(roof, wind, 9), smin(rear, side, 7), 7);
  return Math.max(low, cab) + 1.6 * Math.exp(-(((low - cab) / 5) ** 2)) * smooth(215, 235, y) * smooth(566, 545, y);
};
const curve_belt = curve([[215, 86], [260, 90], [330, 92.500], [420, 92.500], [490, 90], [550, 83]]);
export const beltAt = curve_belt;
