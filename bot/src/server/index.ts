import { langOf, tr } from "../shared/i18n";
import type { Env } from "./env";
import { askGroup, askRegion, isAdmin, openButton, readIndex, settingsPanel, type Panel } from "./groups";
import type { Lang, Region } from "../shared/types";
import { call, secretMatches, verifyInitData, webhookSecret } from "./telegram";
import { nowText, tomorrowText } from "./text";

export { Hub } from "./hub";

const hub = (env: Env) => env.HUB.get(env.HUB.idFromName("main"));

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const origin = new URL(env.APP_URL).origin;
    const cors = { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return url.pathname === "/" ? Response.redirect(env.APP_URL, 302) : new Response("Not found", { status: 404 });
    if (Number(request.headers.get("Content-Length") ?? 0) > 100_000) return new Response("Too big", { status: 413 });

    if (url.pathname === "/webhook") {
      if (!secretMatches(request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "", await webhookSecret(env.BOT_TOKEN))) return new Response("Forbidden", { status: 403 });
      const answer = await onUpdate(await request.json<Update>(), env);
      return answer ? Response.json(answer) : new Response("ok");
    }

    const json = (status: number, body: unknown) => Response.json(body, { status, headers: cors });
    let body: { initData?: string; prefs?: unknown; activate?: boolean };
    try { body = await request.json(); } catch { return json(400, { ok: false }); }
    const user = await verifyInitData(String(body?.initData ?? ""), env.BOT_TOKEN);
    if (!user) return json(401, { ok: false });
    switch (url.pathname) {
      case "/api/load": return json(200, { ok: true, ...(await hub(env).load(user.id)), bot: await hub(env).botName() });
      case "/api/save": return json(200, { ok: true, ...(await hub(env).save(user.id, body.prefs, body.activate === true)) });
      case "/api/reset": await hub(env).forget(user.id); return json(200, { ok: true });
      case "/api/test": {
        const lang = (await hub(env).load(user.id)).prefs?.lang ?? langOf(user.language_code);
        return json(200, { ok: await hub(env).test(user.id, lang) });
      }
      default: return json(404, { ok: false });
    }
  },

  async scheduled(_event, env) {
    await hub(env).wake();
  },
} satisfies ExportedHandler<Env>;

interface Update {
  message?: Message;
  my_chat_member?: { chat: Chat; from: Person; old_chat_member: { status: string }; new_chat_member: { status: string } };
  callback_query?: { id: string; from: Person; data?: string; message?: { message_id: number; chat: Chat } };
}
interface Chat { id: number; type: string }
interface Person { id: number; language_code?: string }
interface Message {
  chat: Chat; from?: Person; text?: string; sender_chat?: { id: number };
  message_thread_id?: number; is_topic_message?: boolean; migrate_to_chat_id?: number;
}
const isGroup = (c: Chat) => c.type === "group" || c.type === "supergroup";

/** Answers go back in the webhook's own reply, without a separate request to Telegram. */
async function onUpdate(u: Update, env: Env): Promise<unknown> {
  if (u.my_chat_member) return onMembership(u.my_chat_member, env);
  if (u.callback_query) return onButton(u.callback_query, env);
  const msg = u.message;
  if (!msg) return null;
  if (isGroup(msg.chat)) return onGroupMessage(msg, env);
  if (msg.chat.type !== "private" || !msg.text) return null;
  const chat = msg.chat.id;
  const data = await hub(env).overview(chat);
  const lang = data.lang ?? langOf(msg.from?.language_code);
  const answer = (text: string, more: unknown[] = []) => ({
    method: "sendMessage", chat_id: chat, text, parse_mode: "HTML", link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: [[{ text: tr(lang, "bot_open"), web_app: { url: env.APP_URL } }], ...more] },
  });
  switch (msg.text.trim().split(/[\s@]/)[0].toLowerCase()) {
    case "/start": {
      await hub(env).setActive(chat, true, lang);
      const bot = await hub(env).botName();
      return answer(tr(lang, "bot_welcome"), bot ? [[{ text: tr(lang, "g_add"), url: `https://t.me/${bot}?startgroup=add` }]] : []);
    }
    case "/stop":
      await hub(env).setActive(chat, false, lang);
      return answer(tr(lang, "bot_stopped"));
    case "/now":
      return answer(data.places.length ? nowAll(lang, data.places) : tr(lang, "bot_no_places"));
    case "/tomorrow":
      return answer(data.places.length ? tomorrowAll(lang, data.places) : tr(lang, "bot_no_places"));
    default:
      return answer(tr(lang, "bot_unknown"));
  }
}

type Places = Array<{ label: string; group: string; region: Region | null }>;
const nowAll = (lang: Lang, places: Places) => `${places.map((p) => nowText(lang, p.label, p.region, p.group)).join("\n\n")}\n\n<i>${tr(lang, "disclaimer_short")}</i>`;
const tomorrowAll = (lang: Lang, places: Places) => places.map((p) => tomorrowText(lang, p.label, p.region, p.group)).join("\n\n");

