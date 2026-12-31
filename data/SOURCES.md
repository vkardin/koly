# Data sources

Schedules come from public pages and APIs of the distribution system operators.
Clients never call these sources directly; they read only the published JSON.

Status legend: **done** — automatic parser; **manual** — no usable automatic source, a schedule can be
entered by hand in `manual/<region_id>.json` (see [manual/README.md](manual/README.md));
**todo** — source not found or not machine-readable yet; **none** — the operator publishes no schedule a polite client can read.

Some regions are read through the open library `ukraine-energy-monitor` (MIT, pinned to a commit in `requirements.txt`) and open mirrors on GitHub (`providers/uamonitor.py`, `providers/_mirror.py`). A mirror is someone else's copy: it is used only where the operator's own source cannot be read and is checked for freshness.

Sources behind bot challenges or answering 403 to non-browser clients are not worked around:
the project respects the sources' access rules. Such regions use manual files or wait for an open source.

Every region is also read from the other sources listed for it (another parser of the operator's data, open mirrors) and compared group by group. The result is published in the region file as `checks`: `same`, `different` (with the other source's hours), `older` (the other source has not caught up with the main one) or `failed`. If the main source fails, the first other source that works is published instead.

The CEK part of Dnipropetrovsk is published as its own region, `dnipropetrovsk-cek` (index field `area: "dnipropetrovsk"`).

Last checked: 2026-11-26.

