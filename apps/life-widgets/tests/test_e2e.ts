// The whole widget, end to end: drawn by the real code, tapped like on the phone. Made-up data.
// The rule (Dec 28): a group's header is always there, open or closed, on every page and in every size, and a tap on it always works.
process.env.TZ = "Asia/Jerusalem"
const { Phone, height, texts } = await import("./e2e/phone.ts")
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }
const T = "2027-03-19", Y = "2027-03-18", NOW = T + "T12:00:00+02:00"
const many = <X,>(n: number, f: (i: number) => X) => Array.from({ length: n }, (_, i) => f(i))
const world = (ev: number, late: number, today: number, size: [number, number], o: any = {}) => ({ now: NOW, size, tasks: [...many(late, i => ({ id: "late" + i, due: i % 3 ? Y : "2027-03-10" })), ...many(today, i => ({ id: "today" + i, due: T }))], evs: many(ev, i => ({ day: T, tm: `${String(8 + i % 12).padStart(2, "0")}:${i > 11 ? 30 : "00"}`, title: "Event " + i })), ...o })
const SIZES = { "smallest iPhone": [321, 324], "iPhone": [338, 354], "iPhone 17": [364, 382], "extra large": [350, 566] } as Record<string, [number, number]>
const G = { Events: "ev", Overdue: "late", Tasks: "tasks" } as Record<string, string>
const under = (l: any, name: string) => { const i = l.rows.findIndex((x: any) => x.kind === "head" && x.name === name), out: any[] = []; if (i >= 0) for (const x of l.rows.slice(i + 1)) { if (x.kind === "head") break; out.push(x) } return out }
const bad: Record<string, string[]> = {}; const no = (rule: string, where: string) => { (bad[rule] ??= []).push(where) }

