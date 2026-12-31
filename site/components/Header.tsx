import type { Lang } from "@/lib/format";
import { LangSwitch } from "./LangSwitch";

export function Header({ name, other, lang }: { name: string; other: string; lang: Lang }) {
  return (
    <header className="on-petrol border-t border-panel/20 bg-petrol text-panel">
      <div className="wrap flex min-h-15 items-center justify-between gap-4 py-1.5">
        <p className="text-lg leading-snug font-bold sm:text-xl">{name}</p>
        <LangSwitch text={other} lang={lang} />
      </div>
    </header>
  );
}
