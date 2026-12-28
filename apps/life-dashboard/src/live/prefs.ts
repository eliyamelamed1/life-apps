
const KEYS = ['fimode', 'fiunit', 'prmg', 'tvgshow', 'tvgrp', 'tvhint', 'styler_wx', 'styler_mode', 'styler_pref', 'styler_cur', 'pr_local_log', 'pr_local_marks']
const META = 'ld.prefsAt'
const OPENED = Date.now()

const raw = { get: Storage.prototype.getItem, set: Storage.prototype.setItem }
const readMeta = (): Record<string, number> => {
  try { return JSON.parse(raw.get.call(localStorage, META) || '{}') || {} } catch { return {} }
}
const writeMeta = (m: Record<string, number>) => { try { raw.set.call(localStorage, META, JSON.stringify(m)) } catch {  } }
const enc = (k: string) => k.replace(/[^A-Za-z0-9_-]/g, (ch) => '~' + ('000' + ch.charCodeAt(0).toString(16)).slice(-4))

let col: any = null
const pending: Record<string, true> = {}
function push() {
  if (!col) return
  Object.keys(pending).forEach((k) => {
    delete pending[k]
    const at = readMeta()[k] || Date.now()
    let v: string | null = null
    try { v = raw.get.call(localStorage, k) } catch {  }
    Promise.resolve(col.doc(enc(k)).set({ k, v, at })).catch(() => { pending[k] = true })
  })
}

export function startPrefs() {

  Storage.prototype.setItem = function (k: string, v: string) {
    raw.set.call(this, k, v)
    if (this === localStorage && KEYS.includes(k)) {
      const m = readMeta()
      m[k] = Date.now()
      writeMeta(m)
      pending[k] = true
      push()
    }
  }
  const w = window as any
  const wait = (ms: number) => new Promise<any>((res) => {
    const t0 = Date.now()
    ;(function poll() {
      if (w.claude && typeof w.claude.use === 'function') return res(w.claude)
      if (Date.now() - t0 > ms) return res(null)
      setTimeout(poll, 200)
    })()
  })
  wait(10000).then(async (c) => {
    if (!c) return
    try {
      const db = await c.use('db')
      const user = await c.use('user')
      const uid = db && user ? await user.id() : null
      if (!uid) return
      col = db.doc('data/users/' + uid + '/prefs').collection('items')
      col.onSnapshot((snap: any) => {
        const m = readMeta()
        let changed = false
        ;(snap.docs || []).forEach((d: any) => {
          const x = d && d.data ? d.data() : null
          if (!x || typeof x.k !== 'string' || !KEYS.includes(x.k) || typeof x.at !== 'number' || enc(x.k) !== d.id) return
          if ((m[x.k] || 0) >= x.at) return
          let cur: string | null = null
          try { cur = raw.get.call(localStorage, x.k) } catch {  }
          m[x.k] = x.at
          if (cur === x.v) return
          try { if (x.v == null) localStorage.removeItem(x.k); else raw.set.call(localStorage, x.k, x.v) } catch {  }
          changed = true
        })
        writeMeta(m)

        KEYS.forEach((k) => { if (m[k] && !(snap.docs || []).some((d: any) => d.id === enc(k))) pending[k] = true })
        push()

        if (changed && Date.now() - OPENED < 4000 && !sessionStorage.getItem('ld.prefsReloaded')) {
          sessionStorage.setItem('ld.prefsReloaded', '1')
          location.reload()
        }
      }, () => {  })
    } catch {  }
  })
}