// every page of one state, and every header on it
async function check(p: any, want: { name: string; items: number }[], where: string, taps: boolean) {
  const seen: string[] = [], fold = { ...(p.store.fold ?? {}) }; let l = p.list(), first = true
  for (let page = 0; page < 60; page++) {
    const at = `${where} page ${page + 1}`, cut: string[] = [], total = height(p.view, cut)
    if (l.heads.map((x: any) => x.name).join() !== want.map(x => x.name).join()) no("every group's header is on every page, once, in order", `${at}: ${l.heads.map((x: any) => x.name).join() || "none"}`)
    if (l.heads.some((x: any) => !x.tap || x.tap.name === "Stay" || x.up === undefined)) no("a tap on a header always does something, and its arrow says so", at)
    if (l.heads.some((x: any) => x.up !== under(l, x.name).length > 0)) no("the arrow is up exactly when the group's rows are under it", at)
    if (l.heads.some((x: any) => (x.sign === "down") !== !!fold[G[x.name]])) no("arrow down only on a group that was closed; an open one on another page says Show", at)
    if (total > p.w.size[1] + .05 || cut.length) no("nothing is higher than the widget", `${at}: ${total.toFixed(1)} ${cut[0] ?? ""}`)
    if (l.rows.some((x: any) => x.kind === "head" ? x.h < 14 : x.h < 21)) no("no row or header is squeezed", at)
    seen.push(...l.rows.filter((x: any) => x.kind !== "head").map((x: any) => x.name))
    if (taps) { const snap = JSON.stringify(p.store)
      for (const x of l.heads) { p.store = JSON.parse(snap); await p.draw()
        const l2 = await p.tap(x.tap), y = l2.heads.find((z: any) => z.name === x.name), all = l2.heads.length === l.heads.length
        if (!y || !all) no("after a tap on a header all headers are still there", `${at} ${x.name}`)
        else if (y.up === x.up) no(x.up ? "a tap on an open group closes it" : "a tap on a closed group shows its rows", `${at} ${x.name}`)
        else { if (first && l2.heads.every((z: any, i: number) => l.heads[i].name === z.name) && y.y !== x.y && l2.rows.length && !(l2.page > 0) && (p.store.ui?.page?.["home" + T] ?? 0) === 0) no("a tapped header stays under the finger", `${at} ${x.name}: ${x.y} → ${y.y}`)
          const l3 = await p.tap(y.tap), z = l3.heads.find((q: any) => q.name === x.name); if (!z || z.up !== x.up && !(x.up === false && !fold[G[x.name]])) no("a second tap undoes the first", `${at} ${x.name}`) } }
      p.store = JSON.parse(snap); await p.draw(); l = p.list() }
    const left = want.filter(x => !fold[G[x.name]]).reduce((a, x) => a + x.items, 0) - seen.length
    if (left !== l.moreN) no("“N more” counts what is left", `${at}: says ${l.moreN}, left ${left}`)
    if (!left) break
    if (!l.more) { no("everything open is reachable", at); break }
    l = await p.tap(l.more); first = false }
  const open = want.filter(x => !fold[G[x.name]]).reduce((a, x) => a + x.items, 0)
  if (new Set(seen).size !== seen.length || seen.length !== open) no("everything open is shown once, everything closed is not", `${where}: ${seen.length} of ${open}`)
}
const FOLDS = many(8, i => Object.fromEntries(["ev", "late", "tasks"].filter((_, b) => i >> b & 1).map(g => [g, 1])))
const wants = (ev: number, late: number, today: number) => [{ name: "Events", items: ev }, { name: "Overdue", items: late }, { name: "Tasks", items: today }].filter(x => x.items)
let states = 0
for (const [name, size] of Object.entries(SIZES)) for (const ev of [0, 1, 2, 3, 12]) for (const late of [0, 1, 2, 7, 20]) for (const today of [0, 1, 2, 7, 20]) { const base = new Phone(world(ev, late, today, size)); await base.draw()
  for (const [i, fold] of FOLDS.entries()) for (const done of [0, 3]) { const p = new Phone(base.w); p.store = { ...JSON.parse(JSON.stringify(base.store)), fold }
    if (done) p.store.doneT = { day: T, list: many(done, j => ({ id: "fin" + j, n: "fin" + j, due: T, tm: null, tp: "Home", myDay: false })), re: {} }
    await p.draw(); states++; await check(p, wants(ev, late, today), `${name}, ${ev} events, ${late} overdue, ${today} today, closed ${Object.keys(fold).join("+") || "none"}${done ? ", done line" : ""}`, (i + ev + late + today) % 2 === 0 || late + today + ev < 6) } }
const RULES = ["every group's header is on every page, once, in order", "a tap on a header always does something, and its arrow says so", "the arrow is up exactly when the group's rows are under it", "arrow down only on a group that was closed; an open one on another page says Show", "after a tap on a header all headers are still there", "a tap on an open group closes it", "a tap on a closed group shows its rows", "a second tap undoes the first", "a tapped header stays under the finger", "everything open is shown once, everything closed is not", "everything open is reachable", "“N more” counts what is left", "nothing is higher than the widget", "no row or header is squeezed"]
const report = (title: string) => { for (const r of RULES) ok(!bad[r], `${title} ${r}${bad[r] ? `: ${bad[r].length} times, first: ${bad[r][0]}` : ""}`); for (const k of Object.keys(bad)) delete bad[k] }
report(`E1 [${states} states]`)

// E2 the day it was reported: Overdue was closed in the evening, at midnight today's tasks became overdue too, and it was the only group beside one interview
{ const w = world(0, 3, 5, SIZES["extra large"], { evs: [{ day: "2027-03-20", tm: "10:00", title: "Event 1" }] }), p = new Phone(w); await p.draw()
  let l = await p.tap(p.list().heads.find(x => x.name === "Overdue")!.tap); ok(l.heads.map(x => x.name + x.n + (x.up ? "-" : "+")).join(" ") === "Overdue3+ Tasks5-", "E2 evening: Overdue closed")
  w.now = "2027-03-20T00:19:00+02:00"; await p.draw(); l = p.list(); ok(l.heads.map(x => x.name + x.n + (x.up ? "-" : "+")).join(" ") === "Events1- Overdue8+", "E2 after midnight: Overdue alone is still closed, with its header: " + l.heads.map(x => x.name + x.n + (x.up ? "-" : "+")).join(" "))
  const o = l.heads.find(x => x.name === "Overdue"); if (o) { l = await p.tap(o.tap); ok(under(l, "Overdue").length === 8, "E2 opened: all 8 rows, on one page"); const o2 = l.heads.find(x => x.name === "Overdue")!; l = await p.tap(o2.tap); ok(!under(l, "Overdue").length && l.heads.length === 2, "E2 and closed again") } else ok(false, "E2 no Overdue header to tap") }
