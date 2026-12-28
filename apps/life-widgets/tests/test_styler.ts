// Styler widget: image pack crypto, tile taps, ratings and random looks.
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { sha256, hex, seal, open, b64encode, b64decode, unhex } from "../styler_crypto.ts"
import * as S from "../styler_lib.ts"
import { createScorer } from "../styler_scorer.ts"
import { HEAD, src, dst } from "../tools/sync_scorer.ts"
import { PACK } from "../styler_assets.ts"

let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }
const eq = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b)

// --- crypto
for (const n of [0, 1, 55, 56, 63, 64, 65, 1000]) {
  const m = new Uint8Array(n).map((_, i) => (i * 31 + 7) & 255)
  ok(hex(sha256(m)) === createHash("sha256").update(m).digest("hex"), `sha256 matches node for ${n} bytes`)
}
for (const n of [0, 1, 2, 3, 4, 5, 100]) { const m = new Uint8Array(n).map((_, i) => i * 7); ok(eq([...b64decode(b64encode(m))], [...m]) && b64encode(m) === Buffer.from(m).toString("base64"), `base64 round trip ${n} bytes`) }
const key = "11".repeat(32), files = { "a.jpg": new Uint8Array([1, 2, 3]), "b.webp": new Uint8Array(70).fill(9) }
const pk = seal(files, unhex(key), new Uint8Array(16).fill(4))
const back = open(pk, key)
ok(eq(Object.keys(back).sort(), ["a.jpg", "b.webp"]) && eq([...back["b.webp"]], [...files["b.webp"]]), "pack opens with the right key")
ok(!Buffer.from(b64decode(pk.data)).includes(Buffer.from(files["b.webp"])), "pack bytes are not readable without the key")
let err = ""; try { open(pk, "22".repeat(32)) } catch (e: any) { err = e.message } ok(err === "Wrong key", "wrong key is refused")
err = ""; try { open(pk, "not a key") } catch (e: any) { err = e.message } ok(err === "Wrong key", "garbage key is refused")
err = ""; try { open({ ...pk, data: b64encode(new Uint8Array(b64decode(pk.data)).map((x, i) => i === 5 ? x ^ 1 : x)) }, key) } catch (e: any) { err = e.message } ok(err === "Image pack is damaged", "damaged pack is caught")
ok(PACK.v === 1 && PACK.tag.length === 16 && PACK.data.length > 100000, "committed pack is encrypted (tag + data, no file names)")
ok(!/\.(jpg|webp)/.test(JSON.stringify({ ...PACK, data: "" })), "file names are not visible in the committed pack")

// --- shared scorer copy
ok(readFileSync(dst, "utf8") === HEAD + readFileSync(src, "utf8"), "styler_scorer.ts is an exact copy of apps/styler-scorer (run tools/sync_scorer.ts)")

// --- taps
let st = S.newState()
ok(eq(st.look, { t: "T04", l: "", b: "J03", s: "S02", a: [] }), "first look = white tee, light jeans, white sneakers")
st = S.select(st, "l", "K03"); ok(st.look.l === "K03", "tap a jacket = wear it")
st = S.select(st, "l", "K03"); ok(st.look.l === "", "tap the worn jacket again = take it off")
st = S.select(st, "t", "T02"); ok(st.look.t === "T02" && !S.isOn(st, "t", "JJ"), "tap striped tee")
st = S.select(st, "t", "JJ"); ok(st.look.t === "T04" && S.isOn(st, "t", "JJ"), "tap the J&J tile = last J&J color")
st = S.select(st, "t", "JJ"); ok(st.look.t === "T16" && S.tileItem(st, "JJ") === "T16", "tap the worn J&J tile = next color, tile shows it")
for (let i = 0; i < 7; i++) st = S.select(st, "t", "JJ"); ok(st.look.t === "T04", "colors wrap around after 8")
st = S.select(st, "a", "A03"); st = S.select(st, "a", "A01"); ok(eq(st.look.a, ["A01", "A03"]), "extras stack, in layer order")
st = S.select(st, "a", "A01"); ok(eq(st.look.a, ["A03"]), "tap an extra again = remove it")
st = S.select(st, "b", "P01"); st = S.select(st, "s", "S04")
ok(eq(S.layers(st.look), ["P01.jpg", "S04_P01.webp", "top_T04.webp", "A03.webp"]), "layers bottom to top; boots use the per-pants file")
ok(st.tab === "s", "tapping a tile keeps its tab")
ok(S.setTab(st, "a").tab === "a", "tab switch")
const r0 = S.reset(st); ok(eq(S.layers(r0.look), ["BASE.jpg"]) && S.isBasic(r0.look), "⟲ = basic green outfit")

