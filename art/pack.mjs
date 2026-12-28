// node pack.mjs   shrinks the drawn pictures into site/public/paint and writes site/lib/zone-paths.ts
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { sharp } from "./light.mjs";
import { ZONES } from "./shape.mjs";
const to = new URL("../site/public/paint/", import.meta.url).pathname;
await mkdir(to, { recursive: true });
const save = (img, name, w, avif = 50, webp = 76) => Promise.all([
  img().resize(w).avif({ quality: avif, effort: 5, chromaSubsampling: "4:4:4" }).toFile(`${to}${name}-${w}.avif`),
  img().resize(w).webp({ quality: webp, alphaQuality: 80, effort: 5 }).toFile(`${to}${name}-${w}.webp`),
]);
const from = (n) => () => sharp(`out/${n}.png`);
const jobs = [];
// the first screen: the polished car, and the dented amber one that shows through the chosen panels
for (const w of [560, 840]) jobs.push(save(from("shine"), "shine", w, 46));
jobs.push(save(from("amber"), "dented", 840, 48));
for (const n of ["clean", "hurt", "metal", "primer", "masked", "shine"]) for (const w of [1200, 1440]) jobs.push(save(from(n), n, w, 46, 72));
// only the engine bay is needed from the open car
const bay = { left: 340, top: 320, width: 760, height: 620 };
for (const w of [476, 760]) jobs.push(save(() => sharp("out/open.png").extract(bay), "bay", w, 48));
jobs.push(save(from("gun"), "gun", 460), save(from("sander"), "sander", 300));
// The slope maps as one grey picture, because colour pictures lose the detail the light lines need.
// Top row straight, bottom row dented; in each row: slope across, slope down, gloss.
async function slopes() {
  const w = 540, h = 1080, grey = (name, c) => sharp(`out/map-${name}.png`).extractChannel(c).resize(w, h).png().toBuffer();
  const tiles = [];
  for (const [r, name] of ["clean", "hurt"].entries()) for (const c of [0, 1, 2]) tiles.push({ input: await grey(name, c), left: c * w, top: r * h });
  const all = await sharp({ create: { width: w * 3, height: h * 2, channels: 3, background: "#808080" } }).composite(tiles).png().toBuffer();
  await sharp(all).webp({ quality: 92, effort: 5 }).toFile(`${to}slope.webp`);
}
if (process.argv[2] === "slopes") { await slopes(); process.exit(0); }
jobs.push(slopes());
// small cars for the insurance steps, already turned to drive down the page
for (const n of ["clean", "shine"]) jobs.push(save(() => sharp(`out/${n}.png`).rotate(180), `${n}-down`, 240, 48));
// still pictures for people who prefer no motion
const corner = { left: 560, top: 180, width: 700, height: 525 };
for (const [i, n] of ["hurt", "metal", "primer"].entries()) jobs.push(save(() => sharp(`out/${n}.png`).extract(corner).flatten({ background: "#E7EAEA" }), `still-${i + 1}`, 480, 48));
jobs.push(save(() => sharp("out/open.png").extract({ left: 330, top: 300, width: 780, height: 585 }).flatten({ background: "#E7EAEA" }), "still-4", 480, 48));
jobs.push(save(() => sharp("out/shine.png").extract(corner).flatten({ background: "#E7EAEA" }), "still-5", 480, 48));
await Promise.all(jobs);
await writeFile(new URL("../site/lib/zone-paths.ts", import.meta.url), `// Written by art/pack.mjs from the same edges that draw the car. Do not edit by hand.\nimport type { ZoneKey } from "./zones";\n\nexport const PATHS: Record<ZoneKey, string> = {\n${Object.entries(ZONES).map(([k, p]) => `  ${k}: "M${p.filter((q, i) => i === 0 || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 0.05).map((q) => q.map((v) => +v.toFixed(1)).join(" ")).join("L")}Z",`).join("\n")}\n};\n`);
for (const f of (await readdir(to)).sort()) console.log(f, Math.round((await stat(to + f)).size / 1024) + " KB");
process.exit(0);
