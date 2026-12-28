// Opens the demo build (made-up data) in the iOS Simulator's Safari, saves what the phone shows
// (light and dark, every page), measures each page and taps the bottom tabs. Needs a Mac with Xcode:
// .github/workflows/ios-simulator.yml runs it.
//   node tools/ios-sim.mjs device                      prints the UDID of the iPhone 17 simulator
//   node tools/ios-sim.mjs run <udid> <base> <out>     safaridriver must be listening on :4444
import { execFileSync } from 'node:child_process'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const PAGES = ['home', 'progress', 'finance', 'travel', 'styler', 'widgets']
const TABS = ['Progress', 'Finance', 'Travel', 'Styler', 'Home']

// the query differs per visit, so Safari loads the page again instead of only changing the hash
export const urlFor = (base, page, run) => `${base}/?run=${run}-${page}#/${page === 'home' ? '' : page}`

export function pickDevice(list, name) {
  const version = (k) => (k.match(/SimRuntime\.iOS-([\d-]+)$/)?.[1] ?? '').split('-').map(Number)
  const newer = (a, b) => version(b)[0] - version(a)[0] || (version(b)[1] ?? 0) - (version(a)[1] ?? 0)
  for (const runtime of Object.keys(list.devices).filter((k) => /SimRuntime\.iOS-/.test(k)).sort(newer)) {
    const found = list.devices[runtime].find((d) => d.name === name && d.isAvailable)
    if (found) return { ...found, runtime: version(runtime).join('.') }
  }
  return null
}

export function findProblems(m, appearance) {
  const out = []
  if (m.text < 20) out.push('the page is empty')
  if (m.sideways > 1) out.push(`scrolls sideways by ${m.sideways}px (${m.wide.join(', ') || 'no single element'})`)
  if (appearance === 'dark' && !m.dark) out.push('Safari did not switch to dark mode')
  else if (appearance === 'dark' && m.lum > 0.5) out.push('stays light in dark mode')
  if (appearance === 'light' && m.lum < 0.5) out.push('is dark in light mode')
  if (m.errors.length) out.push(`script errors: ${m.errors.join('; ')}`)
  return out
}

export function tapProblem(t) {
  if (t.covered) return `covered by ${t.covered}`
  if (!t.ok && !t.jsOk) return 'does not open'
  return null
}

// runs inside the page: what a finger in the middle of the button would hit, '' when it is the button itself
const covering = (css) => `
  const b = document.querySelector(${JSON.stringify(css)}), r = b.getBoundingClientRect()
  const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
  if (top && b.contains(top)) return ''
  return top ? top.tagName.toLowerCase() + '.' + String(top.getAttribute('class') || '').split(' ')[0] : 'nothing: off screen'`

// records where a tap really lands, so a missed WebDriver tap can be told from a dead button
const LISTEN = `
  window.__hits = []
  for (const type of ['touchstart', 'pointerdown', 'click'])
    addEventListener(type, (e) => window.__hits.push(type + ' ' + e.target.tagName.toLowerCase() + '.' + String(e.target.getAttribute('class') || '').split(' ')[0] + ' @' + Math.round(e.clientY ?? e.touches[0].clientY)), { capture: true, once: true })`
const LANDED = `
  const b = document.querySelector('nav.pnav button'), r = b.getBoundingClientRect()
  return (window.__hits.join(', ') || 'no touch or click reached the page') + ' (tab middle @' + Math.round(r.y + r.height / 2) + ' of ' + innerHeight + ')'`