// --- tank tops have a tab of their own, and still dress the shirt slot
const kTab = S.TABS.find(x => x[0] === ("k" as any)), tTab = S.TABS.find(x => x[0] === "t")!
ok(!!kTab && eq(kTab[2], ["T03"]) && !tTab[2].includes("T03"), "the tank top is in its own tab, and only there")
ok(new Set(S.TABS.flatMap(x => x[2])).size === S.TABS.flatMap(x => x[2]).length && S.TABS.length === 6, "every item is in one tab, six tabs")
{ let k = S.select(S.newState(), "l", "K03"); k = S.setTab(k, "k" as any); ok(!S.isOn(k, "k" as any, "T03"), "tank tops tab: not worn yet")
  k = S.select(k, "k" as any, "T03"); ok(k.look.t === "T03" && k.look.l === "K03" && k.look.b === "J03" && k.tab === ("k" as any) && !("k" in k.look), "a tap wears it in the shirt's place, the rest stays")
  ok(S.isOn(k, "k" as any, "T03") && !S.TABS.find(x => x[0] === "t")![2].some(id => S.isOn(k, "t", id)), "it is marked in its tab, and no shirt is")
  ok(eq(S.layers(k.look), ["J03.jpg", "S02.webp", "top_T03.webp", "K03.webp"]), "the figure wears it under the jacket")
  ok(S.lookKey(k.look) === "T03|K03|J03|S02" && S.isFav(S.toggleFav(k)) && S.rating(S.rate(k, 1)) === 1, "favorites and ratings work with it")
  k = S.select(k, "t", "JJ"); ok(k.look.t === "T04" && !S.isOn(k, "k" as any, "T03"), "a shirt takes its place")
  ok(eq(S.load(JSON.parse(JSON.stringify({ ...k, tab: "k" }))).tab, "k") && S.load({ look: { t: "T03", l: "", b: "J02", s: "S01", a: [] }, tab: "t" }).look.t === "T03", "the open tab is kept, and a tank top saved by an older version stays on") }

// --- favorites + ratings
st = { ...S.newState() }
st = S.toggleFav(st); ok(S.isFav(st) && st.pref.fav[0] === "T04|-|J03|S02", "☆ adds the look")
st = S.toggleFav(st); ok(!S.isFav(st), "☆ again removes it")
st = S.rate(st, 1); ok(S.rating(st) === 1 && st.pref.w["J03+T04"] === 1, "👍 marks the look and learns its pairs")
st = S.rate(st, 1); ok(S.rating(st) === 0 && st.pref.w["J03+T04"] === 0, "👍 again = undo")
st = S.rate(st, -1); ok(S.rating(st) === -1 && st.pref.w["J03+T04"] === -1.5, "👎 = -1.5 per pair")
st = S.rate(st, 1); ok(S.rating(st) === 1 && st.pref.w["J03+T04"] === 1 && !st.pref.no["T04|-|J03|S02"], "👎 then 👍 switches cleanly")
const sc = createScorer({ pref: st.pref, mode: "day", band: "mild" })
ok(sc.scoreLook({ t: "T04", l: "", b: "J03", s: "S02" }) >= 6, "a 👍 look always scores green in the shared scorer")
const sc2 = createScorer({ pref: S.rate(S.newState(), -1).pref })
ok(sc2.scoreLook({ t: "T04", l: "", b: "J03", s: "S02" }) < -40, "a 👎 look is never suggested")

// --- 🎲
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const score = createScorer({ band: "mild" }).scoreLook as S.Score
const base = S.newState(); let greens = 0, same = 0, trip = 0
for (let i = 0; i < 40; i++) { const n = S.random(base, rnd, score); if (score(n.look) >= S.GREEN) greens++; if (S.lookKey(n.look) === S.lookKey(base.look)) same++; if (["S04", "P01", "P02"].some(x => x === n.look.s || x === n.look.b)) trip++ }
ok(greens === 40, "🎲 gives only green looks (" + greens + "/40)")
ok(same === 0, "🎲 never returns the current look")
ok(trip === 0, "🎲 never suggests trip gear for everyday")
const withAcc = S.random(S.select(base, "a", "A02"), rnd, score); ok(eq(withAcc.look.a, ["A02"]), "🎲 keeps your extras")

// --- state from storage
ok(eq(S.load(null), S.newState()), "empty storage = first look")
ok(S.load({ tab: "zz", look: { t: "T05" } }).tab === "t" && S.load({ look: { t: "T05" } }).look.b === "J03", "bad stored values fall back")
ok(S.allFiles().length === 77 && S.allFiles().includes("S04_P02.webp") && S.allFiles().includes("w_T16.webp"), "77 images in the catalog")

if (fails) { console.log(fails + " failed"); process.exit(1) } else console.log("all styler tests passed")
