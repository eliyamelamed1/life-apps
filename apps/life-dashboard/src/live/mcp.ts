import { LIVE_READY } from './config'

export const NOTION = 'Notion'
export const GCAL = 'Google Calendar'

export type McpEvent = { type: string; result?: any; error?: unknown }
export type Mcp = {
  watchTool: (srv: string, tool: string, args: unknown, cb: (ev: McpEvent) => void, opts?: unknown) => () => void
  callTool: (srv: string, tool: string, args: unknown, opts?: unknown) => Promise<any>
  invalidate: (srv: string, tool: string) => Promise<unknown>
}

let door: Promise<Mcp | null> | null = null
export function getMcp(): Promise<Mcp | null> {
  if (!door && !LIVE_READY) door = Promise.resolve(null)
  if (!door) {
    const w = window as any
    door = w.claude && typeof w.claude.use === 'function'
      ? Promise.resolve(w.claude.use('mcp')).then((m: Mcp) => m || null, () => null)
      : Promise.resolve(null)
  }
  return door
}

export function payloadOf(r: any): any {
  if (!r) return null
  const res = r.result ?? r
  if (res.isError) return null
  let p = res.payload ?? res.structuredContent ?? null
  if (p == null && Array.isArray(res.content)) {
    const t = res.content.find((b: any) => b && b.type === 'text')?.text
    if (t) { try { p = JSON.parse(t) } catch { p = t } }
  }
  if (typeof p === 'string' && p.charAt(0) === '{') { try { p = JSON.parse(p) } catch {  } }
  return p
}

export const rowsOf = (r: any): any[] => { const p = payloadOf(r) || {}; return p.results || p.rows || [] }

export function pid(u: unknown): string {
  const m = /([0-9a-f]{32})\s*$/.exec(String(u || '').replace(/-/g, ''))
  return m ? m[1] : String(u || '')
}

export async function queryAll(m: Mcp, data: Record<string, unknown>, max = 1000): Promise<any[]> {
  let out: any[] = []
  let cur: string | undefined
  for (let i = 0; i < 20; i++) {
    const r = await m.callTool(NOTION, 'notion-query-data-sources', { data: cur ? { ...data, start_cursor: cur } : data }, { cache: false })
    const p = payloadOf(r)
    if (!p || p.error) throw new Error('query failed')
    out = out.concat(p.results || p.rows || [])
    if (!p.has_more || !p.next_cursor || out.length >= max) break
    cur = p.next_cursor
  }
  return out
}

export const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
  Promise.race([p, new Promise<T>((_, no) => setTimeout(() => no(new Error('timeout')), ms))])

const pad = (n: number) => (n < 10 ? '0' : '') + n
export const localYmd = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
