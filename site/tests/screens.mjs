// Saves the pictures in ../docs/screens. Start the site first, then: node tests/screens.mjs [http://localhost:3004]
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3004";
const to = new URL("../../docs/screens/", import.meta.url).pathname;
await mkdir(to, { recursive: true });
// the scene needs the graphics card; without one the pictures are the same, only slower
const browser = await chromium.launch({ channel: "chromium", args: ["--ignore-gpu-blocklist", "--enable-gpu", "--use-gl=angle", "--use-angle=gl-egl"] });
const PHONE = { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, DESK = { viewport: { width: 1440, height: 900 } };

async function shoot(lang, kind, size) {
  const context = await browser.newContext(size), page = await context.newPage();
  await page.clock.setFixedTime(new Date("2027-01-04T06:00:00Z")); // a Monday morning in Sharjah
  await page.goto(`${base}/${lang}`);
  const save = (name) => page.screenshot({ path: `${to}${kind}-${lang}-${name}.png` });
  const zone = (z) => page.locator(`#zone-${z}-${lang}`).dispatchEvent("click");
  const top = (css, extra = 0) => page.evaluate(([css, extra]) => scrollTo({ top: document.querySelector(css).getBoundingClientRect().top + scrollY + extra, behavior: "instant" }), [css, extra]);
  const scene = (f) => page.evaluate((f) => { const r = document.querySelector(".repair"); scrollTo({ top: r.getBoundingClientRect().top + scrollY + (r.offsetHeight - innerHeight) * f, behavior: "instant" }); }, f);
  await page.waitForTimeout(700);
  await save("1-start");
  await zone("bonnet");
  await zone("right_front");
  await page.waitForTimeout(700);
  if (kind === "desktop") await page.mouse.move(700, 620, { steps: 6 });
  else await page.evaluate(() => scrollTo({ top: 60, behavior: "instant" }));
  await page.waitForTimeout(3200);
  await save("2-damage-marked");
  for (const [f, name] of [[0.12, "3-light-on-the-dents"], [0.3, "4-sanding"], [0.52, "5-primer"], [0.65, "6-paint"], [0.84, "7-engine"], [1, "8-finished"]]) {
    await scene(f);
    await page.waitForTimeout(f === 0.12 ? 2500 : 1300);
    await save(name);
  }
  await page.locator(`#car-${lang}`).fill(lang === "ar" ? "تويوتا كامري 2021" : "Toyota Camry 2021");
  await page.locator(`#insurance-yes-${lang}`).dispatchEvent("click");
  await page.locator(`#prepare-${lang}`).dispatchEvent("click");
  await page.waitForTimeout(1800);
  await save("9-message");
  for (const [css, name, extra] of [[`#insurance-${lang}`, "10-insurance", 260], [`#reviews-${lang}`, "11-reviews", 0], [`#visit-${lang}`, "12-visit", kind === "phone" ? 300 : 0]]) {
    await top(css);
    await page.waitForTimeout(500);
    await top(css, extra);
    await page.waitForTimeout(1300);
    await save(name);
  }
  await context.close();
}
await Promise.all([shoot("ar", "phone", PHONE), shoot("en", "phone", PHONE), shoot("ar", "desktop", DESK), shoot("en", "desktop", DESK)]);
await browser.close();
