import { useEffect, useRef } from 'react'
import type { Task } from '../data/types'
import { shortDue, TODAY } from '../lib/date'
import { TopicEmoji } from './icons'

type Props = { task: Task; onClose: () => void; onSnooze: (anchor: HTMLElement) => void }

export function TaskDialog({ task, onClose, onSnooze }: Props) {
  const late = !!task.due && task.due < TODAY
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    close.current?.focus()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [onClose])

  return (
    <div className="dlgb on" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dlg" role="dialog" aria-modal="true" aria-label={task.name}>
        <div className="dh2">
          <span className="ti">
            <TopicEmoji topic={task.topic} />
          </span>
          <h3 dir="auto">{task.name}</h3>
          <button className="ar" aria-label="Close" ref={close} onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="dm">
          {task.due && (
            <span className={late ? 'tm du lt2' : 'tm du'}>
              {late && 'Overdue · '}
              {shortDue(task.due)}
              {task.time && ` · ${task.time}`}
            </span>
          )}
          <span className="bd Other">{task.topic}</span>
        </div>
        <div className="db" dir="auto">
          {task.details || 'No details yet.'}
        </div>
        <div className="da">
          <button className="tdy" onClick={onClose}>
            Close
          </button>
          <button className="tdy" onClick={(e) => onSnooze(e.currentTarget)}>
            ⏰ Snooze ▾
          </button>
          <a className="tdy" href="#" onClick={(e) => e.preventDefault()}>
            Open in Notion ↗
          </a>
        </div>
      </div>
    </div>
  )
}
