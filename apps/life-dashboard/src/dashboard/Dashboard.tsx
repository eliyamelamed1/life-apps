import { SyncBanner } from '../live/SyncNote'
import { useCallback, useEffect, useRef, useState } from 'react'
import { demoTasks } from '../data/demo'
import * as live from '../live/home'
import type { Task } from '../data/types'
import { addDays, longDate, TODAY, ymd } from '../lib/date'
import { ActivityYear } from './ActivityYear'
import { AddTaskBar } from './AddTaskBar'
import { Agenda } from './Agenda'
import './dashboard.css'
import '../ds/ds.css'
import { MonthCalendar } from './MonthCalendar'
import { Popover } from './Popover'
import { PhoneNav } from './PhoneNav'
import { Sidebar } from './Sidebar'
import { SnoozeMenu } from './SnoozeMenu'
import { TaskDialog } from './TaskDialog'
import { TaskFilter, TaskList, type Filter } from './TaskList'
import type { TaskActions } from './TaskRow'

const firstOfMonth = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, 1)

export function Dashboard() {
  const [localTasks, setTasks] = useState(demoTasks)
  const [doneIds] = useState<Set<string>>(new Set())
  const [localDone, setDoneToday] = useState<Task[]>([])

  useEffect(() => live.startHome(), [])
  live.useHome()
  const on = live.isLive() && live.home.tasks !== null
  const tasks = on ? live.home.tasks! : localTasks
  const doneToday = on ? live.doneToday() : localDone
  const [selected, setSelected] = useState(TODAY)
  const [month, setMonth] = useState(() => firstOfMonth(TODAY))
  const [filter, setFilter] = useState<Filter>('now')
  const [collapsed, setCollapsed] = useState(false)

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

  useEffect(() => {
    const now = new Date()
    const t = window.setTimeout(() => location.reload(), new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5).getTime() - now.getTime())
    const back = () => { if (document.visibilityState === 'visible' && ymd(new Date()) !== TODAY) location.reload() }
    document.addEventListener('visibilitychange', back)
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', back) }
  }, [])

  useEffect(() => live.fetchAround(month), [month])

  const goTo = (day: string) => {
    setSelected(day)
    setMonth(firstOfMonth(day))
  }

  const toggle = (id: string) => {
    const task = tasks.find((t) => t.id === id)
    if (!task) return
    if (on) {
      if (openId === id) setOpenId(null)
      setSnooze(null)
      const undo = () => live.setDone(task, false).then(() => showToast('Reopened'), () => showToast("Couldn't update Notion"))
      live.setDone(task, true).catch(() => showToast("Couldn't update Notion"))
      showToast('Done', undo)
      return
    }
    const at = tasks.indexOf(task)
    setTasks((list) => list.filter((t) => t.id !== id))
    setDoneToday((d) => (d.some((t) => t.id === id) ? d : [...d, task]))
    if (openId === id) setOpenId(null)
    setSnooze(null)
    showToast('Done', () => {
      setTasks((list) => (list.some((t) => t.id === id) ? list : [...list.slice(0, at), task, ...list.slice(at)]))
      setDoneToday((d) => d.filter((t) => t.id !== id))
      showToast('Reopened')
    })
  }

  const reopen = (id: string) => {
    const task = doneToday.find((t) => t.id === id)
    if (!task) return
    if (on) {
      live.setDone(task, false).then(() => showToast('Reopened'), () => showToast("Couldn't update Notion"))
      return
    }
    setDoneToday((d) => d.filter((t) => t.id !== id))
    setTasks((list) => (list.some((t) => t.id === id) ? list : [...list, task]))
    showToast('Reopened')
  }

  const moveTo = (task: Task, due: string) => {
    if (on) {
      setSnooze(null)
      setOpenId(null)
      const prev = task.due
      live.setDue(task, due).then(
        () => showToast(`Moved to ${longDate(due)}`, () => live.setDue({ ...task, due }, prev).then(() => showToast('Restored'), () => showToast("Couldn't update Notion"))),
        () => showToast("Couldn't update Notion"),
      )
      return
    }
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
  const shortDay = (d: string) => {
    const x = new Date(d + 'T12:00:00')

    if (x.getMonth() !== month.getMonth() || x.getFullYear() !== month.getFullYear())
      return x.toLocaleDateString('en-US', { month: 'short' }) + ' ' + x.getDate()
    return x.toLocaleDateString('en-US', { weekday: 'short' }) + ' ' + x.getDate()
  }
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
      <div className={`app ds${collapsed ? ' nc' : ''}${phoneView === 'tasks' ? ' mt' : ''}`}>
        <Sidebar onCollapse={() => setCollapsed(!collapsed)} />
        <PhoneNav current="home" />

        <section className="main">
          <SyncBanner />
          <MonthCalendar
            month={month}
            selected={selected}
            tasks={tasks}
            onSelect={goTo}
            onMonth={(step) => {

              const next = new Date(month.getFullYear(), month.getMonth() + step, 1)
              setMonth(next)
              setSelected(next.getTime() === firstOfMonth(TODAY).getTime() ? TODAY : ymd(next))
            }}
            extra={
              <>
                <span className="mday">{shortDay(selected)}</span>
                <button className="tdy mtdy" disabled={onTodayView} onClick={() => goTo(TODAY)}>
                  Today
                </button>
              </>
            }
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
            <Agenda day={selected} tasks={tasks} actions={actions} done={doneToday} onReopen={reopen} />
            <div className="tlm">
              <div className="tkr tkm">
                {phoneTabs('mvs')}
                <TaskFilter tasks={tasks} filter={filter} onFilter={setFilter} />
              </div>
              <TaskList tasks={tasks} filter={filter} actions={actions} />
            </div>
            <AddTaskBar
              onAdd={(t) => {
                if (on) {
                  live.addTask({ ...t, due: selected }).then(() => showToast('Added'), () => showToast("Couldn't add the task"))
                  return
                }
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
