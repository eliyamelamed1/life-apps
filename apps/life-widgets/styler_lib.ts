// Styler widget logic: wardrobe catalog, tile taps, reset, random look, favorites, 👍/👎.
// Same rules as the Life Dashboard Styler. No app APIs here (Storage is passed in), so tests run in Node.

export type Tab = "t" | "k" | "l" | "b" | "s" | "a"
/** the outfit slot a tab dresses: Tank tops (k) dress the shirt slot */
export const slotOf = (tab: Tab): "t" | "l" | "b" | "s" | "a" => tab === "k" ? "t" : tab
export type Look = { t: string; l: string; b: string; s: string; a: string[] }
export type Pref = { w: Record<string, number>; no: Record<string, 1>; yes: Record<string, 1>; mid: Record<string, 1>; fav: string[] }
export type St = { look: Look; tab: Tab; jj: string; pref: Pref }
export type Score = (g: Look) => number

/** J&J oversized tee: one tile, 8 colors (tap the tile again = next color) */
export const FAMT = ["T04", "T16", "T06", "T15", "T09", "T08", "T07", "T05"]
export const TABS: [Tab, string, string[]][] = [
  ["t", "👕", ["JJ", "T02", "T10", "T11", "T13", "T14"]],
  ["k", "🎽", ["T03"]],
  ["l", "🧥", ["K01", "K02", "K03", "K04", "K05", "K06", "K07"]],
  ["b", "👖", ["J03", "J02", "J04", "J05", "P01", "P02"]],
  ["s", "👟", ["S02", "S05", "S01", "S03", "S04"]],
  ["a", "🕶️", ["A01", "A02", "A03"]],
]
export const ACC = ["A01", "A02", "A03"]
export const GREEN = 3.5
// Tel Aviv month normals (the dashboard's default weather), Jan..Dec
export const WXM = ["mild", "mild", "mild", "warm", "warm", "warm", "hot", "hot", "hot", "warm", "warm", "mild"]

export const DEFAULT_LOOK: Look = { t: "T04", l: "", b: "J03", s: "S02", a: [] }
export const newState = (): St => ({ look: { ...DEFAULT_LOOK, a: [] }, tab: "t", jj: "T04", pref: { w: {}, no: {}, yes: {}, mid: {}, fav: [] } })
export const lookKey = (g: Look) => [g.t, g.l || "-", g.b, g.s].join("|")
const pairs = (g: Look) => { const a = [g.t, g.l, g.b, g.s].filter(Boolean), out: string[] = []; for (let x = 0; x < a.length; x++) for (let y = x + 1; y < a.length; y++) out.push(a[x] < a[y] ? a[x] + "+" + a[y] : a[y] + "+" + a[x]); return out }

export function load(raw: any): St {
  const s = newState(); if (!raw || typeof raw !== "object") return s
  return { look: { ...s.look, ...(raw.look ?? {}), a: Array.isArray(raw.look?.a) ? raw.look.a : [] }, tab: TABS.some(x => x[0] === raw.tab) ? raw.tab : "t", jj: FAMT.includes(raw.jj) ? raw.jj : "T04", pref: { ...s.pref, ...(raw.pref ?? {}) } }
}

/** which item a tile shows (the J&J tile shows its current color) */
export const tileItem = (st: St, id: string) => id === "JJ" ? (FAMT.includes(st.look.t) ? st.look.t : st.jj) : id
export function isOn(st: St, tab: Tab, id: string) {
  if (tab === "a") return st.look.a.includes(id)
  if (id === "JJ") return FAMT.includes(st.look.t)
  return st.look[slotOf(tab) as "t" | "l" | "b" | "s"] === id
}

/** tap a tile: wear it. Tap a worn layer or extra again = take it off; tap the worn J&J tee again = next color */
export function select(st: St, tab: Tab, id: string): St {
  const look = { ...st.look, a: [...st.look.a] }; let jj = st.jj
  if (tab === "a") look.a = look.a.includes(id) ? look.a.filter(x => x !== id) : ACC.filter(x => x === id || look.a.includes(x))
  else if (tab === "t" && id === "JJ") { look.t = FAMT.includes(look.t) ? FAMT[(FAMT.indexOf(look.t) + 1) % FAMT.length] : jj; jj = look.t }
  else if (tab === "l") look.l = look.l === id ? "" : id
  else (look as any)[slotOf(tab)] = id
  return { ...st, look, jj, tab }
}
export const setTab = (st: St, tab: Tab): St => ({ ...st, tab })
/** ⟲ = the basic green outfit, as in the dashboard */
export const reset = (st: St): St => ({ ...st, look: { t: "", l: "", b: "", s: "", a: [] } })

