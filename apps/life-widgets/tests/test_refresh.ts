// ↻ on the Home widget: where it stands, and that both large widgets have it. What it does is tested in test_home.ts (H18).
import { readFileSync } from "node:fs"
const src = (f: string) => readFileSync(new URL("../" + f, import.meta.url), "utf8"), intents = src("app_intents.tsx"), home = src("home_widget.tsx"), widget = src("widget.tsx")
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }
ok(/export const Refresh = AppIntentManager\.register\(/.test(intents), "Refresh intent is registered")
const head = home.slice(home.indexOf("function Head("), home.indexOf("function Mark("))
ok(/\{away \? [\s\S]*?\}\n\s*<Button[^>]*intent=\{Refresh\(\)\}>.*arrow\.clockwise/.test(head) && !/Refresh/.test(home.slice(home.indexOf("function Square("), home.indexOf("const HEAD"))), "↻ stands beside ＋ on every day; today's square only opens today")
ok(/fontWeight="semibold"[^>]*lineLimit=\{1\}>\{title\}/.test(head), "month title keeps one line")
ok(/const isHome = isCal && large/.test(widget) && /\/cal\|home\|month\/i/.test(widget), "Parameter calendar and home open the same large widget")
console.log(fails ? "FAILED " + fails : "ALL PASS"); process.exit(fails ? 1 : 0)
