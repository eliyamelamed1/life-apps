import type { Task } from '../data/types'
import { shortDue, TODAY } from '../lib/date'
import { FitText } from './FitText'
import { SnoozeIcon, TopicEmoji } from './icons'

export type TaskActions = {
  doneIds: Set<string>
  snoozeOpenFor: string | null
  onToggle: (id: string) => void
  onOpen: (id: string) => void
  onSnooze: (id: string, anchor: HTMLElement) => void
}

type Props = { task: Task; late?: boolean; showDate?: boolean; actions: TaskActions }

export function TaskRow({ task, late, showDate, actions }: Props) {
  const done = actions.doneIds.has(task.id)
  return (
    <div className={`row${late ? ' lateq' : ''}${done ? ' done' : ''}`}>
      <button className={done ? 'cb dn' : 'cb'} aria-label="Mark done" onClick={() => actions.onToggle(task.id)} />
      {showDate ? (
        <span className={`tm du dl${task.due ? '' : ' nd'}`}>{task.due && shortDue(task.due)}</span>
      ) : (
        <span className="ti" title={task.topic}>
          <TopicEmoji topic={task.topic} />
        </span>
      )}
      <span className="t" dir="auto" data-op onClick={() => actions.onOpen(task.id)}>
        <FitText text={task.name} />
      </span>
      {late && task.due && <span className="lg">{Math.round((Date.parse(TODAY) - Date.parse(task.due)) / 864e5)}d</span>}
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
