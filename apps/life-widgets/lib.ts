// Shared data + helpers for the Life Widgets (Tasks + Calendar).

// The Notion Tasks database is found by name with the user's token (no ids in this public code), then remembered on the phone.
const NV = "2025-09-03"
const DS_KEY = "tasksDs"
async function findTasksDs(t: string): Promise<string> {
  const r = await fetch("https://api.notion.com/v1/search", { method: "POST", headers: { "Authorization": "Bearer " + t, "Notion-Version": NV, "Content-Type": "application/json" }, body: JSON.stringify({ query: "Tasks", filter: { property: "object", value: "data_source" } }) })
  if (!r.ok) throw new Error(`Notion ${r.status}`)
  const res: any = await r.json()
  const hit = (res.results ?? []).find((d: any) => d?.properties?.["Task name"] && d?.properties?.["Due"])
  if (!hit) throw new Error("No Tasks database found. In Notion, share the Tasks database with the integration.")
  Storage.set(DS_KEY, hit.id); return hit.id
}
async function tasksDs(): Promise<string> {
  const id = Storage.get<string>(DS_KEY); if (id) return id
  const t = token(); if (!t) throw new Error("No Notion token. Open the LifeWidgets script once to set it up.")
  return findTasksDs(t)
}
// Every colour is a pair: iPhone shows the first in light mode and the second in dark mode, by its own setting. N = the dashboard's dark colours.
export const two = (light: string, dark: string) => ({ light, dark })
export const N = { bg: "#1c1c1e", tx: "#f4f4f5", mut: "#a1a1aa", soft: "#8a8a93", pri: "#5b9bff", priBg: "#1d2a40", red: "#f28b82", redBg: "#3b2422", chip: "#2c2c30", line: "#2e2e33", btn: "#2f6fe0", sel: "#323238", on: "#4a4a50", chipTx: "#d4d4d8", off: "#6b6b74", hol: "#f0b35e", white: "#ffffff" }
// Tasks and Calendar widgets. They are dark in light mode too, in their own colours.
export const C = {
  bg: two("#1f1f1f", N.bg), row: two("#262626", N.chip), text: two("#ececec", N.tx), dim: two("#8a8a8a", N.mut), box: two("#8a8a8a", N.soft), task: two("#5b93dc", N.pri), over: two("#ff7369", N.red), ev: two("#9085e9", N.mut), evT: two("#d6d1ff", N.tx), hol: two("#e8c98c", N.hol), holDot: two("#d9b26a", N.hol), today: two("#3987e5", N.pri), left: two("#9ac2ec", N.pri),
  bar: two("#1a1a1a", N.chip), group: two("#b5b5b5", N.mut), overBg: two("#4a2e2c", N.redBg), taskBg: two("#2b3646", N.priBg), nBg: two("#363636", N.chip), turn: two("#2c2c2c", N.chip), turnTx: two("#cfcfcf", N.tx), turnOff: two("#444", N.off), tabOn: two("#2f2f2f", N.on), warn: two("#e9b35c", N.hol), addDay: two("#5d5d5d", N.mut), sel: two("#2a2a2a", N.chip), ring: two("#2d5d96", N.pri), num: two("#d4d4d4", N.tx), past: two("#6f6f6f", N.soft), white: two("#ffffff", N.white),
  strike: "#8a8a8a", // the line through a word takes one colour only
}
export const TOPICS: Record<string, string> = { "Finance": "$", "Code": "{ }", "Job Search": "💼", "Admin": "📄", "Health": "⚕", "Home": "⌂", "Other": "•" }
const TAGS: [RegExp, string][] = [[/^(job|work|cv|עבודה|ראיון)/i, "Job Search"], [/^(health|doc|רופא|בריאות)/i, "Health"], [/^(home|בית)/i, "Home"], [/^(code|dev|קוד)/i, "Code"], [/^(fin|money|כסף|כספים)/i, "Finance"], [/^(admin|טופס|מסמך)/i, "Admin"], [/^(other|אחר)/i, "Other"]]
// Events = big occasions only (appointments stay tasks). Holidays = holiday calendars.
const BIG = /wedding|flight|birthday|concert|party|trip|vacation|conference|festival|bar mitzvah|חתונה|חינה|טיסה|יום הולדת|יומולדת|הופעה|מסיבה|טיול|חופשה|כנס|בר מצווה|בת מצווה/i
// Google's "Holidays in Israel" also holds Christian, Muslim and Druze days. As on the dashboard, those are left out, in English and in Hebrew.
// Only ever asked about events of a holiday calendar, so an event of your own with such a word always shows.
const NOT_OURS = new RegExp("christmas|catholic|protestant|orthodox|armenian|epiphany|easter|good friday|holy saturday|palm sunday|maundy|annunciation|ascension|pentecost|boxing day|^[^A-Za-zא-ת]*new year|old new year|\\beid\\b|\\bid al|al.qadr|ramadan|al isra|mi.?raj|muharram|asho?ura|hijri|islamic|mawlid|prophet|khader|nabi|druze|women.?s day|may day|labou?r day|victory day|valentine|halloween|all saints|assumption|ash wednesday|holy friday|whit " +
  "|המולד|כריסטמס|קריסטמס|קתולי|פרוטסטנט|אורתודו[קכ]ס|ארמני|נוצרי|התגלות|אפיפני|פסחא|שישי הטוב|שישי הקדוש|(^|[^א-ת])ישו([^א-ת]|$)|השבת הקדושה|שבת הקדושה|חמישי הקדוש|הדקלים|כפות התמרים|הבשורה|השמיימה|חג העליי?ה|פנטקוסט|בוקסינג|השנה האזרחית|השנה הלועזית?|שנה אזרחית?|השנה החדשה|נובי.?גוד|סילבסטר" +
  "|מוסלמי|אי?סלאמי|אל.קדר|(^|[^א-ת])עיד([^א-ת]|$)|רמד[א]?ן|אסרא|מעראג|מוחרם|עאשורא|היג.רי|הג.רי|חג הקו?רבן|שבירת הצום|נביא|(^|[^א-ת])נבי([^א-ת]|$)|שועיי?ב|סבלאן|ח.?דר|דרוזי|יום האי?שה|(האחד|אחד|1) [בל]מאי|הפועלים|יום הנשים|הני?צחון|ולנטיין|האלווין|כל הקדושים", "i")
