import type { Task } from '../data/types'
import { shortDue } from '../lib/date'
import { SnoozeIcon, TopicEmoji } from './icons'

export type TaskActions = {
  doneIds: Set<string>
  snoozeOpenFor: string | null
  onToggle: (id: string) => void
  onOpen: (id: string) => void
  onSnooze: (id: string, anchor: HTMLElement) => void
}

type Props = { task: Task; late?: boolean; showDate?: boolean; actions: TaskActions }

/** One task. The day list shows the topic icon first, the task list shows the date first. */
export function TaskRow({ task, late, showDate, actions }: Props) {
  const done = actions.doneIds.has(task.id)
  return (
    <div className={`row${late ? ' late' : ''}${done ? ' done' : ''}`}>
      <button className={done ? 'cb dn' : 'cb'} aria-label="Mark done" onClick={() => actions.onToggle(task.id)} />
      {showDate ? (
        <span className={`tm du dl${task.due ? '' : ' nd'}`}>{task.due && shortDue(task.due)}</span>
      ) : (
        <span className="ti" title={task.topic}>
          <TopicEmoji topic={task.topic} />
        </span>
      )}
      <span className="t" dir="auto" data-op onClick={() => actions.onOpen(task.id)}>
        {task.name}
      </span>
      <button
        className={actions.snoozeOpenFor === task.id ? 'sz op' : 'sz'}
        aria-label="Snooze"
        title="Snooze"
        onClick={(e) => actions.onSnooze(task.id, e.currentTarget)}
      >
        <SnoozeIcon />
      </button>
    </div>
  )
}
