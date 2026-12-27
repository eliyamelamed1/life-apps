// Widget taps run here, in the background. The app never opens.
import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"
import { getOv, setOv, setDone, getUI, setUI, keepCache, halfCache, hideTicked, getFold, loadTasks, loadEvents, addDays, tickDone, tidyDone, touchDone, donePage, DONE_KEY, getWant, setWant, withTimeout } from "./lib"
import { monthGrid } from "./home_lib"
import type { Group } from "./home_lib"
import { select, setTab, reset, random, toggleFav, rate, isBasic, Tab, lookKey } from "./styler_lib"
import { getSt, setSt, scorer } from "./styler_store"

export const ToggleTask = AppIntentManager.register({
  name: "ToggleTask", protocol: AppIntentProtocol.AppIntent,
  perform: async ({ id, done, t }: { id: string; done: boolean; t?: any }) => {
    const at = Date.now(), ov = getOv(); ov[id] = { done, at, t }; setOv(ov)   // show the tick right away
    setWant(id, done, at) // last tap's wish; redraws never prune it
    keepCache()
    const { done: _, ...task } = t ?? {}; if (donePage()) touchDone(); tickDone(id, done, task)
    Widget.reloadAll() // the ticked task keeps its place, with Undo on it; the widget redraws by itself when that time is over (NEXT_HIDE)
    const saved = (f: (l: any[]) => any[]) => Storage.set("tasks", f((Storage.get<any[]>("tasks") ?? []).filter(x => x.id !== id)))
    try {
      for (let v = done; ;) { // tapped again meanwhile with the other value: go on until Notion holds the last tap
        await withTimeout(setDone(id, v, task.st), 10e3)
        const w = getWant(id); if (!w || w.done === v) break; v = w.done }
      // Notion has it: the saved list follows, so an old state can't come back when the phone is offline later
      const now = getWant(id)?.done ?? done
      saved(l => now || !task.id ? l : [...l, task])
    } catch (e) { // not saved: show what Notion still has. The saved list drops a task only after Notion took it, so it knows.
      const real = !done && !(Storage.get<any[]>("tasks") ?? []).some(x => x.id === id), o = getOv(); Storage.remove("tasksAt")
      if (getWant(id)?.at === at) { setWant(id, real, Date.now()); tickDone(id, real, task) }
      if (o[id]?.at === at) { if (real) o[id] = { done: true, at: Date.now(), t }; else delete o[id]; setOv(o) } }
    Widget.reloadAll()
  }
})
// A tap on a task's name does nothing on purpose: only its box marks it, and without this the tap would open the app
export const Stay = AppIntentManager.register({
  name: "Stay", protocol: AppIntentProtocol.AppIntent,
  perform: async (_: { id: string }) => {}
})
export const SetTab = AppIntentManager.register({
  name: "SetTab", protocol: AppIntentProtocol.AppIntent,
  perform: async (tab: "today" | "next" | "all") => { setUI({ tab, page: {} }); Widget.reloadAll() }
})
export const Page = AppIntentManager.register({
  name: "Page", protocol: AppIntentProtocol.AppIntent,
  perform: async ({ key, to }: { key: string; to: number }) => { const ui = getUI(); if (key === DONE_KEY) { if (!donePage()) tidyDone(); touchDone() } setUI({ page: { ...ui.page, [key]: Math.max(0, to) } }); Widget.reloadAll() }
})
// The big Home widget starts each day's list from the top again when another day or month opens
const pagesLeft = () => Object.fromEntries(Object.entries(getUI().page).filter(([k]) => !k.startsWith("home")))
export const CalDay = AppIntentManager.register({
  name: "CalDay", protocol: AppIntentProtocol.AppIntent,
  perform: async ({ which, day }: { which: "month" | "week"; day: string }) => { // tap the picked day again = back to today
    const ui = getUI(), cur = which === "month" ? ui.calSel : ui.wkSel, v = cur === day ? null : day
    if (which === "week") setUI({ wkSel: v })
    else { const [y, m] = day.split("-").map(Number), n = new Date(); setUI({ calSel: v, calMonth: (y - n.getFullYear()) * 12 + m - 1 - n.getMonth(), page: pagesLeft() }) } // the tapped day's own month, also when the widget was drawn before midnight
    Widget.reloadAll() }
})
export const CalMonth = AppIntentManager.register({
  name: "CalMonth", protocol: AppIntentProtocol.AppIntent,
  perform: async (delta: number) => { const ui = getUI(); setUI({ calMonth: delta ? ui.calMonth + delta : 0, calSel: null, page: pagesLeft() }); // 0 = back to today
    Widget.reloadAll() }
})
export const Fold = AppIntentManager.register({ // a tap on a group's header closes or opens it. key and to: where its rows are once it is open
  name: "Fold", protocol: AppIntentProtocol.AppIntent,
  perform: async (a: { g: Group; key?: string; to?: number } | Group) => { // a picture drawn by 1.12 sends the name alone
    const { g, key, to } = typeof a === "string" ? { g: a, key: undefined, to: 0 } : a, f = { ...getFold() }, open = !!f[g]; if (open) delete f[g]; else f[g] = 1
    Storage.set("fold", f); setUI({ page: { ...pagesLeft(), ...(open && key && to ? { [key]: to } : {}) } }); Widget.reloadAll() }
})
export const Refresh = AppIntentManager.register({ // ↻: ticked tasks leave the list at once, then Notion and Google are read again
  name: "Refresh", protocol: AppIntentProtocol.AppIntent,
  perform: async () => {
    hideTicked(); tidyDone(); keepCache(); setUI({ page: pagesLeft() }); Widget.reloadAll()
    halfCache() // if iOS stops this halfway, the next redraw reads again (tasks and events)
    const { first, days } = monthGrid(getUI().calMonth)
    const [t] = await Promise.all([loadTasks(true, addDays(first, days - 1)), loadEvents(first, Math.max(days, 45), true).catch(() => {})])
    if (t.stale) Storage.remove("tasksAt") // so the widget says that Notion can't be reached
    Widget.reloadAll()
  }
})

