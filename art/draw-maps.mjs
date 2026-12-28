// node draw-maps.mjs   the slope of the surface, straight and dented, for the light lines on the page.
// Red and green: slope. Blue: how glossy the place is.
import { car, M } from "./car.mjs";
import { blur, clamp } from "./sculpt.mjs";
import { sharp } from "./light.mjs";
const s = 3;
await Promise.all([0, 1].map(async (hurt) => {
  const f = car({ s, hurt: !!hurt }), { W, HT, M: m } = f, n = W * HT, H = blur(f.H, W, HT, 1.6);
  const px = Buffer.alloc(n * 3);
  for (let i = 0; i < n; i++) {
    const near = (j) => (H[j] === undefined || Math.abs(H[j] - H[i]) > 5 ? H[i] : H[j]);
    const gx = ((near(i + 1) - near(i - 1)) * s) / 2, gy = ((near(i + W) - near(i - W)) * s) / 2, l = Math.hypot(gx, gy, 1);
    // stored as a square root, so gentle slopes keep their precision and the lines stay smooth
    const code = (q) => 127.5 - Math.sign(q) * Math.sqrt(Math.abs(q)) * 127;
    px[i * 3] = code(gx / l); px[i * 3 + 1] = code(gy / l);
    px[i * 3 + 2] = m[i] === M.paint ? 255 * clamp(1 - f.S[i]) : m[i] === M.glass ? 200 * (1 - f.K[i]) : m[i] === M.lamp || m[i] === M.red ? 90 : 0;
  }
  await sharp(px, { raw: { width: W, height: HT, channels: 3 } }).resize(720).png().toFile(`out/map-${hurt ? "hurt" : "clean"}.png`);
}));
process.exit(0);
