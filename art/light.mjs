// Runs trace.js in headless Chromium and turns the measured light into pictures.
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
const need = createRequire(new URL("../site/package.json", import.meta.url));
const { chromium } = need("playwright");
export const sharp = need("sharp");

const buffers = new Map();
const type = { ".js": "text/javascript", ".html": "text/html" };
let browser, server, page;

async function open() {
  if (page) return page;
  server = http
    .createServer(async (q, r) => {
      const name = q.url.slice(5);
      if (q.url.startsWith("/buf/")) {
        if (q.method === "GET") return r.end(buffers.get(name));
        const parts = [];
        for await (const c of q) parts.push(c);
        const b = Buffer.concat(parts);
        buffers.set(name, new Float32Array(b.buffer, b.byteOffset, b.length / 4).slice());
        return r.end();
      }
      const f = path.join(import.meta.dirname, path.basename(q.url));
      r.setHeader("content-type", type[path.extname(f)] ?? "text/plain");
      r.end(await readFile(f).catch(() => ""));
    })
    .listen(0, "127.0.0.1");
  await new Promise((r) => server.on("listening", r));
  browser = await chromium.launch({ channel: "chromium", args: ["--ignore-gpu-blocklist", "--enable-gpu", "--use-gl=angle", "--use-angle=gl-egl"] });
  page = await browser.newPage();
  page.setDefaultTimeout(600000);
  page.on("pageerror", (e) => console.log("page error:", e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/trace.html`);
  await page.waitForFunction(() => window.ready, null, { timeout: 15000 });
  console.log(await page.evaluate(() => window.gpu()));
  return page;
}
export async function close() {
  await browser?.close();
  server?.close();
}

/** Lights a painted field once for every entry in setups. Returns light per setup, in linear colour. */
export async function light(field, setups, spp = 128) {
  const p = await open();
  const raw = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
  buffers.set("f.h", raw(field.H));
  buffers.set("f.c", raw(field.C));
  buffers.set("f.p", raw(field.P));
  await p.evaluate(([w, h, s]) => window.load("f", w, h, s), [field.W, field.HT, field.s]);
  const out = {};
  for (const [name, setup] of Object.entries(setups)) {
    const ms = await p.evaluate(([n, l, k]) => window.shoot(n, l, k), [`out-${name}`, setup, setup.spp ?? spp]);
    out[name] = buffers.get(`out-${name}`);
    buffers.delete(`out-${name}`);
    console.log(`  light ${name}: ${ms} ms`);
  }
  return out;
}

const film = (x) => {
  x = Math.max(0, x);
  const y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  return y >= 1 ? 1 : y;
};
const srgb = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);

/** Adds up lights with weights and develops them. Alpha is 0 where the field is empty. */
export function develop(field, parts, { exposure = 1, crush = 0, sat = 1 } = {}) {
  const n = field.W * field.HT, px = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    if (field.H[i] < -150) continue;
    const c = [0, 0, 0];
    for (const [buf, w] of parts) for (let k = 0; k < 3; k++) c[k] += buf[i * 3 + k] * w;
    const v = c.map((q) => srgb(film(q * exposure)));
    const g = (v[0] + v[1] + v[2]) / 3;
    for (let k = 0; k < 3; k++) px[i * 4 + k] = Math.round(255 * Math.min(1, Math.max(0, (g + (v[k] - g) * sat - crush) / (1 - crush))));
    px[i * 4 + 3] = 255;
  }
  return px;
}
export const image = (field, px) => sharp(px, { raw: { width: field.W, height: field.HT, channels: 4 } });
