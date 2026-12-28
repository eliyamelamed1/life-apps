

import { start as psStart, save as psSave, stored as psStored, deletedIds as psDel, mark as psMark } from './plansync.js'
const PAGES = {}

var GROUPS = [
  [
    'Salary',
    [
      ['Gross Monthly Salary', 'Gross / mo', '₪'],
      ['Net Monthly Salary', 'Net / mo', '₪'],
      ['Income Tax Monthly', 'Income tax / mo', '₪'],
      ['National Insurance Monthly', 'Nat. insurance / mo', '₪'],
      ['Annual Raise', 'Yearly raise', '%'],
    ],
  ],
  [
    'Portfolio',
    [
      ['Portfolio Start', 'Stocks portfolio', '₪'],
      ['Portfolio Cost Basis', 'Cost basis', '₪'],
      ['Monthly Investment', 'Invest / mo', '₪'],
    ],
  ],
  [
    'Pension',
    [
      ['Pension Start', 'Balance', '₪'],
      ['Pension Contribution Rate', 'Deposit (of gross)', '%'],
      ['Pension Real Return', 'Real return', '%'],
      ['Pension Access Age', 'Access age', ''],
    ],
  ],
  [
    'Study funds',
    [
      ['Hishtalmut Salaried Start', 'Salaried balance', '₪'],
      ['Hishtalmut Salaried Monthly', 'Salaried / mo', '₪'],
      ['Hishtalmut Tax-Free Cap', 'Tax-free cap / mo', '₪'],
      ['Hishtalmut Self-Employed Start', 'Self-employed balance', '₪'],
      ['Hishtalmut Self-Employed Monthly', 'Self-employed / mo', '₪'],
    ],
  ],
  [
    'Cash',
    [
      ['Money Market Start', 'Money market', '₪'],
      ['Money Market Monthly', 'Money market / mo', '₪'],
      ['Checking Start', 'Checking', '₪'],
    ],
  ],
  [
    'Assumptions',
    [
      ['Nominal Return', 'Yearly return', '%'],
      ['Inflation', 'Inflation', '%'],
      ['Scenario Spread', 'Scenario spread ±', '%'],
      ['Withdrawal Rate', 'Withdrawal rate', '%'],
      ['Monthly Spend in Retirement', 'Spend in retirement / mo', '₪'],
      ['Capital Gains Tax', 'Capital gains tax', '%'],
      ['Annuity Tax Rate', 'Pension tax', '%'],
      ['Annuity Factor', 'Annuity factor', ''],
      ['Start Year', 'Plan start year', ''],
      ['Start Age', 'Age at start', ''],
    ],
  ],
]
var UNIT = {},
  LABEL = {}
GROUPS.forEach(function (g) {
  g[1].forEach(function (f) {
    UNIT[f[0]] = f[2]
    LABEL[f[0]] = f[1]
  })
})
var KEY4 = [
  ['Gross Monthly Salary', 'Gross salary'],
  ['Monthly Investment', 'Invest / mo'],
  ['Portfolio Start', 'Stocks portfolio'],
  ['Monthly Spend in Retirement', 'Spend in retirement'],
]
var SCEN = [
  ['basic', 'Basic', 0],
  ['careful', 'Careful', -1],
  ['ambitious', 'Ambitious', 1],
]
var C_SRC = ['#1d5fd6', '#8fb3f0'],
  C_ACC = ['#1d5fd6', '#4f86e8', '#8fb3f0', '#c9daf5']
var ACCTS = [
  ['Portfolio', 'P', C_ACC[0]],
  ['Pension', 'N', C_ACC[1]],
  ['Study funds', 'K', C_ACC[2]],
  ['Cash', 'C', C_ACC[3]],
]
var DEBOUNCE = 800,
  MAXFREE = 70

var S
function reset() {
  S = {
    data: null,
    fetched: null,
    I: null,
    raw: {},
    stopRaw: '',
    scen: 'basic',
    until: 2045,
    stop: null,
    view: 'parts',
    selY: null,
    allOpen: false,
    editA: false,
    dd: null,
    locked: null,
    setup: false,
    hide: false,
    pinIn: '',
    pinFirst: null,
    pinMsg: '',
    pending: {},
    orig: {},
    timer: null,
    api: null,
    err: null,
    delta: null,
    root: null,
    opts: {},
    chartW: 0,
    drawing: false,
    pv: 'plan',
    grp: 'Salary',
    narrow: false,
    ptab: 'plan',
    sheet: null,
    pW: 0,
    pH: 0,
    hy: null,
  }
  if (PAGES.finance) PAGES.finance._state = S
  return S
}
reset()

var esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
  })
}
var num = function (v) {
  var x = parseFloat(v)
  return isFinite(x) ? x : 0
}
var comma = function (v) {
  return Math.round(v).toLocaleString('en-US')
}
var M = function (v) {
  var a = Math.abs(v),
    s = v < 0 ? '−' : ''
  return a >= 1e6 ? s + '₪' + (a / 1e6).toFixed(2) + 'M' : s + '₪' + comma(a)
}
var Mshort = function (v) {
  var a = Math.abs(v),
    s = v < 0 ? '−' : ''
  return s + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'k' : String(Math.round(a)))
}
var m = function (s) {
  return '<span class="fi-m">' + s + '</span>'
}
var pct = function (v) {
  return Math.round(v * 1000) / 10 + '%'
}
var showVal = function (k, v) {
  var u = UNIT[k]
  if (u === '%') return String(Math.round(num(v) * 10000) / 100)
  if (u === '₪') return comma(num(v))
  return String(num(v))
}
var parseVal = function (k, s) {
  var t = String(s).replace(/[,₪%\s]/g, '')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null
  var x = parseFloat(t)
  if (!isFinite(x)) return null
  return UNIT[k] === '%' ? Math.round(x * 1e8) / 1e10 : x
}
var fmtAge = function (fa) {
  return fa ? fa.y + 'y' + (fa.m ? ' ' + fa.m + 'm' : '') : MAXFREE + '+'
}
function asOfYear() {
  var d = S.data && S.data.asOf,
    y = d ? parseInt(String(d).slice(0, 4), 10) : NaN
  return isFinite(y) ? y : new Date().getFullYear()
}
function untilList(R) {
  var y = asOfYear(),
    end = R.S[R.S.length - 1].y,
    out = []
  for (var v = Math.ceil((y + 3) / 5) * 5; v <= Math.min(end, 2060); v += 5) out.push(v)
  ;[2070, 2080].forEach(function (v) {
    if (v <= end && out.indexOf(v) < 0) out.push(v)
  })
  if (out.indexOf(S.until) < 0) {
    out.push(S.until)
    out.sort(function (a, b) {
      return a - b
    })
  }
  return out
}

function sim(I, sc, stopAge) {
  var inf = num(I.Inflation),
    nom = num(I['Nominal Return']) + sc * num(I['Scenario Spread'])
  var r = (1 + nom) / (1 + inf) - 1,
    rp = num(I['Pension Real Return']),
    rc = 1 / (1 + inf) - 1
  var Y0 = num(I['Start Year']) || new Date().getFullYear() + 1,
    A0 = num(I['Start Age']) || 35,
    acc = num(I['Pension Access Age']) || 60
  var inv = num(I['Monthly Investment']),
    pr = num(I['Pension Contribution Rate']),
    k1m = num(I['Hishtalmut Salaried Monthly']),
    k2m = num(I['Hishtalmut Self-Employed Monthly']),
    mmm = num(I['Money Market Monthly'])
  var raise = num(I['Annual Raise']),
    gross = num(I['Gross Monthly Salary']),
    cgt = num(I['Capital Gains Tax']),
    spend = num(I['Monthly Spend in Retirement'])
  var af = num(I['Annuity Factor']) || 215,
    at = num(I['Annuity Tax Rate'])
  var P = num(I['Portfolio Start']),
    Pb = num(I['Portfolio Cost Basis']) || P,
    N = num(I['Pension Start']),
    K1 = num(I['Hishtalmut Salaried Start']),
    K2 = num(I['Hishtalmut Self-Employed Start']),
    MM = num(I['Money Market Start']),
    CA = num(I['Checking Start'])
  var tP = P,
    tN = N,
    tK = K1 + K2,
    tMM = MM,
    tCA = CA,
    D = 0,
    ann = null,
    ranOut = null,
    short = 0,
    yEnd = Y0 + Math.max(10, 95 - A0)
  var row = function (y, age, ret, dep, grow) {
    var liq = P + K1 + K2 + MM + CA,
      T = liq + N,
      tod = Math.min(T, tP + tN + tK + tMM + tCA)
    return {
      y: y,
      age: age,
      liqNet: liq - cgt * Math.max(0, P - Pb),
      P: P,
      N: N,
      K: K1 + K2,
      C: MM + CA,
      liq: liq,
      T: T,
      today: tod,
      fut: Math.max(0, T - tod),
      D: D,
      ret: ret,
      dep: dep || 0,
      grow: grow || 0,
    }
  }
  var S0 = [row(Y0, A0, false)]
  for (var i = 0; i < yEnd - Y0; i++) {
    var age = A0 + i,
      working = stopAge == null || age < stopAge,
      sal = gross * Math.pow(1 + raise, i),
      before = P + N + K1 + K2 + MM + CA,
      dep = 0
    if (age >= acc && ann === null) ann = (N / af) * 12 * (1 - at)
    if (working) {
      dep = 12 * (inv + sal * pr + k1m + k2m + mmm)
      D += dep
      P = P * (1 + r) + 12 * inv * (1 + r / 2)
      Pb += 12 * inv
      if (ann === null) N = N * (1 + rp) + 12 * sal * pr * (1 + rp / 2)
      K1 = K1 * (1 + r) + 12 * k1m * (1 + r / 2)
      K2 = K2 * (1 + r) + 12 * k2m * (1 + r / 2)
      MM += 12 * mmm
      CA *= 1 + rc
    } else {
      P *= 1 + r
      if (ann === null) N *= 1 + rp
      K1 *= 1 + r
      K2 *= 1 + r
      CA *= 1 + rc
      var need = Math.max(0, 12 * spend - (ann && ann > 0 ? ann : 0))
      var g = P > 0 ? Math.max(0, (P - Pb) / P) : 0,
        gross1 = need / (1 - cgt * g),
        a = Math.min(P, gross1)
      if (P > 0) {
        Pb -= Pb * (a / P)
      }
      P -= a
      need -= a * (1 - cgt * g)
      var t1 = Math.min(K1, need)
      K1 -= t1
      need -= t1
      var t2 = Math.min(K2, need)
      K2 -= t2
      need -= t2
      var t3 = Math.min(MM, need)
      MM -= t3
      need -= t3
      var t4 = Math.min(CA, need)
      CA -= t4
      need -= t4
      if (need > 1) {
        short += need
        if (ranOut === null) ranOut = age
      }
    }
    tP *= 1 + r
    if (ann === null) tN *= 1 + rp
    tK *= 1 + r
    tCA *= 1 + rc
    var grow = P + N + K1 + K2 + MM + CA - before - dep
    S0.push(row(Y0 + i + 1, age + 1, !working, dep, grow))
  }
  var target = (12 * spend) / (num(I['Withdrawal Rate']) || 0.03),
    hit = null
  for (var j = 0; j < S0.length; j++)
    if (S0[j].T >= target) {
      hit = S0[j]
      break
    }
  var pAt = S0.filter(function (q) {
    return q.age === acc
  })[0]
  return {
    S: S0,
    r: r,
    nom: nom,
    target: target,
    hit: hit,
    ranOut: ranOut,
    end: S0[S0.length - 1].liqNet - short,
    annMo: pAt ? (pAt.N / af) * (1 - at) : 0,
    Y0: Y0,
    A0: A0,
    acc: acc,
  }
}

var MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function faYrs(fa) {
  return Math.max(0, fa.year - fa.y0)
}
function freeAge(I, sc) {
  var R = sim(I, sc, null),
    rows = R.S,
    wr = num(I['Withdrawal Rate']) || 0.03,
    spend = num(I['Monthly Spend in Retirement'])
  var af = num(I['Annuity Factor']) || 215,
    at = num(I['Annuity Tax Rate'])
  var test = function (age, liq, N) {
    var pen = age >= R.acc - 1e-9 ? (N / af) * (1 - at) : 0,
      need = (Math.max(0, spend - pen) * 12) / wr
    return liq >= need ? { liq: liq, need: need, pen: pen } : null
  }
  var hit = function (f, t) {
    var y = Math.floor(f + 1e-9),
      mo = Math.round((f - y) * 12)
    if (mo >= 12) {
      y += 1
      mo = 0
    }

    var f2 = y + mo / 12
    return { age: y, y0: R.Y0, y: y, m: mo, f: f2, year: R.Y0 + y - R.A0, date: R.Y0 + (f2 - R.A0), mon: MONS[mo], liq: t.liq, need: t.need, pen: t.pen }
  }
  var t0 = test(rows[0].age, rows[0].liqNet, rows[0].N)
  if (t0) return hit(rows[0].age, t0)
  for (var j = 1; j < rows.length; j++) {
    var a = rows[j - 1],
      b = rows[j]
    for (var k = 1; k <= 12; k++) {
      var u = k / 12,
        age = a.age + u
      if (age > MAXFREE + 1e-9) return null
      var t = test(age, a.liqNet + (b.liqNet - a.liqNet) * u, a.N + (b.N - a.N) * u)
      if (t) return hit(age, t)
    }
  }
  return null
}
function monthlyIn(I) {
  return (
    num(I['Monthly Investment']) +
    num(I['Gross Monthly Salary']) * num(I['Pension Contribution Rate']) +
    num(I['Hishtalmut Salaried Monthly']) +
    num(I['Hishtalmut Self-Employed Monthly']) +
    num(I['Money Market Monthly'])
  )
}
var scNum = function () {
  return SCEN.filter(function (s) {
    return s[0] === S.scen
  })[0][2]
}
var scLabel = function () {
  return SCEN.filter(function (s) {
    return s[0] === S.scen
  })[0][1]
}

function queue(k, v) {
  S.pending[k] = v
  clearTimeout(S.timer)
  S.timer = setTimeout(flush, DEBOUNCE)
}
function flush() {
  var st = S
  clearTimeout(st.timer)
  st.timer = null
  var p = st.pending,
    o = st.orig
  st.pending = {}
  st.orig = {}
  var keys = Object.keys(p)
  if (!keys.length || !st.api) return Promise.resolve()
  return Promise.resolve()
    .then(function () {
      return st.api.write('updateInputs', p)
    })
    .then(
      function () {
        if (
          st === S &&
          st.err &&
          keys.some(function (k) {
            return st.err.keys.indexOf(k) >= 0
          })
        ) {
          st.err = null
          if (st.root) draw(st.root)
        }
      },
      function () {
        if (st !== S) return
        keys.forEach(function (k) {
          if (st.I[k] === p[k]) {
            st.I[k] = o[k]
            delete st.raw[k]
          }
        })
        st.err = { keys: keys, vals: p }
        if (st.root) draw(st.root)
      },
    )
}

var ls = function (k, v) {
  try {
    if (v === undefined) return window.localStorage.getItem(k)
    window.localStorage.setItem(k, v)
    return true
  } catch (e) {
    return null
  }
}
var pinGet = function () {
  return ls('ld.finPin')
}
var lockedStored = function () {
  var f = ls('ld.finLocked')
  return f === '1' ? true : f === '0' ? false : !!pinGet()
}
var pinHash = function (p) {
  var salt = 'life-dashboard|fin|'
  if (window.crypto && window.crypto.subtle && window.TextEncoder)
    return window.crypto.subtle.digest('SHA-256', new window.TextEncoder().encode(salt + p)).then(function (b) {
      return (
        'sha256:' +
        Array.prototype.map
          .call(new Uint8Array(b), function (x) {
            return ('0' + x.toString(16)).slice(-2)
          })
          .join('')
      )
    })
  var h = 5381
  for (var i = 0; i < (salt + p).length; i++) h = ((h << 5) + h + (salt + p).charCodeAt(i)) | 0
  return Promise.resolve('djb2:' + h)
}
function setLocked(v) {
  S.locked = v
  ls('ld.finLocked', v ? '1' : '0')
}
function pinGo(root) {
  var p = (S.pinIn || '').trim().replace(/\s+/g, ' ').toLowerCase(),
    stored = pinGet(),
    done = function () {
      S.pinIn = ''
      draw(root)
    }
  if (p.length < 4) {
    S.pinMsg = 'Use at least 4 characters.'
    return Promise.resolve(done())
  }
  if (stored && !S.setup)
    return pinHash(p).then(function (h) {
      if (h === stored) {
        setLocked(false)
        S.pinMsg = ''
      } else S.pinMsg = 'Wrong code.'
      done()
    })
  if (!S.pinFirst) {
    S.pinFirst = p
    S.pinMsg = ''
    return Promise.resolve(done())
  }
  if (p !== S.pinFirst) {
    S.pinFirst = null
    S.pinMsg = 'The codes didn\u2019t match. Start again.'
    return Promise.resolve(done())
  }
  return pinHash(p).then(function (h) {
    ls('ld.finPin', h)
    S.pinFirst = null
    S.setup = false
    setLocked(true)
    S.pinMsg = 'Code saved. Enter it to open Finance.'
    done()
  })
}

var PW_KEY = 'ld.finPw2', PW_ITER = 310000
var b64 = function (u8) { var t = ''; for (var i = 0; i < u8.length; i++) t += String.fromCharCode(u8[i]); return window.btoa(t) }
var unb64 = function (s2) { var t = window.atob(s2), u = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u }
function pwRec() { try { var r = JSON.parse(ls(PW_KEY) || 'null'); return r && r.h && r.s ? r : null } catch (e) { return null } }
function pwCan() { return !!(window.crypto && window.crypto.subtle && window.TextEncoder && window.crypto.getRandomValues) }
function pwDerive(pw, salt, iter) {
  var enc = new window.TextEncoder().encode(pw)
  return window.crypto.subtle.importKey('raw', enc, 'PBKDF2', false, ['deriveBits']).then(function (k) {
    return window.crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: iter }, k, 256)
  }).then(function (bits) { return b64(new Uint8Array(bits)) })
}
function pwSet(pw) {
  var salt = window.crypto.getRandomValues(new Uint8Array(16))
  return pwDerive(pw, salt, PW_ITER).then(function (h) { var ok = ls(PW_KEY, JSON.stringify({ v: 2, s: b64(salt), i: PW_ITER, h: h })); if (!ok) throw new Error('store'); return true })
}
function pwCheck(pw) {
  var r = pwRec()
  if (!r) return Promise.resolve(false)
  return pwDerive(pw, unb64(r.s), r.i || PW_ITER).then(function (h) {
    if (h.length !== r.h.length) return false
    var d = 0; for (var i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ r.h.charCodeAt(i)
    return d === 0
  })
}
function lockDown() { S.unlocked = false; S.lkMsg = ''; S.lkForgot = false; S.lkBusy = false; if (S.root && S.root.isConnected !== false) drawLock(S.root) }
if (typeof document !== 'undefined' && !window.__fiLockWired) {
  window.__fiLockWired = true
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && S.unlocked) lockDown() })
  window.addEventListener('pagehide', function () { if (S.unlocked) lockDown() })
}
function drawLock(root) {
  var setup = !pwRec()
  root.className = 'pg pg-finance fi-lockpg' + (S.lkBad ? ' fi-lkbad' : '')
  var can = pwCan()
  root.innerHTML = '<div class="fi-lk2"><form class="fi-lk2b" autocomplete="on" novalidate>' +
    '<div class="fi-lk2i" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>' +
    '<h2>' + (setup ? 'Set a password for Finance' : 'Finance is locked') + '</h2>' +
    (setup ? '<p>Asked each time you open Finance.</p>' : '') +
    '<input type="text" name="username" autocomplete="username" value="Life Dashboard Finance" class="fi-lk2u" tabindex="-1" aria-hidden="true" readonly>' +
    (can ? '<input type="password" name="password" data-lk="1" autocomplete="' + (setup ? 'new-password' : 'current-password') + '" placeholder="' + (setup ? 'New password' : 'Password') + '" aria-label="' + (setup ? 'New password' : 'Password') + '" maxlength="128" required>' +
      (setup ? '<input type="password" name="confirm" data-lk="2" autocomplete="new-password" placeholder="Same password again" aria-label="Same password again" maxlength="128" required>' : '') : '') +
    ((can ? S.lkMsg : 'This browser can\u2019t keep a password safely, so Finance stays closed here.') ? '<div class="fi-lk2m" role="alert">' + esc(can ? S.lkMsg : 'This browser can\u2019t keep a password safely, so Finance stays closed here.') + '</div>' : '') +
    (can ? '<button type="submit" class="fi-lk2go"' + (S.lkBusy ? ' disabled' : '') + '>' + (S.lkBusy ? 'Checking\u2026' : setup ? 'Save and open' : 'Open') + '</button>' : '') +
    (!setup && can ? (S.lkForgot ? '<p class="fi-lk2f">Ask Claude to reset it. Your numbers stay.</p>' : '<button type="button" class="fi-lk2fb" data-lkf="1">Forgot it?</button>') : '') +
    '</form></div>'
  var f = root.querySelector('form'), a = root.querySelector('[data-lk="1"]')
  if (a && !S.lkBusy) { try { a.focus({ preventScroll: true }) } catch (e) { a.focus() } }
  var bad = S.lkBad; S.lkBad = false
  root.querySelectorAll('[data-lk]').forEach(function (inp) { inp.addEventListener('input', function () { root.classList.remove('fi-lkbad') }) })
  var a2 = root.querySelector('[data-lk="2"]')
  if (a && a2) a.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); a2.focus() } })
  void bad
  var fb = root.querySelector('[data-lkf]')
  if (fb) fb.addEventListener('click', function () { S.lkForgot = true; drawLock(root) })
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault()
    if (S.lkBusy) return
    var p1 = (root.querySelector('[data-lk="1"]') || {}).value || '', p2 = (root.querySelector('[data-lk="2"]') || {}).value
    if (setup) {
      if (p1.length < 6) { S.lkMsg = 'Use at least 6 characters'; return drawLock(root) }
      if (p1 !== p2) { S.lkMsg = 'Passwords don\u2019t match'; S.lkBad = true; return drawLock(root) }
      S.lkBusy = true; S.lkMsg = ''; drawLock(root)
      pwSet(p1).then(function () { S.lkBusy = false; S.unlocked = true; S.lkMsg = ''; draw(root) }, function () { S.lkBusy = false; S.lkMsg = 'Couldn\u2019t save it in this browser.'; drawLock(root) })
      return
    }
    if (!p1) { S.lkMsg = 'Type your password.'; return drawLock(root) }
    S.lkBusy = true; S.lkMsg = ''; drawLock(root)
    pwCheck(p1).then(function (ok) {
      S.lkBusy = false
      if (ok) { S.unlocked = true; S.lkMsg = ''; S.lkForgot = false; draw(root) } else { S.lkMsg = 'Wrong password'; S.lkBad = true; drawLock(root) }
    }, function () { S.lkBusy = false; S.lkMsg = 'Couldn\u2019t check it. Try again.'; drawLock(root) })
  })
}

function field(k, lbl, cls) {
  var u = UNIT[k],
    v = Object.prototype.hasOwnProperty.call(S.raw, k) ? S.raw[k] : showVal(k, S.I[k])
  return (
    '<label class="fi-fld' +
    (cls ? ' ' + cls : '') +
    '"><span class="fi-fl">' +
    esc(lbl || LABEL[k]) +
    '</span><span class="fi-iw">' +
    (u === '₪' ? '<i>₪</i>' : '') +
    '<input data-k="' +
    esc(k) +
    '" inputmode="decimal" autocomplete="off" value="' +
    esc(v) +
    '" aria-label="' +
    esc(LABEL[k]) +
    '">' +
    (u === '%' ? '<i>%</i>' : '') +
    '</span></label>'
  )
}

function groupsHtml(names, pick, skip) {
  return GROUPS.filter(function (g) {
    return !names || names.indexOf(g[0]) >= 0
  })
    .map(function (g) {
      var fs = g[1].filter(function (f) {
        return !skip || skip.indexOf(f[0]) < 0
      })
      if (!fs.length) return ''
      return (
        '<div class="fi-grp' +
        (pick && pick !== g[0] ? ' fi-off' : '') +
        '" data-grp="' +
        esc(g[0]) +
        '"><h4>' +
        esc(g[0]) +
        '</h4>' +
        fs
          .map(function (f) {
            return field(f[0])
          })
          .join('') +
        '</div>'
      )
    })
    .join('')
}

function inPanel(names, skip, cls) {
  if (names.indexOf(S.grp) < 0) S.grp = names[0]
  return (
    '<div class="fi-sh fi-insh"><h3>' +
    (skip ? 'More inputs' : 'Inputs') +
    '</h3><span class="fi-shc">' +
    dd(
      'grp',
      S.grp,
      names.map(function (n) {
        return [n, n]
      }),
      S.grp,
    ) +
    '</span></div>' +
    '<div class="fi-ing' +
    (cls ? ' ' + cls : '') +
    '">' +
    groupsHtml(names, S.grp, skip) +
    '</div>'
  )
}
var GN = GROUPS.map(function (g) {
    return g[0]
  }),
  GN5 = GN.filter(function (n) {
    return n !== 'Assumptions'
  })
function seg(attr, items, cur) {
  return (
    '<span class="fi-seg" role="group">' +
    items
      .map(function (it) {
        return (
          '<button type="button" ' +
          attr +
          '="' +
          it[0] +
          '" class="' +
          (it[0] === cur ? 'fi-on' : '') +
          '" aria-pressed="' +
          (it[0] === cur) +
          '">' +
          esc(it[1]) +
          '</button>'
        )
      })
      .join('') +
    '</span>'
  )
}
function dd(id, label, items, cur) {
  var open = S.dd === id
  return (
    '<span class="fi-ddw"><button type="button" class="fi-dd" data-dd="' +
    id +
    '" aria-haspopup="listbox" aria-expanded="' +
    open +
    '">' +
    esc(label) +
    '<span class="fi-car">▾</span></button>' +
    (open
      ? '<div class="fi-ddm" role="listbox">' +
        items
          .map(function (it) {
            var on = String(it[0]) === String(cur)
            return (
              '<button type="button" role="option" class="fi-ddi' +
              (on ? ' fi-on' : '') +
              '" aria-selected="' +
              on +
              '" data-ddv="' +
              id +
              '" data-v="' +
              esc(it[0]) +
              '">' +
              esc(it[1]) +
              '</button>'
            )
          })
          .join('') +
        '</div>'
      : '') +
    '</span>'
  )
}
function ago(iso) {
  var t = Date.parse(iso)
  if (!isFinite(t)) return ''
  var mn = Math.max(0, Math.round((Date.now() - t) / 60000))
  return mn < 1 ? 'just now' : mn < 60 ? mn + ' min ago' : mn < 1440 ? Math.round(mn / 60) + ' h ago' : Math.round(mn / 1440) + ' d ago'
}
function selYear(R) {
  var y = S.selY
  if (!y || y < R.Y0 || y > S.until) y = Math.min(S.until, R.S[R.S.length - 1].y)
  return y
}
function rowAt(R, y) {
  return (
    R.S.filter(function (z) {
      return z.y === y
    })[0] || R.S[R.S.length - 1]
  )
}

