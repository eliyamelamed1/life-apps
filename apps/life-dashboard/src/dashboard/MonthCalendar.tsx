import type { ReactNode } from 'react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { eventsOn } from '../data/demo'
import type { Task } from '../data/types'
import { clock, TODAY, ymd } from '../lib/date'
import { shortTitle } from '../lib/shortTitle'
import { FitText } from './FitText'

type Props = {
  month: Date
  selected: string
  tasks: Task[]
  onSelect: (day: string) => void
  onMonth: (step: number) => void

  extra?: ReactNode
}

export function MonthCalendar({ month, selected, tasks, onSelect, onMonth, extra }: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const [height, setHeight] = useState(408)
  useEffect(() => {
    const el = grid.current
    if (!el) return
    const measure = () => setHeight(el.clientHeight || 408)
    measure()
    const watcher = new ResizeObserver(measure)
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [])

  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const weeks = Math.ceil((firstWeekday + daysInMonth) / 7)

  const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches

  const lines = Math.min(2, Math.max(1, Math.floor((height / weeks - (phone ? 24 : 27)) / (phone ? 16 : 17))))
  const days = Array.from(
    { length: weeks * 7 },
    (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - firstWeekday + i),
  )

  return (
    <>
      <div className="mh">
        <button className="ar" aria-label="Previous month" onClick={() => onMonth(-1)}>
          ‹
        </button>
        <h2>{month.toLocaleString('en', { month: 'long', year: 'numeric' })}</h2>
        <button className="ar" aria-label="Next month" onClick={() => onMonth(1)}>
          ›
        </button>
        {extra}
      </div>
      <div className="dow">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name) => (
          <div key={name}>{name}</div>
        ))}
      </div>
      <div
        className="grid"
        ref={grid}
        style={{ '--wk': weeks } as CSSProperties}

        onTouchStart={(e) => (swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          const s = swipe.current
          swipe.current = null
          if (!s) return
          const dx = e.changedTouches[0].clientX - s.x
          const dy = e.changedTouches[0].clientY - s.y
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) onMonth(dx < 0 ? 1 : -1)
        }}
      >
        {days.map((date) => {
          const day = ymd(date)

          const si = days.findIndex((d) => ymd(d) === selected)
          const compact = false && si >= 0
          return (
            <DayCell
              key={day}
              day={day}
              date={date.getDate()}
              outside={date.getMonth() !== month.getMonth()}
              selected={day === selected}
              taskCount={day < TODAY ? 0 : tasks.filter((t) => t.due === day).length}
              lateCount={day === TODAY ? tasks.filter((t) => !!t.due && t.due < TODAY).length : 0}
              lines={compact ? 0 : lines}
              phone={phone}
              onSelect={onSelect}
            />
          )
        })}
      </div>
    </>
  )
}

type DayProps = {
  day: string
  date: number
  outside: boolean
  selected: boolean
  taskCount: number

  lateCount: number
  lines: number
  phone?: boolean
  onSelect: (day: string) => void
}

const phoneChip = (t: string) =>
  typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches ? (/^💍/u.test(t) ? t : /^🎂/u.test(t) ? '🎂 ' + (t.replace(/^🎂\s*/u, '').split(/\s+/)[0] || '') : t.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '')) : t

function DayCell({ day, date, outside, selected, taskCount, lateCount, lines, phone, onSelect }: DayProps) {
  const all = eventsOn(day)
  const events = all.filter((e) => !e.holiday)
  if (lines === 0) {
    return (
      <button className={['d', 'dc0', outside && 'out', all.some((e) => e.holiday) && 'hol', day === TODAY && 'td', selected && 'sel'].filter(Boolean).join(' ')} onClick={() => onSelect(day)}>
        <span className="dh">
          <span className="n">{date}</span>
          {taskCount > 0 && <span className="c">{taskCount}</span>}
          {lateCount > 0 && <span className="c r">{lateCount}</span>}
        </span>
        {events.length > 0 && <span className="evdot" aria-label={events.length + ' events'} />}
      </button>
    )
  }
  if (phone) lines = 1
  const fits = events.length <= lines
  const shown = events.slice(0, fits ? lines : Math.max(1, lines - 1))
  const hidden = events.length - shown.length
  const className = [
    'd',
    outside && 'out',
    all.some((e) => e.holiday) && 'hol',
    day === TODAY && 'td',
    selected && 'sel',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button className={className} onClick={() => onSelect(day)}>
      <span className="dh">
        <span className="n">{date}</span>
        {taskCount > 0 && <span className="c">{taskCount}</span>}
        {lateCount > 0 && <span className="c r">{lateCount}</span>}
      </span>
      {events.length > 0 && (
        <span className="evw">
          {shown.map((e) => (
            <span className="evc" dir="auto" key={e.name + e.start}>
              {events.length === 1 && e.start ? <span className="evt">{clock(e.start) + ' '}</span> : ''}
              <FitText text={phoneChip(shortTitle(e.name, true))} />
            </span>
          ))}
          {hidden > 0 && lines > 1 && <span className="evc more">+{hidden}</span>}
          {hidden > 0 && lines === 1 && (phone ? <span className="evm">+{hidden}<span className="evmw"> more</span></span> : <span className="evn">+{hidden}</span>)}
        </span>
      )}
    </button>
  )
}
