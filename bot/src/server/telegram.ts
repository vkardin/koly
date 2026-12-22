import type { Env } from "./env";

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function hmac(key: BufferSource, text: string): Promise<ArrayBuffer> {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(text));
}
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const MAX_AGE = 3 * 86400;
export interface TgUser { id: number; language_code?: string }

/** Who opened the mini app. The data is signed by Telegram with the bot's token; anything else gives null. */
export async function verifyInitData(raw: string, token: string, nowSec = Date.now() / 1000): Promise<TgUser | null> {
  if (!raw || raw.length > 8000) return null;
  const q = new URLSearchParams(raw);
  const hash = q.get("hash") ?? "";
  q.delete("hash");
  const pairs: string[] = [];
  q.forEach((v, k) => pairs.push(`${k}=${v}`));
  const check = pairs.sort().join("\n");
  const secret = await hmac(enc.encode("WebAppData"), token);
  if (!same(hex(await hmac(secret, check)), hash)) return null;
  const age = nowSec - Number(q.get("auth_date"));
  if (!(age < MAX_AGE && age > -300)) return null;
  try {
    const user = JSON.parse(q.get("user") ?? "null");
    return Number.isSafeInteger(user?.id) && user.id > 0 ? { id: user.id, language_code: user.language_code } : null;
  } catch {
    return null;
  }
}

/** The webhook's shared secret comes from the token, so there is one secret to set up, not two. */
export async function webhookSecret(token: string): Promise<string> {
  return hex(await hmac(enc.encode(token), "koly-webhook")).slice(0, 48);
}
export const secretMatches = same;

export interface TgResult { ok: boolean; error_code?: number; parameters?: { retry_after?: number; migrate_to_chat_id?: number }; result?: { username?: string; status?: string } }
export async function call(env: Env, method: string, body: unknown): Promise<TgResult> {
  try {
    const r = await fetch(`${env.TELEGRAM_API ?? "https://api.telegram.org"}/bot${env.BOT_TOKEN}/${method}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
    });
    return (await r.json()) as TgResult;
  } catch {
    return { ok: false, error_code: 0 };
  }
}