function compute() {
  var I = S.I,
    sc = scNum()
  if (/[XYZ]/.test(PL())) {

    var fa0 = S.ry == null && /[YZ]/.test(PL()) ? freeAge(I, sc) : null, ryE = S.ry != null ? S.ry : fa0 ? fa0.year : null
    S.stop = ryE != null ? (num(I['Start Age']) || 35) + (ryE - (num(I['Start Year']) || 2027)) : null
  }
  var R = sim(I, sc, S.stop),
    RC = sim(I, -1, S.stop),
    RA = sim(I, 1, S.stop)
  var fa = freeAge(I, sc)
  return { I: I, sc: sc, R: R, RC: RC, RA: RA, fa: fa, faC: freeAge(I, -1), faA: freeAge(I, 1), uq: rowAt(R, S.until) }
}
function metric(c) {
  return { f: c.fa ? c.fa.f : null, by: c.uq.T }
}

function chartWidth(root) {
  var rw = root.clientWidth || 0,
    w = rw ? (rw <= 640 ? rw - 24 : rw - 44 - (S.opts.f1 === 'B' ? 242 : 272)) : 0
  return Math.max(280, Math.round(w || 600))
}
function fitChart(root, c) {
  var el = root.querySelector('.fi-chw'),
    w = el && el.clientWidth
  if (w && Math.abs(w - S.chartW) > 4) {
    S.chartW = Math.max(280, Math.round(w))
    var r = root.querySelector('[data-out="chart"]')
    if (r) r.innerHTML = chartHtml(c || compute())
  }
}
function chartHtml(c) {
  var R = c.R,
    RC = c.RC,
    RA = c.RA,
    W = S.chartW || 600,
    H = W < 500 ? 170 : 220,
    L = 44,
    RR = W - 8,
    T = 10,
    B = H - 24
  var hist = (S.data.history || []).filter(function (h) {
    return h.year < R.Y0
  })
  var x0 = hist.length ? hist[0].year : R.Y0,
    x1 = S.until,
    rows = R.S.filter(function (q) {
      return q.y <= x1
    })
  var X = function (y) {
    return L + ((y - x0) / Math.max(1, x1 - x0)) * (RR - L)
  }
  var top = Math.max(
    R.target * 1.06,
    Math.max.apply(
      null,
      rows.map(function (q) {
        return q.T
      }),
    ),
  )
  if (S.view === 'total')
    top = Math.max(
      top,
      Math.max.apply(
        null,
        RA.S.filter(function (q) {
          return q.y <= x1
        }).map(function (q) {
          return q.T
        }),
      ),
    )
  var st = (function (v) {
      var p = Math.pow(10, Math.floor(Math.log10(v / 4))),
        k = v / 4 / p
      return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 5 ? 5 : 10) * p
    })(top),
    mx = Math.ceil(top / st) * st
  var Y = function (v) {
    return B - (Math.max(0, Math.min(v, mx)) / mx) * (B - T)
  }
  var path = function (pts) {
    return pts
      .map(function (p, i) {
        return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)
      })
      .join('')
  }
  var area = function (lo, hi, col, name) {
    var up = rows.map(function (q, i) {
        return [X(q.y), Y(hi[i])]
      }),
      dn = rows
        .map(function (q, i) {
          return [X(q.y), Y(lo[i])]
        })
        .reverse()
    return '<path d="' + path(up.concat(dn)) + 'Z" fill="' + col + '" class="fi-ar" data-layer="' + esc(name) + '"/>'
  }
  var o = [
    '<svg class="fi-ch" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Capital by year">',
  ]
  for (var v = 0; v <= mx + 1; v += st)
    o.push(
      '<line x1="' +
        L +
        '" x2="' +
        RR +
        '" y1="' +
        Y(v).toFixed(1) +
        '" y2="' +
        Y(v).toFixed(1) +
        '" class="fi-gl"/><text x="' +
        (L - 6) +
        '" y="' +
        (Y(v) + 4).toFixed(1) +
        '" class="fi-ax" text-anchor="end">' +
        (v ? '₪' + Mshort(v) : '0') +
        '</text>',
    )
  var retRow = rows.filter(function (q) {
    return q.ret
  })[0]
  if (retRow)
    o.push(
      '<rect x="' +
        X(retRow.y - 1).toFixed(1) +
        '" y="' +
        T +
        '" width="' +
        (RR - X(retRow.y - 1)).toFixed(1) +
        '" height="' +
        (B - T) +
        '" class="fi-retz"/><text x="' +
        (X(retRow.y - 1) + 4).toFixed(1) +
        '" y="' +
        (T + 11) +
        '" class="fi-ax">Stop at ' +
        S.stop +
        '</text>',
    )
  if (S.view === 'total') {
    ;[
      [RC, 'careful'],
      [RA, 'ambitious'],
    ].forEach(function (z) {
      var rr = z[0].S.filter(function (q) {
        return q.y <= x1
      })
      o.push(
        '<path d="' +
          path(
            rr.map(function (q) {
              return [X(q.y), Y(q.T)]
            }),
          ) +
          '" class="fi-sl" data-line="' +
          z[1] +
          '"/>',
      )
    })
    o.push(
      area(
        rows.map(function () {
          return 0
        }),
        rows.map(function (q) {
          return q.T
        }),
        '#e6effd',
        'total',
      ),
    )
  } else {
    var defs =
      S.opts.f3 === 'B'
        ? ACCTS
        : [
            ['From today', 'today', C_SRC[0]],
            ['From future deposits', 'fut', C_SRC[1]],
          ]
    var accum = rows.map(function () {
      return 0
    })
    defs.forEach(function (d) {
      var lo = accum.slice()
      accum = accum.map(function (a, i) {
        return a + Math.max(0, rows[i][d[1]])
      })
      o.push(area(lo, accum, d[2], d[0]))
    })
  }
  o.push(
    '<path d="' +
      path(
        rows.map(function (q) {
          return [X(q.y), Y(q.T)]
        }),
      ) +
      '" class="fi-tl"/>',
  )
  if (hist.length) {
    var hp = hist
      .map(function (h) {
        return [X(h.year), Y(h.total)]
      })
      .concat([[X(R.Y0), Y(R.S[0].T)]])
    o.push('<path d="' + path(hp) + '" class="fi-hist"/>')
    hist.forEach(function (h) {
      o.push(
        '<circle cx="' +
          X(h.year).toFixed(1) +
          '" cy="' +
          Y(h.total).toFixed(1) +
          '" r="2.6" class="fi-hdot"><title>' +
          h.year +
          ' actual: ' +
          esc(M(h.total)) +
          '</title></circle>',
      )
    })
  }
  o.push(
    '<line x1="' +
      L +
      '" x2="' +
      RR +
      '" y1="' +
      Y(R.target).toFixed(1) +
      '" y2="' +
      Y(R.target).toFixed(1) +
      '" class="fi-goal"/><text x="' +
      RR +
      '" y="' +
      (Y(R.target) - 4).toFixed(1) +
      '" text-anchor="end" class="fi-ax fi-gt">Goal <tspan class="fi-m">' +
      esc(M(R.target)) +
      '</tspan></text>',
  )
  if (R.hit && R.hit.y <= x1) o.push('<circle cx="' + X(R.hit.y).toFixed(1) + '" cy="' + Y(R.hit.T).toFixed(1) + '" r="4" class="fi-hit"/>')
  var sel = selYear(R)
  o.push('<line x1="' + X(sel).toFixed(1) + '" x2="' + X(sel).toFixed(1) + '" y1="' + T + '" y2="' + B + '" class="fi-sel"/>')
  var span = x1 - x0,
    every = span <= 12 ? 2 : span <= 25 ? 5 : 10
  if (W < 460) every *= 2
  for (var y = x0; y <= x1; y++)
    if ((y - x0) % every === 0 || y === x1)
      o.push(
        '<text x="' +
          X(y).toFixed(1) +
          '" y="' +
          (B + 16) +
          '" text-anchor="middle" class="fi-ax' +
          (y === sel ? ' fi-axon' : '') +
          '">\u2019' +
          String(y).slice(2) +
          '</text>',
      )
  var cw = (RR - L) / Math.max(1, span)
  rows.forEach(function (q) {
    o.push(
      '<rect class="fi-hitr" data-yr="' +
        q.y +
        '" x="' +
        (X(q.y) - cw / 2).toFixed(1) +
        '" y="' +
        T +
        '" width="' +
        cw.toFixed(1) +
        '" height="' +
        (B - T + 20) +
        '"><title>' +
        q.y +
        ' · age ' +
        q.age +
        '</title></rect>',
    )
  })
  o.push('</svg>')
  var leg =
    S.view === 'total'
      ? '<span><i class="fi-ln"></i>' + esc(scLabel()) + '</span><span><i class="fi-ln fi-lnd"></i>Careful / Ambitious</span>'
      : (S.opts.f3 === 'B'
          ? ACCTS.map(function (a) {
              return [a[0], a[2]]
            })
          : [
              ['From today', C_SRC[0]],
              ['From future deposits', C_SRC[1]],
            ]
        )
          .map(function (l) {
            return '<span><i style="background:' + l[1] + '"></i>' + l[0] + '</span>'
          })
          .join('')
  if (hist.length) leg += '<span><i class="fi-ln fi-lnh"></i>Actual</span>'
  return (
    stopCheck(c) +
    '<div class="fi-chw">' +
    o.join('').replace(/<(line|path|circle|rect)\b([^>]*?)\/>/g, '<$1$2></$1>') +
    '</div><div class="fi-leg">' +
    leg +
    '</div>' +
    (S.opts.f3 === 'B' ? acctTable(c) : projRow(c))
  )
}

function stopCheck(c) {
  if (S.stop == null) return ''
  var R = c.R,
    ok = R.ranOut == null,
    early = c.fa ? S.stop < c.fa.f - 1e-9 : true
  return (
    '<div class="fi-chk" data-check="' +
    (ok ? 'ok' : 'out') +
    '">Stop at ' +
    S.stop +
    ': <b class="' +
    (ok ? 'fi-okc' : 'fi-badc') +
    '">' +
    (ok ? 'Lasts past 95 \u2713' : 'Runs out at age ' + R.ranOut) +
    '</b>' +
    (early
      ? ' <span class="fi-mut" data-early="1">· before your ' +
        pct(num(S.I['Withdrawal Rate'])) +
        ' rule (free at ' +
        fmtAge(c.fa) +
        ')</span>'
      : '') +
    '</div>'
  )
}
function projPoints(R) {
  var pts = [],
    n = 6
  for (var k = 0; k < n; k++) {
    var yy = Math.round(R.Y0 + ((S.until - R.Y0) * k) / (n - 1))
    if (pts.indexOf(yy) < 0) pts.push(yy)
  }
  return pts
}
function projRow(c) {
  var R = c.R
  return (
    '<div class="fi-pb"><span class="fi-pbl">Projected balance</span>' +
    projPoints(R)
      .map(function (y) {
        var q = rowAt(R, y)
        return '<span class="fi-pbv"><b>' + m(Mshort(q.T)) + '</b><em>' + q.y + '</em></span>'
      })
      .join('') +
    '</div>'
  )
}

function acctTable(c) {
  var R = c.R,
    sel = selYear(R),
    ys = projPoints(R)
  if (ys.indexOf(sel) < 0) {
    ys.push(sel)
    ys.sort(function (a, b) {
      return a - b
    })
  }
  var cols = ys.map(function (y) {
    return rowAt(R, y)
  })
  var th =
    '<tr><th>Account</th>' +
    cols
      .map(function (q) {
        return '<th class="' + (q.y === sel ? 'fi-csel' : '') + '">' + q.y + '<em>age ' + q.age + '</em></th>'
      })
      .join('') +
    '</tr>'
  var rows = ACCTS.map(function (a) {
    var note =
      a[1] === 'N'
        ? 'locked until ' + R.acc
        : a[1] === 'P'
          ? 'after-tax ' +
            m(Mshort(rowAt(R, sel).P - num(S.I['Capital Gains Tax']) * Math.max(0, rowAt(R, sel).P - num(S.I['Portfolio Cost Basis']))))
          : ''
    return (
      '<tr data-acct="' +
      esc(a[0]) +
      '"><td><i style="background:' +
      a[2] +
      '"></i>' +
      a[0] +
      (note ? '<em>' + note + '</em>' : '') +
      '</td>' +
      cols
        .map(function (q) {
          return '<td class="' + (q.y === sel ? 'fi-csel' : '') + '">' + m(Mshort(q[a[1]])) + '</td>'
        })
        .join('') +
      '</tr>'
    )
  }).join('')
  var tot =
    '<tr class="fi-tot"><td>Total</td>' +
    cols
      .map(function (q) {
        return '<td class="' + (q.y === sel ? 'fi-csel' : '') + '">' + m(Mshort(q.T)) + '</td>'
      })
      .join('') +
    '</tr>'
  return (
    '<div class="fi-atw"><table class="fi-at" data-split="acct"><thead>' + th + '</thead><tbody>' + rows + tot + '</tbody></table></div>'
  )
}

function splitHtml(c) {
  if (S.opts.f3 === 'B') return ''
  var R = c.R,
    y = selYear(R),
    q = rowAt(R, y),
    t0 = R.S[0]
  var items = [
    ['From today', q.today, C_SRC[0], 'today\u2019s ' + M(t0.T) + ' + growth'],
    ['From future deposits', q.fut, C_SRC[1], M(q.D) + ' deposited + growth'],
  ]
  return (
    '<div class="fi-split" data-split="src"><div class="fi-sph">' +
    y +
    ' · age ' +
    q.age +
    ' <span class="fi-mut">· ' +
    m(M(q.T)) +
    ' total</span></div><div class="fi-spr">' +
    items
      .map(function (it) {
        return (
          '<div class="fi-spi"><i style="background:' +
          it[2] +
          '"></i><span class="fi-spl">' +
          it[0] +
          '<em>' +
          m(esc(it[3])) +
          '</em></span><b>' +
          m(M(it[1])) +
          '</b></div>'
        )
      })
      .join('') +
    '</div></div>'
  )
}

function chip(c) {
  var b = S.delta
  if (!b) return ''
  if (S.opts.f2 === 'B' || S.narrow) {

    if (b.f == null || !c.fa) return ''
    if (/[UVWXYZ]/.test(PL())) {

      var dy = Math.floor(c.fa.f + 1e-9) - Math.floor(b.f + 1e-9)
      if (!dy) return ''
      return ' <span class="fi-chip ' + (dy < 0 ? 'fi-good' : 'fi-bad') + '" data-delta="' + dy * 12 + '">' + (dy < 0 ? '−' : '+') + Math.abs(dy) + (Math.abs(dy) === 1 ? ' year' : ' years') + '</span>'
    }
    var d = Math.round((c.fa.f - b.f) * 12)
    if (!d) return ''
    var a = Math.abs(d),
      t = a >= 12 ? Math.floor(a / 12) + 'y' + (a % 12 ? ' ' + (a % 12) + 'm' : '') : a + ' mo'
    return ' <span class="fi-chip ' + (d < 0 ? 'fi-good' : 'fi-bad') + '" data-delta="' + d + '">' + (d < 0 ? '−' : '+') + t + '</span>'
  }
  var dT = c.uq.T - b.by
  if (Math.abs(dT) < 1000) return ''
  return (
    ' <span class="fi-chip ' +
    (dT > 0 ? 'fi-good' : 'fi-bad') +
    '" data-delta="' +
    Math.round(dT) +
    '">' +
    (dT > 0 ? '+' : '−') +
    m('₪' + Mshort(Math.abs(dT))) +
    '</span>'
  )
}
var infoBtn =
  '<button type="button" class="fi-info" data-act="info" aria-label="How this is calculated" title="How this is calculated">\u24d8</button>'
function hlHtml(c) {
  var R = c.R,
    fa = c.fa
  if (S.opts.f2 === 'B')
    return (
      '<div class="fi-big" data-hl="free">' +
      (fa ? 'Free at ' + fmtAge(fa) + ' <span class="fi-yr">· ' + fa.year + '</span>' : 'Not before ' + MAXFREE) +
      chip(c) +
      infoBtn +
      '</div>'
    )
  var yearsTo = R.hit ? R.hit.y - asOfYear() : null
  return (
    '<div class="fi-kick">On the way to ' +
    m(M(R.target)) +
    '</div><div class="fi-big" data-hl="by">' +
    m(M(c.uq.T)) +
    ' by ' +
    c.uq.y +
    chip(c) +
    infoBtn +
    '</div><div class="fi-hsub">' +
    (R.hit
      ? 'Goal reached ' + R.hit.y + ' (' + (yearsTo <= 0 ? 'now' : yearsTo + ' years') + ')'
      : 'Goal not reached by ' + R.S[R.S.length - 1].y) +
    ' · free to stop at ' +
    (fa ? fmtAge(fa) + ' · ' + fa.year : MAXFREE + '+') +
    '</div>'
  )
}

function ruleText(c) {
  var I = c.I,
    fa = c.fa,
    wr = pct(num(I['Withdrawal Rate']))
  return fa
    ? 'Your ' +
        wr +
        ' rule: liquid money after ' +
        pct(num(I['Capital Gains Tax'])) +
        ' tax (' +
        m(M(fa.liq)) +
        ') \u00d7 ' +
        wr +
        ' covers ' +
        m(M(num(I['Monthly Spend in Retirement']))) +
        '/mo' +
        (fa.pen > 0 ? ' with pension ' + m(M(fa.pen)) + '/mo from ' + c.R.acc : '') +
        '.'
    : 'Your ' + wr + ' rule isn\u2019t met before ' + MAXFREE + '.'
}
function footHtml(c) {
  var I = c.I,
    R = c.R
  return (
    '<div><span class="fi-fl">Earned per month</span><b>' +
    m(M(num(I['Net Monthly Salary']))) +
    '</b><em>' +
    m(M(num(I['Gross Monthly Salary']))) +
    ' gross</em></div>' +
    '<div><span class="fi-fl">Saved per month</span><b>' +
    m(M(monthlyIn(I))) +
    '</b></div>' +
    '<div><span class="fi-fl">Investment growth</span><b>+' +
    m(M((R.S[1] ? R.S[1].grow : 0) / 12)) +
    '/mo</b></div>'
  )
}
function scenHtml(c) {
  if (S.editA) return ''
  var I = c.I,
    R = c.R,
    stopFor = S.stop != null ? S.stop : c.fa ? c.fa.age : null
  return (
    '<dl class="fi-as">' +
    '<div><dt>Free to stop at</dt><dd data-free="1">' +
    (c.fa ? fmtAge(c.fa) + ' · ' + c.fa.year : MAXFREE + '+') +
    '</dd></div>' +
    '<div><dt>Range</dt><dd>' +
    fmtAge(c.faA) +
    ' – ' +
    fmtAge(c.faC) +
    '</dd></div>' +
    '<div><dt>Yearly return</dt><dd>' +
    pct(R.nom) +
    ' <span class="fi-mut">→ ' +
    pct(R.r) +
    ' real</span></dd></div>' +
    '<div><dt>Saved per month</dt><dd>' +
    m(M(monthlyIn(I))) +
    '</dd></div>' +
    '<div><dt>Spend in retirement</dt><dd>' +
    m(M(num(I['Monthly Spend in Retirement']))) +
    '/mo</dd></div>' +
    '<div><dt>Pension from ' +
    R.acc +
    '</dt><dd>' +
    m(M(sim(I, c.sc, stopFor).annMo)) +
    '/mo <span class="fi-mut">· stop at ' +
    (stopFor != null ? stopFor : '—') +
    '</span></dd></div>' +
    '<div><dt>Goal</dt><dd>' +
    m(M(R.target)) +
    ' <span class="fi-mut">· ' +
    pct(num(I['Withdrawal Rate'])) +
    '</span></dd></div>' +
    '<div><dt>Inflation · CGT</dt><dd>' +
    pct(num(I.Inflation)) +
    ' · ' +
    pct(num(I['Capital Gains Tax'])) +
    '</dd></div></dl>'
  )
}
function totHtml(c) {
  var q = c.R.S[0]
  return (
    'Total today ' +
    m(M(q.T)) +
    ' <span class="fi-mut">(stocks ' +
    m(Mshort(q.P)) +
    ' + pension ' +
    m(Mshort(q.N)) +
    ' + study funds ' +
    m(Mshort(q.K)) +
    ' + cash ' +
    m(Mshort(q.C)) +
    ')</span>'
  )
}
function errHtml() {
  if (!S.err) return ''
  return (
    '<span role="alert">Couldn\u2019t save ' +
    esc(
      S.err.keys
        .map(function (k) {
          return LABEL[k] || k
        })
        .join(', '),
    ) +
    ' to Notion — change undone.</span> <button type="button" class="fi-lnk" data-act="retry">Retry</button><button type="button" class="fi-lnk" data-act="errx" aria-label="Dismiss">×</button>'
  )
}
var REG = {
  hl: hlHtml,
  chart: chartHtml,
  split: splitHtml,
  foot: footHtml,
  scen: scenHtml,
  tot: totHtml,
  err: errHtml,
  phero: pHeroHtml,
  pbar: pBarHtml,
  pline: pLineHtml,
  pstats: pStatsHtml,
  ptl: pTlHtml,
  ptwo: pTwoHtml,
  pring: pRingHtml,
  pbars: pBarsHtml,
  pacct: pAcctHtml,
  qline: qLineHtml,
  qarea: function (c) { if (PL() === 'X' && /^[134]$/.test(S.opts.fc || '')) return qChart13(c, qUnit(), S.opts.fc); if (PL() === 'X' && S.opts.fc === '2') return qChartLook(c, qUnit(), S.opts.fc); return ryOn(c) ? qAreaYear(c, qUnit()) : (fPlans().length > 1 && /[XZ]/.test(PL())) ? qPlansChart(c, qUnit(), PL() === 'Z' ? [S.fplan, S.fcmp != null && S.fcmp !== S.fplan ? S.fcmp : (S.fplan + 1) % fPlans().length] : null) : qArea(c, /[JLMNOPQUVWXYZ]/.test(PL()) ? qUnit() : 'mo') },
  qbars2: qBars2,
  qslo: qSlideOut,
  qres: function (c) { return qRes(c) },
  qinv: function (c) { return qInvTot(c) },
  qystep: function (c) { return qYearStep(c) },
}
function soft(root) {
  if (!S.unlocked) return
  if (S.fplans) psKeep()
  var c = compute()
  Object.keys(REG).forEach(function (k) {
    var el = root.querySelector('[data-out="' + k + '"]')
    if (el) el.innerHTML = REG[k](c)
  })
  var act = document.activeElement
  Array.prototype.forEach.call(root.querySelectorAll('[data-k]'), function (el) {
    var k = el.getAttribute('data-k')
    if (el !== act && !Object.prototype.hasOwnProperty.call(S.raw, k)) el.value = showVal(k, S.I[k])
  })
}

var IC = {
  eyeoff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"></path><circle cx="12" cy="12" r="2.8"></circle><path d="M4 4l16 16"></path></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"></path><circle cx="12" cy="12" r="2.8"></circle></svg>',
}
var PTABS = [
  ['plan', 'Plan', '📈'],
  ['in', 'Inputs', '✏️'],
  ['acct', 'Accounts', '🏦'],
]
var ACCT2 = [
  ['Stocks', 'P', C_ACC[0]],
  ['Pension', 'N', C_ACC[1]],
  ['Study funds', 'K', C_ACC[2]],
  ['Cash', 'C', C_ACC[3]],
]
var phoneA = function () {
  return S.narrow
}

var STUDY_FUND_MAX = { salaried: 1571, selfEmployed: 1714 }
var PL = function () {
  return /^[A-Z]$/.test(S.opts.ph) ? S.opts.ph : 'X'
}
var lb = function (s) {
  return '<span class="fi-plb">' + s + '</span>'
}

function atAge(R, f) {
  var j = Math.max(0, Math.min(R.S.length - 1, Math.floor(f - R.A0 + 1e-9))),
    u = f - R.A0 - j,
    a = R.S[j],
    b = R.S[j + 1] || a,
    o = {}
  ;['P', 'N', 'K', 'C', 'T', 'liqNet'].forEach(function (k) {
    o[k] = a[k] + (b[k] - a[k]) * Math.max(0, u)
  })
  return o
}

function fx(c) {
  if (c.fx) return c.fx
  var R = c.R,
    I = c.I,
    wr = num(I['Withdrawal Rate']) || 0.03,
    base = (num(I['Monthly Spend in Retirement']) * 12) / wr
  var need = c.fa ? c.fa.need : base,
    liq = R.S[0].liqNet,
    p = need > 0 ? Math.max(0, Math.min(1, liq / need)) : 0
  var hist = (S.data.history || []).filter(function (h) {
    return h.year < R.Y0 && isFinite(+h.total)
  })
  var fF = c.fa ? R.Y0 + (c.fa.f - R.A0) : null
  var end = c.fa ? Math.max(R.Y0 + 1, c.fa.year) : Math.max(R.Y0 + 1, Math.min(S.until, R.S[R.S.length - 1].y))
  var endT = c.fa ? atAge(R, c.fa.f).T : rowAt(R, end).T
  return (c.fx = { liq: liq, need: need, base: base, p: p, hist: hist, fF: fF, end: end, endT: endT, tot: R.S[0].T })
}
var pctTxt = function (p) {
  return Math.round(p * 100) + '%'
}

function yrVal(c, y) {
  var h = fx(c).hist.filter(function (z) {
    return z.year === y
  })[0]
  return h ? { v: +h.total, act: true } : { v: rowAt(c.R, y).T, act: false }
}
function selLbl(c) {
  var y = S.hy
  if (!y) return ''
  var R = c.R,
    z = yrVal(c, y)
  return '<span class="fi-psel" data-sel="' + y + '">' + (y === R.Y0 ? 'Today' : y) + ' <b class="fi-m">' + M(z.v) + '</b></span>'
}
function pHeroHtml(c) {
  var fa = c.fa
  return (
    '<span class="fi-phn" data-hl="free">' +
    (fa ? 'Free at ' + fmtAge(fa) : 'Not before ' + MAXFREE) +
    '</span>' +
    (fa ? '<span class="fi-phy">' + fa.year + '</span>' : '') +
    chip(c) +
    infoBtn
  )
}

function pBarHtml(c) {
  var f = fx(c)
  return (
    '<div class="fi-pbr1">' +
    lb('Liquid today') +
    lb('Needed') +
    '</div>' +
    '<div class="fi-pbar" role="img" aria-label="' +
    pctTxt(f.p) +
    ' of needed"><i style="width:' +
    (f.p * 100).toFixed(1) +
    '%"></i></div>' +
    '<div class="fi-pbr2"><b class="fi-m" data-liq="1">' +
    M(f.liq) +
    '</b><span class="fi-ppct" data-pct="' +
    Math.round(f.p * 100) +
    '">' +
    pctTxt(f.p) +
    '</span><b class="fi-m" data-need="1">' +
    M(f.need) +
    '</b></div>'
  )
}
function chartHead(c) {
  return '<div class="fi-pclr">' + lb('Capital by year') + selLbl(c) + '</div>'
}

