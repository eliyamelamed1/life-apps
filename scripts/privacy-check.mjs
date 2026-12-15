// Fails if a tracked file holds something that must not be public:
// emails, ids (UUID / 32-hex), API keys, tokens, phone numbers, local paths.
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// image file names (content hashes) are safe: apps/*/keep-images.txt
const KEEP = new Set(execSync('git ls-files "apps/*/keep-images.txt"', { encoding: 'utf8' }).split('\n').filter(Boolean).flatMap((f) => readFileSync(f, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean)))

const RULES = [
  ['email', /[A-Za-z0-9._%+-]+@(?!example\.)[A-Za-z0-9-]+\.[A-Za-z.]{2,}/],
  ['uuid', /\b[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}\b/i],
  ['hex id', /\b[0-9a-f]{32}\b/i],
  ['api key', /\b(ntn_|secret_|sk-|r8_|ghp_|gho_|AKIA|AIza)[A-Za-z0-9_-]{8,}/],
  ['bearer token', /Bearer\s+[A-Za-z0-9._-]{20,}/],
  ['phone', /(\+972|\b05\d)[- ]?\d{3}[- ]?\d{4}\b/],
  ['private calendar url', /calendar\.google\.com\/calendar\/ical\/[^\s"'`]*%40/],
  ['local path', /\/(mnt|home)\/[a-z]/],
]
const SKIP = /\.(png|jpe?g|webp|gif|ico)$|^scripts\/privacy-check\.mjs$/

const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter((f) => f && !SKIP.test(f))
const hits = []
for (const f of files) {
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (/\/tests?\//.test(f) && /UID:/.test(line)) return // fake calendar event UIDs in test fixtures
    const clean = line.replace(/\b[0-9a-f]{32}\b/gi, (h) => (KEEP.has(h) ? '' : h))
    for (const [name, re] of RULES) if (re.test(clean)) hits.push(`${f}:${i + 1}  ${name}`)
  })
}
if (hits.length) { console.error('Private data found (repo is public):\n' + hits.join('\n')); process.exit(1) }
console.log(`privacy check: ${files.length} files clean`)
