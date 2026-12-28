

var KEY = 'ld.finPlans1'

function rd() {
  try {
    var o = JSON.parse(localStorage.getItem(KEY) || 'null')
    return o && typeof o === 'object' && o.items && typeof o.items === 'object' ? o : { items: {}, sh: {}, uid: null }
  } catch (e) {
    return { items: {}, sh: {}, uid: null }
  }
}
function wr(o) {
  try {
    var s = JSON.stringify(o)
    localStorage.setItem(KEY, s)
    return localStorage.getItem(KEY) === s
  } catch (e) {
    return false
  }
}
var st = null
function load() {
  if (!st) {
    st = rd()
    if (!st.sh) st.sh = {}
  }
  return st
}
function eq(a, b) {
  return JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b)
}
var NUMKEYS = ['Gross Monthly Salary', 'Monthly Investment', 'Hishtalmut Salaried Monthly', 'Hishtalmut Self-Employed Monthly', 'Money Market Monthly']
function clean(v) {
  if (v == null) return null
  if (typeof v !== 'object') return undefined
  var I = {}
  NUMKEYS.forEach(function (k) {
    if (!v.I || !(k in v.I)) return
    var n = Number(v.I[k])
    I[k] = isFinite(n) && n >= 0 && n < 1e8 ? n : 0
  })
  var num = function (x, lo, hi) {
    x = Number(x)
    return x === null || !isFinite(x) || x < lo || x > hi ? null : x
  }
  return {
    name: String(v.name || 'Plan').slice(0, 14),
    I: I,
    retR: v.retR == null ? null : num(v.retR, -0.5, 0.5),
    ry: v.ry == null ? null : num(v.ry, 2000, 2200),
    demo: !!v.demo,
    ord: num(v.ord, 0, 99) || 0,
  }
}
function snap(p, ord, isNow) {

  var I = {}
  if (!isNow)
    NUMKEYS.forEach(function (k) {
      I[k] = Number(p.I[k]) || 0
    })
  return { name: p.name, I: I, retR: p.retR == null ? null : p.retR, ry: p.ry == null ? null : p.ry, demo: !!p.demo, ord: ord }
}

export function stored() {
  var o = load(),
    out = {}
  Object.keys(o.items).forEach(function (id) {
    var it = o.items[id]
    if (it && it.v) out[id] = it.v
  })
  return out
}
export function deletedIds() {
  var o = load()
  return Object.keys(o.items).filter(function (id) {
    return o.items[id] && o.items[id].v === null
  })
}

var had = {}
export function mark(plans) {
  had = {}
  plans.forEach(function (p, i) {
    if (p.id) had[p.id] = JSON.stringify(snap(p, i, p.id === 'now'))
  })
}

export function save(plans, keepOthers) {
  var o = load(),
    now = Date.now(),
    seen = {},
    n = 0
  plans.forEach(function (p, i) {
    if (!p.id) return
    seen[p.id] = 1
    var v = snap(p, i, p.id === 'now'),
      js = JSON.stringify(v),
      it = o.items[p.id]
    if (had[p.id] === js && it) return
    had[p.id] = js
    if (!it || !eq(it.v, v)) {
      o.items[p.id] = { v: v, at: now, pd: 1 }
      n++
    }
  })
  Object.keys(o.items).forEach(function (id) {
    var it = o.items[id]
    if (!keepOthers && !seen[id] && it && it.v && had[id]) {
      delete had[id]
      o.items[id] = { v: null, at: now, pd: 1 }
      n++
    }
  })
  if (!n) return true
  var ok = wr(o)
  touch()
  return ok
}

var col = null,
  ready = false,
  flushing = false,
  again = false,
  retryT = null,
  hooks = { change: function () {}, status: function () {} }
function later(ms) {
  clearTimeout(retryT)
  retryT = setTimeout(flush, ms)
}
var tT = null
function touch() {
  clearTimeout(tT)
  tT = setTimeout(flush, 300)
}
async function flush() {
  if (!col || !ready) return
  if (flushing) {
    again = true
    return
  }
  flushing = true
  var failed = false
  try {
    do {
      again = false
      var o = load()
      var ids = Object.keys(o.items).filter(function (id) {
        return o.items[id] && o.items[id].pd
      })
      for (var i = 0; i < ids.length; i++) {
        var id = ids[i],
          it = o.items[id]
        if (!it || !it.pd) continue
        var body = { id: id, v: it.v, at: it.at },
          done = false
        for (var tr = 0; tr < 2 && !done; tr++) {
          try {
            await col.doc(id).set(body)
            done = true
          } catch (e) {
            if (!(e && e.code === 'unavailable') || tr) throw e
            await new Promise(function (r) {
              setTimeout(r, 400 + Math.random() * 600)
            })
          }
        }
        var cur = o.items[id]
        if (cur && cur.at === it.at) {
          delete cur.pd
          o.sh[id] = it.at
          wr(o)
        }
      }
    } while (again)
  } catch (e) {
    failed = true
  }
  flushing = false
  if (failed) {
    hooks.status('fail')
    later(30000)
  } else hooks.status('ok')
}
function merge(docs) {
  var o = load(),
    changed = false
  docs.forEach(function (d) {
    var data = d && d.exists !== false && d.data ? d.data() : null
    if (!data || data.id !== d.id || typeof data.at !== 'number' || !/^[A-Za-z0-9_-]{1,40}$/.test(d.id)) return
    var v = clean(data.v)
    if (v === undefined) return
    var it = o.items[d.id]
    if (it && it.at >= data.at) return
    o.items[d.id] = { v: v, at: data.at }
    o.sh[d.id] = data.at
    changed = true
  })
  if (changed) {
    wr(o)
    try {
      hooks.change()
    } catch (e) {}
  }
}
function waitClaude(ms) {
  return new Promise(function (res) {
    var t0 = Date.now()
    ;(function poll() {
      var c = window.claude
      if (c && typeof c.use === 'function') return res(c)
      if (Date.now() - t0 > ms) return res(null)
      setTimeout(poll, 200)
    })()
  })
}
var started = false
export async function start(onChange, onStatus) {
  if (onChange) hooks.change = onChange
  if (onStatus) hooks.status = onStatus
  if (started) return
  started = true
  var c = await waitClaude(10000)
  if (!c) return
  var db, user, uid
  try {
    db = await c.use('db')
    user = await c.use('user')
    uid = db && user ? await user.id() : null
  } catch (e) {
    return
  }
  if (!uid) return
  var o = load()
  if (o.uid !== uid) {

    o.uid = uid
    o.sh = {}
    Object.keys(o.items).forEach(function (id) {
      o.items[id].pd = 1
    })
    wr(o)
  }
  try {
    col = db.doc('data/users/' + uid + '/finance').collection('plans')
  } catch (e) {
    return
  }
  var sub = function () {
    try {
      col.onSnapshot(
        function (s) {
          merge(s.docs || [])
          if (!s.metadata || !s.metadata.fromCache) {
            ready = true
            flush()
          }
        },
        function (e) {
          if (e && (e.code === 'unavailable' || e.code === 'resource_exhausted')) setTimeout(sub, 30000)
        },
      )
    } catch (e) {}
  }
  sub()
  window.addEventListener('online', flush)
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') flush()
  })
}
