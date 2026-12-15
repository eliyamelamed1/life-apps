import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createScorer, GREEN } from '../scorer.js'

const look = (k) => { const [t, l, b, s] = k.split('|'); return { t, l, b, s } }
const score = (k, opts) => createScorer(opts).scoreLook(look(k))

test('looks the user picked as good are green', () => {
  for (const k of ['T04|K03|J05|S02', 'T05|K03|J05|S02']) assert.ok(score(k) >= GREEN, k)
})

test('sandals with a jacket are never green', () => {
  assert.ok(score('T04|K01|J05|S03') < GREEN)
})

test('trip gear is never green in everyday mode', () => {
  assert.ok(score('T04||P01|S04') < GREEN)
})

test('two fighting patterns are never green', () => {
  assert.ok(score('T02|K03|J05|S02') < GREEN)
})

test('a disliked look is never suggested', () => {
  assert.ok(score('T04|K03|J05|S02', { pref: { no: { 'T04|K03|J05|S02': 1 } } }) < -40)
})

test('a liked look stays green', () => {
  assert.ok(score('T04||J03|S02', { pref: { yes: { 'T04|-|J03|S02': 1 } } }) >= 6)
})

test('trip mode wants hiking boots', () => {
  assert.ok(score('T04||J03|S02', { mode: 'trip' }) < score('T04||J03|S02'))
})

test('the reasons list explains the score', () => {
  const why = []
  createScorer().scoreLook(look('T04|K03|J05|S02'), why)
  assert.ok(why.length > 0 && why.every(([v, txt]) => typeof v === 'number' && typeof txt === 'string'))
})
