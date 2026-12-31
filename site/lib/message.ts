import type { Copy } from "@/content/ar";
import { fill, plural, type Lang } from "./format";
import { ZONES, type ZoneKey } from "./zones";

export type Insurance = "yes" | "no" | "unsure";
export type Draft = { zones: ZoneKey[]; car: string; insurance: Insurance | null; photos: number };

/** The WhatsApp text, line by line. Lines that name damage start with a bullet. */
export function messageLines({ zones, car, insurance, photos }: Draft, t: Copy["message"], names: Copy["zones"], lang: Lang) {
  const lines = [zones.length ? t.greeting : t.greetingEmpty];
  // always in the order of the car, front to back, not the order of tapping
  for (const z of ZONES) if (zones.includes(z)) lines.push(`• ${names[z]}`);
  if (car.trim()) lines.push(fill(t.car, { car: car.trim() }));
  if (insurance) lines.push(fill(t.insurance, { answer: t.answers[insurance] }));
  if (photos) lines.push(plural(photos, t.photos, lang));
  return lines;
}
export const buildMessage = (...a: Parameters<typeof messageLines>) => messageLines(...a).join("\n");

// The demo never opens WhatsApp. For a client, set this to false and use the line below.
export const DEMO_MODE = true;
// export const whatsappHref = (text: string) => `https://wa.me/971506777994?text=${encodeURIComponent(text)}`;