const OURS = /shavuot|rosh hashan|jewish|new year.{0,9}trees|שבועות|לאילנות/i // a Jewish day that also names another one, like "Shavuot (Pentecost)"
export const notOurs = (title: string) => NOT_OURS.test(title ?? "") && (!OURS.test(title) || /נוצרי|פנטקוסט|orthodox|catholic|protestant|christian/i.test(title))
const HOLCAL = /holidays|חגים|חגי ישראל|jewish/i // all-day entries of these calendars only: a calendar named "Israel Cohen" is a person's
export const ICON: [RegExp, string][] = [[/wedding|חתונה|חינה/i, "💍"], [/flight|טיסה/i, "✈"], [/birthday|יום הולדת|יומולדת/i, "🎂"], [/concert|הופעה/i, "🎤"], [/party|מסיבה/i, "🎉"], [/trip|vacation|טיול|חופשה/i, "🧳"], [/mitzvah|מצווה/i, "🎊"], [/conference|כנס/i, "🎟"]]

export type Task = { id: string; n: string; due: string | null; tm: string | null; tp: string; myDay: boolean; st?: string }
export type Ev = { day: string; title: string; tm: string; hol: boolean; ic: string; eid?: string; src?: "notion" | "google" | "phone" }

export const pad = (n: number) => String(n).padStart(2, "0")
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayKey = () => ymd(new Date())
export const addDays = (k: string, n: number) => { const d = new Date(k + "T12:00:00"); d.setDate(d.getDate() + n); return ymd(d) }
const DN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
export const dayLabel = (k: string) => { const t = todayKey(); if (k === t) return "Today"; if (k === addDays(t, 1)) return "Tomorrow"; const d = new Date(k + "T12:00:00"); return `${DN[d.getDay()]} ${d.getDate()}` }
export const shortDate = (k: string) => { const d = new Date(k + "T12:00:00"); return `${MN[d.getMonth()]} ${d.getDate()}` }
export const headDate = () => { const d = new Date(); return `${DN[d.getDay()]}, ${MN[d.getMonth()]} ${d.getDate()}` }

