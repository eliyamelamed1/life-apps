// ↻ refresh on the Large calendar widget: the intent drops cached tasks and events, then reloads the widgets.
// The "scripting" module only exists on the phone, so this reads the source and runs the intent body with fakes.
import { readFileSync } from "node:fs"
const dir = new URL("..", import.meta.url).pathname
const intents = readFileSync(dir + "app_intents.tsx", "utf8"), widget = readFileSync(dir + "widget.tsx", "utf8")
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }

const m = intents.match(/export const Refresh = AppIntentManager\.register\(\{[\s\S]*?perform: async \(\) => \{([\s\S]*?)\}\s*\}\)/)
ok(!!m, "Refresh intent is registered")
if (m) {
  const calls: string[] = []
  const run = new Function("clearCache", "Widget", m[1])
  run(() => calls.push("clear"), { reloadAll: () => calls.push("reload") })
  ok(calls.join(",") === "clear,reload", "Refresh clears the cache, then reloads (" + calls + ")")
}
ok(/import \{[^}]*\bclearCache\b[^}]*\} from "\.\/lib"/.test(intents), "intents import clearCache from lib")
const head = widget.slice(widget.indexOf("// large: month"))
ok(/navBtn\(1, "›"\)\}\s*\{?\s*<Button[^>]*intent=\{Refresh\(\)\}/.test(head) || /navBtn\(1, "›"\)\}\{refreshBtn\}/.test(head), "↻ sits right after › in the Large header")
ok(/import \{[^}]*\bRefresh\b[^}]*\} from "\.\/app_intents"/.test(widget), "widget imports Refresh")
ok(/\{title\}/.test(head) && /lineLimit=\{1\}>\{title\}/.test(head), "month title keeps one line")
console.log(fails ? "FAILED " + fails : "ALL PASS"); process.exit(fails ? 1 : 0)