/** 🎲: same as the dashboard picker: 80 random candidates, keep green ones, pick one of the top 6 */
export function randLook(rnd: () => number, mode: "day" | "trip" = "day"): Look {
  const R = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)], trip = mode === "trip"
  return {
    t: R(["T04", "T05", "T02", "T06", "T07", "T08", "T09", "T10", "T11", "T13", "T14", "T15", "T16"]),
    l: rnd() < .45 ? "" : R(trip ? ["K02", "K05", "K06", "K07", "K03", "K04"] : ["K01", "K02", "K03", "K04", "K05", "K06"]),
    b: R(trip ? ["P01", "P02", "P01", "P02", "J03"] : ["J03", "J02", "J04", "J05"]),
    s: R(trip ? ["S04"] : ["S02", "S05", "S01", "S03"]), a: [],
  }
}
export function genLook(rnd: () => number, score: Score, avoid?: Look): Look {
  const c: { g: Look; sc: number }[] = [], seen: Record<string, 1> = {}
  for (let k = 0; k < 80; k++) { const g = randLook(rnd), key = lookKey(g); if (seen[key] || (avoid && key === lookKey(avoid))) continue; seen[key] = 1; c.push({ g, sc: score(g) }) }
  if (!c.length) return randLook(rnd)
  c.sort((x, y) => y.sc - x.sc)
  let ok = c.filter(x => x.sc >= GREEN); if (!ok.length) ok = c
  return ok[Math.floor(rnd() * Math.min(6, ok.length))].g
}
export function random(st: St, rnd: () => number, score: Score): St {
  const g = genLook(rnd, score, st.look)
  if (FAMT.includes(g.t)) return { ...st, look: { ...g, a: st.look.a }, jj: g.t }
  return { ...st, look: { ...g, a: st.look.a } }
}

/** ☆ toggles the look in favorites (shared rule: a favorite always scores green) */
export const isFav = (st: St) => st.pref.fav.includes(lookKey(st.look))
export function toggleFav(st: St): St {
  const k = lookKey(st.look), fav = st.pref.fav.includes(k) ? st.pref.fav.filter(x => x !== k) : [k, ...st.pref.fav]
  return { ...st, pref: { ...st.pref, fav } }
}

/** 👍 = 1, 👎 = -1; tap the same again = undo. Pair weights learn like the dashboard (+1 / -1.5). */
export const rating = (st: St) => { const k = lookKey(st.look); return st.pref.no[k] ? -1 : st.pref.yes[k] ? 1 : st.pref.mid[k] ? .5 : 0 }
const Wt = (v: number) => v === 1 ? 1 : v === .5 ? -.3 : v === -1 ? -1.5 : 0
export function rate(st: St, v: 1 | -1): St {
  const g = st.look, key = lookKey(g), prev = rating(st), nv = prev === v ? 0 : v
  const w = { ...st.pref.w }; for (const p of pairs(g)) w[p] = (w[p] || 0) - Wt(prev) + Wt(nv)
  const no = { ...st.pref.no }, yes = { ...st.pref.yes }, mid = { ...st.pref.mid }
  delete no[key]; delete yes[key]; delete mid[key]
  if (nv < 0) no[key] = 1; if (nv === 1) yes[key] = 1
  return { ...st, pref: { ...st.pref, w, no, yes, mid } }
}
/** is the look the basic green outfit (nothing worn)? 👍/👎/☆ do nothing there */
export const isBasic = (g: Look) => !g.t || !g.b || !g.s

/** image files for the figure, bottom to top (same order as the dashboard) */
export function layers(g: Look): string[] {
  const L = [(g.b || "BASE") + ".jpg"]
  if (g.s) L.push((g.s === "S04" && g.b ? "S04_" + g.b : g.s) + ".webp")
  if (g.t) L.push("top_" + g.t + ".webp")
  if (g.l) L.push(g.l + ".webp")
  for (const x of ACC) if (g.a.includes(x)) L.push(x + ".webp")
  return L
}
export const thumb = (id: string) => "w_" + id + ".webp"

/** every image the widget can ask for (the pack builder checks they are all there) */
export function allFiles(): string[] {
  const f = new Set<string>(["BASE.jpg"])
  for (const [tab, , ids] of TABS) for (const id of ids) {
    for (const it of id === "JJ" ? FAMT : [id]) {
      f.add(thumb(it))
      if (slotOf(tab) === "t") f.add("top_" + it + ".webp"); else if (tab === "b") f.add(it + ".jpg"); else f.add(it + ".webp")
    }
  }
  for (const b of TABS.find(x => x[0] === "b")![2]) f.add("S04_" + b + ".webp")
  return [...f].sort()
}
