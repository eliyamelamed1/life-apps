// The simulator check (tools/ios-sim.mjs) against a fake WebDriver, so it is tested without a Mac.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PAGES, urlFor, findProblems, connect, check, pickDevice, tapProblem, summary } from '../tools/ios-sim.mjs'

const good = { width: 402, height: 700, sideways: 0, down: 0, wide: [], text: 500, lum: 1, dark: false, errors: [], nav: ['Progress'] }

test('every page of the app is checked', () => {
  assert.deepEqual(PAGES, ['home', 'progress', 'finance', 'travel', 'styler', 'widgets'])
})

test('each address reloads the page and keeps the hash route', () => {
  assert.equal(urlFor('http://h:1', 'home', 'light'), 'http://h:1/?run=light-home#/')
  assert.equal(urlFor('http://h:1', 'travel', 'dark'), 'http://h:1/?run=dark-travel#/travel')
})

test('a healthy page has no problems, scrolling down is not one', () => {
  assert.deepEqual(findProblems({ ...good, down: 300 }, 'light'), [])
})

test('empty, sideways scroll, wrong theme and script errors are problems', () => {
  const p = findProblems({ ...good, text: 0, sideways: 12, lum: 0.95, dark: true, errors: ['boom'] }, 'dark')
  assert.equal(p.length, 4)
  assert.match(p.join(' | '), /empty.*sideways by 12px.*light in dark mode.*boom/)
  assert.match(findProblems({ ...good, dark: false, lum: 0.1 }, 'dark').join(), /did not switch/)
})

test('walks all pages over WebDriver, taps the tabs and writes the report', async () => {
  const seen = []
  let url = ''
  const server = createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      seen.push(`${req.method} ${req.url}`)
      const data = body ? JSON.parse(body) : {}
      let value = null
      if (req.url === '/session') value = { sessionId: 's1' }
      else if (req.url.endsWith('/url') && req.method === 'POST') url = data.url
      else if (req.url.endsWith('/element')) value = { 'element-6066-11e4-a52e-4f735466cecf': data.value }
      else if (req.url.includes('/click')) url = url.replace(/#.*/, '#/' + decodeURIComponent(req.url).match(/aria-label="(\w+)"/)[1].toLowerCase())
      else if (req.url.endsWith('/execute/sync')) {
        if (data.script.includes('__hits')) value = 'click button.on @787'
        else if (data.script.includes('elementFromPoint')) value = ''
        else if (data.script.includes('location.hash')) value = url.slice(url.indexOf('#'))
        else value = { ...good, down: 40, dark: url.includes('run=dark'), lum: url.includes('run=dark') ? 0.1 : 1 }
      }
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ value }))
    })
  })
  await new Promise((r) => server.listen(0, r))
  const out = mkdtempSync(join(tmpdir(), 'ios-'))
  const shots = []
  const driver = await connect(`http://127.0.0.1:${server.address().port}`, 'UDID')
  const report = await check({ driver, base: 'http://h:1', out, appearances: ['light', 'dark'], setAppearance: () => {}, shot: (f) => shots.push(f), settle: 0 })
  await driver.quit()
  server.close()
  assert.equal(report.pages.length, 12)
  assert.equal(shots.filter((f) => !f.includes('-bottom')).length, 12)
  assert.equal(shots.filter((f) => f.includes('-bottom')).length, 12)
  assert.equal(report.taps.length, 10)
  assert.deepEqual(report.taps.filter((t) => !t.ok || t.covered), [])
  assert.equal(report.taps[0].landed, 'click button.on @787')
  assert.equal(report.problems, 0)
  assert.equal(JSON.parse(readFileSync(join(out, 'report.json'), 'utf8')).pages.length, 12)
  assert.ok(seen.includes('DELETE /session/s1'))
})

test('picks the iPhone 17 on the newest iOS, never the Pro', () => {
  const d = (name, udid) => ({ name, udid, isAvailable: true })
  const list = { devices: {
    'com.apple.CoreSimulator.SimRuntime.iOS-26-2': [d('iPhone 17', 'old')],
    'com.apple.CoreSimulator.SimRuntime.iOS-26-10': [d('iPhone 17 Pro', 'pro'), d('iPhone 17', 'new')],
    'com.apple.CoreSimulator.SimRuntime.watchOS-27-0': [d('iPhone 17', 'watch')],
  } }
  assert.equal(pickDevice(list, 'iPhone 17').udid, 'new')
  assert.equal(pickDevice(list, 'iPhone 99'), null)
})

test('a failed tap is the page\'s fault only when the tab is covered or dead even to code', () => {
  assert.equal(tapProblem({ ok: true, covered: '' }), null)
  assert.match(tapProblem({ ok: true, covered: 'div.sheet' }), /covered by div.sheet/)
  assert.match(tapProblem({ ok: false, jsOk: false, covered: '' }), /does not open/)
  assert.equal(tapProblem({ ok: false, jsOk: true, covered: '' }), null)
})

test('Safari that is slow to start gets two more tries', async () => {
  let calls = 0
  const server = createServer((req, res) => {
    calls += 1
    res.statusCode = calls < 3 ? 500 : 200
    res.end(JSON.stringify({ value: calls < 3 ? { error: 'session not created', message: 'timed out' } : { sessionId: 's2' } }))
  })
  await new Promise((r) => server.listen(0, r))
  try {
    await connect(`http://127.0.0.1:${server.address().port}`, 'UDID', 0)
  } finally {
    server.close()
  }
  assert.equal(calls, 3)
})

test('the summary names what scrolls and how tall the boxes are', () => {
  const page = { ...good, page: 'home', appearance: 'light', down: 34, problems: [], scrollers: ['div.agl +34'], boxes: ['document 714', 'main 714 ends @714'] }
  const text = summary({ pages: [page], taps: [] }, 'iPhone 17')
  assert.match(text, /home light scrolls: div\.agl \+34/)
  assert.match(text, /home light boxes: document 714, main 714 ends @714/)
})

test('a theme that has not switched yet is measured once more', async () => {
  let asked = 0
  const driver = { go: async () => {}, tap: async () => {}, js: async (script) => {
    if (script.includes('location.hash')) return '#/'
    if (script.includes('__hits') || script.includes('elementFromPoint')) return ''
    asked += 1
    return { ...good, scrollers: [], boxes: [], dark: asked > 1, lum: asked > 1 ? 0.1 : 1 }
  } }
  const report = await check({ driver, base: 'http://h:1', out: mkdtempSync(join(tmpdir(), 'ios-')), appearances: ['dark'], setAppearance: () => {}, shot: () => {}, settle: 0 })
  assert.deepEqual(report.pages.flatMap((p) => p.problems), [])
})
