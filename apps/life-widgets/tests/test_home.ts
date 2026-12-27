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

// H1 boxes: none on a day that is over, all overdue in red on today, open tasks in blue; ticked tasks don't count
const rows = [t("2027-03-17"), t("2027-03-17"), t("2027-03-18"), t(T), t(T, { done: true }), t("2027-03-22"), t(null, { myDay: true })]
eq([H.marksOn(rows, "2027-03-17"), H.marksOn(rows, "2027-03-18")], [[], []], "H1 past days: no box")
eq(H.marksOn(rows, "2027-03-22"), [{ n: 1, red: false }], "H1 coming day: blue 1")
eq(H.marksOn(rows, T), [{ n: 2, red: false }, { n: 3, red: true }], "H1 today: blue 2 (one is My Day), red 3")
eq(H.marksOn(rows, "2027-03-25"), [], "H1 empty day: no box")
eq(H.marksOn([t("2027-03-18", { done: true })], T), [], "H1 a ticked late task leaves no box")
eq([t("2027-03-18"), t("2027-03-16"), t("2026-11-19"), t(T), t("2027-03-25"), t(null)].map(H.lateDays), [1, 3, 120, 0, 0, 0], "H1 days late")
{ const now = NOW; NOW = "2027-03-28T00:30:00+03:00"; eq([t("2027-03-26"), t("2027-03-27")].map(H.lateDays), [2, 1], "H1 days late across the clock change, just after midnight"); eq(H.marksOn([t("2027-03-26"), t("2027-03-27")], "2027-03-28"), [{ n: 2, red: true }], "H1 a new day takes yesterday's box along"); NOW = now }
// H2 event lines: 1 = name, 2 = both names, 6 = first name and +5; one line = name and the rest; holidays are not names
const day = "2027-03-23", six = many(6, i => e(day, `1${i}:00`, "Event " + i))
eq(H.chipsOn(six.slice(0, 1), day, 2), { names: ["Event 0"], rest: 0 }, "H2 one event")
eq(H.chipsOn(six.slice(0, 2), day, 2), { names: ["Event 0"], rest: 1 }, "H2 two events: the first name, and one more")
eq(H.chipsOn(six, day, 2), { names: ["Event 0"], rest: 5 }, "H2 six events")
eq(H.chipsOn(six.slice(0, 2), day, 1), { names: ["Event 0"], rest: 1 }, "H2 two events, one line")
eq(H.chipsOn(six, day, 0), { names: [], rest: 0 }, "H2 no line")
eq(H.chipsOn([e(day, "", "Spring Day", true)], day, 2), { names: [], rest: 0 }, "H2 holiday is not a name")
// H3 list order: holiday, events, overdue (oldest first), tasks; other days have no overdue
const d = { evs: [e(T, "09:30", "Gym"), e(T, "", "Spring Day", true)], rows }
eq(H.pick(d, T).map(x => x.e?.title ?? x.t!.due), ["Spring Day", "Gym", "2027-03-17", "2027-03-17", "2027-03-18", T, T, null], "H3 today's order: events, overdue with the oldest on top, tasks")
eq(H.pick(d, "2027-03-17").length, 2, "H3 a past day lists its own two")
// H4 the list as pages: every open item once, whole rows only, never higher than its space, whatever is closed; and a tapped header stays where it is
let bad = 0, mixes = 0, moved = 0; const show = (p: any[]) => p.map(x => x.head ? `${H.NAMES[x.head]}(${x.n})${x.closed ? "+" : x.up ? "-" : ">" + x.to}` : x.e ? "e" : H.isLate(x.t) ? "L" : "t").join(" ")
const mix = (a: number, b: number, c: number) => ({ evs: many(a, i => e(T, "10:00", "e" + i)), rows: [...many(b, () => t("2027-03-10")), ...many(c, () => t(T))] })
const FOLDS = [{}, { ev: 1 }, { late: 1 }, { tasks: 1 }, { ev: 1, late: 1 }, { ev: 1, tasks: 1 }, { late: 1, tasks: 1 }, { ev: 1, late: 1, tasks: 1 }] as any[]
for (const a of [0, 1, 2, 3, 12]) for (const b of [0, 1, 5, 7, 20]) for (const c of [0, 1, 5, 40]) for (const [room, hh] of [[138, 18], [163, 18], [190, 18], [367, 24], [391, 24]]) for (const foot of [false, true]) for (const fold of FOLDS) {
  mixes++; const x = mix(a, b, c), { pages: ps, h } = H.layout(x, T, room, foot, fold, hh), hs = H.heads(x, T), items = ps.flat().filter(y => !y.head), ids = items.map(y => y.t?.id ?? y.e), shut = (g: any) => hs.has(g) && fold[g]
  const want = (shut("ev") ? 0 : a) + (shut("late") ? 0 : b) + (shut("tasks") ? 0 : c), high = (p: any[], r: number) => p.reduce((s, y) => s + (y.head ? hh : r), 0) + (ps.length > 1 || foot ? H.MORE : 0)
  if (ids.length !== want || new Set(ids).size !== want || high(ps[0], h) > room + .01 || h < H.LOW - .01 || ps.slice(1).some(p => high(p, H.ROW) > room || !p.some(y => !y.head)) || c && !shut("tasks") && !ps[0].some(y => y.t && !H.isLate(y.t)) || ps.some(p => p.filter(y => y.head).map(y => y.head).join() !== [...hs].join())) bad++
  const y = (l: any, g: any) => { let at = 0; for (const z of l.pages[0]) { if (z.head === g) return at; at += z.head ? hh : l.h } }
  for (const g of hs) { const f2 = { ...fold }; if (f2[g]) delete f2[g]; else f2[g] = 1; if (y({ pages: ps, h }, g) !== y(H.layout(x, T, room, foot, f2, hh), g)) moved++ }
}
eq(bad, 0, `H4 nothing lost, repeated or cut, today's tasks always on the first page (${mixes} mixes)`); eq(moved, 0, "H4 closing or opening a group never moves its own header")
{ const x = mix(1, 5, 5), L4 = (x: any, room = 163, fold: any = {}, hh = 18) => H.layout(x, T, room, false, fold, hh).pages.map(show)
  eq(L4(x), ["Events(1)- e Overdue(5)- L Tasks(5)- t", "Events(1)>0 Overdue(5)- L L L Tasks(5)>0", "Events(1)>0 Overdue(5)- L Tasks(5)- t t", "Events(1)>0 Overdue(5)>0 Tasks(5)- t t"], "H4 5 overdue, 5 today, 1 event")
  eq(L4(x, 390, {}, 24), ["Events(1)- e Overdue(5)- L L L L L Tasks(5)- t t t t t"], "H4 the same on a tall widget: all of them")
  eq(L4(x, 163, { late: 1 }), ["Events(1)- e Overdue(5)+ Tasks(5)- t t", "Events(1)>0 Overdue(5)+ Tasks(5)- t t t"], "H4 overdue closed: its rows go to today's tasks")
  eq(L4(x, 163, { tasks: 1 }), ["Events(1)- e Overdue(5)- L Tasks(5)+", "Events(1)>0 Overdue(5)- L L L Tasks(5)+", "Events(1)>0 Overdue(5)- L Tasks(5)+"], "H4 tasks closed: nothing above it moves")
  eq(L4(x, 163, { late: 1, tasks: 1 }), ["Events(1)- e Overdue(5)+ Tasks(5)+"], "H4 both closed: only their headers")
  eq([L4(mix(0, 0, 3)), L4(mix(0, 0, 3), 163, { tasks: 1 })], [["Tasks(3)- t t t"], ["Tasks(3)+"]], "H4 one group: it has its header too, and closes")
  eq(L4(mix(12, 12, 12)).slice(0, 2), ["Events(12)- e Overdue(12)- L Tasks(12)- t", "Events(12)- e e e Overdue(12)>0 Tasks(12)>0"], "H4 12 of each") }
