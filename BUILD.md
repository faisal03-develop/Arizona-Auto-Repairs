# Arizona Auto Repairs Workshop: complete build document

Sharjah, United Arab Emirates. Research checked on 28 December 2026.

**For Faisal:** give this file to Claude Code and say: *"Read BUILD.md from start to end, then build the demo by following it phase by phase."*

## 0. Instructions for Claude

You are building this website for Faisal, a full-stack developer who will show it to the business owner as a proof of concept. This document holds everything you need. Work through section 9 phase by phase without waiting for approval between phases.

- **If something is unclear**, choose the simplest option that fits section 3 and note it in `NOTES.md`. Do not stop to ask.
- **Stop and ask only** before deploying, pushing to a remote, spending money, or if a fact you truly need is missing.
- **Before writing any code**, read `site/AGENTS.md` and the relevant pages in `site/node_modules/next/dist/docs/`. The installed Next.js may be newer than what you know, and older patterns may be wrong.
- **Track progress** by ticking the boxes in section 9 as you finish. If a session ends early, the next one continues from the first unticked box.
- **Look at what you build.** Take screenshots at 390 px and 1440 px wide after each visual phase, study them, and fix what looks wrong before moving on.

## 1. The business

An accident repair and general workshop in Sharjah's industrial area, with excellent reviews and no online presence of its own: no website, no social pages found, and a Google listing that still shows as unclaimed.

| Item | Detail |
| --- | --- |
| Phone and WhatsApp | +971 50 677 7994 |
| Email | None found |
| Address | 11/2, 22 Street, Industrial Area 2, Sharjah, UAE. Plus code `896V+FXW Sharjah`. Another directory says Street 16, so the plus code is the safest way to find it |
| Hours | Saturday to Thursday 8:00 to 13:00 and 16:00 to 19:30, Friday closed. Time zone Asia/Dubai |
| Google rating | 4.9 from 622 reviews, 597 of them five-star, as of 28 December 2026 |
| Languages | Reviews are in Arabic and English |
| Insurers | An insurance site lists the workshop for Al Sagr and Insurance House. Not confirmed, so not on the site |
| Listing | Google shows "Claim this business" |

### Services

- Accident repair
- Insurance repair
- Bodywork
- Bumper repair and painting
- General repairs and maintenance

### Online presence today

- Website: none found
- Facebook, Instagram, TikTok: none found
- 2GIS: https://2gis.ae/sharjah/firm/70000001039695522
- Yango Maps: https://maps.yango.com/en-ae/org/161825261723/

### What customers praise

Google's own review topics: clean work (35 reviews), quick turnaround (25), accident repair (7).

### Watch out for

No logo, sign or brand colours were found. The palette below is a placeholder chosen for the demo. Say so in `NOTES.md`, and keep all colours in `globals.css` so they can change in one place.

## 2. What this demo has to do

Visitors have just had an accident, or are looking at a dent they want fixed. They are stressed, on a phone, and used to doing everything on WhatsApp. They want to know: can you fix it, what happens with insurance, where are you, are you open.

The owner should look at it and think: *this sends me the right photos before the car arrives.*

**Main task:** tap where the damage is, add photos, and get a ready WhatsApp message.

## 3. Rules

These hold for the whole project, whatever else you are asked to improve.

1. **This is a concept, not the business's site.** Every page carries the visible concept label from the copy section. It is not hidden, tiny or low contrast.
2. **Use only facts in this document.** If something is missing, leave it out or use the marked placeholder. Never invent prices, guarantees, years, staff names, certifications, awards or testimonials.
3. **Nothing reaches the business.** Forms end in an on-screen preview. No email, no WhatsApp send, no API call, no analytics. Plain `tel:` and map links are fine, because the visitor chooses to use them.
4. **Never contact the business yourself**, by any channel. Faisal does the outreach.
5. **No photos from Google, Facebook or Instagram.** They belong to the business or its customers. Use the drawn graphics described here. Licensed stock is acceptable for texture only, never shown as their shop, staff or customers.
6. **Do not copy their logo.** Set the name in the display font.
7. **Keep it private.** `BUILD.md` and `docs/` stay outside `site/`, so they are never deployed. If you create a GitHub repository, make it private.
8. **Do not deploy or push without Faisal's yes.** Everything before that, do without asking.

