import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { convertV4MiniflareOptions, Miniflare, Response as MfResponse } from "miniflare";
import { addDays, formatHm, kyivNow } from "../../desktop/src/core/schedule";
import { kyivEpoch } from "../src/server/plan";
import { defaultPrefs } from "../src/shared/types";

const TOKEN = "1:test";
const hmac = (k: Buffer | string, t: string) => createHmac("sha256", k).update(t).digest();
function initData(id: number, age = 0, token = TOKEN) {
  const q: Record<string, string> = { auth_date: String(Math.floor(Date.now() / 1000) - age), user: JSON.stringify({ id, language_code: "uk" }), query_id: "a" };
  const hash = hmac(hmac("WebAppData", token), Object.keys(q).sort().map((k) => `${k}=${q[k]}`).join("\n")).toString("hex");
  return new URLSearchParams({ ...q, hash }).toString();
}
const hook = hmac(TOKEN, "koly-webhook").toString("hex").slice(0, 48);

let mf: Miniflare, sent: Array<{ chat_id: number; text: string; reply_markup?: { inline_keyboard: Array<Array<{ url?: string; web_app?: object }>> } }> = [], refuse: (chat: number) => object | null = () => null, reads = 0;
// An outage that starts in ten minutes: inside the 15 minutes of warning, wherever in the day the test runs.
const start = Math.ceil(kyivNow().minutes) + 10, today = kyivNow().date, tomorrow = addDays(today, 1);
function days(from = start, withTomorrow = start + 60 >= 1440) {
  const list = [{ date: today, a: from, b: from + 60 }, ...(withTomorrow ? [{ date: tomorrow, a: from - 1440, b: from - 1380 }] : [])];
  return list.map((d) => ({ date: d.date, groups: { "1.1": d.b <= 0 || d.a >= 1440 ? [] : [{ from: formatHm(Math.max(0, d.a)), to: d.b >= 1440 ? "24:00" : formatHm(d.b), type: "off" }] } }));
}
let file: Record<string, unknown> = {};
const setFile = (d: ReturnType<typeof days>) => { file = { id: "kyiv", provider: "t", sourceUrl: "https://x", fetchedAt: "", updatedAt: "", status: "ok", emergency: { active: false, note: null, since: null }, days: d }; };

