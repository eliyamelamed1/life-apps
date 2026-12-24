/* Finance page. Plain JavaScript that builds HTML strings; every class starts with fi-. */

const PAGES = {}

// ---------- field definitions (keys = exact Notion property names of the Inputs row) ----------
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

// ---------- module state (survives re-renders; reset only when data.fetchedAt changes) ----------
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

// ---------- helpers ----------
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

// ---------- model (all amounts in today's shekels — the Notion page removes inflation) ----------
// sim(): keep working (stopAge null) or stop at age s (work through age s-1), then live on liquid money
// (portfolio after capital-gains tax, study funds, cash) and, from the pension access age, the pension annuity.
// ranOut = first age with unmet spend before 95 (used only by the "Stop at" check). Free age = freeAge() below.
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
// Free age = your own safe-withdrawal rule (Notion: Withdrawal Rate, Monthly Spend in Retirement), on the keep-working path:
// the first month at which liquid money after capital-gains tax (stocks after CGT + study funds + cash) x withdrawal rate
// covers the yearly spend. From the pension access age the net pension annuity (balance / annuity factor x (1 - pension tax))
// reduces what liquid money must cover: needed = (spend - pension) x 12 / rate. Months: linear between yearly rows.
// Returns {age (whole stop age = ceil), y, m, f (float age), year, liq, need, pen} or null if not before MAXFREE.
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
    return { age: Math.ceil(f - 1e-9), y: y, m: mo, f: y + mo / 12, year: R.Y0 + y - R.A0, liq: t.liq, need: t.need, pen: t.pen }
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

// ---------- writes: debounced, optimistic, exact rollback of the failed keys ----------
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
        if (st !== S) return // data was re-fetched meanwhile: nothing local to undo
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

// ---------- privacy (hashed code in this browser, key ld.finPin; lock state ld.finLocked) ----------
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

// ---------- markup pieces ----------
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
// pick: show only the active group (others rendered hidden: keeps inputs/focus stable); skip: keys shown elsewhere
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
// one-group input panel: head row with a group dropdown (no long scrolling list)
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

// ---------- computed context ----------
function compute() {
  var I = S.I,
    sc = scNum()
  var R = sim(I, sc, S.stop),
    RC = sim(I, -1, S.stop),
    RA = sim(I, 1, S.stop)
  var fa = freeAge(I, sc)
  return { I: I, sc: sc, R: R, RC: RC, RA: RA, fa: fa, faC: freeAge(I, -1), faA: freeAge(I, 1), uq: rowAt(R, S.until) }
}
function metric(c) {
  return { f: c.fa ? c.fa.f : null, by: c.uq.T }
}

// ---------- chart ----------
// width of the chart box in px (viewBox = real px, so axis text keeps its CSS size on phones)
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
// "Stop working at age" check: simulate stopping then; note when it is earlier than the withdrawal-rate rule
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
// f3 B: one row per account — where the money sits, per year (selected year highlighted)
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
// f3 A: selected-year split today-money vs future deposits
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

