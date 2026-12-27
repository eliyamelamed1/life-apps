// Stale events (Dec 27 bug): an event moved in the calendar kept showing on its old day.
// Scripting's APIs are simulated here (Storage, Keychain, CalendarEvent, fetch, Widget, AppIntentManager). Made-up names only.
process.env.TZ = "Asia/Jerusalem"
import { register } from "node:module"
import { readFileSync, writeFileSync, rmSync } from "node:fs"
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n) { if (s === "scripting") return { url: "data:text/javascript,export const AppIntentProtocol={},Widget={reloadAll(){}},AppIntentManager={register:o=>o.perform}", shortCircuit: true }; try { return await n(s, c) } catch (e) { if (s.startsWith("./")) return n(s + ".ts", c); throw e } }`))
const store: Record<string, any> = {}
let NOW = new Date("2027-03-07T12:00:00+02:00").getTime()
const RD = Date
;(globalThis as any).Date = class extends RD { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(NOW) } static now() { return NOW } }
;(globalThis as any).Storage = { get: (k: string) => store[k] ?? null, set: (k: string, v: any) => { store[k] = JSON.parse(JSON.stringify(v)) }, remove: (k: string) => { delete store[k] } }
;(globalThis as any).Keychain = { get: (k: string) => k === "gcal_ics" ? "https://x/basic.ics" : "x" }
;(globalThis as any).Widget = { reloadAll: () => {} }
;(globalThis as any).AppIntentManager = { register: (o: any) => (a: any) => o.perform(a) }
let fails = 0, passes = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); c ? passes++ : fails++ }
const L: any = await import("../lib.ts")
// --- a small calendar world: Google's secret iCal address can lag hours behind; the iPhone calendar (same Google account) is current
type E = { t: string; s: string; e: string; uid: string }
const ics = (l: E[]) => ["BEGIN:VCALENDAR", ...l.flatMap(x => ["BEGIN:VEVENT", `DTSTART:${x.s}`, `DTEND:${x.e}`, `SUMMARY:${x.t}`, `UID:${x.uid}@google.com`, "END:VEVENT"]), "END:VCALENDAR", ""].join("\r\n")
const z = (d: string) => d.replace(/[-:]/g, "").replace(".000", "")  // 2027-03-09T08:00:00Z -> 20270309T080000Z
const ev = (t: string, startIso: string, uid: string): E => { const s = new RD(startIso), e = new RD(s.getTime() + 3600e3); return { t, s: z(s.toISOString()), e: z(e.toISOString()), uid } }
const ph = (t: string, startIso: string) => { const s = new RD(startIso); return { title: t, startDate: s, endDate: new RD(s.getTime() + 3600e3), isAllDay: false, calendar: { title: "me@example.com" } } }
let googleList: E[] = [], phoneList: any[] = [], icsReads = 0, icsOpts: any[] = [], hang = false
;(globalThis as any).fetch = async (u: string, o: any = {}) => {
  if (u.includes("ics")) { icsReads++; icsOpts.push(o); if (hang) await new Promise(() => {}); return { ok: true, headers: { get: () => null }, text: async () => ics(googleList) } }
  return { ok: true, json: async () => ({ results: [], has_more: false }) } }
;(globalThis as any).CalendarEvent = { getAll: async () => phoneList }
const shared = [["Team lunch", "2027-03-08T12:00:00+02:00", "a1"], ["Dentist", "2027-03-11T09:00:00+02:00", "a2"], ["Gym class", "2027-03-12T18:00:00+02:00", "a3"]] as const
const day = (l: any[], name: string) => l.filter(x => x.title === name).map(x => x.day + " " + x.tm)
// S1 moved event: Google still says Tue 10:00, the iPhone already says Wed 10:00
googleList = [ev("Acme review", "2027-03-09T10:00:00+02:00", "m1"), ev("Globex call", "2027-03-09T10:30:00+02:00", "m2"), ...shared.map(([t, s, u]) => ev(t, s, u))]
phoneList = [ph("Acme review", "2027-03-10T10:00:00+02:00"), ph("Globex call", "2027-03-09T10:30:00+02:00"), ...shared.map(([t, s]) => ph(t, s))]
{ const l = await L.loadEvents("2027-03-01", 45, true)
  ok(JSON.stringify(day(l, "Acme review")) === JSON.stringify(["2027-03-10 10:00"]), "S1 moved event shows only on its new day (got " + JSON.stringify(day(l, "Acme review")) + ")")
  ok(day(l, "Globex call").length === 1, "S1 the unmoved event on the old day stays") }
// S2 time moved on the same day: one row, at the new time
googleList = [ev("Acme review", "2027-03-09T10:00:00+02:00", "m1"), ...shared.map(([t, s, u]) => ev(t, s, u))]
phoneList = [ph("Acme review", "2027-03-09T14:00:00+02:00"), ...shared.map(([t, s]) => ph(t, s))]
{ const l = await L.loadEvents("2027-03-01", 45, true); ok(JSON.stringify(day(l, "Acme review")) === JSON.stringify(["2027-03-09 14:00"]), "S2 moved time: one row at the new time (got " + JSON.stringify(day(l, "Acme review")) + ")") }
// S3 a Google calendar the iPhone doesn't have: nothing is dropped
googleList = [ev("Acme review", "2027-03-09T10:00:00+02:00", "m1"), ev("Board talk", "2027-03-15T16:00:00+02:00", "m3")]
phoneList = [ph("Yoga", "2027-03-10T07:00:00+02:00")]
{ const l = await L.loadEvents("2027-03-01", 45, true); ok(day(l, "Acme review").length === 1 && day(l, "Board talk").length === 1 && day(l, "Yoga").length === 1, "S3 Google calendar not on the iPhone: all its events stay") }
// S4 the iPhone calendar can't be read: Google's list is shown as it is
phoneList = [ph("x", "2027-03-10T07:00:00+02:00")]; ;(globalThis as any).CalendarEvent = { getAll: async () => { throw new Error("denied") } }
googleList = [ev("Acme review", "2027-03-09T10:00:00+02:00", "m1"), ...shared.map(([t, s, u]) => ev(t, s, u))]
{ for (const k of Object.keys(store)) if (k.startsWith("evSrc_")) delete store[k]
  const l = await L.loadEvents("2027-03-01", 45, true); ok(day(l, "Acme review").length === 1, "S4 iPhone calendar not readable: Google events all stay") }
;(globalThis as any).CalendarEvent = { getAll: async () => phoneList }
// S5 one meeting of a weekly series moved: only that one leaves its old day
const weeks = ["2027-03-02", "2027-03-09", "2027-03-16"]
googleList = [...weeks.map((d, i) => ev("Standup", d + "T09:00:00+02:00", "w" + i)), ...shared.map(([t, s, u]) => ev(t, s, u))]
phoneList = [ph("Standup", "2027-03-02T09:00:00+02:00"), ph("Standup", "2027-03-10T09:00:00+02:00"), ph("Standup", "2027-03-16T09:00:00+02:00"), ...shared.map(([t, s]) => ph(t, s))]
{ const l = await L.loadEvents("2027-03-01", 45, true); ok(JSON.stringify(day(l, "Standup")) === JSON.stringify(["2027-03-02 09:00", "2027-03-10 09:00", "2027-03-16 09:00"]), "S5 weekly series: only the moved meeting changes day (got " + JSON.stringify(day(l, "Standup")) + ")") }
// S6 Google's address is read without any cache on the way
ok(icsOpts.length > 0 && icsOpts.every(o => o?.cache === "no-store" || /no-cache/.test(JSON.stringify(o?.headers ?? {}))), "S6 the iCal address is read with no cache")
// S7 ↻ that iOS stops halfway: the next timed redraw reads again (the old list isn't marked fresh)
const f = new URL("../_intents_stale.ts", import.meta.url); writeFileSync(f, readFileSync(new URL("../app_intents.tsx", import.meta.url), "utf8").split("// ---------------- STYLER")[0].replace(/^import .*styler_.*$/gm, ""))
const A: any = await import("../_intents_stale.ts").finally(() => rmSync(f))
{ const H: any = await import("../home_lib.ts"); const { first, days } = H.monthGrid(L.getUI().calMonth)
  await L.loadEvents(first, Math.max(days, 45), true)  // a good list is saved
  hang = true; A.Refresh(); await new Promise(r => setTimeout(r, 20))  // iOS ends the ↻ while Google is still being read
  hang = false; NOW += 60e3; const before = icsReads
  await L.loadEvents(first, Math.max(days, 45)) // the widget's next timed redraw, a minute later
  ok(icsReads > before, "S7 after a ↻ cut short, the next redraw reads the calendars again") }
// S8 the widget asks iOS for a redraw at least every hour (iOS decides the real time)
{ const w = readFileSync(new URL("../widget.tsx", import.meta.url), "utf8"); const m = w.match(/policy: "after", date: new Date\(Math\.min\(Date\.now\(\) \+ (\d+) \* 60e3/); ok(!!m && +m![1] <= 60, "S8 redraw asked within " + (m ? m[1] : "?") + " min") }
console.log(`${passes} passed, ${fails} failed`); console.log(fails ? "FAILED " + fails : "ALL PASS"); process.exit(fails ? 1 : 0)
