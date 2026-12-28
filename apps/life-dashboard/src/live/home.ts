
import { useSyncExternalStore } from 'react'
import type { CalEvent, Task, Topic } from '../data/types'
import { CFG, HOLIDAY_CAL } from './config'
import { GCAL, getMcp, localYmd, NOTION, payloadOf, pid, rowsOf, type Mcp } from './mcp'

const TASKS_DS = CFG.tasksDs
const V_TASKS = CFG.tasksView
const V_HOURS = CFG.hoursView
const HOLCAL = HOLIDAY_CAL
const CALS = ['primary', CFG.calendar2, HOLCAL].filter(Boolean)
const BDS = ['bd:g', 'bd:n']
const SRC = CALS.concat(BDS)
const TOPICS: Topic[] = ['Learning', 'Projects', 'Home', 'Fitness', 'Budget', 'Admin', 'Other']

const NONJ = /christmas|catholic|protestant|orthodox|armenian|epiphany|easter|good friday|holy saturday|palm sunday|maundy|annunciation|ascension|pentecost|boxing day|^new year|eid\b|ramadan|al isra|miraj|muharram|hijri|islamic|mawlid|prophet|khader|nabi|druze|women's day|may day|victory day|valentine|halloween|חג המולד|קתולי|פרוטסטנט|אורתודוקס|ארמני|פסחא|עיד|רמדאן|ראש השנה האזרחית|סילבסטר|נביא|מוסלמי|נוצרי/i
const HOLD = 600000

type Status = 'snapshot' | 'connecting' | 'live' | 'problem'
type Pending = { at: number }
export const home = {
  status: 'snapshot' as Status,
  syncedAt: 0,
  tasks: null as Task[] | null,
  doneNotion: [] as Task[],
  hours: null as Record<string, number> | null,
  evm: {} as Record<string, CalEvent[]>,
  nev: [] as CalEvent[],
  version: 0,
}
const done: Record<string, Pending & { task: Task }> = {}
const undone: Record<string, Pending> = {}
const moved: Record<string, Pending & { due: string; time: string }> = {}
const added: (Task & { at: number })[] = []
const asked: Record<string, 1> = {}
let mcp: Mcp | null = null
let raw: Task[] = []
const subs = new Set<() => void>()
const emit = () => { home.version++; subs.forEach((f) => f()) }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

export const useHome = () => useSyncExternalStore(subscribe, () => home.version)

const pad = (n: number) => (n < 10 ? '0' : '') + n
const addDays = (s: string, n: number) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return localYmd(d) }
const dayOf = (s: unknown) => String(s || '').slice(0, 10)
const locT = (u: string) => { const t = new Date(String(u).replace(' ', 'T')); return isNaN(+t) ? String(u).slice(0, 10) : localYmd(t) + 'T' + pad(t.getHours()) + ':' + pad(t.getMinutes()) }
const topicOf = (t: unknown): Topic => (TOPICS.includes(t as Topic) ? (t as Topic) : 'Other')
const toTask = (r: any): Task => { const d = String(r['date:Due:start'] || ''); return { id: pid(r.url), name: r['Task name'] || '(untitled)', due: dayOf(d), time: d.length > 10 ? d.slice(11, 16) : '', topic: topicOf(r.Topic) } }

function applyLocal() {
  const now = Date.now()
  for (const id in done) if (now - done[id].at > HOLD) delete done[id]
  for (const id in undone) if (now - undone[id].at > HOLD) delete undone[id]
  let list = raw.filter((t) => !done[t.id]).map((t) => {
    const m = moved[t.id]
    if (!m) return t
    if ((t.due === m.due && t.time === m.time) || now - m.at > HOLD) { delete moved[t.id]; return t }
    return { ...t, due: m.due, time: m.time }
  })

  for (const id in undone) { const t = home.doneNotion.find((x) => x.id === id); if (t && !list.some((x) => x.id === id)) list.push(t) }
  for (let i = added.length - 1; i >= 0; i--) {
    const a = added[i]
    if (now - a.at > HOLD || raw.some((t) => t.name === a.name && t.due === a.due)) added.splice(i, 1)
    else list = list.concat(a)
  }
  home.tasks = list
}

export function doneToday(): Task[] {
  const seen: Record<string, 1> = {}
  const out: Task[] = []
  home.doneNotion.concat(Object.values(done).map((d) => d.task)).forEach((t) => {
    if (!t || seen[t.id] || undone[t.id]) return
    if (!done[t.id] && home.tasks?.some((x) => x.id === t.id)) return
    seen[t.id] = 1
    out.push(t)
  })
  return out
}