eq(H.share(4, 6, 3, 1), [2, 1, 1], "H4 a full day still shows events, late and today's task")
eq(H.share(4, 1, 5, 5), [1, 1, 2], "H4 today's tasks get at least as many rows as the overdue ones")
// H5 the month: 5 or 6 weeks, Sunday first, every day once
for (const [off, w] of [[0, 5], [2, 6], [-1, 5], [-13, 4]] as const) { const g = H.monthGrid(off), all = g.weeks.flat().filter(Boolean); ok(g.weeks.length === w && all.length === g.days && all.every((k, i) => k === `${g.first.slice(0, 8)}${String(i + 1).padStart(2, "0")}`), `H5 ${g.title}: ${g.weeks.length} weeks, ${all.length} days`) }
// H6 space: a day with events always shows them, also when it is over: a name in every week on a tall widget, at least a bar on a short one; the list always gets what it needs
const SHORT = 366 - 24 - 46 - 6, LONG = 566 - 24 - 46 - 6, full = (g: any, n = 3) => g.weeks.flat().filter(Boolean).flatMap((k: string) => many(n, i => e(k, "10:00", "e" + i)))
let low = 999, tall = 999, bare = 0
for (const now of ["2027-03-01", "2027-03-19", "2027-03-31", "2027-05-01", "2027-05-31", "2028-02-29"]) { NOW = now + "T12:00:00+02:00"
  for (const off of [-1, 0, 1, 2]) { const g = H.monthGrid(off), sel = off ? g.first : now, p = H.weekPlan(g.weeks, full(g), sel, SHORT, 999, 102, true), q = H.weekPlan(g.weeks, full(g), sel, LONG, 999, 150, false)
    low = Math.min(low, SHORT - p.used); tall = Math.min(tall, LONG - q.used); if (q.lines.some(n => n !== 2)) bare++
    if (p.lines[g.weeks.findIndex(w => w.includes(sel))] < 1) bad++ } }
