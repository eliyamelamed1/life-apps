

import { start as syStart, touch as syTouch } from './sync.js'
const PAGES = {}
var CATS = ['t', 'k', 'l', 'b', 's', 'a']

var SLOT = { k: 't' }
function slotOf(c) { return SLOT[c] || c }
var WXB = [
  ['hot', 'Hot', '28°+'],
  ['warm', 'Warm', '22–28°'],
  ['mild', 'Mild', '16–22°'],
  ['cool', 'Cool', 'under 16°'],
]
var NOTION_WX = { hot: '☀️ Hot', pleasant: '🌤 Pleasant', cool: '🍂 Cool', cold: '❄️ Cold' }
var TRIPG = { S04: 1, P01: 1, P02: 1 }

var HATS = ['A01']
var ACCS = ['A01', 'A02', 'A03']
function oneHat(acc, keep) {

  var k = keep || HATS.filter(function (h) {
    return acc[h]
  })[0]
  HATS.forEach(function (h) {
    if (h !== k) delete acc[h]
  })
  return acc
}
var GAP_OK = 4,
  GAP_BW = { hot: 0.25, warm: 0.4, mild: 0.3, cool: 0.05 }

var GROUPS = [
  [
    'basic',
    't',
    'Basic tee',
    'Basic tee',
    [
      ['T04', 'Cloud', '#f4f2ec'],
      ['T05', 'Ink', '#23252b'],
      ['T06', 'Oat', '#d8c3a0'],
      ['T07', 'Cocoa', '#5a3d2e'],
      ['T08', 'Slate', '#666b73'],
      ['T09', 'Mint', '#b5ddcb'],
    ],
  ],
  [
    'print',
    't',
    'Print tee',
    'Print tee',
    [
      ['T10', 'Clay · Sun', '#8a5a41'],
      ['T11', 'Cream · Wave', '#efe8d6'],
      ['T12', 'Cream · Leaf', '#e6dcc2'],
      ['T13', 'Black · Moon', '#202124'],
      ['T14', 'Grey · Kite', '#9b9ea3'],
    ],
  ],
  [
    'check',
    'l',
    'Check shirt',
    'Check shirt',
    [
      ['K03', 'Teal', '#2f6f78'],
      ['K04', 'Cream', '#e9dfc9'],
    ],
  ],
  [
    'jeans',
    'b',
    'Jeans',
    'Jeans',
    [
      ['J03', 'Faded', '#a7bfd6'],
      ['J02', 'Sky', '#8db4dd'],
      ['J04', 'Mid blue', '#5478a8'],
      ['J05', 'Indigo', '#26304d'],
    ],
  ],
  [
    'trail',
    'b',
    'Trail pants',
    'Trail pants',
    [
      ['P01', 'Sand', '#bda172'],
      ['P02', 'Charcoal', '#4c4f54'],
    ],
  ],
  [
    'run',
    's',
    'Runner',
    'Runner',
    [
      ['S02', 'White', '#eceae4'],
      ['S05', 'Black', '#222325'],
    ],
  ],
]

var IC = {
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-2"/>',
  eraser: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  bookmark: '<path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  up: '<path d="M7 10v12M15 5.9 14 10h5.8a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.4 22H7V10l4-8a3 3 0 0 1 4 3.9z"/>',
  down: '<path d="M17 14V2M9 18.1 10 14H4.2a2 2 0 0 1-2-2.3l1.4-8A2 2 0 0 1 5.6 2H17v12l-4 8a3 3 0 0 1-4-3.9z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2"/><circle cx="15.5" cy="15.5" r="1.2"/><circle cx="15.5" cy="8.5" r="1.2"/><circle cx="8.5" cy="15.5" r="1.2"/>',
}
function ic(n, cls) {
  return (
    '<svg class="sty-ic' +
    (cls ? ' sty-ic-' + cls : '') +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    IC[n] +
    '</svg>'
  )
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  })
}

var LFX = !(typeof location !== 'undefined' && /[?&]lf=0/.test(location.hash))
var S = null
function todayOf(data) {
  var d = data && (data.asOf || data.today)
  if (d && /^\d{4}-\d\d-\d\d/.test(d)) return String(d).slice(0, 10)
  var n = new Date(),
    p = function (x) {
      return (x < 10 ? '0' : '') + x
    }
  return n.getFullYear() + '-' + p(n.getMonth() + 1) + '-' + p(n.getDate())
}

function loadPref() {
  try {
    var p = JSON.parse(localStorage.getItem('styler_pref') || '{}')
    return p && typeof p === 'object' ? p : {}
  } catch (e) {
    return {}
  }
}
function savePref() {
  try {
    localStorage.setItem('styler_pref', JSON.stringify(S.pref))
  } catch (e) {}
}
function lsGet(k, d) {
  try {
    var v = localStorage.getItem(k)
    return v == null ? d : v
  } catch (e) {
    return d
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, v)
  } catch (e) {}
  if (String(k).indexOf('styler_lcat') === 0) syEdit()
}

var syLast = 0
function syEdit() {
  syLast = Date.now()
  syTouch()
}

var LOC_KEY = 'styler_mine'
function locLoad() {
  try {
    var o = JSON.parse(localStorage.getItem(LOC_KEY) || 'null') || {}
    return { add: Array.isArray(o.add) ? o.add : [], fav: o.fav && typeof o.fav === 'object' ? o.fav : {}, hide: o.hide && typeof o.hide === 'object' ? o.hide : {} }
  } catch (e) {
    return { add: [], fav: {}, hide: {} }
  }
}
function locSaveObj(o) {
  try {
    localStorage.setItem(LOC_KEY, JSON.stringify(o))
    var ok = localStorage.getItem(LOC_KEY) === JSON.stringify(o)
    if (ok) syEdit()
    return ok
  } catch (e) {
    return false
  }
}

var IDFIX = {}
function fixIds(a) {
  return Array.isArray(a) ? a.map(function (c) { return IDFIX[c] || c }) : a
}
var HOOD = {}
function hoodLook(g) {
  if (g && HOOD[g.t]) { g.l = g.t; g.t = 'T04' }
  return g
}
function fixKey(k) {
  k = String(k).replace(/T(1[5-9]|2[01])\b/g, function (m) { return IDFIX[m] || m })
  var a = k.split('|')
  if (a.length === 4 && HOOD[a[0]]) { a[1] = a[0]; a[0] = 'T04'; k = a.join('|') }
  return k
}

var CLEARED = {}
var CLEAR_TAG = '20261227'
function clearOldLooks() {
  try {
    if (localStorage.getItem('styler_looks_cleared') === CLEAR_TAG) return
    localStorage.setItem('styler_mine_bak_' + CLEAR_TAG, localStorage.getItem(LOC_KEY) || '')
    locPut(function (o) {
      o.add.forEach(function (l) { if (l && l.id) o.hide[l.id] = 1 })
      Object.keys(CLEARED).forEach(function (id) { o.hide[id] = 1 })
      o.fav = {}
    })
    localStorage.setItem('styler_looks_cleared', CLEAR_TAG)
  } catch (e) {  }
}
function uniqLooks(a) {
  var seen = {}
  return a.filter(function (l) { var k = normKey(l.codes); if (seen[k]) return false; seen[k] = 1; return true })
}
function locApply(looks) {
  looks = looks.filter(function (l) { return !CLEARED[l.id] })
  var o = locLoad()
  var out = looks.filter(function (l) { return !o.hide[l.id] }).map(function (l) { if (Object.prototype.hasOwnProperty.call(o.fav, l.id)) l.fav = !!o.fav[l.id]; return l })
  var mine = o.add.filter(function (l) { return l && l.id && Array.isArray(l.codes) && !o.hide[l.id] }).map(function (l) { var r = Object.assign({}, l); r.codes = fixIds(r.codes); if (Object.prototype.hasOwnProperty.call(o.fav, l.id)) r.fav = !!o.fav[l.id]; return r })
  return uniqLooks(mine.concat(out))
}

function locPut(fn) { var o = locLoad(); fn(o); return locSaveObj(o) }

function init(data) {
  var TODAY = todayOf(data)
  var IT = {},
    AT = {},
    CAT = {},
    ORDER = {}
  ;(data.wardrobe || []).forEach(function (g) {
    ORDER[g.cat] = []
    g.items.forEach(function (it) {
      IT[it.c] = it
      CAT[it.c] = slotOf(g.cat)
      ORDER[g.cat].push(it.c)
      if (it.at) AT[it.c] = it.at
    })
  })
  var pref = loadPref()
  pref.w = pref.w || {}
  Object.keys(pref.w).forEach(function (k) {
    var nk = fixKey(k)
    if (nk !== k) { pref.w[nk] = pref.w[k]; delete pref.w[k] }
  })
  pref.no = pref.no || {}
  pref.yes = pref.yes || {}
  pref.mid = pref.mid || {}
  ;['yes', 'no', 'mid'].forEach(function (b) { Object.keys(pref[b]).forEach(function (k) { var nk = fixKey(k); if (nk !== k) { pref[b][nk] = pref[b][k]; delete pref[b][k] } }) })
  ;(data.liked || []).forEach(function (k) {
    if (!pref.no[k] && !pref.mid[k]) pref.yes[k] = 1
  })
  var wxs = null
  try {
    wxs = JSON.parse(lsGet('styler_wx', 'null'))
  } catch (e) {
    wxs = null
  }
  if (!wxs || wxs.d !== TODAY) wxs = null
  var dl = data.defaultLook || {}
  var looks = (data.looks || []).map(function (l) {
    return Object.assign({}, l)
  })
  clearOldLooks()
  looks = locApply(looks)
  var favN = looks.filter(function (l) {
    return l.fav
  }).length
  var G = {},
    GOF = {}
  GROUPS.forEach(function (x) {
    var m = x[4]
      .filter(function (y) {
        return IT[y[0]] && CAT[y[0]] === x[1]
      })
      .map(function (y) {
        return { c: y[0], nm: y[1], sw: y[2] }
      })
    if (m.length < 2) return
    G[x[0]] = { id: x[0], cat: x[1], n: x[2], s: x[3], m: m }
    m.forEach(function (y) {
      GOF[y.c] = x[0]
    })
  })
  var worn = {}
  ;(data.worn || []).forEach(function (w) {
    var k = normKey(w.codes)
    if (!worn[k] || w.date > worn[k]) worn[k] = w.date
  })
  S = {
    data: data,
    today: TODAY,
    fetchedAt: data.fetchedAt,
    pending: {},
    err: null,
    IT: IT,
    AT: AT,
    CAT: CAT,
    ORDER: ORDER,
    pref: pref,
    look: { t: dl.t || 'T04', l: dl.l || '', b: dl.b || 'J03', s: dl.s || 'S02' },
    acc: {},
    lock: {},
    hist: [],
    mode: lsGet('styler_mode', 'day') === 'trip' ? 'trip' : 'day',
    band: wxs && wxs.b ? wxs.b : (data.weather || {}).band || 'mild',
    rain: !!(wxs && wxs.r),
    bandAuto: !wxs,
    lv: favN ? 'fav' : 'all',
    tab: 'picks',
    ctab: 't',
    menu: null,
    seed: 0,
    looks: looks,
    worn: worn,
    wished: {},
    gap: null,
    G: G,
    GOF: GOF,
    gLast: {},
    lf: 'all',
    lsel: null,
    lnew: false,
    lcats: lcatsInit(looks),
    lcat: lcatInit(looks),
  }

  try {
    var cur = JSON.parse(localStorage.getItem('styler_cur') || 'null')
    var okId = function (id) { return !id || !!IT[id] }
    if (cur && cur.look) hoodLook(cur.look)
    if (cur && cur.look && okId(cur.look.t) && okId(cur.look.l) && okId(cur.look.b) && okId(cur.look.s)) {
      S.look = { t: cur.look.t || S.look.t, l: cur.look.l || '', b: cur.look.b || S.look.b, s: cur.look.s || S.look.s }
      S.acc = cur.acc && typeof cur.acc === 'object' ? cur.acc : {}
      S.lock = cur.lock && typeof cur.lock === 'object' ? cur.lock : {}
    }
  } catch (e) {  }
}
function keepCur() {
  try { var v = JSON.stringify({ look: S.look, acc: S.acc, lock: S.lock }); if (localStorage.getItem('styler_cur') !== v) localStorage.setItem('styler_cur', v) } catch (e) {  }
}

function A(p) {

  return (S.data.assetBase || '') + p
}
function layersOf(g, acc) {
  var L = [A('tryon/' + (g.b || 'J03') + '.svg')]
  if (g.s) L.push(A('tryon/' + (g.b && /^N\d\d$/.test(g.b) ? g.s + '_' + g.b : g.s === 'S04' && g.b ? 'S04_' + g.b : g.s) + '.svg'))
  if (g.t && !HOOD[g.l]) L.push(A('tryon/top_' + g.t + '.svg'))
  if (g.l) L.push(A('tryon/' + (HOOD[g.l] ? 'top_' : '') + g.l + '.svg'))
  ACCS.forEach(function (x) {
    if (acc && acc[x]) L.push(A('tryon/' + x + '.svg'))
  })
  return L
}
function figHtml(g, acc, cls) {
  return (
    '<div class="sty-fig ' +
    (cls || '') +
    '">' +
    layersOf(g, acc)
      .map(function (s) {
        return '<img src="' + esc(s) + '" alt="" draggable="false">'
      })
      .join('') +
    '</div>'
  )
}
function lookKey(g) {
  return [g.t, g.l || '-', g.b, g.s].join('|')
}
function nm(c) {
  var it = S.IT[c]
  return it ? it.n : c
}
function sn(c) {
  var it = S.IT[c]
  return it ? it.s : c
}
function codesOf(g, acc) {

  var out = []
  if (g.l) out.push(g.l)
  if (g.t) out.push(g.t)
  if (g.b) out.push(g.b)
  if (g.s) out.push(g.s)
  ACCS.forEach(function (a) {
    if (acc && acc[a]) out.push(a)
  })
  return out
}
function normKey(codes) {
  return (codes || []).slice().sort().join('_')
}
function lookName(g) {
  return (g.l ? sn(g.l) : sn(g.t)) + ' + ' + sn(g.b).toLowerCase()
}
function wxOf(codes) {
  var has = function (a) {
    return codes.some(function (i) {
      return a.indexOf(i) >= 0
    })
  }
  if (has(['K01', 'K02', 'K07', 'A01', 'P03'])) return 'cold'
  if (has(['K03', 'K04', 'K05', 'K06'])) return 'cool'
  return 'pleasant'
}
function savedLook(g, acc) {
  var k = normKey(codesOf(g, acc))
  return (
    S.looks.filter(function (l) {
      return normKey(l.codes) === k
    })[0] ||

    (S.wornLk && S.wornLk.k === k
      ? S.looks.filter(function (l) {
          return l.id === S.wornLk.id
        })[0] || null
      : null)
  )
}