// ---------- regions (re-filled on every keystroke without touching any input) ----------
function chip(c) {
  var b = S.delta
  if (!b) return ''
  if (S.opts.f2 === 'B' || S.narrow) {
    // phone hero is always the free age
    if (b.f == null || !c.fa) return ''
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
// the withdrawal rule in words (shown only in the \u24d8 sheet)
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
}
function soft(root) {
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

// ---------- phone (container <= 640px): 3 calm layouts (ph A Freedom bar · B Timeline · C Two numbers) ----------
// Every layout shows on ONE screen: free age, liquid today vs needed, accumulation chart, invest / mo, capital history.
var IC = {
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
} // every phone layout is calm
var PL = function () {
  return S.opts.ph === 'B' || S.opts.ph === 'C' ? S.opts.ph : 'A'
}
var lb = function (s) {
  return '<span class="fi-plb">' + s + '</span>'
}
// values of a row at a fractional age (linear between yearly rows)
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
// shared numbers for the phone layouts (same withdrawal rule as the hero): liquid after tax today vs liquid needed at the free age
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
  var fF = c.fa ? R.Y0 + (c.fa.f - R.A0) : null // fractional calendar year of the free point
  var end = c.fa ? Math.max(R.Y0 + 1, c.fa.year) : Math.max(R.Y0 + 1, Math.min(S.until, R.S[R.S.length - 1].y))
  var endT = c.fa ? atAge(R, c.fa.f).T : rowAt(R, end).T
  return (c.fx = { liq: liq, need: need, base: base, p: p, hist: hist, fF: fF, end: end, endT: endT, tot: R.S[0].T })
}
var pctTxt = function (p) {
  return Math.round(p * 100) + '%'
}
// value of one year: actual history before the plan start, model total from it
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
// liquid today vs needed: one bar with both numbers and the %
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
// A: accumulation chart — one dot per past year, projection line from today to the free point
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
// C: bars per year — past years (solid), today, forecast (lighter) to the free year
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
// A: 3-stat row (Invest / mo is an input, kept outside this region)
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
// B: timeline rows — actual years, today, then 25/50/75% of needed and the free year (projection)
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
// C: two big numbers + ring of % toward freedom with the free age in the middle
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
// Invest / mo: tap the value to type (raw text kept while focused, debounced write)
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
function drawPhoneInner(c, priv) {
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
  var el = root.querySelector('.fi-pchbox'),
    w = el && el.clientWidth,
    h = el && el.clientHeight
  if (w && h && (Math.abs(w - S.pW) > 3 || Math.abs(h - S.pH) > 3)) {
    S.pW = Math.round(w)
    S.pH = Math.max(110, Math.round(h))
    var reg = el.parentNode,
      k = reg && reg.getAttribute('data-out')
    if (k && REG[k]) reg.innerHTML = REG[k](c || compute())
  }
}
// sheets: \u24d8 (rule + disclaimer, every layout) and All inputs (phone A)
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

// ---------- whole page ----------
function draw(root) {
  var bw = root.clientWidth || 0
  if (S.opts.f5 === 'B' && !(bw > 0 && bw <= 640)) return drawBoard(root)
  root.className = (root.className || '').replace(/\s*fi-board/g, '')
  if (S.opts.f5 === 'B') S.stop = null
  var opts = S.opts,
    c = compute(),
    R = c.R
  var showLock = opts.f4 === 'B' && (S.locked || S.setup)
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
        IC.eye +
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
    '</nav>' // phone only (CSS): one view at a time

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
      ? '<div class="fi-pwrap"' + (showLock ? ' aria-hidden="true"' : '') + '>' + drawPhoneInner(c, priv) + '</div>'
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
        /* ignore */
      }
    }
  }
  S.drawing = false
  if (pa) fitPhone(root, c)
  else fitChart(root, c)
}

