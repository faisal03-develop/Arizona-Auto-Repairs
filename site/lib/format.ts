export type Lang = "ar" | "en";
export const LANGS: Lang[] = ["ar", "en"];

// Next.js keeps the page you left hidden in the document, so both languages can be there
// at once. Every id carries the language to stay unique.
export const idFor = (lang: Lang) => (name: string) => `${name}-${lang}`;

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, key) => String(values[key] ?? all));

/** "08:00" is written 8:00, in both languages. */
export const formatTime = (time: string) => time.replace(/^0/, "");

/** Picks the right plural. Arabic has its own forms for one, two and 3 to 10. */
export type Forms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export const plural = (n: number, forms: Forms, lang: Lang) =>
  fill(forms[new Intl.PluralRules(lang).select(n)] ?? forms.other, { n });
