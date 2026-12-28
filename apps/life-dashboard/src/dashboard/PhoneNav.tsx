import { useEffect, useState } from 'react'
import { linkTo } from '../lib/route'
import { NAV_PAGES } from './Sidebar'
import { SyncNote } from '../live/SyncNote'

export type NavStyle = 'menu' | 'bar' | 'tabs' | 'pill'
export const NAV_STYLES: { v: NavStyle; label: string; desc: string }[] = [
  { v: 'tabs', label: 'טאבים כמו אייפון', desc: 'אייקון מעל שם קטן, העמוד הפתוח בכחול. הבחירה שלך מ-25.12' },
  { v: 'menu', label: '☰ המבורגר', desc: 'שורה דקה למעלה עם שם העמוד. ☰ פותח את העמודים מהצד' },
  { v: 'bar', label: 'פס תחתון', desc: 'הפס מ-24.12: אייקון ושם בשורה אחת' },
  { v: 'pill', label: 'קפסולה צפה', desc: 'קפסולה מעוגלת שצפה מעל התחתית, שם רק לעמוד הפתוח' },
]

const KEY = 'ldnav4'
const DEFAULT: NavStyle = 'tabs'
const EVENT = 'ldnav'
export const OPEN_DESIGN = 'ldgear'

const isStyle = (v: unknown): v is NavStyle => NAV_STYLES.some((s) => s.v === v)

export type NavPos = 'bottom' | 'top'
const POS_KEY = 'ldnavpos'

const DESIGN = typeof location !== 'undefined' && /[?&]design\b/.test(location.hash)
export const readNavPos = (): NavPos => {
  if (!DESIGN) return 'bottom'
  try {
    return localStorage.getItem(POS_KEY) === 'top' ? 'top' : 'bottom'
  } catch {
    return 'bottom'
  }
}
export const applyNav = (style: NavStyle = readNavStyle(), pos: NavPos = readNavPos()) => {
  const el = document.documentElement
  el.dataset.nav = style
  el.dataset.navpos = style === 'menu' ? 'top' : pos
  el.dataset.ptabs = style === 'menu' || pos === 'top' ? 'bottom' : 'top'
}
export const setNavPos = (pos: NavPos) => {
  try {
    localStorage.setItem(POS_KEY, pos)
  } catch {

  }
  applyNav(undefined, pos)
  dispatchEvent(new Event(EVENT))
}
export const useNavPos = () => {
  const [v, setV] = useState(readNavPos)
  useEffect(() => {
    const on = () => setV(readNavPos())
    addEventListener(EVENT, on)
    return () => removeEventListener(EVENT, on)
  }, [])
  return v
}

export const readNavStyle = (): NavStyle => {
  if (!DESIGN) return DEFAULT
  try {
    const v = localStorage.getItem(KEY)
    return isStyle(v) ? v : DEFAULT
  } catch {
    return DEFAULT
  }
}

export const setNavStyle = (v: NavStyle) => {
  try {
    localStorage.setItem(KEY, v)
  } catch {

  }
  applyNav(v)
  dispatchEvent(new Event(EVENT))
}

export const useNavStyle = () => {
  const [v, setV] = useState(readNavStyle)
  useEffect(() => {
    const on = () => {
      const d = document.documentElement.dataset.nav
      setV(isStyle(d) ? d : readNavStyle())
    }
    addEventListener(EVENT, on)
    return () => removeEventListener(EVENT, on)
  }, [])
  return v
}

const go = (name: string, current: string) => name !== current && location.assign(linkTo(name))
const openDesign = () => dispatchEvent(new Event(OPEN_DESIGN))

const Gear = () => (
  <svg viewBox="0 0 16 16">
    <circle cx="8" cy="8" r="2.2" />
    <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" />
  </svg>
)

export function PhoneNav({ current = 'home' }: { current?: string }) {
  const style = useNavStyle()
  const [open, setOpen] = useState(false)
  const pos = useNavPos()
  useEffect(() => {
    applyNav(style, pos)
  }, [style, pos])
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [open])

  const here = NAV_PAGES.find((p) => p.name === current) ?? NAV_PAGES[0]

  if (style === 'menu')
    return (
      <>
        <header className="pnav pnav-menu">
          <button className="pn-burger" aria-label="Open pages" aria-expanded={open} onClick={() => setOpen(true)}>
            <svg viewBox="0 0 16 16">
              <path d="M2 4h12M2 8h12M2 12h12" />
            </svg>
          </button>
          <b className="pn-title">
            <svg viewBox="0 0 16 16">{here.icon}</svg>
            {here.label}
          </b>
          <button className="pn-gear" aria-label="Design options" onClick={openDesign}>
            <Gear />
          </button>
        </header>
        {open && (
          <div className="pn-scrim" onClick={() => setOpen(false)}>
            <aside className="pn-drawer" aria-label="Pages" onClick={(e) => e.stopPropagation()}>
              <div className="logo">
                <i>∿</i>
                <span>Life Dashboard</span>
              </div>
              <nav className="nav">
                {NAV_PAGES.map((p) => (
                  <button
                    key={p.name}
                    className={p.name === current ? 'on' : undefined}
                    aria-current={p.name === current ? 'page' : undefined}
                    onClick={() => (p.name === current ? setOpen(false) : go(p.name, current))}
                  >
                    <svg viewBox="0 0 16 16">{p.icon}</svg>
                    <span className="lb">{p.label}</span>
                  </button>
                ))}
              </nav>
              <div className="sync">
                <SyncNote />
                <span className="av">E</span>
              </div>
            </aside>
          </div>
        )}
      </>
    )

  return (
    <nav className={`pnav pnav-${style}`} aria-label="Pages">
      {NAV_PAGES.map((p) => (
        <button
          key={p.name}
          className={p.name === current ? 'on' : undefined}
          aria-current={p.name === current ? 'page' : undefined}
          aria-label={p.label}
          onClick={() => go(p.name, current)}
        >
          <svg viewBox="0 0 16 16">{p.icon}</svg>
          <span>{p.label}</span>
        </button>
      ))}
      {DESIGN && (
        <button className="pn-gear" aria-label="Design options" onClick={openDesign}>
          <Gear />
        </button>
      )}
    </nav>
  )
}
