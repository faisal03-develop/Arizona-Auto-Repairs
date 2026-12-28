// A small sculpting tool. A Field is a height map seen straight on: every part is pressed
// into it with its own height, so bolts, ribs and welds have real depth for the light to find.
// One unit is about 5 mm on the car. z grows towards the viewer.

const N = 512;
const lattice = new Float32Array(N * N);
{
  let a = 1234567;
  for (let i = 0; i < N * N; i++) {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    lattice[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
/** Smooth noise, 0 to 1. */
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const x0 = xi & 511, x1 = (xi + 1) & 511, y0 = (yi & 511) * N, y1 = ((yi + 1) & 511) * N;
  const a = lattice[y0 + x0], b = lattice[y0 + x1], c = lattice[y1 + x0], d = lattice[y1 + x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, octaves = 4) {
  let sum = 0, amp = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x, y);
    total += amp;
    const q = x * 1.62 - y * 1.22 + 17.1; // turned a little each time, so no grid shows
    y = x * 1.22 + y * 1.62 + 9.7;
    x = q;
    amp *= 0.5;
  }
  return sum / total;
}
export const hash = (i) => lattice[(i * 7919) & (N * N - 1)];
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;

// ---- shapes: distance to the edge, negative inside
export const box = (cx, cy, w, h, r = 0, rot = 0) => {
  const c = Math.cos(rot), s = Math.sin(rot), hw = w / 2 - r, hh = h / 2 - r;
  const ex = (Math.abs(c) * w + Math.abs(s) * h) / 2, ey = (Math.abs(s) * w + Math.abs(c) * h) / 2;
  const f = (x, y) => {
    const dx = x - cx, dy = y - cy;
    const qx = Math.abs(dx * c + dy * s) - hw, qy = Math.abs(-dx * s + dy * c) - hh;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };
  f.bb = [cx - ex, cy - ey, cx + ex, cy + ey];
  return f;
};
export const circle = (cx, cy, r) => {
  const f = (x, y) => Math.hypot(x - cx, y - cy) - r;
  f.bb = [cx - r, cy - r, cx + r, cy + r];
  return f;
};
/** A closed outline with softened corners. */
export const poly = (points, r = 0) => {
  const n = points.length;
  const f = (x, y) => {
    let d = Infinity, inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = points[i], [bx, by] = points[j];
      const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey));
      d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t));
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    return (inside ? -d : d) - r;
  };
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  f.bb = [Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r];
  return f;
};
const joinBox = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
export const union = (...s) => {
  const f = (x, y) => Math.min(...s.map((q) => q(x, y)));
  f.bb = s.map((q) => q.bb).reduce(joinBox);
  return f;
};
export const minus = (a, ...cuts) => {
  const f = (x, y) => Math.max(a(x, y), ...cuts.map((q) => -q(x, y)));
  f.bb = a.bb;
  return f;
};
export const both = (a, b) => {
  const f = (x, y) => Math.max(a(x, y), b(x, y));
  f.bb = a.bb;
  return f;
};

/** Turns corner points into a smooth run of short segments. radius rounds each corner. */
export function route(points, radius = 0) {
  if (!radius) return points;
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1], [x, y] = points[i], [nx, ny] = points[i + 1];
    const la = Math.hypot(px - x, py - y), lb = Math.hypot(nx - x, ny - y);
    const r = Math.min(radius, la / 2, lb / 2);
    const a = [x + ((px - x) / la) * r, y + ((py - y) / la) * r];
    const b = [x + ((nx - x) / lb) * r, y + ((ny - y) / lb) * r];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10, u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * x + t * t * b[0], u * u * a[1] + 2 * u * t * y + t * t * b[1]]);
    }
  }
  out.push(points.at(-1));
  return out;
}
export const lengthOf = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);

const val = (v, ...a) => (typeof v === "function" ? v(...a) : v);