// ---------- state kept between taps ----------
export type UI = { tab: "today" | "next" | "all"; page: Record<string, number>; calSel: string | null; calMonth: number; wkSel: string | null; day?: string }
// A picked day / month / page lasts until midnight; a new day starts back on today.
export const getUI = (): UI => {
  const u = Storage.get<UI>("ui"), d = { tab: "today", page: {}, calSel: null, calMonth: 0, wkSel: null } as UI
  return !u ? d : u.day === todayKey() ? u : { ...d, tab: u.tab }
}
export const setUI = (p: Partial<UI>) => Storage.set("ui", { ...getUI(), ...p, day: todayKey() })
// Groups closed on the Home widget. Kept until opened again, also after a refresh and on other days.
export const getFold = (): Record<string, 1> => Storage.get<Record<string, 1>>("fold") ?? {}
// Optimistic ticks: shown at once, kept until Notion agrees (max 15 min)
export type Ov = Record<string, { done: boolean; at: number; t?: Task; hid?: boolean }>
export const getOv = (): Ov => Storage.get<Ov>("ov") ?? {}
export const setOv = (o: Ov) => Storage.set("ov", o)
// A ticked task stays in its place this long, with Undo on it, then it hides. Too short, and the list moves up under the finger:
// a second tap on the same spot then lands on the next task. All ticked tasks leave together, a minute after the last tick, so a tick never moves the list.
export const UNDO_MS = 60e3
// The last tap per task (kept 15 min). Lets an earlier, slower Notion write be corrected to the last tap.
type Want = Record<string, { done: boolean; at: number }>
export const getWant = (id: string) => (Storage.get<Want>("want") ?? {})[id] ?? null
export const setWant = (id: string, done: boolean, at: number) => {
  const w = Storage.get<Want>("want") ?? {}; for (const k in w) if (at - w[k].at > 15 * 60e3) delete w[k]
  w[id] = { done, at }; Storage.set("want", w)
}
const OV_MAX = 15 * 60e3
export type Row = Task & { done: boolean }
// Merge the open Notion tasks with recent ticks. Mutates ov (drops finished entries); changed = ov needs saving.
export function mergeTicks(tasks: Task[], ov: Ov, now: number): { rows: Row[]; changed: boolean; nextHide: number | null } {
  const rows: Row[] = tasks.map(t => ({ ...t, done: false })), hide = new Set<string>(); let changed = false, nextHide: number | null = null
  const last = Math.max(0, ...Object.values(ov).filter(o => o.done).map(o => o.at))
  for (const id in ov) {
    const o = ov[id], inList = rows.find(r => r.id === id)
    if (now - o.at > OV_MAX || (!o.done && inList)) { delete ov[id]; changed = true; continue }
    if (o.done) {
      if (o.hid || now - last >= UNDO_MS) { if (!o.hid) { o.hid = true; changed = true } hide.add(id); continue } // undo time over: hide it, for good
      nextHide = last + UNDO_MS
      if (inList) inList.done = true; else if (o.t) rows.push({ ...o.t, id, done: true })
    } else if (!inList && o.t) rows.push({ ...o.t, id, done: false })     // unticked after Notion already dropped it
  }
  return { rows: rows.filter(r => !hide.has(r.id)), changed, nextHide }
}

