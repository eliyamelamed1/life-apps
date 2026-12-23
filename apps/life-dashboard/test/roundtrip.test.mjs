import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('sanitize hides ids and emails and moves fonts out, build puts them back exactly', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ld-'))
  cpSync(new URL('../scripts', import.meta.url), join(dir, 'scripts'), { recursive: true })
  const id = ['12345678', '1234', '1234', '1234', '123456789abc'].join('-'), mail = ['someone', 'example.org'].join('@'), img = 'ab'.repeat(16), font = Buffer.from('not a real font').toString('base64')
  const live = `<a data-id="${id}" href="mailto:${mail}"><img src="wardrobe/${img}.webp"><style>@font-face{src:url(data:font/ttf;base64,${font})}</style>`
  writeFileSync(join(dir, 'live.html'), live); writeFileSync(join(dir, 'keep.txt'), img + '\n')
  execFileSync('node', ['scripts/sanitize.mjs', 'live.html', 'p.env', 'keep.txt'], { cwd: dir })
  const src = readFileSync(join(dir, 'src/index.html'), 'utf8')
  assert.ok(!src.includes(id) && !src.includes(mail) && src.includes(img) && !src.includes(font))
  execFileSync('node', ['scripts/build.mjs', 'p.env'], { cwd: dir })
  assert.equal(readFileSync(join(dir, 'dist/index.html'), 'utf8'), live)
})
