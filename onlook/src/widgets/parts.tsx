import { TOPICS } from '../data/demo'
import type { CalEvent } from '../data/types'
import { addDays, shortDate, TODAY, weekday } from '../lib/date'
import type { WidgetTask } from './useWidgetTasks'

/** "Tomorrow" or "Sat 26" */
export const dayLabel = (day: string) =>
  day === TODAY ? 'Today' : day === addDays(TODAY, 1) ? 'Tomorrow' : `${weekday(day)} ${+day.slice(8)}`

export type GroupKind = 'late' | 'task' | 'event' | 'holiday' | 'later'
const GROUP_ICON: Record<GroupKind, string> = { late: '!', task: '☐', event: '●', holiday: '✦', later: '›' }

export const GroupTitle = ({ kind, label, count }: { kind: GroupKind; label: string; count: number }) => (
  <div className={`w-group is-${kind}`}>
    <i>{GROUP_ICON[kind]}</i>
    {label}
    <b>{count}</b>
  </div>
)

type TaskLineProps = { task: WidgetTask; onToggle: (id: string) => void; showTopic?: boolean }

export function TaskLine({ task, onToggle, showTopic = true }: TaskLineProps) {
  const late = !!task.due && task.due < TODAY
  const meta = task.time || (late ? shortDate(task.due) : task.due > TODAY ? dayLabel(task.due) : '')
  return (
    <button
      className={`w-row${late ? ' is-late' : ''}${task.done ? ' is-done' : ''}`}
      aria-pressed={task.done}
      onClick={() => onToggle(task.id)}
    >
      <svg className="w-check" viewBox="0 0 12 12">
        <rect x="0.8" y="0.8" width="10.4" height="10.4" rx="2.6" />
        {task.done && <path d="M3.4 6.2l1.9 1.9 3.4-4" />}
      </svg>
      <span className="w-row-name" dir="auto">
        {task.name}
      </span>
      {meta && <span className="w-row-meta w-row-date">{meta}</span>}
      {showTopic && <span className="w-row-meta">{TOPICS.find((t) => t.name === task.topic)?.glyph}</span>}
    </button>
  )
}

export const EventLine = ({ event }: { event: CalEvent }) => (
  <div className={`w-row ${event.holiday ? 'is-holiday' : 'is-event'}`}>
    <span className="w-row-icon">{event.icon}</span>
    <span className="w-row-name" dir="auto">
      {event.name}
    </span>
    <span className="w-row-meta">{event.start}</span>
  </div>
)