export class Field {
  /** x0, y0: top left in units. w, h: size in units. s: pixels per unit. */
  constructor({ x0 = 0, y0 = 0, w, h, s }) {
    Object.assign(this, { x0, y0, w, h, s, W: Math.round(w * s), HT: Math.round(h * s) });
    const n = this.W * this.HT;
    this.H = new Float32Array(n).fill(-200);
    this.M = new Uint8Array(n); // material
    this.G = new Uint8Array(n); // part, for lighting it on its own
    this.T = new Float32Array(n); // extra tone, -1 to 1
  }
  each(bb, pad, fn) {
    const { s, W, HT, x0, y0 } = this;
    const a = Math.max(0, Math.floor((bb[0] - pad - x0) * s)), b = Math.min(W, Math.ceil((bb[2] + pad - x0) * s) + 1);
    const c = Math.max(0, Math.floor((bb[1] - pad - y0) * s)), d = Math.min(HT, Math.ceil((bb[3] + pad - y0) * s) + 1);
    for (let j = c; j < d; j++) for (let i = a; i < b; i++) fn(x0 + (i + 0.5) / s, y0 + (j + 0.5) / s, j * W + i);
  }
  put(k, h, mat, group, tone) {
    if (h <= this.H[k]) return;
    this.H[k] = h;
    this.M[k] = mat;
    if (group !== undefined) this.G[k] = group;
    this.T[k] = tone ?? 0;
  }
  /** A plate or block with rounded edges. top(x, y, inside) changes its surface. */
  prism(shape, z, mat, { bevel = 1.5, top, group = 0, tone, force = false, sink = 0 } = {}) {
    this.each(shape.bb, 1, (x, y, k) => {
      const d = -shape(x, y);
      if (d <= 0) return;
      const e = 1 - Math.min(d / bevel, 1);
      const h = val(z, x, y) - bevel * (1 - Math.sqrt(1 - e * e)) + (top ? top(x, y, d) : 0);
      if (force) this.H[k] = -200;
      this.put(k, h, mat, group, val(tone, x, y));
    });
    return sink;
  }
  /** Presses a shape in (depth below 0) or out, keeping the material. */
  press(shape, depth, { soft = 1.5, mat, group, tone } = {}) {
    this.each(shape.bb, soft, (x, y, k) => {
      const d = -shape(x, y);
      const t = smooth(-soft, soft, d);
      if (t <= 0 || this.H[k] < -150) return;
      this.H[k] += val(depth, x, y, d) * t;
      if (mat !== undefined && t > 0.5) {
        this.M[k] = mat;
        if (group !== undefined) this.G[k] = group;
        this.T[k] = val(tone, x, y) ?? 0;
      }
    });
  }
  /** A round pipe along a path. r and z may change with the distance s along it. */
  tube(points, r, z, mat, { group = 0, mod, tone, flat = 1, from = 0, cap = true } = {}) {
    let s0 = from;
    const total = lengthOf(points) + from;
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, ay] = points[i], [bx, by] = points[i + 1];
      const ex = bx - ax, ey = by - ay, len = Math.hypot(ex, ey);
      if (!len) continue;
      const rmax = typeof r === "function" ? Math.max(...[0, 0.25, 0.5, 0.75, 1].map((q) => r(s0 + len * q, total))) * 1.1 + 1 : r + 1;
      this.each([Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)], rmax, (x, y, k) => {
        let t = ((x - ax) * ex + (y - ay) * ey) / (len * len);
        if (!cap && ((i === 0 && t < 0) || (i === points.length - 2 && t > 1))) return;
        t = clamp(t);
        const s = s0 + t * len;
        const dx = x - ax - ex * t, dy = y - ay - ey * t;
        const d = Math.hypot(dx, dy), rr = val(r, s, total);
        if (d >= rr) return;
        const side = (Math.sign(ex * dy - ey * dx) * d) / rr;
        let h = val(z, s, total) + Math.sqrt(rr * rr - d * d) * flat;
        if (mod) h += mod(s, side, total);
        this.put(k, h, mat, group, val(tone, s, side));
      });
      s0 += len;
    }
  }
  /** A flat or box-shaped rail along a path. */
  strip(points, half, z, mat, { bevel = 1.5, group = 0, top, tone } = {}) {
    let s0 = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, ay] = points[i], [bx, by] = points[i + 1];
      const ex = bx - ax, ey = by - ay, len = Math.hypot(ex, ey);
      const hm = typeof half === "function" ? Math.max(half(s0), half(s0 + len)) + 1 : half + 1;
      this.each([Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)], hm, (x, y, k) => {
        const t = clamp(((x - ax) * ex + (y - ay) * ey) / (len * len));
        const d = Math.hypot(x - ax - ex * t, y - ay - ey * t), s = s0 + t * len, hw = val(half, s);
        if (d >= hw) return;
        const e = 1 - Math.min((hw - d) / bevel, 1);
        const side = (Math.sign(ex * (y - ay) - ey * (x - ax)) * d) / hw;
        this.put(k, val(z, s) - bevel * (1 - Math.sqrt(1 - e * e)) + (top ? top(s, side) : 0), mat, group, val(tone, s, side));
      });
      s0 += len;
    }
  }
  /** Hexagon bolt with a washer. */
  bolt(x, y, z, r = 3, { mat = 10, group = 0, turn = hash(Math.round(x * 13 + y * 7)) * 3, washer = 1.7, high = 1 } = {}) {
    if (washer) this.prism(circle(x, y, r * washer), z + r * 0.25, mat, { bevel: r * 0.2, group });
    const hex = [];
    for (let i = 0; i < 6; i++) hex.push([x + r * Math.cos(turn + (i * Math.PI) / 3), y + r * Math.sin(turn + (i * Math.PI) / 3)]);
    this.prism(poly(hex, r * 0.12), z + r * high, mat, { bevel: r * 0.3, group, top: (px, py) => -0.02 * ((px - x) ** 2 + (py - y) ** 2) / r });
  }
  /** The bead a welder leaves: small overlapping scales. */
  weld(points, z, { r = 1.6, mat = 10, group = 0 } = {}) {
    this.tube(points, r, z, mat, { group, flat: 0.8, mod: (s, side) => 0.45 * Math.abs(Math.sin((s + side * side * 1.4) * 1.9)) - 0.3, tone: -0.2 });
  }
  /** Adds surface texture where a material is. */
  texture(mat, fn) {
    this.each([this.x0, this.y0, this.x0 + this.w, this.y0 + this.h], 0, (x, y, k) => {
      if (this.M[k] === mat) this.H[k] += fn(x, y);
    });
  }
}

/** Running average, three times over, which is close to a soft lens blur. */
export function blur(src, W, HT, radius) {
  let a = Float32Array.from(src), b = new Float32Array(src.length);
  const r = Math.max(1, Math.round(radius));
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < HT; y++) {
      const o = y * W;
      let sum = a[o] * r;
      for (let i = 0; i < r; i++) sum += a[o + Math.min(i, W - 1)];
      for (let x = 0; x < W; x++) {
        sum += a[o + Math.min(x + r, W - 1)];
        b[o + x] = sum / (2 * r + 1);
        sum -= a[o + Math.max(x - r, 0)];
      }
    }
    for (let x = 0; x < W; x++) {
      let sum = b[x] * r;
      for (let i = 0; i < r; i++) sum += b[Math.min(i, HT - 1) * W + x];
      for (let y = 0; y < HT; y++) {
        sum += b[Math.min(y + r, HT - 1) * W + x];
        a[y * W + x] = sum / (2 * r + 1);
        sum -= b[Math.max(y - r, 0) * W + x];
      }
    }
  }
  return a;
}
