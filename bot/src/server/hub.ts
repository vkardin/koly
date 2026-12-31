import { DurableObject } from "cloudflare:workers";
import { addDays, beforeIsYesterdays, kyivNow } from "../../../desktop/src/core/schedule";
import { cleanPrefs, LEADS, type Lang, type Prefs, type Region } from "../shared/types";
import { tr } from "../shared/i18n";
import type { Env } from "./env";
import { groupLabel, openButton } from "./groups";
import { noticeText, planEvents, quietHour, segmentsOf, type JobData, type JobType } from "./plan";
import { call } from "./telegram";

const REFRESH_SEC = 5 * 60;
/** Outgoing requests allowed in one run on the free plan are 50; the rest of a mailing goes in the next runs. */
const BATCH = 40;
const PARALLEL = 5;
const BATCH_PAUSE_MS = 1500;

export interface GroupSettings { region: string; group: string; active: boolean; off: boolean; on: boolean; changed: boolean; tomorrow: boolean; quiet: boolean; lead: number }

type Row = Record<string, SqlStorageValue>;
/** The columns a kind of message depends on; never built from input. */
const FLAG: Record<JobType, string> = { off: "b_off", maybe: "b_off", on: "b_on", changed: "b_changed", tomorrow: "b_tomorrow" };

/**
 * Everything the bot remembers and its clock: settings, schedules, planned changes and mailings in progress.
 * One object with its own small database; it wakes itself exactly when something is due.
 */
