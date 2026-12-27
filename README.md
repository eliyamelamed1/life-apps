# life-apps

My personal apps, one folder each under `apps/`. `onlook/` stands on its own, with its own `npm install`.

| App | What |
|---|---|
| [`apps/life-dashboard`](apps/life-dashboard) | Life Dashboard (Claude artifact), versions without private data |
| [`apps/life-widgets`](apps/life-widgets) | iPhone widgets (Scripting): Tasks + Calendar |
| [`onlook`](onlook) | Design project for Onlook: all pages and widgets in React, made-up data |
| [`apps/styler-scorer`](apps/styler-scorer) | Outfit scorer used by the Styler |

## Branches

**`master` is always the latest**, and LifeWidgets looks for its updates there (from 1.12.1 on).

## CI

Every push runs `node scripts/privacy-check.mjs` (this repo is public: no emails, ids, tokens, phones or local paths) and every app's tests (`npm test`).
