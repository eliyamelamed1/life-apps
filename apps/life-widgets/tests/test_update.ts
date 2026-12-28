// The in-place update: finds every LifeWidgets, backs it up, replaces the code, and puts the old code back when a write fails.
import { readFileSync, readdirSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { apply, findCopies, fetchNew, newer, release, sum, unfinished } from "../update_lib.ts"
const dir = new URL("..", import.meta.url).pathname
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }

// a small file system in memory; `fail` can stop a write or cut it short, `denied` refuses everything
const S = "/icloud/Scripting/scripts", B = "/docs/LifeWidgets backup"
let disk: Record<string, string> = {}, fail: (p: string, n: number) => "" | "throw" | "cut" = () => "", writes = 0, denied = false, secrets = 0
const isDir = (p: string) => Object.keys(disk).some(k => k.startsWith(p + "/"))
const g = globalThis as any
g.FileManager = {
  existsSync: (p: string) => { if (denied) throw new Error("Permission denied"); return p in disk || isDir(p) },
  readDirectorySync: (p: string) => { if (denied) throw new Error("Permission denied"); return [...new Set(Object.keys(disk).filter(k => k.startsWith(p + "/")).map(k => k.slice(p.length + 1).split("/")[0]))] },
  readAsStringSync: (p: string) => { if (!(p in disk)) throw new Error("no file " + p); return disk[p] },
  writeAsStringSync: (p: string, t: string) => { const f = fail(p, ++writes); if (f === "throw") throw new Error("disk full"); disk[p] = f === "cut" ? t.slice(0, 5) : t },
  createDirectorySync: () => {}, removeSync: (p: string) => { for (const k of Object.keys(disk)) if (k === p || k.startsWith(p + "/")) delete disk[k] },
}
g.Keychain = g.Storage = new Proxy({}, { get: () => () => { secrets++; return null } })
const put = (n: string, f: Record<string, string>) => { for (const [k, v] of Object.entries(f)) disk[`${S}/${n}/${k}`] = v }
const install = (n: string, version: string, name = n, extra = {}) => put(n, { "script.json": JSON.stringify({ name, version, entry: "index.tsx", ...extra }), "widget.tsx": "old widget " + version, "lib.ts": `Keychain.get("notion_token") // ${version}`, "index.tsx": "old index", "old_only.ts": "left alone" })
const reset = () => { disk = {}; fail = () => ""; writes = 0; denied = false; put("Other", { "script.json": '{"name":"Weather"}', "widget.tsx": "w", "lib.ts": "x" }); disk[S + "/loose.txt"] = "x" }
const names = readdirSync(dir).filter(f => /^[a-z_]+\.tsx?$/.test(f) || f === "script.json"), NEW = Object.fromEntries(names.map(f => [f, readFileSync(dir + f, "utf8")])) as Record<string, string>
const V = JSON.parse(NEW["script.json"]).version, meta = (n: string) => JSON.parse(disk[`${S}/${n}/script.json`])
const whole = (n: string) => names.every(f => f === "script.json" || disk[`${S}/${n}/${f}`] === NEW[f])

ok(newer("1.6.0", "1.5.0") && newer("1.10.0", "1.9.9") && !newer("1.6.0", "1.6.0") && !newer("1.5.9", "1.6") && newer("1.6.0", "?"), "versions compare by number")

reset(); ok(findCopies(S, "", B).length === 0, "none installed: an empty list, other scripts are not touched")
reset(); install("LifeWidgets", "1.2.0"); install("LifeWidgets 2", "1.5.0", "LifeWidgets"); install("Home", "1.4.0", "Home"); install("LifeWidgets Update", "9", "LifeWidgets Update")
ok(findCopies(S, S + "/LifeWidgets Update", B).map(c => c.name + c.version).join() === "Home1.4.0,LifeWidgets1.2.0,LifeWidgets 21.5.0", "finds an import's second copy and a renamed one, never itself")
const other = JSON.stringify(Object.entries(disk).filter(([k]) => k.includes("/Other/")))