function pLineHtml(c) {
  var R = c.R,
    f = fx(c),
    W = S.pW || 360,
    H = S.pH || 200,
    T = 24,
    B = H - 22,
    L = 6,
    RR = W - 6
  var x0 = f.hist.length ? f.hist[0].year : R.Y0,
    x1 = f.fF != null ? Math.max(f.fF, R.Y0 + 1) : f.end
  var rows = R.S.filter(function (q) {
    return q.y <= x1
  })
  var X = function (y) {
    return L + ((y - x0) / Math.max(1e-9, x1 - x0)) * (RR - L)
  }
  var pts = rows.map(function (q) {
    return [X(q.y), q.T]
  })
  if (f.fF != null && f.fF > rows[rows.length - 1].y) pts.push([X(f.fF), f.endT])
  var top =
    Math.max(
      f.endT,
      Math.max.apply(
        null,
        pts.map(function (p) {
          return p[1]
        }),
      ),
      Math.max.apply(
        null,
        f.hist
          .map(function (h) {
            return +h.total
          })
          .concat([0]),
      ),
    ) * 1.08 || 1
  var Y = function (v) {
    return B - (Math.max(0, v) / top) * (B - T)
  }
  var P = pts.map(function (p) {
    return p[0].toFixed(1) + ' ' + Y(p[1]).toFixed(1)
  })
  var o = [
    '<svg class="fi-pch" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Capital by year">',
  ]
  o.push('<line class="fi-pbase" x1="' + L + '" x2="' + RR + '" y1="' + B + '" y2="' + B + '"></line>')
  o.push(
    '<path class="fi-par" d="M' +
      P.join('L') +
      'L' +
      pts[pts.length - 1][0].toFixed(1) +
      ' ' +
      B +
      'L' +
      pts[0][0].toFixed(1) +
      ' ' +
      B +
      'Z"></path>',
  )
  o.push('<path class="fi-pln" d="M' + P.join('L') + '"></path>')
  if (f.hist.length) {
    var hp = f.hist
      .map(function (h) {
        return X(h.year).toFixed(1) + ' ' + Y(+h.total).toFixed(1)
      })
      .concat([X(R.Y0).toFixed(1) + ' ' + Y(R.S[0].T).toFixed(1)])
    o.push('<path class="fi-phl" d="M' + hp.join('L') + '"></path>')
    f.hist.forEach(function (h) {
      var cx = X(h.year).toFixed(1),
        cy = Y(+h.total).toFixed(1),
        on = S.hy === h.year
      o.push(
        '<circle class="fi-phd2' +
          (on ? ' fi-on' : '') +
          '" cx="' +
          cx +
          '" cy="' +
          cy +
          '" r="' +
          (on ? 5 : 3.5) +
          '"></circle><circle class="fi-phit" data-pyr="' +
          h.year +
          '" data-kind="act" cx="' +
          cx +
          '" cy="' +
          cy +
          '" r="14"><title>' +
          h.year +
          ': ' +
          esc(M(+h.total)) +
          '</title></circle>',
      )
    })
  }
  o.push(
    '<circle class="fi-ptd" cx="' +
      X(R.Y0).toFixed(1) +
      '" cy="' +
      Y(R.S[0].T).toFixed(1) +
      '" r="4.5"></circle><circle class="fi-phit" data-pyr="' +
      R.Y0 +
      '" data-kind="now" cx="' +
      X(R.Y0).toFixed(1) +
      '" cy="' +
      Y(R.S[0].T).toFixed(1) +
      '" r="14"></circle>',
  )
  if (f.fF != null) {
    var fxp = X(f.fF),
      fyp = Y(f.endT)
    o.push(
      '<line class="fi-pfl" x1="' +
        fxp.toFixed(1) +
        '" x2="' +
        fxp.toFixed(1) +
        '" y1="' +
        fyp.toFixed(1) +
        '" y2="' +
        B +
        '"></line><circle class="fi-pfd" cx="' +
        fxp.toFixed(1) +
        '" cy="' +
        fyp.toFixed(1) +
        '" r="5.5"></circle>',
    )
    o.push(
      '<text class="fi-pvl fi-m" x="' +
        (fxp - 2).toFixed(1) +
        '" y="' +
        Math.max(13, fyp - 11).toFixed(1) +
        '" text-anchor="end">Free \u00b7 \u20aa' +
        Mshort(f.endT) +
        '</text>',
    )
  }
  var xl = [
    [L, 'start', String(x0)],
    [X(R.Y0), 'middle', 'Today'],
    [RR, 'end', String(f.fF != null ? c.fa.year : f.end)],
  ]
  xl.forEach(function (z) {
    o.push('<text class="fi-pax" x="' + z[0].toFixed(1) + '" y="' + (H - 4) + '" text-anchor="' + z[1] + '">' + z[2] + '</text>')
  })
  o.push('</svg>')
  return chartHead(c) + '<div class="fi-pchbox">' + o.join('') + '</div>'
}

function pBarsHtml(c) {
  var R = c.R,
    f = fx(c),
    W = S.pW || 360,
    H = S.pH || 150,
    T = 6,
    B = H - 22,
    L = 2,
    RR = W - 2
  var x0 = f.hist.length ? f.hist[0].year : R.Y0,
    x1 = f.end,
    n = x1 - x0 + 1,
    cw = (RR - L) / n,
    bw = Math.max(3, cw - Math.min(6, cw * 0.3))
  var ys = []
  for (var y = x0; y <= x1; y++) ys.push(y)
  var vals = ys.map(function (yy) {
    var z = yrVal(c, yy)
    if (c.fa && yy === x1) z = { v: f.endT, act: false }
    return z
  })
  var top =
    Math.max.apply(
      null,
      vals.map(function (z) {
        return z.v
      }),
    ) * 1.04 || 1
  var o = [
    '<svg class="fi-pch fi-pbch" width="' +
      W +
      '" height="' +
      H +
      '" viewBox="0 0 ' +
      W +
      ' ' +
      H +
      '" role="img" aria-label="Capital by year">',
  ]
  ys.forEach(function (yy, i) {
    var z = vals[i],
      h = Math.max(2, (z.v / top) * (B - T)),
      x = L + i * cw + (cw - bw) / 2
    var kind = z.act ? 'act' : yy === R.Y0 ? 'now' : c.fa && yy === x1 ? 'free' : 'fc'
    o.push(
      '<rect class="fi-pb-' +
        kind +
        (S.hy === yy ? ' fi-on' : '') +
        '" x="' +
        x.toFixed(1) +
        '" y="' +
        (B - h).toFixed(1) +
        '" width="' +
        bw.toFixed(1) +
        '" height="' +
        h.toFixed(1) +
        '" rx="2"></rect>' +
        '<rect class="fi-phit" data-pyr="' +
        yy +
        '" data-kind="' +
        kind +
        '" x="' +
        (L + i * cw).toFixed(1) +
        '" y="' +
        T +
        '" width="' +
        cw.toFixed(1) +
        '" height="' +
        (B - T + 22) +
        '"><title>' +
        yy +
        ': ' +
        esc(M(z.v)) +
        '</title></rect>',
    )
  })
  var cx = function (yy) {
    return L + (yy - x0) * cw + cw / 2
  }
  ;[
    [L, 'start', String(x0)],
    [cx(R.Y0), 'middle', 'Today'],
    [RR, 'end', String(x1)],
  ].forEach(function (z) {
    o.push('<text class="fi-pax" x="' + z[0].toFixed(1) + '" y="' + (H - 4) + '" text-anchor="' + z[1] + '">' + z[2] + '</text>')
  })
  o.push('</svg>')
  return chartHead(c) + '<div class="fi-pchbox">' + o.join('') + '</div>'
}

function pStatsHtml(c) {
  var R = c.R,
    f = fx(c)
  return (
    '<div class="fi-pst">' +
    lb('Total today') +
    '<b class="fi-m">' +
    M(f.tot) +
    '</b></div>' +
    '<div class="fi-pst" data-goal="1">' +
    lb('Total hits \u20aa' + Mshort(R.target)) +
    '<b>' +
    (R.hit ? R.hit.y : '\u2014') +
    '</b></div>'
  )
}

function pTlHtml(c) {
  var R = c.R,
    f = fx(c),
    rows = []
  f.hist.forEach(function (h) {
    rows.push({ y: String(h.year), v: +h.total, tag: '', k: 'act', yr: h.year })
  })
  rows.push({ y: 'Today', v: f.tot, tag: pctTxt(f.p), k: 'now', yr: R.Y0 })
  ;[0.25, 0.5, 0.75].forEach(function (q) {
    if (q <= f.p + 1e-9 || !(f.need > 0)) return
    var tgt = q * f.need
    for (var j = 1; j < R.S.length; j++) {
      var a = R.S[j - 1],
        b = R.S[j]
      if (b.liqNet >= tgt) {
        var u = (tgt - a.liqNet) / Math.max(1e-9, b.liqNet - a.liqNet),
          yf = a.y + u
        rows.push({ y: String(Math.floor(yf + 1e-9)), v: a.T + (b.T - a.T) * u, tag: pctTxt(q), k: 'fc', yr: Math.floor(yf + 1e-9) })
        break
      }
    }
  })
  if (c.fa) rows.push({ y: String(c.fa.year), v: f.endT, tag: 'Free', k: 'free', yr: c.fa.year })
  var mx =
    Math.max.apply(
      null,
      rows.map(function (r) {
        return r.v
      }),
    ) || 1
  return (
    '<div class="fi-pclr">' +
    lb('Capital by year') +
    lb('Of needed') +
    '</div><div class="fi-ptl">' +
    rows
      .map(function (r) {
        return (
          '<div class="fi-ptr fi-ptr-' +
          r.k +
          '" data-kind="' +
          r.k +
          '" data-y="' +
          r.yr +
          '"><span class="fi-pty">' +
          r.y +
          '</span><span class="fi-ptdot" aria-hidden="true"></span>' +
          '<span class="fi-ptbar"><i style="width:' +
          Math.max(1.5, (r.v / mx) * 100).toFixed(1) +
          '%"></i></span><b class="fi-ptv fi-m">\u20aa' +
          Mshort(r.v) +
          '</b><span class="fi-ptg">' +
          r.tag +
          '</span></div>'
        )
      })
      .join('') +
    '</div>'
  )
}

function pTwoHtml(c) {
  var f = fx(c)
  return (
    '<div class="fi-ptn">' +
    lb('Liquid today') +
    '<b class="fi-m" data-liq="1">' +
    M(f.liq) +
    '</b></div><div class="fi-ptn">' +
    lb('Needed') +
    '<b class="fi-m" data-need="1">' +
    M(f.need) +
    '</b></div>'
  )
}
function pRingHtml(c) {
  var f = fx(c),
    fa = c.fa,
    D = 160,
    sw = 12,
    r = (D - sw) / 2,
    C0 = 2 * Math.PI * r
  var svg =
    '<svg class="fi-pring" width="' +
    D +
    '" height="' +
    D +
    '" viewBox="0 0 ' +
    D +
    ' ' +
    D +
    '" role="img" aria-label="' +
    pctTxt(f.p) +
    ' toward freedom"><circle class="fi-prt" cx="' +
    D / 2 +
    '" cy="' +
    D / 2 +
    '" r="' +
    r +
    '" stroke-width="' +
    sw +
    '"></circle>' +
    '<circle class="fi-pra" cx="' +
    D / 2 +
    '" cy="' +
    D / 2 +
    '" r="' +
    r +
    '" stroke-width="' +
    sw +
    '" stroke-dasharray="' +
    (f.p * C0).toFixed(1) +
    ' ' +
    C0.toFixed(1) +
    '" transform="rotate(-90 ' +
    D / 2 +
    ' ' +
    D / 2 +
    ')"></circle></svg>'
  return (
    '<div class="fi-prw">' +
    svg +
    '<div class="fi-prc">' +
    lb('Free at') +
    '<span class="fi-phn" data-hl="free">' +
    (fa ? fmtAge(fa) : MAXFREE + '+') +
    '</span>' +
    (fa ? '<span class="fi-phy">' + fa.year + '</span>' : '') +
    '</div></div>' +
    '<div class="fi-prp"><b class="fi-ppct" data-pct="' +
    Math.round(f.p * 100) +
    '">' +
    pctTxt(f.p) +
    '</b>' +
    lb('toward freedom') +
    chip(c) +
    infoBtn +
    '</div>'
  )
}
function pAcctHtml(c) {
  var R = c.R,
    fa = c.fa,
    now = R.S[0],
    at = fa ? atAge(R, fa.f) : c.uq,
    lbl = fa ? 'At ' + fmtAge(fa) : String(c.uq.y)
  var line = function (name, col, a, b, cls) {
    return (
      '<div class="fi-parow' +
      (cls || '') +
      '" data-acct="' +
      esc(name) +
      '"><span class="fi-pan">' +
      (col ? '<i style="background:' + col + '"></i>' : '') +
      esc(name) +
      '</span><span class="fi-pa1">' +
      m(M(a)) +
      '</span><span class="fi-pa2">' +
      m(M(b)) +
      '</span></div>'
    )
  }
  return (
    '<div class="fi-parow fi-pahd"><span></span><span class="fi-pa1">Today</span><span class="fi-pa2">' +
    esc(lbl) +
    '</span></div>' +
    ACCT2.map(function (a) {
      return line(a[0], a[2], now[a[1]], at[a[1]])
    }).join('') +
    line('Total', '', now.T, at.T, ' fi-patot')
  )
}
function prow(k, lbl) {
  var u = UNIT[k],
    v = Object.prototype.hasOwnProperty.call(S.raw, k) ? S.raw[k] : showVal(k, S.I[k])
  return (
    '<label class="fi-prow"><span class="fi-prl">' +
    esc(lbl) +
    '</span><span class="fi-prv">' +
    (u === '₪' ? '<i>₪</i>' : '') +
    '<input data-k="' +
    esc(k) +
    '" inputmode="decimal" autocomplete="off" value="' +
    esc(v) +
    '" aria-label="' +
    esc(LABEL[k]) +
    '">' +
    (u === '%' ? '<i>%</i>' : '') +
    '</span></label>'
  )
}

function pInv(col) {
  var k = 'Monthly Investment',
    v = Object.prototype.hasOwnProperty.call(S.raw, k) ? S.raw[k] : showVal(k, S.I[k])
  return (
    '<label class="fi-pinv ' +
    (col ? 'fi-pinv-col fi-pst' : 'fi-pinv-row') +
    '">' +
    lb('Invest / mo') +
    '<span class="fi-pinvv"><i>₪</i><input data-k="' +
    k +
    '" inputmode="decimal" autocomplete="off" value="' +
    esc(v) +
    '" aria-label="Invest per month"></span></label>'
  )
}
function pScen() {
  return '<div class="fi-pscen">' + seg('data-scen', [SCEN[1], SCEN[0], SCEN[2]], S.scen) + '</div>'
}

var QACC = [
  ['Stocks', 'P', '#1d5fd6', ''],
  ['Study funds', 'K', '#2fa4a0', ''],
  ['Cash', 'C', '#e0a33a', ''],
  ['Pension', 'N', '#aeb8c8', 'from 60'],
]
var qHid = function () { return S.hide && S.opts.f4 === 'B' }
var qS = function (v) {
  if (qHid()) return '<span class="fi-qdot">₪•••</span>'
  var a = Math.abs(v)
  return '₪' + (a >= 1e6 ? String(+(a / 1e6).toFixed(2)) + 'M' : a >= 1e4 ? Math.round(a / 1e3) + 'K' : comma(a))
}
var qMode = function () {
  if (S.fmode) return S.fmode
  try { S.fmode = localStorage.getItem('fimode') === 'have' ? 'have' : 'free' } catch (e) { S.fmode = 'free' }
  return S.fmode
}
function qFreeTop(c) {
  var fa = c.fa, f = fx(c), yrs = fa ? faYrs(fa) : 0
  return '<div class="fi-qtop"><div class="fi-qbig"><b>' + (fa ? 'Free at ' + fa.age : 'Not before ' + MAXFREE) + '</b>' + chip(c) + '</div>' +
    '<div class="fi-qsub">' + (fa ? fa.year + ' · in ' + yrs + ' years' : '') + '</div>' +
    '<div class="fi-qpb"><div class="fi-qpbt"><span>' + qS(f.liq) + ' <em>usable of</em> ' + qS(f.need) + ' <em>goal</em></span><b>' + (qHid() ? '••' : pctTxt(f.p)) + '</b></div><span class="fi-qbl"><i style="width:' + Math.round(f.p * 100) + '%"></i></span><div class="fi-qpbn">The goal pays ' + qS(num(S.I['Monthly Spend in Retirement'])) + '/mo for life. Pension not counted.</div></div>' +
    '<div class="fi-pchw fi-qchw" data-out="qline">' + qLineHtml(c) + '</div></div>'
}
function qHaveTop(c) {
  var now = c.R.S[0]
  return '<div class="fi-qtop"><div class="fi-qbig"><b>' + qS(now.T) + '</b></div><div class="fi-qsub">you have today, in 4 places</div>' +
    '<span class="fi-qst">' + QACC.map(function (a) { return '<i style="flex:' + Math.max(0, now[a[1]]) + ';background:' + a[2] + '"></i>' }).join('') + '</span></div>'
}

function qLineHtml(c) {
  var R = c.R, f = fx(c), W = S.pW || 360, H = S.pH || 150, T = 10, B = H - 20, L = 6, RR = W - 8
  var x0 = f.hist.length ? f.hist[0].year : R.Y0, fF = f.fF != null ? Math.max(f.fF, R.Y0 + 1) : f.end
  var X = function (y) { return L + ((y - x0) / Math.max(1e-9, fF - x0)) * (RR - L) }
  var rows = R.S.filter(function (q) { return q.y <= fF }), pts = rows.map(function (q) { return [X(q.y), q.liqNet] })
  var endV = c.fa ? f.need : rowAt(R, f.end).liqNet
  if (fF > rows[rows.length - 1].y) pts.push([X(fF), endV])
  var top = Math.max(endV, Math.max.apply(null, f.hist.map(function (h) { return +h.total }).concat([1]))) * 1.05
  var Y = function (v) { return B - (Math.max(0, v) / top) * (B - T) }
  var P = pts.map(function (p) { return p[0].toFixed(1) + ' ' + Y(p[1]).toFixed(1) })
  var o = ['<svg class="fi-pch fi-qch" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="The way to free">']
  o.push('<line class="fi-qtg" x1="' + L + '" x2="' + RR + '" y1="' + Y(endV).toFixed(1) + '" y2="' + Y(endV).toFixed(1) + '"></line>')
  o.push('<path class="fi-qpa" d="M' + P.join('L') + 'L' + pts[pts.length - 1][0].toFixed(1) + ' ' + B + 'L' + pts[0][0].toFixed(1) + ' ' + B + 'Z"></path>')
  o.push('<path class="fi-qpl" d="M' + P.join('L') + '"></path>')
  if (f.hist.length) o.push('<path class="fi-qhl" d="M' + f.hist.map(function (h) { return X(h.year).toFixed(1) + ' ' + Y(+h.total).toFixed(1) }).concat([P[0]]).join('L') + '"></path>')
  o.push('<circle class="fi-ptd" cx="' + X(R.Y0).toFixed(1) + '" cy="' + Y(R.S[0].liqNet).toFixed(1) + '" r="4.5"></circle>')
  o.push('<circle class="fi-qend" cx="' + X(fF).toFixed(1) + '" cy="' + Y(endV).toFixed(1) + '" r="5"></circle>')
  ;[[L, 'start', String(x0)], [X(R.Y0), 'middle', 'Today'], [RR, 'end', String(c.fa ? c.fa.year : f.end)]].forEach(function (z) {
    o.push('<text class="fi-pax" x="' + z[0].toFixed(1) + '" y="' + (H - 3) + '" text-anchor="' + z[1] + '">' + z[2] + '</text>')
  })
  o.push('</svg>')
  return '<div class="fi-pchbox">' + o.join('') + '</div>'
}
function qRow(dot, name, sub, val, tap) {
  return '<' + (tap ? 'button type="button" ' + tap : 'div') + ' class="fi-qrw"><span class="fi-qrd">' + dot + '</span><b>' + name + (sub ? '<em>' + sub + '</em>' : '') + '</b><span class="fi-qrv">' + val + '</span>' + (tap ? '<span class="fi-qrc" aria-hidden="true">\u203a</span></button>' : '<span class="fi-qrc"></span></div>')
}
function qRows(c) {
  var now = c.R.S[0]
  return '<div class="fi-qrs" data-out="qrows">' + QACC.map(function (a) { return qRow('<i style="background:' + a[2] + '"></i>', a[0], a[3] && ('from ' + c.R.acc + ', not counted'), qS(now[a[1]])) }).join('') + '</div>' +
    '<div class="fi-qrs fi-qrs2">' + qRow('<span>⚙</span>', 'Plan', '', 'deposits ' + qMo(qDepMo(S.I)) + '/mo · ' + esc(scLabel()), 'data-ptab="in"') + '</div>'
}
function qToggle() {
  var md = qMode()
  return '<span class="fi-qtg2" role="group" aria-label="Show">' + [['free', 'Free'], ['have', 'Have']].map(function (z) {
    return '<button type="button" data-act="fmode" data-v="' + z[0] + '" class="' + (z[0] === md ? 'fi-on' : '') + '" aria-pressed="' + (z[0] === md) + '">' + z[1] + '</button>'
  }).join('') + '</span>'
}
var Q3 = [['Gross Monthly Salary', 'Gross salary / mo'], ['Monthly Investment', 'Invest / mo'], ['Monthly Spend in Retirement', 'Spend / mo when free']]

function qSplit(c) {
  if (c.qsp) return c.qsp
  var I = c.I, R = c.R, inf = num(I.Inflation), nom = num(I['Nominal Return']) + c.sc * num(I['Scenario Spread'])
  var r = (1 + nom) / (1 + inf) - 1, rc = 1 / (1 + inf) - 1, cgt = num(I['Capital Gains Tax']), wr = num(I['Withdrawal Rate']) || 0.03
  var P0 = num(I['Portfolio Start']), Pb0 = num(I['Portfolio Cost Basis']) || P0, K0 = num(I['Hishtalmut Salaried Start']) + num(I['Hishtalmut Self-Employed Start'])
  var MM0 = num(I['Money Market Start']), CA0 = num(I['Checking Start'])
  var exAt = function (t) { var P = P0 * Math.pow(1 + r, t); return P + K0 * Math.pow(1 + r, t) + MM0 + CA0 * Math.pow(1 + rc, t) - cgt * Math.max(0, P - Pb0) }
  var mo = function (v) { return (v * wr) / 12 }
  var fa = c.fa, endY = fa ? Math.max(R.Y0 + 1, Math.ceil(R.Y0 + (fa.f - R.A0))) : R.Y0 + 14
  var rows = []
  for (var y = R.Y0; y <= endY; y++) {
    var q = rowAt(R, y), t = y - R.Y0, ex = mo(exAt(t)), tot = mo(q.liqNet)
    rows.push({ y: y, age: R.A0 + t, tot: tot, ex: Math.min(ex, tot), dep: Math.max(0, tot - ex) })
  }
  var ff = fa ? fa.f - R.A0 : null, fr = ff != null ? { y: R.Y0 + ff, age: fa.age, tot: (num(I['Monthly Spend in Retirement'])), ex: mo(exAt(ff)) } : null
  if (fr) fr.dep = Math.max(0, fr.tot - fr.ex)
  return (c.qsp = { rows: rows, now: rows[0], free: fr, goal: num(I['Monthly Spend in Retirement']) })
}
var QC1 = '#1d5fd6', QC2 = '#8fb3f0', QC3 = '#dbe6fb'

function scaled(v, f) { return Math.round(num(v) * f / 100) * 100 }
var PLANKEYS = ['Gross Monthly Salary', 'Monthly Investment', 'Hishtalmut Salaried Monthly', 'Hishtalmut Self-Employed Monthly', 'Money Market Monthly']
var GROW = [['careful', 'Careful', -1], ['basic', 'Basic', 0], ['ambitious', 'Ambitious', 1]]
function realOf(nom) { return (1 + nom) / (1 + num(S.I.Inflation)) - 1 }
function growPreset(sc) { var n0 = S.nom0 != null ? S.nom0 : num(S.I['Nominal Return']); return realOf(n0 + sc * num(S.I['Scenario Spread'])) }
function growNow() { return S.retR != null ? S.retR : growPreset(scNum()) }
function setGrow(real) {
  if (S.nom0 == null) S.nom0 = num(S.I['Nominal Return'])
  S.retR = real
  S.I['Nominal Return'] = (1 + real) * (1 + num(S.I.Inflation)) - 1
  S.scen = 'basic'
}
function fPlans() {
  if (!S.fplans) {
    var o = {}; PLANKEYS.forEach(function (k) { o[k] = S.I[k] }); S.fplans = [{ id: 'now', name: 'Now', I: o, retR: null, ry: null }]; S.fplan = 0

    var a = JSON.parse(JSON.stringify(o)); a['Gross Monthly Salary'] = scaled(o['Gross Monthly Salary'], 1.2); a['Monthly Investment'] = scaled(o['Monthly Investment'], 1.5)
    S.fplans.push({ id: 'demo_newjob', name: 'New job', I: a, retR: null, ry: null, demo: true })
    var b = JSON.parse(JSON.stringify(o)); b['Gross Monthly Salary'] = scaled(o['Gross Monthly Salary'], 0.6); b['Monthly Investment'] = scaled(o['Monthly Investment'], 0.5); b['Hishtalmut Self-Employed Monthly'] = 0
    S.fplans.push({ id: 'demo_part', name: 'Part-time', I: b, retR: null, ry: null, demo: true })

    if (psApply(S.fplans)) { var p0 = S.fplans[0]; S.ry = p0.ry; if (p0.retR != null) setGrow(p0.retR) }
    psMark(S.fplans)
  }
  return S.fplans
}

function planCalc(i) {
  var ps = fPlans(), p = ps[i]
  if (i === S.fplan) { fSave() }
  var I2 = Object.assign({}, S.I, p.I), inf = num(I2.Inflation), sc = 0
  var n0 = S.nom0 != null ? S.nom0 : num(S.I['Nominal Return'])
  var real = p.retR != null ? p.retR : realOf(n0)
  I2['Nominal Return'] = (1 + real) * (1 + inf) - 1
  var fa = freeAge(I2, sc), R = sim(I2, sc, null), wr = num(I2['Withdrawal Rate']) || 0.03, goal = num(I2['Monthly Spend in Retirement'])
  var ry = p.ry != null ? p.ry : fa ? fa.year : null
  var pts = [], end = ry != null ? ry : R.Y0 + 30
  for (var y = R.Y0; y <= end; y++) pts.push({ y: y, tot: rowAt(R, y).liqNet * wr / 12 })
  var atRy = ry != null ? rowAt(sim(I2, sc, R.A0 + (ry - R.Y0)), ry) : null
  var net = fa && ry === fa.year ? goal : atRy ? atRy.liqNet * wr / 12 : 0
  if (fa && ry === fa.year && pts.length > 1) { var gap = Math.max(0, goal - pts[pts.length - 1].tot), n1 = pts.length - 1; pts.forEach(function (q, k) { q.tot += gap * Math.pow(k / n1, 3) }) }
  var early = !!(fa && ry != null && ry < fa.year)
  return { I2: I2, sc: sc, early: early, i: i, name: p.name, demo: !!p.demo, inv: qDepMo(I2), real: real, fa: fa, ry: ry, age: ry != null ? R.A0 + (ry - R.Y0) : null, net: net, pts: pts, Y0: R.Y0, wr: wr, goal: goal }
}
function qPN() { return /[XYZ]/.test(PL()) && fPlans().length > 1 ? ' · <i class="fi-qpn" style="color:' + planCol(S.fplan) + '">' + esc(fPlans()[S.fplan].name) + '</i>' : '' }
function planAll() { return fPlans().map(function (p, i) { return planCalc(i) }) }
var PLC = ['#374151', '#3b6fd8', '#c27a1a', '#8b5cf6']
function planCol(i) { return PLC[i % PLC.length] }

