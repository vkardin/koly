<!-- header:start -->
<p align="center"><img src=".github/assets/banner-en.png" alt="Коли Є: When the power goes off, and when it is back" width="100%"></p>

<p align="center">
<a href="https://vkardin.github.io/koly/#download"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-windows-en.svg" height="46" alt="Windows"></a>
<a href="https://vkardin.github.io/koly/#download"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-android-en.svg" height="46" alt="Android"></a>
<a href="https://vkardin.github.io/koly/#map"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-map-en.svg" height="46" alt="Power map"></a>
<a href="https://vkardin.github.io/koly/"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-site-en.svg" height="46" alt="Website"></a>
</p>

<p align="center">Windows 10 and 11, Android 8 and newer · free · MIT<br>
<b>English</b> · <a href="README.ru.md">Русский</a> · <a href="README.uk.md">Українська</a></p>
<!-- header:end -->

**Koly Ye** (Ukrainian for *"when is there [power]"*) shows when the lights go off and come back for your region and outage group. Pick a region, pick your group, and see the status right now, a countdown to the next change and a 24-hour strip for today and tomorrow. Free, no account, no tracking, works offline.

> [!IMPORTANT]
> Koly Ye is an **unofficial** app. It is not affiliated with DTEK, YASNO, any oblenergo or government body. Schedules come from public sources and may be late or differ from the official ones. The official information is always on your supplier's website.

## Download