before(() => {
  setFile(days());
  mf = new Miniflare({ ...convertV4MiniflareOptions({
    name: "bot", modules: true, script: readFileSync(process.env.WORKER!, "utf8"), compatibilityDate: "2026-12-01",
    durableObjects: { HUB: { className: "Hub", useSQLite: true } },
    bindings: { BOT_TOKEN: TOKEN, APP_URL: "https://app.test/koly/tg/", DATA_URL: "https://data.test/v1/" },
    outboundService: async (req: Request) => {
      const u = new URL(req.url);
      if (u.host === "data.test") { reads++; if (u.pathname.endsWith("/index.json")) return MfResponse.json({ schemaVersion: 1, regions: [{ id: "kyiv", name: { uk: "Київська", en: "Kyiv", ru: "Киевская" }, groups: ["1.1", "2.1"], status: "ok" }] }); return u.pathname.endsWith("/kyiv.json") ? MfResponse.json(file) : new MfResponse("", { status: 404 }); }
      if (u.pathname.endsWith("/getMe")) return MfResponse.json({ ok: true, result: { username: "koly_test_bot" } });
      if (u.pathname.endsWith("/getChatMember")) { const b = (await req.json()) as { user_id: number }; return MfResponse.json({ ok: true, result: { status: b.user_id === 1 ? "administrator" : "member" } }); }
      if (u.pathname.endsWith("/answerCallbackQuery")) return MfResponse.json({ ok: true });
      const body = (await req.json()) as { chat_id: number; text: string };
      const no = refuse(body.chat_id);
      if (no) return MfResponse.json(no);
      sent.push(body);
      return MfResponse.json({ ok: true, result: {} });
    },
  } as never), unsafeInspectDurableObjects: true } as never);
});
after(() => mf.dispose());

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  mf.dispatchFetch(`https://bot.test${path}`, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json", ...headers } });
const command = async (id: number, text: string) => (await post("/webhook", { message: { chat: { id, type: "private" }, from: { id, language_code: "ru" }, text } }, { "X-Telegram-Bot-Api-Secret-Token": hook })).json() as Promise<{ text: string }>;
const prefs = (over: object = {}) => ({ ...defaultPrefs("uk"), onboarded: true, places: [{ id: "p", label: "Дім", regionId: "kyiv", group: "1.1" }], mainPlaceId: "p", updatedAt: Date.now(), notify: { ...defaultPrefs().notify, quietNight: false }, ...over });
const until = async (what: () => boolean, ms = 12_000) => { const end = Date.now() + ms; while (!what()) { if (Date.now() > end) throw new Error("waited too long"); await new Promise((r) => setTimeout(r, 50)); } };

test("only Telegram's signature opens the door", async () => {
  assert.equal((await post("/api/load", { initData: initData(1) })).status, 200);
  assert.equal((await post("/api/load", { initData: initData(1, 0, "2:other") })).status, 401);
  assert.equal((await post("/api/load", { initData: initData(1).replace("%22id%22%3A1", "%22id%22%3A2") })).status, 401);
  assert.equal((await post("/api/load", { initData: initData(1, 5 * 86400) })).status, 401);
  assert.equal((await post("/webhook", { message: {} })).status, 403);
});

test("commands before any place is added", async () => {
  assert.match((await command(1, "/start")).text, /Коли Є/);
  assert.match((await command(1, "/now")).text, /добавьте место/);
});

test("a saved place gets its warning once, with the right hours", async () => {
  const r = (await (await post("/api/save", { initData: initData(1), prefs: prefs() })).json()) as { ok: boolean; prefs: { places: unknown[] } };
  assert.equal(r.prefs.places.length, 1);
  await until(() => sent.length > 0);
  assert.match(sent[0].text, /Дім: відключення через (9|10|11) хв/);
  assert.ok(sent[0].text.includes(formatHm(start)));
  await new Promise((r2) => setTimeout(r2, 2500));
  assert.equal(sent.length, 1);
  assert.match((await command(1, "/now")).text, /Світло є/);
});

test("older settings from a second device do not overwrite newer ones", async () => {
  await post("/api/save", { initData: initData(1), prefs: prefs({ updatedAt: 1000, places: [] }) });
  const r = (await (await post("/api/load", { initData: initData(1) })).json()) as { prefs: { places: unknown[] } };
  assert.equal(r.prefs.places.length, 1);
});

/** Runs a query in the bot's own database. */
const sql = async (q: string) => (await mf.unsafeGetDurableObjectStorage("bot", "Hub", { name: "main" })).exec(q);
/** As if five minutes passed: the bot reads the schedules again. */
async function readAgain() { const n = reads; await sql("UPDATE meta SET v=0 WHERE k='refreshed'"); await command(1, "/now"); await until(() => reads > n); await new Promise((r) => setTimeout(r, 400)); }

test("a changed schedule and tomorrow's publication are told, everyone gets one message even when Telegram slows us down", async () => {
  for (let i = 100; i < 195; i += 5) await Promise.all([0, 1, 2, 3, 4].map((k) => post("/api/save", { initData: initData(i + k), prefs: prefs({ notify: { ...defaultPrefs().notify, quietNight: false, beforeOff: false, beforeOn: false } }) })));
  await readAgain();
  sent = [];
  let slow = 1;
  refuse = (c) => (c === 130 && slow-- > 0 ? { ok: false, error_code: 429, parameters: { retry_after: 1 } } : null);
  setFile(days(start + 1));
  await readAgain();
  await until(() => new Set(sent.map((m) => m.chat_id)).size >= 96, 25_000);
  await new Promise((r) => setTimeout(r, 2500));
  const changed = sent.filter((m) => /графік змінився/.test(m.text));
  assert.equal(new Set(changed.map((m) => m.chat_id)).size, 96);
  assert.ok(changed.length <= 100, `${changed.length} messages for 96 people`);
  if (start + 60 < 1439) {
    sent = [];
    setFile([...days(start + 1), { date: tomorrow, groups: { "1.1": [{ from: "06:00", to: "10:30", type: "off" }] } }]);
    await readAgain();
    await until(() => sent.length >= 96, 25_000);
    assert.match(sent[0].text, /опубліковано графік на завтра<\/b>\nБез світла 4,5 год: 06:00–10:30/);
  }
  refuse = () => null;
});

test("the first real hours of a day after yesterday's stood in for them are not a change", async () => {
  // An hour that is never within the warning time, so only a "changed" message could be sent.
  const hour = (start + 600) % 1440 < 1380 ? (start + 600) % 1440 : 60;
  const silent = (beforeFrom: string | null, from: number) => {
    setFile(days(start + 1));
    file = { ...file, status: "no_schedules", emergency: { active: true, note: null, since: null }, days: [{ date: today, groups: { "1.1": [] } }], before: days(from, false), beforeFrom };
  };
  const changed = async (beforeFrom: string | null, from: number) => {
    silent(beforeFrom, from);
    await readAgain();
    await new Promise((r) => setTimeout(r, 1500));
    sent = [];
    setFile(days(hour, false));
    await readAgain();
    await new Promise((r) => setTimeout(r, 2500));
    return sent.filter((m) => /графік змінився/.test(m.text)).length;
  };
  assert.equal(await changed(addDays(today, -1), hour + 1), 0);
  assert.ok(await changed(null, hour + 2) > 0, "hours that were really today's still count");
});

test("a group chat: only admins set it up, it gets warnings, removal deletes it", async () => {
  type Answer = { method: string; text: string; show_alert?: boolean; reply_markup: { inline_keyboard: Array<Array<{ text: string; callback_data?: string; url?: string }>> } };
  const update = async (u: object) => { const t = await (await post("/webhook", u, { "X-Telegram-Bot-Api-Secret-Token": hook })).text(); return (t === "ok" ? null : JSON.parse(t)) as Answer | null; };
  const chat = { id: -500, type: "supergroup" }, admin = { id: 1, language_code: "uk" }, other = { id: 9, language_code: "uk" };
  const say = (text: string, from: object = admin) => update({ message: { chat, from, text } });
  const press = (data: string, from: object = admin) => update({ callback_query: { id: "q", from, data, message: { message_id: 7, chat } } });
  const joined = (await update({ my_chat_member: { chat, from: admin, old_chat_member: { status: "left" }, new_chat_member: { status: "member" } } }))!;
  assert.equal(joined.reply_markup.inline_keyboard[0][0].callback_data, "g:kyiv:1.1"); // the admin's own group first
  assert.ok(!JSON.stringify(joined).includes("Дім"));
  assert.equal(await update({ my_chat_member: { chat, from: admin, old_chat_member: { status: "member" }, new_chat_member: { status: "administrator" } } }), null);
  assert.equal(await say("/start@koly_test_bot add"), null);
  assert.equal(await say("/now@other_bot"), null);
  assert.equal(await say("привіт"), null);
  assert.match((await say("/now", other))!.text, /ще не обрано/);
  assert.equal((await press("g:kyiv:1.1", other))!.show_alert, true);
  assert.equal((await press("r:kyiv"))!.reply_markup.inline_keyboard[0].length, 2);
  assert.match((await press("g:kyiv:1.1"))!.text, /Готово/);
  assert.match((await press("t:quiet"))!.reply_markup.inline_keyboard[4][0].text, /▫️/);
  assert.match((await press("lead"))!.reply_markup.inline_keyboard[5][0].text, /30/);
  assert.match((await say("/now", other))!.text, /Черга 1\.1/);
  sent = [];
  setFile(days(start + 3));
  await readAgain();
  await until(() => sent.some((m) => m.chat_id === -500), 25_000);
  const got = sent.find((m) => m.chat_id === -500)!;
  assert.equal(got.reply_markup!.inline_keyboard[0][0].url, "https://t.me/koly_test_bot?startapp");
  await update({ message: { chat: { id: -500, type: "group" }, migrate_to_chat_id: -100500 } });
  assert.match((await update({ message: { chat: { id: -100500, type: "supergroup" }, from: other, text: "/now" } }))!.text, /Черга 1\.1/);
  await update({ my_chat_member: { chat: { id: -100500, type: "supergroup" }, from: admin, old_chat_member: { status: "member" }, new_chat_member: { status: "kicked" } } });
  assert.match((await update({ message: { chat: { id: -100500, type: "supergroup" }, from: other, text: "/now" } }))!.text, /ще не обрано/);
});

test("a blocked bot stops writing, reset deletes everything", async () => {
  refuse = (c) => (c === 2 ? { ok: false, error_code: 403 } : null);
  assert.deepEqual(await (await post("/api/test", { initData: initData(2) })).json(), { ok: false });
  refuse = () => null;
  assert.deepEqual(await (await post("/api/test", { initData: initData(1) })).json(), { ok: true });
  assert.deepEqual(await (await post("/api/reset", { initData: initData(1) })).json(), { ok: true });
  assert.equal(((await (await post("/api/load", { initData: initData(1) })).json()) as { prefs: unknown }).prefs, null);
  assert.match((await command(1, "/stop")).text, /выключены/);
  assert.ok(reads > 0 && kyivEpoch(today, start) > 0);
});
