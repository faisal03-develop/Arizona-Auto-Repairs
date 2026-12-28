# Notes: Arizona Auto Repairs Workshop demo

Built December 28, 2026. All eight phases are done. Nothing has been deployed, pushed, committed or sent to the business.

## How to open it

```bash
cd site && npm run build && npm run start -- -p 3004
```

Then open http://localhost:3004. It opens in Arabic, with the other language's name at the top. On a phone on the same Wi-Fi: http://192.168.100.111:3004/ar (the number can change when the router restarts). For editing, `npm run dev`.

## What was built

- **First screen.** A petrol-blue car seen from above. Tap a panel and it dents and turns amber, the car jolts, a name tag appears, and the WhatsApp message writes itself beside it (below it on a phone). The same eleven areas are also a list of checkboxes.
- **Inspection light.** Body shops find dents with a striped light: its lines are straight on a good panel and bend over a dent. Here the lines follow the mouse. On a phone they follow the scroll and glide to a panel you tap.
- **What we repair.** Scrolling repairs the car: the light finds the dents, the metal is straightened and sanded, the rest is covered in paper, then primer and colour are sprayed, the bonnet opens on the engine, and one last pass of the light leaves the whole car polished. The finished car is a picture of its own ("shine" in `art/`): new lacquer without dust or stone chips, deeper colour, and sharper lamps to reflect. Faisal asked for this shinier finish after the first version. The car on the first screen now has the same finish, and the amber panels that show when you tap were redrawn with the same lacquer and lamps. The repair scene still begins with a slightly dusty car, so its last polish makes a visible difference. It uses the panels the visitor marked, or an example if nothing is marked.
- **Insurance steps.** The marked car drives down a lane beside the five steps and waits at a barrier at step 4, until the insurer agrees.
- **Reviews.** 622 small cars, one for each review. Four buttons show how many are five-star or mention clean work, speed or accident repair.
- **Find us and hours.** The map code on a plate, and the week on a time line with the midday closing marked.
- **Pictures.** All original, drawn by the code in `art/`. No stock photos, nothing from the business, no car maker's badge. To redraw them (about 4 minutes, needs a graphics card): `cd art && node draw.mjs && node pack.mjs`.

## Checks, December 28, 2026

| Check | Result |
| --- | --- |
| Type check, lint, production build | Clean |
| `npm test` in `site/`, with the site running on port 3004 | 55 passed, 0 failed |
| Lighthouse mobile, Arabic | Performance 99, accessibility 100, best practices 100 |
| Lighthouse mobile, English | Performance 99, accessibility 100, best practices 100 |

These are the scores of the final build, two runs each. Earlier the same evening nearly the same build scored 95 to 98, so expect the number to move a little from run to run.

The test does the main task by touch and by keyboard in both languages, checks the message with no, one, several and all areas, the photo limit, the errors, the five clock cases (such as 14:00 and Friday), reduced motion and no JavaScript. It fails if the page contacts any outside address, sends a form or stores anything. It checks for sideways scroll, cut-off text and small buttons from 320x568 to 1440x900 and at 200% zoom.

Pictures of the result are in `docs/screens/`; the four `overview` files show everything at once. To take the single ones again: `node tests/screens.mjs` in `site/`.

**Not tested:** a real phone, Safari or Firefox, and a real screen reader. The phone checks used Chrome set to phone sizes.

## What differs from BUILD.md

- **Much more motion than "a tapped zone fills in 150 ms, nothing else".** Faisal asked for this. With reduced motion switched on everything stands still and the repair becomes five still pictures. The same happens without JavaScript, or where the browser cannot draw the scene.
- **A realistic car instead of a plain outline with white panels.** It is petrol blue because dents and light only show on dark, shiny paint. The colour comes from the palette.
- **Services follow the order of the work:** accident, bodywork, bumper and paint, general, insurance. Each has one short line saying what the picture shows. The lines describe the picture and promise nothing.
- **Extra section parts:** the inspection light, the lane with the barrier, the review cars and the "now" marker in the hours.
- **On a phone** the 999 line and the opening hours sit under the car instead of above it, so the car is on the first screen. Calling is always in the bottom bar.
- **The message is visible from the start** and updates live. The main button checks it and shows the final preview.
- The label on two-line tags and the wider touch area of the thin parts (bumpers and sides) are mine.
- Font weight 500 is not loaded, because nothing uses it.
- Any other one-word address, such as `/fr`, goes to the Arabic page.
- Choices stay when the language is switched and are gone after a reload.

