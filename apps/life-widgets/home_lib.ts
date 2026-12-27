// The big "home" widget's logic, without any drawing: what each day holds and how the space is shared.
import { todayKey, addDays, ymd } from "./lib"
import type { Ev, Row } from "./lib"

export type Data = { evs: Ev[]; rows: Row[] }
export type Item = { e?: Ev; t?: Row }
const MF = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

export const evsOn = (evs: Ev[], k: string) => evs.filter(e => e.day === k && !e.hol)
export const holOn = (evs: Ev[], k: string) => evs.filter(e => e.day === k && e.hol)
export const isLate = (t: Row) => !!t.due && t.due < todayKey()
export const lateRows = (rows: Row[]) => rows.filter(isLate).sort((a, b) => a.due!.localeCompare(b.due!)) // oldest first, as in the dashboard
export const lateDays = (t: Row) => isLate(t) ? Math.round((new Date(todayKey() + "T12:00:00").getTime() - new Date(t.due! + "T12:00:00").getTime()) / 864e5) : 0
export const tasksOn = (rows: Row[], k: string) => { const T = todayKey(); return rows.filter(t => k === T ? (!t.due || t.due === T || (t.myDay && !isLate(t))) : t.due === k) }

// The boxes beside a date: open tasks in blue, late ones in red. All overdue tasks count on today, so a day that is over has no box. Ticked tasks don't count.
export function marksOn(rows: Row[], k: string): { n: number; red: boolean }[] {
  const T = todayKey(); if (k < T) return []
  const open = tasksOn(rows, k).filter(t => !t.done).length, late = k === T ? lateRows(rows).filter(t => !t.done).length : 0
  return [{ n: open, red: false }, { n: late, red: true }].filter(x => x.n > 0)
}
// One event: its name. Several: the first one's name, and how many are left ("+2 more" on a second line; beside the name when the week has one line only).
export function chipsOn(evs: Ev[], k: string, lines: number): { names: string[]; rest: number } {
  const ev = evsOn(evs, k), show = lines ? Math.min(1, ev.length) : 0
  return { names: ev.slice(0, show).map(e => shortTitle(e.title, true)), rest: show ? ev.length - show : 0 }
}

