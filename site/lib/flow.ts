"use client";

import { idFor, type Lang } from "./format";
import { calm } from "./gl";
import { check, getReport, setReport } from "./report";

/** Brings an element into view and moves the focus there. */
export function go(id: string, { focus = id, block = "center" as ScrollLogicalPosition } = {}) {
  // after React has drawn the change
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      document.getElementById(focus)?.focus({ preventScroll: true });
      document.getElementById(id)?.scrollIntoView({ block, behavior: calm() ? "auto" : "smooth" });
    }),
  );
}
/** The main button: checks the two things the message needs, then shows how it arrives. */
export function prepare(lang: Lang) {
  const id = idFor(lang), [first] = check();
  if (first === "zones") go(id("damage"), { focus: id("zone-front_bumper"), block: "start" });
  else if (first === "car") go(id("car"));
  else go(id("message"), { focus: id("message-h"), block: "start" });
}
/** The button in the bottom bar goes to whatever is still missing. */
export function next(lang: Lang) {
  const { zones, car, done } = getReport(), id = idFor(lang);
  if (done) go(id("message"), { focus: id("message-h"), block: "start" });
  else if (zones.length && !car.trim()) {
    setReport({ problems: [] });
    go(id("car"));
  } else prepare(lang);
}
