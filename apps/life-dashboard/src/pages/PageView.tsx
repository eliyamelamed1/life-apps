import { useEffect, useRef, useState } from 'react'
import { PhoneNav } from '../dashboard/PhoneNav'
import { Sidebar } from '../dashboard/Sidebar'
import { loadPage } from '../live/pages'
import { PAGES, type PageName } from './index'
import './page.css'
import '../ds/ds.css'
import type { PageApi, Picks } from './types'

const api: PageApi = { write: () => Promise.resolve({ ok: true }) }

const REFRESH_MS = 10 * 60 * 1000
const live: Partial<Record<PageName, unknown>> = {}
const tried: Partial<Record<PageName, number>> = {}
const loading: Partial<Record<PageName, boolean>> = {}
const listeners = new Set<(p: PageName) => void>()
const told = (p: PageName) => listeners.forEach((f) => f(p))

function startLive(page: PageName) {
  const last = tried[page]
  if (loading[page] || (last && Date.now() - last < REFRESH_MS)) return
  loading[page] = true
  tried[page] = Date.now()
  const keep = (d: unknown) => { live[page] = d; told(page) }
  loadPage(page, PAGES[page].data, 15000, keep).then(
    (d) => {
      loading[page] = false
      if (d) keep(d)
      else console.info('[pages] ' + page + ': no connector, showing the snapshot')
    },
    (e) => {
      loading[page] = false
      console.info('[pages] ' + page + ': live read failed (' + (e instanceof Error && e.message === 'timeout' ? 'timeout' : 'error') + '), showing the snapshot')
    },
  )
}

export function PageView({ page, picks }: { page: PageName; picks: Picks }) {
  const root = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [ver, setVer] = useState(0)

  useEffect(() => {
    const on = (p: PageName) => { if (p === page) setVer((v) => v + 1) }
    listeners.add(on)
    startLive(page)
    return () => { listeners.delete(on) }
  }, [page])

  useEffect(() => {
    if (root.current) PAGES[page].module.render(root.current, live[page] ?? PAGES[page].data, picks, api)
  }, [page, picks, ver])

  return (
    <div className={`app app-page${collapsed ? ' nc' : ''}`}>
      <Sidebar current={page} onCollapse={() => setCollapsed(!collapsed)} />
      <PhoneNav current={page} />
      <div className="pgw">
        <div key={page} ref={root} className={`pg pg-${page}`} />
      </div>
    </div>
  )
}
