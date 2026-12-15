process.env.TZ = "Asia/Jerusalem" // the phone's zone; event days and times depend on it
const store: Record<string, any> = {}, kc: Record<string, string> = {}
;(globalThis as any).Storage = { get: (k: string) => store[k] ?? null, set: (k: string, v: any) => { store[k] = JSON.parse(JSON.stringify(v)) }, remove: (k: string) => { delete store[k] } }
;(globalThis as any).Keychain = { get: (k: string) => kc[k] ?? null, set: (k: string, v: string) => { kc[k] = v } }
store.tasksDs = "test-ds" // the Tasks database id the widget found and remembered
let lastNotionBody: any = null
let phone: any[] = [], phoneFail = false, notionPages: any[] = [], notionFail = false, icsText = "", icsFail = false
;(globalThis as any).CalendarEvent = { getAll: async () => { if (phoneFail) throw new Error("denied"); return phone } }
;(globalThis as any).fetch = async (u: string, o: any) => {
  if (u.startsWith("https://api.notion.com")) { if (notionFail) throw new Error("offline"); const body = JSON.parse(o.body); lastNotionBody = body; return { ok: true, json: async () => ({ results: notionPages, has_more: false }) } }
  if (icsFail) throw new Error("net"); return { ok: true, text: async () => icsText }
}
const L = await import("../lib.ts")
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }
const page = (name: string, due: string, eid = "") => ({ properties: { "Task name": { title: [{ plain_text: name }] }, "Due": { date: { start: due } }, "Event ID": { rich_text: eid ? [{ plain_text: eid }] : [] } } })
kc.notion_token = "t"
// Case from today: phone lacks Acme, Notion has it
phone = [{ title: 'רופא שיניים', startDate: "2026-12-17T09:00:00+02:00", isAllDay: false, calendar: { title: "me@example.com" } }, { title: "עשרה בטבת", startDate: "2026-12-20T00:00:00+02:00", isAllDay: true, calendar: { title: "Jewish Holidays" } }]
notionPages = [page("🔔 ראיון ב-Acme 10:00", "2026-12-17T10:00:00.000+02:00", "abc123eventid0000000000000"), page("חג המולד", "2026-12-25", "20261225_05ae"), page("שיחת טלפון", "2026-12-14T10:00:00.000+02:00")]
let ev = await L.loadEvents("2026-12-01", 45)
ok(ev.filter(e => e.day === "2026-12-17").map(e => e.title).join("|") === 'רופא שיניים|🔔 ראיון ב-Acme 10:00', "W1 Dec17: Dentist + Acme from Notion, ordered by time")
ok(!ev.some(e => e.title === "חג המולד"), "W2 Notion holiday copy skipped")
ok(ev.some(e => e.hol && e.day === "2026-12-20"), "W3 holiday from iPhone kept")
ok(L.evWarn() === "", "W4 no warning when all fine")
// Google ICS with same event → no duplicate; ICS-only event appears
store.evc = null
kc.gcal_ics = "https://calendar.google.com/calendar/ical/x/private-y/basic.ics"
icsText = ["BEGIN:VCALENDAR","BEGIN:VEVENT","DTSTART:20261217T080000Z","SUMMARY:Acme","UID:abc123eventid0000000000000@google.com","END:VEVENT","BEGIN:VEVENT","DTSTART;TZID=Asia/Jerusalem:20261222T183000","SUMMARY:New from Google\\, only","UID:zzz@google.com","END:VEVENT","BEGIN:VEVENT","DTSTART;VALUE=DATE:20261220","SUMMARY:לשלם חשבון","UID:u6@google.com","END:VEVENT","BEGIN:VEVENT","DTSTART:20261201T070000Z","RRULE:FREQ=WEEKLY","SUMMARY:weekly","UID:r@google.com","END:VEVENT","BEGIN:VEVENT","DTSTART:20261219T070000Z","STATUS:CANCELLED","SUMMARY:gone","UID:c@google.com","END:VEVENT","BEGIN:VEVENT","DTSTART:20270301T070000Z","SUMMARY:far","UID:f@google.com","END:VEVENT","END:VCALENDAR"].join("\r\n")
ev = await L.loadEvents("2026-12-01", 45)
ok(ev.filter(e => e.day === "2026-12-17").length === 2, "W5 Notion + Google same event shows once")
ok(ev.some(e => e.title === "New from Google, only" && e.tm === "18:30" && e.day === "2026-12-22"), "W6 Google-only event with TZID time")
ok(ev.some(e => e.day === "2026-12-20" && !e.hol && e.tm === ""), "W7 all-day Google event")
ok(!ev.some(e => e.title === "weekly" || e.title === "gone" || e.title === "far"), "W8 repeating, cancelled, out-of-range skipped")
ok(ev.filter(e => e.day === "2026-12-14").length === 1, "W9 Notion row without id shows once")
// failure: Notion offline → last good list + warning
store.evc = null; notionFail = true
ev = await L.loadEvents("2026-12-01", 45)
ok(ev.some(e => e.title.includes("Acme")), "W10 Notion offline: last good list still shows")
ok(/^Notion not updated since \d\d:\d\d$/.test(L.evWarn()), "W11 warning: " + L.evWarn())
notionFail = false; store.evc = null; await L.loadEvents("2026-12-01", 45)
ok(L.evWarn() === "", "W12 warning clears after a good read")
// no Google address + phone denied → warning names iPhone
delete kc.gcal_ics; store.evc = null; phoneFail = true; await L.loadEvents("2026-12-01", 45)
ok(/iPhone calendar not updated/.test(L.evWarn()), "W13 phone failure warned when no Google address: " + L.evWarn())
// cache: second call within 5 min doesn't refetch
phoneFail = false; store.evc = null; await L.loadEvents("2026-12-01", 45); notionPages = []; const again = await L.loadEvents("2026-12-01", 45)
ok(again.some(e => e.title.includes("Acme")), "W14 5-minute cache used on taps")
// ---- review fixes ----
const R = (lines: string[]) => ["BEGIN:VCALENDAR", ...lines, "END:VCALENDAR"].join("\r\n")
// W15 VALARM inside an event must not change its title
let x = L.parseICS(R(["BEGIN:VEVENT", "DTSTART:20261217T080000Z", "SUMMARY:Acme", "UID:a@google.com", "BEGIN:VALARM", "ACTION:DISPLAY", "SUMMARY:Alarm notification", "DESCRIPTION:x", "END:VALARM", "END:VEVENT"]), "2026-12-01", "2026-12-31")
ok(x.length === 1 && x[0].title === "Acme", "W15 VALARM does not overwrite the title: " + x.map(e => e.title))
// W16 two different events at the same time in one source both show
const ev1 = { day: "2026-12-18", title: "Dentist", tm: "10:00", hol: false, ic: "●", eid: "g1", src: "google" as const }
const ev2 = { day: "2026-12-18", title: "Call bank", tm: "10:00", hol: false, ic: "●", eid: "g2", src: "google" as const }
ok(L.mergeEvents([[ev1, ev2]]).length === 2, "W16 two different same-time events in one source both show")
// W17 Google first: a moved Google event wins over a stale Notion row with the same id
const gMoved = { day: "2026-12-20", title: "Acme", tm: "10:00", hol: false, ic: "●", eid: "ttj4", src: "google" as const }
const nOld = { day: "2026-12-17", title: "🔔 ראיון Acme", tm: "10:00", hol: false, ic: "●", eid: "ttj4", src: "notion" as const }
let m = L.mergeEvents([[gMoved], [nOld]])
ok(m.length === 1 && m[0].day === "2026-12-20", "W17 moved Google event wins over a stale Notion row")
// W18 a different event at the same time from a later source hides only when it has no id of its own or a similar title
const nOther = { day: "2026-12-18", title: "🔔 ראיון Wix", tm: "10:00", hol: false, ic: "●", eid: "other", src: "notion" as const }
ok(L.mergeEvents([[ev1], [nOther]]).length === 2, "W18 Notion event with its own id at the same time as a Google event both show")
const nNoId = { day: "2026-12-18", title: "שיחה עם רופא שיניים", tm: "10:00", hol: false, ic: "●", src: "notion" as const }
ok(L.mergeEvents([[ev1], [nNoId]]).length === 1, "W18 Notion row with no id at the same time as a Google event shows once")
// W19 moved instances of a repeating event (same UID + RECURRENCE-ID) both show
x = L.parseICS(R(["BEGIN:VEVENT", "DTSTART:20261221T070000Z", "RECURRENCE-ID:20261219T070000Z", "SUMMARY:Gym", "UID:rep@google.com", "END:VEVENT", "BEGIN:VEVENT", "DTSTART:20261229T070000Z", "RECURRENCE-ID:20261226T070000Z", "SUMMARY:Gym", "UID:rep@google.com", "END:VEVENT"]), "2026-12-01", "2026-12-31")
ok(x.length === 2 && x[0].eid !== x[1].eid, "W19 moved repeating instances get separate ids")
ok(L.mergeEvents([x]).length === 2, "W19 both moved instances show")
// W20 folded long lines and a big file still parse
const many: string[] = []; for (let i = 0; i < 3000; i++) many.push("BEGIN:VEVENT", "DTSTART:2025010" + (i % 9 + 1) + "T070000Z", "SUMMARY:old " + i, "UID:o" + i + "@google.com", "END:VEVENT")
many.push("BEGIN:VEVENT", "DTSTART:20261223T070000Z", "SUMMARY:A very long title that", " continues here", "UID:long@google.com", "END:VEVENT")
x = L.parseICS(R(many), "2026-12-01", "2026-12-31")
ok(x.length === 1 && x[0].title === "A very long title thatcontinues here", "W20 big file: only in-range event, folded title joined")
// W21 a Notion Task row with a time is an event; a date-only Task row is not
const tpage = (name: string, due: string, type: string) => ({ properties: { "Task name": { title: [{ plain_text: name }] }, "Due": { date: { start: due } }, "Event ID": { rich_text: [] }, "Type": { select: { name: type } } } })
ok(L.notionToEv(tpage("📞 Call dentist", "2026-12-17T15:00:00.000+02:00", "Task"))?.tm === "15:00", "W21 timed Task row becomes an event")
ok(L.notionToEv(tpage("Pay bill", "2026-12-17", "Task")) === null, "W21 date-only Task row is not an event")
ok(L.notionToEv(tpage("Wedding", "2026-12-24", "Event"))?.tm === "", "W21 all-day Event row is an event")
// W22 the tasks list leaves out timed rows (they show as events)
store.tasksAt = null; notionPages = [tpage("📞 Call dentist", "2026-12-17T15:00:00.000+02:00", "Task"), tpage("Pay bill", "2026-12-17", "Task")]
const tr = await L.loadTasks(true)
ok(tr.tasks.length === 1 && tr.tasks[0].n === "Pay bill", "W22 timed Task rows leave the tasks list: " + tr.tasks.map(t => t.n))
// W23 the Google address can be cleared
ok(typeof L.clearIcs === "function", "W23 clearIcs exists")
if (typeof L.clearIcs === "function") { kc.gcal_ics = "https://x/basic.ics"; L.clearIcs(); ok(!L.gcalUrl(), "W23 Google address cleared") }
console.log(fails ? "FAILED " + fails : "ALL PASS")
if (fails) process.exit(1)