function watch(srv: string, tool: string, args: unknown, cb: (ev: any) => void, ms: number) {
  return mcp!.watchTool(srv, tool, args, (ev) => {
    if (ev.type === 'data') cb(ev)
    else if (ev.type === 'error' || ev.error) { home.status = 'problem'; emit() }
  }, { refetchInterval: ms, cache: { staleTime: 0, gcTime: 0 } })
}

function mapEv(list: any[], c: string): CalEvent[] {
  const H = c === HOLCAL
  const out: CalEvent[] = []
  ;(list || []).forEach((e) => {
    if (e.status === 'cancelled' || (H && NONJ.test(e.summary || ''))) return
    const s = String((e.start && (e.start.dateTime || e.start.date)) || '')
    const en = String((e.end && (e.end.dateTime || e.end.date)) || '')
    if (!s) return
    const d0 = dayOf(s), allDay = s.length <= 10
    let d1 = en ? dayOf(en) : d0
    if (allDay && en) d1 = addDays(d1, -1)
    else if (en.length > 10 && en.slice(11, 16) === '00:00' && d1 > d0) d1 = addDays(d1, -1)
    if (!d1 || d1 < d0) d1 = d0
    for (let d = d0, n = 0; d <= d1 && n < 62; d = addDays(d, 1), n++) {
      const first = d === d0, last = d === d1
      const ev: CalEvent & { id?: string } = {
        name: e.summary || '(event)',
        day: d,
        start: !allDay && first ? s.slice(11, 16) : '',
        end: !allDay && last && en.length > 10 ? en.slice(11, 16) : '',
      }
      if (!first && ev.end && !ev.start) {  }
      if (first && !last) ev.end = ''
      if (H) { ev.holiday = true; ev.icon = '✦' }
      ev.id = e.id || ''
      out.push(ev)
    }
  })
  return out
}
const bdName = (n: unknown) => {
  const s = String(n || '').replace(/^🎂\s*/u, '')
  const m = s.match(/^(.*?)['’]s birthday$/i)
  return m ? m[1].trim() : s.replace(/^(יום ה?הולדת(\s+של)?|birthday(\s+of)?)\s*/i, '').replace(/\s*להוסיף\s*$/, '').trim()
}
const bdKey = (n: string) => (bdName(n).split(/\s+/)[0] || '').replace(/[^\p{L}\p{N}]/gu, '')

function nAcc(p: any, r: any): any[] {
  let A = (p && (p.accounts || (p.result && p.result.accounts))) || null
  if (A) return A
  A = []
  ;[p && p.text].concat(((r && r.content) || []).map((b: any) => (b && b.type === 'text' ? b.text : null))).forEach((t: any) => {
    if (!t) return
    try { const j = JSON.parse(t); A = A.concat(j.accounts || (j.result && j.result.accounts) || []) } catch {  }
  })
  return A
}
function items(c: string, p: any, r: any): any[] {
  if (c !== 'bd:n') return (p.events || p.items || []).filter((e: any) => c !== 'bd:g' || /birthday/i.test(e.eventType || 'birthday'))
  const o: any[] = []
  nAcc(p, r).forEach((ac) => (ac.calendars || []).forEach((cl: any) => (cl.events || []).forEach((e: any) => {
    if (!/^birthday$/i.test(e.eventType || '')) return
    const pr = e.period || e, st = pr.start || {}, en = pr.end || {}, sd = String(st.date || st.dateTime || '')
    if (!sd) return
    o.push({ id: 'n:' + (e.id || e.eventId || sd + (e.title || e.summary || '')), summary: e.title || e.summary || e.name || '', start: { date: sd.slice(0, 10) }, end: { date: String(en.date || en.dateTime || '').slice(0, 10) || addDays(sd.slice(0, 10), 1) } })
  })))
  return o
}
function req(c: string, from: string, to: string) {
  const A = from + 'T00:00:00', B = to + 'T00:00:00'
  if (c === 'bd:n') return { srv: NOTION, tool: 'notion-calendar-list-events', a: { timeMin: A, timeMax: B, timeZone: 'Asia/Jerusalem' } as any }
  const a: any = { startTime: A, endTime: B, orderBy: 'startTime', pageSize: 250 }
  if (c === 'bd:g') a.eventType = ['BIRTHDAY']
  else if (c !== 'primary') a.calendarId = c
  return { srv: GCAL, tool: 'list_events', a }
}
const mapSrc = (l: any[], c: string) => {
  const o = mapEv(l, c)
  if (BDS.includes(c)) o.forEach((e) => { e.bday = true; e.icon = '🎂'; e.name = '🎂 ' + bdName(e.name) })
  return o
}

const got: Record<string, number> = {}
export function fetchMonth(y: number, m: number) {
  if (!mcp) return
  const from = localYmd(new Date(y, m, 1)), to = localYmd(new Date(y, m + 1, 1)), mk = from.slice(0, 7)
  SRC.forEach((c) => {
    const key = mk + '|' + c
    if (asked[key] || (got[key] && Date.now() - got[key] < HOLD)) return
    asked[key] = 1
    const R = req(c, from, to)
    let all: any[] = []
    const page = (tok: string): Promise<void> => {
      const a = JSON.parse(JSON.stringify(R.a))
      if (tok) a.pageToken = tok
      return mcp!.callTool(R.srv, R.tool, a).then((r) => {
        const res = r?.result ?? r
        const p = payloadOf(r) || (c === 'bd:n' ? {} : null)
        if (!p || res?.isError || p.error) throw new Error('bad')
        all = all.concat(items(c, p, res))
        if (R.srv === GCAL && p.nextPageToken && all.length < 2000) return page(p.nextPageToken)
      })
    }
    page('').then(() => { delete asked[key]; got[key] = Date.now(); home.evm[key] = mapSrc(all, c); emit() }).catch(() => {
      delete asked[key]
      if (BDS.includes(c)) { home.evm[key] = []; return }
      home.status = 'problem'; emit()
    })
  })
}

export function fetchAround(month: Date) {
  for (let i = -1; i <= 1; i++) { const d = new Date(month.getFullYear(), month.getMonth() + i, 1); fetchMonth(d.getFullYear(), d.getMonth()) }
}

export function eventsOnLive(d: string): CalEvent[] | null {
  if (!mcp) return null
  const mk = d.slice(0, 7)
  if (!CALS.some((c) => home.evm[mk + '|' + c])) return null
  const out: CalEvent[] = []
  const seen: Record<string, 1> = {}, sid: Record<string, 1> = {}
  const add = (e: CalEvent & { id?: string }) => {
    const k = e.name + '|' + e.start
    if (e.day !== d || seen[k] || (e.id && sid[e.id])) return
    seen[k] = 1
    if (e.id) sid[e.id] = 1
    out.push(e)
  }
  BDS.concat(CALS).forEach((c) => (home.evm[mk + '|' + c] || []).forEach(add))
  home.nev.forEach(add)
  const bk: Record<string, 1> = {}
  return out
    .filter((e) => {
      if (!e.bday && !/יום ה?הולדת/.test(e.name)) return true
      const k = bdKey(e.name)
      if (!k) return true
      if (bk[k]) return false
      bk[k] = 1
      return true
    })
    .sort((a, b) => a.start.localeCompare(b.start))
}

let started = false

export function startHome() {
  if (started) return
  started = true
  getMcp().then((m) => {
    if (!m) return
    mcp = m
    home.status = 'connecting'
    emit()
    try {
      watch(NOTION, 'notion-query-data-sources', { data: { mode: 'view', view_url: V_TASKS, page_size: 100 } }, (ev) => {
        const all = rowsOf(ev).filter((r) => r.Status === 'Not started' || r.Status === 'In progress')
        let nev: CalEvent[] = []

        const eid = (r: Record<string, any>) => String(r['Event ID'] || '').replace(/\\/g, '')
        all.filter((r) => r.Type === 'Event' && !/^holiday-|^\d{8}_/.test(eid(r))).forEach((r) => {
          const d = String(r['date:Due:start'] || ''), de = String(r['date:Due:end'] || '')
          if (!d) return
          nev = nev.concat(mapEv([{ id: eid(r), summary: r['Task name'] || '(event)', start: d.length > 10 ? { dateTime: locT(d) } : { date: d }, end: de ? (de.length > 10 ? { dateTime: locT(de) } : { date: addDays(de, 1) }) : null }], 'notion'))
        })
        home.nev = nev
        raw = all.filter((r) => r.Type !== 'Event').map(toTask)
        applyLocal()
        home.status = 'live'
        home.syncedAt = Date.now()
        emit()
      }, 120000)
      const y = new Date(); y.setDate(y.getDate() - 1)
      const TODAY = localYmd()
      watch(NOTION, 'notion-query-data-sources', {
        data: {
          mode: 'rows', data_source_url: 'collection://' + TASKS_DS,
          filter: { type: 'group', operator: 'and', filters: [
            { type: 'property', property: 'Status', propertyType: 'status', operator: 'status_is', value: { type: 'is_option', value: 'Done' } },
            { type: 'property', property: 'Edited', propertyType: 'last_edited_time', operator: 'date_is_on_or_after', value: { type: 'exact', value: localYmd(y) } },
          ] },
          filter_properties: ['Task name', 'Status', 'Type', 'Edited', 'Due', 'Topic'], limit: 100,
        },
      }, (ev) => {
        const isr = (x: unknown) => { try { return new Date(String(x)).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }) } catch { return '' } }
        home.doneNotion = rowsOf(ev).filter((r) => r.Type !== 'Event' && isr(r.Edited) === TODAY).map(toTask)
        applyLocal()
        emit()
      }, 120000)
      watch(NOTION, 'notion-query-data-sources', { data: { mode: 'view', view_url: V_HOURS, page_size: 100 } }, (ev) => {
        const h: Record<string, number> = {}
        rowsOf(ev).forEach((r) => { const d = dayOf(r['date:Date:start']); if (d) h[d] = (h[d] || 0) + (+r['Hours'] || 0) })
        home.hours = h
        emit()
      }, 900000)
    } catch { home.status = 'problem'; emit() }
    fetchAround(new Date())
  })
}

