import { Fragment, useState } from 'react'
import { longDate, TODAY } from '../lib/date'
import { GroupTitle, TaskLine, type GroupKind } from './parts'
import { useWidgetTasks, type WidgetTask } from './useWidgetTasks'
import { WidgetFrame, type Size } from './WidgetFrame'

type Tab = 'today' | 'next' | 'all'
const TABS: [Tab, string][] = [
  ['today', 'Today'],
  ['next', 'Next'],
  ['all', 'All'],
]
const groupOf = (t: WidgetTask): { kind: GroupKind; label: string } =>
  t.due && t.due < TODAY
    ? { kind: 'late', label: 'Overdue' }
    : !t.due || t.due <= TODAY
      ? { kind: 'task', label: 'Today' }
      : { kind: 'later', label: 'Upcoming' }

const ROWS_PER_PAGE = { small: 2, medium: 3, large: 10 }

export function TasksWidget({ size }: { size: Size }) {
  const { tasks, toggle } = useWidgetTasks()
  const [tab, setTab] = useState<Tab>('today')
  const [page, setPage] = useState(0)

  // tasks with no date count as today
  const sorted = [...tasks].sort(
    (a, b) => (a.due || TODAY).localeCompare(b.due || TODAY) || (a.time || '99').localeCompare(b.time || '99'),
  )
  const open = sorted.filter((t) => !t.done)
  const left = open.filter((t) => !t.due || t.due <= TODAY).length
  const late = open.filter((t) => t.due && t.due < TODAY).length
  const list = sorted.filter((t) =>
    tab === 'all' ? true : tab === 'next' ? t.due > TODAY : !t.due || t.due <= TODAY,
  )

  if (size === 'small') {
    return (
      <WidgetFrame size={size}>
        <div className="w-body">
          <div className="w-head">
            <span className="w-title">☐ Tasks</span>
            <span className="w-space" />
            {late > 0 && <span className="w-late-note">● {late} late</span>}
          </div>
          <div className="w-big">
            <b>{left}</b>left today
          </div>
          {list.slice(0, ROWS_PER_PAGE.small).map((t) => (
            <TaskLine key={t.id} task={t} onToggle={toggle} showTopic={false} />
          ))}
          <span className="w-space" />
          <div className="w-add">
            <div className="w-add-field">＋ Add</div>
          </div>
        </div>
      </WidgetFrame>
    )
  }

  const perPage = ROWS_PER_PAGE[size]
  const pages = Math.max(1, Math.ceil(list.length / perPage))
  const current = Math.min(page, pages - 1)
  const rows = list.slice(current * perPage, (current + 1) * perPage)

  return (
    <WidgetFrame size={size}>
      <div className="w-body">
        <div className="w-head">
          <span className="w-title">☐ Tasks</span>
          <span className="w-date">{longDate(TODAY)}</span>
          <span className="w-space" />
          <span className="w-count-left">{left} left</span>
          <div className="w-tabs">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                className={tab === key ? 'is-on' : undefined}
                onClick={() => {
                  setTab(key)
                  setPage(0)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {rows.map((t, i) => {
          const { kind, label } = groupOf(t)
          const isFirst = i === 0 || groupOf(rows[i - 1]).kind !== kind
          return (
            <Fragment key={t.id}>
              {size === 'large' && isFirst && (
                <GroupTitle kind={kind} label={label} count={list.filter((x) => !x.done && groupOf(x).kind === kind).length} />
              )}
              <TaskLine task={t} onToggle={toggle} />
            </Fragment>
          )
        })}
        {!rows.length && <div className="w-empty">Nothing here ✓</div>}
        <span className="w-space" />
        <div className="w-add">
          <div className="w-add-field">＋ Add a task…</div>
          {pages > 1 && (
            <>
              <button className="w-icon-button" aria-label="Previous page" disabled={current === 0} onClick={() => setPage(current - 1)}>
                ‹
              </button>
              <button
                className="w-icon-button"
                aria-label="Next page"
                disabled={current + 1 >= pages}
                onClick={() => setPage(current + 1)}
              >
                ›
              </button>
            </>
          )}
        </div>
      </div>
    </WidgetFrame>
  )
}