for (const v of ["1.0.0", "1.2.0", "1.4.0", "1.5.0", "1.6.0", "1.7.0", "1.8.0", "1.9.0", "1.10.0", "1.11.0", "1.12.0", "1.12.1", "1.12.2", "1.12.3", "1.12.4"]) {
  reset(); install("LifeWidgets", v, "LifeWidgets", { color: "red" }); const r = apply(findCopies(S, "", B)[0], NEW, B)
  ok(r.ok && whole("LifeWidgets") && meta("LifeWidgets").version === V && meta("LifeWidgets").name === "LifeWidgets" && r.was === v, `${v} becomes ${V} in the same folder, same name`)
  ok(disk[S + "/LifeWidgets/old_only.ts"] === "left alone" && disk[B + "/LifeWidgets/widget.tsx"] === "old widget " + v && !(B + "/LifeWidgets/.writing" in disk), `${v}: files that aren't ours stay, the old code is kept as a backup`)
}
reset(); install("Home", "1.4.0", "Home"); apply(findCopies(S, "", B)[0], NEW, B); ok(meta("Home").name === "Home", "a renamed copy keeps its name, so the app still knows it")
const url = JSON.parse(NEW["script.json"]).remoteResource?.url
ok(/^https:\/\/raw\.githubusercontent\.com\/eliyamelamed1\/life-apps\/master\//.test(url) && JSON.parse(NEW["script.json"]).remoteResource.autoUpdateInterval >= 1800, "updates come from the branch, not from one commit")
reset(); install("LifeWidgets", "1.5.0", "LifeWidgets", { remoteResource: null }); apply(findCopies(S, "", B)[0], NEW, B); ok(meta("LifeWidgets").remoteResource.url === url, "an old copy gets the automatic update address")
reset(); install("LifeWidgets", "1.5.0", "LifeWidgets", { remoteResource: { url, autoUpdateInterval: 9000, hash: "app's own" } }); apply(findCopies(S, "", B)[0], NEW, B); ok(meta("LifeWidgets").remoteResource.hash === "app's own", "what the app wrote about updates stays")

// every write can fail, or arrive cut: the old version is back, whole
for (const how of ["throw", "cut"] as const) {
  let bad = 0, n = 1
  for (; n < 60; n++) {
    reset(); install("LifeWidgets", "1.5.0"); const before = JSON.stringify(Object.entries(disk).filter(([k]) => k.startsWith(S)).sort())
    fail = (_, i) => i === n ? how : ""; const r = apply(findCopies(S, "", B)[0], NEW, B)
    if (writes < n) break
    if (r.ok ? !whole("LifeWidgets") || meta("LifeWidgets").version !== V : !r.restored || JSON.stringify(Object.entries(disk).filter(([k]) => k.startsWith(S)).sort()) !== before) bad++
  }
  ok(!bad && n > names.length, `a write that ${how === "throw" ? "fails" : "arrives cut"}, at any of ${n - 1} points: old version whole again, or new one whole`)
}
// the phone stops in the middle and even the restore fails: the next run finishes from the first backup
reset(); install("LifeWidgets", "1.5.0"); fail = (p, i) => i > 8 && p.startsWith(S) ? "throw" : ""; let r = apply(findCopies(S, "", B)[0], NEW, B)
ok(!r.ok && !r.restored, "says so when the old version couldn't be put back"); fail = () => ""
r = apply({ dir: S + "/LifeWidgets", version: "1.5.0" }, NEW, B); ok(r.ok && whole("LifeWidgets") && disk[B + "/LifeWidgets/index.tsx"] === "old index", "tapping again finishes it, and the first backup is not overwritten")
// stopped after script.json, or script.json itself cut: still offered, never shown as finished
reset(); install("LifeWidgets", "1.5.0"); fail = (p, i) => i > 6 && p.startsWith(S) ? "throw" : ""; apply(findCopies(S, "", B)[0], NEW, B); fail = () => ""; ok(findCopies(S, "", B)[0].half && unfinished(S + "/LifeWidgets", B), "a half update is listed as unfinished")
disk[S + "/LifeWidgets/script.json"] = '{"na'; const h = findCopies(S, "", B)[0]; ok(h?.half && apply(h, NEW, B).ok && whole("LifeWidgets") && meta("LifeWidgets").name === "LifeWidgets" && !findCopies(S, "", B)[0].half, "even with a cut script.json, and one more tap finishes it")
// the restore fails too, after everything was written: old code must not carry the new version
reset(); install("LifeWidgets", "1.5.0"); { const rd = g.FileManager.readAsStringSync; let hit = false; g.FileManager.readAsStringSync = (p: string) => { if (!hit && p === S + "/LifeWidgets/widget.tsx" && disk[p] === NEW["widget.tsx"]) { hit = true; return "bad" } return rd(p) }; apply(findCopies(S, "", B)[0], NEW, B); g.FileManager.readAsStringSync = rd } ok(meta("LifeWidgets").version === "1.5.0" && disk[S + "/LifeWidgets/widget.tsx"] === "old widget 1.5.0", "a bad read-back puts back the old version and its number")
// a mark that the app's own update has passed is not trusted: the next backup is fresh
reset(); install("LifeWidgets", "1.7.0"); disk[B + "/LifeWidgets/.writing"] = "1.5.0"; disk[B + "/LifeWidgets/widget.tsx"] = "very old"; ok(!findCopies(S, "", B)[0].half, "an old mark is ignored after another update"); fail = (p, i) => i === names.length + 4 ? "throw" : ""; r = apply(findCopies(S, "", B)[0], NEW, B); fail = () => ""; ok(!r.ok && r.restored && disk[S + "/LifeWidgets/widget.tsx"] === "old widget 1.7.0", "and a failure goes back to that version, not to a very old one")
reset(); install("LifeWidgets", "1.5.0"); const c0 = findCopies(S, "", B)[0]; denied = true; r = apply(c0, NEW, B); let threw = false; try { findCopies(S, "", B) } catch { threw = true }
ok(!r.ok && r.restored && writes === 0 && threw, "no access to files: says so, changes nothing")
ok(other === JSON.stringify(Object.entries(disk).filter(([k]) => k.includes("/Other/"))) && secrets === 0, "other scripts, Keychain and Storage are never touched")

// check for updates from inside LifeWidgets
const web: Record<string, string> = { ...NEW, "release.json": JSON.stringify(release("9.0.0", { ...NEW, "script.json": NEW["script.json"].replace(V, "9.0.0") })) }; web["script.json"] = NEW["script.json"].replace(V, "9.0.0"); const asked: string[] = []
g.fetch = async (u: string) => { const f = u.split("/").pop()!.split("?")[0]; asked.push(f); return f in web ? { ok: true, status: 200, text: async () => web[f] } : { ok: false, status: 404, text: async () => "" } }
reset(); for (const f of names) disk[`${S}/LifeWidgets/${f}`] = NEW[f]; disk[S + "/LifeWidgets/widget.tsx"] = "older"
let n = await fetchNew(S + "/LifeWidgets", V); ok(n?.version === "9.0.0" && asked.sort().join() === "release.json,script.json,widget.tsx", "downloads only the files that changed (not the 1 MB of photos)")
r = apply({ dir: S + "/LifeWidgets", version: V }, n!.files, B); ok(r.ok && meta("LifeWidgets").version === "9.0.0" && whole("LifeWidgets"), "and installs them")
ok(await fetchNew(S + "/LifeWidgets", "9.0.0") === null, "same version: nothing to do")
{ const p = S + "/LifeWidgets/script.json", was = disk[p]; disk[p] = JSON.stringify({ ...JSON.parse(was), remoteResource: null }); const m = await fetchNew(S + "/LifeWidgets", "9.0.0"); ok(!!m && apply({ dir: S + "/LifeWidgets", version: "9.0.0" }, m.files, B).ok && meta("LifeWidgets").remoteResource.url === url && await fetchNew(S + "/LifeWidgets", "9.0.0") === null, "a copy without the update address gets it at the same version, once") }
web["widget.tsx"] = web["widget.tsx"].slice(0, 100); disk[S + "/LifeWidgets/widget.tsx"] = "older"; let e = ""; try { await fetchNew(S + "/LifeWidgets", V) } catch (x: any) { e = x.message } ok(/Try again/.test(e), "a file that didn't arrive whole stops it before anything is written")
delete web["release.json"]; e = ""; try { await fetchNew(S + "/LifeWidgets", V) } catch (x: any) { e = x.message } ok(/no version/.test(e), "no release on GitHub: says so, not \"newest\"")

// what goes to GitHub belongs together
const rel = JSON.parse(readFileSync(dir + "release.json", "utf8")); ok(JSON.stringify(rel) === JSON.stringify(release(V, NEW)), "release.json matches the code (else: node tools/pack.mjs)")
const zip = JSON.parse(execFileSync("python3", ["-I", "-c", "import sys,json,zipfile\nz=zipfile.ZipFile(sys.argv[1]);print(json.dumps({n:z.read(n).decode() for n in z.namelist()}))", dir + "LifeWidgets.scripting"], { maxBuffer: 1e8 }).toString()); ok(JSON.stringify(Object.entries(zip).sort()) === JSON.stringify(Object.entries(NEW).sort()), "LifeWidgets.scripting holds exactly this code")
const idx = NEW["index.tsx"]; ok(!/useState\(token\(\)|useState\(gcalUrl\(\)/.test(idx), "Setup never puts a saved secret back on the screen")
const up = readFileSync(dir + "tools/updater/index.tsx", "utf8"); ok(!/Keychain|Storage|fetch\(/.test(up), "the updater script reads no secrets and sends nothing")
ok(sum("a") !== sum("b") && sum("") === sum(""), "fingerprints differ")
console.log(fails ? "FAILED " + fails : "ALL PASS"); process.exit(fails ? 1 : 0)