| Region (id) | Provider | URL | Format | Parser | Notes |
|---|---|---|---|---|---|
| Kyiv city (`kyiv-city`) | DTEK KEM (`dtek-kem`) | https://app.yasno.ua/api/blackout-service/public/shutdowns/regions/25/dsos/902/planned-outages | API (JSON) | done | dtek-kem.com.ua itself is behind a bot challenge; the public YASNO API serves the same groups (`1.1` … `60.1`). |
| Dnipropetrovsk (`dnipropetrovsk`) | DTEK DnEM (`dtek-dnem`) | https://app.yasno.ua/api/blackout-service/public/shutdowns/regions/3/dsos/301/planned-outages | API (JSON) | done | The CEK part of the region is published separately (next row). When YASNO reports emergency outages without hours, `manual/dnipropetrovsk.json` (made from the DTEK site with `tools/manual_from_dtek.py`) is used if it is current. |
| Dnipropetrovsk, CEK (`dnipropetrovsk-cek`) | CEK (`cek`) | https://cek.dp.ua | API (JSON) | done | library [ukraine-energy-monitor](https://github.com/fastiuk/ukraine-energy-monitor): YASNO `dsos/303`, then the DTEK page and the mirror. |
| Odesa (`odesa`) | DTEK OEM (`dtek-oem`) | https://www.dtek-oem.com.ua/ua/shutdowns | JSON in page (`DisconSchedule.fact`) | done | Sometimes answers with a bot challenge; the region then stays `stale` until the next good answer. |
| Lviv (`lviv`) | Lvivoblenergo (`lvivoblenergo`) | https://api.loe.lviv.ua/api/menus?page=1&type=photo-grafic | API (JSON with HTML text) | done | Response is about 2 MB, fetched at most every 30 min. No item for today means schedules are not applied (`no_schedules`). |
| Khmelnytskyi (`khmelnytskyi`) | Khmelnytskoblenergo (`khmelnytskoblenergo`) | https://hoe.com.ua/page/pogodinni-vidkljuchennja | HTML text | done | "Підчерга 1.1 – 00:00-04:00; …". No timestamp at the source. When the source fails or does not answer GitHub's servers, the mirror [OE_OUTAGE_DATA](https://github.com/yaroslav2901/OE_OUTAGE_DATA) is used. |
| Zaporizhzhia (`zaporizhzhia`) | Zaporizhzhiaoblenergo (`zaporizhzhiaoblenergo`) | https://www.zoe.com.ua/outage/ | HTML news posts | done | Newest post per date wins, including "ОНОВЛЕНО ГПВ" updates. Hours already include 30 min for switching. When the source fails or does not answer GitHub's servers, the mirror [OE_OUTAGE_DATA](https://github.com/yaroslav2901/OE_OUTAGE_DATA) is used. |
| Zhytomyr (`zhytomyr`) | Zhytomyroblenergo (`zhytomyroblenergo`) | https://www.ztoe.com.ua/unhooking-search.php | HTML table (half-hour cells, windows-1251) | done | Red cells mean no power. |
| Rivne (`rivne`) | Rivneoblenergo (`rivneoblenergo`) | https://www.roe.vsei.ua/disconnections | HTML table | done | Cells say "Очікується" until hours are published; the region appears after the first published day. |
| Cherkasy (`cherkasy`) | Cherkasyoblenergo (`cherkasyoblenergo`) | https://www.cherkasyoblenergo.com/ | HTML news posts | done | Home page lists posts; the newest post per date is fetched (at most 3 requests). |
| Mykolaiv (`mykolaiv`) | Mykolaivoblenergo (`mykolaivoblenergo`) | https://off.energy.mk.ua/api/v2/schedule/active | API (JSON) | done | Half-hour slots, `OFF` and `PROBABLY_OFF`. |
| Chernivtsi (`chernivtsi`) | Chernivtsioblenergo (`chernivtsioblenergo`) | https://oblenergo.cv.ua/shutdowns/ | HTML grid (half-hour cells) | done | Rows `inf1`…`inf12`, letters з (on) / в (off) / мз (maybe powered, published as `maybe`). Answers 403 to GitHub's servers (2026-11-16) and no mirror carries it: the region is published only when the site lets the run in. |
| Kyiv region (`kyiv`) | DTEK KREM (`dtek-krem`) | https://www.dtek-krem.com.ua/ua/shutdowns | Mirror (JSON) | done | The site is behind a bot challenge, so the open mirror [outage-data-ua](https://github.com/Baskerville42/outage-data-ua) (MIT) is read; it must have a day for today or have changed within 3 hours (its `lastUpdated` moves only with the schedule). |
| Donetsk (`donetsk`) | DTEK DEM | https://www.dtek-dem.com.ua/ua/shutdowns | — | none | No schedule published since 12.2024. |
| Vinnytsia (`vinnytsia`) | Vinnytsiaoblenergo | https://disconnection.voe.com.ua/ | Mirror (JSON per group) | done | The operator's own site is behind a Cloudflare challenge, so the schedule is read from [Svitlobot timetables](https://github.com/Svitlobot-official/timetables) (CC BY 4.0), which carries it. No second source to check against. |
| Ternopil (`ternopil`) | Ternopiloblenergo (`ternopiloblenergo`) | https://poweron.toe.com.ua | Mirror (JSON) | done | The operator gives hours only by address, so the mirror [OE_OUTAGE_DATA](https://github.com/yaroslav2901/OE_OUTAGE_DATA) is read. |
| Kirovohrad (`kirovohrad`) | Kirovohradoblenergo (`kirovohradoblenergo`) | https://kiroe.com.ua/electricity-blackout | Text posts in the operator's official Telegram channels | done | library [ukraine-energy-monitor](https://github.com/fastiuk/ukraine-energy-monitor) (public preview `t.me/s/SvitloKropyvnytskyiMisto`). The site's own data is behind a bot challenge. |
| Ivano-Frankivsk (`ivano-frankivsk`) | Prykarpattiaoblenergo (`prykarpattiaoblenergo`) | https://svitlo.oe.if.ua | API (JSON per queue) | done | library [ukraine-energy-monitor](https://github.com/fastiuk/ukraine-energy-monitor), then mirror [OE_OUTAGE_DATA](https://github.com/yaroslav2901/OE_OUTAGE_DATA). |
| Poltava (`poltava`) | Poltavaoblenergo (`poltavaoblenergo`) | https://www.poe.pl.ua/disconnection/power-outages/ | HTML table (half-hour cells) | done | library [ukraine-energy-monitor](https://github.com/fastiuk/ukraine-energy-monitor); the site does not answer GitHub's servers, then the mirror [OE_OUTAGE_DATA](https://github.com/yaroslav2901/OE_OUTAGE_DATA) is used. |
| Kharkiv (`kharkiv`) | Kharkivoblenergo (`kharkivoblenergo`) | https://oblenergo.kharkiv.ua/uk/media_centre/news | RSS with full text | done | library [ukraine-energy-monitor](https://github.com/fastiuk/ukraine-energy-monitor); the site does not answer GitHub's servers, then the mirror [OE_OUTAGE_DATA](https://github.com/yaroslav2901/OE_OUTAGE_DATA) is used. |
| Volyn (`volyn`) | Volynoblenergo (`volynoblenergo`) | https://energy.volyn.ua/ | Picture (PNG grid) from the operator's API | done | Read by the library [ukraine-energy-monitor](https://github.com/fastiuk/ukraine-energy-monitor). |
| Zakarpattia (`zakarpattia`) | Zakarpattiaoblenergo (`zakarpattiaoblenergo`) | https://zakarpat.energy/customers/break-in-electricity-supply/schedule/ | Operator's API | done | library [ukraine-energy-monitor](https://github.com/fastiuk/ukraine-energy-monitor), then mirror [OE_OUTAGE_DATA](https://github.com/yaroslav2901/OE_OUTAGE_DATA). No picture published means schedules are not applied (`no_schedules`). |
| Sumy (`sumy`) | Sumyoblenergo (`sumyoblenergo`) | https://www.soe.com.ua/consumers/shutdowns | Picture in the operator's news | done | library [ukraine-energy-monitor](https://github.com/fastiuk/ukraine-energy-monitor) reads the table from the picture and checks it against itself; a day with unread hours is not published. The narrow picture (at most one outage per queue) is read with `providers/_sumy.py`. |
| Kherson (`kherson`) | Khersonoblenergo | https://www.ksoe.com.ua/ | — | none | Schedules only in the personal cabinet. |
| Chernihiv (`chernihiv`) | Chernihivoblenergo (`chernihivoblenergo`) | https://chernihivoblenergo.com.ua/blackouts | Mirror (JSON) | done | The operator publishes hours only as a picture (its API is behind Turnstile), so the mirror [OE_OUTAGE_DATA](https://github.com/yaroslav2901/OE_OUTAGE_DATA) is read. |

