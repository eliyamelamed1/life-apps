# Life Dashboard

The Life Dashboard pages (Home, Progress, Finance, Travel, Styler and the iPhone widget previews) in the shared design language, as one Vite + React project, for phone and computer.

**All data here is made up**: tasks, events, goals, hours, money, trips and clothes (`src/data/`). The clothes pictures are the drawings of the Onlook design project (`../../onlook/public`, used as this app's public folder), so no picture is kept twice.

```bash
npm install
npm run dev      # or: npm run build
```

| Address | What |
| --- | --- |
| `#/` | Home: calendar, day and tasks |
| `#/progress` `#/finance` `#/travel` `#/styler` | The pages |
| `#/widgets` | The iPhone widgets |
| `#/all` | Every page side by side, phone and computer |

## Live data (optional)

Inside a Claude artifact the pages can read Notion and Google Calendar (`src/live/`). The ids are private, so they are not in this repo: put them in a local `.env` (never committed, see `src/live/config.ts` for the names). Without them every page shows the demo data.

## Where things are

| What | Where |
| --- | --- |
| Home | `src/dashboard/*.tsx`, look in `dashboard.css` |
| Progress, Finance, Travel, Styler | `src/pages/<page>/<page>.js`, look in `<page>.css` |
| Shared design language | `src/ds/ds.css`; dark theme `src/ds/dark.css` (built by `tools/gen_dark.py`) and `dark-extra.css` |
| Widgets (previews) | `src/widgets/*.tsx`; the real widgets are in [`../life-widgets`](../life-widgets) |
| Made-up data | `src/data/demo.ts` (Home, widgets) and `src/data/pages/*.ts` |
