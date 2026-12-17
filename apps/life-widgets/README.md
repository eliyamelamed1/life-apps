# Life Widgets

iPhone Home Screen widgets for the [Scripting](https://scripting.fun) app: Tasks and Calendar, from Notion, Google Calendar and the iPhone Calendar.

## Install

1. In Scripting, import this folder (the import link pins a commit).
2. Run **LifeWidgets** → Setup:
   - **1 · Notion**: paste an internal integration token, and share your Tasks database with that integration. The widget finds the database by name.
   - **2 · Google Calendar**: paste your calendar's "Secret address in iCal format". It stays in the phone's Keychain.
   - **3 · iPhone Calendar**: allow access (holidays and repeating events).
3. Add a Scripting widget → Script `LifeWidgets`, Parameter `tasks` or `calendar`.

Widgets refresh on their own when iOS allows (about every 15 to 30 minutes). On the Large calendar, tap **↻** (next to ‹ ›) to read Notion and Google again right away.

No tokens, ids or addresses live in this code.

## Tests

```bash
node --experimental-strip-types tests/test.ts
node --experimental-strip-types tests/test_review1.ts
node --experimental-strip-types tests/test_refresh.ts
```
