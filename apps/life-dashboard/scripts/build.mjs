// Puts the private values back: src/index.html + .env -> dist/index.html (ready to publish).
// usage: node scripts/build.mjs [private.env]   (default: apps/life-dashboard/.env)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const envPath = process.argv[2] || new URL('../.env', import.meta.url)
const env = Object.fromEntries(readFileSync(envPath, 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const src = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8')
  .replace(/\{\{FONT:([0-9a-f]+\.ttf)\}\}/g, (m, f) => 'data:font/ttf;base64,' + readFileSync(new URL('../src/fonts/' + f, import.meta.url)).toString('base64'))
const missing = new Set()
const out = src.replace(/\{\{ENV:([A-Z]+_[0-9a-f]+)\}\}/g, (m, k) => (k in env ? env[k] : (missing.add(k), m)))
if (missing.size) { console.error('missing in .env: ' + [...missing].join(', ')); process.exit(1) }
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true })
writeFileSync(new URL('../dist/index.html', import.meta.url), out)
console.log('built dist/index.html')
