// A small iPhone for tests: runs the real widget.tsx (with its real taps) against a pretend Notion and calendar, and hands back what it drew. Made-up data only.
import { execFileSync } from "node:child_process"
import { join } from "node:path"
const dir = join(import.meta.dirname, "../..")
const load = async () => (await import("esbuild" as any)).default ?? await import("esbuild" as any)
const esbuild: any = await load().catch(() => { execFileSync("npm", ["install", "--no-save", "--no-package-lock", "--no-audit", "--no-fund", "--silent", "esbuild@0.28.2"], { cwd: join(dir, "../.."), stdio: "inherit" }); return load() })
;(globalThis as any).FileManager = { appGroupDocumentsDirectory: "/group", existsSync: () => true }
const NAMES = ["VStack", "HStack", "ZStack", "Text", "Spacer", "Button", "Link", "Image", "Circle", "RoundedRectangle"]
const fake = { name: "scripting", setup(b: any) {
  b.onResolve({ filter: /^scripting$/ }, () => ({ path: "scripting", namespace: "fake" }))
  b.onLoad({ filter: /.*/, namespace: "fake" }, () => ({ loader: "js", contents: `${NAMES.map(n => `export const ${n}="${n}"`).join(";")}
    export const Widget=__phone.Widget, Script={name:"LifeWidgets",createRunURLScheme:(n,q)=>"run:"+JSON.stringify(q)}, AppIntentProtocol={AppIntent:1}, AppIntentManager={register:o=>a=>({name:o.name,arg:a,run:()=>o.perform(a)})}` })) } }
const built = await esbuild.build({ bundle: true, write: false, format: "iife", jsx: "transform", jsxFactory: "__h", jsxFragment: '"frag"', plugins: [fake], entryPoints: [join(dir, "widget.tsx")], logLevel: "error" })
const widget = new Function("__phone", "__h", "Storage", "Keychain", "CalendarEvent", "fetch", "Date", built.outputFiles[0].text)

export type Node = { type: string; props: any; kids: any[] }
const h = (type: any, props: any, ...kids: any[]) => { props ??= {}; return typeof type === "function" ? type({ ...props, children: kids }) : { type, props, kids: kids.flat(Infinity).filter(k => k !== null && k !== undefined && k !== false && k !== true) } }
export const walk = (n: any, f: (n: Node) => void) => { if (n && typeof n === "object") { f(n); n.kids.forEach((k: any) => walk(k, f)) } }
export const texts = (n: any): string[] => { const out: string[] = []; walk(n, x => { if (x.type === "Text") out.push(x.kids.join("")) }); return out }
// Heights as SwiftUI gives them for the frames this widget uses. A stack with a fixed height whose children need more would be cut on the phone.
const tall = (f: any) => f?.height ?? (f && f.minHeight === f.maxHeight ? f.minHeight : undefined)
const pad = (p: any) => typeof p === "number" ? 2 * p : p ? (p.vertical ?? 0) * 2 + (p.top ?? 0) + (p.bottom ?? 0) : 0
export function height(n: any, cut: string[] = []): number {
  if (!n || typeof n !== "object") return 0
  const own = tall(n.props.frame), p = pad(n.props.padding), k = n.kids.map((x: any) => height(x, cut))
  const need = n.type === "VStack" ? k.reduce((a: number, b: number) => a + b, 0) + (n.props.spacing ?? 6) * Math.max(0, k.length - 1) + p : n.type === "Text" ? (typeof n.props.font === "number" ? n.props.font * 1.2 : 14) + p : Math.max(0, ...k) + p
  if (own !== undefined && n.type === "VStack" && need > own + .05) cut.push(`${need.toFixed(1)} in ${own.toFixed(1)}`)
  return own ?? (n.type === "Spacer" ? 0 : need)
}