// E3 ticks: the header stays while a ticked task waits with Undo, also when all of them are ticked; it goes only with its last row
for (const [name, size] of Object.entries(SIZES)) { const w = world(1, 2, 0, size), p = new Phone(w); await p.draw(); const rows = () => p.list().rows.filter(x => x.kind === "task")
  await p.tap(rows()[0].tap); await p.tap(rows()[1].tap); let l = p.list(); const h = l.heads.find(x => x.name === "Overdue"); ok(!!h && h.n === 0 && h.up === true && rows().every(x => x.done), `E3 ${name}: both ticked, header still there with 0`)
  if (h) { l = await p.tap(h.tap); ok(l.heads.length === 2 && !rows().length, `E3 ${name}: it closes over the ticked ones`); l = await p.tap(l.heads[1].tap); ok(rows().length === 2, `E3 ${name}: and opens`) }
  await p.tap(rows()[0].tap); ok(p.list().heads.find(x => x.name === "Overdue")?.n === 1, `E3 ${name}: Undo counts it again`)
  w.now = T + "T12:02:00+02:00"; await p.draw(); ok(rows().length === 1 && p.list().heads.length === 2, `E3 ${name}: two minutes later the ticked one left, the header didn't`) }
// E4 other days and months: their own groups, with headers; closed groups stay closed there too
for (const [name, size] of Object.entries(SIZES)) for (const [day, ev, n] of [["2027-03-25", 1, 1], ["2027-03-25", 0, 9], ["2027-03-10", 2, 0], ["2027-04-06", 3, 2]] as const) for (const fold of [{}, { tasks: 1 }, { ev: 1 }]) { const w = world(0, 2, 2, size); w.evs = many(ev, i => ({ day, tm: `1${i}:00`, title: "Event " + i })); w.tasks.push(...many(n, i => ({ id: "then" + i, due: day })))
  const p = new Phone(w); p.store.fold = fold; p.store.ui = { tab: "today", page: {}, calSel: day, calMonth: day.startsWith("2027-04") ? 1 : 0, wkSel: null, day: T }; await p.draw()
  await check(p, wants(ev, 0, n + (day === "2027-03-10" ? 1 : 0)), `${name}, ${day}, closed ${Object.keys(fold)}`, true) }
