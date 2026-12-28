// node draw-car.mjs scale rays look:hurt:masked ...   e.g. petrol:0:0
import { car, gun, M, sander } from "./car.mjs";
import { paint } from "./paint.mjs";
import { light, develop, close, sharp } from "./light.mjs";
import { BOOTH, POLISH } from "./setups.mjs";
import { blur, clamp, smooth } from "./sculpt.mjs";
const s = +process.argv[2], rays = +process.argv[3], W = Math.min(1440, 360 * s);
const NAMES = { "petrol:0:0": "clean", "petrol:1:0": "hurt", "amber:1:0": "amber", "metal:0:0": "metal", "primer:0:0": "primer", "petrol:0:1": "masked", "petrol:0:0:1": "open", "shine:0:0": "shine" };
export function finish(f, lit, { exposure = 0.42, glow = 0, ...film } = {}) {
  const px = develop(f, [[lit, 1]], { exposure, ...film });
  if (glow) {
    // the brightest reflections spill a little light around them, as they do in a photo
    const n = f.W * f.HT, hot = new Float32Array(n);
    for (let i = 0; i < n; i++) if (f.M[i] !== M.ground) hot[i] = Math.max(0, (px[i * 4 + 1] - 175) / 80);
    const soft = blur(hot, f.W, f.HT, 5 * f.s);
    for (let i = 0; i < n; i++) if (f.M[i] !== M.ground) for (let k = 0; k < 3; k++) px[i * 4 + k] += (255 - px[i * 4 + k]) * Math.min(0.5, soft[i] * glow);
  }
  // the ground becomes a see-through shadow
  const n = f.W * f.HT, g = new Float32Array(n).fill(1);
  let open = 0, count = 0;
  for (let x = 0; x < f.W; x++) for (let y = 0; y < 8; y++) { const i = y * f.W + x; open += lit[i * 3 + 1]; count++; }
  open /= count;
  for (let i = 0; i < n; i++) if (f.M[i] === M.ground) g[i] = Math.min(1, lit[i * 3 + 1] / open);
  // spread values under the car so the blur does not pull in light
  for (let y = 0; y < f.HT; y++) { let last = 1; for (let x = 0; x < f.W; x++) { const i = y * f.W + x; if (f.M[i] === M.ground) last = g[i]; else g[i] = Math.min(last, 0.35); } }
  const b = blur(g, f.W, f.HT, 4 * f.s);
  for (let i = 0; i < n; i++) if (f.M[i] === M.ground) {
    const x = (i % f.W) / f.W, y = Math.floor(i / f.W) / f.HT, edge = smooth(0, 0.05, x) * smooth(1, 0.95, x) * smooth(0, 0.03, y) * smooth(1, 0.97, y);
    px[i * 4] = 7; px[i * 4 + 1] = 28; px[i * 4 + 2] = 32; px[i * 4 + 3] = Math.round(255 * clamp((0.94 - b[i]) * 0.95) * edge);
  }
  return px;
}
for (const job of process.argv.slice(4)) {
  const [look, hurt, masked, open] = job.split(":"), tool = { sander, gun }[job];
  const t = Date.now(), f = tool ? tool(s) : car({ s, hurt: hurt === "1", masked: masked === "1", open: open === "1" });
  paint(f, tool ? { dust: 0.5 } : { look, hurt: hurt === "1" });
  const fresh = look === "shine" || look === "amber", { a } = await light(f, { a: fresh ? POLISH : BOOTH }, rays);
  await sharp(finish(f, a, fresh ? { exposure: look === "amber" ? 0.42 : 0.5, crush: 0.02, sat: look === "amber" ? 1.06 : 1.12, glow: look === "amber" ? 0.2 : 0.35 } : {}), { raw: { width: f.W, height: f.HT, channels: 4 } }).resize(tool ? null : W).png({ compressionLevel: 3 }).toFile(`out/${s < 3 ? "try-" : ""}${NAMES[job] ?? job}.png`);
  console.log(job, Date.now() - t, "ms");
}
await close();