const refresh = () => mcp?.invalidate(NOTION, 'notion-query-data-sources').catch(() => {})
const notionUpdate = (id: string, properties: Record<string, unknown>) =>
  mcp ? mcp.callTool(NOTION, 'notion-update-page', { page_id: id, command: 'update_properties', properties }).then((r) => { if (r?.isError) throw new Error('refused') }) : Promise.resolve()

export function setDone(task: Task, on: boolean): Promise<void> {
  if (!mcp) return Promise.resolve()
  if (on) { done[task.id] = { at: Date.now(), task }; delete undone[task.id] } else { delete done[task.id]; undone[task.id] = { at: Date.now() } }
  applyLocal(); emit()
  return notionUpdate(task.id, on ? { Status: 'Done', Done: '__YES__' } : { Status: 'Not started', Done: '__NO__' }).then(() => { refresh() }, (e) => {
    if (on) delete done[task.id]; else { delete undone[task.id]; done[task.id] = { at: Date.now(), task } }
    applyLocal(); emit()
    throw e
  })
}

export function setDue(task: Task, due: string, time = task.time): Promise<void> {
  if (!mcp) return Promise.resolve()
  const prev = moved[task.id]
  moved[task.id] = { at: Date.now(), due, time }
  applyLocal(); emit()
  return notionUpdate(task.id, { 'date:Due:start': time ? due + 'T' + time + ':00' : due, 'date:Due:is_datetime': time ? 1 : 0 }).then(() => { refresh() }, (e) => {
    if (prev) moved[task.id] = prev; else delete moved[task.id]
    applyLocal(); emit()
    throw e
  })
}

