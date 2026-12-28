
import { CFG } from './config'
import { GCAL, getMcp, localYmd, NOTION, payloadOf, pid, queryAll, withTimeout, type Mcp } from './mcp'

export type LivePage = 'progress' | 'finance' | 'travel' | 'styler'
type Obj = Record<string, any>

const VIEW = {
  goals: CFG.goalsView,
  study: CFG.studyView,
  habits: CFG.habitsView,
  ach: CFG.achView,
  finInputs: CFG.finInputsView,
  finHistory: CFG.finHistoryView,
  trips: CFG.tripsView,
  looks: CFG.looksView,
  wish: CFG.wishView,
}
const DS = {
  goals: CFG.goalsDs,
  ach: CFG.achDs,
}

const str = (v: unknown) => (v == null ? '' : String(v))
const num = (v: unknown): number | undefined => (typeof v === 'number' && isFinite(v) ? v : undefined)
const yes = (v: unknown) => v === '__YES__' || v === true
const arr = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.map(String)
  if (typeof v !== 'string' || !v) return []
  try { const a = JSON.parse(v); return Array.isArray(a) ? a.map(String) : [] } catch { return [] }
}
const dashed = (h: string) => (/^[0-9a-f]{32}$/.test(h) ? h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') : h)
const r3 = (x: number) => Math.round(x * 1000) / 1000
const view = (view_url: string, extra: Obj = {}) => ({ mode: 'view', view_url, page_size: 100, ...extra })

const clean = (o: Obj) => { Object.keys(o).forEach((k) => { if (o[k] === undefined || o[k] === '' || o[k] === null) delete o[k] }); return o }
const stamp = () => ({ asOf: localYmd(), fetchedAt: new Date().toISOString() })

async function sqlOrNull(m: Mcp, url: string, query: string, ms = 8000): Promise<any[] | null> {
  try {
    const r = await withTimeout(m.callTool(NOTION, 'notion-query-data-sources', { data: { mode: 'sql', data_source_urls: [url], query } }, { cache: false }), ms)
    const p = payloadOf(r)
    if (!p || p.error || !Array.isArray(p.results)) return null
    return p.results
  } catch { return null }
}
const isoOf = (t: unknown) => str(t).replace(' ', 'T')

const STUDY_SUBJ: Obj = { Cooking: 'Cooking', French: 'French', Birdwatching: 'Birdwatching' }
const GOAL_PROPS = ['Goal name', 'Status', 'Topic', 'Skill', 'Stage', 'Hours needed', 'Priority', 'Now', 'Next', 'Parent goal', 'Start value', 'End value', 'Goal value', 'Year', 'Quarter']

async function loadProgress(m: Mcp, snap: Obj): Promise<Obj> {
  const st = stamp(), Y = st.asOf.slice(0, 4)

  const sqlP = sqlOrNull(m, DS.goals, `SELECT url, createdTime FROM "${DS.goals}" WHERE "Status"='In progress' OR "Next"='__YES__' OR "Priority"='High'`)
  const [gRows, sRows, hRows, aRows] = await Promise.all([
    queryAll(m, view(VIEW.goals, { filter_properties: GOAL_PROPS })),
    queryAll(m, view(VIEW.study, { filter_properties: ['Date', 'Subject', 'Hours', 'Notes'] })),
    queryAll(m, view(VIEW.habits, { filter_properties: ['Day', 'Date', 'Ukulele min', 'Stretching min'] })),
    queryAll(m, view(VIEW.ach, { filter_properties: ['Name', 'Category', 'Year', 'Icon', 'Hours spent', 'Impact'] })),
  ])
  if (!gRows.length) throw new Error('no goals')
  const oldG: Obj = {}; (snap.goals || []).forEach((g: Obj) => { oldG[g.id] = g })
  const sql = await sqlP
  const created: Obj = {}
  if (sql) sql.forEach((r) => { if (r.createdTime) created[pid(r.url)] = isoOf(r.createdTime).slice(0, 10) })
  const goals = gRows.map((r) => {
    const id = pid(r.url), par = arr(r['Parent goal'])[0], q = arr(r.Quarter)
    return clean({
      id, name: str(r['Goal name']), status: str(r.Status) || 'Not started', topic: r.Topic || undefined, skill: r.Skill || undefined,
      stage: num(r.Stage), hours: num(r['Hours needed']), prio: r.Priority || undefined, parent: par ? pid(par) : undefined,
      next: yes(r.Next), now: str(r.Now) || undefined, start: num(r['Start value']), end: num(r['End value']), goal: num(r['Goal value']),
      year: r.Year ? str(r.Year) : undefined, quarter: q.length ? q : undefined, q: q.length ? q : undefined,
      created: sql ? created[id] : oldG[id]?.created,
    })
  })
  const sessions: Obj[] = []
  sRows.forEach((r) => {
    const d = str(r['date:Date:start']).slice(0, 10), s = STUDY_SUBJ[str(r['Subject'])], h = num(r['Hours'])
    if (!d || d.slice(0, 4) !== Y || !s || !h) return
    const n = str(r['Notes']).trim()
    sessions.push({ d, s, h, n: n === 'General' ? '' : n })
  })
  hRows.forEach((r) => {
    const d = str(r['date:Date:start'] || r.Day).slice(0, 10)
    if (!d || d.slice(0, 4) !== Y) return
    const p = num(r['Ukulele min']) || 0, md = num(r['Stretching min']) || 0
    if (p > 0) sessions.push({ d, s: 'Ukulele', h: r3(p / 60), n: '' })
    if (md > 0) sessions.push({ d, s: 'Stretching', h: r3(md / 60), n: '' })
  })
  sessions.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0))

  const oldA: Obj = {}; (snap.ach || []).forEach((a: Obj) => { oldA[str(a.name).trim()] = a })
  let ach = aRows.map((r) => {
    const name = str(r.Name).trim()
    return clean({ name, cat: str(r.Category), year: +str(r.Year) || undefined, added: oldA[name]?.added, imp: r.Impact || undefined, icon: str(r.Icon).trim() || undefined, h: num(r['Hours spent']), _u: r.url })
  }).filter((a) => a.name)
  if (ach.some((a) => !a.added)) {
    const q = await sqlOrNull(m, DS.ach, `SELECT url, createdTime FROM "${DS.ach}"`, 4000)
    const byU: Obj = {}; (q || []).forEach((r) => { byU[pid(r.url)] = isoOf(r.createdTime) })
    ach.forEach((a) => { if (!a.added && byU[pid(a._u)]) a.added = byU[pid(a._u)] })
  }
  ach = ach.map((a) => { delete a._u; return a })
  return { ...snap, ...st, today: st.asOf, goals, sessions, ach, plans: snap.plans || {} }
}