## 4. Design

**Idea: point at the damage.** A clean outline of a car fills the first screen, and the visitor taps where it is hurt. It works without reading, in any language, which suits Sharjah. The look borrows from a body shop between paint coats: primer grey, deep petrol, and one amber used only for damage.

### Colours

| Name | Value | Use |
| --- | --- | --- |
| `petrol` | `#0B4F5C` | Header, main buttons, headings, footer |
| `petrol-deep` | `#073741` | Pressed states, footer base |
| `amber` | `#F2A900` | Damage only: selected zones on the car and their labels. Always with ink text |
| `primer` | `#E7EAEA` | Page background, like primer paint |
| `panel` | `#FFFFFF` | Panels and form fields |
| `line` | `#8A9496` | Car outline details, thin rules |
| `ink` | `#14201F` | Text |
| `quiet` | `#4C5A5B` | Secondary text |

On petrol areas, switch the focus outline to white. Amber never carries white text. A selected zone also gets a tick and a text label, so colour is not the only signal.

### Type

- **IBM Plex Sans Arabic**: everything on the Arabic page, including its Latin letters and digits
- **IBM Plex Sans**: everything on the English page. Set `html[lang="en"] body { font-family: var(--font-latin) }`

One family in two scripts keeps both languages equal. Headline `clamp(2.25rem, 7vw, 4rem)`, weight 700. Arabic needs line height 1.35 in headlines and 1.75 in body, and never letter-spacing or capitals. Use Western digits (0 to 9) in both languages.

### Layout and motion

- **Phone first.** Headline, one line of help, then the car at full height. The running count of selected areas and the next button sit in a bar at the bottom.
- **Desktop:** the car takes the middle third, headline and hours on the start side, the message preview on the end side, so choosing a zone visibly writes the message.
- Panels have 10 px corners and a 1 px line, no shadows. Page width 1200 px.
- **Right to left:** use logical CSS everywhere (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, `inset-inline`). No `left` or `right` in layout. Mirror arrows. Do not mirror the car, phone numbers, times or the plus code. Wrap those in `<bdi dir="ltr">`.
- **In the car labels, left and right mean the car's own sides, as seen by the driver.** The car is drawn from above with the front at the top, so its left side is on the left of the drawing in both languages.
- Motion: a tapped zone fills in 150 ms. Nothing else.

Avoid the look of a generated template: no gradient blobs, no glass cards, no three identical icon cards in a row, no small uppercase label above every heading, no emoji as icons, no counters that animate up, no fade-in on every section, no invented logos or trust badges.

## 5. Pages and final copy

Arabic is the default at `/ar`, English is at `/en`. The switch shows the *other* language's name: **English** on the Arabic page, **العربية** on the English page. Keep the visitor's selections when switching.

The Arabic below is clear standard Arabic. **Ask a native speaker to read it before the owner sees it**, and note that in `NOTES.md`.