export class Hub extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, lang TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1,
        b_off INTEGER, b_on INTEGER, b_changed INTEGER, b_tomorrow INTEGER, lead INTEGER, scope_all INTEGER, quiet INTEGER, prefs TEXT);
      CREATE TABLE IF NOT EXISTS places(rid INTEGER PRIMARY KEY AUTOINCREMENT, user INTEGER NOT NULL, pid TEXT NOT NULL, label TEXT NOT NULL,
        region TEXT NOT NULL, grp TEXT NOT NULL, main INTEGER NOT NULL, pos INTEGER NOT NULL, UNIQUE(user, pid));
      CREATE INDEX IF NOT EXISTS places_group ON places(region, grp, rid);
      CREATE TABLE IF NOT EXISTS regions(id TEXT PRIMARY KEY, etag TEXT, body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS events(region TEXT, grp TEXT, at INTEGER, kind TEXT, minutes INTEGER, until INTEGER, seen INTEGER,
        PRIMARY KEY(region, grp, at, kind)) WITHOUT ROWID;
      CREATE INDEX IF NOT EXISTS events_at ON events(at);
      CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT, region TEXT, grp TEXT, lead INTEGER, data TEXT,
        cursor INTEGER NOT NULL DEFAULT 0, expires INTEGER);
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v INTEGER);
    `);
  }

  private meta(k: string): number {
    return Number(this.sql.exec("SELECT v FROM meta WHERE k=?", k).toArray()[0]?.v ?? 0);
  }
  private setMeta(k: string, v: number) {
    this.sql.exec("INSERT INTO meta VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, v);
  }

  /** The bot's username, asked once and remembered. */
  async botName(): Promise<string | null> {
    const known = this.sql.exec("SELECT v FROM meta WHERE k='bot'").toArray()[0]?.v;
    if (known) return String(known);
    const name = (await call(this.env, "getMe", {})).result?.username;
    if (!name) return null;
    this.sql.exec("INSERT INTO meta VALUES('bot',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", name);
    return name;
  }

  // ---- people ----

  load(user: number): { prefs: Prefs | null; active: boolean } {
    const u = this.sql.exec("SELECT prefs, active FROM users WHERE id=?", user).toArray()[0];
    return { prefs: u?.prefs ? cleanPrefs(JSON.parse(String(u.prefs))) : null, active: u ? !!u.active : true };
  }

  async save(user: number, input: unknown, activate: boolean): Promise<{ prefs: Prefs | null; active: boolean }> {
    const p = cleanPrefs(input);
    if (!p) return this.load(user);
    const old = this.load(user);
    if (!old.prefs || p.updatedAt >= old.prefs.updatedAt) {
      const n = p.notify;
      this.ctx.storage.transactionSync(() => {
        this.sql.exec(
          `INSERT INTO users(id,lang,b_off,b_on,b_changed,b_tomorrow,lead,scope_all,quiet,prefs) VALUES(?,?,?,?,?,?,?,?,?,?)
           ON CONFLICT(id) DO UPDATE SET lang=excluded.lang,b_off=excluded.b_off,b_on=excluded.b_on,b_changed=excluded.b_changed,
             b_tomorrow=excluded.b_tomorrow,lead=excluded.lead,scope_all=excluded.scope_all,quiet=excluded.quiet,prefs=excluded.prefs`,
          user, p.lang, +n.beforeOff, +n.beforeOn, +n.scheduleChanged, +n.tomorrowPublished, n.leadMinutes, +(n.scope === "all"), +n.quietNight, JSON.stringify(p),
        );
        const keep = new Set(p.places.map((x) => x.id));
        for (const r of this.sql.exec("SELECT pid FROM places WHERE user=?", user).toArray()) {
          if (!keep.has(String(r.pid))) this.sql.exec("DELETE FROM places WHERE user=? AND pid=?", user, r.pid);
        }
        p.places.forEach((x, i) => {
          this.sql.exec(
            `INSERT INTO places(user,pid,label,region,grp,main,pos) VALUES(?,?,?,?,?,?,?)
             ON CONFLICT(user,pid) DO UPDATE SET label=excluded.label,region=excluded.region,grp=excluded.grp,main=excluded.main,pos=excluded.pos
             WHERE label<>excluded.label OR region<>excluded.region OR grp<>excluded.grp OR main<>excluded.main OR pos<>excluded.pos`,
            user, x.id, x.label, x.regionId, x.group, +(x.id === p.mainPlaceId), i,
          );
        });
      });
      const missing = this.sql.exec("SELECT 1 FROM places p LEFT JOIN regions r ON r.id=p.region WHERE p.user=? AND r.id IS NULL LIMIT 1", user).toArray().length;
      if (missing && this.meta("tried") < Date.now() / 1000 - 60) this.setMeta("refreshed", 0);
    }
    if (activate) this.sql.exec("UPDATE users SET active=1 WHERE id=?", user);
    await this.wake();
    return this.load(user);
  }

  forget(user: number) {
    this.sql.exec("DELETE FROM places WHERE user=?", user);
    this.sql.exec("DELETE FROM users WHERE id=?", user);
  }

  /** /start turns messages on, /stop or a blocked bot turns them off; the choice of places stays. */
  setActive(user: number, on: boolean, lang: Lang) {
    this.sql.exec(
      `INSERT INTO users(id,lang,active,b_off,b_on,b_changed,b_tomorrow,lead,scope_all,quiet) VALUES(?,?,?,1,1,1,1,15,0,1)
       ON CONFLICT(id) DO UPDATE SET active=excluded.active`, user, lang, +on,
    );
  }

  // ---- group chats: the same tables, a chat's negative number in place of a person's ----

  group(chat: number): (GroupSettings & { lang: Lang }) | null {
    const r = this.sql.exec("SELECT u.*, p.region, p.grp FROM users u JOIN places p ON p.user=u.id WHERE u.id=?", chat).toArray()[0];
    return r ? { lang: String(r.lang) as Lang, region: String(r.region), group: String(r.grp), active: !!r.active, off: !!r.b_off, on: !!r.b_on, changed: !!r.b_changed, tomorrow: !!r.b_tomorrow, quiet: !!r.quiet, lead: Number(r.lead) } : null;
  }

  async setGroup(chat: number, lang: Lang, region: string, group: string) {
    this.setActive(chat, true, lang);
    this.sql.exec(
      `INSERT INTO places(user,pid,label,region,grp,main,pos) VALUES(?,'chat',?,?,?,1,0)
       ON CONFLICT(user,pid) DO UPDATE SET label=excluded.label,region=excluded.region,grp=excluded.grp`, chat, groupLabel(lang, group), region, group,
    );
    if (!this.sql.exec("SELECT 1 FROM regions WHERE id=?", region).toArray().length && this.meta("tried") < Date.now() / 1000 - 60) this.setMeta("refreshed", 0);
    await this.wake();
    return this.group(chat);
  }

  changeGroup(chat: number, what: "off" | "on" | "changed" | "tomorrow" | "quiet" | "lead") {
    const s = this.group(chat);
    if (!s) return null;
    if (what === "lead") this.sql.exec("UPDATE users SET lead=? WHERE id=?", LEADS[(LEADS.indexOf(s.lead) + 1) % LEADS.length], chat);
    else {
      const column = { off: "b_off", on: "b_on", changed: "b_changed", tomorrow: "b_tomorrow", quiet: "quiet" }[what];
      this.sql.exec(`UPDATE users SET ${column}=1-${column} WHERE id=?`, chat);
    }
    return this.group(chat);
  }

  /** A group that Telegram turned into a supergroup gets a new number. */
  moveGroup(from: number, to: number) {
    if (!this.group(from) || this.group(to)) return;
    this.sql.exec("DELETE FROM users WHERE id=?", to);
    this.sql.exec("UPDATE users SET id=? WHERE id=?", to, from);
    this.sql.exec("UPDATE places SET user=? WHERE user=?", to, from);
  }

  ownGroups(user: number): Array<{ region: string; group: string }> {
    return this.sql.exec("SELECT region, grp FROM places WHERE user=? ORDER BY pos", user).toArray().map((r) => ({ region: String(r.region), group: String(r.grp) }));
  }
  langOf(user: number): Lang | null {
    const l = this.sql.exec("SELECT lang FROM users WHERE id=? AND (prefs IS NOT NULL OR id<0)", user).toArray()[0]?.lang;
    return l ? (String(l) as Lang) : null;
  }

  /** What a command needs to answer: the person's places and the schedules for them. */
  async overview(user: number): Promise<{ lang: Lang | null; places: Array<{ label: string; group: string; region: Region | null }> }> {
    await this.wake();
    const u = this.sql.exec("SELECT lang, prefs FROM users WHERE id=?", user).toArray()[0];
    const rows = this.sql.exec("SELECT p.label, p.grp, r.body FROM places p LEFT JOIN regions r ON r.id=p.region WHERE p.user=? ORDER BY p.pos", user).toArray();
    return {
      lang: u && (u.prefs || user < 0) ? (String(u.lang) as Lang) : null,
      places: rows.map((r) => ({ label: String(r.label), group: String(r.grp), region: r.body ? (JSON.parse(String(r.body)) as Region) : null })),
    };
  }

  // ---- the clock ----

  /** Makes sure the next alarm is set; also called every few minutes from outside in case one was ever lost. */
  async wake() {
    const next = this.nextRun(Date.now());
    if (next == null) return;
    const set = await this.ctx.storage.getAlarm();
    if (set == null || set > next || set < Date.now() - 60_000) await this.ctx.storage.setAlarm(next);
  }

  async alarm() {
    try {
      await this.step();
    } catch (e) {
      console.error("step failed", e);
    }
    const next = this.nextRun(Date.now());
    if (next != null) await this.ctx.storage.setAlarm(next);
  }

  private nextRun(nowMs: number): number | null {
    if (!this.sql.exec("SELECT 1 FROM places LIMIT 1").toArray().length) return null;
    const pause = this.meta("pause") * 1000;
    if (this.sql.exec("SELECT 1 FROM jobs LIMIT 1").toArray().length) return Math.max(nowMs + BATCH_PAUSE_MS, pause);
    let next = (this.meta("refreshed") + REFRESH_SEC) * 1000;
    const last = this.meta("fired");
    for (const lead of LEADS) {
      const e = this.sql.exec("SELECT at FROM events WHERE at>? ORDER BY at LIMIT 1", last + lead * 60).toArray()[0];
      if (e) next = Math.min(next, (Number(e.at) - lead * 60) * 1000);
    }
    return Math.max(next, nowMs + 200);
  }

  /** One short piece of work per run: read schedules, or plan and send. */
  private async step() {
    const now = Math.floor(Date.now() / 1000);
    if (now - this.meta("refreshed") >= REFRESH_SEC) {
      // Marked first: a failing source must not turn this into a tight loop.
      this.setMeta("refreshed", now);
      this.setMeta("tried", now);
      await this.refresh(now);
    }
    this.fire(Math.floor(Date.now() / 1000));
    await this.send();
  }

  private async refresh(now: number) {
    const ids = this.sql.exec("SELECT region FROM places GROUP BY region ORDER BY count(*) DESC LIMIT 45").toArray().map((r) => String(r.region));
    for (let i = 0; i < ids.length; i += 6) await Promise.all(ids.slice(i, i + 6).map((id) => this.refreshRegion(id, now)));
    this.sql.exec("DELETE FROM events WHERE at<?", now - 3600);
    this.sql.exec("DELETE FROM jobs WHERE expires<?", now);
  }

  private async refreshRegion(id: string, now: number) {
    const old = this.sql.exec("SELECT etag, body FROM regions WHERE id=?", id).toArray()[0];
    const today = kyivNow(new Date(now * 1000)).date;
    let next: Region, etag: string | null;
    try {
      const r = await fetch(`${this.env.DATA_URL}regions/${id}.json`, {
        headers: old?.etag ? { "If-None-Match": String(old.etag) } : {}, signal: AbortSignal.timeout(15_000),
      });
      if (r.status === 304) { await r.body?.cancel(); return; }
      if (!r.ok) { await r.body?.cancel(); throw new Error(`HTTP ${r.status}`); }
      etag = r.headers.get("ETag");
      next = (await r.json()) as Region;
      if (next.id !== id || !Array.isArray(next.days)) throw new Error("not a region file");
    } catch (e) {
      console.warn("region not read", id, String(e));
      return;
    }
    const prev = old ? (JSON.parse(String(old.body)) as Region) : null;
    const slim: Region = {
      id, provider: next.provider, sourceUrl: "", fetchedAt: next.fetchedAt, updatedAt: next.updatedAt, status: next.status,
      emergency: next.emergency, days: next.days, before: next.before, beforeFrom: next.beforeFrom,
    };
    this.sql.exec("INSERT INTO regions VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET etag=excluded.etag, body=excluded.body", id, etag, JSON.stringify(slim));

    const tomorrow = addDays(today, 1);
    // The day to compare. In an emergency without hours that is the last known one; an empty tomorrow without
    // schedules is not "no outages tomorrow".
    // Yesterday's hours standing in for today's are nobody's schedule for today: the real ones are not a change.
    const silent = (r: Region | null) => !!r && r.status === "no_schedules" && r.emergency.active;
    const day = (r: Region | null, date: string) =>
      r?.status === "no_schedules" && date !== today ? undefined : silent(r) && beforeIsYesterdays(r, date) ? undefined : (silent(r) ? r!.before ?? [] : r?.days ?? []).find((d) => d.date === date);
    const groups = new Set([...next.days.flatMap((d) => Object.keys(d.groups)), ...(prev?.days ?? []).flatMap((d) => Object.keys(d.groups))]);
    // Tomorrow's list may name only the groups with outages, so everyone's group counts as published.
    for (const r of this.sql.exec("SELECT DISTINCT grp FROM places WHERE region=?", id).toArray()) groups.add(String(r.grp));
    for (const grp of groups) {
      const pick = (r: Region | null, date: string) => JSON.stringify(day(r, date)?.groups[grp] ?? []);
      this.planGroup(slim, grp, today, now);
      if (!prev) continue; // The first look at a region is not a change.
      if (!silent(next) && day(prev, today) && day(next, today) && pick(prev, today) !== pick(next, today)) this.addJob("changed", id, grp, null, {}, now + 3600);
      if (!day(prev, tomorrow) && day(next, tomorrow)) this.addJob("tomorrow", id, grp, null, { segments: segmentsOf(day(next, tomorrow), grp) }, now + 3 * 3600);
    }
  }

  private planGroup(region: Region, grp: string, today: string, now: number) {
    const known = new Map<string, Row>(this.sql.exec("SELECT at, kind, until FROM events WHERE region=? AND grp=?", region.id, grp).toArray().map((e) => [`${e.at}|${e.kind}`, e]));
    for (const e of planEvents(region, grp, today)) {
      if (e.at <= now) continue;
      const key = `${e.at}|${e.kind}`, was = known.get(key);
      known.delete(key);
      if (!was) this.sql.exec("INSERT INTO events VALUES(?,?,?,?,?,?,?)", region.id, grp, e.at, e.kind, e.minutes, e.until, now);
      else if (was.until !== e.until) this.sql.exec("UPDATE events SET until=? WHERE region=? AND grp=? AND at=? AND kind=?", e.until, region.id, grp, e.at, e.kind);
    }
    for (const e of known.values()) {
      if (Number(e.at) > now) this.sql.exec("DELETE FROM events WHERE region=? AND grp=? AND at=? AND kind=?", region.id, grp, e.at, e.kind);
    }
  }

  /** Changes whose warning time came since the last look; an outage published late is warned about at once. */
  private fire(now: number) {
    const last = this.meta("fired");
    for (const lead of LEADS) {
      const due = this.sql.exec(
        "SELECT * FROM events WHERE at>? AND at<=? AND max(at-?,seen)>? ORDER BY at", now, now + lead * 60, lead * 60, last,
      ).toArray();
      for (const e of due) {
        const data: JobData = { at: Number(e.at), minutes: Number(e.minutes), until: e.until == null ? null : Number(e.until) };
        this.addJob(String(e.kind) as JobType, String(e.region), String(e.grp), lead, data, Number(e.at));
      }
    }
    this.setMeta("fired", now);
  }

  private addJob(type: JobType, region: string, grp: string, lead: number | null, data: JobData, expires: number) {
    const someone = this.sql.exec("SELECT 1 FROM places WHERE region=? AND grp=? LIMIT 1", region, grp).toArray().length;
    if (someone) this.sql.exec("INSERT INTO jobs(type,region,grp,lead,data,expires) VALUES(?,?,?,?,?,?)", type, region, grp, lead, JSON.stringify(data), expires);
  }

  private async send() {
    let left = BATCH;
    if (this.meta("pause") > Date.now() / 1000) return;
    while (left > 0) {
      const job = this.sql.exec("SELECT * FROM jobs ORDER BY id LIMIT 1").toArray()[0];
      if (!job) return;
      const now = Math.floor(Date.now() / 1000);
      const type = String(job.type) as JobType;
      const take = Math.min(left, PARALLEL);
      const rows = Number(job.expires) < now ? [] : this.sql.exec(
        `SELECT p.rid, p.label, u.id, u.lang FROM places p JOIN users u ON u.id=p.user
         WHERE p.region=? AND p.grp=? AND p.rid>? AND u.active=1 AND (u.scope_all=1 OR p.main=1) AND u.${FLAG[type]}=1
           AND (? IS NULL OR u.lead=?) AND (?=0 OR u.quiet=0) ORDER BY p.rid LIMIT ?`,
        job.region, job.grp, job.cursor, job.lead, job.lead, +quietHour(now * 1000), take,
      ).toArray();
      if (!rows.length) {
        this.sql.exec("DELETE FROM jobs WHERE id=?", job.id);
        continue;
      }
      const data = JSON.parse(String(job.data)) as JobData;
      const results = await Promise.all(rows.map((r) => this.message(Number(r.id), String(r.lang) as Lang, noticeText(String(r.lang) as Lang, type, String(r.label), data, now))));
      left -= rows.length;
      let cursor = Number(rows[rows.length - 1].rid);
      for (let i = rows.length - 1; i >= 0; i--) {
        const r = results[i];
        if (r.parameters?.migrate_to_chat_id) {
          this.moveGroup(Number(rows[i].id), r.parameters.migrate_to_chat_id);
          await this.message(r.parameters.migrate_to_chat_id, String(rows[i].lang) as Lang, noticeText(String(rows[i].lang) as Lang, type, String(rows[i].label), data, now));
        }
        if (r.error_code === 403) this.sql.exec("UPDATE users SET active=0 WHERE id=?", rows[i].id);
        if (r.error_code === 429) {
          // Telegram asks to slow down: this person and those after go in the next run.
          cursor = Number(rows[i].rid) - 1;
          this.setMeta("pause", now + (r.parameters?.retry_after ?? 5) + 1);
          left = 0;
        }
      }
      this.sql.exec("UPDATE jobs SET cursor=? WHERE id=?", cursor, job.id);
    }
  }

  async test(chat: number, lang: Lang): Promise<boolean> {
    return (await this.message(chat, lang, `<b>${tr(lang, "app_name")}</b>\n${tr(lang, "n_test_body")}`)).ok;
  }

  private async message(chat: number, lang: Lang, html: string) {
    return call(this.env, "sendMessage", {
      chat_id: chat, text: html, parse_mode: "HTML", link_preview_options: { is_disabled: true },
      reply_markup: { inline_keyboard: [chat < 0 ? openButton(lang, await this.botName()) : [{ text: tr(lang, "bot_open"), web_app: { url: this.env.APP_URL } }]] },
    });
  }
}
