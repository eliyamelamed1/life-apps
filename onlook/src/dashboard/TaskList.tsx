import { TOPICS } from '../data/demo'
import type { Task } from '../data/types'
import { TODAY } from '../lib/date'
import { TopicEmoji } from './icons'
import { TaskRow, type TaskActions } from './TaskRow'

export type Filter = 'now' | 'all'
const isNow = (t: Task) => !t.due || t.due <= TODAY

export function TaskFilter({ tasks, filter, onFilter }: { tasks: Task[]; filter: Filter; onFilter: (f: Filter) => void }) {
  const options = [
    { key: 'now', label: `Now · ${tasks.filter(isNow).length}` },
    { key: 'all', label: `All · ${tasks.length}` },
  ] as const
  return (
    <span className="fseg" role="group" aria-label="Show">
      {options.map((o) => (
        <button
          key={o.key}
          className={filter === o.key ? 'on' : undefined}
          aria-pressed={filter === o.key}
          onClick={() => onFilter(o.key)}
        >
          {o.label}
        </button>
      ))}
    </span>
  )
}

/** All open tasks, grouped by topic */
export function TaskList({ tasks, filter, actions }: { tasks: Task[]; filter: Filter; actions: TaskActions }) {
  const list = filter === 'now' ? tasks.filter(isNow) : tasks
  return (
    <div className="tl">
      {TOPICS.map(({ name }) => {
        const rows = list
          .filter((t) => t.topic === name)
          .sort((a, b) => (a.due || '9').localeCompare(b.due || '9'))
        if (!rows.length) return null
        return [
          <div className="tp" key={name}>
            <TopicEmoji topic={name} />
            {name}
          </div>,
          ...rows.map((t) => (
            <TaskRow key={t.id} task={t} late={!!t.due && t.due < TODAY} showDate actions={actions} />
          )),
        ]
      })}
      {!list.length && (
        <div className="empty">{filter === 'now' && tasks.length ? 'Nothing for now.' : 'No open tasks.'}</div>
      )}
    </div>
  )
}
