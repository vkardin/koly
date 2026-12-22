import strings from "./strings.gen.json";
import { extra } from "./extra";
import type { Lang } from "./types";

type Base = (typeof strings)["uk"];
export type Key = keyof Base | keyof (typeof extra)["uk"];

/** A text in the given language; {1}, {2}… are filled with the arguments. */
export function tr(lang: Lang, key: Key, ...args: Array<string | number>): string {
  const own = (extra[lang] as Record<string, string>)[key];
  const text = own ?? (strings[lang] as Record<string, string>)[key] ?? (strings.uk as Record<string, string>)[key] ?? key;
  return args.length ? text.replace(/\{(\d)\}/g, (_, i) => String(args[Number(i) - 1] ?? "")) : text;
}

export function plural(lang: Lang, key: "tomorrow_outages" | "n_tomorrow_body", n: number): string {
  const table = strings[lang] as Record<string, string>;
  const form = table[`${key}.${new Intl.PluralRules(lang).select(n)}`] ?? table[`${key}.other`];
  return form.replace("{1}", String(n));
}

export function langOf(code: string | undefined | null): Lang {
  const c = (code ?? "").slice(0, 2).toLowerCase();
  return c === "en" || c === "ru" ? c : "uk";
}