// ---------- events (delegated, wired once per root) ----------
function wire(root) {
  if (root.__finWired) return
  root.__finWired = true
  root.addEventListener('input', function (e) {
    var t = e.target,
      k = t.getAttribute('data-k')
    if (k) {
      if (!Object.prototype.hasOwnProperty.call(S.raw, k)) S.delta = metric(compute())
      S.raw[k] = t.value // raw text is never rewritten while focused
      var v = parseVal(k, t.value)
      if (v === null || v === S.I[k]) return // not a number yet ("", "4.", "-"): keep text, model unchanged
      if (!Object.prototype.hasOwnProperty.call(S.orig, k)) S.orig[k] = S.I[k]
      S.I[k] = v
      queue(k, v)
      soft(root)
      return
    }
    if (t.getAttribute('data-stop')) {
      S.stopRaw = t.value
      var a = /^\s*\d{1,3}\s*$/.test(t.value) ? parseInt(t.value, 10) : NaN,
        A0 = num(S.I['Start Age']) || 26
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
      /* ignore */
    }
  }
}

// ---------- f5 B: plan board (computer) — the live app's Finance: summary strip, plans, yearly stacked bars ----------
function bdMoney(v) {
  return S.hide ? '₪•••' : M(v)
}
function bdShort(v) {
  return S.hide ? '•••' : Mshort(v)
}
function bdPlan() {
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
  var stopYear = R.Y0 + (stop - R.A0),
    at = rowAt(R, stopYear),
    end = Math.max(stopYear + 2, S.until),
    hist = fx(c).hist,
    prev = hist.length ? hist[hist.length - 1] : null
  var a90 = R.S.filter(function (z) {
    return z.age === 90
  })[0]
  var perMo = (at.liqNet * wr) / 12
  return {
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
    '<button type="button" class="bd-btn" data-bd="lock">' + (S.hide ? '🔓 Show' : '🔒 Lock') + '</button>' +
    '<span class="bd-btn bd-ro">Plan: ' + esc(p.name) + '</span>' +
    '<span class="bd-sp"></span>' +
    '<span class="bd-stop"><i></i>Stop at age<button type="button" data-bd="stop-" aria-label="One year earlier">−</button><b>' + b.stop + '</b><button type="button" data-bd="stop+" aria-label="One year later">+</button>' +
    (b.fa && b.stop === b.fa.age ? '<em>goal</em>' : '<button type="button" class="bd-reset" data-bd="stopgoal">goal</button>') +
    '</span>' +
    '<button type="button" class="bd-btn" data-bd="until">Until: ' + b.end + ' ▾</button>' +
    '<button type="button" class="bd-btn" data-bd="view">View: ' + (S.view === 'total' ? 'Total' : 'Breakdown · Today vs deposits') + ' ▾</button>' +
    '</div>' +
    '<div class="bd-main"><div class="bd-chart' + (S.view === 'total' ? ' bd-total' : '') + '">' + bdChart(b, W, Math.max(300, Math.min(520, (root.clientHeight || 900) - 500))) + '</div>' +
    '<aside class="bd-side"><div class="bd-big">' + bdMoney(b.at.T) + ' <em>in ' + b.stopYear + '</em></div>' +
    '<div class="bd-leg"><span><i class="bd-ctod"></i>From today</span><b>' + bdMoney(b.at.today) + '</b></div>' +
    '<div class="bd-leg"><span><i class="bd-cfut"></i>From deposits</span><b>' + bdMoney(b.at.fut) + '</b></div>' +
    '<div class="bd-mo">' + bdMoney(b.perMo) + '/mo ' + (ok ? '<span class="bd-ok">✓ goal</span>' : '<span class="bd-no">below ' + bdMoney(b.spend) + ' goal</span>') + '</div>' +
    '<div class="bd-note' + (lasts ? '' : ' bd-bad') + '">If you stop working then: ' +
    (lasts ? 'lasts for life' + (b.at90 != null ? ' · at 90 ' + bdMoney(b.at90) + " in today's ₪" : '') : 'runs out at age ' + b.ranOut) +
    '</div></aside></div>' +
    '<div class="bd-foot"><div><em>If you stop at ' + b.stop + ' (' + b.stopYear + ')</em><b>' + bdMoney(b.perMo) + '/mo <small>for life</small></b></div>' +
    '<div><em>Savings then</em><b>' + bdMoney(b.at.liqNet) + '</b></div>' +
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
      cur = S.stop
    if (a === 'stop+') p.stop = Math.min(80, cur + 1)
    else if (a === 'stop-') p.stop = Math.max(num(S.I['Start Age']) || 26, cur - 1)
    else if (a === 'stopgoal') p.stop = null
    else if (a === 'year') p.stop = cur + (parseInt(v, 10) - (compute().R.Y0 + (cur - compute().R.A0)))
    else if (a === 'plan') S.plan = parseInt(v, 10)
    else if (a === 'newplan') {
      S.plans.push({ name: 'Plan ' + (S.plans.length + 1), stop: p.stop })
      S.plan = S.plans.length - 1
    } else if (a === 'assume') S.bdA = !S.bdA
    else if (a === 'lock') S.hide = !S.hide
    else if (a === 'view') S.view = S.view === 'total' ? 'parts' : 'total'
    else if (a === 'until') {
      var ul = untilList(compute().R),
        i = ul.indexOf(S.until)
      S.until = ul[(i + 1) % ul.length]
    } else return
    drawBoard(root)
  })
  try {
    new ResizeObserver(function () {
      if (S.opts.f5 === 'B' && Math.abs((root.clientWidth || 0) - (S.bdW || 0)) > 8) draw(root)
    }).observe(root)
  } catch (err) {
    /* ignore */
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
          label: 'Freedom bar',
          desc: 'גיל חופשי למעלה, פס "נזיל היום מול נדרש" עם %, גרף צבירה (נקודות היסטוריה + קו תחזית עד שנת החופש), שורת 3 מספרים',
        },
        {
          v: 'B',
          label: 'Timeline',
          desc: 'ציר זמן מהשנה הראשונה עד שנת החופש: פס לכל שנה בהיסטוריה, Today, ואבני דרך 50%/75%/Free עם השנה',
        },
        { v: 'C', label: 'Two numbers', desc: 'שני מספרים גדולים (נזיל היום | נדרש), טבעת % עם הגיל החופשי במרכז, עמודות הון לפי שנה' },
      ],
      def: 'A',
      rec: 'A',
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
      var keep = { scen: S.scen, until: S.until, view: S.view, hide: S.hide, locked: S.locked, pv: S.pv, grp: S.grp, ptab: S.ptab }
      if (S.data) {
        if (Object.keys(S.pending).length) flush()
        reset()
        Object.assign(S, keep)
      }
      S.data = data
      S.fetched = data.fetchedAt
      S.I = JSON.parse(JSON.stringify((data.plan || {}).inputs || {}))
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
      ph: opts.ph === 'B' || opts.ph === 'C' ? opts.ph : 'A',
    }
    if (S.opts.f4 !== 'B') S.setup = false
    S.api = api
    S.root = root
    wire(root)
    draw(root)
  },
  // exposed for tests / live build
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
