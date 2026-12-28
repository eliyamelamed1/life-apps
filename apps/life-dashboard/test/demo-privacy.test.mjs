// The repo is public: demo presets must be derived from the made-up demo inputs,
// never typed in as real-looking salary, investment or age figures.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/pages/finance/finance.js', import.meta.url), 'utf8')

test('plan presets hold no typed-in salary or investment figures', () => {
  const typed = src.match(/\['(Gross Monthly Salary|Monthly Investment)'\]\s*=\s*\d{3,}/g)
  assert.deepEqual(typed, null)
})

test('the start age fallback is the same neutral one everywhere', () => {
  const ages = [...src.matchAll(/num\((?:S\.)?I\['Start Age'\]\)\s*\|\|\s*(\d+)/g)].map((m) => m[1])
  assert.ok(ages.length >= 3)
  assert.deepEqual([...new Set(ages)], ['35'])
})