| Place | Arabic | English |
| --- | --- | --- |
| Concept label, thin petrol strip at the very top | نموذج مقترح من فيصل، وليس الموقع الرسمي. | Concept by Faisal. Not the official site. |
| Name | أريزونا لتصليح السيارات | Arizona Auto Repairs Workshop |
| Hero headline | أين الضرر؟ | Where is the damage? |
| Hero line | المس مكان الضرر، أضف الصور، وأرسلها إلى الورشة على واتساب. | Tap the damaged area, add photos, and send them to the workshop on WhatsApp. |
| Main button | تجهيز رسالة واتساب | Prepare WhatsApp message |
| Second button | اتصل بالورشة | Call the workshop |
| Open | مفتوح الآن حتى {time} | Open now until {time} |
| Closed, opens today | مغلق الآن، نفتح اليوم الساعة {time} | Closed now. We open today at {time} |
| Closed, opens later | مغلق الآن، نفتح يوم {day} الساعة {time} | Closed now. We open {day} at {time} |
| Services heading | ماذا نصلح | What we repair |
| Accident repair | إصلاح أضرار الحوادث | Accident repair |
| Insurance repair | إصلاحات التأمين | Insurance repair |
| Bodywork | السمكرة وإصلاح الهيكل | Bodywork |
| Bumpers | إصلاح الصدّام وصبغه | Bumper repair and painting |
| General | الصيانة والتصليحات العامة | General repairs and maintenance |
| Insurance heading | كيف يتم الإصلاح عن طريق التأمين | How an insurance repair works |
| Reviews heading | 4.9 على جوجل من 622 تقييماً | 4.9 on Google from 622 reviews |
| Reviews line | أكثر ما يذكره العملاء: نظافة العمل (35)، سرعة الإنجاز (25)، إصلاح الحوادث (7). بيانات جوجل، ديسمبر 2026. | What customers mention most: clean work (35), quick turnaround (25), accident repair (7). Google data, December 2026. |
| Visit heading | كيف تصل إلينا | How to find us |
| Visit line | المنطقة الصناعية 2، الشارقة. استخدم الرمز 896V+FXW في خرائط جوجل. | Industrial Area 2, Sharjah. Use the code 896V+FXW in Google Maps. |
| Map button | افتح الموقع في الخريطة | Open in Maps |
| Hours, line 1 | السبت إلى الخميس: 8:00 إلى 13:00، ومن 16:00 إلى 19:30 | Saturday to Thursday: 8:00 to 13:00 and 16:00 to 19:30 |
| Hours, line 2 | الجمعة: مغلق | Friday: closed |
| Hours note | قد تتغير المواعيد في رمضان والعطل الرسمية. اتصل قبل الحضور. | Hours may differ in Ramadan and on public holidays. Please call first. |
| Footer | تصميم مقترح أعدّه فيصل لعرضه على الورشة. | Design concept made by Faisal to show the workshop. |

**Order on the page:** concept label, header, damage picker, services, insurance steps, reviews, visit with split hours, footer.

**Split hours:** draw the week as seven rows with two bars each on a shared time line from 7:00 to 20:00, plus the times as text. The gap from 13:00 to 16:00 is what people get wrong, so make it obvious.

**Insurance steps**, a numbered list because the order matters:

| Step | Arabic | English |
| --- | --- | --- |
| 1 | أبلغ الشرطة واحصل على تقرير الحادث. | Report the accident to the police and get the accident report. |
| 2 | أبلغ شركة التأمين وافتح مطالبة. | Tell your insurer and open a claim. |
| 3 | أحضر السيارة إلى الورشة أو أرسل الصور لمعاينة أولية. | Bring the car in, or send photos for a first look. |
| 4 | تنتظر الورشة موافقة شركة التأمين قبل بدء الإصلاح. | The workshop waits for the insurer's approval before starting. |
| 5 | يبدأ الإصلاح، ثم تستلم سيارتك. | The repair is done, and you collect your car. |
| Bring | أحضر معك: تقرير الحادث، ملكية السيارة، رخصة القيادة، الهوية الإماراتية. | Bring: accident report, vehicle registration, driving licence, Emirates ID. |
| Note | هذه خطوات عامة. اسأل شركة التأمين عن شروطها وعن الورش المعتمدة لديها. | These are general steps. Ask your insurer about its own rules and approved workshops. |

Do not name any insurer on the site.

## 6. Signature feature: tap the damage

**The drawing**

An inline SVG of a car from above, front at the top, `viewBox="0 0 360 720"`, simple and symmetrical, about 200 wide by 620 tall in the middle. White panels, 2 px outlines in petrol, thin detail lines in `line` grey.

Eleven zones, each a separate closed `<path>` that touches its neighbours without overlapping:

| Key | Arabic | English |
| --- | --- | --- |
| front_bumper | الصدّام الأمامي | Front bumper |
| bonnet | غطاء المحرك | Bonnet |
| windscreen | الزجاج الأمامي | Windscreen |
| roof | السقف | Roof |
| left_front | الجانب الأيسر الأمامي | Left side, front |
| left_rear | الجانب الأيسر الخلفي | Left side, rear |
| right_front | الجانب الأيمن الأمامي | Right side, front |
| right_rear | الجانب الأيمن الخلفي | Right side, rear |
| rear_window | الزجاج الخلفي | Rear window |
| boot | الصندوق الخلفي | Boot |
| rear_bumper | الصدّام الخلفي | Rear bumper |