function qPlansChart(c, u, only) {
  u = u || 'mo'
  var all = planAll(), sel = all[S.fplan], list = only ? all.filter(function (q) { return only.indexOf(q.i) >= 0 }) : all
  var W = S.pW || 360, H = S.pH || 150, T = 18, B = H - 20, L = 4, RR = W - 6, wr = sel.wr
  var v = function (x) { return u === 'cap' ? x * 12 / wr : x }
  var y0 = sel.Y0, y1 = Math.max.apply(null, list.map(function (q) { return q.ry || y0 + 20 }))
  var gl = v(sel.goal), top = gl * 1.1
  list.forEach(function (q) { q.pts.forEach(function (p) { top = Math.max(top, v(p.tot) * 1.04) }) })
  var X = function (y) { return L + (y - y0) / Math.max(1, y1 - y0) * (RR - L) }, Y = function (x) { return B - Math.min(x, top) / top * (B - T) }
  var o = ['<svg class="fi-pch fi-qch" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Plans compared">']

  var pl = {}; qPlanLines(list, X, Y, v, y1, RR, pl); o.push(pl.oth)
  var sp = qSplit(c), exOf = {}; sp.rows.forEach(function (r) { exOf[r.y] = r.ex })
  var aPts = sel.pts.filter(function (p) { return sel.ry == null || p.y <= sel.ry }), nA = Math.max(1, aPts.length - 1)
  var exGap = sp.free && exOf[sel.ry] != null ? sp.free.ex - exOf[sel.ry] : 0
  var rows = aPts.map(function (p, k) { var e = (exOf[p.y] != null ? exOf[p.y] : 0) + exGap * Math.pow(k / nA, 3); return { y: p.y, tot: p.tot, ex: Math.min(e, p.tot), dep: Math.max(0, p.tot - e) } })
  if (rows.length && !ryOn(c)) {
    var lastY = sel.ry, ex = rows.map(function (r) { return X(r.y).toFixed(1) + ' ' + Y(v(r.ex)).toFixed(1) }), tt = rows.map(function (r) { return X(r.y).toFixed(1) + ' ' + Y(v(r.tot)).toFixed(1) })
    var lt = rows[rows.length - 1]
    if (lt.y === lastY) { tt[tt.length - 1] = X(lastY).toFixed(1) + ' ' + Y(Math.max(v(lt.tot), gl)).toFixed(1) }
    o.push('<path fill="' + QC2 + '" d="M' + tt.join('L') + 'L' + ex.slice().reverse().join('L') + 'Z"></path>')
    o.push('<path fill="' + QC1 + '" d="M' + ex.join('L') + 'L' + X(lt.y).toFixed(1) + ' ' + B + 'L' + X(y0).toFixed(1) + ' ' + B + 'Z"></path>')
    if (!qHid()) {
      var lx2 = X(lt.y) - 6, topv = lt.y === lastY ? Math.max(v(lt.tot), gl) : v(lt.tot), exy = Y(v(lt.ex)), toy = Y(topv)
      if (B - exy >= 16) o.push('<text class="fi-qal" x="' + lx2.toFixed(1) + '" y="' + ((exy + B) / 2 + 5).toFixed(1) + '" text-anchor="end">' + qAmt(c, lt.ex, u) + '</text>')
      if (exy - toy >= 15) o.push('<text class="fi-qal fi-qal2" x="' + lx2.toFixed(1) + '" y="' + ((toy + 2 * exy) / 3 + 5).toFixed(1) + '" text-anchor="end">' + qAmt(c, lt.dep != null && sp.free ? lt.dep : Math.max(0, (lt.y === lastY ? Math.max(lt.tot, sel.goal) : lt.tot) - lt.ex), u) + '</text>')
    }
  }
  o.push('<line class="fi-qtg" x1="' + L + '" x2="' + RR + '" y1="' + Y(gl).toFixed(1) + '" y2="' + Y(gl).toFixed(1) + '"></line>')
  if (!qHid()) o.push('<text class="fi-qgl2" x="' + (L + 2) + '" y="' + (Y(gl) - 6).toFixed(1) + '">Goal ' + qAmt(c, sel.goal, u) + '</text>')
  o.push(pl.me + pl.labels)
  o.push('<circle class="fi-qnow" cx="' + X(y0).toFixed(1) + '" cy="' + Y(v(sel.pts[0].tot)).toFixed(1) + '" r="4.5"></circle>')
  ;[[L, 'start', 'Today'], [RR, 'end', String(y1)]].forEach(function (z) { o.push('<text class="fi-pax" x="' + z[0].toFixed(1) + '" y="' + (H - 3) + '" text-anchor="' + z[1] + '">' + z[2] + '</text>') })
  o.push('</svg>')
  return '<div class="fi-pchbox">' + o.join('') + '</div>'
}

