import { useState } from 'react'
import type { Task } from '../data/types'
import { addDays, addMonth, longDate, TODAY } from '../lib/date'

export function SnoozeMenu({ task, onPick }: { task: Task; onPick: (day: string) => void }) {
  const [date, setDate] = useState('')
  const options: [label: string, day: string][] = [
    ...(task.due && task.due < TODAY ? ([['Today', TODAY]] as [string, string][]) : []),
    ['Tomorrow', addDays(TODAY, 1)],
    ['Next week', addDays(TODAY, 7)],
    ['In 2 weeks', addDays(TODAY, 14)],
    ['In a month', addMonth(TODAY)],
  ]
  return (
    <>
      <div className="ph">Snooze to</div>
      {options.map(([label, day]) => (
        <button className="pi2" role="menuitem" key={label} onClick={() => onPick(day)}>
          {label}
          <small>{longDate(day)}</small>
        </button>
      ))}
      <div className="dt">
        <input type="date" min={TODAY} aria-label="Pick a date" value={date} onChange={(e) => setDate(e.target.value)} />
        <button disabled={!date || date < TODAY} title={date && date < TODAY ? 'Pick today or later' : undefined} onClick={() => date && date >= TODAY && onPick(date)}>Set</button>
      </div>
    </>
  )
}