- Each zone is keyboard reachable with `role="checkbox"`, `aria-checked` and its name. Space and Enter toggle it. Several can be chosen.
- Selected zones fill with amber and show a tick.
- **The same list as plain checkboxes sits under the car**, linked to the drawing both ways. Bumpers and side panels are thin on a phone, so widen their hit area with a transparent stroke of 24 px.

**Photos**

- One "add photos" control: `<input type="file" accept="image/*" multiple>`. Up to 6, shown as thumbnails with a remove button.
- Previews use `URL.createObjectURL` and are released on removal. **Photos never leave the phone.** Say so: "الصور تبقى على جهازك" / "Photos stay on your phone".
- A web link can fill in WhatsApp text but **cannot attach photos**. So the last step tells the visitor to attach them in the chat. Do not pretend otherwise.

**The message**

It builds itself live as choices are made. Inside the message, list zones in the visitor's language.

```text
السلام عليكم، سيارتي فيها ضرر:
• الصدّام الأمامي
• الجانب الأيمن الأمامي
السيارة: تويوتا كامري 2021
عن طريق التأمين: نعم
سأرسل 3 صور هنا.
```

```text
Hello, my car is damaged:
• Front bumper
• Right side, front
Car: Toyota Camry 2021
Insurance claim: Yes
I will send 3 photos here.
```

**In the demo**, the button opens a preview that looks like a chat with this message in a bubble. It does not open WhatsApp. For a client, the same button would open `https://wa.me/971506777994?text=` plus the encoded message. Leave that as one commented line in the code, switched by a `DEMO_MODE = true` constant.

## 7. Details form

Below the car, three short fields complete the message.

| Field | Arabic | English | Notes |
| --- | --- | --- | --- |
| Car | نوع السيارة وسنة الصنع | Car make, model and year | Text. Example: "تويوتا كامري 2021" / "Toyota Camry 2021" |
| Insurance | هل الإصلاح عن طريق التأمين؟ | Is this an insurance claim? | نعم / لا / لا أعرف بعد. Yes / No / Not sure yet |
| Photos | أضف صور الضرر | Add photos of the damage | Optional |

| Message | Arabic | English |
| --- | --- | --- |
| Nothing selected | المس مكان الضرر أولاً، أو اختره من القائمة. | Tap the damaged area first, or choose it from the list. |
| Car missing | اكتب نوع السيارة. | Enter the car make and model. |
| Too many photos | يمكنك إضافة 6 صور كحد أقصى. | You can add up to 6 photos. |
| Preview heading | هكذا تصل الرسالة إلى الورشة | This is how the message reaches the workshop |
| Photo reminder | بعد فتح واتساب، أرفق الصور في المحادثة. | When WhatsApp opens, attach your photos in the chat. |
| Demo note | هذا نموذج تجريبي. لم يتم إرسال أي شيء. | This is a demo. Nothing was sent. |
| Again | ابدأ من جديد | Start again |

If the visitor answers "Yes" to insurance, show a short link under it to the insurance steps.

If anyone is hurt, the site must not be the first stop. One quiet line under the hero: "إذا كان هناك مصابون، اتصل بالشرطة على 999 أولاً." / "If anyone is hurt, call the police on 999 first." 

## 8. Technical build

### Setup

Run this in the project folder, the one that holds this file:

```bash
npx create-next-app@latest site --ts --app --tailwind --eslint --no-src-dir --use-npm --import-alias "@/*" --yes
```

It creates `site/` with Next.js, React, TypeScript and Tailwind CSS 4. It was tested on 28 December 2026 with Next.js 16.5 and Node 22. Do not add a UI kit, a CMS, a database or a state library: this demo does not need them. SVG and CSS cover all the graphics. The fonts download from Google during the first build, so be online.

For screenshots and the phase tests, add Playwright: `npm i -D playwright && npx playwright install chromium`. If Chromium reports missing system libraries, ask Faisal to run `npx playwright install-deps chromium`, because it needs his password.

### Folders

