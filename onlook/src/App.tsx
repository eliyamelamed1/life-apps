import { useCallback, useMemo, useState } from 'react'
import { Dashboard } from './dashboard/Dashboard'
import { DesignPanel } from './design/DesignPanel'
import { Overview } from './design/Overview'
import { HAS_OVERVIEW, linkTo, readRoute } from './lib/route'
import { isPage, PAGES, recommended } from './pages'
import { PageView } from './pages/PageView'
import type { Picks } from './pages/types'
import { WidgetsPage } from './widgets/WidgetsPage'

const route = readRoute()

export function App() {
  if (HAS_OVERVIEW && route.name === 'all') return <Overview only={route.query.page} />
  return <Screen />
}

function Screen() {
  const page = isPage(route.name) ? route.name : null
  const base = useMemo<Picks>(() => (page ? recommended(page) : {}), [page])
  const [changed, setChanged] = useState<Picks>(() => (page ? validPicks(page, route.query) : {}))
  const picks = useMemo(() => ({ ...base, ...changed }), [base, changed])

  const pick = useCallback(
    (id: string, value: string) => {
      if (!page) return
      const next = { ...changed, [id]: value }
      if (value === base[id]) delete next[id]
      setChanged(next)
      history.replaceState(null, '', linkTo(page, next))
    },
    [page, base, changed],
  )

  return (
    <>
      {page ? <PageView page={page} picks={picks} /> : route.name === 'widgets' ? <WidgetsPage /> : <Dashboard />}
      {!('bare' in route.query) && (
        <DesignPanel current={page ?? (route.name === 'widgets' ? 'widgets' : 'home')} picks={picks} onPick={pick} />
      )}
    </>
  )
}

/** Keep only choices that exist, so an old link never breaks a page */
const validPicks = (page: keyof typeof PAGES, query: Record<string, string>): Picks =>
  Object.fromEntries(PAGES[page].module.options.flatMap((o) => (o.choices.some((c) => c.v === query[o.id]) ? [[o.id, query[o.id]]] : [])))