function qPlanLines(list, X, Y, v, y1, RR, parts) {
  var o = [], labs = [], oth = [], mine = []
  list = list.slice().sort(function (a, b) { return (a.i === S.fplan) - (b.i === S.fplan) })
  list.forEach(function (q) {
    var me = q.i === S.fplan, col = planCol(q.i), pts = q.pts.filter(function (p) { return p.y <= y1 })
    if (pts.length < 2) return
    var d = pts.map(function (p) { return X(p.y).toFixed(1) + ' ' + Y(v(p.tot)).toFixed(1) }).join('L')
    var tgt = me ? mine : oth
    tgt.push('<path d="M' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (me ? 2.2 : 1.6) + '" stroke-linejoin="round" stroke-linecap="round"' + (me ? '' : ' opacity=".75"') + '></path>')
    var e = pts[pts.length - 1], ex2 = X(e.y), ey = Y(v(e.tot)), reached = q.age != null && e.y === q.ry
    if (reached) tgt.push('<circle cx="' + ex2.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="' + (me ? 5 : 4) + '" fill="#fff" stroke="' + col + '" stroke-width="2"></circle>')
    var dup = labs.filter(function (l) { return Math.abs(l.x - ex2) < 4 && Math.abs(l.y - (ey - 9)) < 6 })[0]
    if (dup && reached && dup.t === String(q.age)) { dup.cols.push(col); return }
    labs.push({ cols: [col], x: ex2, y: ey - 9, t: reached ? String(q.age) + (q.early && !qHid() ? ' · ' + qS(q.net) : '') : 'later', col: col })
  })
  labs.sort(function (a, b) { return a.x - b.x })
  for (var i = 1; i < labs.length; i++) for (var j = 0; j < i; j++) { var a = labs[j], b = labs[i]; if (Math.abs(a.x - b.x) < 8 + 3.6 * (a.t.length + b.t.length) && Math.abs(a.y - b.y) < 13) b.y = a.y - 13 }
  o = []
  labs.forEach(function (l) { var anc = l.x > RR - 14 ? 'end' : 'middle'; o.push('<text class="fi-qpage" x="' + (anc === 'end' ? RR : l.x).toFixed(1) + '" y="' + Math.max(10, l.y).toFixed(1) + '" text-anchor="' + anc + '" fill="' + (l.cols.length > 1 ? '#111827' : l.col) + '">' + esc(l.t) + '</text>'); if (l.cols.length > 1) l.cols.forEach(function (cc, k) { o.push('<circle cx="' + ((anc === 'end' ? RR - 8 : l.x) - 4 * (l.cols.length - 1) + 8 * k).toFixed(1) + '" cy="' + (Math.max(10, l.y) - 15).toFixed(1) + '" r="2.6" fill="' + cc + '"></circle>') }) })
  if (parts) { parts.oth = oth.join(''); parts.me = mine.join(''); parts.labels = o.join(''); return '' }
  return oth.join('') + mine.join('') + o.join('')
}

var QINK = '#191919', QSEC = '#666666', QGRID = '#e5e7eb'
function qChartLook(c, u, look) {
  u = u || 'mo'
  var all = planAll(), sel = all[S.fplan], multi = all.length > 1, wr = sel.wr, yr = ryOn(c)
  var v = function (x) { return u === 'cap' ? x * 12 / wr : x }
  var W = S.pW || 360, H = S.pH || 150, T = 20, B = H - 20, L = 4, RR = W - 8
  var R = c.R, y0 = R.Y0, goal = sel.goal, gl = v(goal)
  var ry = yr ? qYearInfo(c).ry : sel.ry
  var maxRy = Math.max.apply(null, all.map(function (q) { return q.ry || y0 + 20 }))
  var y1 = yr ? Math.min(y0 + 33, Math.max(ry + 5, maxRy + 1)) : Math.max(maxRy, ry || y0 + 20)

  var me = [], sp = qSplit(c), exOf = {}
  sp.rows.forEach(function (r) { exOf[r.y] = r.ex })
  if (yr) {
    for (var y = y0; y <= y1; y++) { var q = rowAt(R, y), t = Math.max(0, q.liqNet * wr / 12); me.push({ y: y, tot: t, ex: y <= ry ? Math.min(qExAt(c, y - y0) * wr / 12, t) : null }) }
  } else {
    var aP = sel.pts.filter(function (p) { return p.y <= ry }), nA = Math.max(1, aP.length - 1), gap = sp.free && exOf[ry] != null ? sp.free.ex - exOf[ry] : 0
    aP.forEach(function (p, k) { var e = (exOf[p.y] != null ? exOf[p.y] : 0) + gap * Math.pow(k / nA, 3); me.push({ y: p.y, tot: p.tot, ex: Math.min(e, p.tot) }) })
  }
  var atR = me.filter(function (p) { return p.y === ry })[0] || me[me.length - 1]
  var ryTot = atR.tot, ryEx = atR.ex != null ? atR.ex : 0
  if (!yr && sp.free) { ryTot = Math.max(ryTot, goal); ryEx = sp.free.ex }
  var top = gl * 1.12
  all.forEach(function (q) { if (q.i !== S.fplan) q.pts.forEach(function (p) { if (p.y <= y1) top = Math.max(top, v(p.tot) * 1.06) }) })
  me.forEach(function (p) { top = Math.max(top, v(p.tot) * 1.06) })
  var X = function (y) { return L + (y - y0) / Math.max(1, y1 - y0) * (RR - L) }, Y = function (x) { return B - Math.min(Math.max(x, 0), top) / top * (B - T) }
  var P = function (arr, key) { return arr.map(function (p) { return X(p.y).toFixed(1) + ' ' + Y(v(p[key])).toFixed(1) }).join('L') }
  var meCol = planCol(S.fplan), o = []
  o.push('<svg class="fi-pch fi-qch fi-qlook fi-qlook' + look + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Plans by year">')
  o.push('<defs><linearGradient id="fqg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + QC1 + '" stop-opacity=".34"/><stop offset="1" stop-color="' + QC1 + '" stop-opacity=".12"/></linearGradient>' +
    '<linearGradient id="fqg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + QC1 + '" stop-opacity=".16"/><stop offset="1" stop-color="' + QC1 + '" stop-opacity=".05"/></linearGradient></defs>')
  o.push('<line x1="' + L + '" x2="' + RR + '" y1="' + B + '" y2="' + B + '" stroke="' + QGRID + '" stroke-width="1"></line>')
  var pre = me.filter(function (p) { return p.y <= ry }), post = me.filter(function (p) { return p.y >= ry })
  var endX = X(ry), exY = Y(v(ryEx)), totY = Y(v(ryTot))

  if (look === '3' && pre.length > 1) {
    var tt = P(pre, 'tot').split('L'); tt[tt.length - 1] = endX.toFixed(1) + ' ' + totY.toFixed(1)
    var ee = P(pre, 'ex').split('L'); ee[ee.length - 1] = endX.toFixed(1) + ' ' + exY.toFixed(1)
    o.push('<path fill="url(#fqg2)" d="M' + tt.join('L') + 'L' + ee.slice().reverse().join('L') + 'Z"></path>')
    o.push('<path fill="url(#fqg1)" d="M' + ee.join('L') + 'L' + endX.toFixed(1) + ' ' + B + 'L' + X(y0).toFixed(1) + ' ' + B + 'Z"></path>')
    o.push('<path d="M' + ee.join('L') + '" fill="none" stroke="#fff" stroke-width="1.5"></path>')
  }

  if (look === '1' && pre.length > 1) {
    var t1 = P(pre, 'tot').split('L'); t1[t1.length - 1] = endX.toFixed(1) + ' ' + totY.toFixed(1)
    var e1 = P(pre, 'ex').split('L'); e1[e1.length - 1] = endX.toFixed(1) + ' ' + exY.toFixed(1)
    o.push('<path fill="' + QC1 + '" fill-opacity=".08" d="M' + t1.join('L') + 'L' + e1.slice().reverse().join('L') + 'Z"></path>')
    o.push('<path d="M' + e1.join('L') + '" fill="none" stroke="' + QC1 + '" stroke-width="1.5" stroke-linecap="round"></path>')
  }

  o.push('<line x1="' + L + '" x2="' + RR + '" y1="' + Y(gl).toFixed(1) + '" y2="' + Y(gl).toFixed(1) + '" stroke="' + QSEC + '" stroke-width="1.5" stroke-dasharray="6 4" opacity=".7"></line>')
  if (!qHid()) o.push('<text class="fi-qlk-goal" x="' + (L + 2) + '" y="' + (Y(gl) - 6).toFixed(1) + '">Goal ' + qAmt(c, goal, u) + '</text>')

  var pl = {}
  if (multi) { qPlanLines(all.filter(function (q) { return q.i !== S.fplan }), X, Y, v, y1, RR, pl); o.push(pl.oth) }

  o.push('<path d="M' + (function () { var a = P(pre, 'tot').split('L'); a[a.length - 1] = endX.toFixed(1) + ' ' + totY.toFixed(1); return a.join('L') })() + '" fill="none" stroke="' + meCol + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>')
  if (yr && post.length > 1) o.push('<path d="M' + P(post, 'tot') + '" fill="none" stroke="' + meCol + '" stroke-width="2" stroke-opacity=".45" stroke-linecap="round"></path>')

  if (look === '2') {
    var bw = 10, bx = endX - bw / 2
    if (bx + bw > RR) bx = RR - bw
    o.push('<rect x="' + bx.toFixed(1) + '" y="' + exY.toFixed(1) + '" width="' + bw + '" height="' + Math.max(0, B - exY).toFixed(1) + '" rx="2" fill="' + QC1 + '"></rect>')
    o.push('<rect x="' + bx.toFixed(1) + '" y="' + totY.toFixed(1) + '" width="' + bw + '" height="' + Math.max(0, exY - totY - 2).toFixed(1) + '" rx="2" fill="' + QC2 + '"></rect>')
  }

  if (!qHid()) {
    var dep = Math.max(0, ryTot - ryEx), right = look !== '3' && RR - endX > 64
    var ax = right ? endX + (look === '2' ? 9 : 8) : (look === '2' ? endX - 10 : endX - 6), anc = right ? 'start' : 'end'
    var yEx = look === '1' && !right ? exY + 15 : (look === '1' ? exY + 4 : (exY + B) / 2 + 4), yDep = look === '1' && right ? totY + 4 : (totY + exY) / 2 + 4
    if (look === '1' && right && yEx - yDep < 14) yEx = yDep + 14
    if (yEx > B - 3) yEx = B - 3
    if (right || exY - totY >= 13) o.push('<text class="fi-qlk-amt fi-qlk-dep" x="' + ax.toFixed(1) + '" y="' + yDep.toFixed(1) + '" text-anchor="' + anc + '">' + qAmt(c, dep, u) + '</text>')
    if (right || B - exY >= 14) o.push('<text class="fi-qlk-amt" x="' + ax.toFixed(1) + '" y="' + yEx.toFixed(1) + '" text-anchor="' + anc + '">' + qAmt(c, ryEx, u) + '</text>')
  }

  o.push('<circle cx="' + endX.toFixed(1) + '" cy="' + totY.toFixed(1) + '" r="6.5" fill="#fff" stroke="#fff" stroke-width="2"></circle>')
  o.push('<circle cx="' + endX.toFixed(1) + '" cy="' + totY.toFixed(1) + '" r="5.5" fill="' + (yr && sp.free && ry < (c.fa ? c.fa.year : 9999) ? '#fff' : meCol) + '" stroke="' + meCol + '" stroke-width="2.5"></circle>')
  if (multi) o.push(pl.me ? '' : '')

  var labs = []
  if (multi) all.forEach(function (q) { if (q.i === S.fplan || q.age == null || q.ry > y1) return; var pq = q.pts.filter(function (p) { return p.y === q.ry })[0]; if (pq) labs.push({ x: X(q.ry), y: Y(v(pq.tot)) - 9, t: String(q.age), me: false }) })
  labs.push({ x: endX, y: totY - 11, t: String(R.A0 + (ry - y0)), me: true })
  labs.sort(function (a, b) { return a.x - b.x })
  for (var i = 1; i < labs.length; i++) for (var j = 0; j < i; j++) { var a = labs[j], b = labs[i]; if (Math.abs(a.x - b.x) < 18 && Math.abs(a.y - b.y) < 14) { if (b.me) a.y = b.y - 15; else b.y = a.y - 14 } }
  labs.forEach(function (l) { var anc = l.x > RR - 10 ? 'end' : 'middle'; o.push('<text class="fi-qlk-age' + (l.me ? ' fi-me' : '') + '" x="' + (anc === 'end' ? RR + 4 : l.x).toFixed(1) + '" y="' + Math.max(11, l.y).toFixed(1) + '" text-anchor="' + anc + '">' + l.t + '</text>') })
  o.push('<circle class="fi-qnow" cx="' + X(y0).toFixed(1) + '" cy="' + Y(v(me[0].tot)).toFixed(1) + '" r="4"></circle>')
  var ax2 = [[L, 'start', 'Today'], [RR, 'end', String(y1)]]
  if (yr) { var rx = X(ry); o.push('<text class="fi-pax fi-qrax" x="' + Math.min(rx, RR - 16).toFixed(1) + '" y="' + (H - 3) + '" text-anchor="middle">' + ry + '</text>'); if (rx > RR - 50) ax2.pop() }
  ax2.forEach(function (z) { o.push('<text class="fi-pax" x="' + z[0].toFixed(1) + '" y="' + (H - 3) + '" text-anchor="' + z[1] + '">' + z[2] + '</text>') })
  o.push('</svg>')
  return '<div class="fi-pchbox">' + o.join('') + '</div>'
}

function planSeries(q, y1) {
  var out = q.pts.filter(function (p) { return p.y <= y1 }).map(function (p) { return { y: p.y, tot: p.tot } })
  if (q.ry == null || q.ry >= y1 || !out.length) return out
  var R2 = sim(q.I2, q.sc, q.age), last = out[out.length - 1], base = rowAt(R2, q.ry).liqNet * q.wr / 12
  var k = base > 0 ? last.tot / base : 1
  for (var y = q.ry + 1; y <= y1; y++) out.push({ y: y, tot: Math.max(0, rowAt(R2, y).liqNet * q.wr / 12 * k) })
  return out
}

function qGreens() { return S.opts && /^[34]$/.test(S.opts.fc) ? ['#1d5fd6', '#8fb3f0'] : ['#4f86e3', '#c4d6f7'] }
function q4() { return PL() === 'X' && S.opts && S.opts.fc === '4' }

function planShare(q) {
  if (q.ry == null) return null
  var reach = q.fa && q.ry === q.fa.year, t = reach ? q.fa.f - (q.age - (q.ry - q.Y0)) : q.ry - q.Y0
  var ex = qExAtI(q.I2, q.sc, t) * q.wr / 12, tot = reach ? q.goal : q.net
  return tot > 0 ? Math.max(0, Math.min(1, ex / tot)) : null
}

var Q4AMT = true
function qPlanRows4() {
  var all = planAll(), G = qGreens(), u = qUnit()
  return '<div class="fi-q4rs">' + all.map(function (q) {
    var me = q.i === S.fplan, col = planCol(q.i), sh = planShare(q), w = sh == null ? 0 : Math.round(sh * 1000) / 10
    var bar = sh == null ? '<span class="fi-q4bar fi-q4none"></span>' : '<span class="fi-q4bar" aria-hidden="true"><i style="width:' + w + '%;background:' + G[0] + '"></i><i style="background:' + G[1] + '"></i></span>'
    if (Q4AMT && me && sh != null) {
      var tot = q.fa && q.ry === q.fa.year ? q.goal : q.net, ka = function (x) { return qHid() ? '₪•••' : u === 'cap' ? qS(x * 12 / q.wr) : '₪' + (x / 1000).toFixed(1) + 'K' }
      bar = '<span class="fi-q4bw">' + bar + '<span class="fi-q4amt"><span style="width:' + w + '%">' + ka(tot * sh) + '</span><span>' + ka(tot * (1 - sh)) + '</span></span></span>'
    }
    var lab = esc(q.name) + ', ' + (q.age != null ? 'retire at ' + q.age : 'goal not reached') + (sh != null ? ', ' + Math.round(sh * 100) + '% from money you have' : '')
    return '<button type="button" class="fi-q4r' + (me && all.length > 1 ? ' fi-on' : '') + '" data-act="fplan" data-v="' + q.i + '" aria-pressed="' + me + '" aria-label="' + lab + '"><i class="fi-q4dot" style="border-color:' + col + (me ? ';background:' + col : '') + '"></i><span class="fi-q4nm"><b>' + esc(q.name) + '</b></span>' + bar + '<span class="fi-q4age">' + (q.age != null ? '<i>at</i><b style="color:' + (col === '#c27a1a' ? '#a9640f' : col) + '">' + q.age + '</b>' : '<b>—</b>') + '</span></button>'
  }).join('') + '</div>'
}

function qChart13(c, u, look) {
  u = u || 'mo'
  var all = planAll(), sel = all[S.fplan], multi = all.length > 1, wr = sel.wr, yr = ryOn(c)
  var v = function (x) { return u === 'cap' ? x * 12 / wr : x }
  var W = S.pW || 360, H = S.pH || 150, T = 10, B = H - 20, L = 4, RR = W - 4
  var R = c.R, y0 = R.Y0, goal = sel.goal, gl = v(goal), G = qGreens()
  var ry = yr ? qYearInfo(c).ry : sel.ry
  var ends = all.map(function (q) { return q.ry || y0 + 17 }).concat([ry || y0 + 17])
  var y1 = Math.min(y0 + 33, Math.max(y0 + 17, Math.max.apply(null, ends) + 3))
  var ser = all.map(function (q) { return planSeries(q, y1) })

  var sp = qSplit(c), exOf = {}
  sp.rows.forEach(function (r) { exOf[r.y] = r.ex })
  var me = ser[S.fplan].map(function (p) { return { y: p.y, tot: p.tot, ex: null } })
  var pre = me.filter(function (p) { return ry == null || p.y <= ry }), nA = Math.max(1, pre.length - 1)
  var gap = !yr && sp.free && ry != null && exOf[ry] != null ? sp.free.ex - exOf[ry] : 0
  pre.forEach(function (p, k) {
    var e = yr ? qExAt(c, p.y - y0) * wr / 12 : (exOf[p.y] != null ? exOf[p.y] : qExAt(c, p.y - y0) * wr / 12) + gap * Math.pow(k / nA, 3)
    p.ex = Math.max(0, Math.min(e, p.tot))
  })
  var atR = pre[pre.length - 1], share = atR && atR.tot > 0 ? atR.ex / atR.tot : 1
  me.forEach(function (p) { if (p.ex == null) p.ex = p.tot * share })
  var top = gl * 1.1
  ser.forEach(function (a) { a.forEach(function (p) { top = Math.max(top, v(p.tot) * 1.04) }) })
  var X = function (y) { return L + (y - y0) / Math.max(1, y1 - y0) * (RR - L) }, Y = function (x) { return B - Math.min(Math.max(x, 0), top) / top * (B - T) }
  var P = function (arr, key) { return arr.map(function (p) { return X(p.y).toFixed(1) + ' ' + Y(v(p[key])).toFixed(1) }).join('L') }
  var o = ['<svg class="fi-pch fi-qch fi-q13 fi-q13-' + look + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Plans by year">']
  if (look === '3') {
    var step = (RR - L) / Math.max(1, y1 - y0), bw = Math.max(4, Math.min(13, step * 0.68))
    me.forEach(function (p) {
      var x = Math.min(Math.max(X(p.y) - bw / 2, L), RR - bw), ye = Y(v(p.ex)), yt = Y(v(p.tot))
      o.push('<rect x="' + x.toFixed(1) + '" y="' + ye.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, B - ye).toFixed(1) + '" fill="' + G[0] + '"></rect>')
      if (ye - yt > 2.5) o.push('<rect x="' + x.toFixed(1) + '" y="' + yt.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (ye - yt - 1.5).toFixed(1) + '" rx="2" fill="' + G[1] + '"></rect>')
    })
  } else if (look === '4') {
    o.push('<path fill="#e3ebfa" d="M' + P(me, 'tot') + 'L' + X(y1).toFixed(1) + ' ' + B + 'L' + X(y0).toFixed(1) + ' ' + B + 'Z"></path>')
  } else {
    o.push('<path fill="' + G[1] + '" d="M' + P(me, 'tot') + 'L' + me.slice().reverse().map(function (p) { return X(p.y).toFixed(1) + ' ' + Y(v(p.ex)).toFixed(1) }).join('L') + 'Z"></path>')
    o.push('<path fill="' + G[0] + '" d="M' + P(me, 'ex') + 'L' + X(y1).toFixed(1) + ' ' + B + 'L' + X(y0).toFixed(1) + ' ' + B + 'Z"></path>')
  }
  o.push('<line x1="' + L + '" x2="' + RR + '" y1="' + B + '" y2="' + B + '" stroke="#e5e7eb" stroke-width="1"></line>')
  o.push('<line class="fi-q13g" x1="' + L + '" x2="' + RR + '" y1="' + Y(gl).toFixed(1) + '" y2="' + Y(gl).toFixed(1) + '"></line>')
  if (!qHid()) o.push('<text class="fi-q13gl" x="' + (L + 2) + '" y="' + (Y(gl) - 7).toFixed(1) + '">Goal ' + qAmt(c, goal, u) + '</text>')

  all.forEach(function (q) {
    if (q.i === S.fplan) return
    o.push('<path d="M' + P(ser[q.i], 'tot') + '" fill="none" stroke="' + planCol(q.i) + '" stroke-width="1.5" stroke-opacity="' + (look === '4' ? '.85' : '.6') + '" stroke-linejoin="round" stroke-linecap="round"></path>')
  })
  var meCol = planCol(S.fplan)
  if (look !== '3' || !multi) o.push('<path d="M' + P(me, 'tot') + '" fill="none" stroke="' + meCol + '" stroke-width="' + (look === '3' ? 1.6 : 2.6) + '" stroke-linejoin="round" stroke-linecap="round"></path>')

  var ring = function (q, s, big) {
    var pq = s.filter(function (p) { return p.y === q.ry })[0]
    if (!pq) return
        var cx = X(q.ry).toFixed(1), cy = Y(v(pq.tot)).toFixed(1), r = big ? 5.5 : 3.6
    o.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 2.5) + '" fill="#fff"></circle>')
    o.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fff" stroke="' + planCol(q.i) + '" stroke-width="' + (big ? 2.5 : 1.8) + '"></circle>')
  }
  all.forEach(function (q) { if (q.i !== S.fplan && q.ry != null && q.ry <= y1) ring(q, ser[q.i], false) })
  if (ry != null && ry <= y1) ring(Object.assign({}, sel, { ry: ry }), me, true)
  o.push('<circle class="fi-qnow" cx="' + X(y0).toFixed(1) + '" cy="' + Y(v(me[0].tot)).toFixed(1) + '" r="4"></circle>')

  var labs = []
  all.forEach(function (q) {
    var r2 = q.i === S.fplan ? ry : q.ry
    if (r2 == null || r2 > y1) return
    var age = R.A0 + (r2 - y0), me2 = q.i === S.fplan, dup = labs.filter(function (l) { return l.t === String(age) })[0]
    if (dup) { if (me2) { dup.me = true; dup.col = planCol(q.i) } return }
    labs.push({ x: X(r2), t: String(age), me: me2, col: planCol(q.i) === '#c27a1a' ? '#a9640f' : planCol(q.i) })
  })
  labs.sort(function (a, b) { return a.x - b.x })
  for (var i = 1; i < labs.length; i++) if (labs[i].x - labs[i - 1].x < 20) { if (labs[i].me) labs[i - 1].x = labs[i].x - 20; else labs[i].x = labs[i - 1].x + 20 }
  o.push('<text class="fi-pax" x="' + L + '" y="' + (H - 3) + '" text-anchor="start">Today</text>')
  labs.forEach(function (l) { var x = Math.min(Math.max(l.x, L + 52), RR - 9); o.push('<text class="fi-q13a' + (l.me ? ' fi-me' : '') + '" x="' + x.toFixed(1) + '" y="' + (H - 3) + '" text-anchor="middle" fill="' + l.col + '">' + l.t + '</text>') })
  o.push('</svg>')
  return '<div class="fi-pchbox">' + o.join('') + '</div>'
}
function qChartFor(c, u, L) {
  if (L === 'X' && /^[134]$/.test(S.opts.fc || '')) return qChart13(c, u, S.opts.fc)
  if (L === 'X' && /^[2]$/.test(S.opts.fc || '')) return qChartLook(c, u, S.opts.fc)
  return ryOn(c) ? qAreaYear(c, u) : fPlans().length > 1 && /[XZ]/.test(L) ? qPlansChart(c, u, L === 'Z' ? [S.fplan, S.fcmp != null && S.fcmp !== S.fplan ? S.fcmp : (S.fplan + 1) % fPlans().length] : null) : qArea(c, u)
}
function qPlanKey() {
  var all = planAll()
  return '<div class="fi-qpkey">' + all.map(function (q) { var me = q.i === S.fplan, col = planCol(q.i); return '<button type="button" data-act="fplan" data-v="' + q.i + '" class="' + (me ? 'fi-on' : '') + '"><i style="border-color:' + col + (me ? ';background:' + col : '') + '"></i>' + esc(q.name) + (qHid() ? '' : '<small>' + (q.inv / 1000).toFixed(q.inv >= 10000 ? 1 : 1).replace(/\.0$/, '') + 'K</small>') + '</button>' }).join('') + '</div>'
}

function qPlanRows(c) {
  var all = planAll(), base = all[0]
  var ord = all.slice().sort(function (a, b) { return (a.age == null ? 99 : a.age) - (b.age == null ? 99 : b.age) || a.i - b.i })
  return '<div class="fi-qrs fi-qplain fi-qplanrows">' + ord.map(function (q) {
    var me = q.i === S.fplan, col = planCol(q.i), g = Math.abs(q.real - base.real) > 0.0005 ? ' · ' + (q.real * 100).toFixed(1) + '%' : ''
    return '<div class="fi-qprw' + (me ? ' fi-on' : '') + '"><button type="button" class="fi-qprb" data-act="fplan" data-v="' + q.i + '"><i style="border-color:' + col + (me ? ';background:' + col : '') + '"></i><b>' + esc(q.name) + '</b><span class="fi-qprinv">' + (qHid() ? '₪•••' : '₪' + Math.round(q.inv).toLocaleString('en-US')) + '/mo' + g + '</span><span class="fi-qprmo">' + (q.early ? (qHid() ? '₪•••' : qS(q.net) + '/mo') : '') + '</span><span class="fi-qprage">' + (q.age != null ? q.age : '—') + '</span></button>' +
      '<button type="button" class="fi-qpre" data-act="fplanedit" data-v="' + q.i + '" aria-label="Edit ' + esc(q.name) + '">\u203a</button></div>'
  }).join('') + '</div>'
}

function qPlanVs(c) {
  var all = planAll(), a = all[S.fplan], bi = S.fcmp != null && S.fcmp !== S.fplan && all[S.fcmp] ? S.fcmp : (S.fplan + 1) % all.length, b = all[bi]
  var blk = function (q, act) { var me = q.i === S.fplan; return '<button type="button" class="fi-qvsb' + (me ? ' fi-on' : '') + '"' + act + '><span>' + esc(q.name) + '</span><b style="color:' + (me ? '#1d5fd6' : PLC[q.i % PLC.length]) + '">' + (q.age != null ? q.age : '—') + '</b><em>' + (q.ry || '') + '</em><i>' + (qHid() ? '₪•••' : '₪' + Math.round(q.inv).toLocaleString('en-US')) + '/mo</i></button>' }
  return '<div class="fi-qvs">' + blk(a, ' data-ptab="in"') + '<span class="fi-qvsx">vs</span>' + blk(b, ' data-act="fcmp" data-v="' + bi + '"') + '</div>'
}

function psApply(list) {
  var st = psStored(), del = psDel(), ch = false
  for (var i = list.length - 1; i > 0; i--) if (del.indexOf(list[i].id) >= 0) { list.splice(i, 1); ch = true }
  list.forEach(function (p) {
    var v = st[p.id]
    if (!v) return
    if (p.name !== v.name || p.retR !== v.retR || p.ry !== v.ry) ch = true
    p.name = v.name; p.retR = v.retR; p.ry = v.ry; p.ord = v.ord
    if (p.id !== 'now') PLANKEYS.forEach(function (k) { if (!(k in v.I)) return; if (p.I[k] !== v.I[k]) ch = true; p.I[k] = v.I[k] })
  })
  Object.keys(st).forEach(function (id) {
    if (id === 'now' || list.some(function (p) { return p.id === id })) return
    var v = st[id], I = {}
    PLANKEYS.forEach(function (k) { I[k] = k in v.I ? v.I[k] : num(S.I[k]) })
    list.push({ id: id, name: v.name, I: I, retR: v.retR, ry: v.ry, demo: v.demo, ord: v.ord }); ch = true
  })
  var now = list.shift()
  list.sort(function (a, b) { return (a.ord || 0) - (b.ord || 0) })
  list.unshift(now)
  while (list.length > 4) list.pop()
  return ch
}

function psRemote() {
  if (!S || !S.fplans) return
  psKeep(true)
  var id = (S.fplans[S.fplan] || {}).id
  psApply(S.fplans)
  var i = S.fplans.findIndex(function (p) { return p.id === id })
  S.fplan = -1
  fLoad(i >= 0 ? i : 0)
  psMark(S.fplans)
  psRedraw()
}
function psRedraw() {
  var a = document.activeElement
  if (S.root && a && /INPUT|TEXTAREA/.test(a.tagName) && S.root.contains(a)) return setTimeout(psRedraw, 800)
  if (S.root && S.unlocked) draw(S.root)
}
var psWarned = false
function psStatus(st) {
  if (st !== 'fail' || psWarned || !S || !S.root || !S.unlocked) return
  psWarned = true
  S.ftoast = { t: 'Saved here. Syncs when online' }
  clearTimeout(S.ftoastT); S.ftoastT = setTimeout(function () { S.ftoast = null; psRedraw() }, 3500)
  psRedraw()
}
function psKeep(keepOthers) {
  if (!S.fplans) return
  fSave()
  if (!psSave(S.fplans, keepOthers) && !S.psErr) { S.psErr = true; S.ftoast = { t: 'Couldn\u2019t keep plans on this device' } }
}
function fToast() {
  var t = S.ftoast
  return t ? '<div class="fi-toast" role="status">' + esc(t.t) + (t.undo ? '<button type="button" data-act="fundo">Undo</button>' : '') + '</div>' : ''
}
function fSave() { var p = fPlans()[S.fplan]; if (!p) return; PLANKEYS.forEach(function (k) { p.I[k] = S.I[k] }); p.retR = S.retR; p.ry = S.ry }
function fLoad(i) {
  fSave(); S.fplan = i; var p = S.fplans[i]
  PLANKEYS.forEach(function (k) { S.I[k] = p.I[k] })
  if (p.retR != null) setGrow(p.retR); else { S.retR = null; if (S.nom0 != null) S.I['Nominal Return'] = S.nom0; S.scen = 'basic' }
  S.ry = p.ry; S.raw = {}; S.rawTot = null; S.growOwn = false
}

function ryOn(c) { return /[XYZ]/.test(PL()) && S.ry != null && c.fa && S.ry !== c.fa.year }
function stopFor(c) { return S.ry == null ? null : c.R.A0 + (S.ry - c.R.Y0) }
function qExAt(c, t) { return qExAtI(c.I, c.sc, t) }

function qExAtI(I, sc, t) {
  var inf = num(I.Inflation), nom = num(I['Nominal Return']) + sc * num(I['Scenario Spread'])
  var r = (1 + nom) / (1 + inf) - 1, rc = 1 / (1 + inf) - 1, cgt = num(I['Capital Gains Tax'])
  var P0 = num(I['Portfolio Start']), Pb0 = num(I['Portfolio Cost Basis']) || P0, K0 = num(I['Hishtalmut Salaried Start']) + num(I['Hishtalmut Self-Employed Start'])
  var P = P0 * Math.pow(1 + r, t)
  return P + K0 * Math.pow(1 + r, t) + num(I['Money Market Start']) + num(I['Checking Start']) * Math.pow(1 + rc, t) - cgt * Math.max(0, P - Pb0)
}

function qYearInfo(c) {
  var R = c.R, wr = num(c.I['Withdrawal Rate']) || 0.03, ry = S.ry != null ? S.ry : (c.fa ? c.fa.year : R.Y0 + 14)
  var q = rowAt(R, ry)
  var o = { ry: ry, age: R.A0 + (ry - R.Y0), net: q.liqNet * wr / 12, gross: q.liq * wr / 12, cap: q.liqNet, capg: q.liq, ranOut: R.ranOut, lasts: R.ranOut == null }
  if (c.fa && ry === c.fa.year) { var g = qGT(c).free; o.net = Math.max(o.net, num(c.I['Monthly Spend in Retirement'])); if (g) o.gross = Math.max(o.gross, g.g); o.cap = o.net * 12 / wr; o.capg = o.gross * 12 / wr }
  return o
}
function qAreaYear(c, u) {
  u = u || 'mo'
  var R = c.R, I = c.I, wr = num(I['Withdrawal Rate']) || 0.03, goal = num(I['Monthly Spend in Retirement']), inf = qYearInfo(c), ry = inf.ry
  var W = S.pW || 360, H = S.pH || 150, T = 18, B = H - 20, L = 4, RR = W - 6
  var y0 = R.Y0, y1 = Math.min(R.Y0 + 33, Math.max(ry + 10, (c.fa ? c.fa.year : ry) + 4))
  if (PL() === 'X' && fPlans().length > 1) y1 = Math.min(R.Y0 + 33, Math.max(ry + 5, Math.max.apply(null, planAll().map(function (q) { return q.ry || ry })) + 1))
  var v = function (x) { return u === 'cap' ? x : x * wr / 12 }
  var pts = []
  for (var y = y0; y <= y1; y++) { var q = rowAt(R, y); pts.push({ y: y, tot: Math.max(0, v(q.liqNet)), ex: y <= ry ? Math.min(v(qExAt(c, y - y0)), Math.max(0, v(q.liqNet))) : null }) }
  var gl = u === 'cap' ? goal * 12 / wr : goal
  var top = Math.max(gl, inf.ry ? v(rowAt(R, ry).liqNet) : 0) * 1.08
  pts.forEach(function (p) { top = Math.max(top, p.tot * 1.06) })
  var X = function (y) { return L + (y - y0) / (y1 - y0) * (RR - L) }, Y = function (x) { return B - Math.min(x, top) / top * (B - T) }
  var pre = pts.filter(function (p) { return p.y <= ry }), post = pts.filter(function (p) { return p.y >= ry })
  var path = function (arr, key) { return arr.map(function (p) { return X(p.y).toFixed(1) + ' ' + Y(p[key]).toFixed(1) }).join('L') }
  var o = ['<svg class="fi-pch fi-qch" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Money by year">']
  var multiP = PL() === 'X' && fPlans().length > 1
  if (multiP) { var othL = planAll().filter(function (q) { return q.i !== S.fplan }), plY = {}; qPlanLines(othL, X, Y, function (x) { return u === 'cap' ? x * 12 / wr : x }, y1, RR, plY); o.push(plY.oth) }
  o.push('<path fill="' + (multiP ? '#e3ebfa' : QC3) + '" d="M' + path(post, 'tot') + 'L' + X(post[post.length - 1].y).toFixed(1) + ' ' + B + 'L' + X(ry).toFixed(1) + ' ' + B + 'Z"></path>')
  o.push('<path fill="' + QC2 + '" d="M' + path(pre, 'tot') + 'L' + pre.slice().reverse().map(function (p) { return X(p.y).toFixed(1) + ' ' + Y(p.ex).toFixed(1) }).join('L') + 'Z"></path>')
  o.push('<path fill="' + QC1 + '" d="M' + path(pre, 'ex') + 'L' + X(ry).toFixed(1) + ' ' + B + 'L' + X(y0).toFixed(1) + ' ' + B + 'Z"></path>')
  o.push('<line class="fi-qtg" x1="' + L + '" x2="' + RR + '" y1="' + Y(gl).toFixed(1) + '" y2="' + Y(gl).toFixed(1) + '"></line>')
  if (multiP) { o.push('<path class="fi-qtl2" style="stroke:' + planCol(S.fplan) + '" d="M' + path(pre, 'tot') + '"></path>'); o.push('<path class="fi-qtl2" style="stroke:' + planCol(S.fplan) + '" d="M' + path(post, 'tot') + '"></path>') } else o.push('<path class="fi-qtl2" d="M' + path(pts, 'tot') + '"></path>')
  if (!multiP) o.push('<line class="fi-qrl" x1="' + X(ry).toFixed(1) + '" x2="' + X(ry).toFixed(1) + '" y1="' + T + '" y2="' + B + '"></line>')
  var ryv = v(rowAt(R, ry).liqNet)
  if (c.fa && ry === c.fa.year) ryv = Math.max(ryv, gl)
  if (!qHid()) {
    var gLeft = PL() === 'X' && fPlans().length > 1
    o.push('<text class="fi-qgl2" x="' + (gLeft ? L + 2 : RR - 2) + '" y="' + (Y(gl) - 6).toFixed(1) + '" text-anchor="' + (gLeft ? 'start' : 'end') + '">Goal ' + qAmt(c, goal, u) + '</text>')
    var lx = X(ry), anc = lx < W * 0.3 ? 'start' : 'end'
    if (!(c.fa && ry === c.fa.year)) o.push('<text class="fi-qryl" x="' + (anc === 'end' ? lx - 8 : anc === 'start' ? lx + 8 : lx).toFixed(1) + '" y="' + Math.max(12, Y(ryv) - 9).toFixed(1) + '" text-anchor="' + anc + '">' + (u === 'cap' ? qS(ryv) : qMo(ryv)) + '</text>')
  }
  if (multiP) { o.push(plY.labels); o.push('<line class="fi-qrl" x1="' + X(ry).toFixed(1) + '" x2="' + X(ry).toFixed(1) + '" y1="' + (Y(ryv) + 5).toFixed(1) + '" y2="' + B + '"></line>') }
  o.push('<circle class="fi-qend"' + (multiP ? ' style="stroke:' + planCol(S.fplan) + '"' : '') + ' cx="' + X(ry).toFixed(1) + '" cy="' + Y(ryv).toFixed(1) + '" r="5"></circle>')
  o.push('<circle class="fi-qnow" cx="' + X(y0).toFixed(1) + '" cy="' + Y(pts[0].tot).toFixed(1) + '" r="4.5"></circle>')
  if (PL() === 'Y') {
    var step = (RR - L) / (y1 - y0)
    pts.forEach(function (p) { o.push('<rect class="fi-qhit" data-act="fry" data-v="' + p.y + '" x="' + (X(p.y) - step / 2).toFixed(1) + '" y="0" width="' + step.toFixed(1) + '" height="' + H + '"></rect>') })
  }
  var ax = [[L, 'start', 'Today'], [RR, 'end', String(y1)]]
  var rx = X(ry), ra = rx > RR - 40 ? 'end' : 'middle'
  o.push('<text class="fi-pax fi-qrax" x="' + (ra === 'end' ? RR : rx).toFixed(1) + '" y="' + (H - 3) + '" text-anchor="' + ra + '">' + ry + '</text>')
  ax.forEach(function (z) { if (z[1] === 'end' && rx > RR - 60) return; o.push('<text class="fi-pax" x="' + z[0].toFixed(1) + '" y="' + (H - 3) + '" text-anchor="' + z[1] + '">' + z[2] + '</text>') })
  o.push('</svg>')
  var zb = PL() === 'Z' ? '<div class="fi-qyarw" style="left:' + Math.min(Math.max(rx, 52), W - 52).toFixed(0) + 'px"><button type="button" data-act="fryn" data-v="-1" aria-label="One year earlier">\u2039</button><b data-act="frygoal" role="button" aria-label="Back to the goal year">' + ry + '</b><button type="button" data-act="fryn" data-v="1" aria-label="One year later">\u203a</button></div>' : ''
  return '<div class="fi-pchbox">' + o.join('') + zb + '</div>'
}
function qGrowRow() {
  var g = growNow(), pre = GROW.some(function (z) { return Math.abs(growPreset(z[2]) - g) < 0.0005 }), own = S.growOwn || !pre
  return '<div class="fi-qgrow"><div class="fi-qgrowh"><span>Market growth / yr, after inflation</span></div>' +
    '<div class="fi-pscen fi-qgrowp"><span class="fi-seg" role="group">' + GROW.map(function (z) { var r = growPreset(z[2]), on = !own && Math.abs(r - g) < 0.0005; return '<button type="button" data-act="fgrow" data-v="' + r.toFixed(5) + '" class="' + (on ? 'fi-on' : '') + '"><i class="fi-qgn">' + z[1] + ' </i><em>' + (r * 100).toFixed(1) + '%</em></button>' }).join('') +
    (own ? '<label class="fi-qgrowi fi-on"><input data-fret="1" inputmode="decimal" value="' + (S.rawRet != null ? esc(S.rawRet) : (g * 100).toFixed(1)) + '" aria-label="Your own market growth per year, after inflation"><i>%</i></label>' : '<button type="button" data-act="fgrowown">Own</button>') + '</span></div></div>'
}
function qPlanChips() {
  var ps = fPlans()
  return '<div class="fi-qpch">' + ps.map(function (p, i) {
    if (i === S.fplan && ps.length > 1) return '<label class="fi-on fi-qpchin" style="--pc:' + planCol(i) + '"><input data-fname="1" value="' + esc(p.name) + '" size="' + Math.max(3, p.name.length) + '" maxlength="14" aria-label="Plan name"><span aria-hidden="true">\u270e</span></label>'
    return '<button type="button" data-act="fplan" data-v="' + i + '" class="' + (i === S.fplan ? 'fi-on' : '') + '" style="--pc:' + planCol(i) + '">' + esc(p.name) + '</button>'
  }).join('') + (ps.length < 4 ? '<button type="button" data-act="fplanadd" class="fi-qpadd" aria-label="New plan">+</button>' : '') + (S.fplan !== 0 ? '<button type="button" class="fi-qpdel" data-act="fplandel">Delete</button>' : '') + '</div>'
}
function qYearStep(c) {
  var inf = qYearInfo(c), goal = c.fa && inf.ry === c.fa.year
  return '<div class="fi-prow fi-qystep"><span class="fi-prl">Retire in <em class="fi-qage">age ' + inf.age + '</em></span><span class="fi-qys"><button type="button" data-act="fryn" data-v="-1" aria-label="One year earlier">\u2212</button><b>' + inf.ry + '</b><button type="button" data-act="fryn" data-v="1" aria-label="One year later">+</button>' + (goal ? '' : '<button type="button" class="fi-qyg" data-act="frygoal">\u21ba ' + c.fa.year + '</button>') + '</span></div>'
}
var qMo = function (v) { return qHid() ? '<span class="fi-qdot">₪•••</span>' : '₪' + comma(Math.round(v / 10) * 10) }
function qHead2(c) {
  var sp = qSplit(c), fa = c.fa
  return '<div class="fi-qh2"><div class="fi-qh2a"><span class="fi-qh2l">If you stop today</span><b>' + qMo(sp.now.tot) + '<i>/mo net</i></b></div>' +
    '<div class="fi-qh2b"><span class="fi-qh2l">' + (fa ? 'Free at ' + fa.age + ' · ' + fa.year : 'Not before ' + MAXFREE) + '</span><b>' + qMo(sp.goal) + '<i>/mo net</i></b></div></div>'
}

function qKeyV(c, u) {
  var sp = qSplit(c), f = sp.free
  if (!f) return ''
  return '<div class="fi-qkv"><span><i style="background:' + QC1 + '"></i>From what you have <b>' + qGNone(c, u, f.ex) + '</b></span><span><i style="background:' + QC2 + '"></i>From what you\'ll invest <b>' + qGNone(c, u, f.dep) + '</b></span></div>'
}
function qKey(sp) { var f = sp.free || sp.rows[sp.rows.length - 1]
  return '<div class="fi-qkey"><span><i style="background:' + QC1 + '"></i>From what you have today</span><span><i style="background:' + QC2 + '"></i>From new deposits</span></div>' }

function qArea(c, u) {
  u = u || 'mo'
  var sp = qSplit(c), rows = sp.rows.slice(), f = sp.free, W = S.pW || 360, H = S.pH || 180, T = 16, B = H - 20, L = 4, RR = W - 6
  if (f) { rows = rows.filter(function (q) { return q.y < f.y - 1e-9 }); rows.push({ y: f.y, tot: f.tot, ex: f.ex, dep: f.dep }) }
  var x0 = rows[0].y, x1 = rows[rows.length - 1].y, top = Math.max(sp.goal, rows[rows.length - 1].tot) * (/[VXYZ]/.test(PL()) ? 1.04 : 1.12)
  var X = function (y) { return L + (y - x0) / Math.max(1e-9, x1 - x0) * (RR - L) }, Y = function (v) { return B - v / top * (B - T) }
  var ex = rows.map(function (q) { return X(q.y).toFixed(1) + ' ' + Y(q.ex).toFixed(1) }), tot = rows.map(function (q) { return X(q.y).toFixed(1) + ' ' + Y(q.tot).toFixed(1) })
  var o = ['<svg class="fi-pch fi-qch" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Monthly income by year">']

  var oneC = PL() === 'W' && !S.qtap
  if (oneC) o.push('<path fill="' + QC1 + '" d="M' + tot.join('L') + 'L' + X(x1).toFixed(1) + ' ' + B + 'L' + X(x0).toFixed(1) + ' ' + B + 'Z"></path>')
  else {
    o.push('<path fill="' + QC2 + '" d="M' + tot.join('L') + 'L' + ex.slice().reverse().join('L') + 'Z"></path>')
    o.push('<path fill="' + QC1 + '" d="M' + ex.join('L') + 'L' + X(x1).toFixed(1) + ' ' + B + 'L' + X(x0).toFixed(1) + ' ' + B + 'Z"></path>')
  }
  var Lq = PL(), calm = /[UVWXYZ]/.test(Lq)
  if (Lq !== 'W') o.push('<line class="fi-qtg" x1="' + L + '" x2="' + RR + '" y1="' + Y(sp.goal).toFixed(1) + '" y2="' + Y(sp.goal).toFixed(1) + '"></line>')
  var lr = rows[rows.length - 1]
  o.push('<path class="fi-qtl2" d="M' + tot.join('L') + '"></path>')
  if (!qHid() && (!calm || /[VXYZ]/.test(Lq))) {

    if (B - Y(lr.ex) >= 18) o.push('<text class="fi-qal fi-qal1" x="' + (RR - 8) + '" y="' + ((Y(lr.ex) + B) / 2 + 4).toFixed(1) + '" text-anchor="end">' + qAmt(c, lr.ex, u) + '</text>')
    if (Y(lr.ex) - Y(lr.tot) >= (/[VXYZ]/.test(Lq) ? 15 : 24)) o.push('<text class="fi-qal fi-qal2" x="' + (RR - 22) + '" y="' + ((Y(lr.tot) + 2 * Y(lr.ex)) / 3 + 5).toFixed(1) + '" text-anchor="end">' + qAmt(c, lr.dep, u) + '</text>')
  }
  if (f) o.push('<circle class="fi-qend" cx="' + X(f.y).toFixed(1) + '" cy="' + Y(f.tot).toFixed(1) + '" r="5"></circle>')
  if (!qHid() && calm) {
    var gx = (RR - 12), gy = (Lq === 'W' ? Y(f ? f.tot : sp.goal) - 10 : Y(sp.goal) - 8)
    o.push('<text class="fi-qgl2" x="' + gx + '" y="' + gy.toFixed(1) + '" text-anchor="end">' + (/[UVXYZ]/.test(Lq) ? 'Goal ' : '') + qAmt(c, sp.goal, u) + '</text>')
    if (Lq === 'W') o.push('<text class="fi-qgl3" x="' + (L + 2) + '" y="' + (Y(rows[0].tot) - 10).toFixed(1) + '">' + qAmt(c, rows[0].tot, u) + '</text>')
  }
  if (!qHid() && !calm && /[JLMNOPQUVWXYZ]/.test(PL())) {
    o.push('<text class="fi-qgl2" x="' + (RR - 12) + '" y="' + (Y(sp.goal) - 8).toFixed(1) + '" text-anchor="end">Goal' + (/[PQ]/.test(PL()) ? ' ' + qGNpair(c, u, 'free') : PL() === 'O' ? '' : ' ' + qAmt(c, sp.goal, u) + (u === 'cap' ? '' : '/mo')) + '</text>')
    if (!/[OPQ]/.test(PL())) o.push('<text class="fi-qtl3" x="' + (L + 10) + '" y="' + Math.min(B - 6, Y(rows[0].tot) + 20).toFixed(1) + '">' + qAmt(c, rows[0].tot, u) + '</text>')
  }
  o.push('<circle class="fi-qnow" cx="' + X(x0).toFixed(1) + '" cy="' + Y(rows[0].tot).toFixed(1) + '" r="4.5"></circle>')
  if (PL() === 'N') {
    var yr = sp.rows, step = (RR - L) / Math.max(1, x1 - x0)
    if (S.qsel != null) { var sq = yr.filter(function (q) { return q.y === S.qsel })[0]; if (sq) o.push('<line class="fi-qsel" x1="' + X(sq.y).toFixed(1) + '" x2="' + X(sq.y).toFixed(1) + '" y1="' + T + '" y2="' + B + '"></line><circle class="fi-qseld" cx="' + X(sq.y).toFixed(1) + '" cy="' + Y(sq.tot).toFixed(1) + '" r="5"></circle>') }
    yr.forEach(function (q) { o.push('<rect class="fi-qhit" data-act="fyr" data-v="' + q.y + '" x="' + (X(q.y) - step / 2).toFixed(1) + '" y="0" width="' + step.toFixed(1) + '" height="' + B + '"></rect>') })
  }
  ;[[L, 'start', 'Today'], [RR, 'end', c.fa ? (/[VXYZ]/.test(PL()) ? String(c.fa.year) : 'Age ' + c.fa.age + ' · ' + c.fa.year) : String(x1)]].forEach(function (z) { o.push('<text class="fi-pax" x="' + z[0].toFixed(1) + '" y="' + (H - 3) + '" text-anchor="' + z[1] + '">' + z[2] + '</text>') })
  o.push('</svg>')
  return '<div class="fi-pchbox">' + o.join('') + '</div>'
}

function qBars2(c) {
  var sp = qSplit(c), f = sp.free || sp.rows[sp.rows.length - 1], mx = Math.max(f.tot, sp.goal)
  var bar = function (lbl, q) {
    var h1 = q.ex / mx * 100, h2 = q.dep / mx * 100
    return '<div class="fi-qb2"><div class="fi-qb2c"><div class="fi-qb2s">' +
      (q.dep > 1 ? '<i class="fi-qb2d" style="height:' + h2.toFixed(1) + '%"><em class="fi-m">' + qMo(q.dep) + '</em></i>' : '') +
      '<i class="fi-qb2e" style="height:' + h1.toFixed(1) + '%"><em class="fi-m">' + qMo(q.ex) + '</em></i></div></div><div class="fi-qb2l">' + lbl + '</div></div>'
  }
  return '<div class="fi-qb2w">' + bar('Today', sp.now) + bar(c.fa ? 'At ' + c.fa.age + ' · ' + c.fa.year : 'Later', f) + '</div>'
}

function qSlideOut(c) {
  var sp = qSplit(c), n = sp.rows.length, i = Math.max(0, Math.min(n - 1, S.qyi == null ? 0 : S.qyi)), q = sp.rows[i], last = i === n - 1 && sp.free
  if (last) q = { y: c.fa.year, age: c.fa.age, tot: sp.free.tot, ex: sp.free.ex, dep: sp.free.dep }
  var w1 = q.ex / sp.goal * 100, w2 = q.dep / sp.goal * 100
  return '<div class="fi-qs3h">' + (i === 0 ? 'If you stop today' : 'If you stop at ' + q.age + ' · ' + q.y) + (last ? ' <em>· free</em>' : '') + '</div>' +
    '<div class="fi-qs3n"><b class="fi-m">' + qMo(q.tot) + '</b><span>/mo net</span></div>' +
    '<span class="fi-qs3b"><i style="width:' + w1.toFixed(1) + '%;background:' + QC1 + '"></i><i style="width:' + w2.toFixed(1) + '%;background:' + QC2 + '"></i></span><div class="fi-qs3g">of ' + qMo(sp.goal) + '/mo goal</div>' +
    '<div class="fi-qs3r"><span><i style="background:' + QC1 + '"></i>Money you have now <b class="fi-m">' + qMo(q.ex) + '</b></span><span><i style="background:' + QC2 + '"></i>Future deposits <b class="fi-m">' + qMo(q.dep) + '</b></span></div>'
}
function qSlide(c) {
  var sp = qSplit(c), n = sp.rows.length, i = S.qyi == null ? 0 : Math.max(0, Math.min(n - 1, S.qyi))
  return '<div class="fi-qs3" ><div data-out="qslo">' + qSlideOut(c) + '</div><input type="range" class="fi-qs3i" data-qslide="1" min="0" max="' + (n - 1) + '" step="1" value="' + i + '" aria-label="Year you stop"><div class="fi-qs3a"><span>Today</span><span>' + (c.fa ? 'Age ' + c.fa.age : '') + '</span></div></div>'
}
function drawMoney(c, priv) {
  var L = PL(), sp = qSplit(c), top
  if (L === 'G') top = qHead2(c) + '<div class="fi-pchw fi-qchw" data-out="qarea">' + qArea(c) + '</div>' + qKey(sp)
  else if (L === 'H') top = qHead2(c) + '<div data-out="qbars2">' + qBars2(c) + '</div>' + qKey(sp)
  else top = qSlide(c)
  return '<div class="fi-pa fi-q fi-qM fi-q' + L + (qHid() ? ' fi-qhid' : '') + '"><div class="fi-qcorner">' + priv + '</div><div class="fi-qtop fi-qtopM">' + top + '</div><div class="fi-qrh">Balances today</div>' + qRows(c) +
    '<div class="fi-err fi-perr" data-out="err">' + errHtml() + '</div></div>'
}

var qUnit = function () {
  if (S.qunit) return S.qunit
  try { S.qunit = localStorage.getItem('fiunit') === 'cap' ? 'cap' : 'mo' } catch (e) { S.qunit = 'mo' }
  return S.qunit
}
function qCapOf(c, v) { return (v * 12) / (num(c.I['Withdrawal Rate']) || 0.03) }
function qAmt(c, v, u) { return u === 'cap' ? qS(qCapOf(c, v)) : qMo(v) }
function qUnitTxt(u) { return u === 'cap' ? '' : '<i>/mo</i>' }
function qYearHead(c, u) {
  var inf = qYearInfo(c)
  var cv = function (x) { return qHid() ? '₪•••' : qS(x) }
  var early = c.fa && inf.ry < c.fa.year, goal = num(c.I['Monthly Spend in Retirement']), wr = num(c.I['Withdrawal Rate']) || 0.03
  return '<div class="fi-qh3b fi-qh3v"><span>In ' + inf.ry + '</span><b>' + (u === 'cap' ? cv(inf.cap) : qGNone(c, 'mo', inf.net)) + '</b>' +
    (early ? '<em>of ' + (u === 'cap' ? cv(goal * 12 / wr) : qGNone(c, 'mo', goal)) + ' net</em>' : '<em>net</em><span class="fi-qgnd">·</span><span class="fi-qgng">' + (u === 'cap' ? cv(inf.capg) : qGNone(c, 'mo', inf.gross)) + '</span><em>gross</em>') +
    '</div></div>'
}

function qLastLine(c, inf) {
  var goal = num(c.I['Monthly Spend in Retirement'])
  return '<div class="fi-qlastl ' + (inf.lasts ? 'fi-good' : 'fi-bad') + '">Spending ' + qGNone(c, 'mo', goal) + '/mo ' + (inf.lasts ? 'lasts for life' : 'runs out at ' + inf.ranOut) + '</div>'
}

function qHead4(c, u) {
  var fa = c.fa, sp = qSplit(c), unit = u === 'cap' ? '' : '<em>/mo</em>'
  if (ryOn(c)) { var yi = qYearInfo(c), early = fa && yi.ry < fa.year
    return '<div class="fi-qh3 fi-qh4' + (early ? ' fi-qearly' : '') + '"><div class="fi-qh3a"><b>Retire at ' + yi.age + '</b><span>\u00b7 ' + yi.ry + '</span></div><div class="fi-qh3b fi-qh4b"><b>' + qGNone(c, u, yi.net) + '</b>' + unit + (early ? '<span class="fi-q4of">of ' + qGNone(c, u, sp.goal) + '</span>' : '') + '</div></div>' }
  return '<div class="fi-qh3 fi-qh4"><div class="fi-qh3a"><b>' + (fa ? 'Retire at ' + fa.age : 'Not before ' + MAXFREE) + '</b><span>' + (fa ? '\u00b7 ' + fa.year : '') + '</span></div><div class="fi-qh3b fi-qh4b"><span>If today</span><b>' + qGNone(c, u, sp.now.tot) + '</b>' + (u === 'cap' ? '<em>net</em>' : unit) + '</div></div>'
}
function qHead3(c, u) {
  if (q4()) return qHead4(c, u)
  var sp = qSplit(c), fa = c.fa, yrs = fa ? faYrs(fa) : 0
  if (ryOn(c)) { var yi = qYearInfo(c), early = fa && yi.ry < fa.year; return '<div class="fi-qh3' + (early ? ' fi-qearly' : '') + '"><div class="fi-qh3a"><b>' + 'Retire at ' + yi.age + '</b><span>' + yi.ry + '<i class="fi-qyrs"> · in ' + Math.max(0, yi.ry - c.R.Y0) + ' years</i>' + qPN() + '</span></div>' +
    (PL() === 'P' ? '' : qYearHead(c, u) ) }
  return '<div class="fi-qh3"><div class="fi-qh3a"><b>' + (fa ? 'Retire at ' + fa.age : 'Not before ' + MAXFREE) + '</b><span>' + (fa ? fa.year + '<i class="fi-qyrs"> · in ' + yrs + ' years</i>' : '') + qPN() + '</span></div>' +
    (PL() === 'Z' && fPlans().length > 1 && !ryOn(c) ? qPlanVs(c) + '</div>' : ryOn(c) ? qYearHead(c, u) : /[VXYZ]/.test(PL()) ? '<div class="fi-qh3b fi-qh3v"><span>Retire today</span><b>' + qAmt(c, sp.now.tot, u) + '</b><em>net</em><span class="fi-qgnd">·</span><span class="fi-qgng">' + qGNone(c, u, qGT(c).now.g) + '</span><em>gross</em></div></div>' : (PL() === 'P' ? '' : '<div class="fi-qh3b"><span>' + (u === 'cap' ? 'Capital today' : /[UVWXYZ]/.test(PL()) ? 'If you retire today' : 'If you stop today') + '</span><b>' + qAmt(c, sp.now.tot, u) + (PL() === 'Q' ? '' : qUnitTxt(u)) + '</b><em>' + (/[OQUVWXYZ]/.test(PL()) ? 'net' : 'after tax') + '</em>' + (/[QUVWXYZ]/.test(PL()) ? '<span class="fi-qgnd">·</span><span class="fi-qgng">' + qGNone(c, u, qGT(c).now.g) + '</span><em>gross' + (u === 'cap' || /[UVWXYZ]/.test(PL()) ? '' : ' /mo') + '</em>' : '') + '</div>') + '</div>')
}
function qUnitToggle() {
  var u = qUnit()
  return '<span class="fi-qtg2" role="group" aria-label="Show as">' + [['mo', 'Monthly'], ['cap', 'Capital']].map(function (z) {
    return '<button type="button" data-act="funit" data-v="' + z[0] + '" class="' + (z[0] === u ? 'fi-on' : '') + '" aria-pressed="' + (z[0] === u) + '">' + z[1] + '</button>'
  }).join('') + '</span>'
}
function qBars3(c, u, both) {
  var sp = qSplit(c), f = sp.free || sp.rows[sp.rows.length - 1], mx = Math.max(f.tot, sp.goal)
  var bar = function (lbl, q) {
    var h1 = q.ex / mx * 100, h2 = q.dep / mx * 100
    var top = both ? '<div class="fi-qb3t"><b class="fi-m">' + qMo(q.tot) + '</b><span>/mo</span><em class="fi-m">' + qS(qCapOf(c, q.tot)) + ' capital</em></div>' : q.dep > 1 ? '<div class="fi-qb3t fi-qb3s"><b class="fi-m">' + qAmt(c, q.tot, u) + '</b>' + (u === 'cap' ? '' : '<span>/mo</span>') + '</div>' : '<div class="fi-qb3t fi-qb3s"></div>'
    var inner = both && q.dep <= 1 ? '' : '<em class="fi-m">' + qAmt(c, q.ex, both ? 'mo' : u) + '</em>'
    return '<div class="fi-qb2">' + top + '<div class="fi-qb2c"><div class="fi-qb2s">' +
      (q.dep > 1 ? '<i class="fi-qb2d" style="height:' + h2.toFixed(1) + '%"><em class="fi-m">' + qAmt(c, q.dep, both ? 'mo' : u) + '</em></i>' : '') +
      '<i class="fi-qb2e" style="height:' + h1.toFixed(1) + '%">' + inner + '</i></div></div><div class="fi-qb2l">' + lbl + '</div></div>'
  }
  return '<div class="fi-qb2w' + (both ? ' fi-qb3w' : '') + '">' + bar('Today', sp.now) + bar(c.fa ? 'At ' + c.fa.age + ' · ' + c.fa.year : 'Later', f) + '</div>'
}
function drawRetire(c, priv) {
  var L = PL(), u = L === 'K' ? 'mo' : qUnit(), sp = qSplit(c), pic
  if (L === 'L') pic = '<div class="fi-pchw fi-qchw" data-out="qarea">' + qArea(c, u) + '</div>'
  else pic = '<div>' + qBars3(c, u, L === 'K') + '</div>'
  var right = (L === 'K' ? '' : qUnitToggle()) + priv
  return '<div class="fi-pa fi-q fi-qM fi-qR fi-q' + L + (qHid() ? ' fi-qhid' : '') + '"><div class="fi-qcorner">' + right + '</div><div class="fi-qtop fi-qtopM">' + qHead3(c, u) + pic + qKey(sp) + '</div><div class="fi-qrh">Balances today</div>' + qRows(c) +
    '<div class="fi-err fi-perr" data-out="err">' + errHtml() + '</div></div>'
}

function qDepMo(I) { return num(I['Monthly Investment']) + num(I['Hishtalmut Salaried Monthly']) + num(I['Hishtalmut Self-Employed Monthly']) + num(I['Money Market Monthly']) }
function qGT(c) {
  var R = c.R, sp = qSplit(c), wr = num(c.I['Withdrawal Rate']) || 0.03, s0 = R.S[0], mo = function (v) { return (v * wr) / 12 }
  var t0 = { g: mo(s0.liq), n: mo(s0.liqNet) }; t0.t = t0.g - t0.n
  var t1 = null
  if (c.fa) { var a = atAge(R, c.fa.f), liq = a.P + a.K + a.C, k = a.liqNet > 0 ? liq / a.liqNet : 1; t1 = { n: sp.goal }; t1.g = t1.n * k; t1.t = t1.g - t1.n }
  return { now: t0, free: t1 }
}

function qTapCard(c, u) {
  var sp = qSplit(c), f = sp.free, g = qGT(c).free, fa = c.fa
  if (!f || !g) return ''
  if (/[VXYZ]/.test(PL())) return '<div class="fi-qtap fi-qtap1" data-act="ftap"><b>At ' + fa.age + ' · ' + fa.year + '</b><span class="fi-qtapn">' + qGNone(c, u, g.n) + ' net · ' + qGNone(c, u, g.g) + ' gross' + (u === 'cap' ? '' : ' /mo') + '</span></div>'
  return '<div class="fi-qtap" data-act="ftap"><b>At ' + fa.age + ' · ' + fa.year + '</b>' +
    '<span><i style="background:' + QC1 + '"></i>' + qGNone(c, u, f.ex) + ' from today\'s money</span>' +
    '<span><i style="background:' + QC2 + '"></i>' + qGNone(c, u, f.dep) + ' from new deposits</span>' +
    '<span class="fi-qtapn">' + qGNone(c, u, g.n) + ' net · ' + qGNone(c, u, g.g) + ' gross' + (u === 'cap' ? '' : ' /mo') + '</span></div>'
}

function qGNone(c, u, v) { return qHid() ? '₪•••' : u === 'cap' ? qS(qCapOf(c, v)) : qMo(v) }
function qGNpair(c, u, which) {
  var g = qGT(c)[which]
  return g ? qGNone(c, u, g.n) + ' net <tspan class="fi-qglg">· ' + qGNone(c, u, g.g) + ' gross</tspan>' : ''
}

function qGNline(c, u) {
  var g = qGT(c).now
  return '<div class="fi-qgn"><span>' + (u === 'cap' ? 'Capital today' : 'If you stop today') + '</span><b>' + qGNone(c, u, g.n) + '</b><em>net</em><span class="fi-qgnd">·</span><span class="fi-qgng">' + qGNone(c, u, g.g) + '</span><em>gross' + (u === 'cap' ? '' : ' /mo') + '</em></div>'
}
function qLine1(c) {
  return '<div class="fi-qln">You invest <b class="fi-m">' + qMo(qDepMo(c.I)) + '/mo</b><span>·</span>all after tax</div>'
}
function qYearCard(c, u) {
  var sp = qSplit(c), y = S.qsel
  if (y == null) return '<div class="fi-qyc fi-qyc0">Tap a year on the chart</div>'
  var q = sp.rows.filter(function (r) { return r.y === y })[0]
  if (!q) return ''
  return '<div class="fi-qyc"><b>' + q.y + ' · age ' + q.age + '</b><span><em class="fi-m">' + qMo(q.tot) + '</em>/mo net</span><span><em class="fi-m">' + qS(qCapOf(c, q.tot)) + '</em> capital</span><span><i style="background:' + QC1 + '"></i><em class="fi-m">' + qAmt(c, q.ex, u) + '</em>from today</span><span><i style="background:' + QC2 + '"></i><em class="fi-m">' + qAmt(c, q.dep, u) + '</em>from deposits</span></div>'
}
function qTable(c, u) {
  var g = qGT(c), f = g.free, cap = u === 'cap', h = qHid(), v = function (x) { return x == null ? '—' : h ? '₪•••' : cap ? qS(qCapOf(c, x)) : qMo(x) }
  var row = function (l, a, b, cls) { return '<tr class="' + (cls || '') + '"><th>' + l + '</th><td class="fi-m">' + a + '</td><td class="fi-m">' + b + '</td></tr>' }
  return '<table class="fi-qtb"><thead><tr><th></th><th>Today</th><th>' + (c.fa ? 'At ' + c.fa.age : 'Later') + '</th></tr></thead><tbody>' +
    row('Gross' + (cap ? '' : ' /mo'), v(g.now.g), f ? v(f.g) : '—') + row('Net' + (cap ? '' : ' /mo'), v(g.now.n), f ? v(f.n) : '—', 'fi-qtbn') +
    row('You invest /mo', h ? '₪•••' : '₪' + Math.round(qDepMo(c.I)).toLocaleString('en-US'), '<span class="fi-qtbx">stops</span>', 'fi-qtbi') + '</tbody></table>'
}
function drawTakes(c, priv) {
  var L = PL(), u = qUnit(), sp = qSplit(c), extra = '', below = ''
  if (L === 'M') extra = qLine1(c)
  if (L === 'N') below = '<div data-out="qyc">' + qYearCard(c, u) + '</div>'
  var now = c.R.S[0], open = !!S.qbal, planTxt = /[PQUVWXYZ]/.test(L) ? (qHid() ? '₪•••' : '₪' + Math.round(qDepMo(c.I)).toLocaleString('en-US')) + '/mo · ' + esc(scLabel()) : L === 'N' ? 'deposits ' + (qHid() ? '₪•••' : '₪' + Math.round(qDepMo(c.I)).toLocaleString('en-US')) + '/mo · ' + esc(scLabel()) : esc(scLabel())
  if (L === 'O') below = qTable(c, u)
  if (L === 'P') below = qGNline(c, u)
  var calmT = /[UVWXYZ]/.test(L)
  if (calmT && S.qtap && !ryOn(c) && !/[XYZ]/.test(L)) below = qTapCard(c, u)
  var bal = '<div class="fi-qrs fi-qbal' + (open ? ' fi-open' : '') + '">' + qRow('<span>🏦</span>', /[UVWXYZ]/.test(L) ? 'Balances' : 'Balances today', /[OPQUVWXYZ]/.test(L) ? '' : 'incl. pension', qS(/[OPQUVWXYZ]/.test(L) ? now.T - now.N : now.T), 'data-act="fbal" aria-expanded="' + open + '"') + '</div>'
  var acc = open ? '<div class="fi-qrs fi-qacc' + (/[VXYZ]/.test(L) ? ' fi-qacc2' : '') + '">' + QACC.map(function (a) { return qRow(/[VXYZ]/.test(L) ? '' : '<i style="background:' + a[2] + '"></i>', a[0], a[3] && (/[VXYZ]/.test(L) ? 'not counted' : 'from ' + c.R.acc + ', not counted'), qS(now[a[1]])) }).join('') + '</div>' : ''
  var rows = bal + acc + '<div class="fi-qrs fi-qrs2">' + qRow('<span>⚙</span>', 'Plan', '', planTxt, 'data-ptab="in"') + '</div>'
  if (/[VWXYZ]/.test(L)) {
    bal = '<div class="fi-qrs fi-qbal fi-qplain' + (open ? ' fi-open' : '') + '">' + qRow('', /[VXYZ]/.test(L) ? '<i class="fi-qsq" style="background:' + (L === 'X' && /^[134]$/.test(S.opts.fc || '') ? qGreens()[0] : QC1) + '"></i>You have' : 'Balances', '', qS(now.T - now.N), 'data-act="fbal" aria-expanded="' + open + '"') + '</div>'
    rows = bal + acc + (L === 'Y' && fPlans().length > 1 ? qPlanRows(c) : /[VXYZ]/.test(L) ? '<div class="fi-qrs fi-qplain fi-qplanrow">' + qRow('', '<i class="fi-qsq" style="background:' + (L === 'X' && /^[134]$/.test(S.opts.fc || '') ? qGreens()[1] : QC2) + '"></i>You invest', '', (qHid() ? '₪•••' : '₪' + Math.round(qDepMo(c.I)).toLocaleString('en-US')) + '/mo', 'data-ptab="in"') + '</div>' : '')
  }
  return '<div class="fi-pa fi-q fi-qM fi-qR fi-qL fi-qT fi-q' + L + (/[XYZ]/.test(L) ? ' fi-qV' : '') + (qHid() ? ' fi-qhid' : '') + '"><div class="fi-qcorner">' + qUnitToggle() + priv + (L === 'W' ? '<button type="button" class="fi-qgear" data-ptab="in" aria-label="Plan">\u2699\ufe0e</button>' : '') + '</div><div class="fi-qtop fi-qtopM">' + qHead3(c, u) + extra +
    '<div class="fi-pchw fi-qchw"' + (calmT && !/[XYZ]/.test(L) && !ryOn(c) ? ' data-act="ftap" role="button" aria-label="Show the split at the goal"' : '') + ' data-out="qarea">' + qChartFor(c, u, L) + '</div>' + (q4() ? '<div data-out="qpkey">' + qPlanRows4() + '</div>' : L === 'X' && fPlans().length > 1 ? '<div data-out="qpkey">' + qPlanKey() + '</div>' : '') + (/[VWXYZ]/.test(L) ? '' : qKey(sp)) + below + '</div>' + rows +
    '<div class="fi-err fi-perr" data-out="err">' + errHtml() + '</div></div>'
}
function drawCalm(c, priv) {
  var L = PL(), v = S.ptab === 'in' ? 'in' : 'plan', top, hd = ''
  if (v !== 'in' && /[GHI]/.test(L)) return drawMoney(c, priv)
  if (v !== 'in' && /[JKL]/.test(L)) return drawRetire(c, priv)
  if (v !== 'in' && /[MNOPQUVWXYZ]/.test(L)) return drawTakes(c, priv)
  if (v === 'in' && /[UVWXYZ]/.test(L)) {
    return '<div class="fi-pa fi-q fi-qv-in fi-qv-in2' + (qHid() ? ' fi-qhid' : '') + (S.invOpen ? ' fi-qinvopen' : '') + '"><div class="fi-phd fi-qhd"><div class="fi-qbk"><button type="button" class="fi-qbkb" data-ptab="plan" aria-label="Back"><svg width="11" height="18" viewBox="0 0 11 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2 2 9l7 7"/></svg></button><b>Your plan</b></div><span class="fi-qr">' + priv + '</span></div>' +
      '<div class="fi-qin">' + (/[XYZ]/.test(L) ? qPlanChips() : '<div class="fi-qres" data-out="qres">' + qRes(c) + '</div>') + (/[XYZ]/.test(L) ? '<div data-out="qystep">' + qYearStep(c) + '</div>' : '') +
      (/[XYZ]/.test(L) ? '<div class="fi-prow fi-qinvx"><span class="fi-prl">You invest / mo</span><span class="fi-prv"><i>₪</i><input data-ftot="1" inputmode="decimal" autocomplete="off" value="' + (S.rawTot != null ? esc(S.rawTot) : Math.round(qDepMo(S.I)).toLocaleString('en-US')) + '" aria-label="You invest per month, total"><button type="button" class="fi-qinvb' + (S.invOpen ? ' fi-open' : '') + '" data-act="finvx" aria-expanded="' + !!S.invOpen + '" aria-label="Show the four parts">\u203a</button></span></div>' + (S.invOpen ? '<div class="fi-qig">' + QINV.map(function (k) { return prow(k[0], k[1].replace('Study fund · ', 'Study fund ')) }).join('') + '</div>' : '') : '<div class="fi-qscl fi-qsclr"><span>You invest</span><b data-out="qinv">' + qInvTot(c) + '</b></div>')
      + (/[XYZ]/.test(L) ? '' : '<div class="fi-prows">' + QINV.map(function (k) { return prow(k[0], k[1]) }).join('') + '</div>') +
      (/[XYZ]/.test(L) ? qGrowRow() : '<div class="fi-qscl">Returns</div>' + pScen()) +
      '<div class="fi-prows">' + prow('Monthly Spend in Retirement', /[XYZ]/.test(L) ? 'Goal spend / mo · all plans' : 'Spend / mo') +
      (/[XYZ]/.test(L) ? '<div class="fi-qlinks"><button type="button" data-act="info">How it\u2019s calculated \u203a</button></div></div></div>' :
      '<button type="button" class="fi-prow fi-pall" data-act="sheetall"><span class="fi-prl">All inputs</span><span class="fi-pchev" aria-hidden="true">\u203a</span></button>' +
      '<button type="button" class="fi-prow fi-pall" data-act="info"><span class="fi-prl">How it\u2019s calculated</span><span class="fi-pchev" aria-hidden="true">\u203a</span></button></div></div>') +
      '<div class="fi-err fi-perr" data-out="err">' + errHtml() + '</div></div>'
  }
  if (v === 'in') {
    var fa = c.fa
    return '<div class="fi-pa fi-q fi-qv-in' + (qHid() ? ' fi-qhid' : '') + '"><div class="fi-phd fi-qhd"><div class="fi-qbk"><button type="button" class="fi-qbkb" data-ptab="plan" aria-label="Back"><svg width="11" height="18" viewBox="0 0 11 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2 2 9l7 7"/></svg></button><b>Plan</b></div><span class="fi-qr">' + priv + '</span></div>' +
      '<div class="fi-qin"><div class="fi-qres" data-out="qres">' + qRes(c) + '</div><div class="fi-qscl">Market returns</div>' + pScen() + '<div class="fi-prows">' + Q3.map(function (k) { return prow(k[0], k[1]) }).join('') +
      '<button type="button" class="fi-prow fi-pall" data-act="sheetall"><span class="fi-prl">All inputs</span><span class="fi-pchev" aria-hidden="true">\u203a</span></button>' +
      '<button type="button" class="fi-prow fi-pall" data-act="info"><span class="fi-prl">How it\u2019s calculated</span><span class="fi-pchev" aria-hidden="true">\u203a</span></button></div></div>' +
      '<div class="fi-err fi-perr" data-out="err">' + errHtml() + '</div></div>'
  }
  var md = L === 'E' ? 'have' : L === 'F' ? qMode() : 'free'
  top = md === 'have' ? qHaveTop(c) : qFreeTop(c)
  var extra = L === 'E' ? '<div class="fi-qrs fi-qrs0">' + qRow('<span>🏁</span>', c.fa ? 'Free at ' + c.fa.age : 'Free', '', c.fa ? c.fa.year + ' · in ' + faYrs(c.fa) + 'y' : '', 'data-act="info"') + '</div>' : ''
  var right = (L === 'F' ? qToggle() : '') + priv
  return '<div class="fi-pa fi-q fi-q' + L + ' fi-qm-' + md + (qHid() ? ' fi-qhid' : '') + '"><div class="fi-qcorner">' + right + '</div>' + top + extra + qRows(c) +
    '<div class="fi-err fi-perr" data-out="err">' + errHtml() + '</div></div>'
}
var QINV = [['Monthly Investment', 'Stocks'], ['Hishtalmut Salaried Monthly', 'Study fund · salaried'], ['Hishtalmut Self-Employed Monthly', 'Study fund · self-employed'], ['Money Market Monthly', 'Money market']]
function qInvTot(c) { return qHid() ? '₪•••' : '₪' + Math.round(qDepMo(S.I)).toLocaleString('en-US') + '/mo' }
function qRes(c) {
  if (ryOn(c)) { var yi = qYearInfo(c), early = c.fa && yi.ry < c.fa.year; return '<b' + (early ? ' class="fi-qearlyb"' : '') + '>Retire at ' + yi.age + '</b><span>' + yi.ry + ' · ' + qGNone(c, 'mo', yi.net) + '/mo net</span><span class="fi-qlast ' + (yi.lasts ? 'fi-good' : 'fi-bad') + '">' + (yi.lasts ? 'Your spend lasts' : 'runs out at ' + yi.ranOut) + '</span>' }
  var fa = c.fa
  return '<b>' + (fa ? (/[UVWXYZ]/.test(PL()) ? 'Retire at ' : 'Free at ') + fa.age : 'Not before ' + MAXFREE) + '</b><span>' + (fa ? fa.year + ' · in ' + faYrs(fa) + ' years' : '') + '</span>' + chip(c)
}
function drawPhoneInner(c, priv) {
  if (/[D-Z]/.test(PL())) return drawCalm(c, priv)
  var v = S.ptab,
    L = PL(),
    body,
    hd
  hd =
    L === 'C' && v === 'plan'
      ? '<div class="fi-ptwo" data-out="ptwo">' + pTwoHtml(c) + '</div>'
      : '<div class="fi-phero" data-out="phero">' + pHeroHtml(c) + '</div>'
  if (v === 'in')
    body =
      '<div class="fi-pview fi-pview-in"><div class="fi-prows">' +
      KEY4.map(function (k) {
        return prow(k[0], k[1])
      }).join('') +
      '<button type="button" class="fi-prow fi-pall" data-act="sheetall"><span class="fi-prl">All inputs</span><span class="fi-pchev" aria-hidden="true">\u203a</span></button></div></div>'
  else if (v === 'acct') body = '<div class="fi-pview fi-pview-acct" data-out="pacct">' + pAcctHtml(c) + '</div>'
  else if (L === 'B')
    body =
      '<div class="fi-pview fi-pview-plan fi-play-b"><div class="fi-pbarw" data-out="pbar">' +
      pBarHtml(c) +
      '</div><div class="fi-ptlw" data-out="ptl">' +
      pTlHtml(c) +
      '</div>' +
      pInv(false) +
      pScen() +
      '</div>'
  else if (L === 'C')
    body =
      '<div class="fi-pview fi-pview-plan fi-play-c"><div class="fi-pringw" data-out="pring">' +
      pRingHtml(c) +
      '</div><div class="fi-pchw" data-out="pbars">' +
      pBarsHtml(c) +
      '</div>' +
      pInv(false) +
      pScen() +
      '</div>'
  else
    body =
      '<div class="fi-pview fi-pview-plan fi-play-a"><div class="fi-pbarw" data-out="pbar">' +
      pBarHtml(c) +
      '</div><div class="fi-pchw" data-out="pline">' +
      pLineHtml(c) +
      '</div>' +
      '<div class="fi-pstats">' +
      pInv(true) +
      '<div class="fi-pstr" data-out="pstats">' +
      pStatsHtml(c) +
      '</div></div>' +
      pScen() +
      '</div>'
  return (
    '<div class="fi-pa fi-pl-' +
    L +
    '"><div class="fi-phd">' +
    hd +
    priv +
    '</div>' +
    body +
    '<div class="fi-err fi-perr" data-out="err">' +
    errHtml() +
    '</div>' +
    '<nav class="fi-ptb" role="tablist" aria-label="Finance views">' +
    PTABS.map(function (t) {
      var on = t[0] === v
      return (
        '<button type="button" role="tab" class="fi-ptab' +
        (on ? ' fi-on' : '') +
        '" data-ptab="' +
        t[0] +
        '" aria-selected="' +
        on +
        '"><span class="fi-ptico" aria-hidden="true">' +
        t[2] +
        '</span><span class="fi-ptlb">' +
        t[1] +
        '</span></button>'
      )
    }).join('') +
    '</nav></div>'
  )
}
function fitPhone(root, c) {
  var el = root.querySelector('.fi-pchbox') || root.querySelector('.fi-qU .fi-qchw, .fi-qV .fi-qchw, .fi-qW .fi-qchw'),
    w = el && el.clientWidth,
    h = el && el.clientHeight
  if (w && h && (Math.abs(w - S.pW) > 3 || Math.abs(h - S.pH) > 3)) {
    S.pW = Math.round(w)
    S.pH = Math.max(/[UVWXYZ]/.test(PL()) ? 70 : 110, Math.round(h))
    var reg = el.classList.contains('fi-qchw') ? el : el.parentNode,
      k = reg && reg.getAttribute('data-out')
    if (k && REG[k]) reg.innerHTML = REG[k](c || compute())
  }
}

function sheetHtml(c) {
  var sh = S.sheet
  if (sh === 'all' && !phoneA()) sh = null
  if (!sh) return ''
  var head, bodyH
  if (sh === 'info') {
    head = '<h3>How this is calculated</h3>'
    bodyH =
      '<p class="fi-shp" data-rule="1">' +
      ruleText(c) +
      '</p><p class="fi-shp">Range ' +
      fmtAge(c.faA) +
      ' (ambitious) \u2013 ' +
      fmtAge(c.faC) +
      ' (careful).</p>' +
      '<p class="fi-shp fi-mut">Updated from Notion \u00b7 ' +
      esc(ago(S.data.fetchedAt)) +
      '</p><p class="fi-shp fi-mut" data-disc="1">Planning estimate, not financial advice. Amounts in today\u2019s shekels.</p>'
  } else {
    if (GN.indexOf(S.grp) < 0) S.grp = GN[0]
    head =
      '<h3>All inputs</h3>' +
      dd(
        'grp',
        S.grp,
        GN.map(function (n) {
          return [n, n]
        }),
        S.grp,
      )
    bodyH = '<div class="fi-shf">' + groupsHtml(GN, S.grp) + '</div>'
  }
  return (
    '<div class="fi-sbg" data-act="sheetx"></div><div class="fi-sheet fi-sheet-' +
    sh +
    '" role="dialog" aria-label="' +
    (sh === 'info' ? 'How this is calculated' : 'All inputs') +
    '"><div class="fi-shh">' +
    head +
    '<button type="button" class="fi-ib fi-shx" data-act="sheetx" aria-label="Close">\u2715</button></div>' +
    bodyH +
    '</div>'
  )
}

function draw(root) {
  if (!S.unlocked) return drawLock(root)
  psStart(psRemote, psStatus)
  if (S.fplans) psKeep()
  var bw = root.clientWidth || 0
  if (S.opts.f5 === 'B' && !(bw > 0 && bw <= 640)) return drawBoard(root)
  root.className = (root.className || '').replace(/\s*fi-board/g, '')
  if (S.opts.f5 === 'B') S.stop = null
  var opts = S.opts,
    c = compute(),
    R = c.R
  var showLock = false
  var rw = root.clientWidth || 0,
    nar = (S.narrow = rw > 0 && rw <= 640)
  var pvs =
    opts.f1 === 'B'
      ? [
          ['plan', 'Plan'],
          ['in', 'Inputs'],
        ]
      : [
          ['plan', 'Plan'],
          ['in', 'Inputs'],
          ['sc', 'Scenarios'],
        ]
  if (
    !pvs.some(function (v) {
      return v[0] === S.pv
    })
  )
    S.pv = 'plan'
  S.chartW = chartWidth(root)

  var pa = phoneA()
  if (S.sheet === 'all' && !pa) S.sheet = null
  var priv = pa
    ? opts.f4 === 'B'
      ? '<span class="fi-ddw fi-privw"><button type="button" class="fi-ib fi-priv" data-dd="priv" aria-haspopup="menu" aria-expanded="' +
        (S.dd === 'priv') +
        '" aria-label="Privacy" title="Privacy">' +
        (S.hide ? IC.eyeoff : IC.eye) +
        '</button>' +
        (S.dd === 'priv'
          ? '<div class="fi-ddm" role="menu"><button type="button" role="menuitem" class="fi-ddi" data-act="hide">' +
            (S.hide ? 'Show amounts' : 'Hide amounts') +
            '</button><button type="button" role="menuitem" class="fi-ddi" data-act="lock">Lock with code</button></div>'
          : '') +
        '</span>'
      : ''
    : opts.f4 === 'B'
      ? '<button type="button" class="fi-btn" data-act="hide" aria-pressed="' +
        S.hide +
        '" title="Blur amounts">' +
        (S.hide ? 'Show ₪' : 'Hide ₪') +
        '</button><button type="button" class="fi-btn" data-act="lock" title="Lock Finance with a code">Lock</button>'
      : ''
  var head =
    '<header class="fi-hd"><div class="fi-hdl"><h1>Finance</h1><div class="fi-sub" data-out="tot">' +
    totHtml(c) +
    '</div></div><div class="fi-hr">' +
    priv +
    '</div></header>' +
    '<div class="fi-err" data-out="err">' +
    errHtml() +
    '</div>' +
    '<nav class="fi-pvw" aria-label="View">' +
    seg('data-pv', pvs, S.pv) +
    '</nav>'

  var inRow = ''
  if (opts.f1 !== 'B') {
    inRow =
      '<div class="fi-inrow fi-v-in">' +
      KEY4.map(function (k) {
        return field(k[0], k[1], 'fi-k4')
      }).join('') +
      '<button type="button" class="fi-dd fi-all" data-act="all" aria-expanded="' +
      S.allOpen +
      '">All inputs<span class="fi-car">' +
      (S.allOpen ? '▴' : '▾') +
      '</span></button>' +
      (S.allOpen && !nar
        ? '<div class="fi-pop" role="dialog" aria-label="All inputs"><div class="fi-popg">' +
          groupsHtml(['Salary', 'Portfolio', 'Pension', 'Study funds', 'Cash']) +
          '</div><div class="fi-popf"><span></span><button type="button" class="fi-pri" data-act="all">Done</button></div></div>'
        : '') +
      '</div>' +
      (nar
        ? '<div class="fi-inp fi-v-in">' +
          inPanel(
            GN5,
            KEY4.map(function (k) {
              return k[0]
            }),
            'fi-ing2',
          ) +
          '</div>'
        : '')
  }

  var ctl =
    '<div class="fi-shc"><label class="fi-stop"><span class="fi-fl">Stop at</span><span class="fi-iw fi-sm"><input data-stop="1" inputmode="numeric" placeholder="age" value="' +
    esc(S.stopRaw) +
    '" aria-label="Stop working at age"></span></label>' +
    dd(
      'until',
      'Until ' + S.until,
      untilList(R).map(function (y) {
        return [y, String(y)]
      }),
      S.until,
    ) +
    seg(
      'data-view',
      [
        ['parts', opts.f3 === 'B' ? 'By account' : 'Sources'],
        ['total', 'Total'],
      ],
      S.view,
    ) +
    (opts.f1 === 'B' ? seg('data-scen', SCEN, S.scen) : '') +
    '</div>'
  var mainCol =
    '<section class="fi-mc"><div class="fi-hl fi-v-plan" data-out="hl">' +
    hlHtml(c) +
    '</div>' +
    '<div class="fi-sh fi-shch fi-v-plan"><h3>Projection</h3>' +
    ctl +
    '</div>' +
    '<div class="fi-v-plan" data-out="chart">' +
    chartHtml(c) +
    '</div><div class="fi-v-plan" data-out="split">' +
    splitHtml(c) +
    '</div>' +
    '<div class="fi-foot fi-v-in" data-out="foot">' +
    footHtml(c) +
    '</div></section>'

  var scenCol = ''
  if (opts.f1 !== 'B') {
    scenCol =
      '<aside class="fi-sc fi-v-sc"><div class="fi-sh"><h3>Scenarios</h3><button type="button" class="fi-btn" data-act="editA" aria-pressed="' +
      S.editA +
      '">' +
      (S.editA ? 'Done' : 'Edit assumptions') +
      '</button></div>' +
      seg('data-scen', SCEN, S.scen) +
      '<div class="fi-scd">' +
      {
        basic: 'Return as planned',
        careful: 'Return −' + pct(num(S.I['Scenario Spread'])),
        ambitious: 'Return +' + pct(num(S.I['Scenario Spread'])),
      }[S.scen] +
      '</div>' +
      (S.editA ? '<div class="fi-ed">' + groupsHtml(['Assumptions']) + '</div>' : '') +
      '<div data-out="scen">' +
      scenHtml(c) +
      '</div></aside>'
  }
  var leftCol =
    opts.f1 === 'B' ? '<aside class="fi-lc fi-v-in" aria-label="Inputs">' + inPanel(GN, null, nar ? 'fi-ing2' : '') + '</aside>' : ''
  var body = '<div class="fi-body ' + (opts.f1 === 'B' ? 'fi-lay-b' : 'fi-lay-a') + '">' + leftCol + mainCol + scenCol + '</div>'

  var lock = ''
  if (showLock) {
    var setup = S.setup || !pinGet()
    lock =
      '<div class="fi-lockov" role="dialog" aria-label="Finance lock"><div class="fi-lockb"><div class="fi-lk">🔒</div><h3>' +
      (setup ? 'Set a code for Finance' : 'Finance is locked') +
      '</h3><p class="fi-mut">' +
      (setup
        ? S.pinFirst
          ? 'Type the same code again.'
          : 'At least 4 characters. Saved on this device only.'
        : 'Enter your code to see your numbers.') +
      '</p>' +
      '<input type="password" data-pin="1" autocomplete="off" maxlength="64" aria-label="Code" value="' +
      esc(S.pinIn) +
      '">' +
      (S.pinMsg ? '<div class="fi-pmsg" role="alert">' + esc(S.pinMsg) + '</div>' : '') +
      '<div class="fi-lkb">' +
      (setup ? '<button type="button" class="fi-btn" data-act="pinx">Cancel</button>' : '') +
      '<button type="button" class="fi-pri" data-act="pin">' +
      (setup ? (S.pinFirst ? 'Save & lock' : 'Next') : 'Unlock') +
      '</button></div></div></div>'
  }
  root.className =
    'pg pg-finance fi-pv-' +
    S.pv +
    (nar ? ' fi-narrow' : '') +
    (pa ? ' fi-phA fi-pt-' + S.ptab : '') +
    (showLock ? ' fi-locked' : '') +
    (S.hide && opts.f4 === 'B' ? ' fi-hide' : '')
  var act = document.activeElement,
    ak =
      act && root.contains(act)
        ? act.getAttribute('data-k') || (act.getAttribute('data-stop') ? '#stop' : act.getAttribute('data-pin') ? '#pin' : null)
        : null,
    selS = null
  try {
    selS = act && act.selectionStart
  } catch (e) {
    selS = null
  }
  S.drawing = true
  root.innerHTML =
    (pa
      ? '<div class="fi-pwrap"' + (showLock ? ' aria-hidden="true"' : '') + '>' + drawPhoneInner(c, priv) + fToast() + '</div>'
      : '<div class="fi-in"' + (showLock ? ' aria-hidden="true"' : '') + '>' + head + inRow + body + '</div>') +
    sheetHtml(c) +
    lock
  if (ak) {
    var el =
      ak === '#stop'
        ? root.querySelector('[data-stop]')
        : ak === '#pin'
          ? root.querySelector('[data-pin]')
          : root.querySelector('.fi-sheet [data-k="' + ak + '"]') || root.querySelector('[data-k="' + ak + '"]')
    if (el) {
      el.focus()
      try {
        if (selS != null) el.setSelectionRange(selS, selS)
      } catch (e) {

      }
    }
  }
  S.drawing = false
  if (pa) fitPhone(root, c)
  else fitChart(root, c)
}

function wire(root) {
  if (root.__finWired) return
  root.__finWired = true
  root.addEventListener('input', function (e) {
    var t = e.target,
      k = t.getAttribute('data-k')
    if (t.hasAttribute('data-ftot')) {
      S.rawTot = t.value
      var tv = parseFloat(String(t.value).replace(/[^0-9.]/g, ''))
      if (!isFinite(tv)) return
      var P0 = S.totBase || (S.totBase = { 'Hishtalmut Salaried Monthly': num(S.I['Hishtalmut Salaried Monthly']), 'Hishtalmut Self-Employed Monthly': num(S.I['Hishtalmut Self-Employed Monthly']), 'Money Market Monthly': num(S.I['Money Market Monthly']) })

      var rest = tv, ks = ['Hishtalmut Salaried Monthly', 'Hishtalmut Self-Employed Monthly', 'Money Market Monthly'], fix = {}
      ks.forEach(function (k2) { var w = Math.min(P0[k2], Math.max(0, rest)); fix[k2] = w; rest -= w })
      if (rest < 0) rest = 0
      if (tv < P0['Hishtalmut Salaried Monthly'] + P0['Hishtalmut Self-Employed Monthly'] + P0['Money Market Monthly']) {
        var r2 = tv; fix = {}; ['Hishtalmut Salaried Monthly', 'Hishtalmut Self-Employed Monthly', 'Money Market Monthly'].forEach(function (k2) { fix[k2] = 0 })
        ;['Hishtalmut Salaried Monthly', 'Hishtalmut Self-Employed Monthly', 'Money Market Monthly'].forEach(function (k2) { var w = Math.min(P0[k2], r2); fix[k2] = w; r2 -= w }); rest = 0
      }
      fix['Monthly Investment'] = rest
      Object.keys(fix).forEach(function (k2) { S.I[k2] = fix[k2]; delete S.raw[k2]; var el = root.querySelector('[data-k="' + k2 + '"]'); if (el) el.value = showVal(k2, fix[k2]) })
      soft(root)
      return
    }
    if (t.hasAttribute('data-fname')) { var pn = fPlans()[S.fplan]; pn.name = t.value.trim() || 'Plan'; t.size = Math.max(3, t.value.length); psKeep(); return }
    if (t.hasAttribute('data-fret')) {
      S.rawRet = t.value
      var gv = parseFloat(String(t.value).replace(',', '.'))
      if (isFinite(gv) && gv > -5 && gv < 30) { setGrow(gv / 100); soft(root) }
      return
    }
    if (t.hasAttribute('data-qslide')) {
      S.qyi = parseInt(t.value, 10)
      var qo = root.querySelector('[data-out="qslo"]')
      if (qo) qo.innerHTML = qSlideOut(compute())
      return
    }
    if (k) {
      if (!Object.prototype.hasOwnProperty.call(S.raw, k)) S.delta = metric(compute())
      S.raw[k] = t.value
      var v = parseVal(k, t.value)
      if (v === null || v === S.I[k]) return
      if (!Object.prototype.hasOwnProperty.call(S.orig, k)) S.orig[k] = S.I[k]
      S.I[k] = v
      if (!(/[XYZ]/.test(PL()) && S.fplans && S.fplan !== 0)) queue(k, v)
      var tf = root.querySelector('[data-ftot]'); if (tf && t !== tf) { S.rawTot = null; S.totBase = null; tf.value = Math.round(qDepMo(S.I)).toLocaleString('en-US') }
      soft(root)
      return
    }
    if (t.getAttribute('data-stop')) {
      S.stopRaw = t.value
      var a = /^\s*\d{1,3}\s*$/.test(t.value) ? parseInt(t.value, 10) : NaN,
        A0 = num(S.I['Start Age']) || 35
      S.stop = isFinite(a) && a >= A0 && a <= 95 ? a : null
      soft(root)
      return
    }
    if (t.getAttribute('data-pin')) {
      S.pinIn = String(t.value || '').slice(0, 64)
      S.pinMsg = ''
    }
  })
  root.addEventListener('focusout', function (e) {
    if (S.drawing) return
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-ftot')) S.totBase = null
    var t = e.target,
      k = t.getAttribute && t.getAttribute('data-k')
    if (k) {
      delete S.raw[k]
      if (t.isConnected !== false) t.value = showVal(k, S.I[k])
      return
    }
    if (t.getAttribute && t.getAttribute('data-stop')) {
      S.stopRaw = S.stop == null ? '' : String(S.stop)
      if (t.isConnected !== false) t.value = S.stopRaw
    }
  })
  root.addEventListener('keydown', function (e) {
    var t = e.target
    if (e.key === 'Escape' && S.dd) {
      S.dd = null
      draw(root)
      return
    }
    if (e.key === 'Escape' && S.sheet) {
      S.sheet = null
      draw(root)
      return
    }
    if (t.getAttribute && t.getAttribute('data-pin') && e.key === 'Enter') {
      e.preventDefault()
      S.pinIn = t.value
      pinGo(root)
    }
  })
  root.addEventListener('click', function (e) {
    e.__fi = true
    var t = e.target.closest
      ? e.target.closest('[data-act],[data-scen],[data-view],[data-pv],[data-ptab],[data-yr],[data-pyr],[data-dd],[data-ddv]')
      : null
    if (S.dd && !(t && (t.hasAttribute('data-dd') || t.hasAttribute('data-ddv')))) {
      S.dd = null
      if (!t) {
        draw(root)
        return
      }
    }
    if (!t || !root.contains(t)) return
    if (t.hasAttribute('data-dd')) {
      var id = t.getAttribute('data-dd')
      S.dd = S.dd === id ? null : id
      draw(root)
      return
    }
    if (t.hasAttribute('data-ddv')) {
      if (t.getAttribute('data-ddv') === 'until') {
        S.until = parseInt(t.getAttribute('data-v'), 10)
        S.selY = null
        S.delta = null
      } else if (t.getAttribute('data-ddv') === 'grp') S.grp = t.getAttribute('data-v')
      S.dd = null
      draw(root)
      return
    }
    if (t.hasAttribute('data-scen')) {
      S.scen = t.getAttribute('data-scen')
      S.delta = null
      draw(root)
      return
    }
    if (t.getAttribute('data-act') === 'fyr') {
      var yv = parseInt(t.getAttribute('data-v'), 10)
      S.qsel = S.qsel === yv ? null : yv
      draw(root)
      return
    }
    var fa2 = t.getAttribute('data-act')
    if (fa2 === 'fry' || fa2 === 'fryn' || fa2 === 'frygoal') {
      var c0 = compute(), base = qYearInfo(c0).ry
      if (fa2 === 'fry') S.ry = parseInt(t.getAttribute('data-v'), 10)
      else if (fa2 === 'fryn') S.ry = Math.max(c0.R.Y0, Math.min(c0.R.Y0 + 40, base + parseInt(t.getAttribute('data-v'), 10)))
      else S.ry = null
      if (c0.fa && S.ry === c0.fa.year) S.ry = null
      draw(root)
      return
    }
    if (fa2 === 'fgrow') { S.growOwn = false; setGrow(parseFloat(t.getAttribute('data-v'))); S.rawRet = null; draw(root); return }
    if (fa2 === 'fplan') { fLoad(parseInt(t.getAttribute('data-v'), 10)); draw(root); return }
    if (fa2 === 'fgrowown') { S.growOwn = true; draw(root); var gi = root.querySelector('[data-fret]'); if (gi) { gi.focus(); gi.select() } return }
    if (fa2 === 'finvx') { S.invOpen = !S.invOpen; draw(root); return }
    if (fa2 === 'fplanedit') { fLoad(parseInt(t.getAttribute('data-v'), 10)); S.ptab = 'in'; draw(root); return }
    if (fa2 === 'fcmp') { var all3 = fPlans(), nx = (parseInt(t.getAttribute('data-v'), 10) + 1) % all3.length; if (nx === S.fplan) nx = (nx + 1) % all3.length; S.fcmp = nx; draw(root); return }
    if (fa2 === 'fplandel') { var ps2 = fPlans(); if (ps2.length < 2 || S.fplan === 0) return; var di = S.fplan; fSave(); var gone = ps2.splice(di, 1)[0]; S.ftoast = { t: 'Plan deleted', undo: { p: gone, i: di } }; clearTimeout(S.ftoastT); S.ftoastT = setTimeout(function () { S.ftoast = null; psRedraw() }, 5000); S.fplan = -1; var ni = Math.max(0, di - 1); S.fplan = ni; var pp = ps2[ni]; PLANKEYS.forEach(function (k3) { S.I[k3] = pp.I[k3] }); if (pp.retR != null) setGrow(pp.retR); else { S.retR = null; if (S.nom0 != null) S.I['Nominal Return'] = S.nom0; S.scen = 'basic' } S.ry = pp.ry; S.raw = {}; S.rawTot = null; S.fcmp = null; draw(root); return }
    if (fa2 === 'fundo') { var u = S.ftoast && S.ftoast.undo; S.ftoast = null; clearTimeout(S.ftoastT); if (u && S.fplans.length < 4 && !S.fplans.some(function (q) { return q.id === u.p.id })) { fSave(); S.fplans.splice(Math.min(u.i, S.fplans.length), 0, u.p); S.fplan = -1; fLoad(Math.min(u.i, S.fplans.length - 1)) } draw(root); return }
    if (fa2 === 'fplanadd') { fSave(); var cp = JSON.parse(JSON.stringify(S.fplans[S.fplan])); cp.id = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); cp.name = 'Plan ' + (S.fplans.length + 1); cp.demo = false; S.fplans.push(cp); S.rawTot = null; S.fplan = S.fplans.length - 1; draw(root); return }
    if (t.getAttribute('data-act') === 'ftap') {
      S.qtap = !S.qtap
      draw(root)
      return
    }
    if (t.getAttribute('data-act') === 'fbal') {
      S.qbal = !S.qbal
      draw(root)
      return
    }
    if (t.getAttribute('data-act') === 'funit') {
      S.qunit = t.getAttribute('data-v')
      try { localStorage.setItem('fiunit', S.qunit) } catch (e3) {  }
      draw(root)
      return
    }
    if (t.getAttribute('data-act') === 'fmode') {
      S.fmode = t.getAttribute('data-v')
      try { localStorage.setItem('fimode', S.fmode) } catch (e2) {  }
      draw(root)
      return
    }
    if (t.hasAttribute('data-ptab')) {
      S.ptab = t.getAttribute('data-ptab')
      S.sheet = null
      draw(root)
      return
    }
    if (t.hasAttribute('data-pv')) {
      S.pv = t.getAttribute('data-pv')
      S.allOpen = false
      S.dd = null
      draw(root)
      return
    }
    if (t.hasAttribute('data-view')) {
      S.view = t.getAttribute('data-view')
      draw(root)
      return
    }
    if (t.hasAttribute('data-pyr')) {
      var py = parseInt(t.getAttribute('data-pyr'), 10)
      S.hy = S.hy === py ? null : py
      draw(root)
      return
    }
    if (t.hasAttribute('data-yr')) {
      S.selY = parseInt(t.getAttribute('data-yr'), 10)
      draw(root)
      return
    }
    var a = t.getAttribute('data-act')
    if (a === 'all') {
      S.allOpen = !S.allOpen
      draw(root)
    } else if (a === 'info') {
      S.sheet = S.sheet === 'info' ? null : 'info'
      draw(root)
    } else if (a === 'sheetall') {
      S.sheet = 'all'
      draw(root)
    } else if (a === 'sheetx') {
      S.sheet = null
      draw(root)
    } else if (a === 'editA') {
      S.editA = !S.editA
      draw(root)
    } else if (a === 'hide') {
      S.hide = !S.hide
      draw(root)
    } else if (a === 'lock') {
      lockDown()
      return
      S.hide = false
      S.sheet = null
      S.pinMsg = ''
      S.pinIn = ''
      if (pinGet()) setLocked(true)
      else {
        S.setup = true
        S.pinFirst = null
      }
      draw(root)
    } else if (a === 'pinx') {
      S.setup = false
      S.pinFirst = null
      S.pinMsg = ''
      S.pinIn = ''
      draw(root)
    } else if (a === 'pin') {
      var pi = root.querySelector('[data-pin]')
      if (pi) S.pinIn = pi.value
      pinGo(root)
    } else if (a === 'errx') {
      S.err = null
      draw(root)
    } else if (a === 'retry' && S.err) {
      var vals = S.err.vals
      S.err = null
      Object.keys(vals).forEach(function (k) {
        if (!Object.prototype.hasOwnProperty.call(S.orig, k)) S.orig[k] = S.I[k]
        S.I[k] = vals[k]
        S.pending[k] = vals[k]
      })
      draw(root)
      flush()
    }
  })
  if (!PAGES.finance.__docWired && root.ownerDocument) {
    PAGES.finance.__docWired = true
    root.ownerDocument.addEventListener('click', function (e) {
      var r = S.root
      if (!e.__fi && S.dd && r && !r.contains(e.target)) {
        S.dd = null
        draw(r)
      }
    })
  }
  if (window.ResizeObserver) {
    try {
      new window.ResizeObserver(function () {
        if (S.root !== root || !S.data) return
        var rw = root.clientWidth || 0
        if ((rw > 0 && rw <= 640) !== S.narrow) {
          draw(root)
          return
        }
        if (phoneA()) fitPhone(root)
        else fitChart(root)
      }).observe(root)
    } catch (e) {

    }
  }
}

function bdMoney(v) {
  return S.hide ? '₪•••' : M(v)
}
function bdShort(v) {
  return S.hide ? '•••' : Mshort(v)
}
function bdPlan() {
  if (!S.plans) { try { var sv = JSON.parse(localStorage.getItem('fin_bd_plans') || 'null'); if (sv && Array.isArray(sv.plans) && sv.plans.length) { S.plans = sv.plans; S.plan = sv.plan | 0 } } catch (e) {  } }
  if (!S.plans) S.plans = [{ name: 'My Plan', stop: null }]
  if (S.plan == null || !S.plans[S.plan]) S.plan = 0
  return S.plans[S.plan]
}
function bdCtx() {
  var p = bdPlan()
  var base = compute(),
    fa = base.fa,
    A0 = base.R.A0
  var stop = p.stop || (fa ? fa.age : A0 + 15)
  S.stop = stop
  var c = compute()
  var I = c.I,
    R = c.R,
    wr = num(I['Withdrawal Rate']) || 0.03,
    spend = num(I['Monthly Spend in Retirement'])
  var stopYear = fa && stop === fa.age ? fa.year : R.Y0 + (stop - R.A0),
    at = rowAt(R, stopYear),
    end = Math.max(stopYear + 2, S.until),
    hist = fx(c).hist,
    prev = hist.length ? hist[hist.length - 1] : null
  var a90 = R.S.filter(function (z) {
    return z.age === 90
  })[0]
  var perMo = (at.liqNet * wr) / 12,
    sav = at.liqNet

  var crossed = fa && stopYear === fa.year
  if (crossed && perMo < spend) {
    perMo = spend
    sav = fx(c).need
  }
  return {
    crossed: crossed,
    sav: sav,
    c: c,
    I: I,
    R: R,
    fa: fa,
    stop: stop,
    stopYear: stopYear,
    at: at,
    end: end,
    hist: hist,
    wr: wr,
    spend: spend,
    need: fx(c).need,
    now: R.S[0].T,
    gain: prev ? R.S[0].T - prev.total : 0,
    gainFrom: prev ? prev.year : R.Y0,
    perMo: perMo,
    ranOut: R.ranOut,
    at90: a90 ? a90.T : null,
  }
}
function bdChart(b, W, HH) {
  var H = HH || 300,
    T = 26,
    B = H - 30,
    L = 52,
    RR = W - 4
  var bars = []
  b.hist.forEach(function (h) {
    bars.push({ y: h.year, past: true, v: +h.total })
  })
  for (var y = b.R.Y0; y <= b.end; y++) {
    var r = rowAt(b.R, y)
    bars.push({ y: y, past: false, v: r.T, tod: r.today, fut: r.fut })
  }
  var max = Math.max(b.need * 1.15, Math.max.apply(null, bars.map((z) => z.v))) || 1,
    step = max > 12e6 ? 5e6 : max > 6e6 ? 2e6 : 1e6,
    top = Math.ceil(max / step) * step,
    n = bars.length,
    cw = (RR - L) / n,
    bw = Math.max(6, cw * 0.78)
  var Y = function (v) {
    return B - (v / top) * (B - T)
  }
  var o = '<svg class="bd-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Savings by year">'
  for (var g = 0; g <= top + 1; g += step) {
    o +=
      '<line class="bd-grid" x1="' + L + '" x2="' + RR + '" y1="' + Y(g) + '" y2="' + Y(g) + '"/>' +
      '<text class="bd-ax" x="' + (L - 8) + '" y="' + (Y(g) + 4) + '" text-anchor="end">' + (g ? bdShort(g) : '0') + '</text>'
  }
  bars.forEach(function (z, i) {
    var x = L + i * cw + (cw - bw) / 2,
      cx = x + bw / 2,
      sel = z.y === b.stopYear,
      after = z.y > b.stopYear,
      cls = sel ? ' bd-sel' : after ? ' bd-after' : ''
    if (z.past) {
      o += '<rect class="bd-past" x="' + x + '" y="' + Y(z.v) + '" width="' + bw + '" height="' + (B - Y(z.v)) + '" rx="2"><title>' + z.y + ': ' + bdMoney(z.v) + '</title></rect>'
    } else {
      o +=
        '<g class="bd-bar' + cls + '" data-bd="year" data-v="' + z.y + '"><title>' + z.y + ': ' + bdMoney(z.v) + ' — from today ' + bdMoney(z.tod) + ', from deposits ' + bdMoney(z.fut) + '</title>' +
        '<rect class="bd-tod" x="' + x + '" y="' + Y(z.tod) + '" width="' + bw + '" height="' + (B - Y(z.tod)) + '"/>' +
        '<rect class="bd-fut" x="' + x + '" y="' + Y(z.v) + '" width="' + bw + '" height="' + (Y(z.tod) - Y(z.v)) + '" rx="2"/></g>'
    }
    if ((n <= 26 || i % 2 === 0 || sel) && z.y !== b.R.Y0)
      o += '<text class="bd-val' + (sel ? ' bd-on' : '') + '" x="' + cx + '" y="' + (Y(z.v) - 6) + '" text-anchor="middle">' + bdShort(z.v) + '</text>'
    o += '<text class="bd-yr' + (sel ? ' bd-on' : '') + '" x="' + cx + '" y="' + (B + 18) + '" text-anchor="middle">\'' + String(z.y).slice(2) + '</text>'
    if (z.y === b.R.Y0) o += '<circle class="bd-now" cx="' + cx + '" cy="' + Y(z.v) + '" r="5"><title>Today</title></circle>'
  })
  var gy = Y(b.need)
  o +=
    '<line class="bd-goal" x1="' + L + '" x2="' + RR + '" y1="' + gy + '" y2="' + gy + '"/>' +
    '<text class="bd-goaltx" x="' + (L + 6) + '" y="' + (gy - 6) + '">Goal ' + bdShort(b.need) + '</text>'
  return o + '</svg>'
}
function bdHtml(root) {
  var b = bdCtx(),
    p = bdPlan(),
    rw = root.clientWidth || 1100,
    W = Math.max(480, rw - 48 - 300),
    pr = Math.max(0, Math.min(1, b.R.S[0].liqNet / (b.need || 1))),
    ok = b.perMo >= b.spend,
    lasts = b.ranOut == null
  var ul = untilList(b.R)
  var h =
    '<div class="bd">' +
    '<div class="bd-top"><div class="bd-strip">' +
    '<span class="bd-k">💰 <b>' + bdMoney(b.now) + '</b> <em class="bd-up">+' + bdShort(b.gain) + ' since ' + b.gainFrom + '</em></span><span class="bd-ar">→</span>' +
    '<span class="bd-k">🎯 <b>' + bdMoney(b.need) + '</b></span><span class="bd-ar">→</span>' +
    '<span class="bd-k">🏖 <b>' + b.stopYear + '</b> <em>age ' + b.stop + '</em></span>' +
    '</div><div class="bd-prog" title="' + Math.round(pr * 100) + '% of the goal"><i style="width:' + Math.round(pr * 100) + '%"></i></div></div>' +
    '<div class="bd-plans">' +
    S.plans
      .map(function (q, i) {
        return '<button type="button" class="bd-plan' + (i === S.plan ? ' bd-on' : '') + '" data-bd="plan" data-v="' + i + '">' + esc(q.name) + '</button>'
      })
      .join('') +
    '<button type="button" class="bd-new" data-bd="newplan">+ New plan</button>' +
    '<button type="button" class="bd-link" data-bd="assume" aria-expanded="' + !!S.bdA + '">Assumptions</button></div>' +
    (S.bdA
      ? '<div class="bd-assume">' +
        [
          ['Yearly return', pct(num(b.I['Nominal Return']))],
          ['Inflation', pct(num(b.I.Inflation))],
          ['Withdrawal rate', pct(b.wr)],
          ['Spend in retirement', bdMoney(b.spend) + '/mo'],
          ['Pension from age', String(num(b.I['Pension Access Age']) || 60)],
        ]
          .map(function (a) {
            return '<span><em>' + a[0] + '</em><b>' + a[1] + '</b></span>'
          })
          .join('') +
        '</div>'
      : '') +
    '<div class="bd-ctl">' +
    '<button type="button" class="bd-btn" data-bd="hide">' + (S.hide ? '👁 Show' : '🙈 Hide') + '</button>' +
    '<button type="button" class="bd-btn" data-bd="lock">🔒 Lock</button>' +
    '<span class="bd-btn bd-ro">Plan: ' + esc(p.name) + '</span>' +
    '<span class="bd-sp"></span>' +
    '<span class="bd-stop"><i></i>Stop at age<button type="button" data-bd="stop-" aria-label="One year earlier">−</button><b>' + b.stop + '</b><button type="button" data-bd="stop+" aria-label="One year later">+</button>' +
    (b.fa && b.stop === b.fa.age ? '<em>goal</em>' : '<button type="button" class="bd-reset" data-bd="stopgoal">goal</button>') +
    '</span>' +
    '<button type="button" class="bd-btn" data-bd="until">Until: ' + b.end + ' ▾</button>' +
    '<button type="button" class="bd-btn" data-bd="view">View: ' + (S.view === 'total' ? 'Total' : 'Breakdown · Today vs deposits') + ' ▾</button>' +
    '</div>' +
    '<div class="bd-main"><div class="bd-chart' + (S.view === 'total' ? ' bd-total' : '') + '">' + bdChart(b, W, Math.max(300, Math.min(640, (root.clientHeight || 900) - 350))) + '</div>' +
    '<aside class="bd-side"><div class="bd-big">' + bdMoney(b.at.T) + ' <em>in ' + b.stopYear + '</em></div>' +
    '<div class="bd-leg"><span><i class="bd-ctod"></i>From today</span><b>' + bdMoney(b.at.today) + '</b></div>' +
    '<div class="bd-leg"><span><i class="bd-cfut"></i>From deposits</span><b>' + bdMoney(b.at.fut) + '</b></div>' +
    '<div class="bd-mo">' + bdMoney(b.perMo) + '/mo ' + (ok ? '<span class="bd-ok">✓ goal</span>' : '<span class="bd-no">below ' + bdMoney(b.spend) + ' goal</span>') + '</div>' +
    '<div class="bd-note' + (lasts ? '' : ' bd-bad') + '">If you stop working then: ' +
    (lasts ? 'lasts for life' + (b.at90 != null ? ' · at 90 ' + bdMoney(b.at90) + " in today's ₪" : '') : 'runs out at age ' + b.ranOut) +
    '</div></aside></div>' +
    '<div class="bd-foot"><div><em>If you stop at ' + b.stop + ' (' + b.stopYear + ')</em><b>' + bdMoney(b.perMo) + '/mo <small>for life</small></b></div>' +
    '<div><em>Savings then</em><b>' + bdMoney(b.sav) + '</b></div>' +
    '<p>in today\'s money · withdrawing ' + pct(b.wr) + ' a year</p></div>' +
    '<div class="bd-foot bd-foot2"><div><em>Take-home / mo</em><b>' + bdMoney(num(b.I['Net Monthly Salary'])) + '</b></div>' +
    '<div><em>Invested / mo</em><b class="bd-inv">' + bdMoney(monthlyIn(b.I)) + '</b></div>' +
    '<div><em>Left to live on</em><b class="bd-left">' + bdMoney(Math.max(0, num(b.I['Net Monthly Salary']) - num(b.I['Monthly Investment']))) + '</b></div>' +
    '</div></div>'
  void ul
  return h
}
function drawBoard(root) {
  root.className = 'pg pg-finance fi-board'
  root.innerHTML = bdHtml(root)
  S.bdW = root.clientWidth
  if (root.__bdWired) return
  root.__bdWired = true
  root.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-bd]')
    if (!el || S.opts.f5 !== 'B') return
    var a = el.getAttribute('data-bd'),
      v = el.getAttribute('data-v'),
      p = bdPlan(),
      cur = /^stop|^year/.test(a) ? bdCtx().stop : S.stop
    if (a === 'stop+') p.stop = Math.min(80, cur + 1)
    else if (a === 'stop-') p.stop = Math.max(num(S.I['Start Age']) || 35, cur - 1)
    else if (a === 'stopgoal') p.stop = null
    else if (a === 'year') p.stop = cur + (parseInt(v, 10) - (compute().R.Y0 + (cur - compute().R.A0)))
    else if (a === 'plan') S.plan = parseInt(v, 10)
    else if (a === 'newplan') {
      S.plans.push({ name: 'Plan ' + (S.plans.length + 1), stop: p.stop })
      S.plan = S.plans.length - 1
    } else if (a === 'assume') S.bdA = !S.bdA
    else if (a === 'hide') S.hide = !S.hide
    else if (a === 'lock') { lockDown(); return }
    else if (a === 'view') S.view = S.view === 'total' ? 'parts' : 'total'
    else if (a === 'until') {
      var ul = untilList(compute().R),
        i = ul.indexOf(S.until)
      S.until = ul[(i + 1) % ul.length]
    } else return
    try { localStorage.setItem('fin_bd_plans', JSON.stringify({ plans: S.plans, plan: S.plan })) } catch (e) {  }
    drawBoard(root)
  })
  try {
    new ResizeObserver(function () {
      if (S.opts.f5 === 'B' && Math.abs((root.clientWidth || 0) - (S.bdW || 0)) > 8) draw(root)
    }).observe(root)
  } catch (err) {

  }
}