// runs inside the page
const METRICS = `
  if (!window.__errs) { window.__errs = []; addEventListener('error', (e) => window.__errs.push(String(e.message))) }
  const de = document.documentElement, w = de.clientWidth
  const all = [...document.querySelectorAll('body *')]
  const scrolls = (e, axis) => /(auto|scroll)/.test(getComputedStyle(e)['overflow' + axis])
  const clipped = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true; return false }
  const wide = all.filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > w + 1 && !clipped(e))
  const down = Math.max(de.scrollHeight - innerHeight, 0, ...all.filter((e) => scrolls(e, 'Y')).map((e) => e.scrollHeight - e.clientHeight))
  const name = (e) => e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').split(' ')[0]
  const scrollers = [
    ...(de.scrollHeight - innerHeight > 1 ? ['document +' + (de.scrollHeight - innerHeight)] : []),
    ...all.filter((e) => scrolls(e, 'Y') && e.scrollHeight - e.clientHeight > 1).map((e) => name(e) + ' +' + (e.scrollHeight - e.clientHeight)),
  ].slice(0, 6)
  const boxes = ['document ' + de.scrollHeight, ...['.app', '.main', '.agl', 'nav.pnav'].flatMap((css) => {
    const r = document.querySelector(css)?.getBoundingClientRect()
    return r ? [css + ' ' + Math.round(r.height) + ' from ' + Math.round(r.top) + ' to ' + Math.round(r.bottom)] : []
  })]
  const rgb = [document.body, de].map((e) => getComputedStyle(e).backgroundColor.match(/[\\d.]+/g).map(Number)).find((c) => c[3] !== 0) || [255, 255, 255]
  return {
    width: w, height: innerHeight,
    sideways: Math.max(de.scrollWidth - w, 0),
    wide: wide.slice(0, 4).map((e) => e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').split(' ')[0]),
    down: Math.round(down),
    scrollers, boxes,
    below: down > 8 ? all.filter((e) => !e.firstElementChild && e.textContent.trim() && e.getBoundingClientRect().top < innerHeight + down && e.getBoundingClientRect().bottom > innerHeight + 1).slice(0, 4).map((e) => e.textContent.trim().slice(0, 30)) : [],
    text: (document.getElementById('root')?.innerText || '').trim().length,
    lum: (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255,
    dark: matchMedia('(prefers-color-scheme: dark)').matches,
    errors: window.__errs,
  }`
