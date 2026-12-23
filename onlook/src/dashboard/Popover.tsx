import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Small menu under (or above) the button that opened it. Closes on Escape, an outside click or a scroll. */
export function Popover({ anchor, onClose, children }: { anchor: HTMLElement; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState({ left: 0, top: 0 })

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const a = anchor.getBoundingClientRect()
    const left = Math.min(Math.max(8, a.right - el.offsetWidth), innerWidth - el.offsetWidth - 8)
    const below = a.bottom + 4
    const top = below + el.offsetHeight > innerHeight - 8 ? a.top - el.offsetHeight - 4 : below
    setPlace({ left, top: Math.max(8, top) })
    const current = el.querySelector<HTMLElement>('.tms .cur')
    if (current?.parentElement) current.parentElement.scrollTop = current.offsetTop - 90
    const first = el.querySelector<HTMLElement>('.cur') ?? el.querySelector<HTMLElement>('button')
    first?.focus({ preventScroll: true })
  }, [anchor])

  useEffect(() => {
    const openedAt = Date.now()
    const outside = (e: Event) => {
      const target = e.target as Node
      if (!box.current?.contains(target) && !anchor.contains(target)) onClose()
    }
    const scrolled = (e: Event) => {
      if (Date.now() - openedAt > 400 && !box.current?.contains(e.target as Node)) onClose()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', key, true)
    window.addEventListener('scroll', scrolled, true)
    return () => {
      document.removeEventListener('mousedown', outside)
      document.removeEventListener('keydown', key, true)
      window.removeEventListener('scroll', scrolled, true)
    }
  }, [anchor, onClose])

  return (
    <div className="pop on" role="menu" ref={box} style={place}>
      {children}
    </div>
  )
}