export function addTask(t: { name: string; due: string; time: string; topic: Topic }): Promise<void> {
  if (!mcp) return Promise.resolve()
  const tmp = { ...t, id: 'tmp' + Date.now(), at: Date.now() }
  added.push(tmp)
  applyLocal(); emit()
  const p = { 'Task name': t.name, Status: 'Not started', Type: 'Task', Topic: t.topic, 'date:Due:start': t.time ? t.due + 'T' + t.time + ':00' : t.due, 'date:Due:is_datetime': t.time ? 1 : 0 }
  return mcp.callTool(NOTION, 'notion-create-pages', { parent: { data_source_id: TASKS_DS }, pages: [{ properties: p }] }).then((r) => { if (r?.isError) throw new Error('refused'); refresh() }, (e) => {
    const i = added.indexOf(tmp); if (i >= 0) added.splice(i, 1)
    applyLocal(); emit()
    throw e
  })
}

export function taskDetails(id: string): Promise<string> {
  if (!mcp || id.startsWith('tmp')) return Promise.resolve('')
  return mcp.callTool(NOTION, 'notion-fetch', { id }).then((r) => {
    const p = payloadOf(r)
    let s = typeof p === 'string' ? p : (p && (p.text || p.content || p.markdown)) || ''
    const m = /<content>([\s\S]*?)<\/content>/.exec(s)
    s = m ? m[1] : s
    return s.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\n{3,}/g, '\n\n').trim()
  })
}

export const isLive = () => !!mcp
