import { useEffect, useRef, useState } from 'react'
import { HAS_OVERVIEW, linkTo } from '../lib/route'
import { applies, isPage, PAGE_NAMES, PAGES } from '../pages'
import type { Picks } from '../pages/types'
import { NAV_STYLES, OPEN_DESIGN, setNavPos, setNavStyle, useNavPos, useNavStyle } from '../dashboard/PhoneNav'
import './design.css'

const SCREENS = [
  { name: 'home', label: 'Home' },
  ...PAGE_NAMES.map((name) => ({ name: name as string, label: PAGES[name].label })),
  { name: 'widgets', label: 'Widgets' },
]

const PHONE = '(max-width: 640px)'

type Flip = { id: string; title: string; choices: { v: string; label: string }[]; value: string; set: (v: string) => void }

export function DesignPanel({ current, picks, onPick }: { current: string; picks: Picks; onPick: (id: string, value: string) => void }) {
  const [open, setOpen] = useState(false)

  const [strip, setStrip] = useState<string | null>(null)
  const sheet = useRef<HTMLElement>(null)
  const navStyle = useNavStyle()
  const navPos = useNavPos()
  useEffect(() => {
    const on = () => {
      setStrip(null)
      setOpen(true)
    }
    addEventListener(OPEN_DESIGN, on)
    return () => removeEventListener(OPEN_DESIGN, on)
  }, [])
  const [phone, setPhone] = useState(() => matchMedia(PHONE).matches)

  useEffect(() => {
    const query = matchMedia(PHONE)
    const update = () => setPhone(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const page = isPage(current) ? PAGES[current] : null
  const shown = page ? page.module.options.filter((o) => page[phone ? 'phone' : 'desktop'].includes(o.id)) : []

  const flips: Flip[] = [
    ...shown.map((o) => ({
      id: o.id,
      title: o.title,
      choices: o.choices.map((c) => ({ v: c.v, label: c.label + (o.rec === c.v ? ' ★' : '') })),
      value: picks[o.id],
      set: (v: string) => onPick(o.id, v),
    })),
    { id: 'nav', title: 'ניווט בטלפון', choices: NAV_STYLES.map((n, i) => ({ v: n.v, label: n.label + (i === 0 ? ' ★' : '') })), value: navStyle, set: (v: string) => setNavStyle(v as never) },
    { id: 'pos', title: 'סידור', choices: [{ v: 'bottom', label: 'עמודים למטה ★' }, { v: 'top', label: 'עמודים למעלה' }], value: navPos, set: (v: string) => setNavPos(v as never) },
  ]
  const flip = strip && phone ? flips.find((f) => f.id === strip) : undefined

  useEffect(() => {
    const root = document.documentElement
    if (flip) root.style.setProperty('--dzs', '42px')
    else root.style.removeProperty('--dzs')
    root.toggleAttribute('data-dzstrip', !!flip)
    return () => {
      root.style.removeProperty('--dzs')
      root.removeAttribute('data-dzstrip')
    }
  }, [flip])

  useEffect(() => {
    if (!open || !phone) return
    let start: { x: number; y: number; out: boolean } | null = null
    const down = (e: PointerEvent) => {
      const out = !sheet.current?.contains(e.target as Node)
      start = { x: e.clientX, y: e.clientY, out }
    }
    const click = (e: MouseEvent) => {
      if (!start?.out || sheet.current?.contains(e.target as Node)) return
      const moved = Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) > 10
      start = null
      if (moved) return
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
    }
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('click', click, true)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('click', click, true)
    }
  }, [open, phone])

  const choose = (id: string, set: () => void) => {
    set()
    if (phone) {
      setStrip(id)
      setOpen(false)
    }
  }

  if (!open && flip) {
    const i = Math.max(0, flip.choices.findIndex((c) => c.v === flip.value))
    const go = (d: number) => flip.set(flip.choices[(i + d + flip.choices.length) % flip.choices.length].v)
    return (
      <div className="dz-strip" dir="ltr" role="toolbar" aria-label="Design option">
        <button aria-label="Previous example" onClick={() => go(-1)}>
          ‹
        </button>
        <button className="dz-sl" aria-label="Open all options" onClick={() => setOpen(true)}>
          <span className="dz-st" dir="auto">{flip.title}</span>
          <b dir="auto">{flip.choices[i]?.label}</b>
          <span className="dz-sn">
            {i + 1}/{flip.choices.length}
          </span>
        </button>
        <button aria-label="Next example" onClick={() => go(1)}>
          ›
        </button>
        <button aria-label="Close options" onClick={() => setStrip(null)}>
          ×
        </button>
      </div>
    )
  }
  if (!open)
    return (
      <button className="dz-open" aria-label="Pages and design options" onClick={() => setOpen(true)}>
        ⚙
      </button>
    )

  return (
    <aside className="dz" ref={sheet} aria-label="Pages and design options">
      <header className="dz-head">
        <b>{phone ? (page ? page.label + ' · Phone' : 'Phone') : 'Desktop'}</b>
        {HAS_OVERVIEW && <a href={linkTo('all')}>All screens</a>}
        <button
          aria-label="Close"
          onClick={() => {
            setOpen(false)
            setStrip(null)
          }}
        >
          ×
        </button>
      </header>
      <nav className="dz-row dz-pages">
        {SCREENS.map((s) => (
          <a key={s.name} className={s.name === current ? 'dz-on' : undefined} href={linkTo(s.name)}>
            {s.label}
          </a>
        ))}
      </nav>
      {phone && (
        <section className="dz-gl" dir="rtl">
          <h3>
            ניווט בטלפון (כל העמודים) <code>nav</code>
          </h3>
          <div className="dz-row">
            {NAV_STYLES.map((s, i) => (
              <button key={s.v} className={navStyle === s.v ? 'dz-on' : undefined} aria-pressed={navStyle === s.v} onClick={() => choose('nav', () => setNavStyle(s.v))}>
                {s.label}
                {i === 0 && ' ★'}
              </button>
            ))}
          </div>
          <p>{NAV_STYLES.find((s) => s.v === navStyle)?.desc}</p>
        </section>
      )}
      {phone && navStyle !== 'menu' && (
        <section className="dz-gl" dir="rtl">
          <h3>
            סידור: מה למעלה ומה למטה <code>pos</code>
          </h3>
          <div className="dz-row">
            {(
              [
                ['bottom', 'עמודים למטה, לשוניות העמוד למעלה ★'],
                ['top', 'עמודים למעלה, לשוניות העמוד למטה'],
              ] as const
            ).map(([v, label]) => (
              <button key={v} className={navPos === v ? 'dz-on' : undefined} aria-pressed={navPos === v} onClick={() => choose('pos', () => setNavPos(v))}>
                {label}
              </button>
            ))}
          </div>
        </section>
      )}
      {shown.map((option) => {
        const picked = option.choices.find((c) => c.v === picks[option.id])
        return (
          <section key={option.id} className={applies(option, picks) ? 'dz-po' : 'dz-po dz-off'} dir="rtl">
            <h3>
              {option.title} <code>{option.id}</code>
            </h3>
            <div className="dz-row">
              {option.choices.map((c) => (
                <button
                  key={c.v}
                  className={c === picked ? 'dz-on' : undefined}
                  aria-pressed={c === picked}
                  onClick={() => choose(option.id, () => onPick(option.id, c.v))}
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
