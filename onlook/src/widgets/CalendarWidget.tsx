import { useState, type ReactNode } from 'react'
import { demoEvents, eventsOn } from '../data/demo'
import { addDays, longDate, shortDate, TODAY, weekday, ymd } from '../lib/date'
import { dayLabel, EventLine, GroupTitle, TaskLine, type GroupKind } from './parts'
import { useWidgetTasks, type WidgetTask } from './useWidgetTasks'
import { WidgetFrame, type Size } from './WidgetFrame'

export function CalendarWidget({ size }: { size: Size }) {
  if (size === 'small') return <NextEvent />
  if (size === 'medium') return <Week />
  return <Month />
}

/** Small: days until the next event */
function NextEvent() {
  const next = demoEvents
    .filter((e) => !e.holiday && e.day >= TODAY)
    .sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start))[0]
  const holiday = eventsOn(TODAY).find((e) => e.holiday)
  const days = next ? Math.round((Date.parse(next.day) - Date.parse(TODAY)) / 864e5) : 0
  return (
    <WidgetFrame size="small">
      <div className="w-body">
        <div className="w-head">
          <span className="w-title">📅 Next</span>
        </div>
        {next ? (
          <>
            <div className="w-big">
              <b>{days === 0 ? 'Today' : days}</b>
              {days > 0 && 'days'}
            </div>
            <div className="w-next-name">
              {next.icon} {next.name}
            </div>
            <div className="w-next-when">
              {dayLabel(next.day)}
              {next.start && ` · ${next.start}`}
            </div>
          </>
        ) : (
          <div className="w-empty">No events ahead</div>
        )}
        <span className="w-space" />
        {holiday && <div className="w-holiday-line">✦ {holiday.name}</div>}
      </div>
    </WidgetFrame>
  )
}

/** Medium: this week, and the first item of the picked day */
function Week() {
  const { tasks, toggle } = useWidgetTasks()
  const [picked, setPicked] = useState(TODAY)
  const sunday = addDays(TODAY, -new Date().getDay())
  const lines = dayLines(picked, tasks, toggle, 1, false)
  return (
    <WidgetFrame size="medium">
      <div className="w-body w-calendar">
        <div className="w-head">
          <span className="w-title">📅 This week</span>
          <span className="w-date">{longDate(TODAY)}</span>
        </div>
        <div className="w-week">
          {Array.from({ length: 7 }, (_, i) => addDays(sunday, i)).map((day) => {
            const events = eventsOn(day)
            const hasEvent = events.some((e) => !e.holiday)
            const hasHoliday = events.some((e) => e.holiday)
            const hasTask = tasks.some((t) => !t.done && t.due === day)
            return (
              <button
                key={day}
                className={`w-week-day ${dayState(day, picked)}`}
                onClick={() => setPicked(picked === day ? TODAY : day)}
              >
                <small>{weekday(day).slice(0, 2)}</small>
                {+day.slice(8)}
                <span className="w-dots">
                  {hasEvent && <i style={{ background: 'var(--w-event)' }} />}
                  {hasTask && <i style={{ background: day < TODAY ? 'var(--w-late)' : 'var(--w-task)' }} />}
                  {hasHoliday && !hasEvent && !hasTask && <i style={{ background: 'var(--w-holiday-dot)' }} />}
                </span>
              </button>
            )
          })}
        </div>
        {lines.length ? lines : <div className="w-empty">Nothing this day ✓</div>}
        <span className="w-space" />
        <AddToDay day={picked} />
      </div>
    </WidgetFrame>
  )
}

const LARGE_INNER_HEIGHT = 332

