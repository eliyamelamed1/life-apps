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
// Two events: both names. Three or more: the first name, then how many are left. With one line only: the name and the rest beside it.
export function chipsOn(evs: Ev[], k: string, lines: number): { names: string[]; rest: number } {
  const ev = evsOn(evs, k), show = !lines ? 0 : ev.length > lines ? 1 : ev.length
  return { names: ev.slice(0, show).map(e => shortTitle(e.title, true)), rest: show ? ev.length - show : 0 }
}

// Overdue comes first, but never pushes today's own items off the widget: when space is short they share it.
export function share(n: number, ev: number, late: number, today: number): [number, number, number] {
  const e = Math.min(ev, late + today ? Math.max(1, n - 2) : n), room = n - e
  const t = Math.min(today, Math.max(room - late, Math.floor(room / 2))), l = Math.min(late, room - t)
  return [e, l, t]
}
// One day's list, in the dashboard's order: overdue (today only), holiday and events, tasks
export function pick({ evs, rows }: Data, k: string, n = 999): Item[] {
  const ev = [...holOn(evs, k), ...evsOn(evs, k)], late = k === todayKey() ? lateRows(rows) : [], td = tasksOn(rows, k), [a, b, c] = share(n, ev.length, late.length, td.length)
  return [...late.slice(0, b).map(t => ({ t })), ...ev.slice(0, a).map(e => ({ e })), ...td.slice(0, c).map(t => ({ t }))]
}
export function pages(d: Data, k: string, per: number): Item[][] {
  const first = pick(d, k, per), seen = new Set<any>(first.map(x => x.t?.id ?? x.e)), left = pick(d, k).filter(x => !seen.has(x.t?.id ?? x.e))
  const rest = [...left.filter(x => x.e), ...left.filter(x => !x.e)] // the first tap shows the day's other events, before the rest of the overdue
  const out = [first]; for (let i = 0; i < rest.length; i += per) out.push(rest.slice(i, i + per)); return out
}

export function monthGrid(offset: number) {
  const b = new Date(todayKey() + "T12:00:00"); b.setDate(1); b.setMonth(b.getMonth() + offset)
  const dim = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(), first = ymd(b)
  const cells: (string | null)[] = [...Array(b.getDay()).fill(null), ...Array.from({ length: dim }, (_, i) => addDays(first, i))]; while (cells.length % 7) cells.push(null)
  const weeks: (string | null)[][] = []; for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return { weeks, first, days: dim, title: `${MF[b.getMonth()]} ${b.getFullYear()}` }
}
// How many event lines (0 to 2) each week gets, and its height. Weeks that are over show dates only.
// When that leaves less than `need` for the list, the weeks farthest from the picked day give up a line first.
export const WEEK_H = [23, 33, 47], OVER_H = 19, CALM_H = 27 // CALM_H: a month with no events at all has room for taller squares
export function weekPlan(weeks: (string | null)[][], evs: Ev[], sel: string, space: number, need: number) {
  const T = todayKey(), thisMonth = weeks.some(w => w.includes(T))
  const over = weeks.map(w => thisMonth && (w.filter(Boolean).pop() as string) < T)
  const lines = weeks.map((w, i) => over[i] ? 0 : Math.min(2, Math.max(...w.map(k => k ? evsOn(evs, k).length : 0))))
  const calm = !thisMonth && lines.every(n => !n)
  const h = () => weeks.map((_, i) => calm ? CALM_H : over[i] ? OVER_H : WEEK_H[lines[i]]), sum = () => h().reduce((a, b) => a + b, 0)
  const mine = Math.max(0, weeks.findIndex(w => w.includes(sel))), far = weeks.map((_, i) => i).sort((a, b) => Math.abs(b - mine) - Math.abs(a - mine))
  for (const to of [1, 0]) for (const i of far) if (space - sum() < need && lines[i] > to && !(i === mine && to === 0)) lines[i] = to
  return { over, lines, hs: h(), used: sum() }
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
