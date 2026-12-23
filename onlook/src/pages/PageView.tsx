import { useEffect, useRef, useState } from 'react'
import { Sidebar } from '../dashboard/Sidebar'
import { PAGES, type PageName } from './index'
import './page.css'
import type { PageApi, Picks } from './types'

const api: PageApi = { write: () => Promise.resolve({ ok: true }) }

/**
 * Sidebar on the left, one page on the right.
 * The page draws itself: `render` in src/pages/<name>/<name>.js fills the inner div with HTML.
 */
export function PageView({ page, picks }: { page: PageName; picks: Picks }) {
  const root = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    if (root.current) PAGES[page].module.render(root.current, PAGES[page].data, picks, api)
  }, [page, picks])

  return (
    <div className={`app app-page${collapsed ? ' nc' : ''}`}>
      <Sidebar current={page} onCollapse={() => setCollapsed(!collapsed)} />
      <div className="pgw">
        <div key={page} ref={root} className={`pg pg-${page}`} />
      </div>
    </div>
  )
}