ok(low >= 102, `H6 busiest months leave ${low} pt for the list on a short widget (102 needed)`); eq(bad, 0, "H6 the picked day's week keeps its event line")
ok(tall >= 210, `H6 a tall widget leaves ${tall} pt for the list, with two lines in every week`); eq(bare, 0, "H6 tall: every week keeps its names and counts, whatever the list needs")
NOW = "2027-03-19T12:00:00+02:00"
{ const g = H.monthGrid(0), one = [e("2027-03-02", "10:00", "old"), e("2027-03-10", "10:00", "a"), e("2027-03-10", "11:00", "b"), e(day, "10:00", "c")], L = (all: number, off = 0) => H.weekPlan(H.monthGrid(off).weeks, one, off ? H.monthGrid(off).first : T, LONG, all, 150, false).lines
  eq([L(100), L(400)], [[1, 2, 0, 1, 0], [1, 2, 0, 1, 0]], "H6 days that passed keep their names; two lines only in the week that has a day with several, also beside a long list")
  NOW = "2027-04-05T12:00:00+03:00"; eq(L(400, -1), [1, 2, 0, 1, 0], "H6 the same in a month that is over"); NOW = "2027-03-19T12:00:00+02:00"
  const s = readFileSync(new URL("../home_widget.tsx", import.meta.url), "utf8"); ok(/\{!evLines && evsOn\(d\.evs, k\)\.length \? <RoundedRectangle/.test(s) && !/\bover\b/.test(s.split("function Square")[1].split("function HomeWidget")[0]), "H6 a week without lines puts a bar on its days with events, past or not") }
eq([H.rowH(250, 10), H.rowH(300, 2)], [25, 32], "H6 rows share the whole space")
// H16 names in a chip: whole letters, no "…", no stub of one or two letters, and never empty
eq(["Picnic", "Acme Security", "Northwind", "Go Fun Day", "לשתול עץ חדש", "שיעור שחייה", "WWWWWWWWW"].map(s => H.fit(s, 36.4, 9.5)), ["Picnic", "Acme", "Northwi", "Go Fun", "לשתול", "שיעור", "WWWW"], "H16 cut names")
ok(many(400, i => "Aibל wד".repeat(3).slice(i % 9, i % 9 + 1 + i % 12)).every(s => { const f = H.fit(s, 24, 9.5); return f.length > 0 && s.startsWith(f) }), "H16 always a start of the name")
// H17 on the phone Scripting drops maxWidth and alignment when the same frame has a width or a height
for (const f of ["home_widget.tsx", "widget.tsx", "styler_widget.tsx"]) ok(!(readFileSync(new URL("../" + f, import.meta.url), "utf8").match(/\{[^{}]*maxWidth[^{}]*\}/g) ?? []).some(x => /\b(width|height):/.test(x)), "H17 " + f + ": no frame mixes a fixed size with maxWidth")
// H18 where events come from: a finished event stays on a day that passed (not on today or later); archived ones stay out; an event of several days shows on each
{ const L: any = await import("../lib.ts"), f0 = (globalThis as any).fetch, c0 = (globalThis as any).CalendarEvent, k0 = (globalThis as any).Keychain, asked: any[] = []; store.tasksDs = "ds"
  const row = (id: string, start: string, o: any = {}) => ({ id, properties: { "Task name": { title: [{ plain_text: id }] }, Due: { date: { start, end: o.end ?? null } }, Type: { select: { name: o.type ?? "Event" } }, Status: { status: { name: o.st ?? "Not started" } }, Done: { checkbox: !!o.done }, "Event ID": { rich_text: o.eid ? [{ plain_text: o.eid }] : [] } } })
  const rows = [row("movie", "2027-03-09T09:30:00+02:00", { st: "Done", done: true, type: "Task" }), row("done call", "2027-03-10", { st: "Done", done: true }), row("done today", "2027-03-19", { st: "Done", done: true }), row("open today", "2027-03-19"), row("camp", "2027-03-22", { end: "2027-03-24" }), row("Trip", "2027-03-02", { eid: "trip1", st: "Done", done: true }), row("a done task", "2027-03-11", { st: "Done", done: true, type: "Task" })]
  const ics = ["BEGIN:VCALENDAR", "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20270302", "DTEND;VALUE=DATE:20270306", "SUMMARY:Trip", "UID:trip1@google.com", "END:VEVENT", "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20270225", "DTEND;VALUE=DATE:20270302", "SUMMARY:Ski", "UID:ski@google.com", "END:VEVENT", "BEGIN:VEVENT", "DTSTART:20270312T200000Z", "DTEND:20270313T010000Z", "SUMMARY:Party", "UID:p@google.com", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n")
  ;(globalThis as any).Keychain = { get: (k: string) => k === "gcal_ics" ? "https://x/ics" : "x" }
  ;(globalThis as any).fetch = async (u: string, o: any) => u.endsWith("ics") ? { ok: true, text: async () => ics } : (asked.push(o.body), { ok: true, json: async () => ({ results: rows, has_more: false }) })
  ;(globalThis as any).CalendarEvent = { getAll: async () => [{ title: "Trip", startDate: new Date("2027-03-02T00:00:00+02:00"), endDate: new Date("2027-03-05T23:59:59+02:00"), isAllDay: true, calendar: { title: "Home" } }, { title: "Fair", startDate: new Date("2027-03-15T10:00:00+02:00"), endDate: new Date("2027-03-16T12:00:00+02:00"), isAllDay: false, calendar: { title: "Home" } }] }
  const l = await L.loadEvents("2027-03-01", 45, true), days = (n: string) => l.filter((x: any) => x.title === n).map((x: any) => x.day.slice(8) + (x.tm ? " " + x.tm : ""))
  eq(["movie", "done call", "done today", "open today", "a done task"].map(days), [["09 09:30"], ["10"], [], ["19"], []], "H18 finished events stay on days that passed only")
  eq(["Trip", "Ski", "camp", "Fair", "Party"].map(days), [["02", "03", "04", "05"], ["01"], ["22", "23", "24"], ["15 10:00", "16"], ["12 22:00"]], "H18 several days: each one once, also from three calendars, or from last month; past midnight is still one day")
  ok(!asked[0].includes("Archived") && asked[0].includes('"equals":"Done"'), "H18 archived rows are not asked for")
  ;(globalThis as any).fetch = f0; (globalThis as any).CalendarEvent = c0; (globalThis as any).Keychain = k0; for (const k of Object.keys(store)) delete store[k] }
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
eq([H.shortTitle("נסיעה לראיון Acme", true), H.shortTitle("ראיון Acme (Zoom)", true)], ["נסיעה לראיון Acme", "Acme"], "H12 the trip to an interview keeps its name")
// H14 only the box marks a task, in every widget: the name sits in a button of its own that changes nothing
{ const src = (f: string) => readFileSync(new URL("../" + f, import.meta.url), "utf8")
  for (const [f, name] of [["home_widget.tsx", "<Title s={t.n}"], ["widget.tsx", "{t.n}</Text>"]] as const) { const s = src(f), tog = s.match(/<Button[^>]*intent=\{ToggleTask[\s\S]*?<\/Button>/g) ?? [], stay = s.match(/<Button[^>]*intent=\{Stay[\s\S]*?<\/Button>/g) ?? []
    ok(tog.length === 2 && tog[0].includes("checkmark.square.fill") && tog.every(x => !x.includes("t.n")) && stay.length === 1 && stay[0].includes(name), "H14 " + f + ": the box marks, the name doesn't")
    ok(/\{t\.done (?:&& !fin )?\? <Button[^>]*intent=\{ToggleTask\(\{ id: t\.id, done: false/.test(s) && tog[1].includes(">Undo<"), "H14 " + f + ": Undo shows on ticked tasks only, and only unticks") }
  const before = JSON.stringify(store); await A.Stay({ id: "x" }); eq(JSON.stringify(store) === before, true, "H14 a tap on the name saves nothing") }
// H15 Undo puts Done and the status back, also In progress, and the task returns to the saved list
{ const f0 = (globalThis as any).fetch, sent: any[] = []; let off = false
  ;(globalThis as any).fetch = async (_: string, o: any) => { if (off) throw new Error("offline"); const p = JSON.parse(o.body).properties; sent.push([p.Done.checkbox, p.Status.status.name]); return { ok: true, json: async () => ({}) } }
  const row = { id: "u1", n: "Study", due: T, tm: null, tp: "Code", myDay: false, st: "In progress", done: false }, { done: _, ...task } = row
  store.tasks = [task]; store.ov = {}; store.want = {}
  await A.ToggleTask({ id: "u1", done: true, t: row }); eq([sent, store.tasks], [[[true, "Done"]], []], "H15 ticked")
  const seen = L.mergeTicks([], store.ov, Date.now() + 30e3).rows; eq(seen.map((x: any) => [x.id, x.done]), [["u1", true]], "H15 half a minute later it is still there, with Undo")
  await A.ToggleTask({ id: "u1", done: false, t: { ...row, done: true } }); eq([sent[1], store.tasks], [[false, "In progress"], [task]], "H15 undone: Done and Status are back")
  await A.ToggleTask({ id: "u1", done: false, t: { ...row, st: undefined } }); eq(sent[2], [false, "Not started"], "H15 a list saved by an older version: Not started")
  await A.ToggleTask({ id: "u1", done: true, t: row }); off = true; await A.ToggleTask({ id: "u1", done: false, t: { ...row, done: true } })
  eq(L.mergeTicks(store.tasks, store.ov, Date.now()).rows.map((x: any) => x.done), [true], "H15 undo without a connection: it stays ticked, with Undo, as in Notion"); (globalThis as any).fetch = f0 }
// H16 a tap redraws from what is saved, and quick taps always end on the last one in Notion
{ const f0 = (globalThis as any).fetch; let notion: any = null, reads = 0, bad = 0
  ;(globalThis as any).fetch = async (u: string, o: any) => { if (/query|search/.test(u)) { reads++; throw new Error("no") } const v = JSON.parse(o.body).properties.Done.checkbox; await new Promise(r => setTimeout(r, Math.random() * 12)); notion = v; return { ok: true, json: async () => ({}) } }
  const row = { id: "q1", n: "Study", due: T, tm: null, tp: "Code", myDay: false, st: "Not started", done: false }
  store.tasks = [row]; store.tasksAt = Date.now() - 20 * 60e3; store.tasksTo = "9999"; store.tasksRule = 4; store.ov = {}; store.want = {}
  await A.ToggleTask({ id: "q1", done: true, t: row }); await L.loadTasks(); eq(reads, 0, "H16 a tap on an old list doesn't read Notion again")
  for (let i = 0; i < 60; i++) { store.want = {}; const p = [true, false, true].map(async (done, k) => { await new Promise(r => setTimeout(r, k * 3)); await A.ToggleTask({ id: "q1", done, t: row }) }); await Promise.all(p); if (notion !== true) bad++ }
  eq(bad, 0, "H16 tick, undo, tick within a moment: Notion ends done, 60 of 60"); (globalThis as any).fetch = f0 }
// H18 ↻: ticked tasks leave at once, the counts follow, nothing is lost; closed groups stay closed
{ const f0 = (globalThis as any).fetch; let hold: any[] = [], fail = false, server = new Set(["a1", "b1", "c1"]), wait = false, reads = 0
  const pg = (id: string) => ({ id, last_edited_time: new Date().toISOString(), properties: { "Task name": { title: [{ plain_text: id }] }, Due: { date: { start: T } }, Type: { select: { name: "Task" } }, Status: { status: { name: server.has(id) ? "Not started" : "Done" } }, Done: { checkbox: !server.has(id) }, "My Day": { checkbox: false } } })
  ;(globalThis as any).fetch = async (u: string, o: any) => { if (o.method === "PATCH") { if (wait) await new Promise(r => hold.push(r)); if (fail) throw new Error("offline"); const id = u.split("/").pop()!; JSON.parse(o.body).properties.Done.checkbox ? server.delete(id) : server.add(id); return { ok: true, json: async () => ({}) } }
    reads++; const b = JSON.parse(o.body), done = JSON.stringify(b.filter).includes('"last_edited_time"'), ev = !done && !JSON.stringify(b.filter).includes("In progress"); return { ok: true, json: async () => ({ results: ev ? [] : ["a1", "b1", "c1"].filter(id => server.has(id) !== done).map(pg), has_more: false }) } }
  store.ov = {}; store.want = {}; store.doneT = null; await L.loadTasks(true)
  const see = () => L.mergeTicks(store.tasks, store.ov, Date.now()).rows.map((x: any) => x.id + (x.done ? "*" : "")).sort().join(), row = (id: string) => ({ ...store.tasks.find((x: any) => x.id === id), done: false })
  await A.ToggleTask({ id: "a1", done: true, t: row("a1") }); eq(see(), "a1*,b1,c1", "H18 ticked: it waits with Undo")
  reads = 0; await A.Refresh(); eq([see(), L.doneToday().n, reads > 0], ["b1,c1", 1, true], "H18 ↻: it left the list, counts as done today, and Notion was read again")
  wait = true; const p = A.ToggleTask({ id: "b1", done: true, t: row("b1") }); await A.Refresh(); eq(see(), "c1", "H18 ↻ while a tick is still being saved: it leaves too"); wait = false; hold.splice(0).forEach(r => r()); await p; eq([see(), server.has("b1"), L.doneToday().n], ["c1", false, 2], "H18 and it is saved")
  wait = true; const q = A.ToggleTask({ id: "c1", done: true, t: row("c1") }); await A.Refresh(); fail = true; wait = false; hold.splice(0).forEach(r => r()); await q; fail = false; await L.loadTasks(); eq([see(), L.doneToday().n], ["c1", 2], "H18 Notion refused it: the task comes back")
  { store.want = {}; store.doneT = null; fail = true; const r1 = row("c1"); wait = true; const p1 = A.ToggleTask({ id: "c1", done: true, t: r1 }), p2 = A.ToggleTask({ id: "c1", done: false, t: { ...r1, done: true } }); wait = false; hold.splice(0).forEach(r => r()); await Promise.all([p1, p2]); eq([see(), L.doneToday().n, L.getWant("c1")?.done], ["c1", 0, false], "H18 ticked, undone, both refused: open, as in Notion"); fail = false }
  { store.evc = { other: { at: Date.now(), list: [] } }; await A.Refresh(); eq(store.evc.other, undefined, "H18 ↻ also drops the other months") }
  await A.Fold("late"); await A.Fold("tasks"); eq(L.getFold(), { late: 1, tasks: 1 }, "H18 closed"); await A.Refresh(); await A.CalDay({ which: "month", day: "2027-03-25" }); await A.CalMonth(0); eq(L.getFold(), { late: 1, tasks: 1 }, "H18 still closed after ↻ and another day"); await A.Fold("late"); await A.Fold("tasks"); eq(L.getFold(), {}, "H18 open again")
  await A.Page({ key: "home" + T, to: 2 }); await A.Fold("late"); eq(L.getUI().page["home" + T] ?? 0, 0, "H18 closing a group goes back to the first page"); await A.Fold("late")
  // saved by 1.9: a tick on its way out and one that already left
  store.tasks = [{ id: "x", n: "x", due: T, tm: null, tp: "Home", myDay: false, st: "Not started" }, { id: "y", n: "y", due: T, tm: null, tp: "Home", myDay: false, st: "Not started" }]; store.ov = { x: { done: true, at: Date.now() - 5e3, t: store.tasks[0] }, y: { done: true, at: Date.now() - 90e3, t: store.tasks[1], hid: true } }; delete store.fold
  eq([see(), L.getFold()], ["x*", {}], "H18 what 1.9 saved still works"); L.hideTicked(); eq(see(), "", "H18 and ↻ clears it")
  ;(globalThis as any).fetch = f0; store.ov = {}; store.want = {}; store.doneT = null }
// H13 only open tasks count, as on the dashboard: rows shaped like the real ones (made-up names), run through the filter the widget really sends
{ const row = (n: string, due: string | null, st: string, o: any = {}) => ({ id: n, properties: { "Task name": { title: [{ plain_text: n }] }, Due: { date: due ? { start: due } : null }, Type: { select: { name: o.type ?? "Task" } }, Status: { status: { name: st } }, Done: { checkbox: !!o.done }, "My Day": { checkbox: !!o.my } } })
  const pass = (p: any, f: any): boolean => { if (f.and) return f.and.every((x: any) => pass(p, x)); if (f.or) return f.or.some((x: any) => pass(p, x)); if (f.timestamp) return p.last_edited_time >= f.last_edited_time.on_or_after; const v = p.properties[f.property]
    if (f.checkbox) return v.checkbox === f.checkbox.equals; if (f.status) return v.status.name === f.status.equals; const d = v.date?.start?.slice(0, 10); return !!d && (f.date.on_or_before ? d <= f.date.on_or_before : d >= f.date.on_or_after) }
  const all = [row("archived 17", "2026-12-17", "Archived", { my: true }), row("archived 22", "2026-12-22", "Archived"), row("archived 23 a", "2026-12-23", "Archived"), row("archived 23 b", "2026-12-23", "Archived"), row("open 23 a", "2026-12-23", "Not started"), row("open 23 b", "2026-12-23", "Not started"), row("open 25 a", "2026-12-25", "In progress"), row("open 25 b", "2026-12-25", "Not started"),
    row("done, box not ticked", "2026-12-24", "Done"), row("backlog", "2026-12-24", "Backlog"), row("backlog in My Day", null, "Backlog", { my: true }), row("archived in My Day", null, "Archived", { my: true }), row("ticked", "2026-12-24", "Not started", { done: true }), row("event", "2026-12-24", "Not started", { type: "Event" }), row("today", "2026-12-26", "Not started"), row("My Day", null, "Not started", { my: true }), row("tomorrow", "2026-12-27", "Not started")]
  const was = NOW; NOW = "2026-12-26T20:00:00+02:00"; const mocked = (globalThis as any).fetch; let online = true
  ;(globalThis as any).fetch = async (_: string, o: any) => { if (!online) throw new Error("offline"); const b = JSON.parse(o.body); return { ok: true, json: async () => ({ results: all.filter(p => pass(p, b.filter)), has_more: false }) } }
  // a list saved by 1.6, still fresh, with the archived rows in it
  for (const k of ["tasksRule"]) delete store[k]; store.tasks = all.slice(0, 8).map(p => ({ ...t(p.properties.Due.date!.start), id: p.id })); store.tasksAt = new Date().getTime(); store.tasksTo = "9999"
  const got = await L.loadTasks(false), rowsNow = got.tasks.map(x => ({ ...x, done: false })) as any[]
  eq(H.lateRows(rowsNow).map(x => x.id), ["open 23 a", "open 23 b", "open 25 a", "open 25 b"], "H13 4 overdue, not 8, right after the update")
  eq(H.marksOn(rowsNow, "2026-12-26"), [{ n: 2, red: false }, { n: 4, red: true }], "H13 today's boxes: 2 open, 4 overdue")
  eq(["2026-12-17", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"].map(k => H.marksOn(rowsNow, k).length), [0, 0, 0, 0, 0], "H13 no box on earlier days")
  delete store.tasksRule; store.tasks = [{ id: "archived 17" }]; online = false; const off = await L.loadTasks(false); eq([off.tasks, off.stale], [[], true], "H13 a list saved under the old rule never shows, offline either")
  online = true; await L.loadTasks(true); online = false; L.clearCache(); eq((await L.loadTasks(false)).tasks.length, 7, "H13 a list saved under the new rule still shows offline")
  NOW = was; (globalThis as any).fetch = mocked }
// H17 finished today: Status Done and edited today (local midnight), also with the box unticked; no events, archived, open or older rows
{ const row = (n: string, st: string, ed: string, o: any = {}) => ({ id: n, last_edited_time: ed, properties: { "Task name": { title: [{ plain_text: n }] }, Due: { date: o.due ? { start: o.due } : null }, Type: { select: { name: o.type ?? "Task" } }, Status: { status: { name: st } }, Done: { checkbox: o.done ?? true }, "My Day": { checkbox: false } } })
  const all = [row("noon", "Done", "2027-03-19T10:00:00.000Z"), row("just after midnight, box not ticked", "Done", "2027-03-18T22:05:00.000Z", { done: false }), row("yesterday", "Done", "2027-03-18T21:55:00.000Z"), row("event", "Done", "2027-03-19T09:00:00.000Z", { type: "Event" }), row("timed", "Done", "2027-03-19T09:00:00.000Z", { due: "2027-03-19T10:00:00+02:00" }), row("archived", "Archived", "2027-03-19T09:00:00.000Z"), row("open", "Not started", "2027-03-19T09:00:00.000Z", { done: false, due: T })]
  const f0 = (globalThis as any).fetch, was = NOW; NOW = "2027-03-19T20:00:00+02:00"; let sent: any = null, off = false
  const pass = (p: any, f: any): boolean => f.and ? f.and.every((x: any) => pass(p, x)) : f.or ? f.or.some((x: any) => pass(p, x)) : f.timestamp ? p.last_edited_time >= f.last_edited_time.on_or_after : f.status ? p.properties.Status.status.name === f.status.equals : f.checkbox ? p.properties[f.property].checkbox === f.checkbox.equals : !!p.properties.Due.date
  ;(globalThis as any).fetch = async (_: string, o: any) => { if (off) throw new Error("offline"); const b = JSON.parse(o.body); if (o.method === "PATCH") { sent = b.properties; return { ok: true, json: async () => ({}) } } return { ok: true, json: async () => ({ results: all.filter(p => pass(p, b.filter)), has_more: false }) } }
  delete store.doneT; store.ov = {}; store.want = {}; await L.loadTasks(true)
  const names = () => L.doneToday().rows.map((x: any) => x.id + (x.done ? "" : " (open)"))
  eq([names(), L.doneToday().n], [["noon", "just after midnight, box not ticked"], 2], "H17 the right two")
  const d0 = L.doneToday().rows[0]; await A.ToggleTask({ id: "noon", done: false, t: d0 })
  eq([sent.Done.checkbox, sent.Status.status.name], [false, "Not started"], "H17 the box opens it again in Notion"); eq([names(), L.doneToday().n], [["noon (open)", "just after midnight, box not ticked"], 1], "H17 it keeps its place, nothing moves, one less in the count")
  eq(L.mergeTicks(store.tasks, store.ov, Date.now()).rows.map((x: any) => [x.id, x.done]), [["open", false], ["noon", false]], "H17 and it is back in the open list")
  await A.Page({ key: "homeDone", to: 1 }); eq(names(), ["just after midnight, box not ticked"], "H17 opened again: the reopened one has left"); await A.Page({ key: "homeDone", to: 0 })
  // the first tick of the day: counted, but the line waits until the ticked task leaves the list
  store.doneT = null; const op = { ...store.tasks.find((x: any) => x.id === "open"), done: false }; await A.ToggleTask({ id: "open", done: true, t: op })
  eq([L.doneToday(["open"]).show, L.doneToday(["open"]).n, L.doneToday().show], [false, 1, true], "H17 a first tick moves nothing"); await A.ToggleTask({ id: "open", done: false, t: { ...op, done: true } }); eq([L.doneToday().n, L.doneToday().show], [0, false], "H17 undone: no line")
  off = true; await A.ToggleTask({ id: "open", done: true, t: op }); eq(L.doneToday().n, 0, "H17 not saved in Notion: not counted"); off = false
  store.doneT = { day: "2027-03-18", list: [d0], re: {} }; eq(L.doneToday().n, 0, "H17 a new day starts empty")
  // it closes by itself, and an old open mark never opens it again; undo of In progress comes back too
  store.doneT = { day: T, list: [d0, { ...op, id: "p" }], re: {} }; await A.Page({ key: "homeDone", to: 1 }); eq(L.donePage(), 1, "H17 open"); NOW = "2027-03-19T20:01:30+02:00"; await A.ToggleTask({ id: "p", done: false, t: { ...op, id: "p", st: "In progress", done: true } }); eq(sent.Status.status.name, "In progress", "H17 an In progress task comes back as it was")
  NOW = "2027-03-19T20:03:00+02:00"; eq(L.donePage(), 1, "H17 a tap in the list keeps it open"); NOW = "2027-03-19T20:03:31+02:00"; eq(L.donePage(), 0, "H17 closed two minutes after the last tap")
  store.doneT = null; await A.ToggleTask({ id: "open", done: true, t: op }); eq(L.donePage(), 0, "H17 ticking a task never opens the list"); NOW = "2027-03-19T20:00:00+02:00"
  // a read that began before a tap doesn't bring the old state back
  { store.want = {}; store.doneT = null; await L.loadTasks(true); const p = L.loadTasks(true); L.setWant("noon", false, Date.now()); L.tickDone("noon", false); L.setWant("new", true, Date.now()); L.tickDone("new", true, { ...op, id: "new" }); await p; eq([names(), L.doneToday().n], [["new", "noon (open)", "just after midnight, box not ticked"], 2], "H17 taps win over a slower read") }
  await A.Page({ key: "homeDone", to: 1 }); await A.CalDay({ which: "month", day: "2027-03-25" }); eq(L.getUI().page.homeDone ?? 0, 0, "H17 another day closes it"); NOW = was; (globalThis as any).fetch = f0; store.ov = {}; store.want = {} }
// H12 every widget colours overdue the same way: the name stays plain, only "3d" is red, and the counts come from marksOn
{ const hw = readFileSync(new URL("../home_widget.tsx", import.meta.url), "utf8"), w = readFileSync(new URL("../widget.tsx", import.meta.url), "utf8")
  ok(/<Title s=\{t\.n\} color=\{t\.done \? P\.mut : P\.tx\}/.test(hw) && /`\$\{late\}d`/.test(hw), "H12 Home: plain name, red days")
  ok(/sel > T \? \{ add: "1", day: sel \}/.test(hw) && /const sel = picked < T \? T : picked/.test(w), "H12 ＋ on a past day adds to today")
  ok(!/late \? C\.over : C\.dim\} \/>/.test(w) && (w.match(/marksOn\(rows, k\)/g) ?? []).length === 1 && !/k < T \? C\.over/.test(w), "H12 Tasks and Calendar: same rule") }
console.log(fails ? `${fails} FAILED` : "ALL PASS"); if (fails) process.exit(1)
