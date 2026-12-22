// Tells Telegram where the bot lives and what to show: webhook, commands, menu button, descriptions.
// Runs after every deploy; safe to repeat. Needs BOT_TOKEN in the environment, never prints it.
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const token = process.env.BOT_TOKEN;
const server = process.env.SERVER_URL ?? "https://koly-bot.skirchak-vlad.workers.dev";
const app = "https://vkardin.github.io/koly/tg/";
if (!token) { console.error("BOT_TOKEN is not set"); process.exit(1); }

const out = await build({ entryPoints: ["src/shared/extra.ts"], bundle: true, write: false, format: "esm" });
const { extra } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);

async function call(method, body, must = true) {
  let r;
  try {
    r = await (await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
  } catch { r = { ok: false, description: "no answer" }; } // The error itself may quote the address with the token.
  console.log(`${r.ok ? "ok " : "NO "} ${method}${r.ok ? "" : `: ${r.description}`}`);
  if (!r.ok && must) process.exitCode = 1;
  return r;
}

const hook = {
  url: `${server}/webhook`, secret_token: createHmac("sha256", token).update("koly-webhook").digest("hex").slice(0, 48),
  allowed_updates: ["message", "my_chat_member", "callback_query"], max_connections: 20,
};
// A brand new address takes Telegram a few minutes to find.
for (let attempt = 1; attempt <= 10; attempt++) {
  if ((await call("setWebhook", hook, attempt === 10)).ok) break;
  if (attempt < 10) await new Promise((r) => setTimeout(r, 30_000));
}
await call("setChatMenuButton", { menu_button: { type: "web_app", text: "Коли Є", web_app: { url: app } } });
for (const [lang, t] of [["", extra.uk], ["uk", extra.uk], ["ru", extra.ru], ["en", extra.en]]) {
  const l = { language_code: lang };
  await call("setMyCommands", { commands: ["now", "tomorrow", "start", "stop"].map((c) => ({ command: c, description: t[`bot_cmd_${c}`] })), ...l });
  await call("setMyCommands", { scope: { type: "all_group_chats" }, commands: ["now", "tomorrow", "setup", "stop"].map((c) => ({ command: c, description: t[`bot_cmd_${c}`] })), ...l });
  // Telegram limits how often these may change; an unchanged text later is not a reason to fail.
  await call("setMyDescription", { description: t.bot_description, ...l }, false);
  await call("setMyShortDescription", { short_description: t.bot_about, ...l }, false);
}
const me = await call("getMe", {});
// The icon is set once: one chosen later by hand in @BotFather stays.
if (me.ok) {
  const photos = await call("getUserProfilePhotos", { user_id: me.result.id, limit: 1 }, false);
  if (photos.ok && photos.result.total_count === 0) {
    const form = new FormData();
    form.set("photo", JSON.stringify({ type: "static", photo: "attach://icon" }));
    form.set("icon", new Blob([readFileSync("assets/avatar.jpg")], { type: "image/jpeg" }), "avatar.jpg");
    try {
      const r = await (await fetch(`https://api.telegram.org/bot${token}/setMyProfilePhoto`, { method: "POST", body: form })).json();
      console.log(r.ok ? "ok  setMyProfilePhoto" : `NO  setMyProfilePhoto: ${r.description}`);
    } catch { console.log("NO  setMyProfilePhoto: no answer"); }
  }
}
if (me.ok) console.log(`The bot is @${me.result.username}`);
const info = await call("getWebhookInfo", {});
if (info.ok) console.log(`Webhook: ${info.result.url}, waiting ${info.result.pending_update_count}, last error: ${info.result.last_error_message ?? "none"}`);