// ---------------- STYLER ----------------
const styler = (f: (st: ReturnType<typeof getSt>) => ReturnType<typeof getSt>) => { setSt(f(getSt())); Widget.reloadAll() }
export const StylerTap = AppIntentManager.register({
  name: "StylerTap", protocol: AppIntentProtocol.AppIntent,
  perform: async ({ tab, id }: { tab: Tab; id: string }) => styler(st => select(st, tab, id))
})
export const StylerTab = AppIntentManager.register({
  name: "StylerTab", protocol: AppIntentProtocol.AppIntent,
  perform: async (tab: Tab) => styler(st => setTab(st, tab))
})
export const StylerReset = AppIntentManager.register({
  name: "StylerReset", protocol: AppIntentProtocol.AppIntent,
  perform: async () => styler(reset)
})
export const StylerRandom = AppIntentManager.register({
  name: "StylerRandom", protocol: AppIntentProtocol.AppIntent,
  perform: async () => styler(st => random(st, Math.random, scorer(st)))
})
export const StylerFav = AppIntentManager.register({
  name: "StylerFav", protocol: AppIntentProtocol.AppIntent,
  perform: async () => styler(st => isBasic(st.look) ? st : toggleFav(st))
})
export const StylerRate = AppIntentManager.register({ // 👎 also swaps to a new look, as in the dashboard
  name: "StylerRate", protocol: AppIntentProtocol.AppIntent,
  perform: async (v: 1 | -1) => styler(st => {
    if (isBasic(st.look)) return st
    const r = rate(st, v)
    return v < 0 && r.pref.no[lookKey(st.look)] ? random(r, Math.random, scorer(r)) : r
  })
})
