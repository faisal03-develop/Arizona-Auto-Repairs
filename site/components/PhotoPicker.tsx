"use client";

import type { Copy } from "@/content/ar";
import { fill, idFor, type Lang } from "@/lib/format";
import { addPhotos, MAX_PHOTOS, removePhoto, useReport } from "@/lib/report";
import { FieldError } from "./FieldError";

export function PhotoPicker({ lang, t }: { lang: Lang; t: Copy["form"] }) {
  const id = idFor(lang);
  const { photos, tooMany } = useReport();
  return (
    <div>
      <p id={id("photos-name")} className="field-name">
        {t.photos} <span className="font-normal text-quiet">({t.optional})</span>
      </p>
      <p id={id("photos-stay")} className="text-quiet">
        {t.stay}
      </p>
      <ul className="mt-3 grid grid-cols-3 gap-2.5">
        {photos.map((p, i) => (
          <li key={p.id} className="photo">
            {/* A local preview of the visitor's own file. It never leaves the browser. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={fill(t.photo, { n: i + 1 })} className="size-full rounded-[9px] object-cover" />
            <button type="button" onClick={() => {
              removePhoto(p.id);
              document.getElementById(id("photos"))?.focus({ preventScroll: true });
            }} aria-label={fill(t.remove, { n: i + 1 })} className="photo-remove">
              <span>
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
                  <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2.400" />
                </svg>
              </span>
            </button>
          </li>
        ))}
        <li className="photo" hidden={photos.length >= MAX_PHOTOS}>
          <label className="photo-add">
            <input
              id={id("photos")}
              type="file"
              accept="image/*"
              multiple
              aria-labelledby={id("photos-name")}
              aria-describedby={id("photos-stay")}
              onChange={(e) => {
                addPhotos([...(e.target.files ?? [])]);
                e.target.value = ""; // so the same photo can be chosen again
              }}
              className="sr-only"
            />
            <svg viewBox="0 0 32 32" aria-hidden="true" className="size-9">
              <path d="M4 10h5l2.500-4h9l2.500 4h5v16H4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <path d="M16 13v9M11.500 17.500h9" stroke="currentColor" strokeWidth="2" />
            </svg>
          </label>
        </li>
      </ul>
      {tooMany && <FieldError id={id("photos-error")}>{t.tooMany}</FieldError>}
    </div>
  );
}
