// The bot in a group chat (a building, a family): one outage group for the whole chat, set up with buttons by its admins.
import { tr } from "../shared/i18n";
import type { IndexFile, Lang } from "../shared/types";
import type { Env } from "./env";
import type { GroupSettings } from "./hub";
import { call } from "./telegram";

type Button = { text: string; callback_data: string } | { text: string; url: string };
export interface Panel { text: string; reply_markup: { inline_keyboard: Button[][] } }

const rows = <T,>(list: T[], n: number): T[][] => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const groupLabel = (lang: Lang, group: string) => cap(tr(lang, "group_value", group));

export async function readIndex(env: Env): Promise<IndexFile | null> {
  try {
    const r = await fetch(`${env.DATA_URL}index.json`, { signal: AbortSignal.timeout(8000) });
    return r.ok ? ((await r.json()) as IndexFile) : null;
  } catch { return null; }
}
const nameOf = (index: IndexFile | null, id: string, lang: Lang) => { const n = index?.regions.find((r) => r.id === id)?.name; return n?.[lang] || n?.uk || id; };

/** First question. The groups of the person who added the bot come first, without the names they gave their places. */
export function askRegion(lang: Lang, index: IndexFile | null, own: Array<{ region: string; group: string }> = []): Panel {
  if (!index) return { text: tr(lang, "g_no_data"), reply_markup: { inline_keyboard: [[{ text: tr(lang, "retry"), callback_data: "r" }]] } };
  const seen = new Set<string>();
  const mine = own.filter((p) => !seen.has(`${p.region}:${p.group}`) && !!seen.add(`${p.region}:${p.group}`) && index.regions.find((r) => r.id === p.region)?.groups.includes(p.group)).slice(0, 4);
  const all = [...index.regions].sort((a, b) => (a.name[lang] || a.name.uk).localeCompare(b.name[lang] || b.name.uk, lang));
  return {
    text: tr(lang, "g_hello"),
    reply_markup: { inline_keyboard: [
      ...mine.map((p) => [{ text: `⭐️ ${nameOf(index, p.region, lang)} · ${tr(lang, "group_value", p.group)}`, callback_data: `g:${p.region}:${p.group}` }]),
      ...rows(all.map((r) => ({ text: r.name[lang] || r.name.uk, callback_data: `r:${r.id}` })), 2),
    ] },
  };
}

export function askGroup(lang: Lang, index: IndexFile | null, region: string): Panel {
  const r = index?.regions.find((x) => x.id === region);
  if (!r) return askRegion(lang, index);
  return {
    text: `<b>${nameOf(index, region, lang)}</b>\n${tr(lang, "choose_group")}`,
    reply_markup: { inline_keyboard: [...rows(r.groups.map((g) => ({ text: g, callback_data: `g:${region}:${g}` })), 4), [{ text: `← ${tr(lang, "back")}`, callback_data: "r" }]] },
  };
}

export function settingsPanel(lang: Lang, index: IndexFile | null, s: GroupSettings, bot: string | null): Panel {
  const flag = (on: boolean, text: string, data: string): Button[] => [{ text: `${on ? "✅" : "▫️"} ${text}`, callback_data: data }];
  return {
    text: `<b>${nameOf(index, s.region, lang)} · ${tr(lang, "group_value", s.group)}</b>\n${tr(lang, s.active ? "g_ready" : "g_off")}`,
    reply_markup: { inline_keyboard: [
      flag(s.off, tr(lang, "before_off"), "t:off"), flag(s.on, tr(lang, "before_on"), "t:on"),
      flag(s.changed, tr(lang, "schedule_changed"), "t:changed"), flag(s.tomorrow, tr(lang, "g_tomorrow"), "t:tomorrow"),
      flag(s.quiet, tr(lang, "g_quiet"), "t:quiet"),
      [{ text: `⏱ ${tr(lang, "g_lead", s.lead)}`, callback_data: "lead" }],
      [{ text: tr(lang, "g_change"), callback_data: "r" }, ...openButton(lang, bot)],
    ] },
  };
}

/** Telegram does not allow the app's own button in groups; a link to the bot opens the same app. */
export const openButton = (lang: Lang, bot: string | null): Button[] => (bot ? [{ text: tr(lang, "bot_open"), url: `https://t.me/${bot}?startapp` }] : []);

export async function isAdmin(env: Env, chat: number, user: number): Promise<boolean> {
  const status = (await call(env, "getChatMember", { chat_id: chat, user_id: user })).result?.status;
  return status === "creator" || status === "administrator";
}