```text
arizona_auto_repairs_workshop/
  CLAUDE.md            short pointer to this file
  BUILD.md             this file
  NOTES.md             you create it: decisions you made, questions for the owner
  docs/OUTREACH.md     private contact log
  data/business.json   public facts, same as below
  site/                the website, and the only part that is ever deployed
    app/[lang]/        layout.tsx, page.tsx
    components/        ConceptLabel, Header, OpenNow, DamagePicker, CarTop (the SVG),
                       PhotoPicker, MessagePreview, Services, InsuranceSteps, Reviews, Hours, Visit
    content/           ar.ts, en.ts
    lib/               hours.ts, zones.ts, message.ts
    data/              business.json
```

### Code to start from

These files were type-checked and tested. Copy them as they are, then build on them. Phone number, address, hours and rating are always read from `business.json`, never typed again in a component.

**File: `site/data/business.json`**

```json
{
  "name": "Arizona Auto Repairs Workshop",
  "checked_on": "2026-12-28",
  "phone": "+971506777994",
  "phone_display": "+971 50 677 7994",
  "whatsapp": "+971506777994",
  "address": "11/2, 22 Street, Industrial Area 2, Sharjah, UAE. Google plus code 896V+FXW",
  "map_url": "https://www.google.com/maps/search/?api=1&query=896V%2BFXW%20Sharjah",
  "timezone": "Asia/Dubai",
  "hours": {
    "mon": [["08:00", "13:00"], ["16:00", "19:30"]],
    "tue": [["08:00", "13:00"], ["16:00", "19:30"]],
    "wed": [["08:00", "13:00"], ["16:00", "19:30"]],
    "thu": [["08:00", "13:00"], ["16:00", "19:30"]],
    "fri": [],
    "sat": [["08:00", "13:00"], ["16:00", "19:30"]],
    "sun": [["08:00", "13:00"], ["16:00", "19:30"]]
  },
  "languages": [
    "ar",
    "en"
  ],
  "google": {
    "rating": 4.9,
    "reviews": 622
  }
}
```

