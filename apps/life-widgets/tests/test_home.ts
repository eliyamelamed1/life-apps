// The big "home" widget: boxes beside the date, event lines, the day list and its pages, and how the month shares its space. Made-up data.
process.env.TZ = "Asia/Jerusalem"
import { register } from "node:module"
import { readFileSync, writeFileSync, rmSync } from "node:fs"
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n) { if (s === "scripting") return { url: "data:text/javascript,export const AppIntentProtocol={},Widget={reloadAll(){}},AppIntentManager={register:o=>o.perform}", shortCircuit: true }; try { return await n(s, c) } catch (e) { if (s.startsWith("./")) return n(s + ".ts", c); throw e } }`))
const store: Record<string, any> = {}
;(globalThis as any).Storage = { get: (k: string) => store[k] ?? null, set: (k: string, v: any) => { store[k] = v }, remove: (k: string) => { delete store[k] } }
;(globalThis as any).Keychain = { get: (k: string) => k === "notion_token" ? "x" : null }
const RD = Date; let NOW = "2027-03-19T12:00:00+02:00"
;(globalThis as any).Date = class extends RD { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(NOW) } static now() { return new RD(NOW).getTime() } }
const H = await import("../home_lib.ts")
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }
const eq = (a: any, b: any, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`)
const T = "2027-03-19"; let id = 0
const t = (due: string | null, o: any = {}) => ({ id: "t" + ++id, n: "task " + id, due, tm: null, tp: "Home", myDay: false, done: false, ...o })
const e = (day: string, tm: string, title: string, hol = false) => ({ day, tm, title, hol, ic: "●" })
const many = (n: number, f: (i: number) => any) => Array.from({ length: n }, (_, i) => f(i))

// H1 boxes: a past day only red, a coming day only blue, today both; ticked tasks don't count
const rows = [t("2027-03-17"), t("2027-03-17"), t("2027-03-18"), t(T), t(T, { done: true }), t("2027-03-22"), t(null, { myDay: true })]
eq(H.marksOn(rows, "2027-03-17"), [{ n: 2, red: true }], "H1 past day: red 2")
eq(H.marksOn(rows, "2027-03-22"), [{ n: 1, red: false }], "H1 coming day: blue 1")
eq(H.marksOn(rows, T), [{ n: 2, red: false }, { n: 3, red: true }], "H1 today: blue 2 (one is My Day), red 3")
eq(H.marksOn(rows, "2027-03-25"), [], "H1 empty day: no box")
eq(H.marksOn([t("2027-03-18", { done: true })], T), [], "H1 a ticked late task leaves no box")
// H2 event lines: 1 = name, 2 = both names, 6 = first name and +5; one line = name and the rest; holidays are not names
const day = "2027-03-23", six = many(6, i => e(day, `1${i}:00`, "Event " + i))
eq(H.chipsOn(six.slice(0, 1), day, 2), { names: ["Event 0"], rest: 0 }, "H2 one event")
eq(H.chipsOn(six.slice(0, 2), day, 2), { names: ["Event 0", "Event 1"], rest: 0 }, "H2 two events")
eq(H.chipsOn(six, day, 2), { names: ["Event 0"], rest: 5 }, "H2 six events")
eq(H.chipsOn(six.slice(0, 2), day, 1), { names: ["Event 0"], rest: 1 }, "H2 two events, one line")
eq(H.chipsOn(six, day, 0), { names: [], rest: 0 }, "H2 no line")
eq(H.chipsOn([e(day, "", "Spring Day", true)], day, 2), { names: [], rest: 0 }, "H2 holiday is not a name")
// H3 list order: overdue (newest first), holiday, events, tasks; other days have no overdue
const d = { evs: [e(T, "09:30", "Gym"), e(T, "", "Spring Day", true)], rows }
eq(H.pick(d, T).map(x => x.e?.title ?? x.t!.due), ["2027-03-18", "2027-03-17", "2027-03-17", "Spring Day", "Gym", T, T, null], "H3 today's order")
eq(H.pick(d, "2027-03-17").length, 2, "H3 a past day lists its own two")
// H4 pages: every item once, in 1 page or many, for 0 to 40 items of each kind
let bad = 0
for (const a of [0, 1, 3, 12]) for (const b of [0, 1, 6, 20]) for (const c of [0, 1, 5, 40]) for (const per of [1, 2, 4, 5]) {
  const x = { evs: many(a, i => e(T, "10:00", "e" + i)), rows: [...many(b, () => t("2027-03-10")), ...many(c, () => t(T))] }
  const ps = H.pages(x, T, per), ids = ps.flat().map(y => y.t?.id ?? y.e)
  if (ids.length !== a + b + c || new Set(ids).size !== ids.length || ps.some(p => p.length > per)) bad++
}
eq(bad, 0, "H4 pages lose or repeat nothing (256 mixes)")
{ const x = { evs: many(6, i => e(T, `1${i}:00`, "e" + i)), rows: [...many(8, () => t("2027-03-10")), ...many(8, () => t(T))] }, ps = H.pages(x, T, 4).map(p => p.map(y => y.e ? "e" : H.isLate(y.t!) ? "L" : "t").join(""))
  eq(ps, ["Leet", "eeee", "LLLL", "LLLt", "tttt", "tt"], "H4 one tap shows the day's other events, then overdue, then tasks") }
