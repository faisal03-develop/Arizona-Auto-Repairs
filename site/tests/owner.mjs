// Walks through the demo the way the owner would. Start the site first (npm run start -- -p 3004),
// then: npm test   or   node tests/owner.mjs http://localhost:3004 [words from a test's name]
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import sharp from "sharp";
import ar from "../content/ar.ts";
import en from "../content/en.ts";

const base = process.argv[2] ?? "http://localhost:3004", only = process.argv[3];
const business = JSON.parse(await readFile(new URL("../data/business.json", import.meta.url)));
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const DESK = { viewport: { width: 1440, height: 900 } };
const MONDAY = "2027-01-04T06:00:00Z"; // Monday 10:00 in Sharjah
const C = { ar, en };

// Sections 5 and 6 of BUILD.md written out again, so a slip in the site's own data is caught.
const ZONES = {
  front_bumper: ["الصدّام الأمامي", "Front bumper"],
  bonnet: ["غطاء المحرك", "Bonnet"],
  windscreen: ["الزجاج الأمامي", "Windscreen"],
  roof: ["السقف", "Roof"],
  left_front: ["الجانب الأيسر الأمامي", "Left side, front"],
  left_rear: ["الجانب الأيسر الخلفي", "Left side, rear"],
  right_front: ["الجانب الأيمن الأمامي", "Right side, front"],
  right_rear: ["الجانب الأيمن الخلفي", "Right side, rear"],
  rear_window: ["الزجاج الخلفي", "Rear window"],
  boot: ["الصندوق الخلفي", "Boot"],
  rear_bumper: ["الصدّام الخلفي", "Rear bumper"],
};
const KEYS = Object.keys(ZONES);
const nameOf = (z, lang) => ZONES[z][lang === "ar" ? 0 : 1];
const CAR = { ar: "تويوتا كامري 2021", en: "Toyota Camry 2021" };
const HELLO = { ar: "السلام عليكم، سيارتي فيها ضرر", en: "Hello, my car is damaged" };
const PHOTOS = { ar: { 1: "سأرسل صورة واحدة هنا.", 2: "سأرسل صورتين هنا.", 3: "سأرسل 3 صور هنا." }, en: { 1: "I will send 1 photo here.", 2: "I will send 2 photos here.", 3: "I will send 3 photos here." } };
const expected = (lang, { zones = [], car, insurance, photos }) => [
  HELLO[lang] + (zones.length ? ":" : "."),
  ...zones.map((z) => `• ${nameOf(z, lang)}`),
  ...(car ? [lang === "ar" ? `السيارة: ${car}` : `Car: ${car}`] : []),
  ...(insurance ? [lang === "ar" ? `عن طريق التأمين: ${insurance}` : `Insurance claim: ${insurance}`] : []),
  ...(photos ? [PHOTOS[lang][photos]] : []),
];

const browser = await chromium.launch();
let failed = 0, passed = 0;
const clean = (s) => s.replace(/\u00a0/g, " ").replace(/[\u2066-\u2069]/g, "").trim();

async function check(name, run, { lang = "ar", time = MONDAY, path, ...options } = {}) {
  const context = await browser.newContext({ ...PHONE, ...options });
  const page = await context.newPage(), problems = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(base) && !/^(blob|data):/.test(r.url())) problems.push(`outside request: ${r.url()}`);
    if (r.method() !== "GET") problems.push(`${r.method()} request: ${r.url()}`);
    if (/camry|toyota|2021|%D9%83%D8%A7%D9%85/i.test(r.url())) problems.push(`typed details in a request: ${r.url()}`);
  });
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && !/GPU|WebGL|GL Driver/i.test(m.text()) && problems.push(`console: ${m.text()}`));
  page.setDefaultTimeout(8000);
  try {
    if (time) await page.clock.setFixedTime(new Date(time));
    await page.goto(`${base}/${path ?? lang}`, { waitUntil: "load" });
    // a page that freezes must fail its test, not hold up the others
    let bell;
    const late = new Promise((_, no) => (bell = setTimeout(() => no(Error("the page froze: not done after 40 s")), 40000)));
    await Promise.race([run(page, C[lang], lang), late]).finally(() => clearTimeout(bell));
    if (options.javaScriptEnabled !== false)
      assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length), 0, "something was stored");
    assert.deepEqual(problems, []);
    passed++;
    console.log(`ok    ${lang}  ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${lang}  ${name}\n      ${e.message.split("\n").slice(0, 14).join("\n      ").slice(0, 800)}`);
  } finally {
    await context.close();
  }
}