export type T = { id: string; due: string | null; done?: boolean }
export type World = { now: string; size: [number, number]; tasks: T[]; evs: { day: string; tm: string; title: string }[]; hol?: string[]; offline?: boolean; param?: string; family?: string }
export class Phone {
  store: Record<string, any> = { tasksDs: "ds" }; view: any = null; private shown: (v: any) => void = () => {}
  w: World; constructor(w: World) { w.param ??= "home"; w.family ??= "systemLarge"; this.w = w }
  private date() { const R = Date, now = () => new R(this.w.now).getTime(); return class extends R { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(now()) } static now() { return now() } } }
  async draw() {
    const w = this.w, D: any = this.date(), copy = (v: any) => v === undefined ? undefined : JSON.parse(JSON.stringify(v))
    const page = (t: T) => ({ id: t.id, last_edited_time: new D().toISOString(), properties: { "Task name": { title: [{ plain_text: t.id }] }, Due: { date: t.due ? { start: t.due } : null }, Type: { select: { name: "Task" } }, Topic: { select: { name: "Home" } }, Status: { status: { name: t.done ? "Done" : "Not started" } }, Done: { checkbox: !!t.done }, "My Day": { checkbox: !t.due } } })
    const got = new Promise(r => { this.shown = r })
    const phone = { Widget: { family: w.family, parameter: w.param, displaySize: { width: w.size[0], height: w.size[1] }, reloadAll() {}, present: (v: any) => this.shown(v) } }
    widget(phone, h, { get: (k: string) => copy(this.store[k]) ?? null, set: (k: string, v: any) => { this.store[k] = copy(v) }, remove: (k: string) => { delete this.store[k] } }, { get: (k: string) => k === "notion_token" ? "x" : null },
      { getAll: async () => w.evs.map(e => ({ title: e.title, startDate: new Date(`${e.day}T${e.tm || "00:00"}:00`), endDate: new Date(`${e.day}T${e.tm || "23:59"}:30`), isAllDay: !e.tm, calendar: { title: "Home" } })).concat((w.hol ?? []).map(day => ({ title: "Purim", startDate: new Date(`${day}T00:00:00`), endDate: new Date(`${day}T23:59:30`), isAllDay: true, calendar: { title: "Jewish Holidays" } }))) },
      async (u: string, o: any) => { if (w.offline) throw new Error("offline"); const b = JSON.parse(o.body), json = async (v: any) => v
        if (o.method === "PATCH") { w.tasks.find(t => t.id === u.split("/").pop())!.done = b.properties.Done.checkbox; return { ok: true, json: () => json({}) } }
        const f = JSON.stringify(b.filter ?? {}), done = f.includes("last_edited_time"), events = !done && f.includes("on_or_after")
        return { ok: true, json: () => json({ results: events ? [] : w.tasks.filter(t => !!t.done === done).map(page), has_more: false }) } }, D)
    return this.view = await got
  }
  /** What the picked day's list shows: every header and row in order, with its place from the top of the list and what a tap on it runs. */
  list() {
    const out: { kind: "head" | "task" | "ev"; name: string; n?: number; up?: boolean; sign?: "up" | "down" | "Show"; tap?: any; y: number; h: number; done?: boolean }[] = []; let more: any = null, moreN = 0, foot: any = null
    const day = (n: any): any => { if (!n || typeof n !== "object") return null; if (n.type === "VStack" && n.props.frame?.alignment === "top") return n; for (const k of n.kids) { const r = day(k); if (r) return r } return null }
    const box = day(this.view); let y = 0
    for (const k of box.kids) { const t = texts(k), hh = height(k), m = t.map(s => s.match(/^(Events|Overdue|Tasks) \((\d+)\)$/)).find(Boolean); let tap: any = null, img = ""; walk(k, x => { if (x.props.intent && !tap) tap = x.props.intent; if (x.type === "Image" && /^chevron\.(up|down)$/.test(x.props.systemName)) img = x.props.systemName })
      const turns: any[] = []; walk(k, x => { if (x.props.intent?.name === "Page") turns.push(x) })
      if (m) out.push({ kind: "head", name: m[1], n: +m[2], up: img ? img.endsWith("up") : t.includes("Show") ? false : undefined, sign: (img ? img.slice(8) : t.includes("Show") ? "Show" : undefined) as any, tap, y, h: hh })
      else if (tap?.name === "ToggleTask") out.push({ kind: "task", name: tap.arg.id, tap, y, h: hh, done: !tap.arg.done })
      else if (turns.length) for (const x of turns) { const s = texts(x).join(""); if (/ more\b|To the top/.test(s)) { more = x.props.intent; moreN = parseInt(s) || 0 } else if (/done/i.test(s)) foot = x.props.intent }
      else { const e = t.find(s => /^Event \d+$/.test(s)); if (e) out.push({ kind: "ev", name: e, y, h: hh }) }
      y += hh }
    return { rows: out, heads: out.filter(x => x.kind === "head"), more, moreN, foot, room: tall(box.props.frame) as number }
  }
  async tap(intent: any) { await intent.run(); await this.draw(); return this.list() }
}
