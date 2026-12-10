// Koly Ye: "wrong group" reports from the apps and the website, turned into GitHub issues.
// Runs as a Cloudflare Worker. The GitHub token lives only here (secret GITHUB_TOKEN, a
// fine-grained token with Issues: read and write on vkardin/koly), never in the apps.
//
// POST /report  {"address": "...", "region": "dnipropetrovsk", "shown": "4.1", "actual": "8.1",
//                "comment": "...", "lon": 33.38, "lat": 47.91, "app": "android 1.8.4"}

const REPO = 'vkardin/koly';
const LABEL = 'wrong-group';
const MAX_PER_IP_PER_HOUR = 10;
const recent = new Map(); // ip -> [timestamps]; per worker instance, enough against floods

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>`]/g, ' ').trim().slice(0, n);

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/report') return reply(404, { ok: false });

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const now = Date.now();
    const times = (recent.get(ip) || []).filter((t) => now - t < 3600_000);
    if (times.length >= MAX_PER_IP_PER_HOUR) return reply(429, { ok: false, error: 'too many reports' });

    let data;
    try {
      if ((request.headers.get('Content-Length') | 0) > 4000) throw new Error('too big');
      data = await request.json();
    } catch {
      return reply(400, { ok: false, error: 'bad request' });
    }
    const address = clean(data.address, 160);
    const region = clean(data.region, 40);
    const shown = clean(data.shown, 20);
    const actual = clean(data.actual, 20);
    const comment = clean(data.comment, 600);
    const app = clean(data.app, 40);
    const lon = Number(data.lon), lat = Number(data.lat);
    if (!address || !region || (!actual && !comment)) return reply(400, { ok: false, error: 'address, region and the right group or a comment are needed' });

    const where = Number.isFinite(lon) && Number.isFinite(lat)
      ? `[${lat.toFixed(5)}, ${lon.toFixed(5)}](https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lon.toFixed(5)}#map=19/${lat.toFixed(5)}/${lon.toFixed(5)})`
      : '—';
    const body = [
      `**Address:** ${address}`,
      `**Region:** ${region}`,
      `**Shown group:** ${shown || 'unknown'}`,
      `**Right group:** ${actual || '—'}`,
      `**Where:** ${where}`,
      comment ? `\n> ${comment.replace(/\n/g, '\n> ')}` : '',
      `\n<sub>Sent from ${app || 'unknown app'}</sub>`,
    ].join('\n');

    const gh = await fetch(`https://api.github.com/repos/${REPO}/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'koly-reports',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title: `Wrong group: ${address}`, body, labels: [LABEL] }),
    });
    if (!gh.ok) return reply(502, { ok: false, error: 'could not save the report' });
    times.push(now);
    recent.set(ip, times);
    const issue = await gh.json();
    return reply(200, { ok: true, number: issue.number });
  },
};
