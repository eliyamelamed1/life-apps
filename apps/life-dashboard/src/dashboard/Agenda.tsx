import { shortTitle } from '../lib/shortTitle'
import { FitText } from './FitText'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { eventsOn } from '../data/demo'
import type { Task } from '../data/types'
import { addDays, clock, HX, TODAY, weekday } from '../lib/date'
import { EventsIcon, HolidayIcon, OverdueIcon, TasksIcon } from './icons'
import { TaskRow, type TaskActions } from './TaskRow'
import { TopicEmoji } from './icons'

export function Agenda({ day, tasks, actions, done = [], onReopen }: { day: string; tasks: Task[]; actions: TaskActions; done?: Task[]; onReopen?: (id: string) => void }) {
  const overdue = day === TODAY ? tasks.filter((t) => t.due && t.due < TODAY) : []
  const today = tasks.filter((t) => t.due === day)
  const holidays = eventsOn(day).filter((e) => e.holiday)
  const events = eventsOn(day).filter((e) => !e.holiday)
  const empty = !overdue.length && !today.length && !holidays.length && !events.length
  let next: { day: string; name: string; start: string } | null = null
  if (HX.includes('2') && day === TODAY && !events.length) {
    for (let i = 1; i <= 2 && !next; i++) { const d = addDays(TODAY, i); const e = eventsOn(d).find((x) => !x.holiday); if (e) next = { day: d, name: e.name, start: e.start } }
  }

  const box = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(0)
  const [open, setOpen] = useState(false)
  const [lateHidden, setLateHidden] = useState(0)
  useLayoutEffect(() => {
    const el = box.current
    const wrap = el?.parentElement
    if (!el || !wrap) return
    const fit = () => {
      const keep = el.scrollTop
      el.style.maxHeight = ''
      el.querySelectorAll<HTMLElement>('[data-give]').forEach((r) => { r.style.display = ''; r.removeAttribute('data-give') })
      if (open) { setLateHidden(0); setMore(0); return }

      const moreLine = wrap.querySelector<HTMLElement>(':scope > .agmore:not(.aglate)')
      const room = el.clientHeight + (moreLine ? moreLine.offsetHeight : 0)
      const measure = () => {
        const top = el.getBoundingClientRect().top - el.scrollTop
        const rows = [...el.querySelectorAll<HTMLElement>('.g, .row, .empty')].filter((r) => r.offsetParent !== null)
        return { rows, bottoms: rows.map((r) => r.getBoundingClientRect().bottom - top) }
      }
      let { rows, bottoms } = measure()
      if (!bottoms.length || bottoms[bottoms.length - 1] <= room + 1) { setMore(0); setLateHidden(0); return }

      const lateCount = el.querySelectorAll('.late + [data-gb] > .row').length
      const todayCount = el.querySelectorAll('.tk + [data-gb] > .row').length
      const others = rows.filter((r) => r.classList.contains('row')).length - lateCount - todayCount
      const rowH = 32
      const need = bottoms[bottoms.length - 1] - room
      const limit = Math.ceil(need / rowH) <= lateCount - 1 && others === 0 ? room - 2 : room - 18
      const lateRows = () => [...el.querySelectorAll<HTMLElement>('.late + [data-gb] > .row')].filter((r) => r.style.display !== 'none')

      const todayRows = [...el.querySelectorAll<HTMLElement>('.ev + [data-gb] > .row, .tk + [data-gb] > .row')]
      const todayShown = () => todayRows.filter((r) => r.offsetParent !== null && r.getBoundingClientRect().bottom - (el.getBoundingClientRect().top - el.scrollTop) <= limit + 1).length

      for (const floor of [Math.min(2, lateCount), 1, 0]) {
        while (todayRows.length && todayShown() < todayRows.length && lateRows().length > (todayShown() > 0 ? floor : 0)) {
          const last = lateRows().pop()!
          last.style.display = 'none'
          last.setAttribute('data-give', '')
        }
      }
      ;({ rows, bottoms } = measure())
      setLateHidden(el.querySelectorAll('[data-give]').length)
      let cut = 0, shown = 0
      bottoms.forEach((b) => { if (b <= limit + 1) { cut = b; shown++ } })
      el.style.maxHeight = Math.max(cut, 0) + 'px'
      el.scrollTop = keep
      setMore(rows.slice(shown).filter((r) => r.classList.contains('row')).length)
    }
    fit()

    const watch = new ResizeObserver(fit)
    watch.observe(wrap)
    watch.observe(document.documentElement)
    const vv = window.visualViewport
    window.addEventListener('resize', fit)
    vv?.addEventListener('resize', fit)
    document.fonts?.ready.then(fit, () => {})
    const t1 = setTimeout(fit, 400), t2 = setTimeout(fit, 1500)
    return () => { watch.disconnect(); window.removeEventListener('resize', fit); vv?.removeEventListener('resize', fit); clearTimeout(t1); clearTimeout(t2) }
  })
  return (
    <>
    <div className="agl" ref={box}>
      {next && (
        <div className="row nxt">
          <span className="tm ev1">{weekday(next.day) + (next.start ? ' ' + clock(next.start) : '')}</span>
          <span className="t" dir="auto"><FitText text={shortTitle(next.name)} /></span>
        </div>
      )}
      <Group title="Overdue" className="late" icon={<OverdueIcon />} count={overdue.length}>
        {overdue.map((t) => (
          <TaskRow key={t.id} task={t} late actions={actions} />
        ))}
        {(lateHidden > 0 || open) && (
          <button className="agmore aglate" onClick={() => { setOpen(!open); if (open) box.current?.scrollTo({ top: 0 }) }}>
            {open ? 'Show less ⌃' : `${lateHidden} more overdue ⌄`}
          </button>
        )}
      </Group>
      <Group title="Holiday" className="hol" icon={<HolidayIcon />} count={holidays.length}>
        {holidays.map((e) => (
          <div className="row" key={e.name}>
            <span className="t" dir="auto">
              <FitText text={e.name} />
            </span>
          </div>
        ))}
      </Group>
      <Group title="Events" className="ev" icon={<EventsIcon />} count={events.length}>
        {events.map((e) => (
          <div className="row" key={e.name + e.start}>
            <span className="tm ev1">
              {e.start ? clock(e.start) + (e.end ? '–' + clock(e.end) : '') : e.end ? 'until ' + clock(e.end) : 'All day'}
            </span>
            <span className="t" dir="auto" title={e.name}>
              <FitText text={shortTitle(e.name)} />
            </span>
          </div>
        ))}
      </Group>
      <Group title="Tasks" className="tk" icon={<TasksIcon />} count={today.length}>
        {today.map((t) => (
          <TaskRow key={t.id} task={t} actions={actions} />
        ))}
      </Group>
      {day === TODAY && (
        <Group title="Done today" className="dn" icon={<span aria-hidden="true">✓</span>} count={done.length} startClosed>
          {done.map((t) => (
            <div className="row done" key={t.id}>
              <button className="cb dn" aria-label="Reopen" onClick={() => onReopen?.(t.id)} />
              <span className="ti" title={t.topic}>
                <TopicEmoji topic={t.topic} />
              </span>
              <span className="t" dir="auto"><FitText text={t.name} /></span>
            </div>
          ))}
        </Group>
      )}
      {empty && !(day === TODAY && done.length) && <div className="empty">Nothing planned for this day.</div>}
    </div>
    {more > 0 && (
      <button className="agmore" onClick={() => { const el = box.current; setOpen(true); if (el) requestAnimationFrame(() => el.scrollBy({ top: el.clientHeight - 40, behavior: 'smooth' })) }}>
        {more} more ⌄
      </button>
    )}
    </>
  )
}

type GroupProps = { title: string; className: string; icon: ReactNode; count: number; children: ReactNode; startClosed?: boolean }

function Group({ title, className, icon, count, children, startClosed }: GroupProps) {
  const [closed, setClosed] = useState(!!startClosed)
  if (!count) return null
  return (
    <>
      <button className={`g ${className}${closed ? ' gx' : ''}`} onClick={(e) => {
        const btn = e.currentTarget
        setClosed(!closed)

        if (closed) setTimeout(() => {
          const box = btn.closest<HTMLElement>('.agl'), body = btn.nextElementSibling as HTMLElement | null
          if (!box || !body) return
          const over = body.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom
          if (over > 0) box.scrollTop += Math.min(over + 2, btn.getBoundingClientRect().top - box.getBoundingClientRect().top)
        }, 30)
      }}>
        {icon} {title} ({count})<span className="ch">⌃</span>
      </button>
      <div data-gb style={closed ? { display: 'none' } : undefined}>
        {children}
      </div>
    </>
  )
}