const jobs = [];
const one = (name, run, options) => (!only || name.includes(only)) && jobs.push(() => check(name, run, options));
const both = (name, run, options) => ["ar", "en"].forEach((lang) => one(name, run, { ...options, lang }));
const at = (page, id, lang) => page.locator(`#${id}-${lang}`);
const message = async (page, lang) => (await at(page, "bubble", lang).locator("p").allInnerTexts()).map(clean);
/** All the words a visitor can see. Sections far down are drawn only when near, so ask for all of them. */
const visible = (page) => page.evaluate(() => {
  document.querySelectorAll(".later").forEach((e) => (e.style.contentVisibility = "visible"));
  return document.body.innerText;
});
/** Taps the middle of a panel's own mark, as a finger would, wherever it is on the screen. */
async function tapZone(page, z, lang) {
  const zone = at(page, `zone-${z}`, lang);
  await zone.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  const spot = await zone.evaluate((e) => {
    const p = e.querySelector(".zone-plus"), r = (p ?? e.querySelector(".zone-hit")).getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  await page.touchscreen.tap(...spot);
}
const checked = async (page, lang) => {
  const car = [], list = [];
  for (const z of KEYS) {
    if ((await at(page, `zone-${z}`, lang).getAttribute("aria-checked")) === "true") car.push(z);
    if (await at(page, `list-${z}`, lang).isChecked()) list.push(z);
  }
  assert.deepEqual(car, list, "car and list differ");
  return car;
};
const photo = (await sharp({ create: { width: 40, height: 40, channels: 3, background: "#a33" } }).png().toBuffer());
const files = (n) => Array.from({ length: n }, (_, i) => ({ name: `IMG_${i}.png`, mimeType: "image/png", buffer: photo }));

both("main task on a phone: tap, type, add photos, see the message, nothing sent", async (page, t, lang) => {
  assert.deepEqual(await message(page, lang), expected(lang, {}));
  await tapZone(page, "rear_bumper", lang);
  await tapZone(page, "left_front", lang);
  await tapZone(page, "bonnet", lang);
  assert.deepEqual(await checked(page, lang), ["bonnet", "left_front", "rear_bumper"]);
  await page.locator(".bar-next").tap();
  await page.waitForFunction((id) => document.activeElement?.id === id, `car-${lang}`);
  await page.keyboard.type(CAR[lang]);
  await page.locator(".pick", { hasText: new RegExp(`^${t.form.answers.unsure}$`) }).tap();
  await at(page, "photos", lang).setInputFiles(files(2));
  assert.equal(await page.locator(".photo img").count(), 2);
  await at(page, "prepare", lang).tap();
  await page.getByRole("heading", { name: t.preview.heading }).waitFor();
  assert.deepEqual(await message(page, lang), expected(lang, { zones: ["bonnet", "left_front", "rear_bumper"], car: CAR[lang], insurance: t.form.answers.unsure, photos: 2 }));
  for (const text of [t.preview.demo, t.preview.reminder]) assert.ok(await page.getByText(text).isVisible(), text);
  await page.waitForFunction((id) => document.activeElement?.id === id, `message-h-${lang}`);
  assert.equal(await page.locator('a[href*="wa.me"], a[href*="whatsapp"]').count(), 0);
  await page.getByRole("button", { name: t.preview.again }).tap();
  assert.deepEqual(await checked(page, lang), []);
  assert.equal(await at(page, "car", lang).inputValue(), "");
  assert.equal(await page.locator(".photo img").count(), 0);
  assert.deepEqual(await message(page, lang), expected(lang, {}));
});

both("main task with the keyboard only", async (page, t, lang) => {
  const tabTo = async (id) => {
    for (let i = 0; i < 60; i++) {
      if (await page.evaluate((x) => document.activeElement?.id === x, `${id}-${lang}`)) return;
      await page.keyboard.press("Tab");
    }
    throw Error(`never reached ${id}`);
  };
  await tabTo("zone-bonnet");
  const ring = await at(page, "zone-bonnet", lang).locator(".zone-ring").evaluate((e) => getComputedStyle(e).stroke);
  assert.equal(ring, "rgb(255, 255, 255)", "focus ring");
  await page.keyboard.press("Space");
  await tabTo("zone-right_rear");
  await page.keyboard.press("Enter");
  await tabTo("list-roof");
  await page.keyboard.press("Space");
  await tabTo("car");
  await page.keyboard.type(CAR[lang]);
  await tabTo("insurance-yes");
  await page.keyboard.press("Space");
  await tabTo("photos");
  await tabTo("prepare");
  await page.keyboard.press("Enter");
  await page.getByRole("heading", { name: t.preview.heading }).waitFor();
  assert.deepEqual(await message(page, lang), expected(lang, { zones: ["bonnet", "roof", "right_rear"], car: CAR[lang], insurance: t.form.answers.yes }));
}, DESK);

both("all eleven areas: name, car, list, tag and message stay in step", async (page, t, lang) => {
  const on = [];
  for (const [i, z] of KEYS.entries()) {
    assert.equal(await at(page, `zone-${z}`, lang).getAttribute("aria-label"), nameOf(z, lang));
    if (i % 2) await tapZone(page, z, lang);
    else await page.locator("label", { has: at(page, `list-${z}`, lang) }).tap();
    on.push(z);
    assert.deepEqual((await checked(page, lang)).length, on.length, z);
    assert.ok((await page.locator(".tag").allInnerTexts()).map(clean).includes(nameOf(z, lang)), `tag ${z}`);
  }
  assert.deepEqual(await message(page, lang), expected(lang, { zones: KEYS }));
  // a second tap on the same place takes it away again
  await tapZone(page, "roof", lang);
  assert.ok(!(await checked(page, lang)).includes("roof"));
  assert.deepEqual(await message(page, lang), expected(lang, { zones: KEYS.filter((z) => z !== "roof") }));
});

both("left and right are the car's own sides in both languages", async (page, t, lang) => {
  const mid = async (z) => (await at(page, `zone-${z}`, lang).boundingBox()).x;
  for (const p of ["front", "rear"]) assert.ok((await mid(`left_${p}`)) < (await mid(`right_${p}`)), p);
  const y = async (z) => (await at(page, `zone-${z}`, lang).boundingBox()).y;
  assert.ok((await y("front_bumper")) < (await y("rear_bumper")));
});

both("nothing chosen, no car name: clear words, focus on the first gap", async (page, t, lang) => {
  await at(page, "prepare", lang).tap();
  await page.getByText(t.picker.none).waitFor();
  assert.ok(await page.getByText(t.form.carMissing).isVisible());
  await page.waitForFunction((id) => document.activeElement?.id === id, `zone-front_bumper-${lang}`);
  await page.locator("label", { has: at(page, "list-boot", lang) }).tap();
  assert.equal(await page.getByText(t.picker.none).count(), 0);
  await at(page, "prepare", lang).tap();
  await page.waitForFunction((id) => document.activeElement?.id === id, `car-${lang}`);
  assert.equal(await at(page, "car", lang).getAttribute("aria-invalid"), "true");
  await page.keyboard.type(CAR[lang]);
  assert.equal(await page.getByText(t.form.carMissing).count(), 0);
  await at(page, "prepare", lang).tap();
  await page.getByRole("heading", { name: t.preview.heading }).waitFor();
  assert.deepEqual(await message(page, lang), expected(lang, { zones: ["boot"], car: CAR[lang] }));
});

both("photos: at most six, can be removed, other files ignored", async (page, t, lang) => {
  const input = at(page, "photos", lang);
  await input.setInputFiles([...files(1), { name: "x.pdf", mimeType: "application/pdf", buffer: photo }]);
  assert.equal(await page.locator(".photo img").count(), 1);
  assert.equal((await message(page, lang)).at(-1), PHOTOS[lang][1]);
  await input.setInputFiles(files(7));
  assert.equal(await page.locator(".photo img").count(), 6);
  assert.ok(await page.getByText(t.form.tooMany).isVisible());
  assert.ok(!(await input.isVisible()));
  for (let i = 0; i < 3; i++) await page.locator(".photo-remove").first().tap();
  assert.equal(await page.locator(".photo img").count(), 3);
  assert.equal(await page.getByText(t.form.tooMany).count(), 0);
  assert.equal((await message(page, lang)).at(-1), PHOTOS[lang][3]);
  assert.ok(await page.locator(".photo img").first().evaluate((e) => e.naturalWidth === 40 && e.src.startsWith("blob:")));
});

both("insurance: yes shows the link to the five steps, and the car waits at the barrier", async (page, t, lang) => {
  assert.equal(await page.getByRole("link", { name: t.form.steps }).count(), 0);
  await page.locator(".pick", { hasText: new RegExp(`^${t.form.answers.yes}$`) }).tap();
  const link = page.getByRole("link", { name: t.form.steps });
  assert.equal(await link.getAttribute("href"), `#insurance-${lang}`);
  const steps = page.locator(".lane-steps > li:visible");
  assert.equal(await steps.count(), 5);
  const state = () => page.evaluate(() => {
    const car = document.querySelector(".lane-car").getBoundingClientRect(), gate = document.querySelector(".gate");
    return { nose: car.bottom, bar: gate.getBoundingClientRect().top, open: gate.hasAttribute("data-open"), step: [...document.querySelectorAll(".lane-steps > li")].findIndex((e) => e.hasAttribute("data-now")) };
  });
  const put = (y) => page.evaluate((y) => scrollTo({ top: document.querySelector(".lane-steps").getBoundingClientRect().top + scrollY + document.querySelector(".gate").parentElement.offsetTop + document.querySelector(".gate").parentElement.offsetHeight - innerHeight * 0.6 + y, behavior: "instant" }), y);
  await put(20);
  await page.waitForFunction(() => document.querySelectorAll(".lane-steps > li")[3].hasAttribute("data-now"));
  await page.waitForTimeout(700);
  let s = await state();
  assert.ok(!s.open && s.nose < s.bar && s.step === 3, JSON.stringify(s));
  await put(330);
  await page.waitForFunction(() => document.querySelectorAll(".lane-steps > li")[4].hasAttribute("data-now"));
  s = await state();
  assert.ok(s.open && s.step === 4, JSON.stringify(s));
});

both("reviews: four choices, right numbers", async (page, t) => {
  for (const [key, n] of [["clean", 35], ["quick", 25], ["accident", 7], ["stars", 597]]) {
    await page.getByRole("button", { name: `${t.reviews.picks[key]} ${n}` }).tap();
    const label = await page.locator("[role=img]:visible").getAttribute("aria-label");
    assert.ok(label.includes(String(n)) && label.includes("622") && label.includes(t.reviews.picks[key]), label);
  }
});

both("facts on the page match the business file", async (page, t, lang) => {
  const text = clean(await visible(page));
  for (const f of [business.phone_display, "896V+FXW", "4.9", "622", "597", "35", "25", "999", "8:00", "13:00", "16:00", "19:30", t.concept, t.hero.hurt, t.visit.hours2, t.insurance.bring, t.insurance.note, t.footer]) assert.ok(text.includes(f), f);
  for (const s of t.services.items) assert.ok(text.includes(s.name), s.name);
  const phones = await page.locator('a[href^="tel:"]').evaluateAll((a) => a.map((x) => x.getAttribute("href")));
  assert.ok(phones.length >= 2 && phones.every((p) => p === `tel:${business.phone}`), String(phones));
  assert.equal(await page.getByRole("link", { name: t.visit.map }).getAttribute("href"), "https://www.google.com/maps/search/?api=1&query=896V%2BFXW%20Sharjah");
  // digits like 1234 in both languages, no letter-spacing, right font and direction
  assert.ok(!/[٠-٩۰-۹]/.test(text), "Arabic-Indic digits");
  const look = await page.evaluate(() => ({ dir: document.documentElement.dir, lang: document.documentElement.lang, font: getComputedStyle(document.body).fontFamily, spaced: [...document.querySelectorAll("body *")].filter((e) => !["normal", "0px"].includes(getComputedStyle(e).letterSpacing)).length }));
  assert.equal(look.dir, lang === "ar" ? "rtl" : "ltr");
  assert.equal(look.lang, lang);
  assert.equal(look.spaced, 0);
  // the seven days in the chart, read as a screen reader would
  const days = (await page.locator(".hours li").allTextContents()).map(clean);
  assert.equal(days.length, 7);
  for (const d of days.slice(0, 6)) for (const h of ["8:00", "13:00", "16:00", "19:30"]) assert.ok(d.includes(h), d);
  assert.ok(days[6].includes(t.days.fri) && days[6].includes(t.visit.closed) && !days[6].includes("8:00"), days[6]);
}, DESK);

const open = (page) => page.locator("p:has(> span.rounded-full):visible").first().innerText().then(clean);
for (const [name, time, words] of [
  ["Monday 10:00", "2027-01-04T06:00:00Z", { ar: "مفتوح الآن حتى 13:00", en: "Open now until 13:00" }],
  ["Monday 14:00", "2027-01-04T10:00:00Z", { ar: "مغلق الآن، نفتح اليوم الساعة 16:00", en: "Closed now. We open today at 16:00" }],
  ["Monday 19:29", "2027-01-04T15:29:00Z", { ar: "مفتوح الآن حتى 19:30", en: "Open now until 19:30" }],
  ["Thursday 20:00", "2027-01-07T16:00:00Z", { ar: "مغلق الآن، نفتح يوم السبت الساعة 8:00", en: "Closed now. We open Saturday at 8:00" }],
  ["Friday 12:00", "2027-01-08T08:00:00Z", { ar: "مغلق الآن، نفتح يوم السبت الساعة 8:00", en: "Closed now. We open Saturday at 8:00" }],
])
  both(`clock: ${name} in Sharjah`, async (page, t, lang) => {
    await page.waitForFunction(() => [...document.querySelectorAll("p > span.rounded-full")].some((e) => e.parentElement.innerText.trim().length > 3));
    assert.equal(await open(page), words[lang]);
  }, { time, timezoneId: "America/New_York" });

one("switching language keeps the choices, the text and the place", async (page) => {
  await tapZone(page, "windscreen", "ar");
  await at(page, "car", "ar").fill("Toyota Camry 2021");
  await at(page, "photos", "ar").setInputFiles(files(1));
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.getByRole("link", { name: "English" }).tap();
  await page.getByRole("heading", { name: en.hero.headline }).waitFor();
  assert.deepEqual(await checked(page, "en"), ["windscreen"]);
  assert.deepEqual(await message(page, "en"), expected("en", { zones: ["windscreen"], car: "Toyota Camry 2021", photos: 1 }));
  assert.equal(await page.evaluate(() => document.documentElement.dir), "ltr");
  await page.getByRole("link", { name: "العربية" }).tap();
  await page.getByRole("heading", { name: ar.hero.headline }).waitFor();
  assert.deepEqual(await checked(page, "ar"), ["windscreen"]);
});

one("taps work while the page is still gliding", async (page, t, lang) => {
  await page.evaluate(() => scrollTo({ top: 500, behavior: "smooth" }));
  await page.waitForTimeout(120);
  const box = await at(page, "zone-roof", lang).boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, Math.min(box.y + box.height * 0.6, 700));
  assert.equal((await checked(page, lang)).length, 1);
});

both("scroll scene: five stages follow the page, with the visitor's own damage", async (page, t, lang) => {
  assert.ok(await page.locator(".repair-whose").first().innerText().then((x) => clean(x) === t.services.example));
  await tapZone(page, "boot", lang);
  assert.equal(clean(await page.locator(".repair-whose:visible").innerText()), t.services.yours);
  const go = (f) => page.evaluate((f) => { const r = document.querySelector(".repair"); scrollTo({ top: r.getBoundingClientRect().top + scrollY + (r.offsetHeight - innerHeight) * f, behavior: "instant" }); }, f);
  await go(0);
  await page.locator(".repair-canvas[data-ready]").waitFor({ timeout: 20000 });
  for (const [i, f] of [0.08, 0.3, 0.55, 0.84, 0.97].entries()) {
    await go(f);
    await page.waitForFunction((i) => document.querySelectorAll(".repair-list li")[i].hasAttribute("data-now"), i, { timeout: 15000 });
    assert.ok(await page.getByRole("heading", { name: t.services.items[i].name, exact: true }).isVisible());
  }
});

both("less motion: five still pictures, nothing pinned, nothing moves", async (page, t, lang) => {
  assert.equal(await page.locator(".repair-still:visible").count(), 5);
  assert.ok(!(await page.locator(".repair-canvas").isVisible()));
  const tall = await page.locator(".repair").evaluate((e) => e.offsetHeight / innerHeight);
  assert.ok(tall < 4, `scene is ${tall} screens`);
  await tapZone(page, "bonnet", lang);
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  assert.deepEqual(await checked(page, lang), ["bonnet"]);
}, { reducedMotion: "reduce" });

both("without JavaScript the page can still be read", async (page, t) => {
  for (const x of [t.hero.headline, t.services.items[2].name, t.insurance.steps[3], t.visit.line]) assert.ok(clean(await visible(page)).includes(x), x);
  assert.equal(await page.locator(".repair-still:visible").count(), 5);
}, { javaScriptEnabled: false });

one("other addresses: start in Arabic, unknown pages say so, no search engines", async (page) => {
  assert.equal(new URL(page.url()).pathname, "/ar");
  for (const [path, to] of [["/fr", "/ar"], ["/en", "/en"]]) {
    const r = await page.request.get(base + path);
    assert.equal(new URL(r.url()).pathname, to);
    assert.match(r.headers()["x-robots-tag"], /noindex/);
  }
  const r = await page.request.get(`${base}/ar/nothing`);
  assert.equal(r.status(), 404);
  const html = await r.text();
  assert.ok(html.includes(ar.missing.heading) && html.includes(ar.concept));
  const home = await (await page.request.get(`${base}/ar`)).text();
  for (const secret of ["OUTREACH", "ld+json", "wa.me"]) assert.ok(!home.includes(secret), secret);
}, { path: "" });

// Every width from section 9, small phones, and the widths of a half screen. 720 by 450 is 1440 at 200% zoom.
for (const [w, h] of [[320, 568], [360, 640], [390, 664], [768, 1024], [900, 800], [1024, 768], [1100, 800], [1440, 900], [720, 450]])
  both(`layout at ${w} by ${h}: nothing sideways, cut off or covered`, async (page, t, lang) => {
    await page.locator("label", { has: at(page, "list-left_front", lang) }).click();
    await page.locator("label", { has: at(page, "list-right_rear", lang) }).click();
    await page.locator("label", { has: at(page, "list-bonnet", lang) }).click();
    const bad = await page.evaluate((W) => {
      // on a phone innerWidth grows with a page that is too wide, so compare with the real width
      const out = [];
      if (document.documentElement.scrollWidth > W) out.push(`page is ${document.documentElement.scrollWidth} wide`);
      for (const e of document.querySelectorAll("body *")) {
        const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (!own || e.closest(".sr-only, .repair-list, svg") || !e.checkVisibility({ opacityProperty: true })) continue;
        const range = document.createRange();
        range.selectNodeContents(e);
        const r = range.getBoundingClientRect();
        if (r.width && (r.left < -0.5 || r.right > W + 0.5)) out.push(`${e.className || e.tagName} "${e.textContent.slice(0, 24)}" ${Math.round(r.left)} to ${Math.round(r.right)}`);
        if (parseFloat(getComputedStyle(e).fontSize) < 12.9) out.push(`small text: ${e.textContent.slice(0, 24)}`);
      }
      // things a finger must hit
      for (const e of document.querySelectorAll("a, button, .choice, .pick, .photo-add")) {
        if (!e.checkVisibility()) continue;
        const r = e.getBoundingClientRect();
        if (r.height < 43.5 && !e.closest("footer")) out.push(`low target ${Math.round(r.height)}: ${e.textContent.slice(0, 24)}`);
      }
      const tags = [...document.querySelectorAll(".tag")].map((e) => e.getBoundingClientRect());
      tags.forEach((a, i) => tags.slice(i + 1).forEach((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom && out.push("two tags overlap")));
      return out;
    }, w);
    assert.deepEqual(bad, []);
    // the end of the page is not hidden by the fixed bar
    // sections get their real height as they come near, so go down until the height has been steady for a second
    await page.evaluate(async () => {
      for (let steady = 0, last = 0; steady < 5; ) {
        scrollTo({ top: 1e6, behavior: "instant" });
        await new Promise((ok) => setTimeout(ok, 200));
        const now = document.documentElement.scrollHeight;
        steady = now === last && scrollY + innerHeight >= now - 2 ? steady + 1 : 0;
        last = now;
      }
    });
    const [foot, bar] = await page.evaluate(() => {
      const b = document.querySelector(".bottom-bar").getBoundingClientRect(), last = [...document.querySelectorAll("footer p, footer span")].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect().bottom);
      return [Math.max(...last), b.height ? b.top : innerHeight];
    });
    assert.ok(foot <= bar + 1, `footer ends at ${foot}, bar starts at ${bar}`);
    // in the scene, the words of every stage end above the car's own area, and the note is readable
    const words = await page.evaluate(() => {
      const box = document.querySelector(".repair-text").getBoundingClientRect(), view = document.querySelector(".repair-view").getBoundingClientRect(), note = document.querySelector(".repair-note").getBoundingClientRect();
      return { room: note.top - box.bottom, side: innerWidth >= 1024, view: view.height, over: [...document.querySelectorAll(".repair-list :is(h3,p)")].filter((e) => e.scrollWidth > e.clientWidth + 1).length };
    });
    assert.equal(words.over, 0);
    if (!words.side && h > 500) assert.ok(words.room > words.view * 0.3, `only ${Math.round(words.room)} px left for the car`);
  }, { viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900 });

const began = Date.now();
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close();
console.log(`\n${passed} passed, ${failed} failed, ${Math.round((Date.now() - began) / 1000)} s`);
process.exit(failed ? 1 : 0);
