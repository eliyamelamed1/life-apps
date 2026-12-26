// node tools/pack.mjs <outDir>: writes release.json and LifeWidgets.scripting beside the code, and the one-time updater into outDir.
// Run it after every version change, before the push. script.json's version must go up, or phones see nothing new.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync, existsSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { join, resolve } from "node:path"
const dir = resolve(import.meta.dirname, ".."), out = resolve(process.argv[2] ?? "/tmp/life-widgets-out"), tmp = join(out, ".tmp")
const { release } = await import("../update_lib.ts")
const names = readdirSync(dir).filter(f => /^[a-z_]+\.tsx?$/.test(f) || f === "script.json"), files = Object.fromEntries(names.map(f => [f, readFileSync(join(dir, f), "utf8")])), version = JSON.parse(files["script.json"]).version
const zip = (src, to) => { rmSync(to, { force: true }); execFileSync("python3", ["-I", "-c", `import sys,os,zipfile
s,t=sys.argv[1:]
z=zipfile.ZipFile(t,"w",zipfile.ZIP_DEFLATED,compresslevel=9)
for f in sorted(os.listdir(s),key=lambda f:(f!="script.json",f)):
    i=zipfile.ZipInfo(f,(2026,1,1,0,0,0)); i.compress_type=zipfile.ZIP_DEFLATED; i.external_attr=0o644<<16; z.writestr(i,open(os.path.join(s,f),"rb").read())
z.close()`, src, to]) }
const fresh = d => { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); return d }
const rel = release(version, files), before = existsSync(join(dir, "release.json")) ? JSON.parse(readFileSync(join(dir, "release.json"), "utf8")) : null
if (Object.values(files).some(t => t.includes("\r"))) throw new Error("Windows line ends: check the files out again (.gitattributes)")
if (before?.version === version && JSON.stringify(before) !== JSON.stringify(rel) && !process.argv.includes("--same")) throw new Error("the code changed but script.json's version didn't (--same: this version was never pushed)")
const up = `LifeWidgets Update ${version.replace(/\.0$/, "")}`, upFile = join(out, up + ".scripting")
if (existsSync(upFile) && !process.argv.includes("--overwrite")) throw new Error(up + " exists already (--overwrite: write it again)")
let d = fresh(join(tmp, "app")); for (const f of names) cpSync(join(dir, f), join(d, f)); zip(d, join(dir, "LifeWidgets.scripting")); writeFileSync(join(dir, "release.json"), JSON.stringify(rel, null, 1) + "\n")
// --unpushed: this version isn't on GitHub yet, so the updater leaves automatic updates off; otherwise a check could bring the older version back
const mine = process.argv.includes("--unpushed") ? { ...files, "script.json": JSON.stringify({ ...JSON.parse(files["script.json"]), remoteResource: null }, null, 2) } : files
d = fresh(join(tmp, "updater")); cpSync(join(dir, "tools/updater"), d, { recursive: true }); cpSync(join(dir, "update_lib.ts"), join(d, "update_lib.ts"))
// its name carries the version: under a name that's already on the phone, Scripting only offers to replace the old one
const um = JSON.parse(readFileSync(join(d, "script.json"), "utf8"))
writeFileSync(join(d, "script.json"), JSON.stringify({ ...um, name: up, version, localizedNames: { en: up, he: up.replace("LifeWidgets Update", "עדכון LifeWidgets") } }, null, 2) + "\n")
writeFileSync(join(d, "payload.ts"), `export const PACK: { version: string; files: Record<string, string> } = ${JSON.stringify({ version, files: mine })}\n`)
zip(d, upFile); rmSync(tmp, { recursive: true, force: true }); console.log(version, names.length, "files")