## Adding a provider

1. Save a real response to `tests/fixtures/<provider_module>.<ext>`.
2. Write `providers/<provider_module>.py` with `id`, `region_ids`, `source_url` and `fetch()`.
   Put parsing in a pure function that takes the raw response (and today's date), so it can be tested.
3. Raise `ProviderError` on anything unexpected (unknown values, empty data) and `NotPublished` when the
   source works but has nothing for today. The pipeline then keeps the last valid data and marks the
   region `stale` instead of publishing a wrong schedule.
4. Register it in `providers/__init__.py` and add tests. Remove the manual file for that region, if any.

## Monitoring

`monitor.py` runs after every data run. When a region stays `stale` for more than 6 hours
(`KOLY_STALE_ALERT_HOURS`), it opens an issue labelled `data-alert` and closes it when the region
recovers. A failed workflow run opens a separate issue that closes after the next successful run.

When the operator's notice says that schedules do not apply in the whole region, no hours are
published from any source (`common/notices.py`): the apps show the notice, and no issue is opened.

## Being polite to sources

- One request per provider every 10 minutes (the workflow schedule), retries only on errors;
  heavy responses less often (`min_interval`).
- User-Agent `KolyYe/<version> (+https://vkardin.github.io)`.
- Published files change only when the schedule changes, so clients can use ETag caching.

## House map

`houses/` builds the house layer of the map (`v1/houses/`), run by `.github/workflows/houses.yml`:

1. `houses/osm.py`: every building with a street and number from the OpenStreetMap extract of Ukraine (Geofabrik), with its settlement (`addr:city`, else the settlement area it is in, else a clearly nearest settlement point), and the streets around them. Temporarily occupied territory is left out.
2. `houses/crawl.py`: the group of each address from the operators' own address directories, those they offer on their sites for "find your group by address". Every answer is cached on the `houses-cache` branch and looked up again after about two and a half months. An address gets a group only when its settlement, street and number match without doubt (`houses/match.py`).
   - `houses/bystreet.py`, a whole street in one request: the DTEK sites (Kyiv city, Kyiv region, Dnipropetrovsk with CEK, Odesa), Lviv, Ternopil, Zakarpattia; Ivano-Frankivsk address by address.
   - through `ukraine-energy-monitor`, step by step: Khmelnytskyi, Mykolaiv and Poltava. Poltava never answers GitHub's servers: `tools/server-collect.sh` reads it from a home server in Ukraine (`tools/collect-addresses.ps1` on Windows). Zhytomyr is paused since December 2026: its site stopped listing settlements to our named client, and we do not pose as a browser. The groups collected before stay.
   - The DTEK sites stop answering after about fifty requests in a row. That is respected: `houses-dtek.yml` asks once in a minute and a half, the streets that add the most buildings first, and a run ends at the first refusal. Checked 2026-12-21.
3. `houses/tiles.py`: tiles of about 11 km with the buildings, their groups and the streets, and the list of towns with how many buildings are in each group. A building whose neighbours all share one group gets it too, marked as inferred.

Regions without an open address directory (Kharkiv, Chernihiv, Cherkasy, Chernivtsi, Kirovohrad, Rivne, Sumy, Vinnytsia, Volyn, Zaporizhzhia) still show their buildings: people can pick the group themselves, and while no group of the region is off the map says "power on". Donetsk and Kherson regions and the south of Zaporizhzhia region are left out: no schedule is published and most of them is occupied.

Map data © OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/); the published house tiles are under the same licence.

## Emergency outages without hours

Operators go on changing the hours on their pages during an emergency. Hours another source updated after the emergency began are published as `days`, with the emergency mark kept: "the schedule may not apply" does not cancel them.

Only when there are no such hours, or the operator says that schedules do not apply, `days` stays empty. The last known hours are then published apart, as `before` (updated at `beforeAt`): from what was published here, or a later version from another source. Apps show it only as something to go by, never as the current state. After midnight, until some source has hours for the new day, yesterday's stand in for them; `beforeFrom` then holds yesterday's date and the apps say whose hours these are.

## What is never published

- A day without hours in place of an unknown one: when the page moves on to tomorrow, today stays as last published; "no schedules" is never marked `stale`, and lists no empty tomorrow.
- An earlier version in place of a later one, when a stand-in source is used.
- `stale` after one missed reading: only after 100 minutes without a good one.

## Extra checks: Svitlobot

For most regions the [Svitlobot timetables](https://github.com/Svitlobot-official/timetables) (CC BY 4.0, one file per group and week) are one more independent source in `checks`. Only the hours are compared with the main source, not whether an interval is an outage or a possible outage, because Svitlobot does not make that distinction. A day it has not published (`outages: null`) counts as "not published", not as "no outages".
