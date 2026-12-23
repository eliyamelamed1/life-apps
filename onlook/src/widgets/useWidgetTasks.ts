import { useEffect, useRef, useState } from 'react'
import { demoTasks } from '../data/demo'
import type { Task } from '../data/types'

export type WidgetTask = Task & { done: boolean }

/** A ticked task stays for 5 seconds, so it can be tapped again to undo. Then it leaves the list. */
export function useWidgetTasks() {
  const [tasks, setTasks] = useState<WidgetTask[]>(() => demoTasks.map((t) => ({ ...t, done: false })))
  const timers = useRef(new Map<string, number>())
  useEffect(() => {
    const all = timers.current
    return () => all.forEach((id) => clearTimeout(id))
  }, [])

  const toggle = (id: string) => {
    const done = !tasks.find((t) => t.id === id)?.done
    setTasks((list) => list.map((t) => (t.id === id ? { ...t, done } : t)))
    clearTimeout(timers.current.get(id))
    if (done) {
      timers.current.set(
        id,
        window.setTimeout(() => setTasks((list) => list.filter((t) => t.id !== id)), 5000),
      )
    }
  }
  return { tasks, toggle }
}