async function onMembership(m: NonNullable<Update["my_chat_member"]>, env: Env): Promise<unknown> {
  const is = m.new_chat_member.status, was = m.old_chat_member?.status;
  if (m.chat.type === "private") {
    if (is === "kicked") await hub(env).setActive(m.chat.id, false, langOf(m.from.language_code));
    return null;
  }
  if (!isGroup(m.chat)) return null;
  const inside = (s: string) => s === "member" || s === "administrator";
  if (is === "left" || is === "kicked") { await hub(env).forget(m.chat.id); return null; }
  if (!inside(is) || inside(was)) return null; // Only being added, not a change of rights.
  const lang = (await hub(env).langOf(m.from.id)) ?? langOf(m.from.language_code);
  return { method: "sendMessage", chat_id: m.chat.id, parse_mode: "HTML", ...askRegion(lang, await readIndex(env), await hub(env).ownGroups(m.from.id)) };
}

async function onGroupMessage(msg: Message, env: Env): Promise<unknown> {
  const chat = msg.chat.id;
  if (msg.migrate_to_chat_id) { await hub(env).moveGroup(chat, msg.migrate_to_chat_id); return null; }
  const m = /^\/(\w+)(?:@(\w+))?(?:\s+(\S+))?/.exec(msg.text ?? "");
  if (!m) return null;
  const command = m[1].toLowerCase(), bot = await hub(env).botName();
  if (m[2] && m[2].toLowerCase() !== bot?.toLowerCase()) return null; // Meant for another bot.
  if (!["start", "stop", "now", "tomorrow", "setup"].includes(command)) return null;
  // Added through the link: the greeting is already sent for the membership itself.
  if (command === "start" && m[3] === "add") return null;
  const data = await hub(env).overview(chat);
  const lang = data.lang ?? langOf(msg.from?.language_code);
  const answer = (text: string, reply_markup: unknown = { inline_keyboard: [openButton(lang, bot)] }) => ({
    method: "sendMessage", chat_id: chat, text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup,
    ...(msg.is_topic_message ? { message_thread_id: msg.message_thread_id } : {}),
  });
  if (command === "now" || command === "tomorrow") {
    if (!data.places.length) return answer(tr(lang, "g_not_set"));
    return answer(command === "now" ? nowAll(lang, data.places) : tomorrowAll(lang, data.places));
  }
  // An admin who writes as the chat itself has no name of their own.
  if (msg.sender_chat?.id !== chat && !(msg.from && (await isAdmin(env, chat, msg.from.id)))) return answer(tr(lang, "g_admins"));
  if (command === "stop") { if (data.places.length) await hub(env).setActive(chat, false, lang); return answer(tr(lang, "g_off")); }
  if (command === "start" && data.places.length) await hub(env).setActive(chat, true, lang);
  const s = await hub(env).group(chat), index = await readIndex(env);
  const panel = s ? settingsPanel(lang, index, s, bot) : askRegion(lang, index, msg.from ? await hub(env).ownGroups(msg.from.id) : []);
  return answer(panel.text, panel.reply_markup);
}

async function onButton(q: NonNullable<Update["callback_query"]>, env: Env): Promise<unknown> {
  const chat = q.message?.chat;
  const done = (text?: string) => ({ method: "answerCallbackQuery", callback_query_id: q.id, ...(text ? { text, show_alert: true } : {}) });
  if (!chat || !isGroup(chat) || !q.data) return done();
  const old = await hub(env).group(chat.id);
  const lang = old?.lang ?? (await hub(env).langOf(q.from.id)) ?? langOf(q.from.language_code);
  if (!(await isAdmin(env, chat.id, q.from.id))) return done(tr(lang, "g_admins"));
  const index = await readIndex(env), bot = await hub(env).botName();
  const [kind, a, b] = q.data.split(":");
  let panel: Panel | null = null;
  if (kind === "r") panel = a ? askGroup(lang, index, a) : askRegion(lang, index, await hub(env).ownGroups(q.from.id));
  else if (kind === "g" && index?.regions.find((r) => r.id === a)?.groups.includes(b)) {
    const s = await hub(env).setGroup(chat.id, lang, a, b);
    if (s) panel = settingsPanel(lang, index, s, bot);
  } else if (kind === "lead" || (kind === "t" && ["off", "on", "changed", "tomorrow", "quiet"].includes(a))) {
    const s = await hub(env).changeGroup(chat.id, kind === "lead" ? "lead" : (a as "off"));
    if (s) panel = settingsPanel(lang, index, s, bot);
  }
  if (!panel) return done(tr(lang, "g_no_data"));
  await call(env, "answerCallbackQuery", { callback_query_id: q.id });
  return { method: "editMessageText", chat_id: chat.id, message_id: q.message!.message_id, parse_mode: "HTML", ...panel };
}