// ---------- Notion ----------
export const token = () => Keychain.get("notion_token")
async function notion(path: string, method: string, body?: any) {
  const t = token(); if (!t) throw new Error("No Notion token. Open the LifeWidgets script once to set it up.")
  const r = await fetch("https://api.notion.com/v1/" + path, { method, headers: { "Authorization": "Bearer " + t, "Notion-Version": NV, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
  if (!r.ok) throw new Error(`Notion ${r.status}: ${(await r.text()).slice(0, 160)}`)
  return r.json()
}
const prop = (p: any, k: string) => p?.properties?.[k]
// A row is a calendar event when it is Type=Event with a date, or its Due has a time (a fixed time = an event).
const isEvPage = (p: any) => { const due: string | null = prop(p, "Due")?.date?.start ?? null; return !!due && (prop(p, "Type")?.select?.name === "Event" || due.length > 10) }
function toTask(p: any): Task {
  const due: string | null = prop(p, "Due")?.date?.start ?? null
  const at = due && due.length > 10 ? new Date(due) : null // timed: show in phone's local time
  return { id: p.id, n: (prop(p, "Task name")?.title ?? []).map((x: any) => x.plain_text).join("") || "Untitled", due: at ? ymd(at) : due, tm: at ? `${pad(at.getHours())}:${pad(at.getMinutes())}` : null, tp: prop(p, "Topic")?.select?.name ?? "Other", myDay: !!prop(p, "My Day")?.checkbox, st: prop(p, "Status")?.status?.name }
}
// What counts as open, the same as the dashboard. Done alone isn't enough: archived rows often keep it unticked.
const OPEN = { or: [{ property: "Status", status: { equals: "Not started" } }, { property: "Status", status: { equals: "In progress" } }] }
const RULE = 4 // 3: tasks carry their status too. 4: what was finished today is read too. raise it when the rule above changes, so a list saved under the old rule is dropped
// Taps re-draw from cache (instant); Notion is re-read at most every 5 min.
const FRESH = 5 * 60e3
// A tap redraws from what is saved: reading Notion or Google again at that moment would delay the tick and could move the rows under the finger.
export const keepCache = () => {
  if (Storage.get("tasks") && Storage.get("tasksAt")) Storage.set("tasksAt", Date.now())
  const c = Storage.get<Record<string, any>>("evc"); if (c) { for (const k in c) c[k].at = Date.now(); Storage.set("evc", c) }
}
// A fixed height over the full width. Scripting takes either width/height or min/max in one frame: with both it drops the width and the alignment.
export const wide = (h: number, alignment: string = "center"): any => ({ minHeight: h, maxHeight: h, maxWidth: "infinity", alignment })
export const halfCache = () => { if (Storage.get("tasksAt")) Storage.set("tasksAt", Date.now() - FRESH + 20e3)
  const c = Storage.get<Record<string, any>>("evc"); if (c) { for (const k in c) c[k].at = Math.min(c[k].at, Date.now() - FRESH + 20e3); Storage.set("evc", c) } }
export const clearCache = () => { Storage.remove("tasksAt"); Storage.remove("evc") }
const later = (a: string, b: string) => a > b ? a : b
// when the shown tasks were last read, for the offline line
export const tasksFrom = () => { const at = Storage.get<number>("tasksOk"); if (!at) return ""; const d = new Date(at); return d.toDateString() === new Date().toDateString() ? hm(d) : shortDate(ymd(d)) }
// to = the last day a widget needs (a month further ahead reads further)
export async function loadTasks(force = false, to = ""): Promise<{ tasks: Task[]; stale: boolean; err?: string }> {
  const old = Storage.get<number>("tasksRule")
  if (old !== RULE) { for (const k of old && old > 1 ? ["tasksAt"] : ["tasks", "tasksAt", "tasksOk"]) Storage.remove(k); Storage.set("tasksRule", RULE) }
  const at = Storage.get<number>("tasksAt"), cached = Storage.get<Task[]>("tasks")
  if (!force && cached && at && Date.now() - at < FRESH && (!to || (Storage.get<string>("tasksTo") ?? "") >= to)) return { tasks: cached, stale: false }
  try {
    const horizon = later(addDays(todayKey(), 92), to)
    const read = async () => { const out: Task[] = []; let cursor: string | undefined
    do {
      const res: any = await notion(`data_sources/${await tasksDs()}/query`, "POST", {
        page_size: 100, start_cursor: cursor,
        filter: { and: [{ property: "Done", checkbox: { equals: false } }, OPEN,
          { or: [{ property: "Due", date: { on_or_before: horizon } }, { property: "My Day", checkbox: { equals: true } }] }] },
        sorts: [{ property: "Due", direction: "ascending" }]
      })
      // events (dated Event rows, timed rows) show in the calendar, not here; undated Event rows stay tasks
      out.push(...res.results.filter((p: any) => !isEvPage(p)).map(toTask)); cursor = res.has_more ? res.next_cursor : undefined
    } while (cursor && out.length < 300)
    return out }
    const [out] = await withTimeout(Promise.all([read(), withTimeout(readDone(), 5e3).catch(() => {})]), READ_MS)
    Storage.set("tasks", out); Storage.set("tasksAt", Date.now()); Storage.set("tasksOk", Date.now()); Storage.set("tasksTo", horizon); Storage.remove("taskErr"); return { tasks: out, stale: false }
  } catch (e: any) { const err = String(e?.message ?? e); Storage.set("taskErr", err); return { tasks: Storage.get<Task[]>("tasks") ?? [], stale: true, err } }
}
// st = the status it had, so undo puts back In progress too
// ---------- finished today ----------
// Notion keeps no completion date, so this is Status Done and edited today (as on the dashboard): an old finished task that was edited today counts too.
// Events are left out. re = reopened from this list: they keep their place in it, unticked, until it is opened again.
type Done = { day: string; list: Task[]; re: Record<string, 1> }
const getDone = (): Done => { const d = Storage.get<Done>("doneT"); return d?.day === todayKey() ? d : { day: todayKey(), list: [], re: {} } }
async function readDone() {
  const res: any = await notion(`data_sources/${await tasksDs()}/query`, "POST", { page_size: 100,
    filter: { and: [{ property: "Status", status: { equals: "Done" } }, { timestamp: "last_edited_time", last_edited_time: { on_or_after: new Date(todayKey() + "T00:00:00").toISOString() } }] },
    sorts: [{ timestamp: "last_edited_time", direction: "descending" }] })
  const old = getDone(), open = donePage() > 0, want = (t: Task) => getWant(t.id)?.done, st = (id: string) => old.list.find(t => t.id === id)?.st
  const now: Task[] = res.results.filter((p: any) => !isEvPage(p) && prop(p, "Type")?.select?.name !== "Event").map((p: any) => ({ ...toTask(p), st: st(p.id) })), has = (l: Task[], t: Task) => l.some(x => x.id === t.id)
  // taps made while this was being read win; an open list keeps its order, so nothing moves under the finger
  const kept = old.list.filter(t => open ? has(now, t) || old.re[t.id] || want(t) : want(t) && !has(now, t)), list = [...kept, ...now.filter(t => !has(kept, t))]
  Storage.set("doneT", { day: todayKey(), list, re: Object.fromEntries(list.filter(t => want(t) === false || (open && old.re[t.id] && !want(t))).map(t => [t.id, 1])) })
}
// The list closes by itself two minutes after the last tap in it, so it never hides the open tasks for the rest of the day.
export const DONE_KEY = "homeDone", DONE_MS = 2 * 60e3 // page 0 = closed, 1 = the first page
export const touchDone = () => Storage.set("doneAt", Date.now())
export const doneUntil = () => (Storage.get<number>("doneAt") ?? 0) + DONE_MS
export const donePage = () => Date.now() < doneUntil() && getDone().list.length ? getUI().page[DONE_KEY] ?? 0 : 0
export function tickDone(id: string, done: boolean, t?: Task) {
  const d = getDone(); if (done) { delete d.re[id]; if (t?.id && !d.list.some(x => x.id === id)) d.list.unshift(t) } else if (d.list.some(x => x.id === id)) d.re[id] = 1
  Storage.set("doneT", d)
}
// ↻: what was ticked leaves the list at once. A tick that Notion refuses later still comes back (ToggleTask drops it from ov).
export const hideTicked = () => { const o = getOv(); for (const k in o) if (o[k].done) o[k].hid = true; setOv(o) }
export const tidyDone = () => { const d = getDone(); Storage.set("doneT", { ...d, list: d.list.filter(t => !d.re[t.id]), re: {} }) }
// here = the ticked tasks that still stand in the open list, with Undo. show: the line appears only once one has left it, so a first tick moves nothing.
export function doneToday(here: string[] = []): { rows: Row[]; n: number; show: boolean } {
  const d = getDone(), rows = d.list.map(t => ({ ...t, done: !d.re[t.id] })), fin = rows.filter(t => t.done)
  return { rows, n: fin.length, show: fin.some(t => !here.includes(t.id)) }
}
export async function setDone(id: string, done: boolean, st?: string) {
  await notion(`pages/${id}`, "PATCH", { properties: { "Done": { checkbox: done }, "Status": { status: { name: done ? "Done" : st ?? "Not started" } } } })
}
export async function createTask(name: string, due: string, topic: string) {
  return notion("pages", "POST", { parent: { type: "data_source_id", data_source_id: await tasksDs() }, properties: { "Task name": { title: [{ text: { content: name } }] }, "Due": { date: { start: due } }, "Topic": { select: { name: topic } }, "Type": { select: { name: "Task" } } } })
}
export async function testToken(t: string) {
  try { await findTasksDs(t); return "ok" }
  catch (e: any) { const m = String(e?.message ?? ""); return /^Notion \d+$/.test(m) ? `${m.replace("Notion", "Notion said")}. Check the token and that the Tasks database is shared with the integration.` : m }
}

// ---------- typed text: "call landlord מחר #home" ----------
const WD: Record<string, number> = { sunday: 0, ראשון: 0, monday: 1, שני: 1, tuesday: 2, שלישי: 2, wednesday: 3, רביעי: 3, thursday: 4, חמישי: 4, friday: 5, שישי: 5, saturday: 6, שבת: 6 }
// base = the day picked in the calendar widget; date words (מחר, Sunday…) still count from today
export function parseTask(text: string, base?: string) {
  let t = " " + text.trim() + " ", due = todayKey(), topic = "Other"; const t0 = t
  const tag = t.match(/#(\S+)/); if (tag) { const f = TAGS.find(([re]) => re.test(tag[1])); if (f) topic = f[1]; t = t.replace(tag[0], " ") }
  if (/\s(מחרתיים|day after tomorrow)\s/i.test(t)) { due = addDays(due, 2); t = t.replace(/\s(מחרתיים|day after tomorrow)\s/i, " ") }
  else if (/\s(מחר|tomorrow)\s/i.test(t)) { due = addDays(due, 1); t = t.replace(/\s(מחר|tomorrow)\s/i, " ") }
  else if (/\s(היום|today)\s/i.test(t)) t = t.replace(/\s(היום|today)\s/i, " ")
  else if (/\s(שבוע הבא|next week)\s/i.test(t)) { due = addDays(due, 7); t = t.replace(/\s(שבוע הבא|next week)\s/i, " ") }
  else for (const k in WD) { const re = new RegExp(`\\s(on |next |ב?יום |ב)?${k}\\s`, "i"); if (re.test(t)) { const now = new Date().getDay(); due = addDays(due, ((WD[k] - now + 7) % 7) || 7); t = t.replace(re, " "); break } }
  const said = t.replace(/\s+/g, " ") !== t0.replace(/#\S+/, " ").replace(/\s+/g, " ")
  if (!said && base) due = base
  return { name: t.replace(/\s+/g, " ").trim(), due, topic }
}

// ---------- Calendar: Notion events + Google (secret iCal address) + iPhone Calendar ----------
// Each source is read on its own; the same event shows once (same id, same day+time, or same day+title).
// If a source can't be read, its last good list is used and the widget says since when.
export const gcalUrl = () => Keychain.get("gcal_ics")
export const clearIcs = () => { Keychain.remove ? Keychain.remove("gcal_ics") : Keychain.set("gcal_ics", ""); Storage.remove("evSrc_google"); Storage.remove("evOk_google"); clearCache() }
const norm = (s: string) => (s ?? "").toLowerCase().replace(/[^0-9a-z֐-׿]+/g, "")
const evIcon = (title: string, hol: boolean) => hol ? "✦" : (ICON.find(([re]) => re.test(title))?.[1] ?? (BIG.test(title ?? "") ? "★" : "●"))
const hm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
type Src = { at: number; list: Ev[] }
const okAt = (k: string) => Storage.get<number>("evOk_" + k) ?? 0
// A widget has seconds to draw: a source slower than this counts as failed (its last good list is shown with a warning).
export const READ_MS = 12e3, ICS_MAX = 8e6
export const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> => new Promise((ok, no) => {
  const t = setTimeout(() => no(new Error("timed out")), ms); p.then(v => { clearTimeout(t); ok(v) }, e => { clearTimeout(t); no(e) })
})
// read one source; on failure use the last good list of this range (or whatever other ranges hold) and note the failure
async function source(k: string, range: string, read: () => Promise<Ev[]>): Promise<{ list: Ev[]; failed: boolean }> {
  try { const list = await withTimeout(read(), READ_MS); const old = kept(k); delete old[range]
    Storage.set("evSrc_" + k, Object.fromEntries([...Object.entries(old).slice(-3), [range, list]])); Storage.set("evOk_" + k, Date.now()); return { list, failed: false } }
  catch (e) { const old = kept(k); return { list: old[range] ?? Object.values(old).flat(), failed: true } }
}
const kept = (k: string): Record<string, Ev[]> => { const v = Storage.get<any>("evSrc_" + k); return Array.isArray(v) ? { "": v } : v ?? {} }
// An event of several days shows on each of them; the days after the first have no time. until = its last day. One that only runs past midnight stays on its own day.
const spread = (e: Ev, until: string): Ev[] => { const out = [e]
  for (let i = 1, k = addDays(e.day, 1); k <= until && i < 60; i++, k = addDays(k, 1)) out.push({ ...e, day: k, tm: "", eid: e.eid ? `${e.eid}+${i}` : e.eid })
  return out }
const lastDay = (s: Date, e: Date, allDay: boolean) => { const last = new Date(e.getTime() - 1); return e > s && (allDay || e.getTime() - s.getTime() >= 864e5) ? ymd(last) : ymd(s) } // an end at midnight belongs to the day before
// Notion rows that are events (see isEvPage). Holiday copies (ids like 20261225_… / holiday-…) are skipped.
export function notionToEv(p: any): Ev | null {
  const due: string | null = prop(p, "Due")?.date?.start ?? null, eid: string = (prop(p, "Event ID")?.rich_text ?? []).map((x: any) => x.plain_text).join("")
  if (!due || !isEvPage(p) || /^(\d{8}_|holiday-)/.test(eid)) return null
  const at = due.length > 10 ? new Date(due) : null, title = (prop(p, "Task name")?.title ?? []).map((x: any) => x.plain_text).join("") || "Event"
  return { day: at ? ymd(at) : due.slice(0, 10), title, tm: at ? hm(at) : "", hol: false, ic: evIcon(title, false), eid, src: "notion" }
}
async function readNotion(from: string, to: string): Promise<Ev[]> {
  if (!token()) throw new Error("no token")
  const out: Ev[] = []; let cursor: string | undefined
  do {
    const res: any = await notion(`data_sources/${await tasksDs()}/query`, "POST", { page_size: 100, start_cursor: cursor,
      filter: { and: [{ property: "Due", date: { on_or_after: addDays(from, -1) } }, { property: "Due", date: { on_or_before: to } }, { or: [...OPEN.or, { property: "Status", status: { equals: "Done" } }] }] } })
    for (const p of res.results) { const e = notionToEv(p), end: string | null = prop(p, "Due")?.date?.end ?? null
      if (!e || (e.day >= todayKey() && (prop(p, "Done")?.checkbox || prop(p, "Status")?.status?.name === "Done"))) continue // a finished event stays on the days that passed, as in any calendar
      out.push(...spread(e, end && !e.tm ? end.slice(0, 10) : end ? lastDay(new Date(prop(p, "Due").date.start), new Date(end), false) : e.day)) }
    cursor = res.has_more ? res.next_cursor : undefined
  } while (cursor && out.length < 300)
  return out
}
// iCal: one-off events (and moved single instances). Repeating events still come from the iPhone Calendar.
// The secret address returns all history (can be MBs): one pass over the text, no whole-file copies, only the fields we use.
const ICS_KEYS = new Set(["DTSTART", "DTEND", "SUMMARY", "UID", "RRULE", "STATUS", "RECURRENCE-ID"])
const ICS_TIME = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?$/
export function parseICS(txt: string, from: string, to: string): Ev[] {
  const out: Ev[] = []
  let cur: Record<string, string> | null = null, inner = 0 // inner: depth of blocks inside the event (VALARM …), skipped
  const unesc = (s: string) => s.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1")
  const icsTime = (v: string) => (v.match(/(\d{8}(T\d{6}Z?)?)$/) ?? [])[1] ?? ""
  const end = (c: Record<string, string>) => {
    const m = (c.DTSTART ?? "").match(ICS_TIME)
    if (!m || c.RRULE || (c.STATUS ?? "").toUpperCase() === "CANCELLED") return
    const when = (m: RegExpMatchArray) => m[7] ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0)) // TZID times: read as phone time
    const e = (c.DTEND ?? "").match(ICS_TIME), s = when(m), day = ymd(s), tm = m[4] ? hm(s) : "", until = e ? lastDay(s, when(e), !m[4]) : day
    if (day >= to || until < from) return
    const title = unesc(c.SUMMARY ?? "") || "(event)", uid = (c.UID ?? "").replace(/@google\.com$/, ""), rid = c["RECURRENCE-ID"]
    out.push(...spread({ day, title, tm, hol: false, ic: evIcon(title, false), eid: rid ? uid + "_" + rid : uid, src: "google" }, until).filter(x => x.day >= from && x.day < to))
  }
  const take = (ln: string) => {
    if (ln === "BEGIN:VEVENT") { cur = {}; inner = 0; return }
    if (!cur) return
    if (ln === "END:VEVENT") { end(cur); cur = null; return }
    if (ln.startsWith("BEGIN:")) { inner++; return }
    if (ln.startsWith("END:")) { if (inner) inner--; return }
    if (inner) return
    const i = ln.indexOf(":"); if (i <= 0) return
    const name = ln.slice(0, i), key = name.split(";")[0]
    if (ICS_KEYS.has(key)) cur[key] = key === "DTSTART" || key === "DTEND" || key === "RECURRENCE-ID" ? icsTime(ln.slice(i + 1)) : ln.slice(i + 1)
  }
  let pos = 0, line = ""
  while (pos < txt.length) {
    let nl = txt.indexOf("\n", pos); if (nl < 0) nl = txt.length
    let raw = txt.slice(pos, nl); if (raw.endsWith("\r")) raw = raw.slice(0, -1)
    pos = nl + 1
    if (raw[0] === " " || raw[0] === "\t") { line += raw.slice(1); continue } // folded line
    if (line) take(line)
    line = raw
  }
  if (line) take(line)
  return out
}
async function readGoogle(from: string, to: string): Promise<Ev[]> {
  const u = gcalUrl(); if (!u) throw new Error("no address")
  const txt = await fetchIcs(u)
  return parseICS(txt, from, to)
}
// Errors never carry the address (it is a secret).
async function fetchIcs(u: string): Promise<string> {
  const r = await fetch(u, { cache: "no-store", headers: { "Cache-Control": "no-cache", Pragma: "no-cache" } } as any); if (!r.ok) throw new Error("Google " + r.status)
  if (Number(r.headers?.get?.("content-length") ?? 0) > ICS_MAX) throw new Error("calendar too big")
  const txt = await r.text(); if (txt.length > ICS_MAX) throw new Error("calendar too big")
  if (!txt.includes("BEGIN:VCALENDAR")) throw new Error("not a calendar")
  return txt
}
async function readPhone(s: Date, e: Date): Promise<Ev[]> {
  const list = await CalendarEvent.getAll(s, e), out: Ev[] = []
  for (const x of list) {
    const hol = !!x.isAllDay && HOLCAL.test(x.calendar?.title ?? ""), d = new Date(x.startDate)
    out.push(...spread({ day: ymd(d), title: x.title, tm: x.isAllDay ? "" : hm(d), hol, ic: evIcon(x.title, hol), src: "phone" }, x.endDate ? lastDay(d, new Date(x.endDate), !!x.isAllDay) : ymd(d)))
  }
  return out
}
// Two titles name the same event when one holds the other (after dropping emoji, spaces and signs).
const sameName = (a: string, b: string) => { a = norm(a); b = norm(b); return a === b || (a.length > 3 && b.length > 3 && (a.includes(b) || b.includes(a))) }
// Merge in order Google → Notion → iPhone, so a moved Google event wins over a stale Notion row. One item per event:
// same id; or same day, a matching title and the same time (or one has no time); or same day + time from two sources
// when either is a Notion row without an Event ID. Same title at two times = two events. Holidays never hide events.
type Seen = { t: string; tm: string; g: number; loose: boolean }
export function mergeEvents(groups: Ev[][]): Ev[] {
  const out: Ev[] = [], ids = new Set<string>(), holSeen = new Set<string>(), byDay = new Map<string, Seen[]>()
  groups.forEach((list, g) => { for (const e of list) {
    if (e.hol) { if (notOurs(e.title)) continue // here, so lists saved before are filtered too
      const k = e.day + "|" + norm(e.title); if (!holSeen.has(k)) { holSeen.add(k); out.push(e) } continue }
    if (e.eid && ids.has(e.eid)) continue
    const day = byDay.get(e.day) ?? [], loose = e.src === "notion" && !e.eid
    const dup = day.some(x => {
      const sameTm = x.tm === e.tm || !x.tm || !e.tm
      if (sameTm && norm(x.t) === norm(e.title)) return true
      if (x.g === g) return false // within one source only exact copies collapse
      return (sameTm && sameName(x.t, e.title)) || (!!e.tm && x.tm === e.tm && (loose || x.loose))
    })
    if (dup) continue
    if (e.eid) ids.add(e.eid); day.push({ t: e.title, tm: e.tm, g, loose }); byDay.set(e.day, day); out.push(e)
  } })
  return out.sort((a, b) => (a.day + (a.tm || "00:00")).localeCompare(b.day + (b.tm || "00:00")))
}
// Google's secret iCal address can lag hours behind the calendar. When the iPhone shows the same Google calendar
// (most of Google's events are on the iPhone at the same day and time), the iPhone is the current copy: a Google event
// with no match there was moved or deleted, so it is left out. A calendar the iPhone doesn't have is never touched.
export function behindPhone(g: Ev[], p: Ev[]): Ev[] {
  const at = (e: Ev) => e.day + "|" + e.tm, onPhone = new Map<string, string[]>()
  for (const e of p) if (!e.hol) { const k = at(e); onPhone.set(k, [...(onPhone.get(k) ?? []), e.title]) }
  const has = (e: Ev) => (onPhone.get(at(e)) ?? []).some(t => sameName(t, e.title))
  const id = (e: Ev) => (e.eid ?? e.title).split("+")[0], all = new Set<string>(), hit = new Set<string>() // an event of several days counts once
  for (const e of g) if (!e.hol) { all.add(id(e)); if (has(e)) hit.add(id(e)) }
  if (hit.size < 2 || hit.size < all.size * 0.6) return g
  return g.filter(e => e.hol || has(e))
}
// "" when all fine; else a short line with the oldest good time
export const evWarn = () => Storage.get<string>("evWarn") ?? ""
const EV_RULE = 3 // raise it when what counts as an event changes: the merged list is then made again at once
export async function loadEvents(from: string, days: number, force = false): Promise<Ev[]> {
  if (Storage.get<number>("evRule") !== EV_RULE) { Storage.remove("evc"); Storage.set("evRule", EV_RULE) }
  const key = from + "|" + days; let evc = Storage.get<Record<string, Src>>("evc") ?? {}
  if (!force && evc[key] && Date.now() - evc[key].at < FRESH) return evc[key].list
  if (force) evc = evc[key] ? { [key]: evc[key] } : {} // the other months are read again too, when they open
  const to = addDays(from, days), s = new Date(from + "T00:00:00"), e = new Date(to + "T00:00:00")
  const [g, n, p] = await Promise.all([
    gcalUrl() ? source("google", key, () => readGoogle(from, to)) : Promise.resolve({ list: [] as Ev[], failed: false }),
    source("notion", key, () => readNotion(from, to)),
    source("phone", key, () => readPhone(s, e))])
  const inRange = (l: Ev[]) => l.filter(x => x.day >= from && x.day < to)
  const gl = g.failed || p.failed ? inRange(g.list) : behindPhone(inRange(g.list), inRange(p.list))
  const out = mergeEvents([gl, inRange(n.list), inRange(p.list)])
  const bad = ([["notion", n], ["google", g], ["phone", p]] as const).filter(([, r]) => r.failed)
  if (bad.length) {
    const t = Math.min(...bad.map(([k]) => okAt(k)).filter(x => x > 0)), d = isFinite(t) ? new Date(t) : null
    Storage.set("evWarn", `${bad.map(([k]) => k === "notion" ? "Notion" : k === "google" ? "Google" : "iPhone calendar").join(" + ")} not updated` + (d ? ` since ${d.toDateString() === new Date().toDateString() ? hm(d) : shortDate(ymd(d)) + " " + hm(d)}` : ""))
  } else Storage.remove("evWarn")
  for (const k in evc) if (Date.now() - evc[k].at >= FRESH) delete evc[k]
  evc[key] = { at: Date.now() - (bad.length ? FRESH - 60e3 : 0), list: out } // after a failed read, try again in a minute
  Storage.set("evc", evc); return out
}
export async function testIcs(u: string) {
  try { await withTimeout(fetchIcs(u), READ_MS); return "ok" }
  catch (e: any) {
    const m = String(e?.message ?? "")
    if (/^Google \d+$/.test(m)) return `${m.replace("Google", "Google said")}. Copy the "Secret address in iCal format" again.`
    if (m === "not a calendar") return "That address didn't return a calendar."
    if (m === "calendar too big" || m === "timed out") return `Google ${m}. Try again later.`
    return "Couldn't reach that address. Check it and the connection." // never echo the error: it may hold the address
  }
}
