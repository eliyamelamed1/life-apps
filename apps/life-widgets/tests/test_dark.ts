// Dark mode (Dec 28): every widget, in every size and state, drawn by the real code on a pretend phone. Made-up data.
// The rules: every colour has a light and a dark value, so iPhone picks by its own setting; light is as it was; dark uses the dashboard's dark colours; everything can be read on what is behind it.
process.env.TZ = "Asia/Jerusalem"
const { Phone, walk } = await import("./e2e/phone.ts")
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }
const T = "2027-03-19", NOW = T + "T12:00:00+02:00"
const LIGHT = new Set("label #ffffff #18181b #71717a #63636b #dfdfe6 #1d5fd6 #1d4ed8 #dde9fc #b91c1c #b42318 #fde4e4 #f1f1f4 #3f3f46 #e8780a #c9c9cf #a1a1aa #1f1f1f #262626 #ececec #8a8a8a #5b93dc #ff7369 #9085e9 #d6d1ff #e8c98c #d9b26a #3987e5 #9ac2ec #b5b5b5 #4a2e2c #2b3646 #363636 #1a1a1a #cfcfcf #444 #2c2c2c #2f2f2f #e9b35c #5d5d5d #2a2a2a #2d5d96 #6f6f6f #d4d4d4 #1b1b1d #2a2a2d #3b82f6 #3a3a3e rgba(40,40,44,0.78) rgba(220,60,60,0.85) rgba(34,160,90,0.85)".split(" "))
// the dashboard's dark tokens, and the few values its pages map from them
const DARK = new Set("#1c1c1e #f4f4f5 #a1a1aa #8a8a93 #5b9bff #1d2a40 #f28b82 #3b2422 #2c2c30 #2e2e33 #2f6fe0 #323238 #4a4a50 #f0b35e #d4d4d8 #6b6b74 #ffffff rgba(40,40,44,0.78) rgba(220,60,60,0.85) rgba(34,160,90,0.85)".split(" "))
const rgb = (c: string) => c.startsWith("rgba") ? c.match(/[\d.]+/g)!.slice(0, 3).map(Number) : (c.length === 4 ? [...c.slice(1)].map(x => x + x) : c.slice(1).match(/../g)!).map(x => parseInt(x, 16))
const lum = (c: string) => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
const bad: Record<string, Set<string>> = {}, no = (r: string, s: string) => { (bad[r] ??= new Set()).add(s) }
const seen = { light: new Set<string>(), dark: new Set<string>() }
function look(view: any, where: string) {
  const both = (v: any, at: string): { light: string; dark: string } | null => { if (v === undefined) return null
    if (typeof v !== "object" || !v.light || !v.dark) { no("every colour has a light and a dark value", `${where}, ${at}: ${JSON.stringify(v)}`); return null }
    if (!LIGHT.has(v.light)) no("light is as it was", `${where}, ${at}: ${v.light}`); if (!DARK.has(v.dark)) no("dark uses the dashboard's dark colours", `${where}, ${at}: ${v.dark}`)
    seen.light.add(v.light); seen.dark.add(v.dark); return v }
  const go = (n: any, bg: string) => { if (!n || typeof n !== "object") return; const p = n.props, t = n.type
    const b = both(p.widgetBackground, "widget background") ?? both(p.background, t + " background"); if (b) bg = b.dark
    const f = both(p.foregroundStyle, t), s = n.kids.join("").slice(0, 24)
    // SwiftUI takes one plain colour for the line through a word, never a light/dark pair
    if (p.strikethrough !== undefined && typeof p.strikethrough !== "string") no("the line through a finished task is one plain colour", where)
    if (t === "Text" && !f && /[\p{L}\p{N}]/u.test(s)) no("every word has a colour", `${where}: ${s}`)
    if (f && t === "Text" && !/^[‹›]$|\p{Emoji_Presentation}/u.test(s) && ratio(f.dark, bg) < 4.5) no("dark: words are at least 4.5:1", `${where}: “${s}” ${f.dark} on ${bg} = ${ratio(f.dark, bg).toFixed(2)}`)
    if (f && t === "Image" && ratio(f.dark, bg) < 3) no("dark: icons and tick boxes are at least 3:1", `${where}: ${p.systemName} ${f.dark} on ${bg} = ${ratio(f.dark, bg).toFixed(2)}`)
    both(p.fill, t + " fill"); both(p.stroke?.shapeStyle, t + " stroke"); if (p.overlay) go(p.overlay, bg)
    if (t === "ZStack") { let z = bg; for (const k of n.kids) { if (k.props?.fill && typeof k.props.fill === "object") z = k.props.fill.dark; go(k, z) } } else n.kids.forEach((k: any) => go(k, bg)) }
  go(view, "")
}
const many = <X,>(n: number, f: (i: number) => X) => Array.from({ length: n }, (_, i) => f(i))
const world = (o: any = {}) => ({ now: NOW, size: [364, 382] as [number, number], tasks: [...many(12, i => ({ id: "late" + i, due: i % 3 ? "2027-03-18" : "2027-03-10" })), ...many(4, i => ({ id: "today" + i, due: T })), ...many(3, i => ({ id: "next" + i, due: "2027-03-23" })), { id: "fin", due: T, done: true }],
  evs: [...many(3, i => ({ day: T, tm: `1${i}:00`, title: "Event " + i })), { day: "2027-03-20", tm: "", title: "All day thing" }, ...many(4, i => ({ day: "2027-03-24", tm: `1${i}:00`, title: "Event " + i }))], hol: ["2027-03-19", "2027-03-23"], ...o })