eq(H.share(4, 6, 3, 1), [2, 1, 1], "H4 a full day still shows events, late and today's task")
// H5 the month: 5 or 6 weeks, Sunday first, every day once
for (const [off, w] of [[0, 5], [2, 6], [-1, 5], [-13, 4]] as const) { const g = H.monthGrid(off), all = g.weeks.flat().filter(Boolean); ok(g.weeks.length === w && all.length === g.days && all.every((k, i) => k === `${g.first.slice(0, 8)}${String(i + 1).padStart(2, "0")}`), `H5 ${g.title}: ${g.weeks.length} weeks, ${all.length} days`) }
// H6 space: weeks that are over show dates only; the list always gets what it needs, in any month, on any day, however busy
const SPACE = 342 - 48 - 8, full = (g: any) => g.weeks.flat().filter(Boolean).flatMap((k: string) => many(3, i => e(k, "10:00", "e" + i)))
let low = 999
for (const now of ["2027-03-01", "2027-03-19", "2027-03-31", "2027-05-01", "2027-05-31", "2028-02-29"]) { NOW = now + "T12:00:00+02:00"
  for (const off of [-1, 0, 1, 2]) { const g = H.monthGrid(off), sel = off ? g.first : now, p = H.weekPlan(g.weeks, full(g), sel, SPACE, 102); low = Math.min(low, SPACE - p.used)
    if (p.lines[g.weeks.findIndex(w => w.includes(sel))] < 1) bad++ } }