// The day's groups, in the order they show: events (holidays first), overdue (today only), tasks. n = what the header counts: open tasks only, as in the boxes.
export type Group = "ev" | "late" | "tasks"
export type Fold = Partial<Record<Group, 1>>
// A header: n = its count, closed = the person closed it, up = its rows are under it on this page, to = the page where its rows are (once it is open).
export type Entry = Item & { head?: Group; n?: number; closed?: boolean; up?: boolean; to?: number }
export const NAMES: Record<Group, string> = { ev: "Events", late: "Overdue", tasks: "Tasks" }
export function groupsOn({ evs, rows }: Data, k: string): { g: Group; items: Item[]; n: number }[] {
  const open = (l: Row[]) => l.filter(t => !t.done).length, ev = [...holOn(evs, k), ...evsOn(evs, k)], late = k === todayKey() ? lateRows(rows) : [], td = tasksOn(rows, k)
  return ([{ g: "ev", items: ev.map(e => ({ e })), n: ev.length }, { g: "late", items: late.map(t => ({ t })), n: open(late) }, { g: "tasks", items: td.map(t => ({ t })), n: open(td) }] as { g: Group; items: Item[]; n: number }[]).filter(x => x.items.length)
}
export const pick = (d: Data, k: string): Item[] => groupsOn(d, k).flatMap(x => x.items)
// Every group that has something gets a header, always: also when it is the only one, and for a single event. Without it a group can't be closed or opened.
export const heads = (d: Data, k: string): Set<Group> => new Set(groupsOn(d, k).map(x => x.g))
// When space is short every group still shows something: events take up to half, and today's own tasks get at least as many rows as the overdue ones.
export function share(n: number, ev: number, late: number, today: number): [number, number, number] {
  const e = Math.min(ev, late + today ? Math.max(1, n - Math.min(late + today, Math.ceil(n / 2))) : n), room = n - e
  const t = Math.min(today, Math.max(room - late, Math.ceil(room / 2))), l = Math.min(late, room - t)
  return [e, l, t]
}
export const ROW = 26, LOW = 65 / 3, MORE = 22, HEADER = 18, TALL = 20 // heights: an item, the lowest an item may get so that the whole list shows, the last line, a group's header, and a header on a tall widget
export const rowH = (room: number, n: number) => Math.min(32, Math.floor(room * 3 / Math.max(1, n)) / 3) // the rows share the whole space, in steps of a third of a point (one pixel)
// One day's list as pages of whole rows. foot = the last line is there anyway (Done today), hh = a header's height, h = the first page's row height.
// Every page shows the headers of all groups; only rows go to the next page. A header with no rows under it (closed, or its rows are on another page) leads to them.
// Closed groups give their rows to the groups below them only: a header never moves when it is tapped, so a second tap can't land on a task's box.
export function layout(d: Data, k: string, room: number, foot = false, fold: Fold = {}, hh = HEADER): { pages: Entry[][]; h: number } {
  const gs = groupsOn(d, k), free = room - gs.length * hh, len = (g: Group) => gs.find(x => x.g === g)?.items.length ?? 0
  const all = gs.reduce((a, x) => a + x.items.length, 0)
  // rows get lower before one of them goes to the next page
  const fits = all * LOW <= free - (foot ? MORE : 0), cap = fits ? all : Math.max(1, Math.floor((free - MORE) / (hh > HEADER ? LOW + 1 : ROW))), h = rowH(free - (foot || !fits ? MORE : 0), cap)
  const order: Group[] = ["ev", "late", "tasks"], per = Math.max(1, Math.floor((free - MORE) / ROW))
  const cuts = (closed: Group[]): Record<Group, number> => {
    if (!closed.length) { const [ev, late, tasks] = share(cap, len("ev"), len("late"), len("tasks")); return { ev, late, tasks } }
    const x = closed[closed.length - 1], out = cuts(closed.slice(0, -1)), at = order.indexOf(x), below = order.slice(at + 1); out[x] = 0
    const n = cap - order.slice(0, at).reduce((a, g) => a + out[g], 0), [, late, tasks] = share(n, 0, below.includes("late") ? len("late") : 0, below.includes("tasks") ? len("tasks") : 0)
    if (below.includes("late")) out.late = late; if (below.includes("tasks")) out.tasks = tasks; return out }
  type Part = { g: Group; it: Item }
  const split = (f: Fold): Part[][] => { const open = gs.filter(x => !f[x.g]), cut = cuts(order.filter(g => f[g] && len(g))), part = (from: (g: Group) => number, to?: (g: Group) => number) => open.flatMap(x => x.items.slice(from(x.g), to?.(x.g)).map(it => ({ g: x.g, it })))
    const rest = part(g => cut[g]), out = [part(() => 0, g => cut[g])]; for (let i = 0; i < rest.length; i += per) out.push(rest.slice(i, i + per)); return out }
  const parts = split(fold), at = (l: Part[][], g: Group) => Math.max(0, l.findIndex(p => p.some(y => y.g === g))), to = new Map(gs.map(({ g }) => { const { [g]: shut, ...open } = fold; return [g, at(shut ? split(open) : parts, g)] }))
  return { h, pages: parts.map(p => gs.flatMap(x => { const mine = p.filter(y => y.g === x.g); return [{ head: x.g, n: x.n, closed: !!fold[x.g], up: mine.length > 0, to: to.get(x.g) }, ...mine.map(y => y.it)] as Entry[] })) }
}