function parsePlan(text: string): Obj {
  const c = (/<content>([\s\S]*?)<\/content>/.exec(text) || [, text])[1] || ''
  const plain = (s: string) => s.replace(/<br\s*\/?>/g, '\n').replace(/<mention[^>]*>([\s\S]*?)<\/mention>/g, '$1').replace(/<[^>]+>/g, '').replace(/\\([~*_\[\]()#>-])/g, '$1').trim()
  const field = (label: string) => { const mm = new RegExp('<b>' + label + ':?</b>:?\\s*([\\s\\S]*?)(?:<br\\s*/?>|\\n|$)').exec(c); return mm ? plain(mm[1]) : '' }
  const out: Obj = {}
  const done = field('Done when') || field('Final goal'); if (done) out.done = done
  const short = field('In short'); if (short) out.short = short
  const each = field('Each day'); if (each) out.each = each
  const pm = /(^|\n)###\s*Path\s*\n([\s\S]*?)(?=\n#{1,3}\s|$)/.exec(c)
  if (pm) {
    const path: Obj[] = []
    pm[2].split('\n').forEach((ln) => {
      const mm = /^\s*(?:\d+\.|[-*])\s+(.*)$/.exec(ln); if (!mm) return
      let s = mm[1].trim(), url = '', t = '', when = ''
      const parts = s.split(/\s+·\s+/); if (parts.length > 1) { when = plain(parts.pop() || ''); s = parts.join(' · ') }
      const lk = /^\[([^\]]+)\]\((https?:[^)\s]+)\)\s*(.*)$/.exec(s)
      if (lk) { t = plain(lk[1] + (lk[3] ? ' ' + lk[3] : '')); url = lk[2] } else t = plain(s)
      if (t) path.push(clean({ t, url, when }))
    })
    if (path.length) out.path = path
  }
  const sm = /(^|\n)##\s[^\n]*Songs[^\n]*\n([\s\S]*?)(?=\n##\s|$)/.exec(c)
  if (sm) {
    const songs: Obj[] = []; let known = false
    sm[2].split('\n').forEach((ln) => {
      if (/^\s*<b>/.test(ln)) { known = /already know/i.test(ln); return }
      const mm = /^\s*-\s+(\[( |x)\]\s+)?(.*)$/.exec(ln); if (!mm) return
      const raw = mm[3], note = raw.split(/\s+—\s+/).slice(1).join(' ')
      if (/\bskip\b/i.test(note)) return
      const name = plain(raw.split(/\s+—\s+/)[0]); if (!name) return
      songs.push(known || mm[2] === 'x' ? { name, known: true } : { name })
    })
    if (songs.length) out.songs = songs
  }
  return out
}

async function loadPlans(m: Mcp, d: Obj): Promise<Obj | null> {
  const G: Obj[] = d.goals || [], ids = new Set<string>()
  G.forEach((g) => { if (g.status === 'In progress' || g.next) { ids.add(g.id); if (g.parent) ids.add(g.parent) } })
  if (!ids.size) return null
  const got = await Promise.all([...ids].slice(0, 8).map(async (id) => {
    try {
      const r = await withTimeout(m.callTool(NOTION, 'notion-fetch', { id }, { cache: false }), 15000)
      const p = payloadOf(r), text = typeof p === 'string' ? p : str(p?.text)
      return text ? [id, parsePlan(text)] as const : null
    } catch { return null }
  }))
  const plans: Obj = { ...(d.plans || {}) }
  let changed = false
  got.forEach((x) => { if (x && Object.keys(x[1]).length) { plans[x[0]] = { ...(plans[x[0]] || {}), ...x[1] }; changed = true } })
  return changed ? plans : null
}

const FIN_KEYS = ['Start Year', 'Start Age', 'Gross Monthly Salary', 'Net Monthly Salary', 'Income Tax Monthly', 'National Insurance Monthly', 'Annual Raise',
  'Portfolio Start', 'Portfolio Cost Basis', 'Monthly Investment', 'Money Market Start', 'Money Market Monthly', 'Checking Start',
  'Pension Start', 'Pension Contribution Rate', 'Pension Real Return', 'Pension Access Age',
  'Hishtalmut Salaried Start', 'Hishtalmut Salaried Monthly', 'Hishtalmut Tax-Free Cap', 'Hishtalmut Self-Employed Start', 'Hishtalmut Self-Employed Monthly',
  'Nominal Return', 'Inflation', 'Scenario Spread', 'Withdrawal Rate', 'Monthly Spend in Retirement', 'Capital Gains Tax', 'Annuity Tax Rate', 'Annuity Factor']

async function loadFinance(m: Mcp, snap: Obj): Promise<Obj> {
  const [iRows, hRows] = await Promise.all([queryAll(m, { mode: 'view', view_url: VIEW.finInputs }), queryAll(m, { mode: 'view', view_url: VIEW.finHistory })])
  const row = iRows[0]
  if (!row) throw new Error('no inputs')
  const inputs: Obj = { ...((snap.plan && snap.plan.inputs) || {}) }
  let n = 0
  FIN_KEYS.forEach((k) => { const v = num(row[k]); if (v !== undefined) { inputs[k] = v; n++ } })
  if (!n) throw new Error('no inputs')
  const history = hRows
    .filter((r) => r.Note !== 'Deleted' && num(r.Total) !== undefined && /\d{4}/.test(str(r.Year)))
    .map((r) => ({ year: +str(r.Year).slice(-4), total: +r.Total, note: str(r.Note) }))
    .sort((a, b) => a.year - b.year)
  return {
    ...snap, ...stamp(),
    plan: { ...(snap.plan || {}), name: str(row.Name) || 'My Plan', pageId: dashed(pid(row.url)), savedPlans: str(row['Saved Plans']), inputs },
    history: history.length ? history : snap.history,
  }
}

const PLACES: Record<string, [string, string]> = {
  'איטליה': ['Italy', 'Europe'], 'רומא': ['Italy', 'Europe'], 'יוון': ['Greece', 'Europe'], 'יפן': ['Japan', 'Asia'], 'טוקיו': ['Japan', 'Asia'],
  'פורטוגל': ['Portugal', 'Europe'], 'ספרד': ['Spain', 'Europe'], 'צרפת': ['France', 'Europe'], 'פריז': ['France', 'Europe'],
  'גרמניה': ['Germany', 'Europe'], 'ברלין': ['Germany', 'Europe'], 'הולנד': ['Netherlands', 'Europe'], 'לונדון': ['United Kingdom', 'Europe'],
  'מצרים': ['Egypt', 'Africa'], 'הודו': ['India', 'Asia'], 'ברזיל': ['Brazil', 'South America'], 'מקסיקו': ['Mexico', 'North America'],
  'ניו יורק': ['United States of America', 'North America'], 'נורווגיה': ['Norway', 'Europe'], 'סלובניה': ['Slovenia', 'Europe'], 'דנמרק': ['Denmark', 'Europe'],
}
const stripEmoji = (s: string) => s.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '').trim()
function placeOf(title: string): [string, string] | null {
  const t = stripEmoji(title)
  if (PLACES[t]) return PLACES[t]
  const geo = (window as any).TRAVEL_GEO
  const c = geo && Array.isArray(geo.c) ? geo.c.find((x: Obj) => String(x.n).toLowerCase() === t.toLowerCase()) : null
  return c ? [c.n, c.r] : null
}
const regionOf = (country: string, fallback: string) => {
  const geo = (window as any).TRAVEL_GEO
  const c = geo && Array.isArray(geo.c) ? geo.c.find((x: Obj) => x.n === country) : null
  return (c && c.r) || fallback
}
const dayOf = (v: Obj | undefined) => str(v && (v.date || v.dateTime)).slice(0, 10)
const addDays = (ymd: string, n: number) => { const d = new Date(ymd + 'T12:00:00'); d.setDate(d.getDate() + n); return localYmd(d) }
const daysBetween = (a: string, b: string) => Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 864e5)

