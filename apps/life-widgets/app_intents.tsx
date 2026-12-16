// Widget taps run here, in the background. The app never opens.
import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"
import { getOv, setOv, setDone, getUI, setUI, clearCache, UNDO_MS, getWant, setWant, sleep, withTimeout } from "./lib"
import { select, setTab, reset, random, toggleFav, rate, isBasic, Tab, lookKey } from "./styler_lib"
import { getSt, setSt, scorer } from "./styler_store"

export const ToggleTask = AppIntentManager.register({
  name: "ToggleTask", protocol: AppIntentProtocol.AppIntent,
  perform: async ({ id, done, t }: { id: string; done: boolean; t?: any }) => {
    const at = Date.now(), ov = getOv(); ov[id] = { done, at, t }; setOv(ov)   // show the tick right away
    setWant(id, done, at) // last tap's wish; redraws never prune it
    Widget.reloadAll()
    // keep the ticked task a few seconds (tap again to undo), then redraw so it disappears; runs alongside the Notion write
    const hide = done ? sleep(UNDO_MS + 300).then(() => Widget.reloadAll()) : null
    try {
      await withTimeout(setDone(id, done), 10e3)
      const w = getWant(id) // tapped again meanwhile with the other value: make sure Notion ends on the last tap
      if (w && w.at !== at && w.done !== done) await withTimeout(setDone(id, w.done), 10e3)
    } catch (e) { const o = getOv(); if (o[id]?.at === at) { delete o[id]; setOv(o) } } // undo on failure
    Widget.reloadAll()
    if (hide) await hide
  }
})
export const SetTab = AppIntentManager.register({
  name: "SetTab", protocol: AppIntentProtocol.AppIntent,
  perform: async (tab: "today" | "next" | "all") => { setUI({ tab, page: {} }); Widget.reloadAll() }
})
export const Page = AppIntentManager.register({
  name: "Page", protocol: AppIntentProtocol.AppIntent,
  perform: async ({ key, to }: { key: string; to: number }) => { const ui = getUI(); setUI({ page: { ...ui.page, [key]: Math.max(0, to) } }); Widget.reloadAll() }
})
export const CalDay = AppIntentManager.register({
  name: "CalDay", protocol: AppIntentProtocol.AppIntent,
  perform: async ({ which, day }: { which: "month" | "week"; day: string }) => { // tap the picked day again = back to today
    const ui = getUI(), cur = which === "month" ? ui.calSel : ui.wkSel, v = cur === day ? null : day
    setUI(which === "month" ? { calSel: v } : { wkSel: v }); Widget.reloadAll() }
})
export const CalMonth = AppIntentManager.register({
  name: "CalMonth", protocol: AppIntentProtocol.AppIntent,
  perform: async (delta: number) => { const ui = getUI(); setUI({ calMonth: ui.calMonth + delta, calSel: null }); Widget.reloadAll() }
})
export const Refresh = AppIntentManager.register({ // ↻ on the widget: drop cached tasks/events so Notion + Google are read again now
  name: "Refresh", protocol: AppIntentProtocol.AppIntent,
  perform: async () => { clearCache(); Widget.reloadAll() }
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