export function monthGrid(offset: number) {
  const b = new Date(todayKey() + "T12:00:00"); b.setDate(1); b.setMonth(b.getMonth() + offset)
  const dim = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(), first = ymd(b)
  const cells: (string | null)[] = [...Array(b.getDay()).fill(null), ...Array.from({ length: dim }, (_, i) => addDays(first, i))]; while (cells.length % 7) cells.push(null)
  const weeks: (string | null)[][] = []; for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return { weeks, first, days: dim, title: `${MF[b.getMonth()]} ${b.getFullYear()}` }
}
// How many event lines (0 to 2) each week gets, and its height. A day that is over keeps its names, like any other.
// Two lines only in a week where some day has several events. A tall widget always keeps them; the list gives the room.
// On a `short` one, when the whole list (`all`) doesn't fit, weeks go down to one line ("name +1"), the farthest from the picked day first,
// and then to none until `min` is left: such a week shows a small bar on its days with events, never nothing.
export const WEEK_H = [23, 31, 45], CALM_H = 27 // CALM_H: a month with no events at all has room for taller squares
export function weekPlan(weeks: (string | null)[][], evs: Ev[], sel: string, space: number, all: number, min: number, short: boolean) {
  const lines = weeks.map(w => Math.min(2, Math.max(...w.map(k => k ? evsOn(evs, k).length : 0))))
  const calm = !weeks.some(w => w.includes(todayKey())) && lines.every(n => !n)
  const h = () => lines.map((n, i) => calm ? CALM_H : WEEK_H[n] + (n === 2 && weeks[i].includes(todayKey()) ? 1 : 0)), sum = () => h().reduce((a, b) => a + b, 0) // +1: today has a line under it
  const mine = Math.max(0, weeks.findIndex(w => w.includes(sel))), far = weeks.map((_, i) => i).sort((a, b) => Math.abs(b - mine) - Math.abs(a - mine))
  if (short) for (const i of far) if (space - sum() < all && lines[i] > 1) lines[i] = 1
  if (short) for (const i of far) if (space - sum() < min && lines[i] && i !== mine) lines[i] = 0
  return { lines, hs: h(), used: sum() }
}
export const isHe = (s: string) => /[\u0590-\u05FF]/.test(s.match(/\p{L}/u)?.[0] ?? "")

// Invites hide the one word that matters ("Your in-person interview for the Senior … role at Acme | …").
// Interview invites become "Acme · in-person interview" (or just "Acme" when tiny); every other title stays as written.
export function shortTitle(s: string, tiny = false): string {
  const t = (s ?? "").replace(/\s+/g, " ").trim()
  if (/prepar|\bprep\b|cancel|declined|הכנה|להתכונן|בוטל|נסיעה/i.test(t)) return t // not the interview itself
  const he = tiny && t.match(/ראיון[^A-Za-z]*([A-Z][\w.&]*)/); if (he) return he[1]
  if (!/interview/i.test(t)) return t.replace(/^Ticket: /, "")
  const m = t.match(/@ ?([^|,\-–(]+)/) ?? t.match(/\b(?:with|at) ([A-Z][\w.&]*(?: [A-Z][\w.&]*)?)/) ?? t.match(/\bin ([A-Z][\w.&]*(?: [A-Z][\w.&]*)?) offices?\b/) ?? t.match(/ [-–] ([A-Z][^|,(]+)$/)
  if (!m) return t
  const co = m[1].replace(/ (office|offices)$/i, "").trim(); if (tiny) return co
  const kind = /phone/i.test(t) ? "phone" : /video|zoom|google meet/i.test(t) ? "video" : /in-person|office/i.test(t) ? "in-person" : ""
  return `${co} · ${kind ? kind + " " : ""}interview`
}
// An emoji before a name would push the text off the shared left line
export const plain = (s: string) => s.replace(/^[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\s]+/u, "") || s
// As much of a name as fits a chip, in whole letters. "…" would take the room of two letters in a chip of five.
// Widths in ems, measured on an iPhone at this size; where the guess is short, the system still adds its own "…".
const EM: [RegExp, number][] = [[/[iIl.,:;'!|\s\-()/יוןז׳']/, .3], [/[frtj]/, .38], [/[mwMW@%]/, .87], [/[A-Z]/, .7], [/[\u0590-\u05FF]/, .58]]
export const emWidth = (s: string) => [...s].reduce((a, c) => a + (EM.find(([r]) => r.test(c))?.[1] ?? .58), 0)
export function fit(s: string, width: number, font: number): string {
  if (emWidth(s) * font <= width) return s
  let out = ""; for (const c of s) { if (emWidth(out + c) * font > width) break; out += c }
  if (!/\s/.test(s[out.length] ?? " ")) out = out.replace(/\s\S{1,2}$/u, "") // one or two letters of the next word say nothing
  return out.replace(/[\s\-–:·,.(<]+$/, "") || s
}
