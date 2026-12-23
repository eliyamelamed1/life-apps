# Life Dashboard, design project

The Life Dashboard and its iPhone widgets as one React project, for designing in Onlook: Home, Progress, Finance, Travel, Styler and the widgets, for phone and computer.
All data is made up: tasks, goals, money, trips and clothes. Nothing connects to Notion, Google Calendar or any other account.

## Open it in Onlook

1. Install [Node.js](https://nodejs.org) 22.12 or newer, and on Windows also [Git](https://git-scm.com/downloads/win).
2. In Onlook: **Add codebase** → **From a folder** → pick this folder (`onlook`, not the whole repo) → **Use this folder**.
3. Onlook installs the packages and starts the app.

Without Onlook: `npm install`, then `npm run dev`.

## Screens

| Address | What |
| --- | --- |
| `/` | Home: calendar, day and tasks |
| `/progress` `/finance` `/travel` `/styler` | The new pages |
| `/widgets` | The iPhone widgets |
| `/all` | Every page side by side, phone and computer |
| `/all?page=progress` | Every design example of one page (also `finance`, `travel`, `styler`) |

The phone version is the same address in a narrow frame (402 × 874 is an iPhone 17).

**Design examples:** the ⚙ button at the top opens the list. ★ is the recommended one, and the one shown at first.
The pick goes into the address, so a frame can stay on one example: `/progress?ph=B`, `/finance?ph=C`, `/styler?s1=A`. Add `bare` to hide ⚙: `/progress?ph=B&bare`.

## Where things are

| What | Where |
| --- | --- |
| Home | `src/dashboard/*.tsx`, look in `dashboard.css` |
| Progress, Finance, Travel, Styler | `src/pages/<page>/<page>.js`, look in `<page>.css` |
| List of examples of a page | `options`, at the end of `src/pages/<page>/<page>.js` |
| Widgets | `src/widgets/*.tsx`, look in `widgets.css` |
| Made-up data | `src/data/demo.ts` (Home, widgets) and `src/data/pages/*.ts` |
| Clothes pictures (drawings) | `public/styler/` |
| ⚙ and `/all` | `src/design/`, tools only, not part of the design |

## Good to know

- **Home:** same markup, class names and CSS as the live page, so a change can be copied back as is.
- **The four pages:** the code of the design plan. They build HTML from text inside a `.js` file and not with JSX, so a layout change is an edit in that file. Colors, sizes and spacing are plain CSS.
- **Widgets:** a visual copy. iPhone widgets run only on iOS, so a change here has to be rewritten in `apps/life-widgets`.