**File: `site/next.config.ts`**

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep every option create-next-app generated here (for example
  // cacheComponents, partialPrefetching and turbopack), then add:
  async headers() {
    return [
      { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  async redirects() {
    return [{ source: "/", destination: "/ar", permanent: false }];
  },
};

export default nextConfig;
```

**File: `site/app/[lang]/layout.tsx`**

```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IBM_Plex_Sans_Arabic, IBM_Plex_Sans } from "next/font/google";
import "../globals.css";

const plexar = IBM_Plex_Sans_Arabic({ weight: ["400", "500", "600", "700"], subsets: ["arabic", "latin"], variable: "--f-plexar", display: "swap" });
const plex = IBM_Plex_Sans({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--f-plex", display: "swap" });

const LANGS = ["ar", "en"];

export const metadata: Metadata = {
  title: "Arizona Auto Repairs Workshop | Concept",
  description: "Concept website by Faisal. Not the official site.",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!LANGS.includes(lang)) notFound();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${plexar.variable} ${plex.variable}`}>
      <body>{children}</body>
    </html>
  );
}
```

Delete the generated `site/app/layout.tsx` and `site/app/page.tsx`. The home page becomes `site/app/[lang]/page.tsx`.

**File: `site/app/globals.css`**

```css
@import "tailwindcss";

@theme inline {
  --color-petrol: #0B4F5C;
  --color-petrol-deep: #073741;
  --color-amber: #F2A900;
  --color-primer: #E7EAEA;
  --color-panel: #FFFFFF;
  --color-line: #8A9496;
  --color-ink: #14201F;
  --color-quiet: #4C5A5B;
  --font-body: var(--f-plexar), sans-serif;
  --font-latin: var(--f-plex), sans-serif;
}

body {
  background: var(--color-primer);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: 1.0625rem;
  line-height: 1.55;
}

:focus-visible {
  outline: 3px solid var(--color-petrol);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

**File: `site/lib/hours.ts`**

```ts
// Opening hours in the shop's own time zone, wherever the visitor is.
export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
export type WeekHours = Record<DayKey, [string, string][]>;

const ORDER: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export function shopNow(timeZone: string, now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    day: parts.weekday.toLowerCase().slice(0, 3) as DayKey,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    isoDate: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

export type OpenState =
  | { open: true; closesAt: string }
  | { open: false; nextDay: DayKey; opensAt: string; inDays: number }
  | { open: false; nextDay: null };

export function openState(hours: WeekHours, timeZone: string, now = new Date()): OpenState {
  const { day, minutes } = shopNow(timeZone, now);
  const start = ORDER.indexOf(day);
  for (const [from, to] of hours[day]) {
    if (minutes >= toMinutes(from) && minutes < toMinutes(to)) return { open: true, closesAt: to };
  }
  for (let i = 0; i <= 7; i++) {
    const d = ORDER[(start + i) % 7];
    const slot = hours[d].find(([from]) => i > 0 || toMinutes(from) > minutes);
    if (slot) return { open: false, nextDay: d, opensAt: slot[0], inDays: i };
  }
  return { open: false, nextDay: null };
}

// The next days a customer can pick, starting tomorrow. Closed days are skipped.
export function nextOpenDays(hours: WeekHours, timeZone: string, count = 6, now = new Date()) {
  const { isoDate } = shopNow(timeZone, now);
  const out: { isoDate: string; day: DayKey }[] = [];
  const cursor = new Date(`${isoDate}T12:00:00Z`);
  for (let i = 0; i < 30 && out.length < count; i++) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const day = ORDER[(cursor.getUTCDay() + 6) % 7];
    if (hours[day].length) out.push({ isoDate: cursor.toISOString().slice(0, 10), day });
  }
  return out;
}
```

### Technical rules

- **Time**: anything that depends on the current time (open now, bookable days, dates) runs in a client component after mount, with a neutral first render. Otherwise the server and browser disagree and the page shows an error.
- **Open now** uses the shop's time zone, `Asia/Dubai`, not the visitor's. The helper does this. Public holidays are unknown, so show "holiday hours may differ" near the hours.
- **Copy** lives in one typed dictionary per language (`site/content/ar.ts`, `site/content/en.ts`) with the same keys, so a missing translation fails the build.
- **noindex** comes from the metadata and the header above. Do not block the site in `robots.txt`, because then search engines never see the noindex.
- **No structured data** (JSON-LD) in the demo. It would describe a site that is not theirs. Add it after they become a client.
- **Forms**: real `<label>`s, `autocomplete` and `inputmode` set, errors written next to the field and announced, focus moved to the first error. Never clear what the visitor typed.
- **Accessibility**: WCAG 2.2 AA. Everything works by keyboard, touch targets at least 44 px, colour never the only signal, visible focus.
- **Speed**: Lighthouse mobile 95 or more for performance and accessibility. No client JavaScript for sections that do not need it.

## 9. Build phases

### Phase 1: Set up

- [x] Run the setup command and copy in the starter code from section 8
- [x] Create `NOTES.md`
- [x] `npm run build` in `site/` passes

### Phase 2: Foundation

- [x] Colours, fonts and the two language files with every line from section 5
- [x] Concept label, header, language switch, open-now line, footer
- [x] Load `/ar` and check: page direction, font, digits, and no letter-spacing

### Phase 3: The car

- [x] Draw the top view with all eleven zones, then look at it: it must read as a car at 200 px wide
- [x] Tap, keyboard and checkbox list all stay in step
- [x] Zone names and driver's left and right are correct in both languages

### Phase 4: Photos and message

- [x] Local previews, limit of 6, removal
- [x] `message.ts` builds the text in both languages. Test it with zero, one and many zones
- [x] Chat preview with the photo reminder and the demo note

### Phase 5: Content sections

- [x] Services, insurance steps, reviews
- [x] Split hours chart and visit section. The map button opens `https://www.google.com/maps/search/?api=1&query=896V%2BFXW%20Sharjah`

### Phase 6: Phone, keyboard and language pass

- [x] Check 360, 390, 768 and 1440 px: no sideways scroll, no cut-off text, no overlap with the fixed bottom bar
- [x] Complete the main task with the keyboard only
- [x] Go through the whole Arabic page: arrows, icons, margins and lists mirror; phone, times and plus code do not
- [x] At 14:00 Sharjah time the page says closed, opens today at 16:00. On Friday it says Saturday 8:00
- [x] Zoom to 200%: still usable

### Phase 7: Test it like the owner would

- [x] Write a Playwright script that completes the main task on a phone-sized screen in each language and fails if the page makes any request outside its own address
- [x] Check every phone number, address and opening time on screen against section 1
- [x] Run `npm run lint` and `npm run build`, and fix every warning you caused
- [x] Run Lighthouse on the production build (`npm run start`), and record the scores in `NOTES.md`

### Phase 8: Hand over

- [x] Save screenshots in `docs/screens/`: phone and desktop, plus the signature feature in use
- [x] Finish `NOTES.md`: what was built, what is a placeholder, what to ask the owner
- [x] Tell Faisal it is ready, how to open it (`cd site && npm run dev`, then http://localhost:3000), and ask whether to deploy

## 10. Done means

- Someone who reads neither language well can still mark the damage
- The message is correct in both languages for any mix of zones
- The Arabic page looks designed in Arabic, not flipped
- The concept label is visible on every page in both languages, and the noindex header is present
- Finishing the form sends nothing anywhere, and the page says so
- Nothing on screen contradicts section 1, and nothing in section 12 is stated as fact
- Build and lint pass, Lighthouse mobile is 95 or more for performance and accessibility

## 11. Deploying

Only after Faisal says yes.

1. Deploy the `site/` folder to his Vercel account as a new project named `arizona-auto-repairs-concept`. The word "concept" stays in the address, so nobody takes it for the official site.
2. Open the live link on a phone. Check the concept label, the noindex header (`curl -sI <link> | grep -i x-robots-tag`) and the main task again.
3. Record the link in `docs/OUTREACH.md`.

If the business becomes a client: buy the domain in their name, move the placeholders to real facts, connect the form to a channel they choose, remove the label and noindex, then add structured data and their real photos with permission.

## 12. Unknown: ask the owner

Treat all of these as placeholders until Faisal has an answer.

- The Arabic spelling of the name (this document uses أريزونا لتصليح السيارات)
- Logo, sign and colours
- Which insurers they work with today
- Whether they collect and return cars, which one review mentions
- The exact street, and the best way to describe the location
- Ramadan hours
- Whether this WhatsApp number should receive the photos

## 13. Private: how Faisal will pitch it

Claude: this section is background. Never put any of it on the site.

- **Best time to call:** 11:00 in Pakistan, Saturday to Thursday. Avoid 14:00 to 17:00 in Pakistan, when they are closed.
- **Way in:** the favour first. Their Google listing is unclaimed, which means they cannot answer reviews or fix their own details. Showing them how to claim it earns trust.
- **Rules to check first:** the UAE regulates marketing calls and messages, including WhatsApp, under Cabinet Resolution 56 of 2024: prior approval, calls only from 9:00 to 18:00 UAE time, and fines. It is written mainly for companies licensed in the UAE, and I could not confirm how it applies to a freelancer abroad. An introduction through someone local is the safer route. [The resolution](https://uaelegislation.gov.ae/en/legislations/2519/download). This is a pointer, not legal advice.

**Opening line**

> Assalamu alaikum, my name is Faisal, I'm a web developer. Your workshop has 622 reviews and a 4.9 on Google, but the listing is unclaimed, so you can't reply to them. I can show you how to claim it. I also made a small sample site for you, may I send the link?

**Follow-up message, once they say yes**

> Assalamu alaikum, this is Faisal.
>
> Here is the sample site for Arizona Auto Repairs: [link]
>
> Tap the damaged part of the car and it writes the WhatsApp message for the customer, in Arabic or English. You would see what happened before the car arrives.
>
> To claim your Google listing, open it in Google Maps while signed in to the workshop's own Google account, and choose "Claim this business". It's free.
>
> The site is only a sample, with no obligation. If you like it, I can prepare the real one with your logo and photos.
>
> Faisal
> +92 303 0133325
> https://faisaldev-03.vercel.app/

## 14. Sources

- Google Maps listing: rating, hours, phone, address, review topics
- https://2gis.ae/sharjah/firm/70000001039695522
- https://lookinsure.com/blog/insurance-garage-list/
- https://uae.yallamotor.com/auto-companies/arizona-auto-repairs-workshop-11326
- https://ae.arabplaces.com/sharjah/arizona-auto-repairs-workshop-516880
- Insurance steps: https://insurancemarket.ae/car-insurance/accident-report-sharjah/ and https://www.dubizzle.com/blog/cars/sharjah-car-accident/
