

var MINE = 'styler_mine',
  LCAT = { c: 'styler_lcat', C: 'styler_lcat_own' },
  LCATS = { k: 'styler_lcats', K: 'styler_lcats_own' },
  ST = 'styler_sync1'

function rd(k, d) {
  try {
    var v = JSON.parse(localStorage.getItem(k) || 'null')
    return v == null ? d : v
  } catch (e) {
    return d
  }
}
function wr(k, v) {
  try {
    var s = JSON.stringify(v)
    localStorage.setItem(k, s)
    return localStorage.getItem(k) === s
  } catch (e) {
    return false
  }
}
function isObj(o) {
  return !!o && typeof o === 'object' && !Array.isArray(o)
}
function tmpId(id) {
  return String(id).indexOf('new_') === 0
}
function eq(a, b) {
  return JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b)
}
var has = function (o, k) {
  return Object.prototype.hasOwnProperty.call(o, k)
}

export function enc(k) {
  return k.replace(/[^A-Za-z0-9_-]/g, function (ch) {
    return '~' + ('000' + ch.charCodeAt(0).toString(16)).slice(-4)
  })
}

export function flatten() {
  var m = {},
    mine = rd(MINE, {})
  ;(Array.isArray(mine.add) ? mine.add : []).forEach(function (r) {
    if (r && r.id && !tmpId(r.id)) m['a.' + r.id] = r
  })
  if (isObj(mine.fav))
    Object.keys(mine.fav).forEach(function (id) {
      m['f.' + id] = !!mine.fav[id]
    })
  if (isObj(mine.hide))
    Object.keys(mine.hide).forEach(function (id) {
      if (mine.hide[id]) m['h.' + id] = 1
    })
  Object.keys(LCAT).forEach(function (t) {
    var o = rd(LCAT[t], {})
    if (isObj(o))
      Object.keys(o).forEach(function (id) {
        if (!tmpId(id) && Array.isArray(o[id])) m[t + '.' + id] = o[id]
      })
  })
  Object.keys(LCATS).forEach(function (t) {
    var a = rd(LCATS[t], [])
    if (Array.isArray(a))
      a.forEach(function (n) {
        if (typeof n === 'string' && n) m[t + '.' + n] = 1
      })
  })
  return m
}

function keepOnly(k) {
  return k[0] === 'a' || k[0] === 'k' || k[0] === 'K'
}

function cleanV(k, v) {
  var t = k[0],
    id = k.slice(2)
  if (t === 'a') {
    if (!isObj(v) || v.id !== id || !Array.isArray(v.codes)) return undefined
    var codes = v.codes.filter(function (c) {
      return typeof c === 'string'
    })
    return {
      id: id,
      name: String(v.name || '').slice(0, 80),
      codes: codes,
      items: String(v.items || '').slice(0, 400),
      weather: String(v.weather || ''),
      photo: String(v.photo || 'Generated'),
      fav: !!v.fav,
      img: null,
      local: true,
    }
  }
  if (t === 'f') return !!v
  if (t === 'h') return v ? 1 : 0
  if (t === 'c' || t === 'C') {
    if (v == null) return null
    if (!Array.isArray(v)) return undefined
    return v
      .filter(function (x) {
        return typeof x === 'string' && x
      })
      .map(function (x) {
        return x.slice(0, 18)
      })
  }
  if (t === 'k' || t === 'K') return id && id.length <= 18 ? 1 : undefined
  return undefined
}

function combine(k, mine, theirs) {
  var t = k[0]
  if (t === 'a') return mine || theirs
  if (t === 'f') return !!(mine || theirs)
  if (t === 'h') return mine || theirs ? 1 : 0
  if (t === 'c' || t === 'C') {
    var out = (mine || []).slice()
    ;(theirs || []).forEach(function (x) {
      if (out.indexOf(x) < 0) out.push(x)
    })
    return out
  }
  return 1
}

