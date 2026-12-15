// Review round 1 fixes (widget): symmetric same-time rule, title+time, phone warning, Status filter, timeout, size cap, no secret in errors.
process.env.TZ = "Asia/Jerusalem"
const store: Record<string, any> = {}, kc: Record<string, string> = {}
;(globalThis as any).Storage = { get: (k: string) => store[k] ?? null, set: (k: string, v: any) => { store[k] = JSON.parse(JSON.stringify(v)) }, remove: (k: string) => { delete store[k] } }
store.tasksDs = "test-ds" // the Tasks database id the widget found and remembered
;(globalThis as any).Keychain = { get: (k: string) => kc[k] ?? null, set: (k: string, v: string) => { kc[k] = v } }
let lastBody: any = null, phoneFail = false, icsMode: "ok" | "hang" | "big" | "err" = "ok"
const SECRET = "https://calendar.google.com/calendar/ical/me/private-SECRET/basic.ics"
;(globalThis as any).CalendarEvent = { getAll: async () => { if (phoneFail) throw new Error("denied"); return [] } }
;(globalThis as any).fetch = async (u: string, o: any) => {
  if (u.startsWith("https://api.notion.com")) { lastBody = JSON.parse(o.body); return { ok: true, json: async () => ({ results: [], has_more: false }) } }
  if (icsMode === "hang") return new Promise(() => {})
  if (icsMode === "err") throw new Error("connect failed to " + u)
  if (icsMode === "big") return { ok: true, headers: { get: (h: string) => h === "content-length" ? "90000000" : null }, text: async () => "BEGIN:VCALENDAR" }
  return { ok: true, text: async () => "BEGIN:VCALENDAR\r\nEND:VCALENDAR" }
}
const L = await import("../lib.ts")
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }
const E = (src: "google" | "notion" | "phone", title: string, tm: string, eid = "", day = "2026-12-18") => ({ day, title, tm, hol: false, ic: "●", eid, src })
// R1 Notion row without id BEFORE a phone item at the same time: shows once (rule is symmetric)
ok(L.mergeEvents([[], [E("notion", "ראיון", "10:00")], [E("phone", "Interview", "10:00")]]).length === 1, "R1 Notion no-id + phone same time shows once")
// R1b two phone events at the same time, both with other titles, still both show
ok(L.mergeEvents([[], [], [E("phone", "Dentist", "10:00"), E("phone", "Call bank", "10:00")]]).length === 2, "R1b two phone events same time both show")
// R2 same title, same day, different times = two events (any source mix)
ok(L.mergeEvents([[E("google", "Gym", "08:00", "g1")], [], [E("phone", "Gym", "19:00")]]).length === 2, "R2 same title at 08:00 and 19:00 both show")
ok(L.mergeEvents([[E("google", "Gym", "08:00", "g1"), E("google", "Gym", "19:00", "g2")]]).length === 2, "R2 same title twice in Google both show")
// R2b same title, one untimed: one event
ok(L.mergeEvents([[E("google", "Acme", "10:00", "g1")], [E("notion", "Acme", "")]]).length === 1, "R2b timed Google + untimed Notion same title shows once")
// R3 phone failure warned even with a Google address
kc.notion_token = "t"; kc.gcal_ics = SECRET; phoneFail = true; store.evc = null
await L.loadEvents("2026-12-01", 30)
ok(/iPhone calendar not updated/.test(L.evWarn()), "R3 phone failure warned with Google address: " + L.evWarn())
phoneFail = false
// R4 Notion events filter: only open statuses (Not started / In progress)
const f = JSON.stringify(lastBody?.filter ?? {})
ok(f.includes('"equals":"Not started"') && f.includes('"equals":"In progress"') && !f.includes("Archived"), "R4 Status filter = Not started or In progress")
// R5 a hanging Google read times out and is warned, not waited on forever
icsMode = "hang"; store.evc = null
const t0 = Date.now(); await L.loadEvents("2026-12-01", 30)
ok(Date.now() - t0 < L.READ_MS + 3000 && /Google not updated/.test(L.evWarn()), "R5 hanging Google read times out: " + L.evWarn())
// R6 a too-big calendar is refused
icsMode = "big"
ok((await L.testIcs(SECRET)).includes("too big"), "R6 too-big calendar refused")
// R7 errors never echo the secret address
icsMode = "err"
const msg = await L.testIcs(SECRET)
ok(!msg.includes("SECRET") && !msg.includes("calendar.google.com"), "R7 test error hides the address: " + msg)
icsMode = "ok"
ok(await L.testIcs(SECRET) === "ok", "R8 good address still tests ok")
console.log(fails ? `${fails} FAILED` : "ALL PASS"); process.exit(fails ? 1 : 0)
