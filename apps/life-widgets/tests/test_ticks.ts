// Ticked tasks: stay checked for UNDO_MS (tap again to undo), then only open tasks show.
process.env.TZ = "Asia/Jerusalem"
const store: Record<string, any> = {}
;(globalThis as any).Storage = { get: (k: string) => store[k] ?? null, set: (k: string, v: any) => { store[k] = JSON.parse(JSON.stringify(v)) }, remove: (k: string) => { delete store[k] } }
;(globalThis as any).Keychain = { get: () => null, set: () => {} }
const L = await import("../lib.ts")
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }
const task = (id: string, due = "2026-12-16") => ({ id, n: "task " + id, due, tm: null, tp: "Other", myDay: false })
const now = 1_800_000_000_000, U = L.UNDO_MS
const ids = (r: any[]) => r.map(x => x.id + (x.done ? "✓" : "")).join(",")

// K1 just ticked, Notion list (cache) still has it: shown checked, hide time reported
let ov: any = { b: { done: true, at: now - 1000, t: task("b") } }
let m = L.mergeTicks([task("a"), task("b"), task("c")], ov, now)
ok(ids(m.rows) === "a,b✓,c", "K1 just ticked stays checked: " + ids(m.rows))
ok(m.nextHide === now - 1000 + U, "K1 hide time = tick + UNDO_MS")
// K2 undo time over, cache still has it: hidden, overlay kept (Notion not refreshed yet)
ov = { b: { done: true, at: now - U - 1, t: task("b") } }
m = L.mergeTicks([task("a"), task("b"), task("c")], ov, now)
ok(ids(m.rows) === "a,c", "K2 after undo time the done task is gone: " + ids(m.rows))
ok(!!ov.b && m.nextHide === null, "K2 tick kept until Notion agrees, nothing left to hide")
// K3 Notion already dropped it, still in undo time: re-added checked
ov = { b: { done: true, at: now - 500, t: task("b") } }
m = L.mergeTicks([task("a")], ov, now)
ok(ids(m.rows) === "a,b✓", "K3 ticked row shown checked from the tap while undo time lasts: " + ids(m.rows))
// K4 Notion dropped it, undo time over: not shown
ov = { b: { done: true, at: now - U - 10, t: task("b") } }
ok(ids(L.mergeTicks([task("a")], ov, now).rows) === "a", "K4 Notion dropped + undo over: only open tasks")
// K5 undo (untick) while cache still has it: shown open, overlay entry dropped
ov = { b: { done: false, at: now - 100, t: task("b") } }
m = L.mergeTicks([task("a"), task("b")], ov, now)
ok(ids(m.rows) === "a,b" && !ov.b && m.changed, "K5 undo: back to open, entry cleared")
// K6 undo after Notion already dropped it: still shown open
ov = { b: { done: false, at: now - 100, t: task("b") } }
m = L.mergeTicks([task("a")], ov, now)
ok(ids(m.rows) === "a,b", "K6 undo after refresh keeps it open: " + ids(m.rows))
// K7 entries older than 15 min are dropped
ov = { b: { done: true, at: now - 16 * 60e3, t: task("b") } }
m = L.mergeTicks([task("a"), task("b")], ov, now)
ok(!ov.b && m.changed && ids(m.rows) === "a,b", "K7 stale tick (15 min) dropped, Notion wins")
// K8 several ticks: soonest hide time, counts of open only
ov = { b: { done: true, at: now - 1000, t: task("b") }, c: { done: true, at: now - 3000, t: task("c") }, d: { done: true, at: now - U - 5, t: task("d"), hid: true } }
m = L.mergeTicks([task("a"), task("b"), task("c"), task("d")], ov, now)
ok(ids(m.rows) === "a,b✓,c✓" && m.nextHide === now - 1000 + U, "K8 two in undo time, one hidden; they leave together, after the last tick")
ok(m.rows.filter(r => !r.done).length === 1, "K8 open count = 1 (what the header shows)")
// K8b ticking another task never moves the list: one ticked 65 s ago (the redraw was late) keeps its place; one that already left stays away
ov = { a: { done: true, at: now - U - 5e3, t: task("a") }, b: { done: true, at: now, t: task("b") } }
m = L.mergeTicks([task("a"), task("b"), task("c")], ov, now)
ok(ids(m.rows) === "a✓,b✓,c" && m.nextHide === now + U, "K8b nothing moves on the next tick: " + ids(m.rows))
ov = { a: { done: true, at: now - U - 5e3, t: task("a") } }; L.mergeTicks([task("a"), task("b")], ov, now - 4e3); ov.b = { done: true, at: now, t: task("b") }
ok(ids(L.mergeTicks([task("a"), task("b"), task("c")], ov, now).rows) === "b✓,c", "K8b a task that left doesn't come back")
// K9 screenshot case: overdue 2 open + 2 ticked long ago, today 2 open + 1 ticked → counts 2 and 2, rows 2 and 2
ov = { x: { done: true, at: now - U - 9e3, t: task("x", "2026-12-15") }, y: { done: true, at: now - U - 9e3, t: task("y", "2026-12-15") }, z: { done: true, at: now - U - 9e3, t: task("z") } }
m = L.mergeTicks([task("o1", "2026-12-15"), task("o2", "2026-12-15"), task("t1"), task("t2"), task("x", "2026-12-15"), task("y", "2026-12-15"), task("z")], ov, now)
ok(ids(m.rows) === "o1,o2,t1,t2", "K9 screenshot case shows only the 4 open tasks: " + ids(m.rows))
// K10 no ticks: rows unchanged, nothing saved
ov = {}
m = L.mergeTicks([task("a")], ov, now)
ok(ids(m.rows) === "a" && !m.changed && m.nextHide === null, "K10 no ticks: no change")
// K11 last tap is kept apart from the overlay (redraws prune the overlay, not this)
L.setWant("b", true, now); L.setWant("b", false, now + 400)
let w = L.getWant("b")
ok(!!w && w.done === false && w.at === now + 400, "K11 last tap wins: undo after tick")
ov = { b: { done: false, at: now + 400, t: task("b") } }; L.mergeTicks([task("b")], ov, now + 500)
ok(!ov.b && L.getWant("b")?.done === false, "K11 redraw drops the overlay entry but the last tap is still known")
// K12 old wishes are pruned after 15 min
L.setWant("c", true, now + 16 * 60e3)
ok(L.getWant("b") === null && L.getWant("c")?.done === true, "K12 wishes older than 15 min pruned")
console.log(fails ? `${fails} FAILED` : "ALL PASS"); if (fails) process.exit(1)
