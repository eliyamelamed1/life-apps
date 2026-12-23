import { useCallback, useEffect, useRef, useState } from 'react'
import { demoTasks } from '../data/demo'
import type { Task } from '../data/types'
import { addDays, longDate, TODAY } from '../lib/date'
import { ActivityYear } from './ActivityYear'
import { AddTaskBar } from './AddTaskBar'
import { Agenda } from './Agenda'
import './dashboard.css'
import { MonthCalendar } from './MonthCalendar'
import { Popover } from './Popover'
import { Sidebar } from './Sidebar'
import { SnoozeMenu } from './SnoozeMenu'
import { TaskDialog } from './TaskDialog'
import { TaskFilter, TaskList, type Filter } from './TaskList'
import type { TaskActions } from './TaskRow'

const firstOfMonth = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, 1)

/** Home page: month calendar and the picked day in the middle, year activity and task list on the right */
export function Dashboard() {
  const [tasks, setTasks] = useState(demoTasks)
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set())
  const [selected, setSelected] = useState(TODAY)
  const [month, setMonth] = useState(() => firstOfMonth(TODAY))
  const [filter, setFilter] = useState<Filter>('now')
  const [collapsed, setCollapsed] = useState(false)
  // phone only: the lower half shows the picked day or the task list
  const [phoneView, setPhoneView] = useState<'day' | 'tasks'>('day')
  const [openId, setOpenId] = useState<string | null>(null)
  const [snooze, setSnooze] = useState<{ id: string; anchor: HTMLElement; inRow: boolean } | null>(null)
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null)
  const toastTimer = useRef<number>(undefined)
  const nextId = useRef(1)

  const showToast = (text: string, undo?: () => void) => {
    clearTimeout(toastTimer.current)
    setToast({ text, undo })
    toastTimer.current = window.setTimeout(() => setToast(null), undo ? 5000 : 2400)
  }
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  const goTo = (day: string) => {
    setSelected(day)
    setMonth(firstOfMonth(day))
  }

  const toggle = (id: string) => {
    const done = !doneIds.has(id)
    setDoneIds((ids) => {
      const next = new Set(ids)
      if (done) next.add(id)
      else next.delete(id)
      return next
    })
    showToast(done ? 'Done' : 'Reopened')
    // a done task leaves the lists after a moment, unless it was reopened
    if (done) {
      setTimeout(() => {
        setDoneIds((ids) => {
          if (ids.has(id)) setTasks((list) => list.filter((t) => t.id !== id))
          return ids
        })
      }, 700)
    }
  }

  const moveTo = (task: Task, due: string) => {
    const set = (day: string) => setTasks((list) => list.map((t) => (t.id === task.id ? { ...t, due: day } : t)))
    set(due)
    setSnooze(null)
    setOpenId(null)
    showToast(`Moved to ${longDate(due)}`, () => {
      set(task.due)
      showToast('Restored')
    })
  }

  const closeSnooze = useCallback(() => setSnooze(null), [])
  const closeDialog = useCallback(() => {
    setSnooze(null)
    setOpenId(null)
  }, [])

  const actions: TaskActions = {
    doneIds,
    snoozeOpenFor: snooze?.inRow ? snooze.id : null,
    onToggle: toggle,
    onOpen: setOpenId,
    onSnooze: (id, anchor) => setSnooze(snooze?.anchor === anchor ? null : { id, anchor, inRow: true }),
  }
  const openTask = tasks.find((t) => t.id === openId)
  const snoozeTask = tasks.find((t) => t.id === snooze?.id)
  const onTodayView = selected === TODAY && month.getTime() === firstOfMonth(TODAY).getTime()
  const phoneTabs = (className: string) => (
    <div className={`${className} fseg`} role="tablist" aria-label="View">
      <button role="tab" className={phoneView === 'day' ? 'on' : undefined} onClick={() => setPhoneView('day')}>
        Day
      </button>
      <button role="tab" className={phoneView === 'tasks' ? 'on' : undefined} onClick={() => setPhoneView('tasks')}>
        Tasks
      </button>
    </div>
  )

  return (
    <>
      <div className={`app${collapsed ? ' nc' : ''}${phoneView === 'tasks' ? ' mt' : ''}`}>
        <Sidebar onCollapse={() => setCollapsed(!collapsed)} />

        <section className="main">
          <MonthCalendar
            month={month}
            selected={selected}
            tasks={tasks}
            onSelect={goTo}
            onMonth={(step) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1))}
          />
          <div className="ag">
            <div className="agh">
              <div className="aghl">{phoneTabs('mvw')}</div>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <button className="tdy" disabled={onTodayView} onClick={() => goTo(TODAY)}>
                  Today
                </button>
                <button className="ar" aria-label="Previous day" onClick={() => goTo(addDays(selected, -1))}>
                  ‹
                </button>
                <button className="ar" aria-label="Next day" onClick={() => goTo(addDays(selected, 1))}>
                  ›
                </button>
              </div>
            </div>
            <Agenda day={selected} tasks={tasks} actions={actions} />
            <div className="tlm">
              <div className="tkr tkm">
                {phoneTabs('mvs')}
                <TaskFilter tasks={tasks} filter={filter} onFilter={setFilter} />
              </div>
              <TaskList tasks={tasks} filter={filter} actions={actions} />
            </div>
            <AddTaskBar
              onAdd={(t) => {
                setTasks((list) => [...list, { ...t, id: `new-${nextId.current++}`, due: selected }])
                showToast('Added')
              }}
              onError={showToast}
            />
          </div>
        </section>

        <aside className="rt">
          <ActivityYear />
          <div className="tkr">
            <h4>Tasks</h4>
            <TaskFilter tasks={tasks} filter={filter} onFilter={setFilter} />
          </div>
          <TaskList tasks={tasks} filter={filter} actions={actions} />
        </aside>
      </div>

      {openTask && (
        <TaskDialog
          task={openTask}
          onClose={closeDialog}
          onSnooze={(anchor) => setSnooze(snooze ? null : { id: openTask.id, anchor, inRow: false })}
        />
      )}
      {snooze && snoozeTask && (
        <Popover anchor={snooze.anchor} onClose={closeSnooze}>
          <SnoozeMenu task={snoozeTask} onPick={(day) => moveTo(snoozeTask, day)} />
        </Popover>
      )}
      {toast && (
        <div className="toast" role="status" style={{ display: 'block' }}>
          {toast.text}
          {toast.undo && <b onClick={toast.undo}>Undo</b>}
        </div>
      )}
    </>
  )
}
