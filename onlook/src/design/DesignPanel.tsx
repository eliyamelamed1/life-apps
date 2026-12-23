import { useEffect, useState } from 'react'
import { HAS_OVERVIEW, linkTo } from '../lib/route'
import { applies, isPage, PAGE_NAMES, PAGES } from '../pages'
import type { Picks } from '../pages/types'
import './design.css'

const SCREENS = [
  { name: 'home', label: 'Home' },
  ...PAGE_NAMES.map((name) => ({ name: name as string, label: PAGES[name].label })),
  { name: 'widgets', label: 'Widgets' },
]

const PHONE = '(max-width: 640px)'

/**
 * The floating ⚙ button. A tool for looking at the designs, not part of the design:
 * it moves between the pages and switches between the examples of each page.
 * Add ?bare to the address to hide it.
 */
export function DesignPanel({ current, picks, onPick }: { current: string; picks: Picks; onPick: (id: string, value: string) => void }) {
  const [open, setOpen] = useState(false)
  const [phone, setPhone] = useState(() => matchMedia(PHONE).matches)

  useEffect(() => {
    const query = matchMedia(PHONE)
    const update = () => setPhone(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const page = isPage(current) ? PAGES[current] : null
  const shown = page ? page.module.options.filter((o) => page[phone ? 'phone' : 'desktop'].includes(o.id)) : []

  if (!open)
    return (
      <button className="dz-open" aria-label="Pages and design options" onClick={() => setOpen(true)}>
        ⚙
      </button>
    )

  return (
    <aside className="dz" aria-label="Pages and design options">
      <header className="dz-head">
        <b>{phone ? 'Phone' : 'Desktop'}</b>
        {HAS_OVERVIEW && <a href={linkTo('all')}>All screens</a>}
        <button aria-label="Close" onClick={() => setOpen(false)}>
          ×
        </button>
      </header>
      <nav className="dz-row">
        {SCREENS.map((s) => (
          <a key={s.name} className={s.name === current ? 'dz-on' : undefined} href={linkTo(s.name)}>
            {s.label}
          </a>
        ))}
      </nav>
      {shown.map((option) => {
        const picked = option.choices.find((c) => c.v === picks[option.id])
        return (
          <section key={option.id} className={applies(option, picks) ? undefined : 'dz-off'} dir="rtl">
            <h3>
              {option.title} <code>{option.id}</code>
            </h3>
            <div className="dz-row">
              {option.choices.map((c) => (
                <button
                  key={c.v}
                  className={c === picked ? 'dz-on' : undefined}
                  aria-pressed={c === picked}
                  onClick={() => onPick(option.id, c.v)}
                >
                  {c.label}
                  {option.rec === c.v && ' ★'}
                </button>
              ))}
            </div>
            {picked?.desc && <p>{picked.desc}</p>}
          </section>
        )
      })}
      {shown.length > 0 && <footer dir="rtl">★ מומלץ, וזה מה שמוצג בהתחלה</footer>}
    </aside>
  )
}
