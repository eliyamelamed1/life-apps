import { useState, type ReactNode } from 'react'
import { eventsOn } from '../data/demo'
import type { Task } from '../data/types'
import { clock, TODAY } from '../lib/date'
import { EventsIcon, HolidayIcon, OverdueIcon, TasksIcon } from './icons'
import { TaskRow, type TaskActions } from './TaskRow'

/** Everything on the picked day: overdue (today only), holidays, events, tasks */
export function Agenda({ day, tasks, actions }: { day: string; tasks: Task[]; actions: TaskActions }) {
  const overdue = day === TODAY ? tasks.filter((t) => t.due && t.due < TODAY) : []
  const today = tasks.filter((t) => t.due === day)
  const holidays = eventsOn(day).filter((e) => e.holiday)
  const events = eventsOn(day).filter((e) => !e.holiday)
  const empty = !overdue.length && !today.length && !holidays.length && !events.length

  return (
    <div className="agl">
      <Group title="Overdue" className="late" icon={<OverdueIcon />} count={overdue.length}>
        {overdue.map((t) => (
          <TaskRow key={t.id} task={t} late actions={actions} />
        ))}
      </Group>
      <Group title="Holiday" className="hol" icon={<HolidayIcon />} count={holidays.length}>
        {holidays.map((e) => (
          <div className="row" key={e.name}>
            <span className="t" dir="auto">
              {e.name}
            </span>
          </div>
        ))}
      </Group>
      <Group title="Events" className="ev" icon={<EventsIcon />} count={events.length}>
        {events.map((e) => (
          <div className="row" key={e.name + e.start}>
            <span className="tm ev1">
              {e.start ? clock(e.start) + (e.end ? '–' + clock(e.end) : '') : 'All day'}
            </span>
            <span className="t" dir="auto">
              {e.name}
            </span>
          </div>
        ))}
      </Group>
      <Group title="Tasks" className="tk" icon={<TasksIcon />} count={today.length}>
        {today.map((t) => (
          <TaskRow key={t.id} task={t} actions={actions} />
        ))}
      </Group>
      {empty && <div className="empty">Nothing planned for this day.</div>}
    </div>
  )
}

type GroupProps = { title: string; className: string; icon: ReactNode; count: number; children: ReactNode }

function Group({ title, className, icon, count, children }: GroupProps) {
  const [closed, setClosed] = useState(false)
  if (!count) return null
  return (
    <>
      <button className={`g ${className}${closed ? ' gx' : ''}`} onClick={() => setClosed(!closed)}>
        {icon} {title} ({count})<span className="ch">⌃</span>
      </button>
      <div data-gb style={closed ? { display: 'none' } : undefined}>
        {children}
      </div>
    </>
  )
}
