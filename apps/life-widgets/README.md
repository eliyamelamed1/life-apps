# Life Widgets

iPhone Home Screen widgets for the [Scripting](https://scripting.fun) app: Tasks and Calendar (from Notion, Google Calendar and the iPhone Calendar), and the Styler outfit picker.

## Install

1. Already installed? Run **LifeWidgets** → **Check for updates**. Don't import it again: an import makes a second script with nothing saved in it. First time: open `LifeWidgets.scripting` in Scripting.
2. Run **LifeWidgets** → Setup:
   - **Notion**: paste an internal integration token, and share your Tasks database with that integration. The widget finds the database by name.
   - **Google Calendar**: paste your calendar's "Secret address in iCal format". It stays in the phone's Keychain.
   - **iPhone Calendar**: allow access (holidays and repeating events).
   - **Styler**: paste the Styler key once (or open the key link). It unpacks the clothes photos on the phone.
3. Add a **large** Scripting widget → Script `LifeWidgets`, Parameter `home` (or `calendar`, the same large widget), `tasks` or `styler`.

Widgets refresh on their own when iOS allows (about every 15 to 30 minutes). On the Home widget, tap **↻** (beside ＋): ticked tasks leave the list and Notion and Google are read again right away.

Holidays come from the iPhone's holiday calendar; only Jewish and Israeli days show (`notOurs` in `lib.ts`).

No tokens, ids or addresses live in this code.

## Updates

Secrets belong to the installed script, so an update replaces the code inside it and never makes a new script. Don't delete **LifeWidgets**: that deletes what was saved in it.

- **By itself**: `remoteResource` in `script.json` points at `LifeWidgets.scripting` on `master`, every 6 hours, when automatic updates are on in Scripting's settings.
- **By hand**: Setup → **Check for updates** reads `release.json`, downloads only the changed files, backs up the old ones and puts them back if anything fails (`update_lib.ts`).
- **From 1.5 or older**: `tools/updater` is a one-time script that does the same to the installed copy.

New version: raise `version` in `script.json`, run `node --experimental-strip-types tools/pack.mjs <out>`, `npm test`, (add `--unpushed` when the updater goes out before the push), then commit the code, `release.json` and `LifeWidgets.scripting` together.

## Home widget

Large widget, same look as the Life Dashboard Home: the month, and the picked day's list under it. Beside a date, a blue box counts open tasks; on today a red box counts everything overdue, and days that are over have none (overdue rows show how late, "3d"); the first event is under it, then "+N" more. Tap a day = its list; tap its box = done (a tap on the name does nothing; it stays a minute with Undo); "N more" = the next items (the day's other events first), Back = one page back; "Done today · N" = what was finished today (Status Done and edited today), its box opens a task again, it closes by itself after two minutes; ＋ = add a task to the picked day. The list has the dashboard's groups (Events, Overdue, Tasks): every group that has something shows its header, always, on every page; a tap on it closes or opens the group (it stays so after a refresh), and today's tasks always get rows beside the overdue ones. Smaller sizes show the week or the next event. The logic is in `home_lib.ts`, the drawing in `home_widget.tsx`.

## Dark mode

Every colour is a pair, `two(light, dark)` in `lib.ts`, so iPhone picks by its own setting with no reload. `N` holds the dashboard's dark colours. Tasks, Calendar and Styler are dark in light mode too, in their own colours; in dark mode they use the same ones as Home. The line through a finished task takes one plain colour (Scripting has no pair for it). `tests/test_dark.ts` checks every widget, size and state: both colours there, light as it was, words at least 4.5:1 in dark.

## Styler widget

Large widget, same look as the Life Dashboard Styler: the figure with ☆ (favorite), ⟲ (basic outfit), 🎲 (a random green look), 👎 👍; tabs 👕 🎽 (tank tops, worn in the shirt's place) 🧥 👖 👟 🕶️ and a 3×3 grid. Tap a tile = wear it; tap a worn jacket or extra again = take it off; tap the worn J&J tee again = next color. Looks are scored by the shared [styler-scorer](../styler-scorer) (`styler_scorer.ts` is an exact copy; `tools/sync_scorer.ts` refreshes it).

The photos are personal, so this public repo holds them only encrypted (`styler_assets.ts`, SHA-256 counter-mode stream with a key check). The key never enters the repo. To update the photos: `python3 tools/prep_styler_images.py <src> <out>` then `node --experimental-strip-types tools/build_styler_pack.ts <out> <key_file>`.

## Tests

```bash
npm test
```
