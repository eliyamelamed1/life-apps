// Replaces the script's code in its own folder, so its name, its place and with them its saved secrets stay.
// Used by Setup ("Check for updates") and by the one-time updater script (tools/updater). Never reads or writes secrets.
export type Copy = { dir: string; name: string; version: string; half: boolean } // half = an update stopped in the middle
export type Release = { version: string; files: Record<string, { len: number; sum: string }> }
export type Result = { ok: true; was: string } | { ok: false; restored: boolean; err: string }

export const FOLDER = "https://raw.githubusercontent.com/eliyamelamed1/life-apps/master/apps/life-widgets/"
const text = (e: any) => String(e?.message ?? e).slice(0, 200), last = (p: string) => p.replace(/\/+$/, "").split("/").pop()!
const read = (p: string) => FileManager.readAsStringSync(p) as string, has = (p: string) => FileManager.existsSync(p) as boolean

export function newer(a: string, b: string): boolean { // is version a newer than b
  const x = (a ?? "").split("."), y = (b ?? "").split(".")
  for (let i = 0; i < 3; i++) { const d = (parseInt(x[i]) || 0) - (parseInt(y[i]) || 0); if (d) return d > 0 }
  return false
}
/** a short fingerprint, to see that a file arrived whole (cyrb53) */
export function sum(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16)
}
export const release = (version: string, files: Record<string, string>): Release => ({ version, files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, { len: v.length, sum: sum(v) }])) })

export const backups = () => FileManager.documentsDirectory + "/LifeWidgets backup"
const metaOf = (dir: string): any => { try { return JSON.parse(read(dir + "/script.json")) } catch { return null } }
/** true when an update of this folder stopped in the middle. A mark that another update has since passed doesn't count. */
export function unfinished(dir: string, bak = backups()): boolean {
  const mark = bak + "/" + last(dir) + "/.writing"; if (!has(mark)) return false
  const now = metaOf(dir); return !now || now.version === read(mark)
}
/** every installed LifeWidgets, also a second copy that an import made ("LifeWidgets 2") */
export function findCopies(root: string, self = "", bak = backups()): Copy[] {
  const out: Copy[] = []
  for (const n of FileManager.readDirectorySync(root) as string[]) {
    const dir = root.replace(/\/+$/, "") + "/" + last(n)
    if (last(dir) === last(self || "-")) continue
    try {
      if (!has(dir + "/script.json") || !has(dir + "/widget.tsx") || !has(dir + "/lib.ts")) continue
      const j = metaOf(dir) ?? {}, half = unfinished(dir, bak)
      if (/^LifeWidgets/.test(j.name ?? last(dir)) || read(dir + "/lib.ts").includes("notion_token")) out.push({ dir, name: last(dir), version: j.version ?? "?", half })
    } catch { /* not ours, or not readable */ }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

/** Backs up, writes, reads back. script.json goes last, so the version only changes once all the code is in. If anything fails, the old code returns. */
export function apply(copy: { dir: string; version: string }, files: Record<string, string>, backup = backups()): Result {
  const { dir, version: was } = copy, bak = backup + "/" + last(dir), mark = bak + "/.writing"
  let old: any = {}
  try {
    if (!files["script.json"]) throw new Error("script.json is missing")
    const half = unfinished(dir, backup)
    old = JSON.parse(read((half ? bak : dir) + "/script.json"))
    if (!half) { // a half-written update keeps its first, whole backup
      if (has(bak)) FileManager.removeSync(bak)
      FileManager.createDirectorySync(bak, true)
      for (const f of Object.keys(files)) if (has(dir + "/" + f)) { const t = read(dir + "/" + f); FileManager.writeAsStringSync(bak + "/" + f, t); if (read(bak + "/" + f) !== t) throw new Error("no backup of " + f) }
    }
  } catch (e) { return { ok: false, restored: true, err: text(e) } } // nothing was changed yet
  // name and names stay as they are on this phone: the app knows the script by them
  const fresh = JSON.parse(files["script.json"]), meta = JSON.stringify({ ...old, ...fresh, name: old.name ?? fresh.name, localizedNames: old.localizedNames ?? fresh.localizedNames,
    remoteResource: old.remoteResource?.url && old.remoteResource.url === fresh.remoteResource?.url ? old.remoteResource : fresh.remoteResource ?? null }, null, 2) // the app writes its own notes into it, keep them
  const all: [string, string][] = [...Object.entries(files).filter(([f]) => f !== "script.json"), ["script.json", meta]]
  try {
    FileManager.writeAsStringSync(mark, old.version ?? was)
    for (const [f, t] of all) FileManager.writeAsStringSync(dir + "/" + f, t)
    for (const [f, t] of all) if (read(dir + "/" + f) !== t) throw new Error(f + " was not written whole")
    FileManager.removeSync(mark); return { ok: true, was }
  } catch (e) {
    let restored = true
    for (const [f] of [...all].reverse()) try { // script.json first: old code must never carry the new version
      if (has(bak + "/" + f)) { const t = read(bak + "/" + f); FileManager.writeAsStringSync(dir + "/" + f, t); if (read(dir + "/" + f) !== t) restored = false }
      else if (has(dir + "/" + f)) FileManager.removeSync(dir + "/" + f)
    } catch { restored = false }
    if (restored) try { FileManager.removeSync(mark) } catch { /* the next run overwrites it */ }
    return { ok: false, restored, err: text(e) }
  }
}

/** Reads release.json and the files that differ. null = nothing to do. Throws when there is no release, or a file didn't arrive whole, before anything is written. */
export async function fetchNew(dir: string, version: string): Promise<{ version: string; files: Record<string, string> } | null> {
  const get = async (f: string) => { const r = await fetch(FOLDER + f + "?t=" + Date.now()); if (r.status === 404) return null; if (!r.ok) throw new Error("GitHub " + r.status); return await r.text() }
  const t = await get("release.json"), rel: Release | null = t ? JSON.parse(t) : null
  if (!rel) throw new Error("GitHub has no version to download")
  // the same version once more when this copy has no address for automatic updates yet (it came from a file, before the push)
  if (!newer(rel.version, version) && !(rel.version === version && !metaOf(dir)?.remoteResource?.url)) return null
  const files: Record<string, string> = {}
  for (const [f, { len, sum: s }] of Object.entries(rel.files)) {
    if (!/^[a-z_]+\.(tsx?|json)$/.test(f)) throw new Error("unexpected file")
    const ok = (x: string | null) => x != null && x.length === len && sum(x) === s
    const here = f !== "script.json" && has(dir + "/" + f) ? read(dir + "/" + f) : null
    const got = ok(here) ? here : await get(f)
    if (!ok(got)) throw new Error("GitHub is still updating. Try again in a few minutes")
    files[f] = got!
  }
  return { version: rel.version, files }
}