function applyLocal(ch) {
  var keys = Object.keys(ch)
  if (!keys.length) return true
  var mine = rd(MINE, {}),
    lc = {},
    ls = {},
    ok = true
  mine = { add: Array.isArray(mine.add) ? mine.add : [], fav: isObj(mine.fav) ? mine.fav : {}, hide: isObj(mine.hide) ? mine.hide : {} }
  var touched = {}
  keys.forEach(function (k) {
    var t = k[0],
      id = k.slice(2),
      v = ch[k]
    if (t === 'a') {
      if (v && !mine.add.some(function (r) { return r && r.id === id })) mine.add.unshift(v)
      touched.m = 1
    } else if (t === 'f') {
      mine.fav[id] = !!v
      touched.m = 1
    } else if (t === 'h') {
      if (v) mine.hide[id] = 1
      else delete mine.hide[id]
      touched.m = 1
    } else if (t === 'c' || t === 'C') {
      if (!lc[t]) lc[t] = isObj(rd(LCAT[t], {})) ? rd(LCAT[t], {}) : {}
      if (v == null) delete lc[t][id]
      else lc[t][id] = v
    } else if (t === 'k' || t === 'K') {
      if (!ls[t]) ls[t] = Array.isArray(rd(LCATS[t], [])) ? rd(LCATS[t], []) : []
      if (ls[t].indexOf(id) < 0) ls[t].push(id)
    }
  })
  if (touched.m) ok = wr(MINE, mine) && ok
  Object.keys(lc).forEach(function (t) {
    ok = wr(LCAT[t], lc[t]) && ok
  })
  Object.keys(ls).forEach(function (t) {
    ok = wr(LCATS[t], ls[t]) && ok
  })
  return ok
}

var st = null
function load() {
  if (st) return st
  var o = rd(ST, {})
  st = { uid: o.uid || null, sh: isObj(o.sh) ? o.sh : {}, pd: isObj(o.pd) ? o.pd : {} }
  return st
}
function save() {
  wr(ST, st)
}

var db = null,
  col = null,
  ready = false,
  flushing = false,
  again = false,
  timer = null,
  retryT = null,
  hooks = { change: function () {}, status: function () {} },
  state = 'off'

function setState(s) {
  if (state === s) return
  state = s
  try {
    hooks.status(s)
  } catch (e) {}
}

function diff() {
  load()
  var cur = flatten(),
    all = {},
    now = Date.now()
  Object.keys(cur).forEach(function (k) { all[k] = 1 })
  Object.keys(st.sh).forEach(function (k) { all[k] = 1 })
  Object.keys(st.pd).forEach(function (k) { all[k] = 1 })
  var n = 0
  Object.keys(all).forEach(function (k) {
    var val = has(cur, k) ? cur[k] : null
    if (val === null && keepOnly(k)) return
    var base = has(st.pd, k) ? st.pd[k].v : has(st.sh, k) ? st.sh[k].v : undefined
    if (base === undefined && val === null) return
    if (!eq(val, base)) {
      st.pd[k] = { v: val, at: now }
      n++
    }
  })
  if (n) save()
  return n
}

export function touch() {
  clearTimeout(timer)
  timer = setTimeout(function () {
    diff()
    flush()
  }, 250)
}

function later(ms) {
  clearTimeout(retryT)
  retryT = setTimeout(function () {
    diff()
    flush()
  }, ms)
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
      var keys = Object.keys(load().pd)
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i],
          p = st.pd[k]
        if (!p) continue
        var body = { k: k, v: p.v, at: p.at },
          ref = col.doc(enc(k)),
          done = false
        for (var tr = 0; tr < 2 && !done; tr++) {
          try {
            await ref.set(body)
            done = true
          } catch (e) {
            if (!(e && e.code === 'unavailable') || tr) throw e
            await new Promise(function (r) {
              setTimeout(r, 400 + Math.random() * 600)
            })
          }
        }
        if (st.pd[k] && st.pd[k].at === p.at) {
          st.sh[k] = { v: p.v, at: p.at }
          delete st.pd[k]
          save()
        }
      }
    } while (again)
  } catch (e) {
    failed = true
  }
  flushing = false
  if (failed) {
    setState('fail')
    later(30000)
  } else setState(Object.keys(st.pd).length ? 'local' : 'ok')
}