const FAMS: [string, string, [number, number]][] = [["home", "systemLarge", [364, 382]], ["home", "systemLarge", [350, 566]], ["home", "systemLarge", [321, 324]], ["home", "systemMedium", [364, 170]], ["home", "systemSmall", [170, 170]], ["tasks", "systemLarge", [364, 382]], ["tasks", "systemMedium", [364, 170]], ["tasks", "systemSmall", [170, 170]], ["styler", "systemLarge", [364, 382]]]
let views = 0
for (const [param, family, size] of FAMS) { const name = `${param} ${family.slice(6).toLowerCase()} ${size[0]}×${size[1]}`
  const state = async (what: string, w: any, set: (p: any) => void | Promise<void> = () => {}) => { const p = new Phone({ ...world(w), param, family, size }); await p.draw(); await set(p); await p.draw(); views++; look(p.view, `${name}, ${what}`) }
  const press = async (p: any, f: (n: any) => boolean) => { let i: any = null; walk(p.view, n => { if (!i && n.props.intent && f(n.props.intent)) i = n.props.intent }); if (i) { await i.run(); await p.draw() } }
  await state("full day", {}); await state("nothing", { tasks: [], evs: [], hol: [] })
  await state("ticked", {}, p => press(p, i => i.name === "ToggleTask")); await state("offline", {}, p => { p.w.offline = true; delete p.store.tasksAt; delete p.store.evc; p.store.evWarn = "Google not updated since 09:12" })
  await state("a group closed", {}, p => press(p, i => i.name === "Fold")); await state("done today", {}, p => press(p, i => i.name === "Page" && i.arg.key === "homeDone"))
  for (const day of ["2027-03-20", "2027-03-23", "2027-03-24", "2027-03-10"]) await state("day " + day, {}, p => press(p, i => i.name === "CalDay" && i.arg.day === day))
  for (const tab of ["next", "all"]) await state("tab " + tab, {}, p => press(p, i => i.name === "SetTab" && i.arg === tab))
  await state("second page", {}, p => press(p, i => i.name === "Page" && i.arg.to === 1)); await state("another month", {}, p => press(p, i => i.name === "CalMonth" && i.arg === 1))
  if (param === "styler") { for (const t of ["k", "l", "b", "s", "a"]) await state("tab " + t, {}, p => press(p, i => i.name === "StylerTab" && i.arg === t)); await state("liked", {}, async p => { await press(p, i => i.name === "StylerRandom"); await press(p, i => i.name === "StylerRate" && i.arg === 1) }); await state("disliked", {}, async p => { await press(p, i => i.name === "StylerRandom"); const was = p.store.styler.look; await press(p, i => i.name === "StylerRate" && i.arg === -1); p.store.styler.look = was })
    const f = (globalThis as any).FileManager; (globalThis as any).FileManager = { ...f, existsSync: () => false }; await state("no clothes yet", {}); (globalThis as any).FileManager = f } }
for (const r of ["every colour has a light and a dark value", "light is as it was", "dark uses the dashboard's dark colours", "the line through a finished task is one plain colour", "every word has a colour", "dark: words are at least 4.5:1", "dark: icons and tick boxes are at least 3:1"]) ok(!bad[r], `D1 [${views} views] ${r}${bad[r] ? `: ${bad[r].size} places, e.g. ${[...bad[r]].slice(0, 4).join(" | ")}` : ""}`)
const unused = [...LIGHT].filter(c => !seen.light.has(c)); ok(!unused.length, "D2 the states above show every colour there is" + (unused.length ? ": not seen " + unused.join(" ") : ""))
console.log(fails ? `${fails} FAILED` : "ALL PASS"); if (fails) process.exit(1)