report("E4 other days:")
// E5 offline, with the warning line, in a month of six busy weeks: still every header
for (const [name, size] of Object.entries(SIZES)) for (const fold of FOLDS) { const w = world(0, 7, 7, size, { now: "2027-05-19T12:00:00+03:00" }); w.tasks = [...many(7, i => ({ id: "late" + i, due: "2027-05-18" })), ...many(7, i => ({ id: "today" + i, due: "2027-05-19" }))]
  w.evs = many(31, d => many(3, i => ({ day: `2027-05-${String(d + 1).padStart(2, "0")}`, tm: `1${i}:00`, title: "Event " + i }))).flat(); const p = new Phone(w); p.store.fold = fold; await p.draw(); w.offline = true; delete p.store.tasksAt; delete p.store.evc; await p.draw()
  ok(texts(p.view).some(s => /Can't reach Notion/.test(s)) || Object.keys(fold).length > 0, `E5 ${name}: the warning shows`); await check(p, wants(3, 7, 7), `${name}, offline, closed ${Object.keys(fold)}`, false) }
report("E5 offline, busiest month:")
// E6 Done today takes the list's place and always has its own way back; the headers return with it
for (const [name, size] of Object.entries(SIZES)) { const p = new Phone(world(1, 3, 3, size)); p.w.tasks.push({ id: "fin", due: T, done: true }); await p.draw(); let l = p.list(); ok(!!l.foot, `E6 ${name}: Done today is there`); l = await p.tap(l.foot); ok(!!l.foot && l.rows.some(x => x.name === "fin"), `E6 ${name}: opened, with a way back`); l = await p.tap(l.foot); ok(l.heads.length === 3, `E6 ${name}: all three headers are back`) }
// E7 ↻ with closed groups; and an empty day has no headers
{ const p = new Phone(world(1, 3, 3, SIZES["extra large"])); p.store.fold = { late: 1 }; await p.draw(); let r: any; const { walk } = await import("./e2e/phone.ts"); walk(p.view, n => { if (n.props.intent?.name === "Refresh") r = n.props.intent }); const l = await p.tap(r); ok(l.heads.map(x => x.up ? "-" : "+").join("") === "-+-", "E7 refresh keeps Overdue closed, with its header")
  const q = new Phone(world(0, 0, 0, SIZES["extra large"])); await q.draw(); ok(!q.list().heads.length && texts(q.view).includes("Nothing planned for this day."), "E7 an empty day: no headers, one line") }
// E8 the smaller sizes and the Tasks widget still draw
for (const [param, family] of [["home", "systemSmall"], ["home", "systemMedium"], ["tasks", "systemSmall"], ["tasks", "systemMedium"], ["tasks", "systemLarge"]]) { const p = new Phone({ ...world(2, 3, 3, [338, family === "systemLarge" ? 354 : 158]), param, family }); await p.draw(); ok(!!p.view && texts(p.view).length > 0, `E8 ${param}, ${family}`) }
// E9 Styler: all six tabs fit in one line, every tile can be tapped, and the figure wears what was tapped
{ const { walk } = await import("./e2e/phone.ts")
  for (const [name, size] of Object.entries(SIZES)) { const p = new Phone({ ...world(0, 0, 0, size), param: "styler" }); await p.draw()
    const taps = (n: string) => { const out: any[] = []; walk(p.view, x => { if (x.props.intent?.name === n) out.push(x) }); return out }, worn = () => { const out: string[] = []; walk(p.view, x => { const f = x.props.filePath?.split("/").pop(); if (f && !f.startsWith("w_")) out.push(f) }); return out }
    const tabs = taps("StylerTab"), icons = tabs.map(x => texts(x).join("")); ok(icons.join(" ") === "👕 🎽 🧥 👖 👟 🕶️", `E9 ${name}: six tabs: ${icons.join(" ")}`)
    const W = size[0] - 16, right = W - Math.round(W * .42) - 8, w = tabs.map(x => x.kids[0].props.frame.width), sum = w.reduce((a, b) => a + b, 0) + 4 * (w.length - 1); ok(sum <= right && Math.min(...w) >= 22, `E9 ${name}: the tabs fit (${sum} of ${right} pt)`)
    let tiles = 0, off = 0; for (const t of tabs.map(x => x.props.intent)) { await t.run(); await p.draw(); for (const id of taps("StylerTap").map(x => x.props.intent.arg.id)) { const a = taps("StylerTap").find(x => x.props.intent.arg.id === id)!.props.intent; await a.run(); await p.draw(); tiles++; if (id !== "JJ" && !worn().some(f => f.includes(id))) off++ } }
    ok(tiles === 28 && !off, `E9 ${name}: ${tiles} tiles tapped, each shows on the figure`)
    await taps("StylerTab")[1].props.intent.run(); await p.draw(); await taps("StylerTap")[0].props.intent.run(); await p.draw(); ok(worn().includes("top_T03.webp") && !worn().some(f => /^top_/.test(f) && f !== "top_T03.webp"), `E9 ${name}: the tank top replaces the shirt`) } }
console.log(fails ? `${fails} FAILED` : "ALL PASS"); if (fails) process.exit(1)