function merge(docs) {
  load()
  var ch = {},
    now = Date.now(),
    dirty = false
  docs.forEach(function (d) {
    var data = d && d.exists !== false && d.data ? d.data() : null
    if (!data || typeof data.k !== 'string' || typeof data.at !== 'number' || enc(data.k) !== d.id) return
    var k = data.k
    if (!/^[afhcCkK]\./.test(k) || k.length < 3) return
    var v = cleanV(k, data.v),
      at = data.at
    if (v === undefined) return
    var sh = st.sh[k],
      pd = st.pd[k]
    if (sh && sh.at >= at) return
    if (!sh) {

      var cur = flatten()
      var mineV = pd ? pd.v : cur[k]
      if (mineV !== undefined && mineV !== null && !eq(mineV, v)) {
        var u = combine(k, mineV, v)
        if (!eq(u, mineV)) ch[k] = u
        if (!eq(u, v)) st.pd[k] = { v: u, at: Math.max(now, at + 1) }
        else delete st.pd[k]
      } else if (pd && pd.at > at && !(pd.v === null && !keepOnly(k))) {

      } else {
        delete st.pd[k]
        ch[k] = v
      }
      st.sh[k] = { v: v, at: at }
      dirty = true
      return
    }
    if (pd) {
      if (pd.at >= at) {
        st.sh[k] = { v: v, at: at }
        dirty = true
        return
      }
      delete st.pd[k]
    }
    st.sh[k] = { v: v, at: at }
    ch[k] = v
    dirty = true
  })
  var real = {}
  Object.keys(ch).forEach(function (k) {
    if (!eq(flatten()[k], ch[k]) || (ch[k] === null && !keepOnly(k))) real[k] = ch[k]
  })
  if (dirty) save()
  if (Object.keys(real).length) {
    if (!applyLocal(real)) setState('fail')
    try {
      hooks.change()
    } catch (e) {}
  }
}

function waitClaude(ms) {
  return new Promise(function (res) {
    var t0 = Date.now()
    ;(function poll() {
      var c = typeof window !== 'undefined' ? window.claude : null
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
  diff()
  var c = await waitClaude(10000)
  if (!c) return setState('off')
  var user
  try {
    db = await c.use('db')
    user = await c.use('user')
  } catch (e) {
    db = null
  }
  if (!db || !user) return setState('off')
  var uid = null
  try {
    uid = await user.id()
  } catch (e) {}
  if (!uid) return setState('off')
  load()
  if (st.uid !== uid) {

    st.uid = uid
    st.sh = {}
    save()
    diff()
  }
  try {
    col = db.doc('data/users/' + uid + '/styler').collection('items')
  } catch (e) {
    return setState('off')
  }
  setState('local')
  subscribe()
  window.addEventListener('online', function () {
    diff()
    flush()
  })
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      diff()
      flush()
    }
  })
}

function subscribe() {
  try {
    col.onSnapshot(
      function (snap) {
        merge(snap.docs || [])
        if (!snap.metadata || !snap.metadata.fromCache) {
          if (!ready) {
            ready = true
            diff()
          }
          flush()
        }
      },
      function (e) {
        if (e && (e.code === 'unavailable' || e.code === 'resource_exhausted')) setTimeout(subscribe, 30000)
        setState(Object.keys(load().pd).length ? 'fail' : 'off')
      },
    )
  } catch (e) {
    setState('off')
  }
}

export function syncState() {
  return state
}

export function _debug() {
  return { st: load(), ready: ready, state: state }
}
