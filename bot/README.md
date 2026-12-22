# Коли Є for Telegram

[@ekoly_bot](https://t.me/ekoly_bot): a mini app with everything the Android app shows, inside Telegram, on any phone or computer.
Schedules, the map of buildings and the texts are the same ones the apps use.

| Part | What it is | Where it runs |
|---|---|---|
| `src/app` | the mini app (Preact, TypeScript) | GitHub Pages, `vkardin.github.io/koly/tg/` |
| `src/server` | notifications, commands, settings between devices | Cloudflare Worker `koly-bot`, free plan |
| `src/shared` | texts, settings and time wording for both | |

The mini app works without the server: only notifications and syncing between devices need it.

## Shared with the apps

- Schedule logic: `desktop/src/core/schedule.ts`
- The map: `web/powermap.js`
- Texts and icons: Android resources, turned into JSON by `scripts/gen.mjs`. Texts only the bot needs are in `src/shared/extra.ts`.

## How notifications work

One Durable Object keeps the settings and plans every change once per region and group. It reads the schedules
every five minutes and wakes itself at the exact minute a warning is due. Mailings go in portions of 40,
which is what the free plan allows in one run, about 25 messages a second.

## Develop

```
npm ci
npm run build   # types and the mini app
npm test        # logic, and the real server in Cloudflare's local runtime
```

## Release

`.github/workflows/bot.yml` does it on every change on `main`. Repository secrets (Settings → Secrets and variables → Actions):

| Secret | What it is |
|---|---|
| `BOT_TOKEN` | the token from @BotFather |
| `CLOUDFLARE_API_TOKEN` | a token from the “Edit Cloudflare Workers” template |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare → Workers & Pages → Account ID |

Until they are set, only the mini app's page is published.