ok(low >= 102, `H6 busiest months leave ${low} pt for the list (102 needed)`); eq(bad, 0, "H6 the picked day's week keeps its event line")
NOW = "2027-03-19T12:00:00+02:00"
const g = H.monthGrid(0), calm = H.weekPlan(g.weeks, [e(day, "10:00", "a"), e("2027-03-02", "10:00", "old")], T, SPACE, 26)
eq([calm.over, calm.lines], [[true, true, false, false, false], [0, 0, 0, 1, 0]], "H6 calm month")
// H7 names
eq(["Your phone interview with Acme Security", "Architecture Interview @ Northwind", "🪴 Water the plants", "Ticket: Dev Day"].map(s => H.plain(H.shortTitle(s, true))), ["Acme Security", "Northwind", "Water the plants", "Dev Day"], "H7 short names")
eq(H.shortTitle("Your phone interview with Acme"), "Acme · phone interview", "H7 list name")
eq(["Prepare for interview at Acme", "Canceled: interview with Acme", "הכנה לראיון Acme", "Lunch and interview in Tel Aviv"].filter(x => H.shortTitle(x, true) !== x), [], "H7 prep, cancelled and other titles stay whole")
eq(["ראיון Acme", "Acme ראיון", "💻 שלום", "10:00 gym"].map(H.isHe), [true, false, true, false], "H7 which side a name starts on")
// H8 taps: day, month, back to today, pages, across midnight
const f = new URL("../_intents_test.ts", import.meta.url); writeFileSync(f, readFileSync(new URL("../app_intents.tsx", import.meta.url), "utf8").split("// ---------------- STYLER")[0].replace(/^import .*styler_.*$/gm, ""))
const A: any = await import("../_intents_test.ts").finally(() => rmSync(f)), L = await import("../lib.ts"), ui = () => { const u = L.getUI(); return [u.calMonth, u.calSel] }
await A.CalMonth(1); await A.CalMonth(1); await A.CalDay({ which: "month", day: "2027-05-05" }); eq(ui(), [2, "2027-05-05"], "H8 a day two months ahead")
await A.CalMonth(0); await A.CalMonth(0); eq(ui(), [0, null], "H8 Today, tapped twice, lands on today")
NOW = "2027-03-20T00:01:00+02:00"; await A.CalDay({ which: "month", day: "2027-05-05" }); eq(ui(), [2, "2027-05-05"], "H8 a tap on last night's picture opens the day it shows"); await A.CalMonth(0)
await A.Page({ key: "home2027-03-20", to: 2 }); await A.Page({ key: "tasks", to: 1 }); await A.CalDay({ which: "month", day: "2027-03-25" }); eq(L.getUI().page, { tasks: 1 }, "H8 another day starts from its first items")
// H9 a finished task leaves the saved list, so it can't come back offline
let up = true, tasksTo: any[] = []; const page = (id: string, due: string, type = "Task") => ({ id, properties: { "Task name": { title: [{ plain_text: id }] }, Due: { date: { start: due } }, Type: { select: { name: type } } } })
;(globalThis as any).fetch = async (u: string, o: any) => { if (!up) throw new Error("offline"); const b = o.body ? JSON.parse(o.body) : {}; tasksTo.push(JSON.stringify(b)); return { ok: true, json: async () => ({ results: o.method === "PATCH" ? [] : [page("ev-" + NOW.slice(0, 10), "2027-03-28", "Event"), page("ev-may", "2027-05-05", "Event"), page("task", "2027-03-28")], has_more: false }) } }
;(globalThis as any).CalendarEvent = { getAll: async () => [] }; store.tasksDs = "ds"
eq((await L.loadTasks(true)).tasks.map(x => x.id), ["task"], "H9 tasks read"); await A.ToggleTask({ id: "task", done: true, t: { id: "task" } }); eq(store.tasks, [], "H9 the ticked task is out of the saved list")
// H10 a month further ahead reads its tasks too; a near one uses the saved list
tasksTo = []; await L.loadTasks(false, "2027-04-30"); eq(tasksTo.length, 0, "H10 saved list used"); await L.loadTasks(false, "2027-08-31"); ok(tasksTo[0].includes("2027-08-31"), "H10 August read to its last day")
// H11 offline after looking at another month: this month's events are still there, and the reading is tried again soon
await L.loadEvents("2027-03-01", 45); await L.loadEvents("2027-05-01", 45); up = false; L.clearCache()
eq([(await L.loadEvents("2027-03-01", 45)).map(x => x.day), L.evWarn().startsWith("Notion not updated")], [["2027-03-28"], true], "H11 March's events kept offline, with a warning")
up = true; NOW = "2027-03-20T00:03:00+02:00"; await L.loadEvents("2027-03-01", 45); eq(L.evWarn(), "", "H11 back online two minutes later: read again")
eq([(up = false, L.clearCache(), await L.loadTasks(false)).err !== undefined, L.tasksFrom()], [true, "00:01"], "H11 offline line says when the tasks were read")
console.log(fails ? `${fails} FAILED` : "ALL PASS"); if (fails) process.exit(1)
