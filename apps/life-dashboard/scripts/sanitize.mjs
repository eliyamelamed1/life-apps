// Turns the live dashboard HTML into a repo-safe copy: every Notion id and email
// becomes {{ENV:KEY}}; the real values go to a private .env file (never committed).
// usage: node scripts/sanitize.mjs <live.html> <private.env> [keep.txt]
//   keep.txt = one hex per line that is safe to keep (image file names).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

const [, , input, envPath, keepPath] = process.argv
if (!input || !envPath) { console.error('usage: node scripts/sanitize.mjs <live.html> <private.env> [keep.txt]'); process.exit(2) }
const keep = new Set(keepPath && existsSync(keepPath) ? readFileSync(keepPath, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean) : [])
const env = new Map(existsSync(envPath) ? readFileSync(envPath, 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]) : [])
const key = (kind, v) => `${kind}_${createHash('sha256').update(v).digest('hex').slice(0, 10)}`

const RULES = [
  ['EMAIL', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g],
  ['ID', /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|\b[0-9a-f]{32}\b/gi],
]
let html = readFileSync(input, 'utf8'), n = 0
for (const [kind, re] of RULES) html = html.replace(re, (v) => {
  if (keep.has(v)) return v
  const k = key(kind, v); env.set(k, v); n++
  return `{{ENV:${k}}}`
})
mkdirSync(new URL('../src/', import.meta.url), { recursive: true })
writeFileSync(new URL('../src/index.html', import.meta.url), html)
writeFileSync(envPath, [...env].map(([k, v]) => `${k}=${v}`).join('\n') + '\n')
console.log(`sanitized ${n} values (${env.size} keys) -> src/index.html; private values -> ${envPath}`)