const TO_BOTTOM = `
  scrollTo(0, document.documentElement.scrollHeight)
  for (const e of document.querySelectorAll('body *')) if (/(auto|scroll)/.test(getComputedStyle(e).overflowY)) e.scrollTop = e.scrollHeight`

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function connect(server, udid, pause = 15000) {
  const call = async (method, path, body) => {
    const res = await fetch(server + path, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(240000) })
    const { value } = await res.json()
    if (!res.ok) throw new Error(`${method} ${path}: ${value?.error} ${value?.message}`)
    return value
  }
  const wanted = { capabilities: { alwaysMatch: { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': udid } } }
  let sessionId
  // the first launch of the simulator's Safari sometimes takes longer than safaridriver waits
  for (let attempt = 1; !sessionId; attempt++) {
    try {
      sessionId = (await call('POST', '/session', wanted)).sessionId
    } catch (e) {
      if (attempt === 3) throw e
      console.error(`attempt ${attempt}: ${e.message}`)
      await sleep(pause)
    }
  }
  const s = `/session/${sessionId}`
  return {
    go: (url) => call('POST', `${s}/url`, { url }),
    js: (script) => call('POST', `${s}/execute/sync`, { script, args: [] }),
    async tap(css) {
      const el = await call('POST', `${s}/element`, { using: 'css selector', value: css })
      await call('POST', `${s}/element/${encodeURIComponent(Object.values(el)[0])}/click`, {})
    },
    quit: () => call('DELETE', s),
  }
}

export async function check({ driver, base, out, appearances, setAppearance, shot, settle = 2500 }) {
  mkdirSync(out, { recursive: true })
  const report = { pages: [], taps: [], problems: 0 }
  for (const appearance of appearances) {
    setAppearance(appearance)
    for (const page of PAGES) {
      await driver.go(urlFor(base, page, appearance))
      await sleep(settle)
      let m = await driver.js(METRICS)
      // the first page after a theme change can be read before Safari has switched
      if (m.dark !== (appearance === 'dark')) {
        await sleep(settle)
        m = await driver.js(METRICS)
      }
      shot(`${out}/${appearance}-${page}.png`)
      if (m.down > 8) {
        await driver.js(TO_BOTTOM)
        await sleep(settle / 3)
        shot(`${out}/${appearance}-${page}-bottom.png`)
      }
      report.pages.push({ page, appearance, ...m, problems: findProblems(m, appearance) })
    }
    await driver.go(urlFor(base, 'home', `${appearance}-tap`))
    await sleep(settle)
    for (const tab of TABS) {
      const css = `nav.pnav button[aria-label="${tab}"]`
      const opened = async () => {
        await sleep(settle / 3)
        const hash = await driver.js('return location.hash')
        return (hash.replace(/^#\/?/, '').split('?')[0] || 'home') === tab.toLowerCase()
      }
      let ok = false, jsOk = null, covered = '', landed = '', error = ''
      try {
        covered = await driver.js(covering(css))
        await driver.js(LISTEN)
        await driver.tap(css)
        ok = await opened()
        landed = await driver.js(LANDED)
        if (!ok) {
          // tells a dead button from a WebDriver tap that did not land; also lets the next tab start from here
          await driver.js(`document.querySelector(${JSON.stringify(css)}).click()`)
          jsOk = await opened()
        }
      } catch (e) {
        error = e.message
      }
      report.taps.push({ tab, appearance, ok, jsOk, covered, landed, error })
    }
  }
  report.problems = report.pages.reduce((n, p) => n + p.problems.length, 0) + report.taps.filter(tapProblem).length
  writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2))
  return report
}

export const summary = (r, device) =>
  [
    `## iOS Simulator: ${device}, demo data only`,
    '| page | theme | screen | scroll down | problems |',
    '| --- | --- | --- | --- | --- |',
    ...r.pages.map((p) => `| ${p.page} | ${p.appearance} | ${p.width}x${p.height} | ${p.down}px${p.below?.length ? ` (below: ${p.below.join(' / ')})` : ''} | ${p.problems.join('; ') || '-'} |`),
    '',
    ...r.pages.filter((p) => p.down > 8).flatMap((p) => [`${p.page} ${p.appearance} scrolls: ${p.scrollers?.join(', ')}`, `${p.page} ${p.appearance} boxes: ${p.boxes?.join(', ')}`]),
    '',
    `Tab taps: ${r.taps.filter((t) => t.ok).length}/${r.taps.length} opened by a WebDriver tap.`,
    ...r.taps.filter((t) => !t.ok || t.covered).map((t) => `- ${t.appearance} ${t.tab}: tap ${t.ok ? 'ok' : 'did not open'}, click from code ${t.jsOk === null ? 'not needed' : t.jsOk ? 'opens' : 'does not open'}, covered by ${t.covered || 'nothing'}, the tap: ${t.landed} ${t.error}`),
    '',
  ].join('\n')

const simctl = (...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8' })

async function main([cmd, udid, base, out]) {
  if (cmd === 'device') {
    const d = pickDevice(JSON.parse(simctl('list', 'devices', 'available', '-j')), 'iPhone 17')
    if (!d) throw new Error('no iPhone 17 simulator on this machine')
    console.error(`iPhone 17, iOS ${d.runtime}`)
    return console.log(d.udid)
  }
  const driver = await connect('http://127.0.0.1:4444', udid)
  try {
    const report = await check({
      driver, base, out,
      appearances: ['light', 'dark'],
      setAppearance: (a) => simctl('ui', udid, 'appearance', a),
      shot: (file) => simctl('io', udid, 'screenshot', file),
    })
    const text = summary(report, 'iPhone 17')
    console.log(text)
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text)
  } finally {
    await driver.quit()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2))