/** Large: the month, and everything on the picked day */
function Month() {
  const { tasks, toggle } = useWidgetTasks()
  const [step, setStep] = useState(0)
  const [pickedDay, setPickedDay] = useState<string | null>(null)
  const now = new Date()
  const first = new Date(now.getFullYear(), now.getMonth() + step, 1)
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const picked = pickedDay ?? (step === 0 ? TODAY : ymd(first))

  const weeks = Math.ceil((first.getDay() + daysInMonth) / 7)
  const cellHeight = Math.max(26, Math.min(54, Math.floor((LARGE_INNER_HEIGHT * 0.56 - 35) / weeks)))
  const listRows = Math.max(3, Math.floor((LARGE_INNER_HEIGHT - 95 - weeks * (cellHeight + 2)) / 21))
  const lines = dayLines(picked, tasks, toggle, listRows, true)
  const go = (n: number) => {
    setStep(step + n)
    setPickedDay(null)
  }

  return (
    <WidgetFrame size="large">
      <div className="w-body">
        <div className="w-head">
          <span className="w-title">{first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
          <span className="w-space" />
          <button className="w-icon-button" aria-label="Previous month" onClick={() => go(-1)}>
            ‹
          </button>
          <button className="w-icon-button" aria-label="Next month" onClick={() => go(1)}>
            ›
          </button>
          <button className="w-icon-button" aria-label="Refresh">
            ↻
          </button>
        </div>
        <div className="w-month-names">
          {[...'SMTWTFS'].map((letter, i) => (
            <span key={i}>{letter}</span>
          ))}
        </div>
        <div className="w-month">
          {Array.from({ length: first.getDay() }, (_, i) => (
            <span key={i} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => addDays(ymd(first), i)).map((day) => (
            <MonthDay
              key={day}
              day={day}
              picked={picked}
              height={cellHeight}
              taskCount={tasks.filter((t) => !t.done && t.due === day).length}
              onPick={() => setPickedDay(pickedDay === day ? null : day)}
            />
          ))}
        </div>
        <div className="w-divider" />
        <div className="w-day-title">
          {picked === TODAY ? 'Today' : picked === addDays(TODAY, 1) ? 'Tomorrow' : weekday(picked)}, {shortDate(picked)}
        </div>
        {lines.length ? lines : <div className="w-empty">Nothing this day ✓</div>}
        <span className="w-space" />
        <AddToDay day={picked} />
      </div>
    </WidgetFrame>
  )
}

type MonthDayProps = { day: string; picked: string; height: number; taskCount: number; onPick: () => void }

function MonthDay({ day, picked, height, taskCount, onPick }: MonthDayProps) {
  const events = eventsOn(day).filter((e) => !e.holiday)
  const fits = Math.max(0, Math.min(2, Math.floor((height - 15) / 12)))
  const more = events.length - fits
  return (
    <button className={`w-month-day ${dayState(day, picked)}`} style={{ height }} onClick={onPick}>
      <span className="w-month-day-top">
        {+day.slice(8)}
        {taskCount > 0 && <b>{taskCount}</b>}
      </span>
      {events.slice(0, fits).map((e) => (
        <span className="w-month-event" key={e.name + e.start}>
          <span dir="auto">{e.name}</span>
        </span>
      ))}
      {more > 0 && <span className="w-month-more">+{more}</span>}
    </button>
  )
}

const dayState = (day: string, picked: string) =>
  [
    day < TODAY && 'is-past',
    day === TODAY && 'is-today',
    day === picked && day !== TODAY && 'is-picked',
    eventsOn(day).some((e) => e.holiday) && 'is-holiday-day',
  ]
    .filter(Boolean)
    .join(' ')

const AddToDay = ({ day }: { day: string }) => (
  <div className="w-add">
    <div className="w-add-field">
      {day === TODAY ? '＋ Add a task…' : `＋ Add to ${longDate(day)}…`}
      <small>{day === TODAY ? 'Today' : shortDate(day)}</small>
    </div>
  </div>
)

/** Holidays, events, overdue (today only) and tasks of one day, cut to the rows that fit */
function dayLines(day: string, tasks: WidgetTask[], toggle: (id: string) => void, rows: number, titles: boolean) {
  const events = eventsOn(day)
  const taskLine = (t: WidgetTask) => <TaskLine key={t.id} task={t} onToggle={toggle} />
  const eventLine = (e: (typeof events)[number]) => <EventLine key={e.name + e.start} event={e} />
  const holidays = events.filter((e) => e.holiday)
  const others = events.filter((e) => !e.holiday)
  const late = day === TODAY ? tasks.filter((t) => t.due && t.due < TODAY) : []
  const due = tasks.filter((t) => t.due === day || (day === TODAY && !t.due))
  const openCount = (list: WidgetTask[]) => list.filter((t) => !t.done).length
  const groups: { kind: GroupKind; label: string; count: number; lines: ReactNode[] }[] = [
    { kind: 'holiday', label: 'Holiday', count: holidays.length, lines: holidays.map(eventLine) },
    { kind: 'event', label: 'Events', count: others.length, lines: others.map(eventLine) },
    { kind: 'late', label: 'Overdue', count: openCount(late), lines: late.map(taskLine) },
    { kind: 'task', label: 'Tasks', count: openCount(due), lines: due.map(taskLine) },
  ]
  const out: ReactNode[] = []
  let used = 0
  for (const g of groups) {
    const room = rows - used - (titles ? 1 : 0)
    if (!g.lines.length) continue
    if (room <= 0) break
    if (titles) out.push(<GroupTitle key={g.kind} kind={g.kind} label={g.label} count={g.count} />)
    out.push(...g.lines.slice(0, room))
    used += (titles ? 1 : 0) + Math.min(room, g.lines.length)
  }
  return out
}