function liveId(id, key) {
  if (S.looks.some(function (x) { return x.id === id })) return id
  var hit = key && S.looks.filter(function (x) { return normKey(x.codes) === key })[0]
  return hit ? hit.id : id
}

function hueD(a, b) {
  var d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}
function pairs(g) {
  var a = [g.t, g.l, g.b, g.s].filter(Boolean),
    out = []
  for (var x = 0; x < a.length; x++) for (var y = x + 1; y < a.length; y++) out.push(a[x] < a[y] ? a[x] + '+' + a[y] : a[y] + '+' + a[x])
  return out
}

var SIMPLE = {
  maxColors: 3,
  tooMany: -3,
  strongStep: 0.65,
  strong: -1.5,
  gentle: 1,
  mixTemp: -2.5,

  avoid: [],
}
function scoreLook(g, why, band, rain) {
  var AT = S.AT,
    PREF = S.pref,
    MODE = S.mode
  if (band === undefined) {
    band = S.band
    rain = S.rain
  }
  var t = AT[g.t] || AT.T04,
    b = AT[g.b] || AT.J03,
    s = AT[g.s] || AT.S02,
    l = g.l ? AT[g.l] || null : null,
    sc = 0,
    veto = 0
  var add = function (v, txt, hard) {
    sc += v
    if (hard) veto = 1
    if (why && txt) why.push([hard ? v - 5 : v, txt])
  }
  if (l && l.hd) { t = l; l = null }
  var dtb = Math.abs(t.L - b.L),
    outer = l || t

  var warmPc = [t, l, b].some(function (x) {
      return x && x.f === 'e'
    }),
    coolPc = [t, l, b].some(function (x) {
      return x && (x.tx === 'denim' || (x.s < 0.2 && x.L > 0.2 && x.L < 0.85))
    })
  if (warmPc && coolPc) add(SIMPLE.mixTemp, 'warm and cool mixed')
  if (Math.abs(outer.L - b.L) >= SIMPLE.strongStep && outer !== t) add(SIMPLE.strong, 'layer and trousers in strong contrast')
  if (dtb >= SIMPLE.strongStep) add(SIMPLE.strong, 'strong contrast')
  else if (dtb >= 0.15) add(SIMPLE.gentle, 'gentle light/dark step')
  else if (dtb < 0.15 && !l && !(t.f === 'n' && b.f === 'n')) add(-2, 'top and pants too similar')
  if (l) {
    var dl = Math.abs(l.L - t.L)
    if (dl >= 0.35) add(1.5, 'layer stands out from shirt')
    else if (dl < 0.15) add(-1.5, 'layer blends into shirt')
  }
  var col = [t, l, b, s].filter(function (x) {
      return x && x.s >= 0.2
    }),
    comp = 0,
    ana = 0,
    clash = 0
  for (var i = 0; i < col.length; i++)
    for (var j = i + 1; j < col.length; j++) {
      var dh = hueD(col[i].h, col[j].h)
      if (dh >= 150) comp = 1
      else if (dh <= 35) ana = 1
      else if (col[i].s > 0.35 && col[j].s > 0.35) clash = 1
    }
  if (comp) add(1.5, 'complementary colors')
  else if (ana && col.length >= 2) add(0.5, 'analogous colors')
  if (clash) add(-2, 'colors clash', 1)
  if (!col.length) add(0.5, 'clean neutral palette')
  var hues = []
  ;[t, l, b, s].forEach(function (x) {
    if (!x || x.tx === 'denim') return
    ;(x.pal || [[x.h, x.L, x.s]]).forEach(function (c) {
      if (
        c[2] >= 0.2 &&
        !hues.some(function (h) {
          return hueD(h, c[0]) <= 30
        })
      )
        hues.push(c[0])
    })
  })
  if (hues.length > 2) add(-2, 'too many colors', 1)
  var grp = function (x) {
    if (x.tx === 'denim' || (x.s >= 0.2 && x.h >= 180 && x.h <= 260)) return 'blue'
    if (x.s >= 0.2) return x.h < 70 ? 'earth' : 'c' + Math.round(x.h / 40)
    return x.L <= 0.25 ? 'light' : x.L >= 0.8 ? 'dark' : 'grey'
  }
  var G = {}
  ;[t, l, b, s].forEach(function (x) {
    if (!x) return
    G[grp(x)] = 1
    ;(x.pal || []).forEach(function (c) {
      if (c[2] >= 0.3) G[grp({ h: c[0], L: c[1], s: c[2] })] = 1
    })
  })
  var nG = Object.keys(G).filter(function (k) {
    return k !== 'light' && k !== 'dark' && k !== 'grey'
  }).length
  var nAll = Object.keys(G).length
  if (nAll > SIMPLE.maxColors) add(SIMPLE.tooMany, 'more than ' + SIMPLE.maxColors + ' colours')
  if (nG > 2) add(-2, 'too many colors (' + nG + ')', 1)
  else if (nG <= 1) add(0.5, 'calm palette')
  var brownDark = [t, l, b].some(function (x) {
      return x && x.f === 'e' && x.L >= 0.6
    }),
    blackPc = [t, l, b, s].some(function (x) {
      return x && x.s < 0.2 && x.L >= 0.85
    })
  if (brownDark && blackPc) add(-2, 'brown with black', 1)
  if (
    col.filter(function (x) {
      return x.s > 0.6
    }).length &&
    col.filter(function (x) {
      return x.s > 0.35
    }).length > 1
  )
    add(-1, 'two loud colors')
  if (t.f === 'e' && b.f === 'e' && s.L > 0.2) add(-1, 'tonal earth needs a white anchor')
  var pal = l ? l.pal || (l.s >= 0.2 ? [[l.h, l.L, l.s]] : []) : []
  if (l && t.s >= 0.2 && pal.length) {
    var echo = pal.some(function (c) {
      return hueD(c[0], t.h) <= 30 && Math.abs(c[1] - t.L) <= 0.35
    })
    if (echo) add(1, 'shirt echoes a color in the outfit')
    else add(-3, "shirt color doesn't relate to the layer", 1)
  }
  var lightAcc = ((l && l.pal) || []).some(function (c) {
    return c[1] <= 0.35
  })
  if (l && !lightAcc && l.L >= 0.65 && b.L >= 0.65 && Math.abs(l.L - b.L) < 0.3) add(-2, 'dark layer melts into dark pants', 1)
  if (l && (l.tx === 'pile' || l.tx === 'flannel' || l.tx === 'fleece' || l.tx === 'cord')) add(0.5, 'texture contrast over smooth tee')
  if (l && l.tx === 'flannel' && b.tx === 'denim') add(1, 'flannel + denim')
  if (l && l.tx === 'cord' && b.tx === 'denim') add(1, 'corduroy + denim')
  if (l && (l.tx === 'pile' || l.tx === 'fleece') && (b.tx === 'denim' || b.o)) add(0.5, 'cozy fleece + rugged pants')
  if (l && l.tx === 'tech' && b.tx === 'tech') add(1, 'technical set')
  if (l && l.tx === 'tech' && g.s === 'S01') add(-1, 'tech shell with dress sneakers')
  var fms = [t, l, b, s].filter(Boolean).map(function (x) {
      return x.fm
    }),
    span = Math.max.apply(null, fms) - Math.min.apply(null, fms)
  if (span > 1) add(-1.5 * (span - 1) * 2, 'mixes sporty and dressy pieces')
  else if (span <= 0.5) add(0.5, 'consistent style')
  var pats = [t, l].filter(function (x) {
    return x && x.pt
  })
  if (pats.length > 1)
    add(
      pats.some(function (x) {
        return x.pt === 'plaid' || x.pt === 'ethnic'
      }) &&
        pats.some(function (x) {
          return x.pt === 'stripe' || x.pt === 'graphic'
        })
        ? -2
        : -1,
      'two patterns fight',
      1,
    )
  if (t.pt === 'graphic' && !l) add(0.3, 'graphic tee as the focus')
  if (g.t === 'T03') add(-3, 'running top')
  SIMPLE.avoid.forEach(function (pr) {
    var ids = [g.t, g.l, g.b, g.s]
    if (ids.indexOf(pr[0]) >= 0 && ids.indexOf(pr[1]) >= 0) add(-4, 'you rated this pairing down', 1)
  })

  if (b.cut === 'wide' && (g.s === 'S02' || g.s === 'S05')) add(1, 'chunky sneakers with wide cargo')
  if (b.cut === 'wide' && g.s === 'S01') add(-1.5, 'slim sneakers under wide cargo')
  if (b.cut === 'jog' && (g.s === 'S03' || g.s === 'S04')) add(-4, 'no sandals or boots with joggers', 1)
  if (b.cut === 'jog' && g.s === 'S01') add(1, 'clean sneakers with cuffed joggers')
  if (b.cut === 'jog' && (g.s === 'S02' || g.s === 'S05')) add(-1, 'chunky sneakers on cuffed joggers')
  if (s.L < 0.15) add(0.5, 'white sneakers anchor it')
  if (g.s === 'S05' && (t.L > 0.8 || (l && l.L > 0.8) || b.L > 0.8)) add(1, 'black shoes echo a dark piece')
  if (g.s === 'S05' && t.L < 0.2 && b.L < 0.35 && !l) add(-1, 'black shoes heavy under light outfit')
  if (s.sum && l && l.w >= 1) add(-3, 'sandals with a jacket', 1)
  if (b.o && (g.s === 'S04' || (l && l.o))) add(1, 'outdoor pieces together')
  if (g.s === 'S04' && !b.o && b.L < 0.4) add(-0.5, 'boots with light jeans')
  var lw = 0
  pairs(g).forEach(function (p) {
    lw += 1.2 * (PREF.w[p] || 0)
  })
  if (lw) add(lw, lw > 0 ? 'you liked similar' : 'you disliked similar')
  var lw2 = l ? l.w || 0 : 0,
    hot = band === 'hot'
  if (b.sh)
    add(hot ? 2 : band === 'warm' ? 1 : band === 'mild' ? -3 : -5, hot || band === 'warm' ? 'shorts for the heat' : 'too cool for shorts')
  if (t.w && l && (l.w || 0) < 2) add(-2, 'shirt over a hoodie', 1)
  if (t.w && (hot || band === 'warm')) add(hot ? -4 : -2, 'too warm for a hoodie')
  if (hot) {
    if (l) add(-4, 'too hot for a layer')
    if (!b.sh) {
      if (b.o) add(0.5, 'zip-off pants for the heat')
      else if (b.L > 0.6) add(-1, 'dark denim in the heat')
    }
    if (s.sum) add(1, 'sandals for the heat')
    if (g.s === 'S04') add(-2, 'boots in the heat')
  }
  if (band === 'warm') {
    if (lw2 >= 2 && !(rain && g.l === 'K05')) add(-3, 'layer too warm')
    else if (lw2 === 1) add(0.3, 'light open layer')
    if (g.s === 'S04') add(-1, 'boots on a warm day')
  }
  if (band === 'mild') {
    if (!l && !t.w) add(-1, 'a bit cool for just a tee')
    else if (!l && t.w) add(1, 'a hoodie is enough for mild')
    else if (lw2 <= 2) add(1.5, 'right layer for mild weather')
    else add(-2, 'too warm a layer')
    if (s.sum) add(-2, 'too cool for sandals')
  }
  if (band === 'cool') {
    if (!l) add(-4, 'too cold without a layer')
    else if (lw2 >= 2) add(1.5, 'warm layer for the cold')
    else add(-1, 'layer too light')
    if (s.sum) add(-4, 'too cold for sandals')
  }
  if (rain) {
    if (g.l === 'K05') add(3, 'rain jacket')
    else if (g.l === 'K06') add(1, 'softshell sheds drizzle')
    else add(-1, 'no rain layer')
    if (s.sum) add(-3, 'sandals in rain')
  }
  var hat = g === S.look && S.acc ? HATS.filter(function (h) { return S.acc[h] })[0] : ''
  if (hat === 'A01') {

    if (band === 'cool') add(1, 'beanie for the cold')
    else if (hot || band === 'warm') add(hot ? -3 : -2, 'too warm for a beanie')
  } else if (hat === 'A04') {

    if (hot || band === 'warm') add(1, 'cap for the sun')
    else if (band === 'cool') add(-0.5, 'a cap won\u2019t keep you warm')
  } else if (hat === 'A05') {

    if (MODE === 'trip' || b.o) add(1.5, 'sun hat for the trail')
    else add(-1, 'trail hat, not everyday')
    if (hot || band === 'warm') add(0.5, 'shade in the heat')
  }
  if (MODE === 'trip') {
    if (g.s !== 'S04') add(-3, 'a trip needs hiking boots', 1)
    if (!b.o) add(-1, 'jeans on a trip')
    else add(1, 'trip pants')
  } else if (TRIPG[g.s] || TRIPG[g.b]) {

    var own = S.lock && ((TRIPG[g.b] && S.lock.b && g.b === S.look.b) || (TRIPG[g.s] && S.lock.s && g.s === S.look.s))
    if (!own) add(-3, 'trip gear, not everyday', 1)
  }
  if (veto) sc = Math.min(sc, -0.5)
  var mk = lookKey(g)
  if (PREF.yes[mk]) {
    if (why) why.unshift([9, 'you liked this look'])
    sc = Math.max(sc, 6)
  } else if (PREF.mid[mk]) sc = Math.min(Math.max(sc, 0), 3)
  if (PREF.no[mk]) sc -= 50
  return sc
}
function verdict(sc) {
  return sc >= 3.5 ? ['good', 'Great match'] : sc >= 0 ? ['ok', 'OK'] : ['bad', "Doesn't work"]
}
function topWhy(g, n) {
  var w = []
  scoreLook(g, w)
  w.sort(function (x, y) {
    return Math.abs(y[0]) - Math.abs(x[0])
  })
  return w
    .slice(0, n || 2)
    .map(function (x) {
      return (x[0] > 0 ? '✓ ' : '✕ ') + x[1]
    })
    .join(' · ')
}