async function loadUpcoming(m: Mcp, snap: Obj, today: string): Promise<Obj[]> {
  const end = new Date(today + 'T12:00:00'); end.setMonth(end.getMonth() + 9)
  const args = (calendarId: string) => ({ calendarId, startTime: today + 'T00:00:00', endTime: localYmd(end) + 'T00:00:00', orderBy: 'startTime', pageSize: 250 })
  const answers = await Promise.all(['primary', CFG.calendar2].filter(Boolean).map((c) => m.callTool(GCAL, 'list_events', args(c), { cache: false })))
  const oldU: Obj = {}; (snap.upcoming || []).forEach((u: Obj) => { oldU[u.id] = u })
  const seen = new Set<string>(), out: Obj[] = []
  answers.forEach((r) => {
    const p = payloadOf(r)
    if (!p || p.error || !(Array.isArray(p.events) || Array.isArray(p.items))) throw new Error('calendar failed')
    ;(p.events || p.items).forEach((e: Obj) => {
      if (!e || !e.id || seen.has(e.id) || e.status === 'cancelled') return
      const start = dayOf(e.start), endRaw = dayOf(e.end)
      if (!start || !endRaw) return
      const endD = e.end && e.end.date ? addDays(endRaw, -1) : endRaw

      if (daysBetween(start, e.end && e.end.date ? endRaw : endD) < 2) return
      const pl = placeOf(str(e.summary)); if (!pl) return
      seen.add(e.id)
      const id = 'cal-' + e.id, old = oldU[id]
      out.push({ id, source: 'calendar', title: str(e.summary).trim(), country: pl[0], region: regionOf(pl[0], pl[1]), start, end: endD, note: old ? old.note || '' : '', taskId: old ? old.taskId || null : null })
    })
  })
  return out.sort((a, b) => (a.start < b.start ? -1 : 1))
}

