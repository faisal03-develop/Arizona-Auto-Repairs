"use client";

import { useState } from "react";

/** Over plain http, as on a phone on the same Wi-Fi, browsers offer only the old way of copying. */
async function copy(text: string) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  const area = document.createElement("textarea");
  area.value = text;
  area.style.cssText = "position:fixed;top:0;opacity:0;font-size:16px";
  document.body.append(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw Error("copy");
}

export function CopyCode({ code, text, done }: { code: string; text: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-line"
      onClick={() =>
        copy(code).then(
          () => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
          },
          () => {},
        )
      }
    >
      <span aria-live="polite">{copied ? done : text}</span>
    </button>
  );
}
