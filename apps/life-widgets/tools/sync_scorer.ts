// Copies the shared outfit scorer (apps/styler-scorer) into this script folder:
// Scripting imports only files inside the script, so the widget keeps an exact copy.
// usage: node --experimental-strip-types tools/sync_scorer.ts   (tests fail when the copy is stale)
import { readFileSync, writeFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

export const HEAD = "// @ts-nocheck\n// Exact copy of apps/styler-scorer/scorer.js, made by tools/sync_scorer.ts. Edit the original, then re-run the tool.\n"
const here = dirname(fileURLToPath(import.meta.url))
export const src = join(here, "..", "..", "styler-scorer", "scorer.js"), dst = join(here, "..", "styler_scorer.ts")
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(dst, HEAD + readFileSync(src, "utf8")); console.log("synced " + dst) }