- **Windows widget:** [koly-widget-2.1.3-setup.exe](https://github.com/vkardin/koly/releases/download/desktop-v2.1.3/koly-widget-2.1.3-setup.exe), Windows 10 and 11. Installs for the current user, no admin rights needed.
- **Android app:** [koly-2.2.3.apk](https://github.com/vkardin/koly/releases/download/android-v2.2.3/koly-2.2.3.apk), Android 8.0 and newer. The first time, Android asks you to allow installs from your browser or file manager. After that the app updates itself while it is closed; Android asks once to allow it.
- **Telegram bot:** [@ekoly_bot](https://t.me/ekoly_bot), any phone or computer, Mac included. There is no separate iPhone app: use the bot there. The same schedules and map, and the bot writes to you before an outage. Works in group chats too: one for the whole building.

Older versions are in [Releases](https://github.com/vkardin/koly/releases).

The installer is not code-signed yet. If SmartScreen warns you, click **More info → Run anyway**.

## Features

- **Your group by address.** Pick your region and group (`1.1`, `3.2`…), or find your building on the map and the group is filled in for you.
- **Up to 10 places:** home, work, parents, each with its own region and group.
- **A power map down to every building.** From afar each region is coloured by the share of groups with power right now; closer, every town shows the share of its buildings with power; closer still, every building is coloured by its own group. Tap one for its group, what comes next and the strips for today and tomorrow. Search by street and number (Ukrainian or Russian spelling, typos forgiven) or press “Where am I”; the clock button shows any later moment. Is a building's group unknown? Pick it on the spot, the map remembers it and can offer it to everyone. Colour sets: standard, high contrast, colour-blind friendly or your own.
- **Map without internet.** Save your town and the map, buildings and schedules work offline.
- **A short guide** on first launch; open it again any time from settings ("How it works").
- **Checked across sources.** Each schedule is compared with other open sources. When they agree, the app says so; when another source shows other hours, both are shown, each with its source and update time.
- **Status at a glance:** power on, off or maybe off, shown by colour *and* text, with a large countdown to the next change in hours and minutes ("2 h 14 min").
- **Today and tomorrow:** a 24-hour strip labelled with the real switch times, not an even scale.
- **Six widget views:** Strip, Card, Clock, Detailed, Mini and Coming up. The clock shows the time now and when the power goes off and back on. Stay on top of all windows or sit on the desktop under them.
- **Notifications** before an outage and before power returns, when the schedule changes and when tomorrow's schedule is published. Quiet hours at night.
- **Offline:** the last schedule is cached and marked with how old it is.
- **Light and tiny:** Tauri 2 and plain TypeScript, an installer of a couple of megabytes.
- Українська, English, Русский.

## Regions

Every distribution operator publishes schedules in its own way, so regions are added one parser at a time. Live status of each source: [data/SOURCES.md](data/SOURCES.md). Is your region missing or wrong? [Open an issue](https://github.com/vkardin/koly/issues/new/choose).

## How it works

```
oblenergo sites and APIs ──► data/ parsers (GitHub Actions, every 10 min)
                              │  normalize + validate (schema v1)
                              ▼
                 vkardin.github.io/koly/v1/  (static JSON on GitHub Pages)
                              │
                              ▼
                     Windows widget · Android app
```

The apps never call the suppliers' sites. They read only the published JSON:

- [`v1/index.json`](https://vkardin.github.io/koly/v1/index.json): regions, groups, status and update time
- `v1/regions/<id>.json`: outage intervals per group for today and tomorrow, in `Europe/Kyiv` time

A source that fails never overwrites valid data: the last good schedule stays and the region is marked `stale`. The schema lives in [`data/common/models.py`](data/common/models.py).

## Repository

| Folder | What is inside |
|---|---|
| [`data/`](data) | Python parsers that turn public schedules into normalized JSON, with fixtures and tests |
| `desktop/` | Windows widget (Tauri 2, TypeScript) |
| [`bot/`](bot) | Telegram bot and mini app (TypeScript, Cloudflare Workers) |
| [`.github/workflows/`](.github/workflows) | `data.yml` publishes schedules every 10 minutes; `data-tests.yml` runs the parser tests |

## Contributing

Bug reports, wrong schedules and new sources are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md); adding a region is described in [data/SOURCES.md](data/SOURCES.md#adding-a-provider).

## Privacy

Koly Ye has no accounts, no analytics and no ads. The apps only download the public schedule files listed above. The Telegram bot stores your Telegram ID, language, places and settings so it can write to you; “Reset all settings” in the bot deletes them.

## Feedback and support

- Bugs and ideas: [GitHub Issues](https://github.com/vkardin/koly/issues)
- The program is free. If it helps you, you can support it on [Ko-fi](https://ko-fi.com/vkardin) or [Donatello](https://donatello.to/vkardin). A star here helps too.

## License

[MIT](LICENSE) © vkardin

Some schedules are cross-checked against open data: [Svitlobot timetables](https://github.com/Svitlobot-official/timetables) (CC BY 4.0), [outage-data-ua](https://github.com/Baskerville42/outage-data-ua) and [OE_OUTAGE_DATA](https://github.com/yaroslav2901/OE_OUTAGE_DATA).

<!-- project-family:start -->
## More programs

<p><a href="https://vkardin.github.io/video-glow/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-video-glow-en.svg" alt="Video Glow: Soft light around the video, in the colours of the picture"></a><a href="https://vkardin.github.io/leveler/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-leveler-en.svg" alt="Leveler: You hear the dialogue, explosions don’t blast"></a><a href="https://vkardin.github.io/snapt/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-snapt-en.svg" alt="Snapt: A screenshot in one key, arrows right on top"></a><a href="https://vkardin.github.io/video-drift/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-video-drift-en.svg" alt="Video Drift: Video in a small window above everything else"></a><a href="https://vkardin.github.io/porih/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-porih-en.svg" alt="Поріг: A courier’s route right to the door, with the intercom code"></a><a href="https://vkardin.github.io/blackoutmode/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-blackoutmode-en.svg" alt="BlackoutMode: Your laptop lasts until the power is back"></a><a href="https://vkardin.github.io/tukk/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-tukk-en.svg" alt="Tukk: Shake the phone, the flashlight is on"></a><a href="https://vkardin.github.io/klokko/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-klokko-en.svg" alt="Klokko: A calm clock while your phone charges"></a><a href="https://vkardin.github.io/uni-homebot/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-uni-homebot-en.svg" alt="UNI: Your home server answers in Telegram"></a></p>

<p align="center"><a href="https://vkardin.github.io/">All programs</a> · <a href="https://github.com/vkardin">github.com/vkardin</a></p>
<!-- project-family:end -->
