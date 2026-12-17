# Life Widgets

iPhone Home Screen widgets for the [Scripting](https://scripting.fun) app: Tasks and Calendar (from Notion, Google Calendar and the iPhone Calendar), and the Styler outfit picker.

## Install

1. In Scripting, import this folder (the import link pins a commit).
2. Run **LifeWidgets** → Setup:
   - **1 · Notion**: paste an internal integration token, and share your Tasks database with that integration. The widget finds the database by name.
   - **2 · Google Calendar**: paste your calendar's "Secret address in iCal format". It stays in the phone's Keychain.
   - **3 · iPhone Calendar**: allow access (holidays and repeating events).
   - **5 · Styler**: paste the Styler key once (or open the key link). It unpacks the clothes photos on the phone.
3. Add a Scripting widget → Script `LifeWidgets`, Parameter `tasks`, `calendar` or `styler` (large).

Widgets refresh on their own when iOS allows (about every 15 to 30 minutes). On the Large calendar, tap **↻** (next to ‹ ›) to read Notion and Google again right away.

No tokens, ids or addresses live in this code.

## Styler widget

Large widget, same look as the Life Dashboard Styler: the figure with ☆ (favorite), ⟲ (basic outfit), 🎲 (a random green look), 👎 👍; tabs 👕 🧥 👖 👟 🕶️ and a 3×3 grid. Tap a tile = wear it; tap a worn jacket or extra again = take it off; tap the worn J&J tee again = next color. Looks are scored by the shared [styler-scorer](../styler-scorer) (`styler_scorer.ts` is an exact copy; `tools/sync_scorer.ts` refreshes it).

The photos are personal, so this public repo holds them only encrypted (`styler_assets.ts`, SHA-256 counter-mode stream with a key check). The key never enters the repo. To update the photos: `python3 tools/prep_styler_images.py <src> <out>` then `node --experimental-strip-types tools/build_styler_pack.ts <out> <key_file>`.

## Tests

```bash
node --experimental-strip-types tests/test.ts
node --experimental-strip-types tests/test_review1.ts
node --experimental-strip-types tests/test_refresh.ts
node --experimental-strip-types tests/test_styler.ts
```
