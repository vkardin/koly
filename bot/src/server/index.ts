import { langOf, tr } from "../shared/i18n";
import type { Env } from "./env";
import { secretMatches, verifyInitData, webhookSecret } from "./telegram";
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
  message?: { chat: { id: number; type: string }; from?: { id: number; language_code?: string }; text?: string };
  my_chat_member?: { chat: { id: number; type: string }; from: { language_code?: string }; new_chat_member: { status: string } };
}

/** Answers go back in the webhook's own reply, without a separate request to Telegram. */
async function onUpdate(u: Update, env: Env): Promise<unknown> {
  const m = u.my_chat_member;
  if (m && m.chat.type === "private" && m.new_chat_member.status === "kicked") {
    await hub(env).setActive(m.chat.id, false, langOf(m.from.language_code));
    return null;
  }
  const msg = u.message;
  if (!msg || msg.chat.type !== "private" || !msg.text) return null;
  const chat = msg.chat.id;
  const data = await hub(env).overview(chat);
  const lang = data.lang ?? langOf(msg.from?.language_code);
  const answer = (text: string) => ({
    method: "sendMessage", chat_id: chat, text, parse_mode: "HTML", link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: [[{ text: tr(lang, "bot_open"), web_app: { url: env.APP_URL } }]] },
  });
  switch (msg.text.trim().split(/[\s@]/)[0].toLowerCase()) {
    case "/start":
      await hub(env).setActive(chat, true, lang);
      return answer(tr(lang, "bot_welcome"));
    case "/stop":
      await hub(env).setActive(chat, false, lang);
      return answer(tr(lang, "bot_stopped"));
    case "/now":
      return answer(data.places.length ? data.places.map((p) => nowText(lang, p.label, p.region, p.group)).join("\n\n") + `\n\n<i>${tr(lang, "disclaimer_short")}</i>` : tr(lang, "bot_no_places"));
    case "/tomorrow":
      return answer(data.places.length ? data.places.map((p) => tomorrowText(lang, p.label, p.region, p.group)).join("\n\n") : tr(lang, "bot_no_places"));
    default:
      return answer(tr(lang, "bot_unknown"));
  }
}