async function loadTravel(m: Mcp, snap: Obj): Promise<Obj> {
  const st = stamp()
  const [rows, upcoming] = await Promise.all([
    queryAll(m, view(VIEW.trips, { filter_properties: 'all' })),
    loadUpcoming(m, snap, st.asOf).catch(() => null),
  ])
  if (!rows.length) throw new Error('no trips')
  const trips = rows.map((r) => {
    const t: Obj = {
      id: dashed(pid(r.url)), name: str(r.Destination).trim(), status: r.Status || null, region: r.Region || 'Other',
      types: arr(r['Trip type']), style: arr(r.Style), duration: str(r.Duration), notes: str(r.Notes),
    }
    if (r['date:Dates:start']) { t.start = str(r['date:Dates:start']).slice(0, 10); if (r['date:Dates:end']) t.end = str(r['date:Dates:end']).slice(0, 10) }
    return t
  }).filter((t) => t.name)
  return { ...snap, ...st, dreamMap: snap.dreamMap || {}, trips, upcoming: upcoming || snap.upcoming || [] }
}

const WEATHER: Obj = { '☀️ Hot': 'hot', '🌤 Pleasant': 'pleasant', '🍂 Cool': 'cool', '❄️ Cold': 'cold' }

async function loadStyler(m: Mcp, snap: Obj): Promise<Obj> {
  const [lRows, wRows] = await Promise.all([queryAll(m, view(VIEW.looks)), queryAll(m, view(VIEW.wish, { filter_properties: ['Item', 'Category', 'Status'] }))])
  const byId: Obj = {}, byCodes: Obj = {}
  ;(snap.looks || []).forEach((l: Obj) => { byId[l.id] = l; byCodes[(l.codes || []).join('_')] = l })
  const looks = lRows.map((r) => {
    const id = pid(r.url), codes = str(r.Codes).split('·').map((s) => s.trim()).filter(Boolean)
    const old = byId[id] || byCodes[codes.join('_')]
    return { id, name: str(r.Look), codes, items: str(r.Items), weather: WEATHER[str(r.Weather)] || 'pleasant', photo: str(r.Photo), fav: yes(r.Favorite), img: (old && old.img) || null }
  }).filter((l) => l.codes.length)
  const wish = wRows.filter((r) => r.Status !== 'Bought' && str(r.Item).trim()).map((r) => ({ item: str(r.Item).trim(), cat: str(r.Category) || 'Other' }))
  const st = stamp()

  return { ...snap, ...st, today: st.asOf, looks, wish }
}

const LOADERS: Record<LivePage, (m: Mcp, snap: Obj) => Promise<Obj>> = { progress: loadProgress, finance: loadFinance, travel: loadTravel, styler: loadStyler }

export async function loadPage(page: LivePage, snapshot: unknown, ms = 15000, onMore?: (d: Obj) => void): Promise<Obj | null> {
  const m = await getMcp()
  if (!m) return null
  const snap = (snapshot || {}) as Obj
  const d = await withTimeout(LOADERS[page](m, snap), ms)
  if (page === 'progress' && onMore) {
    loadPlans(m, d).then((plans) => { if (plans) onMore({ ...d, plans }) }, () => {})
  }
  return d
}

export { parsePlan as _parsePlan }