PAGES.finance = {
  options: [
    {
      id: 'f5',
      title: 'פריסה (מחשב)',
      why: 'איך נראה דף הכסף במחשב',
      choices: [
        { v: 'A', label: 'Classic', desc: 'קלטים למעלה, גרף שטח, תרחישים בצד' },
        {
          v: 'B',
          label: 'Plan board',
          desc: 'כמו באפליקציה היום: שורת סיכום (היום → יעד → שנה), תוכניות, Stop at age, עמודות לכל שנה (מהיום + מהפקדות), סיכום בצד ומספרים למטה',
        },
      ],
      def: 'A',
      rec: 'B',
    },
    {
      id: 'f1',
      title: 'קלטים',
      why: 'למודל יש כ-30 מספרים — כמה מהם לשים על המסך בלי עומס',
      choices: [
        { v: 'A', label: 'שורה קומפקטית', desc: '4 המספרים שמזיזים את התוכנית למעלה + "All inputs" נפתח; הנחות בעמודת Scenarios מימין' },
        { v: 'B', label: 'עמודת קלטים', desc: 'כל הקלטים בקבוצות בעמודה שמאלית, הגרף ברוב המסך, תרחיש בשורת הגרף' },
      ],
      def: 'A',
      rec: 'A',
    },
    {
      id: 'f2',
      title: 'כותרת',
      why: 'איזו תשובה אתה רואה ראשונה כשאתה נכנס לעמוד',
      choices: [
        { v: 'A', label: '₪X by year', desc: 'כמה יהיה לך בשנת ה-Until מול יעד (כולל פנסיה) + שינוי ב-₪ כשמזיזים קלט' },
        {
          v: 'B',
          label: 'Free at age',
          desc: 'הגיל הראשון שבו נזיל אחרי מס × כלל המשיכה מכסה את ההוצאה (ובהמשך גם קצבה); בשנים וחודשים + שינוי בחודשים',
        },
      ],
      def: 'A',
      rec: 'B',
    },
    {
      id: 'ph',
      title: 'טלפון',
      why: 'מסך אחד בלי גלילה שעונה: מתי אני חופשי, איפה אני היום מול מה שצריך, ואיך ההון גדל',
      choices: [
        {
          v: 'A',
          label: 'ישן · Freedom bar',
          desc: 'גיל חופשי למעלה, פס "נזיל היום מול נדרש" עם %, גרף צבירה (נקודות היסטוריה + קו תחזית עד שנת החופש), שורת 3 מספרים',
        },
        {
          v: 'B',
          label: 'ישן · Timeline',
          desc: 'ציר זמן מהשנה הראשונה עד שנת החופש: פס לכל שנה בהיסטוריה, Today, ואבני דרך 50%/75%/Free עם השנה',
        },
        { v: 'C', label: 'ישן · Two numbers', desc: 'שני מספרים גדולים (נזיל היום | נדרש), טבעת % עם הגיל החופשי במרכז, עמודות הון לפי שנה' },
        { v: 'X', label: 'השוואה 1 · קווים בגרף (בחרת)', desc: 'כל תוכנית קו בגרף עם גיל הפרישה בסוף; נבחרת עם שני הירוקים' },
        { v: 'Y', label: 'השוואה 2 · שורות תוכניות', desc: 'שורה לכל תוכנית מתחת לגרף: שם, השקעה בחודש, גיל; חץ לעריכה' },
        { v: 'Z', label: 'השוואה 3 · שתיים זו מול זו', desc: 'שתי תוכניות בגדול זו מול זו, והגרף עם שני הקווים' },
        { v: 'U', label: '1 · גרף נקי', desc: 'בלי מספרים בתוך הגרף, קו יעד, מקרא; נגיעה בגרף מראה את הפיצול והברוטו' },
        { v: 'V', label: '2 · שלושה דברים בלבד', desc: 'כותרת, שורת היום, גרף עם היעד בסוף; בלי מקרא; שורות פשוטות' },
        { v: 'W', label: '3 · הכי נקי', desc: 'כמו 2, Plan מאחורי ⚙ ליד העין, בלי קו יעד, רק שתי נקודות עם סכומים' },
        { v: 'P', label: 'ברוטו/נטו מתחת לגרף', desc: 'גרף קטן, שורה אחת: היום נטו · ברוטו; ביעד ליד Goal' },
        { v: 'Q', label: 'ברוטו/נטו בכותרת', desc: 'גרף קטן, If you stop today נטו גדול וברוטו קטן לידו; ביעד ליד Goal' },
        { v: 'O', label: '3 · טבלת ברוטו/נטו (טבלה)', desc: 'גרסה 3 + טבלה קטנה היום מול גיל היעד: ברוטו, נטו, השקעה' },
        { v: 'M', label: '3·1 · שורת השקעה', desc: 'גרסה 3 + שורה: כמה אתה משקיע בחודש, והכל אחרי מס' },
        { v: 'N', label: '3·2 · לוחצים על שנה', desc: 'גרסה 3: נוגעים בשנה בגרף ורואים גיל, נטו, הון וכמה מההפקדות' },
        { v: 'L', label: '3 · לפי שנה + מתג (בחרת)', desc: 'מתי פורשים למעלה, שטח לפי שנה, מתג Monthly / Capital' },
        { v: 'J', label: 'ישן · עמודים + מתג', desc: 'מתי פורשים למעלה, שני עמודים היום מול גיל היעד, מתג Monthly / Capital מימין' },
        { v: 'K', label: 'ישן · עמודים עם שניהם', desc: 'בלי מתג: על כל עמוד הסכום לחודש גדול וההון קטן' },
        { v: 'G', label: 'ישן · שטח לפי שנה', desc: 'כמה בחודש לפי שנה: מה שיש לך עכשיו + מה שההפקדות מוסיפות, עד היעד' },
        { v: 'H', label: 'ישן · היום מול גיל החופש', desc: 'שני עמודים: היום ובגיל החופש, באותם שני צבעים' },
        { v: 'I', label: 'ישן · מספר + סרגל שנים', desc: 'מספר גדול אחד, מזיזים לשנה שבה מפסיקים' },
        { v: 'D', label: 'ישן · מתי חופשי', desc: 'גיל ושנה למעלה, פס אחד מול היעד, הדרך לשם; מה יש לך בקצרה למטה' },
        { v: 'E', label: 'ישן · מה יש לי', desc: 'סכום אחד והחשבונות; מתי חופשי בשורה אחת למעלה' },
        { v: 'F', label: 'ישן · מתג Free / Have', desc: 'מתג קטן מימין כמו ב-Travel בין מתי חופשי למה יש לי' },
      ],
      def: 'X',
      rec: 'X',
    },
    {
      id: 'fc',
      title: 'מראה הגרף',
      why: 'אותם מספרים, שלוש צורות לגרף התוכניות',
      choices: [
        { v: 'K', label: 'נוכחי', desc: 'הגרף כפי שנשלח קודם' },
        { v: '1', label: 'מראה 1 · שטחים', desc: 'שני שטחים ירוקים עד הקצה, קו לכל תוכנית' },
        { v: '4', label: 'שורות לתוכנית', desc: 'מילוי ירוק אחד; שורה לכל תוכנית עם פס החלוקה וגיל הפרישה' },
        { v: '3', label: 'מראה 3 · עמודות', desc: 'עמודה לכל שנה בשני ירוקים, קו לכל תוכנית' },
      ],
      def: '4',
      rec: '4',
    },
    {
      id: 'f4',
      title: 'פרטיות',
      why: 'מספרים פרטיים — מה רואה מי שעומד לידך',
      choices: [
        { v: 'A', label: 'גלוי', desc: 'המספרים תמיד מוצגים, בלי כפתורים' },
        {
          v: 'B',
          label: 'Lock + Hide ₪',
          desc: 'פתוח כברירת מחדל; Hide ₪ מטשטש סכומים, Lock נועל בקוד (נשמר רק בדפדפן) ונשאר נעול גם בטעינה הבאה',
        },
      ],
      def: 'A',
      rec: 'B',
    },
  ],
  render: function (root, data, opts, api) {
    if (!S.data || S.fetched !== data.fetchedAt) {
      var keep = { scen: S.scen, until: S.until, view: S.view, hide: S.hide, locked: S.locked, unlocked: S.unlocked, pv: S.pv, grp: S.grp, ptab: S.ptab }
      if (S.data) {
        if (Object.keys(S.pending).length) flush()
        reset()
        Object.assign(S, keep)
      }
      S.data = data
      S.fetched = data.fetchedAt
      S.I = JSON.parse(JSON.stringify((data.plan || {}).inputs || {}))

      S.I['Hishtalmut Salaried Monthly'] = STUDY_FUND_MAX.salaried
      S.I['Hishtalmut Self-Employed Monthly'] = STUDY_FUND_MAX.selfEmployed
      S.I['Hishtalmut Tax-Free Cap'] = STUDY_FUND_MAX.salaried
      S.raw = {}
      S.selY = null
      S.stop = null
      S.stopRaw = ''
      S.delta = null
    } else S.data = data
    if (S.locked === null) S.locked = lockedStored()
    S.opts = {
      f1: opts.f1 || 'A',
      f2: opts.f2 || 'A',
      f3: opts.f3 || 'A',
      f4: opts.f4 || 'A',
      f5: opts.f5 || 'A',
      ph: /^[A-Z]$/.test(opts.ph) ? opts.ph : 'X',
      fc: /^[K1234]$/.test(opts.fc || '') ? opts.fc : '4',
    }
    if (S.opts.f4 !== 'B') S.setup = false
    S.api = api
    S.root = root
    wire(root)
    draw(root)
  },

  _sim: sim,
  _freeAge: freeAge,
  _flush: flush,
  _state: S,
  _reset: function () {
    clearTimeout(S.timer)
    return reset()
  },
}

export const finance = PAGES.finance