function randLook(rnd, lock, base) {
  var R = function (a) {
      return a[Math.floor(rnd() * a.length)]
    },
    trip = S.mode === 'trip',
    O = S.ORDER
  var tops = (O.t || []).filter(function (c) {
    return c !== 'T03'
  })
  return {
    t: lock.t ? base.t : R(tops),
    l: lock.l
      ? base.l
      : rnd() < 0.45
        ? ''
        : R(trip ? ['K02', 'K05', 'K06', 'K07', 'K03', 'K04'] : ['K01', 'K02', 'K03', 'K04', 'K05', 'K06']),
    b: lock.b ? base.b : R(trip ? ['P01', 'P02', 'P01', 'P02', 'J03'] : ['J03', 'J02', 'J04', 'J05']),
    s: lock.s ? base.s : R(trip ? ['S04'] : ['S02', 'S05', 'S01', 'S03']),
  }
}
function genLook(rnd, lock, base, avoid) {
  var c = [],
    seen = {}
  for (var k = 0; k < 80; k++) {
    var g = randLook(rnd, lock, base),
      key = lookKey(g)
    if (seen[key] || (avoid && avoid(g))) continue
    seen[key] = 1
    c.push({ g: g, sc: scoreLook(g) })
  }
  if (!c.length) return randLook(rnd, lock, base)
  c.sort(function (x, y) {
    return y.sc - x.sc
  })
  var ok = c.filter(function (x) {
    return x.sc >= 3.5
  })
  if (!ok.length) ok = c
  return ok[Math.floor(rnd() * Math.min(6, ok.length))].g
}
function seeded(str) {
  var h = 2166136261
  for (var i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return function () {
    h |= 0
    h = (h + 0x6d2b79f5) | 0
    var q = Math.imul(h ^ (h >>> 15), 1 | h)
    q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296
  }
}
function todaysPicks() {
  var rnd = seeded(S.today + '|' + S.seed + '|' + S.mode + '|' + S.band + '|' + S.rain),
    cl = S.look,
    lk = S.lock
  var any = ['t', 'l', 'b', 's'].some(function (c) {
      return lk[c]
    }),
    seen = {},
    out = []
  for (var i = 0; i < 8 && out.length < 3; i++) {
    var g = genLook(rnd, lk, cl, function (x) {
      return seen[lookKey(x)] || (!any && seen['T' + x.t]) || (any && lookKey(x) === lookKey(cl))
    })
    var k = lookKey(g)
    if (seen[k]) continue
    seen[k] = seen['T' + g.t] = 1
    out.push(g)
  }
  return out
}

function gapRun() {
  var O = S.ORDER,
    GT = (O.t || []).filter(function (c) {
      return c !== 'T03'
    }),
    GL = [''].concat(['K01', 'K02', 'K03', 'K04', 'K05', 'K06']),
    GB = ['J03', 'J02', 'J04', 'J05', 'P01', 'P02'],
    GS = ['S02', 'S05', 'S01', 'S03', 'S04']
  var keepMode = S.mode
  S.mode = 'day'
  var count = function (t, l, b, s) {
    var r = { hot: 0, warm: 0, mild: 0, cool: 0 }
    t.forEach(function (a) {
      l.forEach(function (c) {
        b.forEach(function (d) {
          s.forEach(function (e) {
            var g = { t: a, l: c, b: d, s: e }
            for (var k in r) if (scoreLook(g, null, k, false) >= GAP_OK) r[k]++
          })
        })
      })
    })
    return r
  }
  var own = count(GT, GL, GB, GS),
    out = []
  ;(S.data.buyCandidates || []).forEach(function (c) {
    S.AT[c[0]] = c[4]
    var r = count(c[2] === 't' ? [c[0]] : GT, c[2] === 'l' ? [c[0]] : GL, c[2] === 'b' ? [c[0]] : GB, c[2] === 's' ? [c[0]] : GS),
      v = 0,
      top = null
    for (var k in GAP_BW) {
      v += GAP_BW[k] * Math.log(1 + r[k] / Math.max(own[k], 1))
      if (!top || r[k] / Math.max(own[k], 1) > r[top] / Math.max(own[top], 1)) top = k
    }
    delete S.AT[c[0]]
    out.push({ id: c[0], name: c[1], cat: c[2], color: c[3], v: v, kind: c[1].split(',')[0], add: r[top], band: top, have: own[top] })
  })
  S.mode = keepMode
  out.sort(function (a, b) {
    return b.v - a.v
  })
  var seenK = {}
  out = out.filter(function (o) {
    if (seenK[o.kind]) return false
    seenK[o.kind] = 1
    return true
  })
  S.gap = { list: out.slice(0, 4), own: own }
}

function pushHist() {
  S.hist.push({ look: Object.assign({}, S.look), acc: Object.assign({}, S.acc) })
  if (S.hist.length > 30) S.hist.shift()
}
function setLook(g) {
  pushHist()
  S.look = { t: g.t, l: g.l || '', b: g.b, s: g.s }
}
function makeLook() {
  var base = S.look
  setLook(
    genLook(Math.random, S.lock, base, function (x) {
      return lookKey(x) === lookKey(base)
    }),
  )
}
function rate(v) {
  var g = S.look,
    key = lookKey(g),
    P = S.pref
  var rOf = function (k) {
      return P.no[k] ? -1 : P.yes[k] ? 1 : P.mid[k] ? 0.5 : 0
    },
    Wt = function (x) {
      return x === 1 ? 1 : x === 0.5 ? -0.3 : x === -1 ? -1.5 : 0
    }
  var prev = rOf(key)
  if (prev === v) v = 0
  pairs(g).forEach(function (p) {
    P.w[p] = (P.w[p] || 0) - Wt(prev) + Wt(v)
  })
  delete P.no[key]
  delete P.yes[key]
  delete P.mid[key]
  if (v < 0) P.no[key] = 1
  if (v === 1) P.yes[key] = 1
  savePref()
  if (v < 0) makeLook()
}
function ratedOf() {
  var k = lookKey(S.look),
    P = S.pref
  return P.no[k] ? -1 : P.yes[k] ? 1 : 0
}

function seg(items, cur, act) {
  return (
    '<span class="sty-seg">' +
    items
      .map(function (x) {
        return (
          '<button type="button" class="' +
          (x[0] === cur ? 'sty-on' : '') +
          '" data-act="' +
          act +
          '" data-v="' +
          x[0] +
          '" aria-pressed="' +
          (x[0] === cur) +
          '">' +
          esc(x[1]) +
          '</button>'
        )
      })
      .join('') +
    '</span>'
  )
}

function dd(id, label, items, cur, act, head) {
  var open = S.menu === id
  return (
    '<span class="sty-ddw"><button type="button" class="sty-dd" data-act="menu" data-v="' +
    id +
    '" aria-haspopup="menu" aria-expanded="' +
    open +
    '">' +
    label +
    '<span class="sty-caret">▾</span></button>' +
    (open
      ? '<div class="sty-pop" role="menu">' +
        (head ? '<div class="sty-pophd">' + esc(head) + '</div>' : '') +
        items
          .map(function (x) {
            var on = x[3] != null ? x[3] : x[0] === cur
            return (
              '<button type="button" role="menuitem" class="' +
              (on ? 'sty-on' : '') +
              '" data-act="' +
              act +
              '" data-v="' +
              x[0] +
              '"><span>' +
              esc(x[1]) +
              '</span>' +
              (x[2] != null ? '<span class="sty-n">' + esc(x[2]) + '</span>' : '') +
              '</button>'
            )
          })
          .join('') +
        '</div>'
      : '') +
    '</span>'
  )
}

function entries(cat) {
  var out = [],
    seen = {}
  ;((S.ORDER || {})[cat] || []).forEach(function (c) {
    var gid = cat === 'a' ? null : S.GOF[c]
    if (!gid) {
      out.push({ c: c, g: null })
      return
    }
    if (seen[gid]) return
    seen[gid] = 1
    out.push({ c: curMember(S.G[gid]), g: S.G[gid] })
  })
  return out
}
function inGroup(g, c) {
  return g.m.some(function (x) {
    return x.c === c
  })
}
function curMember(g) {

  var c = S.look[g.cat]
  if (c && inGroup(g, c)) return c
  return S.gLast[g.id] && inGroup(g, S.gLast[g.id]) ? S.gLast[g.id] : g.m[0].c
}
function memberOf(g, c) {
  return (
    g.m.filter(function (x) {
      return x.c === c
    })[0] || g.m[0]
  )
}
function syncLast() {
  ;['t', 'l', 'b', 's'].forEach(function (k) {
    var gid = S.GOF[S.look[k]]
    if (gid) S.gLast[gid] = S.look[k]
  })
}
function gDots(g, cat, cur) {

  var show = g.m.slice(0, 5)
  if (
    !show.some(function (x) {
      return x.c === cur
    })
  )
    show[show.length - 1] = memberOf(g, cur)
  return (
    '<span class="sty-gdots">' +
    show
      .map(function (x) {
        var on = x.c === cur
        return (
          '<button type="button" class="sty-gdot' +
          (on ? ' sty-on' : '') +
          '" style="background:' +
          esc(x.sw) +
          '" data-act="gpick" data-cat="' +
          cat +
          '" data-c="' +
          x.c +
          '" data-g="' +
          g.id +
          '" aria-pressed="' +
          on +
          '" aria-label="' +
          esc(g.s + ' · ' + x.nm) +
          '" title="' +
          esc(x.nm) +
          '"></button>'
        )
      })
      .join('') +
    (g.m.length > 5 ? '<span class="sty-gmore">+' + (g.m.length - 5) + '</span>' : '') +
    '</span>'
  )
}
function gPop() {

  var gid = S.menu && S.menu.indexOf('gp:') === 0 ? S.menu.slice(3) : null,
    g = gid && S.G[gid]
  if (!g) return ''
  var cur = curMember(g),
    on = S.look[g.cat] === cur
  return (
    '<div class="sty-pop sty-gpop" role="menu" data-g="' +
    g.id +
    '"><div class="sty-pophd">' +
    esc(g.n) +
    ' · ' +
    g.m.length +
    ' colors</div>' +
    g.m
      .map(function (x) {
        var sel = on && x.c === cur
        return (
          '<button type="button" role="menuitemradio" aria-checked="' +
          sel +
          '" class="' +
          (sel ? 'sty-on' : '') +
          '" data-act="gpick" data-cat="' +
          g.cat +
          '" data-c="' +
          x.c +
          '" data-g="' +
          g.id +
          '"><span class="sty-gsw" style="background:' +
          esc(x.sw) +
          '"></span><span class="sty-gnm" dir="auto">' +
          esc(x.nm) +
          '</span><span class="sty-n">' +
          (sel ? '✓' : '') +
          '</span></button>'
        )
      })
      .join('') +
    '</div>'
  )
}
function placePop(root) {
  var pop = root.querySelector('.sty-gpop')
  if (!pop) return
  var t = root.querySelector('[data-g="' + pop.getAttribute('data-g') + '"][data-act="pick"]')
  if (!t) {
    S.menu = null
    pop.parentNode.removeChild(pop)
    return
  }
  var rr = root.getBoundingClientRect(),
    tr = t.getBoundingClientRect(),
    pw = pop.offsetWidth,
    ph = pop.offsetHeight
  var left = tr.left - rr.left + root.scrollLeft + (tr.width - pw) / 2
  left = Math.max(6, Math.min(left, root.clientWidth - pw - 6))
  var top = tr.top - rr.top + root.scrollTop - ph - 6
  if (tr.top - rr.top - ph - 6 < 6) top = tr.bottom - rr.top + root.scrollTop + 6
  pop.style.left = Math.round(left) + 'px'
  pop.style.top = Math.round(Math.max(0, top)) + 'px'
}
function tileAttrs(cat, e, on, locked, extra) {
  var it = e.c ? S.IT[e.c] : null,
    g = e.g
  var title = g ? g.n + ' · ' + memberOf(g, e.c).nm + (on ? ' — tap to change color' : '') : it ? it.n : 'No layer'
  return (
    ' role="button" tabindex="0" aria-pressed="' +
    on +
    '" data-act="pick" data-cat="' +
    cat +
    '" data-c="' +
    (e.c || '') +
    '"' +
    (g ? ' data-g="' + g.id + '" aria-haspopup="menu" aria-expanded="' + (S.menu === 'gp:' + g.id) + '"' : '') +
    ' title="' +
    esc(title) +
    '"' +
    (extra || '')
  )
}
function lockBtn(cat, locked, label) {
  return (
    '<button type="button" class="sty-lk' +
    (locked ? ' sty-on' : '') +
    '" data-act="lock" data-cat="' +
    cat +
    '" aria-pressed="' +
    locked +
    '" aria-label="' +
    (locked ? 'Unlock ' : 'Lock ') +
    esc(label) +
    '" title="' +
    (locked ? 'Locked: new looks keep it' : 'Lock: build looks around this') +
    '">' +
    ic(locked ? 'lock' : 'unlock') +
    '</button>'
  )
}
function tile(cat, e, o) {
  var c = e.c,
    it = c ? S.IT[c] : null,
    isA = cat === 'a'
  var on = isA ? !!S.acc[c] : (S.look[slotOf(cat)] || '') === (c || '')
  var locked = on && !isA && !!S.lock[slotOf(cat)]
  var label = e.g ? e.g.s : it ? it.s : 'None'
  var h =
    '<div class="sty-tile' +
    (on ? ' sty-on' : '') +
    (locked ? ' sty-locked' : '') +
    (c ? '' : ' sty-none') +
    (e.g ? ' sty-grp' : '') +
    '"' +
    tileAttrs(cat, e, on, locked) +
    '>'
  h += c
    ? '<span class="sty-ph"><img src="' +
      esc(A(it.img)) +
      '" alt="' +
      esc(it.n) +
      '" loading="lazy">' +
      (e.g ? gDots(e.g, cat, c) : '') +
      '</span>'
    : '<span class="sty-ph sty-ph-none">None</span>'
  if (o.s2 === 'A') h += '<span class="sty-lb" dir="auto">' + esc(label) + '</span>'
  if (on && !isA && c) h += lockBtn(cat, locked, label)
  return h + '</div>'
}
function selName(cat) {
  if (cat === 'a') {
    var a = ACCS.filter(function (x) {
        return S.acc[x]
      })
      .map(sn)
    return a.length ? a.join(', ') : 'None'
  }
  var c = S.look[slotOf(cat)]
  if (c && SLOT[cat] === undefined && (S.ORDER[cat] || []).indexOf(c) < 0 && slotOf(cat) === 't') c = ''
  if (c && SLOT[cat] && (S.ORDER[cat] || []).indexOf(c) < 0) c = ''
  return c ? sn(c) : cat === 'l' ? 'No layer' : slotOf(cat) === 't' ? 'None' : '—'
}
function wardRow(cat, o) {
  var g = (S.data.wardrobe || []).filter(function (x) {
    return x.cat === cat
  })[0]
  if (!g) return ''
  var shown = entries(cat)
  if (cat === 'l') shown.unshift({ c: '', g: null })
  var right =
    cat === 'a'
      ? '<span class="sty-meta sty-rr">Pick any</span>'
      : S.lock[slotOf(cat)]
        ? '<span class="sty-meta sty-rr sty-lockd">' + ic('lock', 'sm') + ' Locked</span>'
        : ''
  var sel = o.s2 === 'B' ? '<span class="sty-meta sty-sel" dir="auto">' + esc(selName(cat)) + '</span>' : ''
  var h =
    '<div class="sty-row" data-cat="' +
    cat +
    '"><div class="sty-rh"><h3>' +
    esc(g.label) +
    '</h3>' +
    sel +
    right +
    '</div><div class="sty-tiles">'
  shown.forEach(function (e) {
    h += tile(cat, e, o)
  })
  return h + '</div></div>'
}

function tryPanel() {
  var g = S.look,
    sc = scoreLook(g),
    vd = verdict(sc),
    sv = savedLook(g, S.acc),
    r = ratedOf()
  var last = S.worn[normKey(codesOf(g, S.acc))],
    wornToday = last === S.today
  var lastTxt = last ? (wornToday ? 'Wore it today' : 'Last worn ' + fmtDate(last)) : 'Not worn yet'
  var h =
    '<section class="sty-try"><div class="sty-sh"><h2>Try it on</h2><span class="sty-ctl"><button type="button" class="sty-pri" data-act="gen">' +
    ic('shuffle') +
    'Make me a look</button></span></div>'
  h +=
    '<div class="sty-figwrap">' +
    figHtml(g, S.acc, 'sty-fig-big') +
    '<span class="sty-match sty-' +
    vd[0] +
    '" title="' +
    esc(topWhy(g, 3)) +
    '">' +
    vd[1] +
    '</span></div>'
  h += '<div class="sty-why">' + esc(topWhy(g, 2)) + '</div>'
  h +=
    '<div class="sty-acts">' +
    '<button type="button" class="sty-ib" data-act="undo"' +
    (S.hist.length ? '' : ' disabled') +
    ' aria-label="Undo" title="Undo">' +
    ic('undo') +
    '</button>' +
    '<button type="button" class="sty-btn' +
    (sv ? ' sty-done' : '') +
    '" data-act="' + (sv ? 'unsave' : 'save') + '"' +
    (sv ? ' aria-pressed="true" aria-label="Saved. Click to remove from your looks" title="Saved — click to remove"' : '') +
    (S.own && !sv ? ' aria-haspopup="menu" aria-expanded="' + (S.menu === 'savecat') + '"' : '') +
    '>' +
    (sv ? ic('check') + 'Saved' : 'Save look') +
    '</button>' +
    (S.menu === 'savecat' ? savePop() : '') +
    '<button type="button" class="sty-ib' +
    (r > 0 ? ' sty-on' : '') +
    '" data-act="like" aria-pressed="' +
    (r > 0) +
    '" aria-label="Like" title="Love it: more like this">' +
    ic('up') +
    '</button>' +
    '<button type="button" class="sty-ib' +
    (r < 0 ? ' sty-on' : '') +
    '" data-act="dislike" aria-pressed="' +
    (r < 0) +
    '" aria-label="Dislike" title="Not for me: less like this">' +
    ic('down') +
    '</button>' +
    '<button type="button" class="sty-btn' +
    (wornToday ? ' sty-done' : '') +
    '" data-act="wore"' +
    (wornToday ? ' disabled' : '') +
    ' title="' +
    esc(lastTxt) +
    '">' +
    (wornToday ? ic('check') + 'Worn' : 'Wore today') +
    '</button>' +
    '</div>'
  return h + '</section>'
}
function fmtDate(d) {
  var p = String(d).split('-')
  var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return M[+p[1] - 1] + ' ' + +p[2]
}

function picksBody() {
  var ps = todaysPicks()
  if (!ps.length) return '<div class="sty-empty">No look passes the rules with these locks.</div>'
  return (
    '<div class="sty-picks">' +
    ps
      .map(function (g, i) {
        var sc = scoreLook(g),
          vd = verdict(sc),
          on = lookKey(g) === lookKey(S.look)
        return (
          '<div class="sty-pick' +
          (on ? ' sty-on' : '') +
          '" data-act="trypick" data-i="' +
          i +
          '" role="button" tabindex="0">' +
          figHtml(g, null, 'sty-fig-mini') +
          '<div class="sty-tx"><div class="sty-nm" dir="auto">' +
          esc(lookName(g)) +
          '</div><div class="sty-meta">' +
          esc(sn(g.t)) +
          ' · ' +
          esc(sn(g.s)) +
          '</div><div class="sty-meta sty-wy">' +
          esc(topWhy(g, 2)) +
          '</div></div>' +
          '<span class="sty-v sty-' +
          vd[0] +
          '">' +
          (sc >= 3.5 ? Math.min(10, Math.round(sc + 3)) + '/10' : vd[1]) +
          '</span>' +
          '<button type="button" class="sty-btn" data-act="trypick" data-i="' +
          i +
          '">' +
          (on ? 'On' : 'Try') +
          '</button></div>'
        )
      })
      .join('') +
    '</div>'
  )
}
function picksCtl() {
  return (
    seg(
      [
        ['day', 'Everyday'],
        ['trip', 'Trip'],
      ],
      S.mode,
      'mode',
    ) +
    '<button type="button" class="sty-btn" data-act="more" title="Show other picks">' +
    ic('refresh', 'sm') +
    'More</button>'
  )
}

function savePop() {
  return (
    '<div class="sty-pop sty-savepop" role="menu" aria-label="Save to category"><div class="sty-sph">Save to</div><div class="sty-spc">' +
    '<button type="button" class="sty-lc sty-on" role="menuitem" data-act="savein" data-v="">General</button>' +
    S.lcats
      .map(function (c) {
        return '<button type="button" class="sty-lc" role="menuitem" data-act="savein" data-v="' + esc(c) + '">' + esc(c) + '</button>'
      })
      .join('') +
    '<input class="sty-lcin" type="text" maxlength="18" placeholder="+ New category" aria-label="New category name" data-snew="1">' +
    '</div></div>'
  )
}
function saveIn(c) {
  if (savedLook(S.look, S.acc)) { S.toast = { t: 'Already saved' }; clearTimeout(S.toastT); S.toastT = setTimeout(function () { S.toast = null; redraw() }, 2500); return }
  var row = newRow(S.look, S.acc),
    tmp = row.id
  createRow(row, 'saveLook', rowPayload(row))
  if (c) setCat(tmp, c)
  S.toast = { t: 'Saved to ' + (c ? addLcat(c) : 'General'), mv: tmp, k: normKey(row.codes) }
  clearTimeout(S.toastT)
  S.toastT = setTimeout(function () { S.toast = null; redraw() }, 3500)
}

function setCat(id, c) {
  c = c ? addLcat(c) : null
  var prev = JSON.parse(JSON.stringify(S.lcat))
  S.lcat[id] = c ? [c] : []
  lsSet('styler_lcat' + lk(), JSON.stringify(S.lcat))
  whenSaved(id, function (rid, failed) {
    if (failed) return
    if (rid !== id && S.lcat[id]) {
      S.lcat[rid] = S.lcat[id]
      delete S.lcat[id]
      lsSet('styler_lcat' + lk(), JSON.stringify(S.lcat))
    }
    write('lookTags', { id: rid, Tags: (S.lcat[rid] || []).slice() }, function () {
      S.lcat = prev
      lsSet('styler_lcat' + lk(), JSON.stringify(prev))
    })
  })
  return c
}
function catOf(id) {
  var a = (S.lcat[id] || []).filter(function (c) {
    return S.lcats.indexOf(c) >= 0
  })
  return a[0] || ''
}

function mvPop() {
  var id = S.menu && S.menu.indexOf('mv:') === 0 ? S.menu.slice(3) : null
  if (!id) return ''
  var lk0 = S.looks.filter(function (x) { return x.id === id })[0],
    kk = lk0 ? normKey(lk0.codes) : normKey(codesOf(S.look, S.acc)),
    cur = catOf(id),
    chip = function (v, lab) {
      var on = cur === v
      return '<button type="button" class="sty-lc' + (on ? ' sty-on' : '') + '" role="menuitemradio" aria-checked="' + on + '" data-act="mvset" data-id="' + esc(id) + '" data-k="' + esc(kk) + '" data-v="' + esc(v) + '">' + (on ? '✓ ' : '') + esc(lab) + '</button>'
    }
  return (
    '<div class="sty-pop sty-savepop sty-mvpop" role="menu" aria-label="Look category"><div class="sty-sph">' + (S.mvNew === id ? 'Saved to' : 'Move to') + '</div><div class="sty-spc">' +
    chip('', 'General') +
    S.lcats.map(function (c) { return chip(c, c) }).join('') +
    '<input class="sty-lcin" type="text" maxlength="18" placeholder="+ New category" aria-label="New category name" data-mvnew="' + esc(id) + '" data-k="' + esc(kk) + '">' +
    '</div><button type="button" class="sty-spn sty-mvdel" role="menuitem" data-act="mvdel" data-id="' + esc(id) + '" data-k="' + esc(kk) + '">Remove look</button></div>'
  )
}
function placeMv(root) {
  var pop = root.querySelector('.sty-mvpop')
  if (!pop) return

  var row = root.querySelector('.sty-ov-br') || root.querySelector('[data-act="unsave"],[data-act="save"]') || root.querySelector('.sty-citems')
  var rr = root.getBoundingClientRect(),
    tr = row ? row.getBoundingClientRect() : rr,
    pw = pop.offsetWidth,
    ph = pop.offsetHeight
  var left = Math.max(6, Math.min(tr.right - rr.left - pw, root.clientWidth - pw - 6))
  var top = tr.top - rr.top + root.scrollTop - ph - 8
  if (tr.top - rr.top - ph - 8 < 6) top = tr.bottom - rr.top + root.scrollTop + 8
  pop.style.position = 'absolute'
  pop.style.transform = 'none'
  pop.style.bottom = 'auto'
  pop.style.left = Math.round(left) + 'px'
  pop.style.top = Math.round(Math.max(6, top)) + 'px'
}

function stepState(n) {
  if (!n) return
  S.lcats = []
  S.lcat = {}
  S.lf = 'all'
  var ids = S.looks.slice(1, 4).filter(function (l, i) {
    return i !== 1
  }).map(function (l) {
    return l.id
  })
  if (n === 2 || n === 3) {
    S.lsel = {}
    S.lnew = true
  }
  if (n === 3) {
    ids.forEach(function (id) {
      S.lsel[id] = 1
    })
    S.lnewv = 'Work'
  }
  if (n === 5) {
    S.lcats = ['Work', 'Weekend']
    var pk = todaysPicks()[0]
    if (pk) {
      S.look = pk
      S.acc = {}
    }
    S.menu = 'savecat'
  }
  if (n === 4) {
    S.lcats = ['Work']
    ids.forEach(function (id) {
      S.lcat[id] = ['Work']
    })
    S.lf = 'Work'
  }
}

function looksFiltered() {
  return S.s5 === 'B' ? looksFilteredG() : looksFilteredF()
}
function looksCtl() {
  return S.s5 === 'B' ? '' : looksCtlF()
}
function looksBody() {
  return S.s5 === 'B' ? looksBodyG() : looksBodyF()
}
function looksFilteredF() {
  return S.looks.filter(function (l) {
    return S.lv === 'all' || l.fav
  })
}
function looksCtlF() {
  var favN = S.looks.filter(function (l) {
    return l.fav
  }).length
  return dd(
    'lv',
    S.lv === 'fav' ? 'Favorites' : 'All looks',
    [
      ['fav', 'Favorites', favN],
      ['all', 'All looks', S.looks.length],
    ],
    S.lv,
    'lv',
  )
}
function looksBodyF() {
  var ls = looksFilteredF()
  if (!ls.length)
    return '<div class="sty-empty">No favorites yet — tap ☆ on a look. <button type="button" class="sty-btn" data-act="lclear">Show all</button></div>'
  return '<div class="sty-looks">' + ls.map(lookCard).join('') + '</div>'
}

function looksFilteredG() {
  var f = S.lf === 'today' ? 'all' : S.lf
  return S.looks
    .filter(function (l) {
      return S.lsel || f === 'all' || (f === 'general' ? !catOf(l.id) : (S.lcat[l.id] || []).indexOf(f) >= 0)
    })
    .filter(function (l) { return S.lsel || hasLocked(l) })
    .sort(function (a, b) {
      return (b.fav ? 1 : 0) - (a.fav ? 1 : 0)
    })
}
function looksBodyG() {
  var ls = looksFilteredG(),
    sel = S.lsel,
    bar = lcatBar(true)
  if (!S.looks.length) return bar + '<div class="sty-empty">No saved looks yet — tap ☆ to save the current look.</div>'
  if (!ls.length && lockedItems().length)
    return bar + '<div class="sty-empty sty-lkempty">' + lkEmpty() + '</div>'
  if (!ls.length)
    return (
      bar +
      '<div class="sty-empty">Nothing in this group yet. <button type="button" class="sty-btn" data-act="lsel">Select looks</button></div>'
    )
  return (
    bar +
    '<div class="sty-looks' +
    (sel ? ' sty-looks-sel' : '') +
    '">' +
    ls
      .map(function (l) {
        if (sel) {
          var on = !!sel[l.id]
          return (
            '<div class="sty-look sty-lpk' +
            (on ? ' sty-on' : '') +
            '" data-act="lpick" data-id="' +
            esc(l.id) +
            '" role="button" tabindex="0" aria-pressed="' +
            on +
            '" title="' +
            esc(l.items) +
            '"><div class="sty-th">' +
            lookThumb(l) +
            '<span class="sty-ck' +
            (on ? ' sty-on' : '') +
            '" aria-hidden="true">' +
            (on ? '✓' : '') +
            '</span></div><div class="sty-nm" dir="auto">' +
            esc(l.name) +
            '</div><div class="sty-meta">' +
            esc((S.lcat[l.id] || []).join(' · ') || cap(l.weather)) +
            '</div></div>'
          )
        }
        return lookCard(l)
      })
      .join('') +
    '</div>'
  )
}
function lookCard(l) {
  var th
  if (l.img) th = '<img src="' + esc(A(l.img)) + '" alt="" loading="lazy">'
  else {
    var g = { t: '', l: '', b: '', s: '' },
      acc = {}
    l.codes.forEach(function (c) {
      var k = S.CAT[c]
      if (k === 'a') acc[c] = 1
      else if (k && !g[k]) g[k] = c
    })
    th = figHtml(g, acc, 'sty-fig-fill')
  }
  return (
    '<div class="sty-look" data-act="wearlook" data-id="' +
    esc(l.id) +
    '" role="button" tabindex="0" title="' +
    esc(l.items) +
    '"><div class="sty-th">' +
    th +
    '<button type="button" class="sty-star' +
    (l.fav ? ' sty-on' : '') +
    '" data-act="fav" data-id="' +
    esc(l.id) +
    '" aria-pressed="' +
    !!l.fav +
    '" aria-label="' +
    (l.fav ? 'Remove from favorites' : 'Add to favorites') +
    '">' +
    ic('star') +
    '</button>' +
    (l.photo === 'Real photo' ? '<span class="sty-tag">Real</span>' : '') +
    '</div>' +
    '<div class="sty-nm" dir="auto">' +
    esc(l.name) +
    '</div><div class="sty-meta">' +
    esc(cap(l.weather)) +
    '</div></div>'
  )
}
function cap(s) {
  s = String(s || '')
  return s.charAt(0).toUpperCase() + s.slice(1)
}
function buyBody() {
  if (!S.gap) gapRun()
  return (
    '<div class="sty-buy">' +
    S.gap.list
      .map(function (o) {
        var added = !!S.wished[o.id]
        return (
          '<div class="sty-bi"><span class="sty-sw" style="background:' +
          esc(o.color) +
          '"></span><div class="sty-tx"><div class="sty-nm" title="' +
          esc('Adds ' + o.add + ' good ' + o.band + '-weather looks') +
          '">' +
          esc(o.name) +
          '</div></div>' +
          '<button type="button" class="sty-btn' +
          (added ? ' sty-done' : '') +
          '" data-act="wish" data-id="' +
          o.id +
          '"' +
          (added ? ' disabled' : '') +
          '>' +
          ic(added ? 'check' : 'plus', 'sm') +
          (added ? 'Added' : 'Wishlist') +
          '</button></div>'
        )
      })
      .join('') +
    '</div>'
  )
}

function lowA() {
  return (
    '<div class="sty-low sty-low-a sty-low-one">' +
    '<section class="sty-col"><div class="sty-sh"><h2>My looks</h2><span class="sty-meta">' +
    looksFiltered().length +
    ' of ' +
    S.looks.length +
    '</span><span class="sty-ctl">' +
    looksCtl() +
    '</span></div><div class="sty-scroll">' +
    looksBody() +
    '</div></section></div>'
  )
}
function lowB() {
  var tabs = [
    ['picks', "Today's picks"],
    ['looks', 'My looks · ' + S.looks.length],
    ['buy', 'Buy next'],
  ]
  var ctl = S.tab === 'picks' ? picksCtl() : S.tab === 'looks' ? looksCtl() : '<span class="sty-meta">Fills the most gaps</span>'
  var body = S.tab === 'picks' ? picksBody() : S.tab === 'looks' ? looksBody() : buyBody()
  return (
    '<div class="sty-low sty-low-b"><div class="sty-sh sty-sh-tabs">' +
    seg(tabs, S.tab, 'tab') +
    '<span class="sty-ctl">' +
    ctl +
    '</span></div><div class="sty-scroll">' +
    body +
    '</div></div>'
  )
}
function wxCtl() {

  var w = S.data.weather || {},
    bl = (WXB.filter(function (x) {
      return x[0] === S.band
    })[0] || WXB[2])[1]
  var items = WXB.map(function (x) {
    return [x[0], x[1] + ' · ' + x[2]]
  }).concat([['rain', 'Rain today', null, S.rain]])
  if (!S.bandAuto) items.push(['auto', 'Use ' + (w.note || 'monthly average'), null, false])
  var label = esc([w.city, w.temp != null ? w.temp + '°' : '', bl + (S.rain ? ' + rain' : '')].filter(Boolean).join(' · '))
  return (
    '<span class="sty-wx" title="' +
    esc(w.src || '') +
    '">' +
    dd('wx', label, items, S.band, 'band', S.bandAuto ? (w.note || '') + ' · no live forecast' : 'Set by you for today') +
    '</span>'
  )
}

var CTABS = [
  ['t', '👕', 'Shirts', 'Shirts'],
  ['k', '🎽', 'Tank tops', 'Tanks'],
  ['l', '🧥', 'Layer', 'Layer'],
  ['b', '👖', 'Pants', 'Pants'],
  ['s', '👟', 'Shoes', 'Shoes'],
  ['a', '🕶️', 'Extras', 'Extras'],
  ['saved', '★', 'Saved looks', 'Looks'],
]
function whyList(g, n) {
  var w = []
  scoreLook(g, w)
  w.sort(function (x, y) {
    return Math.abs(y[0]) - Math.abs(x[0])
  })
  return w.slice(0, n).map(function (x) {
    return [x[0] > 0, x[1]]
  })
}
function cVerdict(sc) {
  var v = verdict(sc)
  return [v[0], v[0] === 'ok' && sc < 1.5 ? 'OK, borderline' : v[1]]
}
function wxPop() {

  var w = S.data.weather || {}
  return (
    '<div class="sty-pwx"><div class="sty-pwxhd">Weather today</div><div class="sty-pwxrow">' +
    WXB.map(function (x) {
      var on = S.band === x[0]
      return (
        '<button type="button" class="sty-pwxb' +
        (on ? ' sty-on' : '') +
        '" data-act="band" data-v="' +
        x[0] +
        '" aria-pressed="' +
        on +
        '" title="' +
        esc(x[2]) +
        '">' +
        esc(x[1]) +
        '</button>'
      )
    }).join('') +
    '<button type="button" class="sty-pwxb' +
    (S.rain ? ' sty-on' : '') +
    '" data-act="band" data-v="rain" aria-pressed="' +
    S.rain +
    '" title="Rain today">Rain</button></div>' +
    '<button type="button" class="sty-pwxreset" data-act="band" data-v="auto"' +
    (S.bandAuto ? ' disabled' : '') +
    '>' +
    ic('refresh', 'sm') +
    '<span>Use ' +
    esc((w.temp != null ? w.temp + '° · ' : '') + (w.note || 'monthly average')) +
    '</span></button></div>'
  )
}
function cFig() {
  var g = S.look,
    sc = scoreLook(g),
    vd = cVerdict(sc),
    sv = savedLook(g, S.acc),
    r = ratedOf()
  var last = S.worn[normKey(codesOf(g, S.acc))],
    wornToday = last === S.today
  var lastTxt = last ? (wornToday ? 'today' : fmtDate(last)) : 'never'
  var w = S.data.weather || {},
    bl = (WXB.filter(function (x) {
      return x[0] === S.band
    })[0] || WXB[2])[1]
  var h = '<section class="sty-cfig">' + figHtml(g, S.acc, 'sty-fig-c')

  h +=
    '<div class="sty-ov sty-ov-tl"><span class="sty-ddw"><button type="button" class="sty-cchip sty-' +
    vd[0] +
    '" data-act="menu" data-v="why" aria-haspopup="menu" aria-expanded="' +
    (S.menu === 'why') +
    '"><span class="sty-cdot"></span>' +
    esc(vd[1]) +
    '<span class="sty-caret">▾</span></button>' +
    (S.menu === 'why'
      ? '<div class="sty-pop sty-pop-why" role="menu"><div class="sty-pophd">Why · ' +
        esc(bl + (S.rain ? ' + rain' : '') + (S.bandAuto ? ' · ' + (w.note || '') : ' · set by you')) +
        '</div>' +
        whyList(g, 6)
          .map(function (x) {
            return '<div class="sty-popln sty-' + (x[0] ? 'pos' : 'neg') + '">' + (x[0] ? '✓ ' : '✕ ') + esc(x[1]) + '</div>'
          })
          .join('') +
        wxPop() +
        '</div>'
      : '') +
    '</span></div>'

  h +=
    '<div class="sty-ov sty-ov-tr"><button type="button" class="sty-cround sty-cclear" data-act="clear" aria-label="Start with an empty look" title="Start empty">' + ic('eraser') + '</button><button type="button" class="sty-cround" data-act="undo"' +
    (S.hist.length ? '' : ' disabled') +
    ' aria-label="Undo" title="Undo">' +
    ic('undo') +
    '</button></div>'

  h += '<div class="sty-ov sty-ov-bl"><button type="button" class="sty-cgen" data-act="gen">' + ic('dice') + 'Make me a look</button></div>'

  h +=
    '<div class="sty-ov sty-ov-br">' +
    '<span class="sty-ddw"><button type="button" class="sty-cround' +
    (sv ? ' sty-on' : '') +
    '" data-act="' + (sv ? 'unsave' : 'save') + '"' +
    (sv ? ' aria-pressed="true" aria-label="Saved. Tap to remove from your looks" title="Saved — tap to remove"' : ' aria-pressed="false" aria-label="Save look" title="Save look"') +
    (S.own && !sv ? ' aria-haspopup="menu" aria-expanded="' + (S.menu === 'savecat') + '"' : '') +
    '>' +
    ic('star') +
    '</button>' + (S.menu === 'savecat' && !sv ? savePop() : '') + '</span>' +
    '<button type="button" class="sty-cround sty-cdn' +
    (r < 0 ? ' sty-on' : '') +
    '" data-act="dislike" aria-pressed="' +
    (r < 0) +
    '" aria-label="Dislike" title="Not for me: less like this">' +
    ic('down') +
    '</button>' +
    '<button type="button" class="sty-cround' +
    (r > 0 ? ' sty-on' : '') +
    '" data-act="like" aria-pressed="' +
    (r > 0) +
    '" aria-label="Like" title="Love it: more like this">' +
    ic('up') +
    '</button>' +
    '<span class="sty-ddw"><button type="button" class="sty-cround" data-act="menu" data-v="more" aria-haspopup="menu" aria-expanded="' +
    (S.menu === 'more') +
    '" aria-label="More" title="More">' +
    ic('dots') +
    '</button>' +
    (S.menu === 'more'
      ? '<div class="sty-pop sty-pop-more" role="menu">' +
        '<button type="button" role="menuitem" data-act="wore"' +
        (wornToday ? ' disabled' : '') +
        '><span>' +
        (wornToday ? '✓ Worn today' : 'Wore today') +
        '</span><span class="sty-n">last: ' +
        esc(lastTxt) +
        '</span></button>' +
        (sv
          ? '<button type="button" role="menuitem" data-act="favcur"><span>' +
            (sv.fav ? 'Remove from favorites' : 'Add to favorites') +
            '</span><span class="sty-n">' +
            (sv.fav ? '★' : '☆') +
            '</span></button>'
          : '<button type="button" role="menuitem" data-act="save"><span>Save look</span><span class="sty-n">☆</span></button>') +
        '</div>'
      : '') +
    '</span></div>'
  if (S.err) h += '<div class="sty-err sty-ctoast" role="alert">' + esc(S.err) + '</div>'
  else if (S.toast) h += '<div class="sty-toast2 sty-ctoast" role="status">' + esc(S.toast.t) + (S.toast.undo ? '<button type="button" data-act="undounsave">Undo</button>' : '') + (S.toast.mv ? '<button type="button" data-act="mvopen" data-id="' + esc(S.toast.mv) + '" data-k="' + esc(S.toast.k || '') + '">Move</button>' : '') + '</div>'
  return h + '</section>'
}
function cTile(cat, e) {
  var c = e.c,
    it = c ? S.IT[c] : null,
    isA = cat === 'a'
  var on = isA ? !!S.acc[c] : (S.look[slotOf(cat)] || '') === (c || '')
  var locked = on && !isA && !!S.lock[slotOf(cat)],
    label = e.g ? e.g.s : it ? it.s : 'No layer'
  var h =
    '<div class="sty-ctile' +
    (on ? ' sty-on' : '') +
    (locked ? ' sty-locked' : '') +
    (c ? '' : ' sty-none') +
    (e.g ? ' sty-grp' : '') +
    '"' +
    tileAttrs(cat, e, on, locked) +
    '>'
  h += c
    ? '<span class="sty-cph"><img src="' +
      esc(A(it.img)) +
      '" alt="' +
      esc(it.n) +
      '" loading="lazy">' +
      (e.g ? gDots(e.g, cat, c) : '') +
      '</span>'
    : '<span class="sty-cph sty-ph-none">None</span>'
  h += '<span class="sty-clb" dir="auto">' + esc(label) + '</span>'
  if (on && !isA && c) h += lockBtn(cat, locked, label)
  return h + '</div>'
}
function lookThumb(l) {
  if (l.img) return '<img src="' + esc(A(l.img)) + '" alt="" loading="lazy">'
  var g = { t: '', l: '', b: '', s: '' },
    acc = {}
  l.codes.forEach(function (c) {
    var k = S.CAT[c]
    if (k === 'a') acc[c] = 1
    else if (k && !g[k]) g[k] = c
  })
  return figHtml(g, acc, 'sty-fig-fill')
}

var LCATS0 = ['Work', 'Going out', 'Casual', 'Trip']

function lk() {
  return S && S.own ? '_own' : ''
}
function lcatInit(looks, own) {
  var m = {}
  if (!own)
    looks.forEach(function (l) {
      if (l.tags && l.tags.length) m[l.id] = l.tags.slice()
    })
  try {
    var o = JSON.parse(lsGet('styler_lcat' + (own ? '_own' : ''), 'null'))
    if (o && typeof o === 'object')
      Object.keys(o).forEach(function (k) {
        if (Array.isArray(o[k])) m[k] = o[k]
      })
  } catch (e) {}
  return m
}
function lcatsInit(looks, own) {
  var a = own ? [] : LCATS0.slice(),
    add = function (t) {
      t = String(t || '').trim()
      if (t && a.indexOf(t) < 0) a.push(t)
    }
  if (!own)
    looks.forEach(function (l) {
      ;(l.tags || []).forEach(add)
    })
  try {
    ;(JSON.parse(lsGet('styler_lcats' + (own ? '_own' : ''), '[]')) || []).forEach(add)
  } catch (e) {}
  return a
}
function lcatN(c) {
  return S.looks.filter(function (l) {
    return (S.lcat[l.id] || []).indexOf(c) >= 0
  }).length
}
function lockedItems() {
  if (!LFX) return []
  return ['t', 'l', 'b', 's'].filter(function (c) { return S.lock[c] && S.look[c] }).map(function (c) { return [c, S.look[c]] })
}

function lkEmpty() {
  var li = lockedItems(), W = { t: 'shirt', l: 'layer', b: 'pants', s: 'shoes' }
  return 'No saved looks with ' + (li.length === 1 ? (li[0][0] === 'b' || li[0][0] === 's' ? 'these ' : 'this ') + W[li[0][0]] : 'these items') + ' yet'
}
function hasLocked(l) {
  return lockedItems().every(function (x) { return l.codes.indexOf(x[1]) >= 0 })
}
function lcatBar(noToday) {
  var chip = function (v, lab, on, extra) {
    return '<button type="button" class="sty-lc' + (on ? ' sty-on' : '') + '" ' + extra + '>' + lab + '</button>'
  }
  if (S.lsel) {
    var n = Object.keys(S.lsel).length,
      h = '<span class="sty-lcn">' + (n ? n + ' selected · add to' : 'Tap looks to select') + '</span>'
    if (n)
      h += S.lcats
        .map(function (c) {
          var all = Object.keys(S.lsel).every(function (id) {
            return (S.lcat[id] || []).indexOf(c) >= 0
          })
          return chip(c, (all ? '✓ ' : '') + esc(c), all, 'data-act="lassign" data-v="' + esc(c) + '" aria-pressed="' + all + '"')
        })
        .join('')
    h += S.lnew
      ? '<input class="sty-lcin" type="text" maxlength="18" placeholder="New group" aria-label="New group name" data-lnew="1"' +
        (S.lnewv ? ' value="' + esc(S.lnewv) + '"' : '') +
        '>'
      : chip('', '+ New', false, 'data-act="lnew"')
    return '<div class="sty-lcbar sty-lcsel">' + h + '<button type="button" class="sty-lc sty-lcdone" data-act="lsel">Done</button></div>'
  }
  var narrow = window.matchMedia && window.matchMedia(NARROW).matches,
    pool = S.looks.filter(hasLocked),
    genN = pool.filter(function (l) { return !catOf(l.id) }).length
  var itemChips = lockedItems().map(function (x) {
    var it = S.IT[x[1]]
    return '<button type="button" class="sty-lc sty-lkf" data-act="lock" data-cat="' + x[0] + '" aria-label="Show all looks, not only with ' + esc(it ? it.n : x[1]) + '">' + ic('lock') + '<img src="' + esc(A(it.img)) + '" alt="">×</button>'
  }).join('')
  var h2 = itemChips +
    chip('all', 'All <i>' + pool.length + (lockedItems().length ? ' of ' + S.looks.length : '') + '</i>', S.lf === 'all' || S.lf === 'today', 'data-act="lf" data-v="all"') +
    chip('general', 'General <i>' + genN + '</i>', S.lf === 'general', 'data-act="lf" data-v="general"') +
    S.lcats
      .filter(function (c) {
        return S.own || lcatN(c) || S.lf === c
      })
      .map(function (c) {
        return chip(c, esc(c) + ' <i>' + pool.filter(function (l) { return (S.lcat[l.id] || []).indexOf(c) >= 0 }).length + '</i>', S.lf === c, 'data-act="lf" data-v="' + esc(c) + '"')
      })
      .join('')
  if (narrow)
    h2 += S.lnew
      ? '<input class="sty-lcin" type="text" maxlength="18" placeholder="Category name" aria-label="New category name" data-lnew="1">'
      : chip('', '+', false, 'data-act="lnew" aria-label="New category" title="New category"')
  else if (S.own) h2 += chip('', '+ New group', false, 'data-act="lnewg"')
  return (
    '<div class="sty-lcbar">' +
    h2 +
    (narrow ? '' : '<button type="button" class="sty-lc sty-lcedit" data-act="lsel" title="Select looks and add them to groups">Select</button>') +
    '</div>'
  )
}
function addLcat(name) {
  name = String(name || '')
    .trim()
    .slice(0, 18)
  if (!name) return null
  if (S.lcats.indexOf(name) < 0) {
    S.lcats.push(name)
    lsSet(
      'styler_lcats' + lk(),
      JSON.stringify(
        S.lcats.filter(function (c) {
          return S.own || LCATS0.indexOf(c) < 0
        }),
      ),
    )
  }
  return name
}
function lassign(c) {
  var ids = Object.keys(S.lsel || {})
  if (!ids.length) return
  var all = ids.every(function (id) {
      return (S.lcat[id] || []).indexOf(c) >= 0
    }),
    prev = JSON.parse(JSON.stringify(S.lcat))
  ids.forEach(function (id) {
    var a = (S.lcat[id] || []).filter(function (x) {
      return x !== c
    })
    if (!all) a.push(c)
    S.lcat[id] = a
  })
  lsSet('styler_lcat' + lk(), JSON.stringify(S.lcat))
  ids.forEach(function (id) {
    write('lookTags', { id: id, Tags: S.lcat[id].slice() }, function () {
      S.lcat = prev
      lsSet('styler_lcat' + lk(), JSON.stringify(prev))
    })
  })
}

function cItems() {
  var t = S.ctab,
    h = '',
    few = false
  if (t === 'saved') {
    var ps = [],
      sel = S.lsel
    if (sel) ps = []
    h += ps
      .map(function (g, i) {
        var on = lookKey(g) === lookKey(S.look)
        return (
          '<div class="sty-clook sty-cph-only' +
          (on ? ' sty-on' : '') +
          '" data-act="trypick" data-i="' +
          i +
          '" role="button" tabindex="0" title="Today\'s pick: ' +
          esc(lookName(g)) +
          '"><div class="sty-cth">' +
          figHtml(g, null, 'sty-fig-fill') +
          '<span class="sty-tag">Today</span></div><span class="sty-clb" dir="auto">' +
          esc(lookName(g)) +
          '</span></div>'
        )
      })
      .join('')
    var ls =
      S.looks
            .filter(function (l) {
              return sel || S.lf === 'all' || S.lf === 'today' || (S.lf === 'general' ? !catOf(l.id) : (S.lcat[l.id] || []).indexOf(S.lf) >= 0)
            })
            .filter(hasLocked)
            .sort(function (a, b) {
              return (b.fav ? 1 : 0) - (a.fav ? 1 : 0)
            })
    if (!S.looks.length) h += '<div class="sty-empty">No saved looks yet — tap ☆ to save the current look.</div>'
    else if (!ls.length && lockedItems().length) h += '<div class="sty-empty sty-lkempty">' + lkEmpty() + '</div>'
    else if (!ls.length) h += '<div class="sty-empty">No looks here yet</div>'
    h += ls
      .map(function (l) {
        var curK = normKey(codesOf(S.look, S.acc)),
          on = sel ? !!sel[l.id] : normKey(l.codes) === curK || (!!S.wornLk && S.wornLk.id === l.id && S.wornLk.k === curK)
        return (
          '<div class="sty-clook' +
          (on ? ' sty-on' : '') +
          (sel ? ' sty-pick' : '') +
          '" data-act="' +
          (sel ? 'lpick' : 'wearlook') +
          '" data-id="' +
          esc(l.id) +
          '" role="button" tabindex="0"' +
          (sel ? ' aria-pressed="' + on + '"' : '') +
          ' title="' +
          esc(l.items) +
          '"><div class="sty-cth">' +
          lookThumb(l) +
          (sel
            ? '<span class="sty-ck' + (on ? ' sty-on' : '') + '" aria-hidden="true">' + (on ? '✓' : '') + '</span>'
            : l.fav
              ? '<span class="sty-cfav" aria-label="Favorite">★</span>'
              : '') +
          (on && !sel ? '<button type="button" class="sty-cmv" data-act="mvopen" data-id="' + esc(l.id) + '" aria-label="Move to category" title="Move to category">' + ic('folder') + '</button>' : '') +
          '</div><span class="sty-clb" dir="auto">' +
          esc(l.name) +
          '</span></div>'
        )
      })
      .join('')
  } else {
    var es = entries(t)
    if (t === 'l') es.unshift({ c: '', g: null })
    h += es
      .map(function (e) {
        return cTile(t, e)
      })
      .join('')
    few = es.length <= 8
  }
  return '<div class="sty-citems sty-cit-' + t + (few ? ' sty-cit-few' : '') + '" data-tab="' + t + '">' + h + '</div>'
}
function drawC() {
  var h =
    '<div class="sty-wrap sty-cwrap"><div class="sty-hd sty-hd-c"><div><h1>Styler</h1><div class="sty-sub">Get dressed with what you own.</div></div></div>'
  h += '<div class="sty-cm">' + cFig() + '<section class="sty-cside">'
  h +=
    '<div class="sty-ctabs" role="tablist">' +
    CTABS.map(function (x) {
      var on = S.ctab === x[0]
      return (
        '<button type="button" role="tab" class="sty-ctab' +
        (on ? ' sty-on' : '') +
        '" data-act="ctab" data-v="' +
        x[0] +
        '" aria-selected="' +
        on +
        '" aria-label="' +
        x[2] +
        '" title="' +
        x[2] +
        '"><span class="sty-cico" aria-hidden="true">' +
        x[1] +
        '</span><span class="sty-ctl-lb">' +
        x[2] +
        '</span><span class="sty-ctl-sh" aria-hidden="true">' +
        x[3] +
        '</span></button>'
      )
    }).join('') +
    '</div>'
  h += cItems()
  h +=
    S.ctab === 'saved'
      ? lcatBar()
      : '<div class="sty-why sty-cwhy">' +
        whyList(S.look, 3)
          .map(function (x) {
            return (x[0] ? '✓ ' : '× ') + esc(x[1])
          })
          .join(' · ') +
        '</div>'
  h +=
    '<section class="sty-cpicks"><div class="sty-sh"><h2>Today\'s picks</h2><span class="sty-ctl">' +
    picksCtl() +
    '</span></div>' +
    picksBody() +
    '</section>'
  return h + '</section></div></div>'
}

function scrollKeys(root) {
  return Array.from(root.querySelectorAll('.sty-citems,.sty-scroll')).map(function (e, i) {
    return [e.className + '|' + (e.getAttribute('data-tab') || '') + '|' + i, e]
  })
}

var PRE = {}
function preload(src) {
  if (!PRE[src]) {
    PRE[src] = new Promise(function (res) {
      if (typeof Image === 'undefined') {
        res()
        return
      }
      var im = new Image()
      var done = function () {
        res()
      }
      im.onload = function () {
        if (im.decode) im.decode().then(done, done)
        else done()
      }
      im.onerror = done
      im.src = src
      setTimeout(done, 15000)
    })
  }
  return PRE[src]
}
function srcsOf(fig) {
  return Array.from(fig.querySelectorAll('img:not(.sty-cmp)')).map(function (i) {
    return i.getAttribute('data-src0') || i.getAttribute('src')
  })
}
function keepFigs(root, oldFigs) {

  var newFigs = Array.from(root.querySelectorAll('.sty-fig-big,.sty-fig-c'))
  newFigs.forEach(function (nf, i) {
    var of = oldFigs[i],
      want = srcsOf(nf),
      fig = nf
    if (of && of.className === nf.className) {
      nf.parentNode.replaceChild(of, nf)
      fig = of
      if (want.join('|') === srcsOf(of).join('|') && of.getAttribute('data-shown') === want.join('|')) { of.setAttribute('data-tok', ''); return }
      var olds = Array.from(of.querySelectorAll('img:not(.sty-cmp)'))
      var ims = want.map(function (s) {
        var o = olds.filter(function (x) { return (x.getAttribute('data-src0') || x.getAttribute('src')) === s })[0]
        if (o) { olds.splice(olds.indexOf(o), 1); return o }
        var im = document.createElement('img'); im.alt = ''; im.draggable = false; im.src = s
        return im
      })
      var cv0 = of.querySelector('img.sty-cmp')
      Array.from(of.querySelectorAll('img:not(.sty-cmp)')).forEach(function (x) { if (ims.indexOf(x) < 0) x.remove() })
      ims.forEach(function (im) { of.insertBefore(im, cv0 || null) })
    }
    var token = String(Math.random())
    fig.setAttribute('data-tok', token)
    var layers = Array.from(fig.querySelectorAll('img:not(.sty-cmp)'))

    var tries = 0
    var settle = function (im) {
      return new Promise(function (res) {
        var ok = function () { (im.decode ? im.decode() : Promise.resolve()).then(res, res) }
        if (im.complete && im.naturalWidth > 0) ok()
        else if (im.complete && im.getAttribute('data-err')) res()
        else { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', function () { im.setAttribute('data-err', '1'); res() }, { once: true }) }
      })
    }
    var attempt = function () {
      Promise.all(layers.map(settle)).then(function () {
        if (fig.getAttribute('data-tok') !== token || !fig.isConnected) return
        var missing = layers.filter(function (im) { return !im.naturalWidth })
        if (missing.length) {
          if (++tries > 6) return
          setTimeout(function () {
            if (fig.getAttribute('data-tok') !== token || !fig.isConnected) return
            missing.forEach(function (im) { var s0 = im.getAttribute('data-src0') || im.getAttribute('src'); im.removeAttribute('data-err'); im.src = s0 + (s0.indexOf('?') < 0 ? '?' : '&') + 'r=' + tries; im.setAttribute('data-src0', s0) })
            attempt()
          }, 800 * tries)
          return
        }
        var w = 0, h = 0
        layers.forEach(function (im) { w = Math.max(w, im.naturalWidth); h = Math.max(h, im.naturalHeight) })

        var cv = document.createElement('canvas'), cx
        cv.width = w; cv.height = h
        try { cx = cv.getContext('2d') } catch (e) { cx = null }
        if (!cx || !cv.toBlob) { fig.classList.add('sty-nocv'); return }
        layers.forEach(function (im) { cx.drawImage(im, 0, 0, w, h) })
        var shownKey = layers.map(function (x) { return x.getAttribute('data-src0') || x.getAttribute('src') }).join('|')
        cv.toBlob(function (blob) {
          if (!blob || fig.getAttribute('data-tok') !== token || !fig.isConnected) return
          var url = URL.createObjectURL(blob), pic = new Image()
          pic.className = 'sty-cmp'; pic.alt = ''; pic.draggable = false; pic.src = url
          ;(pic.decode ? pic.decode() : Promise.resolve()).catch(function () {}).then(function () {
            if (fig.getAttribute('data-tok') !== token || !fig.isConnected) { URL.revokeObjectURL(url); return }
            var olds2 = Array.from(fig.querySelectorAll('img.sty-cmp'))
            fig.appendChild(pic)
            olds2.forEach(function (o) { o.remove(); if (/^blob:/.test(o.src)) URL.revokeObjectURL(o.src) })
            fig.setAttribute('data-shown', shownKey)
          })
        }, 'image/jpeg', 0.92)
      })
    }
    attempt()
  })
}
var warmed = false
function warmAll() {
  if (warmed) return
  warmed = true
  var L = [],
    pants = ['J02', 'J03', 'J04', 'J05', 'P01', 'P02'],
    i
  pants.forEach(function (b) {
    if (/^N\d\d$/.test(b)) {
      L.push('tryon/' + b + '.svg')
      for (var k = 1; k <= 5; k++) L.push('tryon/S0' + k + '_' + b + '.svg')
    } else L.push('tryon/' + b + '.svg', 'tryon/S04_' + b + '.svg')
  })
  for (i = 2; i <= 14; i++) L.push('tryon/top_T' + (i < 10 ? '0' : '') + i + '.svg')
  for (i = 1; i <= 7; i++) L.push('tryon/K0' + i + '.svg')
  for (i = 1; i <= 5; i++) L.push('tryon/S0' + i + '.svg')
  ACCS.forEach(function (x) {
    L.push('tryon/' + x + '.svg')
  })
  setTimeout(function () {
    L.forEach(function (p) {
      preload(A(p))
    })
  }, 600)
}

function draw(root) {
  keepCur()
  var keep = {}
  scrollKeys(root).forEach(function (k) {
    keep[k[0]] = [k[1].scrollLeft, k[1].scrollTop]
  })
  syncLast()
  if (S.ctab === 'wx') S.ctab = 't'
  if (S.menu && S.menu.indexOf('gp:') === 0 && !S.G[S.menu.slice(3)]) S.menu = null
  var oldFigs = Array.from(root.querySelectorAll('.sty-fig-big,.sty-fig-c'))
  drawInner(root)
  keepFigs(root, oldFigs)
  warmAll()
  scrollKeys(root).forEach(function (k) {
    var v = keep[k[0]]
    if (v) {
      k[1].scrollLeft = v[0]
      k[1].scrollTop = v[1]
    }
  })
  var gp = gPop()
  if (gp) {
    root.insertAdjacentHTML('beforeend', gp)
    placePop(root)
  }
  var mv = mvPop()
  if (mv) {
    root.insertAdjacentHTML('beforeend', mv)
    placeMv(root)
  }
  var lin = root.querySelector('[data-lnew]')
  if (lin && lin.focus) lin.focus()
}

var NARROW = '(max-width: 640px)'
function layoutOf(o) {
  if (o.s1 !== 'D') return o.s1
  return window.matchMedia && window.matchMedia(NARROW).matches ? 'C' : 'A'
}
function drawInner(root) {
  var o = Object.assign({}, root._sty.opts, { s1: layoutOf(root._sty.opts) })
  S.s5 = o.s5
  if (o.s1 === 'C') {
    root.className = 'pg pg-styler sty-s1C'
    root.innerHTML = drawC()
    return
  }
  var h =
    '<div class="sty-wrap"><div class="sty-hd"><div><h1>Styler</h1><div class="sty-sub">Get dressed with what you own.</div></div>' +
    '<div class="sty-hdr">' +
    (S.err ? '<span class="sty-err" role="alert">' + esc(S.err) + '</span>' : '') +
    wxCtl() +
    '</div></div>'
  var buyInWard =
    o.s3 === 'A'
      ? '<div class="sty-row sty-row-buy"><div class="sty-rh"><h3>Buy next</h3><span class="sty-meta sty-rr">Fills the most gaps</span></div>' +
        buyBody() +
        '</div>'
      : ''
  if (o.s1 === 'B') {
    var rowsL =
      '<section class="sty-ward sty-ward-l"><div class="sty-sh"><h2>Wardrobe</h2></div><div class="sty-scroll">' +
      wardRow('t', o) +
      wardRow('l', o) +
      '</div></section>'
    var rowsR =
      '<section class="sty-ward sty-ward-r"><div class="sty-sh"><h2>&nbsp;</h2></div><div class="sty-scroll">' +
      wardRow('b', o) +
      wardRow('s', o) +
      wardRow('a', o) +
      buyInWard +
      '</div></section>'
    h += '<div class="sty-main sty-c3">' + rowsL + tryPanel() + rowsR + '</div>'
  } else {
    var ward =
      '<section class="sty-ward"><div class="sty-sh"><h2>Wardrobe</h2><span class="sty-meta">' +
      Object.keys(S.IT).length +
      ' items</span></div><div class="sty-scroll">' +
      CATS.map(function (c) {
        return wardRow(c, o)
      }).join('') +
      buyInWard +
      '</div></section>'
    h += '<div class="sty-main sty-c2">' + tryPanel() + ward + '</div>'
  }
  h += (o.s3 === 'B' ? lowB() : lowA()) + '</div>'
  root.className = 'pg pg-styler sty-s1' + o.s1 + ' sty-s2' + o.s2 + ' sty-s3' + o.s3 + ' sty-s4' + o.s4
  root.innerHTML = h
}
function redraw() {
  if (S && S.root && S.root._sty) draw(S.root)
}

function syncRebuild() {
  if (!S) return
  var by = {}
  S.looks.forEach(function (l) {
    by[l.id] = l
  })
  var inflight = S.looks.filter(function (l) {
    return String(l.id).indexOf('new_') === 0
  })
  var fresh = locApply(
    (S.data.looks || []).map(function (l) {
      return Object.assign({}, l)
    }),
  ).map(function (l) {
    var o = by[l.id]
    if (o) {
      o.fav = !!l.fav
      return o
    }
    return l
  })
  S.looks = uniqLooks(inflight.concat(fresh))
  S.lcats = lcatsInit(S.looks, S.own)
  S.lcat = lcatInit(S.looks, S.own)
  syRedraw()
}

function syRedraw() {
  var a = document.activeElement
  if (S && S.root && a && a.tagName === 'INPUT' && S.root.contains(a)) return setTimeout(syRedraw, 800)
  redraw()
}
var syWarned = false
function syncStatus(s) {
  if (s !== 'fail' || syWarned || !S || Date.now() - syLast > 8000) return
  syWarned = true
  S.toast = { t: 'Saved here. Syncs when online' }
  clearTimeout(S.toastT)
  S.toastT = setTimeout(function () {
    S.toast = null
    redraw()
  }, 3500)
  syRedraw()
}

var ERR = {
  saveLook: "Couldn't save the look — undone",
  favLook: "Couldn't update favorite — undone",
  wore: "Couldn't log today's outfit — undone",
  wish: "Couldn't add to wishlist — undone",
}
function write(kind, payload, undo, done) {
  var api = S.root && S.root._sty ? S.root._sty.api : null,
    p,
    me = S
  var fail = function () {
    if (S !== me) return
    if (undo) undo()
    S.err = ERR[kind] || "Couldn't save — undone"
    redraw()
  }
  try {
    p = api && api.write ? api.write(kind, payload) : null
  } catch (e) {
    fail()
    return
  }
  if (p && typeof p.then === 'function')
    p.then(function (r) {
      if (S === me && done) done(r)
    }, fail)
  else if (done) done(p)
}

function whenSaved(id, fn) {
  if (String(id).indexOf('new_') !== 0) return fn(id, false)
  ;(S.pending[id] = S.pending[id] || []).push(fn)
}
function settle(tmp, realId, failed) {
  var q = S.pending[tmp] || []
  delete S.pending[tmp]
  q.forEach(function (f) {
    f(realId, failed)
  })
}
var tmpN = 0
function newRow(g, acc) {
  var codes = codesOf(g, acc),
    wx = wxOf(codes)
  return {
    id: 'new_' + Date.now().toString(36) + tmpN++,
    name: lookName(g),
    codes: codes,
    items: codes.map(nm).join(' + '),
    weather: wx,
    photo: 'Generated',
    fav: false,
    img: null,
  }
}
function createRow(row, kind, payload, extraUndo) {
  var tmp = row.id
  S.looks.unshift(row)
  write(
    kind,
    payload,
    function () {
      var i = S.looks.indexOf(row)
      if (i >= 0) S.looks.splice(i, 1)
      if (extraUndo) extraUndo()
      settle(tmp, null, true)
    },
    function (r) {
      if (r && r.id) row.id = String(r.id)
      else {
        row.id = 'loc_' + tmp.slice(4)
        var keep = { id: row.id, name: row.name, codes: row.codes, items: row.items, weather: row.weather, photo: row.photo, fav: !!row.fav, img: null, local: true }
        if (!locPut(function (o) { o.add.unshift(keep) })) {
          var i = S.looks.indexOf(row)
          if (i >= 0) S.looks.splice(i, 1)
          if (extraUndo) extraUndo()
          S.err = 'Couldn\u2019t save the look on this device'
          settle(tmp, null, true)
          redraw()
          return
        }
      }
      settle(tmp, row.id, false)
      redraw()
    },
  )
}
function rowPayload(row) {
  return { Look: row.name, Codes: row.codes.join(' · '), Items: row.items, Weather: NOTION_WX[row.weather] }
}

function unsaveLook(l) {
  if (!l) return
  var i = S.looks.indexOf(l)
  if (i < 0) return
  S.looks.splice(i, 1)
  S.toast = { t: 'Removed from your looks', undo: { l: l, i: i } }
  var ok = locPut(function (o) { o.hide[l.id] = 1; o.add = o.add.filter(function (x) { return x.id !== l.id }) })
  if (!ok) { S.looks.splice(i, 0, l); S.toast = null; S.err = 'Couldn\u2019t update your looks on this device' }
}
function undoUnsave() {
  var u = S.toast && S.toast.undo
  S.toast = null
  if (!u || S.looks.indexOf(u.l) >= 0) return
  S.looks.splice(Math.min(u.i, S.looks.length), 0, u.l)
  var ok = locPut(function (o) { delete o.hide[u.l.id]; if (u.l.local || String(u.l.id).indexOf('loc_') === 0) o.add.unshift({ id: u.l.id, name: u.l.name, codes: u.l.codes, items: u.l.items, weather: u.l.weather, photo: u.l.photo, fav: !!u.l.fav, img: null, local: true }) })
  if (!ok) S.err = 'Couldn\u2019t update your looks on this device'
}
function toggleFav(l) {
  if (!l) return
  var prev = !!l.fav,
    val = !prev
  l.fav = val
  whenSaved(l.id, function (id, failed) {
    if (failed) return
    write('favLook', { pageId: id, Favorite: val }, function () {
      if (l.fav === val) l.fav = prev
    }, function (r) {
      if (r && r.id) return
      if (!locPut(function (o) { o.fav[id] = val })) { if (l.fav === val) l.fav = prev; S.err = 'Couldn\u2019t save the favorite on this device'; redraw() }
    })
  })
}

function onAct(root, el, ev) {
  var act = el.getAttribute('data-act'),
    cat = slotOf(el.getAttribute('data-cat') || ''),
    c = el.getAttribute('data-c'),
    v = el.getAttribute('data-v'),
    gid = el.getAttribute('data-g')
  var prevMenu = S.menu
  if (act !== 'menu' && S.menu && !el.closest('.sty-pop')) S.menu = null
  S.err = null
  if (act !== 'undounsave') S.toast = null
  switch (act) {
    case 'pick':
      if (cat === 'a') {
        if (S.acc[c]) delete S.acc[c]
        else {
          S.acc[c] = 1
          if (HATS.indexOf(c) >= 0) oneHat(S.acc, c)
        }
        break
      }
      if ((S.look[cat] || '') === (c || '')) {
        if (gid) S.menu = prevMenu === 'gp:' + gid ? null : 'gp:' + gid
        break
      }
      pushHist()
      S.look[cat] = c || ''
      if (!c) delete S.lock[cat]
      break
    case 'gpick':
      S.menu = null
      if (gid) S.gLast[gid] = c
      if ((S.look[cat] || '') === c) break
      pushHist()
      S.look[cat] = c
      break
    case 'lock':
      ev.stopPropagation()
      if (S.lock[cat]) delete S.lock[cat]
      else S.lock[cat] = 1
      break
    case 'gen':
      makeLook()
      break
    case 'undo':
      if (S.hist.length) {
        var p = S.hist.pop()
        S.look = p.look
        S.acc = p.acc
        if (p.lock) S.lock = p.lock
      }
      break
    case 'clear': {

      S.hist.push({ look: Object.assign({}, S.look), acc: Object.assign({}, S.acc), lock: Object.assign({}, S.lock) })
      var base = (S.data.defaultLook || {})
      S.look = { t: S.IT.T04 ? 'T04' : (base.t || S.look.t), l: '', b: S.IT.J03 ? 'J03' : (base.b || S.look.b), s: S.IT.S02 ? 'S02' : (base.s || S.look.s) }
      S.acc = {}
      S.lock = {}
      S.menu = null
      break
    }
    case 'save': {
      S.menu = null
      var have = savedLook(S.look, S.acc)
      if (have) {
        S.menu = 'mv:' + have.id
        break
      }
      var row = newRow(S.look, S.acc)
      createRow(row, 'saveLook', rowPayload(row))
      S.mvNew = row.id
      S.menu = 'mv:' + row.id
      break
    }
    case 'fav': {
      ev.stopPropagation()
      toggleFav(
        S.looks.filter(function (x) {
          return x.id === el.getAttribute('data-id')
        })[0],
      )
      break
    }
    case 'unsave':
      S.menu = null
      if (el.closest('.sty-ov-br')) {
        var hv = savedLook(S.look, S.acc)
        if (hv) {
          S.menu = 'mv:' + hv.id
          break
        }
      }
      unsaveLook(savedLook(S.look, S.acc))
      clearTimeout(S.toastT)
      S.toastT = setTimeout(function () { S.toast = null; redraw() }, 5000)
      break
    case 'undounsave':
      clearTimeout(S.toastT)
      undoUnsave()
      break
    case 'favcur':
      S.menu = null
      toggleFav(savedLook(S.look, S.acc))
      break
    case 'ctab':
      S.ctab = CTABS.some(function (x) {
        return x[0] === v
      })
        ? v
        : 't'
      S.menu = null
      if (S.ctab !== 'saved') {
        S.lsel = null
        S.lnew = false
      }
      break
    case 'like': {
      var wasLiked = ratedOf() > 0
      rate(1)
      if (!wasLiked && !savedLook(S.look, S.acc)) { var lr = newRow(S.look, S.acc); createRow(lr, 'saveLook', rowPayload(lr)); S.toast = { t: 'Saved to General', mv: lr.id, k: normKey(lr.codes) }; clearTimeout(S.toastT); S.toastT = setTimeout(function () { S.toast = null; redraw() }, 2500) }
      break
    }
    case 'dislike':
      rate(-1)
      break
    case 'wore': {
      S.menu = null
      var cw = codesOf(S.look, S.acc),
        key = normKey(cw),
        prevW = S.worn[key],
        date = S.today
      S.worn[key] = date
      var undoW = function () {
        if (S.worn[key] !== date) return
        if (prevW) S.worn[key] = prevW
        else delete S.worn[key]
      }
      var sv = savedLook(S.look, S.acc)
      if (!sv) {
        var wr = newRow(S.look, S.acc)
        createRow(wr, 'wore', Object.assign({ codes: cw.join(' · '), date: date, look: null }, rowPayload(wr)), undoW)
      } else
        whenSaved(sv.id, function (id, failed) {
          if (failed) {
            undoW()
            return
          }
          write('wore', { codes: cw.join(' · '), date: date, look: id }, undoW)
        })
      break
    }
    case 'trypick': {
      var ps = todaysPicks(),
        g = ps[+el.getAttribute('data-i')]
      if (g) setLook(g)
      break
    }
    case 'wearlook': {
      var lk = S.looks.filter(function (x) {
        return x.id === el.getAttribute('data-id')
      })[0]
      if (!lk) break
      var ng = { t: '', l: '', b: '', s: '' },
        na = {}
      lk.codes.forEach(function (cc) {
        var k = S.CAT[cc]
        if (k === 'a') na[cc] = 1
        else if (k && !ng[k]) ng[k] = cc
      })
      pushHist()
      S.look = { t: ng.t || S.look.t, l: ng.l, b: ng.b || S.look.b, s: ng.s || S.look.s }
      S.acc = oneHat(na)
      S.wornLk = { id: lk.id, k: normKey(codesOf(S.look, S.acc)) }
      break
    }
    case 'mode':
      S.mode = v
      lsSet('styler_mode', v)
      break
    case 'band':
      if (S.menu !== 'why') S.menu = null
      if (v === 'auto') {
        S.band = (S.data.weather || {}).band || 'mild'
        S.rain = false
        S.bandAuto = true
        lsSet('styler_wx', 'null')
        break
      }
      if (v === 'rain') S.rain = !S.rain
      else S.band = v
      S.bandAuto = false
      lsSet('styler_wx', JSON.stringify({ d: S.today, b: S.band, r: S.rain }))
      break
    case 'more':
      S.seed++
      break
    case 'menu':
      S.menu = S.menu === v ? null : v
      break
    case 'lv':
      S.lv = v
      S.menu = null
      break
    case 'lclear':
      S.lv = 'all'
      S.lf = 'all'
      break
    case 'tab':
      S.tab = v
      S.menu = null
      break
    case 'lf':
      S.lf = v
      break
    case 'lsel':
      S.lsel = S.lsel ? null : {}
      S.lnew = false
      S.lnewv = null
      break
    case 'lpick': {
      var lid = el.getAttribute('data-id')
      if (S.lsel[lid]) delete S.lsel[lid]
      else S.lsel[lid] = 1
      break
    }
    case 'lassign':
      lassign(v)
      break
    case 'lnew':
      S.lnew = true
      break
    case 'savein':
      S.menu = null
      saveIn(v)
      break
    case 'mvopen': {
      ev.stopPropagation()
      S.mvNew = null
      S.menu = 'mv:' + liveId(el.getAttribute('data-id'), el.getAttribute('data-k'))
      break
    }
    case 'mvset':
      S.menu = null
      setCat(liveId(el.getAttribute('data-id'), el.getAttribute('data-k')), v)
      S.toast = { t: (S.mvNew ? 'Saved to ' : 'Moved to ') + (v || 'General') }
      S.mvNew = null
      clearTimeout(S.toastT)
      S.toastT = setTimeout(function () { S.toast = null; redraw() }, 2500)
      break
    case 'mvdel': {
      S.menu = null
      var dlid = liveId(el.getAttribute('data-id'), el.getAttribute('data-k'))
      var dl = S.looks.filter(function (x) { return x.id === dlid })[0]
      if (dl) {
        unsaveLook(dl)
        clearTimeout(S.toastT)
        S.toastT = setTimeout(function () { S.toast = null; redraw() }, 5000)
      }
      break
    }
    case 'lnewg':
      S.lsel = {}
      S.lnew = true
      break
    case 'wish': {
      var it = (S.gap ? S.gap.list : []).filter(function (x) {
        return x.id === el.getAttribute('data-id')
      })[0]
      if (it && !S.wished[it.id]) {
        var wid = it.id
        S.wished[wid] = 1
        write(
          'wish',
          { Item: it.name, Category: 'Clothing', Status: 'Want', Notes: 'Styler buy-next: +' + it.add + ' good ' + it.band + ' looks' },
          function () {
            delete S.wished[wid]
          },
        )
      }
      break
    }
    default:
      return
  }
  draw(root)
}

var HITC = {}
function alphaAt(img, fx, fy) {
  try {
    var k = img.currentSrc || img.src,
      c = HITC[k]
    if (!c) {
      if (!img.naturalWidth) return -1
      var cv = document.createElement('canvas')
      cv.width = 110
      cv.height = Math.round((110 * img.naturalHeight) / img.naturalWidth)
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
      c = HITC[k] = { cv: cv, d: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data }
    }
    var x = Math.min(c.cv.width - 1, Math.max(0, Math.floor(fx * c.cv.width))),
      y = Math.min(c.cv.height - 1, Math.max(0, Math.floor(fy * c.cv.height)))
    return c.d[(y * c.cv.width + x) * 4 + 3]
  } catch (e) {
    return -1
  }
}
function figCatAt(fig, ev) {
  var r = fig.getBoundingClientRect()
  if (!r.width || !r.height) return null
  var imgs = Array.from(fig.querySelectorAll('img:not(.sty-cmp)')),
    im0 = imgs[0],
    nw = (im0 && im0.naturalWidth) || 880,
    nh = (im0 && im0.naturalHeight) || 1168
  var sc = Math.max(r.width / nw, r.height / nh),
    dw = nw * sc,
    dh = nh * sc
  var fx = (ev.clientX - r.left - (r.width - dw) / 2) / dw,
    fy = (ev.clientY - r.top - (r.height - dh) / 2) / dh
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return null
  for (var i = imgs.length - 1; i >= 1; i--) {
    var m = /tryon\/(?:top_)?(\w+?)(?:_\w+)?\.(?:svg|webp|jpg)/.exec(imgs[i].getAttribute('src') || ''),
      code = m && m[1]
    if (!code) continue
    var cat = /^A/.test(code) ? 'a' : code === S.look.l ? 'l' : code === S.look.t ? 't' : /^S/.test(code) ? 's' : null
    if (cat && alphaAt(imgs[i], fx, fy) > 40) return cat
  }
  return fy < 0.5 ? (S.look.l && (fx < 0.36 || fx > 0.64) ? 'l' : 't') : fy < 0.9 ? 'b' : 's'
}
function goCat(root, cat) {
  S.ctab = cat
  S.menu = null
  draw(root)
  var row = root.querySelector('.sty-row[data-cat="' + cat + '"]')
  if (row) {
    if (row.scrollIntoView) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    row.classList.add('sty-flash')
    setTimeout(function () {
      row.classList.remove('sty-flash')
    }, 900)
  }
  var on = root.querySelector('.sty-row[data-cat="' + cat + '"] .sty-on, .sty-citems .sty-on')
  if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
}

function bind(root) {
  if (root._styBound) return
  root._styBound = true
  root.addEventListener('click', function (ev) {
    var el = ev.target.closest ? ev.target.closest('[data-act]') : null
    var fig = !el && ev.target.closest ? ev.target.closest('.sty-fig-c,.sty-fig-big') : null
    if (fig && root.contains(fig)) {
      var fc = figCatAt(fig, ev)
      if (fc) {
        goCat(root, fc)
        return
      }
    }
    if (!el || !root.contains(el)) {
      if (S && S.menu) {
        S.menu = null
        draw(root)
      }
      return
    }
    if (el.disabled) return
    onAct(root, el, ev)
  })
  root.addEventListener(
    'wheel',
    function (ev) {
      var sc = ev.target.closest ? ev.target.closest('.sty-citems,.sty-cwhy') : null
      if (!sc || !root.contains(sc) || sc.scrollWidth <= sc.clientWidth + 1) return
      if (Math.abs(ev.deltaY) <= Math.abs(ev.deltaX)) return
      var max = sc.scrollWidth - sc.clientWidth,
        nx = Math.max(0, Math.min(max, sc.scrollLeft + ev.deltaY))
      if (nx === sc.scrollLeft) return
      sc.scrollLeft = nx
      ev.preventDefault()
    },
    { passive: false },
  )
  root.addEventListener(
    'scroll',
    function () {
      if (S && S.menu && S.menu.indexOf('gp:') === 0) placePop(root)
    },
    true,
  )
  root.addEventListener('keydown', function (ev) {
    if (ev.target.getAttribute && ev.target.getAttribute('data-snew')) {
      if (ev.key === 'Enter') {
        ev.preventDefault()
        var nm3 = String(ev.target.value || '').trim()
        S.menu = null
        if (nm3) saveIn(nm3)
        draw(root)
      } else if (ev.key === 'Escape') {
        S.menu = null
        draw(root)
      }
      return
    }
    if (ev.target.getAttribute && ev.target.getAttribute('data-mvnew')) {
      if (ev.key === 'Enter') {
        ev.preventDefault()
        var nm4 = String(ev.target.value || '').trim()
        var mid = liveId(ev.target.getAttribute('data-mvnew'), ev.target.getAttribute('data-k'))
        S.menu = null
        if (nm4) {
          nm4 = setCat(mid, nm4)
          S.toast = { t: (S.mvNew ? 'Saved to ' : 'Moved to ') + nm4 }
        }
        S.mvNew = null
        draw(root)
      } else if (ev.key === 'Escape') {
        S.menu = null
        draw(root)
      }
      return
    }
    if (ev.target.getAttribute && ev.target.getAttribute('data-lnew')) {
      if (ev.key === 'Enter') {
        ev.preventDefault()
        var nm2 = addLcat(ev.target.value)
        S.lnew = false
        S.lnewv = null
        if (nm2) {
          if (S.lsel) lassign(nm2)
          else S.lf = nm2
        }
        draw(root)
      } else if (ev.key === 'Escape') {
        S.lnew = false
        draw(root)
      }
      return
    }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.getAttribute && ev.target.getAttribute('role') === 'button') {
      ev.preventDefault()
      ev.target.click()
    }
    if (ev.key === 'Escape' && S && S.menu) {
      S.menu = null
      draw(root)
    }
  })
}

PAGES.styler = {
  options: [
    {
      id: 's1',
      title: 'פריסה',
      why: 'איפה הדמות ביחס לארון — מה רואים ראשון',
      choices: [
        { v: 'A', label: 'Figure left', desc: 'דמות משמאל, שורות הארון מימין' },
        { v: 'B', label: 'Figure center', desc: 'דמות במרכז, הארון מפוצל משני הצדדים — חולצות/שכבה משמאל, מכנסיים/נעליים מימין' },
        {
          v: 'C',
          label: 'Compact',
          desc: 'תמונה גדולה עם כפתורים עליה, שורת סיבות, טאבים של קטגוריות ושורת פריטים אחת — הכל בלי גלילה, גם בטלפון',
        },
        { v: 'D', label: 'Compact phone · Figure left computer', desc: 'בטלפון: Compact. במחשב: דמות משמאל, שורות הארון מימין' },
      ],
      def: 'C',
      rec: 'D',
    },
    {
      id: 's2',
      title: 'אריחי ארון',
      why: 'כמה מקום תופס הארון מול כמה ברור כל פריט',
      choices: [
        { v: 'A', label: 'Photo + label', desc: 'תמונה + שם קצר מתחת לכל פריט' },
        { v: 'B', label: 'Photo only', desc: 'תמונה בלבד, צפוף; שם הפריט הנבחר מופיע בכותרת השורה (עובד גם באייפון, בלי ריחוף)' },
      ],
      def: 'A',
      rec: 'B',
      when: { s1: ['A', 'B', 'D'] },
    },
    {
      id: 's3',
      title: 'אזור תחתון',
      why: 'איך מגיעים להצעות היום, ללוקים השמורים ול"מה לקנות"',
      choices: [
        { v: 'A', label: 'Picks + Looks', desc: 'הצעות היום ולוקים שמורים זה לצד זה; "Buy next" בסוף הארון' },
        { v: 'B', label: 'Tabs', desc: 'פאנל אחד עם טאבים: הצעות · לוקים · מה לקנות — פחות עומס' },
      ],
      def: 'A',
      rec: 'A',
      when: { s1: ['A', 'B', 'D'] },
    },
    {
      id: 's4',
      title: 'גודל הדמות',
      why: 'מה במרכז: לראות את הלוק בגדול, או לבחור פריטים בנוחות',
      choices: [
        { v: 'A', label: 'Large figure', desc: 'דמות גדולה (40% מהרוחב) — רואים את הלוק בבירור' },
        { v: 'B', label: 'Medium figure', desc: 'דמות בינונית, אריחי ארון גדולים יותר — קל יותר לזהות ולבחור פריטים' },
      ],
      def: 'A',
      rec: 'A',
      when: { s1: ['A', 'B', 'D'] },
    },
    {
      id: 's5',
      title: 'My looks (מחשב)',
      why: 'איך מסדרים את הלוקים השמורים',
      choices: [
        { v: 'A', label: 'Favorites', desc: 'תפריט: מועדפים · כל הלוקים' },
        { v: 'B', label: 'Groups', desc: 'קבוצות שאתה יוצר: Select → בוחרים לוקים → מוסיפים לקבוצה או + New. כמו בטלפון' },
      ],
      def: 'A',
      rec: 'B',
      when: { s1: ['A', 'B', 'D'] },
    },
  ],
  render: function (root, data, opts, api) {
    if (!S || S.fetchedAt !== data.fetchedAt) {

      var kp = S ? { look: S.look, lock: S.lock, acc: S.acc, ctab: S.ctab, lf: S.lf, wornLk: S.wornLk, hist: S.hist } : null
      init(data)
      if (kp) Object.keys(kp).forEach(function (k) { if (kp[k] !== undefined) S[k] = kp[k] })
    } else S.data = data
    var o = Object.assign({ s1: 'C', s2: 'A', s3: 'A', s4: 'A', s5: 'A' }, opts || {})
    root._sty = { opts: o, api: api }
    S.root = root
    syStart(syncRebuild, syncStatus)
    var own = o.s5 === 'B'
    if (!!S.own !== own) {
      S.own = own
      S.lcats = lcatsInit(S.looks, own)
      S.lcat = lcatInit(S.looks, own)
      S.lf = 'all'
    }
    if (own && !S.stepDone) {
      S.stepDone = true
      stepState(Number(new URLSearchParams(window.location.search).get('step')) || 0)
    }
    if (!root._styMq && window.matchMedia) {
      root._styMq = true
      window.matchMedia(NARROW).addEventListener('change', function () {
        if (root._sty && root._sty.opts.s1 === 'D') draw(root)
      })
    }
    bind(root)
    draw(root)
  },
  _state: function () {
    return S
  },
}

export const styler = PAGES.styler
