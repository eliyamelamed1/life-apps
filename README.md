# life-apps

My personal apps, one folder each under `apps/`.

| App | What |
|---|---|
| [`apps/life-dashboard`](apps/life-dashboard) | Life Dashboard (Claude artifact), versions without private data |
| [`apps/life-widgets`](apps/life-widgets) | iPhone widgets (Scripting): Tasks + Calendar |
| [`apps/styler-scorer`](apps/styler-scorer) | Outfit scorer used by the Styler |

## CI

Every push runs `node scripts/privacy-check.mjs` (this repo is public: no emails, ids, tokens, phones or local paths) and every app's tests (`npm test`).
