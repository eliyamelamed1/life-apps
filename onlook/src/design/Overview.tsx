import { linkTo } from '../lib/route'
import { isPage, PAGE_NAMES, PAGES, recommended, type PageName } from '../pages'
import type { Picks } from '../pages/types'
import './design.css'

type Shot = { title: string; href: string }
type Size = 'phone' | 'desktop'

/**
 * Every screen side by side, phone (402 × 874) and desktop (1180 × 800).
 * /all shows the recommended version of each page, /all?page=finance every example of one page.
 */
export function Overview({ only }: { only?: string }) {
  const page = only && isPage(only) ? only : null
  return (
    <main className="dz-all">
      <h1>{page ? PAGES[page].label : 'All screens'}</h1>
      <nav className="dz-row">
        <a className={page ? undefined : 'dz-on'} href={linkTo('all')}>
          All
        </a>
        {PAGE_NAMES.map((name) => (
          <a key={name} className={name === page ? 'dz-on' : undefined} href={linkTo('all', { page: name })}>
            {PAGES[name].label}: every example
          </a>
        ))}
      </nav>
      {page ? (
        <>
          <Shelf title="Phone" size="phone" shots={examples(page, 'phone')} />
          <Shelf title="Desktop" size="desktop" shots={examples(page, 'desktop')} />
        </>
      ) : (
        <>
          <Shelf title="Phone" size="phone" shots={screens} />
          <Shelf title="Desktop" size="desktop" shots={[...screens, { title: 'Widgets', href: linkTo('widgets') }]} />
        </>
      )}
    </main>
  )
}

const screens: Shot[] = [
  { title: 'Home', href: linkTo('home') },
  ...PAGE_NAMES.map((name) => ({ title: PAGES[name].label, href: linkTo(name) })),
]

/** The recommended version first, then one option changed at a time */
function examples(page: PageName, size: Size): Shot[] {
  const { module } = PAGES[page]
  const base = recommended(page)
  const list: Shot[] = [{ title: 'Recommended ★', href: linkTo(page) }]
  for (const option of module.options.filter((o) => PAGES[page][size].includes(o.id))) {
    // an option that only matters with another choice gets that choice too
    const needs: Picks = {}
    for (const [id, values] of Object.entries(option.when ?? {})) if (!values.includes(base[id])) needs[id] = values[0]
    for (const choice of option.choices) {
      const extra = { ...needs, ...(choice.v === base[option.id] ? {} : { [option.id]: choice.v }) }
      if (!Object.keys(extra).length) continue
      const href = linkTo(page, extra)
      if (!list.some((shot) => shot.href === href)) list.push({ title: `${option.title}: ${choice.label}`, href })
    }
  }
  return list
}

const Shelf = ({ title, size, shots }: { title: string; size: Size; shots: Shot[] }) => (
  <section>
    <h2>{title}</h2>
    <div className={`dz-shelf is-${size}`}>
      {shots.map((shot) => (
        <figure key={shot.href}>
          <figcaption>
            <a href={shot.href} dir="auto">
              {shot.title}
            </a>
          </figcaption>
          <div className="dz-frame">
            <iframe title={`${shot.title}, ${title}`} src={shot.href + (shot.href.includes('?') ? '&' : '?') + 'bare'} loading="lazy" />
          </div>
        </figure>
      ))}
    </div>
  </section>
)
