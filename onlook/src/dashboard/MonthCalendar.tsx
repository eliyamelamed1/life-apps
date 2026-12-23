import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { eventsOn } from '../data/demo'
import type { Task } from '../data/types'
import { clock, TODAY, ymd } from '../lib/date'

type Props = {
  month: Date
  selected: string
  tasks: Task[]
  onSelect: (day: string) => void
  onMonth: (step: number) => void
}

export function MonthCalendar({ month, selected, tasks, onSelect, onMonth }: Props) {
  const grid = useRef<HTMLDivElement>(null)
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
  // how many event lines fit in one day
  const lines = Math.max(1, Math.floor((height / weeks - 27) / 17))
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
      </div>
      <div className="dow">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name) => (
          <div key={name}>{name}</div>
        ))}
      </div>
      <div className="grid" ref={grid} style={{ '--wk': weeks } as CSSProperties}>
        {days.map((date) => {
          const day = ymd(date)
          return (
            <DayCell
              key={day}
              day={day}
              date={date.getDate()}
              outside={date.getMonth() !== month.getMonth()}
              selected={day === selected}
              taskCount={tasks.filter((t) => t.due === day).length}
              lines={lines}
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
  lines: number
  onSelect: (day: string) => void
}

function DayCell({ day, date, outside, selected, taskCount, lines, onSelect }: DayProps) {
  const all = eventsOn(day)
  const events = all.filter((e) => !e.holiday)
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
        {taskCount > 0 && <span className={day < TODAY ? 'c r' : 'c'}>{taskCount}</span>}
      </span>
      {events.length > 0 && (
        <span className="evw">
          {shown.map((e) => (
            <span className="evc" dir="auto" key={e.name + e.start}>
              {events.length === 1 && e.start ? clock(e.start) + ' ' : ''}
              {e.name}
            </span>
          ))}
          {hidden > 0 && lines > 1 && <span className="evc more">+{hidden} more</span>}
          {hidden > 0 && lines === 1 && <span className="evn">+{hidden}</span>}
        </span>
      )}
    </button>
  )
}
