"use client";

import type { Copy } from "@/content/ar";
import { idFor, plural, type Lang } from "@/lib/format";
import { setReport, toggleZone, useReport } from "@/lib/report";
import { ZONES } from "@/lib/zones";
import { CarTop } from "./CarTop";
import { FieldError } from "./FieldError";
import { MessagePreview } from "./MessagePreview";
import { PhotoPicker } from "./PhotoPicker";
import { Tick } from "./Tick";

type Props = { lang: Lang; c: Pick<Copy, "zones" | "picker" | "form" | "message" | "preview" | "name" | "hero">; intro: React.ReactNode; picture: React.ReactNode; under: React.ReactNode };

export function DamagePicker({ lang, c, intro, picture, under }: Props) {
  const id = idFor(lang);
  const { zones, car, insurance, problems } = useReport();
  const { picker, form } = c;

  return (
    <div className="picker">
      <div className="picker-intro">{intro}</div>

      <div className="picker-middle">
        <div id={id("damage")} className="scroll-mt-3">
          {problems.includes("zones") && (
            <div className="mb-3">
              <FieldError id={id("zones-error")}>{picker.none}</FieldError>
            </div>
          )}
          <CarTop lang={lang} t={c.zones} label={picker.car} picture={picture} />
        </div>
        {under}

        <fieldset className="mt-2">
          <legend className="flex w-full flex-wrap items-baseline justify-between gap-x-4 font-semibold text-petrol">
            {picker.list}
          </legend>
          <p aria-live="polite" className="sr-only">
            {zones.length ? plural(zones.length, picker.chosen, lang) : ""}
          </p>
          <ul className="mt-2 grid grid-cols-2 gap-x-3">
            {ZONES.map((z) => (
              <li key={z}>
                <label className="choice">
                  <input type="checkbox" id={id(`list-${z}`)} checked={zones.includes(z)} onChange={() => toggleZone(z)} className="choice-box" />
                  <span aria-hidden="true" className="choice-tick">
                    <Tick />
                  </span>
                  <span>{c.zones[z]}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        <div className="mt-10 grid gap-7">
          <h2 className="text-2xl font-bold text-petrol">{form.heading}</h2>
          <div>
            <label htmlFor={id("car")} className="field-name">
              {form.car}
            </label>
            <p id={id("car-example")} className="text-quiet">
              {form.carExample}
            </p>
            <input
              id={id("car")}
              name="car"
              type="text"
              autoComplete="off"
              inputMode="text"
              enterKeyHint="done"
              dir="auto"
              maxLength={80}
              value={car}
              onChange={(e) => setReport({ car: e.target.value, done: false, problems: e.target.value.trim() ? problems.filter((p) => p !== "car") : problems })}
              aria-invalid={problems.includes("car") || undefined}
              aria-describedby={`${problems.includes("car") ? `${id("car-error")} ` : ""}${id("car-example")}`}
              className="field"
            />
            {problems.includes("car") && <FieldError id={id("car-error")}>{form.carMissing}</FieldError>}
          </div>

          <fieldset>
            <legend className="field-name">{form.insurance}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["yes", "no", "unsure"] as const).map((a) => (
                <label key={a} className="pick">
                  <input type="radio" name={id("insurance")} id={id(`insurance-${a}`)} checked={insurance === a} onChange={() => setReport({ insurance: a, done: false })} className="sr-only" />
                  <Tick className="pick-tick size-4" />
                  {form.answers[a]}
                </label>
              ))}
            </div>
            {insurance === "yes" && (
              <a href={`#${id("insurance")}`} className="link mt-1 inline-flex min-h-11 items-center">
                {form.steps}
              </a>
            )}
          </fieldset>

          <PhotoPicker lang={lang} t={form} />
        </div>
      </div>

      <div className="picker-message">
        <MessagePreview lang={lang} c={c} />
      </div>
    </div>
  );
}