## Placeholders

- **Colours, and the missing logo.** No sign, logo or brand colours were found. The palette is ours. All colours are in `site/app/globals.css`, but the car pictures would need redrawing for another colour.
- **The Arabic name** أريزونا لتصليح السيارات is our own spelling.
- **The car and the repair pictures** are drawings, not this workshop. The page says so.
- **Review numbers** are fixed as of December 2026: 4.9, 622, 597, 35, 25, 7.
- **Hours** on holidays and in Ramadan are unknown. The page asks people to call first.
- **WhatsApp** is off. `site/lib/message.ts` has `DEMO_MODE` and the line for the real link.

## Questions for the owner

1. How do you write the name in Arabic?
2. Do you have a logo, a sign or colours we should use?
3. Which insurers do you work with today? (The site names none.)
4. Do you collect and return cars? One review mentions it.
5. What is the exact street, and how do you describe the way there? Two directories disagree.
6. What are your Ramadan hours?
7. Should the photos come to this WhatsApp number?
8. Does the order of work shown (straighten, sand, cover, primer, colour) match how you do it?

## Arabic to be read by a native speaker

**Everything in `site/content/ar.ts` should be read before the owner sees it.** The text from BUILD.md was marked for this already. These lines are my additions, so read them first:

- Choosing: "سيارة من الأعلى، مقدمتها إلى فوق. اختر الأماكن المتضررة.", "أو اختر من القائمة", "لم تختر مكاناً بعد", "مكان واحد / مكانان / 3 أماكن / 11 مكاناً", "التالي"
- Form: "أكمل الرسالة", "مثال: تويوتا كامري 2021", "اختياري", "الصور تبقى على جهازك.", "إزالة الصورة 1", "الصورة 1"
- Message: "السلام عليكم، سيارتي فيها ضرر.", "سأرسل صورة واحدة هنا. / سأرسل صورتين هنا. / سأرسل 3 صور هنا.", "رسالتك"
- Services: "خطوط الضوء تنحني فوق كل انبعاج، فيظهر مكان الضرر بالضبط.", "يعود المعدن إلى شكله، ثم يُصنفر حتى يصبح أملس.", "يُغطّى ما حول القطعة، ثم طبقة الأساس، ثم اللون.", "وتحت غطاء المحرك أيضاً.", "عادت خطوط الضوء مستقيمة. إذا كان الإصلاح عن طريق التأمين، فهذه هي الخطوات."
- Under the scene: "هذه السيارة تحمل الضرر الذي اخترته.", "مثال على ضرر في المقدمة. اختر الضرر في الأعلى لتراه هنا.", "رسم توضيحي لمراحل العمل، وليس صورة من الورشة."
- Reviews: "كل سيارة هنا تقييم واحد. اختر لترى العدد.", "خمس نجوم", "35 من 622 تقييماً: نظافة العمل"
- Visit: "انسخ الرمز", "تم النسخ", "مواعيد العمل", "مغلق", "مغلق ظهراً", "الآن"
- Not-found page: "هذه الصفحة غير موجودة", "إلى الصفحة الرئيسية"

## Small things to know

- The striped light and the repair scene need WebGL, which current phones have. An early version of the light was invisible in the app's own browser because it drew light with zero opacity. It now draws with normal opacity.
- The pictures are served from `site/public/paint`. Browsers keep them for a week, so after redrawing, rename that folder or reload without the cache.
