/* Progress page. Plain JavaScript that builds HTML strings; every class starts with pr-. */

const PAGES = {}
var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
var SUBJ = ['Ukulele', 'Stretching', 'Birdwatching', 'French', 'Cooking']
var HABIT = { Ukulele: 'Ukulele min', Stretching: 'Stretching min' }
var SICON = { Ukulele: '🪕', Stretching: '🧘', Birdwatching: '🐦', French: '🗣️', Cooking: '🍳' }
var TOPO = ['Study', 'Money', 'Home', 'Mind', 'Calm', 'Body', 'Crafts']
var TOPI = { Study: '📚', Money: '💰', Home: '🏡', Mind: '🧠', Calm: '🧘', Body: '💪', Crafts: '🎨', Habits: '⏱️', Other: '▫️' }
var HEAT = ['#eef3fc', '#c9daf5', '#8fb3f0', '#4f86e8', '#1d5fd6']
var DEFAULT_NOTES = { General: 1 }

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  })
}
function pad(n) {
  return (n < 10 ? '0' : '') + n
}
function ymd(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}
function dt(k) {
  return new Date(k + 'T12:00:00')
}
function addDays(k, n) {
  var d = dt(k)
  d.setDate(d.getDate() + n)
  return ymd(d)
}
function dm(k) {
  if (!k) return ''
  var p = k.split('-')
  return +p[2] + ' ' + MN[+p[1] - 1]
}
function hm(h) {
  var m = Math.round(h * 60)
  if (m < 60) return m + 'm'
  var H = Math.floor(m / 60),
    M = m % 60
  return H + 'h' + (M ? ' ' + M + 'm' : '')
}
function r1(x) {
  return Math.round(x * 10) / 10
}
function hh(h) {
  return (h >= 10 ? Math.round(h) : r1(h)) + ' h'
}
function rx(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
function joinp(a) {
  return a
    .filter(function (x) {
      return x != null && x !== ''
    })
    .join(' · ')
}
function safeUrl(u) {
  return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''
}
function todayOf(D) {
  return D.asOf || D.today || ymd(new Date())
}

function goalSubs(name) {
  var n = String(name || '').toLowerCase()
  return SUBJ.filter(function (s) {
    return n.indexOf(s.toLowerCase()) >= 0
  }).slice(0, 1)
}
var GICON = [
  ['ukulele', '🪕'],
  ['stretch', '🧘'],
  ['bird', '🐦'],
  ['french', '🗣️'],
  ['cook', '🍳'],
  ['pottery', '🏺'],
  ['draw', '✏️'],
  ['bread', '🍞'],
  ['knit', '🧶'],
  ['cycl', '🚲'],
  ['swim', '🏊'],
  ['star', '🔭'],
  ['garden', '🌱'],
  ['memory', '🧠'],
  ['origami', '🦢'],
  ['saving', '💰'],
  ['pages', '📖'],
]
function goalIcon(name) {
  var n = String(name || '').toLowerCase(),
    hit = GICON.filter(function (g) {
      return n.indexOf(g[0]) >= 0
    })[0]
  return hit ? hit[1] : '🎯'
}
/* Start/End/Goal value units: Stretching is stored in minutes and shown in hours */
function valOf(g, name) {
  if (g.goal == null || (g.end == null && g.start == null)) return null
  var cur = g.end != null ? g.end : g.start,
    goal = g.goal,
    n = String(name || g.name).toLowerCase(),
    unit = ''
  if (/stretch/.test(n)) {
    cur = cur / 60
    goal = goal / 60
    unit = 'h'
  } else if (/cycl/.test(n)) unit = 'km'
  else if (/bird/.test(n)) unit = 'species'
  return { cur: cur, goal: goal, unit: unit, f: goal ? (g.end != null ? g.end : g.start) / g.goal : 0 }
}
function valTxt(v) {
  var f = function (x) {
    return v.unit === 'h' ? r1(x) : Math.round(x * 100) / 100
  }
  return f(v.cur) + ' / ' + f(v.goal) + (v.unit ? ' ' + v.unit : '')
}
function ti(t) {
  var i = TOPO.indexOf(t)
  return i < 0 ? 98 : i
}

/* ---------- model ---------- */
function model(D, st) {
  var T = todayOf(D),
    Y = T.slice(0, 4),
    G = D.goals || []
  var S = (D.sessions || []).concat(st.added).filter(function (s) {
    return s.d && s.h > 0
  })
  var mStart = T.slice(0, 7) + '-01'
  var pStart = Y + '-01-01' /* hours are always this year (no period dropdown) */
  var hasKid = {}
  G.forEach(function (g) {
    if (g.parent) hasKid[g.parent] = 1
  })
  var isParent = function (g) {
    return !!hasKid[g.id] || (!!g.skill && String(g.name).trim().toLowerCase() === String(g.skill).toLowerCase())
  }
  var parentOf = function (sk) {
    return (
      G.filter(function (g) {
        return isParent(g) && g.skill === sk
      })[0] || null
    )
  }
  var leaves = G.filter(function (g) {
    return !isParent(g)
  })
  function sum(subs, from, to) {
    var h = 0,
      n = 0,
      last = null
    S.forEach(function (s) {
      if (subs.indexOf(s.s) < 0) return
      if (from && s.d < from) return
      if (to && s.d > to) return
      h += s.h
      n++
      if (!last || s.d > last) last = s.d
    })
    return { h: h, n: n, last: last }
  }
  var byKey = {},
    order = []
  leaves.forEach(function (g) {
    var k = g.skill || 'g:' + g.id
    if (!byKey[k]) {
      byKey[k] = []
      order.push(k)
    }
    byKey[k].push(g)
  })
  var groups = order.map(function (k) {
    var grp = byKey[k].slice().sort(function (a, b) {
        return (a.stage || 99) - (b.stage || 99)
      }),
      sk = grp[0].skill || '',
      P = sk ? parentOf(sk) : null
    var subs = goalSubs(sk || grp[0].name)
    var strip = function (n) {
      var s = String(n || '').trim()
      if (sk) s = s.replace(new RegExp('^' + rx(sk) + '\\s*[-·:]?\\s*', 'i'), '').trim()
      return s || String(n || '')
    }
    var steps = []
    if (sk && subs.length)
      (D.ach || [])
        .filter(function (a) {
          return (
            !/Life event/.test(a.cat) &&
            goalSubs(a.name).some(function (q) {
              return subs.indexOf(q) >= 0
            })
          )
        })
        .sort(function (a, b) {
          return a.year - b.year
        })
        .forEach(function (a) {
          var lb = strip(a.name).replace(/^(french|ukulele)\s*[-·:]?\s*/i, '')
          if (
            grp.some(function (x) {
              return strip(x.name).toLowerCase() === lb.toLowerCase()
            })
          )
            return
          steps.push({ label: lb, done: true, year: a.year, ach: true })
        })
    grp.forEach(function (g) {
      steps.push({ id: g.id, label: strip(g.name), h: g.hours || 0, done: g.status === 'Completed', now: g.status === 'In progress', g: g })
    })
    var cur =
      steps.filter(function (z) {
        return z.now
      })[0] ||
      steps.filter(function (z) {
        return !z.done
      })[0] ||
      null
    var curG = cur && cur.g ? cur.g : grp[0],
      idx = cur ? steps.indexOf(cur) + 1 : steps.length
    var active = grp.some(function (g) {
      return g.status === 'In progress' || g.next
    })
    var closed = grp.every(function (g) {
      return g.status === 'Completed' || g.status === 'Incomplete'
    })
    var name = sk || String(grp[0].name)
    var staged = steps.length > 1 && !!cur
    var stageTxt = staged ? idx + '/' + steps.length + ' ' + cur.label : ''
    var label = staged ? name + ' - ' + stageTxt : cur && cur.g ? cur.g.name : name
    var stageFrom = curG.created || Y + '-01-01',
      stageH = subs.length ? sum(subs, stageFrom).h : 0
    var yr = sum(subs, Y + '-01-01'),
      per = sum(subs, pStart),
      mon = sum(subs, mStart),
      all = sum(subs)
    var need = cur ? cur.h || 0 : 0
    return {
      key: k,
      name: name,
      skill: sk,
      label: label,
      stageTxt: stageTxt,
      icon: goalIcon(sk || grp[0].name),
      topic: curG.topic || (P && P.topic) || 'Other',
      subs: subs,
      steps: steps,
      cur: cur,
      curG: curG,
      pid: P ? P.id : curG.id,
      idx: idx,
      total: steps.length,
      active: active,
      closed: closed,
      fav: curG.prio === 'High',
      need: need,
      stageH: stageH,
      left: need ? Math.max(0, need - stageH) : 0,
      yearH: yr.h,
      perH: per.h,
      perN: per.n,
      monN: mon.n,
      last: all.last,
      val: valOf(curG, name),
      now: curG.now || '',
    }
  })
  var act = groups.filter(function (g) {
    return g.active
  })
  var covered = {}
  act.forEach(function (g) {
    g.subs.forEach(function (s) {
      covered[s] = 1
    })
  })
  var habits = SUBJ.filter(function (s) {
    return !covered[s] && sum([s], Y + '-01-01').h > 0
  }).map(function (s) {
    var yr = sum([s], Y + '-01-01'),
      per = sum([s], pStart),
      mon = sum([s], mStart)
    return {
      key: 'h:' + s,
      habit: true,
      name: s,
      label: s,
      stageTxt: '',
      icon: SICON[s],
      topic: 'Habits',
      subs: [s],
      steps: [],
      yearH: yr.h,
      perH: per.h,
      perN: per.n,
      monN: mon.n,
      last: yr.last,
    }
  })
  var queued = groups.filter(function (g) {
    return !g.active && !g.closed && g.fav
  })
  var nu = groups
    .filter(function (g) {
      return !g.active && !g.closed
    })
    .sort(function (a, b) {
      return b.fav - a.fav || ti(a.topic) - ti(b.topic) || a.name.localeCompare(b.name)
    })
  var wins = (D.ach || [])
    .filter(function (a) {
      return !/Life event/.test(a.cat)
    })
    .slice()
    .sort(function (a, b) {
      return b.year - a.year
    })
  var recent = S.slice().sort(function (a, b) {
    return a.d < b.d ? 1 : a.d > b.d ? -1 : 0
  })
  var today = {},
    todayT = 0
  S.forEach(function (s) {
    if (s.d === T) {
      today[s.s] = (today[s.s] || 0) + s.h
      todayT += s.h
    }
  })
  var yearT = 0
  S.forEach(function (s) {
    if (s.d.slice(0, 4) === Y) yearT += s.h
  })
  var all = {}
  groups.concat(habits).forEach(function (g) {
    all[g.key] = g
  })
  return {
    T: T,
    Y: Y,
    S: S,
    groups: groups,
    act: act,
    habits: habits,
    queued: queued,
    nu: nu,
    wins: wins,
    recent: recent,
    today: today,
    todayT: todayT,
    yearT: yearT,
    all: all,
  }
}

/* ---------- shared components ---------- */
function dd(id, label, items, cur, st) {
  var open = st.pop === id
  return (
    '<span class="pr-ddw"><button type="button" class="pr-dd" data-dd="' +
    id +
    '" aria-haspopup="menu" aria-expanded="' +
    open +
    '">' +
    esc(label) +
    ' <span class="pr-cv">▾</span></button>' +
    '<span class="pr-pop' +
    (open ? ' pr-on' : '') +
    '" data-pop="' +
    id +
    '" role="menu">' +
    items
      .map(function (it) {
        return (
          '<button type="button" role="menuitem" class="pr-pi' +
          (it[0] === cur ? ' pr-cur' : '') +
          '" data-ddv="' +
          id +
          '|' +
          esc(it[0]) +
          '">' +
          esc(it[1]) +
          '</button>'
        )
      })
      .join('') +
    '</span></span>'
  )
}
function sh(title, meta, ctl) {
  return (
    '<div class="pr-sh"><h2 class="pr-h2">' +
    title +
    '</h2>' +
    (meta ? '<span class="pr-meta">' + meta + '</span>' : '') +
    (ctl ? '<span class="pr-ctl">' + ctl + '</span>' : '') +
    '</div>'
  )
}
function bar(f) {
  return '<span class="pr-bar"><i class="pr-bari" style="width:' + Math.max(0, Math.min(100, Math.round(f * 100))) + '%"></i></span>'
}
function seg(items, cur, attr) {
  return (
    '<span class="pr-seg">' +
    items
      .map(function (o) {
        return (
          '<button type="button" class="pr-segb' + (cur === o[0] ? ' pr-on' : '') + '" ' + attr + '="' + o[0] + '">' + o[1] + '</button>'
        )
      })
      .join('') +
    '</span>'
  )
}

/* ---------- pieces ---------- */
function skillRow(g, st) {
  var badge = g.habit ? 'Habit' : g.active ? 'Active' : 'Queued',
    f = -1,
    left = '',
    right = ''
  var perTxt = g.subs.length ? hh(g.perH) + ' this year' : ''
  var sess = function (n) {
    return n + (n === 1 ? ' session' : ' sessions') + ' this month'
  }
  if (g.habit) {
    left = perTxt
    right = sess(g.monN)
  } else if (g.val) {
    f = g.val.f
    left = valTxt(g.val)
    right = perTxt
  } else if (g.need) {
    f = g.stageH / g.need
    left = r1(g.stageH) + ' / ' + g.need + ' h'
    right = g.active ? sess(g.monN) : '~' + Math.ceil(g.left) + 'h to go'
  } else {
    left = perTxt
  }
  var mt =
    left || right
      ? '<span class="pr-mt">' +
        (left ? '<span class="pr-mtl">' + esc(left) + '</span>' : '') +
        (right ? '<span class="pr-mtr">' + esc(right) + '</span>' : '') +
        '</span>'
      : ''
  return (
    '<button type="button" class="pr-sk' +
    (st.sel === g.key ? ' pr-sel' : '') +
    (g.active || g.habit ? '' : ' pr-q') +
    '" data-open="' +
    esc(g.key) +
    '">' +
    '<span class="pr-skh"><span class="pr-ic">' +
    esc(g.icon) +
    '</span><span class="pr-nm" dir="auto">' +
    esc(g.label) +
    '</span><span class="pr-badge' +
    (g.active ? ' pr-on' : '') +
    '">' +
    badge +
    '</span>' +
    (f >= 0 ? '<span class="pr-pc">' + Math.round(Math.min(1, f) * 100) + '%</span>' : '') +
    '</span>' +
    (f >= 0 ? bar(f) : '') +
    (g.now && !g.val ? '<span class="pr-nw" dir="auto">' + esc(g.now) + '</span>' : '') +
    mt +
    '</button>'
  )
}
/* queued items live in exactly one place: p4 B → Next up list only; p4 A → Next up line shows the first, Skills shows the rest. */
function layout(M, opts) {
  var nuOne = opts.p4 === 'B' ? null : M.queued[0] || M.nu[0] || null
  var qRows =
    opts.p4 === 'B'
      ? []
      : M.queued.filter(function (g) {
          return g !== nuOne
        })
  return { nuOne: nuOne, qRows: qRows }
}
function skills(M, st, opts, L) {
  var main = M.act.concat(M.habits)
  var h =
    '<div class="pr-sl">Active</div>' +
    main
      .map(function (g) {
        return skillRow(g, st)
      })
      .join('') +
    (L.qRows.length
      ? '<div class="pr-sl">Queued</div>' +
        L.qRows
          .map(function (g) {
            return skillRow(g, st)
          })
          .join('')
      : '')
  return '<section class="pr-sec pr-sks pr-v-sk">' + sh('Skills &amp; habits', '') + h + '</section>'
}
function weeksOf(Y) {
  var j1 = dt(Y + '-01-01'),
    s0 = new Date(j1)
  s0.setDate(s0.getDate() - s0.getDay())
  var out = []
  for (var c = new Date(s0); c.getFullYear() <= Y && out.length < 54; c.setDate(c.getDate() + 7)) out.push(new Date(c))
  return out
}
function strip(M, st, opts) {
  var Y = +M.Y,
    weeks = weeksOf(Y),
    N = weeks.length
  if (opts.p3 === 'B') {
    var subs = SUBJ.filter(function (s) {
      return M.S.some(function (x) {
        return x.s === s && x.d.slice(0, 4) === M.Y
      })
    })
    var tot = 0,
      rows = '',
      mon = '<span class="pr-srl"></span>',
      lastM = -1
    weeks.forEach(function (w0) {
      var th = new Date(w0)
      th.setDate(th.getDate() + 3)
      var m = th.getFullYear() === Y ? th.getMonth() : th.getFullYear() < Y ? 0 : 11
      mon += '<span class="pr-srm">' + (m !== lastM ? MN[m] : '') + '</span>'
      lastM = m
    })
    mon += '<span class="pr-srt"></span>'
    subs.forEach(function (s) {
      var wk = weeks.map(function () {
          return 0
        }),
        t = 0
      M.S.forEach(function (x) {
        if (x.s !== s || x.d.slice(0, 4) !== M.Y) return
        var i = Math.floor((dt(x.d) - weeks[0]) / 6048e5)
        if (i >= 0 && i < N) {
          wk[i] += x.h
          t += x.h
        }
      })
      tot += t
      rows +=
        '<span class="pr-srl" dir="auto" title="' +
        esc(s) +
        '">' +
        SICON[s] +
        '<span class="pr-srn"> ' +
        esc(s) +
        '</span></span>' +
        wk
          .map(function (v, i) {
            var k = ymd(weeks[i]),
              fut = k > M.T,
              lv = v <= 0 ? -1 : v <= 0.5 ? 0 : v <= 1 ? 1 : v <= 2 ? 2 : v <= 4 ? 3 : 4
            return (
              '<i class="pr-src' +
              (fut ? ' pr-f' : '') +
              '"' +
              (lv >= 0 ? ' style="background:' + HEAT[lv] + '"' : '') +
              ' title="' +
              esc(s) +
              ' · week of ' +
              dm(k) +
              (v ? ' · ' + hm(v) : '') +
              '"></i>'
            )
          })
          .join('') +
        '<span class="pr-srt">' +
        hh(t) +
        '</span>'
    })
    return (
      '<section class="pr-sec pr-yr pr-yrB pr-v-sk">' +
      sh('Progress · ' + M.Y, hh(tot)) +
      '<div class="pr-srows" style="--pr-n:' +
      N +
      '">' +
      mon +
      rows +
      '</div>' +
      (subs.length ? '' : '<div class="pr-em">Nothing logged this year.</div>') +
      '</section>'
    )
  }
  var f = st.strip,
    by = {},
    tot2 = 0
  M.S.forEach(function (s) {
    if (s.d.slice(0, 4) !== M.Y) return
    if (f !== 'all' && s.s !== f) return
    by[s.d] = (by[s.d] || 0) + s.h
    tot2 += s.h
  })
  var cols = '',
    mons = '',
    lm = -1
  weeks.forEach(function (w0, w) {
    var col = ''
    for (var r = 0; r < 7; r++) {
      var d = new Date(w0)
      d.setDate(d.getDate() + r)
      var k = ymd(d),
        v = by[k] || 0,
        inY = d.getFullYear() === Y
      var cls = !inY ? ' pr-x' : k > M.T ? ' pr-f' : ''
      var lv = v <= 0 ? -1 : v <= 0.25 ? 0 : v <= 0.5 ? 1 : v <= 1 ? 2 : v <= 3 ? 3 : 4
      col +=
        '<i class="pr-cell' +
        cls +
        (k === M.T ? ' pr-t' : '') +
        '"' +
        (lv >= 0 && inY ? ' style="background:' + HEAT[lv] + '"' : '') +
        (inY ? ' title="' + dm(k) + (v ? ' · ' + hm(v) : '') + '"' : '') +
        ' data-d="' +
        k +
        '"></i>'
      if (inY && d.getMonth() !== lm && (r === 0 || (lm < 0 && r === 6))) {
        lm = d.getMonth()
        mons += '<span class="pr-mon" style="grid-column:' + (w + 1) + '">' + MN[lm] + '</span>'
      }
    }
    cols += '<span class="pr-wk">' + col + '</span>'
  })
  var subjects = SUBJ.filter(function (s) {
    return M.S.some(function (x) {
      return x.s === s && x.d.slice(0, 4) === M.Y
    })
  })
  var items = [['all', 'All skills']].concat(
    subjects.map(function (s) {
      return [s, SICON[s] + ' ' + s]
    }),
  )
  return (
    '<section class="pr-sec pr-yr pr-yrA pr-v-sk">' +
    sh('Progress · ' + M.Y, hh(tot2), dd('strip', f === 'all' ? 'All skills' : f, items, f, st)) +
    '<div class="pr-mons">' +
    mons +
    '</div><div class="pr-grid">' +
    cols +
    '</div>' +
    '<div class="pr-lg"><span>Less</span>' +
    HEAT.map(function (c) {
      return '<i class="pr-lgc" style="background:' + c + '"></i>'
    }).join('') +
    '<span>More</span></div></section>'
  )
}
/* right panel: Next up · Wins · Recent are one panel with a tab seg in each head row (only the active one is shown) */
var RT = [
  ['nu', 'Next'],
  ['wins', 'Wins'],
  ['rec', 'Recent'],
]
function rtSeg(st) {
  return seg(RT, st.rt, 'data-rt')
}
function rtCls(st, k) {
  return ' pr-rtp' + (st.rt === k ? '' : ' pr-off')
}
function nuMeta(g) {
  return joinp([g.stageTxt, g.left ? '~' + Math.ceil(g.left) + 'h' : ''])
}
function nextUp(M, st, opts, L) {
  var list = M.nu
  if (opts.p4 !== 'B') {
    var g = L.nuOne
    if (!g)
      return (
        '<section class="pr-sec pr-nu1' +
        rtCls(st, 'nu') +
        '">' +
        sh('Next up', '', rtSeg(st)) +
        '<div class="pr-em">Nothing queued.</div></section>'
      )
    var m1 = nuMeta(g)
    return (
      '<section class="pr-sec pr-nu1' +
      rtCls(st, 'nu') +
      '">' +
      sh('Next up', '', rtSeg(st)) +
      '<button type="button" class="pr-nl" data-open="' +
      esc(g.key) +
      '"><span class="pr-ic">' +
      esc(g.icon) +
      '</span><span class="pr-nlt"><span class="pr-nlname" dir="auto">' +
      esc(g.name) +
      '</span>' +
      (m1 ? '<span class="pr-nlmeta" dir="auto">' + esc(m1) + '</span>' : '') +
      '</span></button></section>'
    )
  }
  if (!list.length)
    return (
      '<section class="pr-sec pr-nuB' +
      rtCls(st, 'nu') +
      '">' +
      sh('Next up', '', rtSeg(st)) +
      '<div class="pr-em">Nothing queued.</div></section>'
    )
  var star = list.filter(function (x) {
      return x.fav
    }),
    rest = list.filter(function (x) {
      return !x.fav
    }),
    by = {},
    ks = []
  rest.forEach(function (x) {
    if (!by[x.topic]) {
      by[x.topic] = []
      ks.push(x.topic)
    }
    by[x.topic].push(x)
  })
  var row = function (x) {
    var op = !!st.nx[x.key],
      m = nuMeta(x)
    var h =
      '<div class="pr-nr' +
      (st.sel === x.key ? ' pr-sel' : '') +
      '"><button type="button" class="pr-cvb" data-nx="' +
      esc(x.key) +
      '" aria-expanded="' +
      op +
      '" aria-label="Steps">' +
      (op ? '▾' : '▸') +
      '</button>' +
      '<button type="button" class="pr-nn" data-open="' +
      esc(x.key) +
      '"><span class="pr-ic">' +
      esc(x.icon) +
      '</span><span class="pr-nlt"><span class="pr-nlname" dir="auto">' +
      esc(x.name) +
      '</span>' +
      (m ? '<span class="pr-nlmeta" dir="auto">' + esc(m) + '</span>' : '') +
      '</span></button>' +
      '<button type="button" class="pr-star' +
      (x.fav ? ' pr-on' : '') +
      '" data-fav="' +
      esc(x.curG.id) +
      '" aria-label="' +
      (x.fav ? 'Unstar' : 'Star') +
      '">' +
      (x.fav ? '★' : '☆') +
      '</button></div>'
    if (op && x.steps.length)
      h +=
        '<div class="pr-nsteps">' +
        x.steps
          .map(function (z) {
            var tag = joinp([z.done ? 'done' : z === x.cur ? 'next' : '', z.h && !z.done ? z.h + 'h' : ''])
            return (
              '<div class="pr-ns' +
              (z.done ? ' pr-done' : z === x.cur ? ' pr-next' : '') +
              '"><i class="pr-nsd"></i><span class="pr-nst" dir="auto">' +
              esc(z.label) +
              '</span>' +
              (tag ? '<em class="pr-nsm">' + tag + '</em>' : '') +
              '</div>'
            )
          })
          .join('') +
        '</div>'
    return h
  }
  var shown = 0,
    max = st.narrow ? 6 : 8,
    out = ''
  var add = function (head, arr) {
    var part = ''
    arr.forEach(function (x) {
      if (!st.nuAll && shown >= max) return
      shown++
      part += row(x)
    })
    if (part) out += '<div class="pr-tg"><span>' + head + '</span></div>' + part
  }
  add('★ Starred', star)
  ks.sort(function (a, b) {
    return ti(a) - ti(b)
  }).forEach(function (t) {
    add((TOPI[t] || '▫️') + ' ' + esc(t), by[t])
  })
  if (!st.nuAll && list.length > max) out += '<button type="button" class="pr-more" data-more="nu">Show all ' + list.length + '</button>'
  return '<section class="pr-sec pr-nuB' + rtCls(st, 'nu') + '">' + sh('Next up', '', rtSeg(st)) + out + '</section>'
}
function wins(M, st) {
  var w =
    st.wy === 'all'
      ? M.wins
      : M.wins.filter(function (a) {
          return String(a.year) === M.Y
        })
  var ys = [],
    by = {}
  w.forEach(function (a) {
    if (!by[a.year]) {
      by[a.year] = []
      ys.push(a.year)
    }
    by[a.year].push(a)
  })
  var row = function (a) {
    var m = a.h ? a.h + 'h' : String(a.cat || '').replace(/^\S+\s/, '')
    return (
      '<div class="pr-wn"><span class="pr-ic">' +
      esc(a.icon || String(a.cat).split(' ')[0]) +
      '</span><span class="pr-wnt" dir="auto">' +
      esc(a.name) +
      '</span>' +
      (m ? '<em class="pr-wnm">' + esc(m) + '</em>' : '') +
      '</div>'
    )
  }
  var body =
    st.wy === 'all'
      ? ys
          .map(function (y) {
            return '<div class="pr-tg"><span>' + y + '</span></div>' + by[y].map(row).join('')
          })
          .join('')
      : w.map(row).join('')
  return (
    '<section class="pr-sec pr-wins' +
    rtCls(st, 'wins') +
    '">' +
    sh(
      'Wins',
      '',
      dd(
        'wy',
        st.wy === 'all' ? 'All years' : M.Y,
        [
          [M.Y, M.Y],
          ['all', 'All years'],
        ],
        st.wy === 'all' ? 'all' : M.Y,
        st,
      ) + rtSeg(st),
    ) +
    (body || '<div class="pr-em">No wins yet this year.</div>') +
    '</section>'
  )
}
function sessRow(s) {
  var n = s.n && !DEFAULT_NOTES[String(s.n).trim()] ? s.n : ''
  return (
    '<div class="pr-ss"><div class="pr-ssb"><b class="pr-ssh">' +
    dm(s.d) +
    ' · ' +
    esc(s.s) +
    '</b>' +
    (n ? '<span class="pr-ssn" dir="auto">' + esc(n) + '</span>' : '') +
    '</div><em class="pr-ssm">' +
    hm(s.h) +
    '</em></div>'
  )
}
function recent(M, st) {
  return (
    '<section class="pr-sec pr-rec' +
    rtCls(st, 'rec') +
    '">' +
    sh('Recent', '', rtSeg(st)) +
    (M.recent.slice(0, 6).map(sessRow).join('') || '<div class="pr-em">Nothing logged yet.</div>') +
    '</section>'
  )
}

function minutesOf(each) {
  var m = 0
  String(each || '').replace(/(\d+)\s*(?:min|m\b|דק)/gi, function (x, n) {
    m += +n
  })
  return m > 0 && m <= 240 ? m : 20
}
function goalById(D, id) {
  return (
    (D.goals || []).filter(function (g) {
      return g.id === id
    })[0] || null
  )
}
function songsOf(g, D, st) {
  var plans = D.plans || {},
    out = ''
  ;(g.steps || []).forEach(function (z) {
    var pl = z.id && plans[z.id]
    if (!pl || !pl.songs) return
    var gz = goalById(D, z.id),
      ov = st.song[z.id],
      cur = ov ? ov.v : (gz && gz.now) || ''
    out += pl.songs
      .map(function (s) {
        if (s.known) return '<div class="pr-sg pr-dn"><span class="pr-ic">✓</span><span dir="auto">' + esc(s.name) + '</span></div>'
        var on = cur === s.name
        return (
          '<button type="button" class="pr-sg' +
          (on ? ' pr-on' : '') +
          '" data-song="' +
          esc(z.id) +
          '|' +
          esc(s.name) +
          '"><span class="pr-ic">' +
          (on ? '●' : '○') +
          '</span><span dir="auto">' +
          esc(s.name) +
          '</span>' +
          (on ? '<em class="pr-sgm">now</em>' : '') +
          '</button>'
        )
      })
      .join('')
  })
  return out
}
/* ---------- goal detail: first view = name + stage + hours + one visual + 3 rows; Plan / Songs / Sessions open as sub-views ---------- */
function week12(M, subs) {
  var out = []
  for (var i = 11; i >= 0; i--) {
    var to = addDays(M.T, -7 * i),
      from = addDays(to, -6),
      h = 0
    M.S.forEach(function (s) {
      if (subs.indexOf(s.s) >= 0 && s.d >= from && s.d <= to) h += s.h
    })
    out.push({ from: from, to: to, h: h, t: i === 0 })
  }
  return out
}
/* this goal's minutes per week, last 12 rolling weeks ending today */
function chart12(g, M) {
  if (!g.subs || !g.subs.length) return ''
  var wk = week12(M, g.subs),
    mx = Math.max.apply(
      null,
      wk
        .map(function (w) {
          return w.h
        })
        .concat([0.25]),
    ),
    tot = wk.reduce(function (a, w) {
      return a + w.h
    }, 0)
  return (
    '<div class="pr-c12"><div class="pr-c12h"><span class="pr-kl">Last 12 weeks</span><span class="pr-c12t">' +
    hm(tot) +
    '</span></div>' +
    '<div class="pr-c12b" role="img" aria-label="Minutes per week, last 12 weeks">' +
    wk
      .map(function (w) {
        var p = w.h > 0 ? Math.max(8, Math.round((w.h / mx) * 100)) : 0
        return (
          '<span class="pr-c12c' +
          (w.t ? ' pr-t' : '') +
          '" data-d="' +
          w.to +
          '" title="' +
          dm(w.from) +
          ' – ' +
          dm(w.to) +
          (w.h ? ' · ' + hm(w.h) : '') +
          '"><i class="pr-c12i' +
          (p ? '' : ' pr-z') +
          '"' +
          (p ? ' style="height:' + p + '%"' : '') +
          '></i></span>'
        )
      })
      .join('') +
    '</div><div class="pr-c12x"><span class="pr-kl">' +
    dm(wk[0].from) +
    '</span><span class="pr-kl">Now</span></div></div>'
  )
}
/* stage ladder as a small horizontal stepper, current stage highlighted */
function stepper(g) {
  if (!g.steps || g.steps.length < 2) return ''
  return (
    '<ol class="pr-stp" aria-label="Stages">' +
    g.steps
      .map(function (z, i) {
        var now = z === g.cur
        return (
          '<li class="pr-stpi' +
          (z.done ? ' pr-got' : '') +
          (now ? ' pr-now' : '') +
          '"' +
          (now ? ' aria-current="step"' : '') +
          '><span class="pr-stpd">' +
          (z.done ? '✓' : i + 1) +
          '</span><span class="pr-stpl" dir="auto">' +
          esc(z.label) +
          '</span></li>'
        )
      })
      .join('') +
    '</ol>'
  )
}
function detNum(g, M) {
  return g.habit ? { f: -1, t: hh(g.yearH), l: 'This year' } : goalNum(g, M)
}
function detPlan(g, M, D, st, c, P, done, each) {
  var plan = ''
  if (g.steps && g.steps.length > 1) {
    plan +=
      '<div class="pr-lad">' +
      g.steps
        .map(function (z, i) {
          var now = z === g.cur,
            em = z.done ? z.year || 'done' : now ? (g.need ? r1(g.stageH) + ' / ' + z.h + 'h' : 'now') : z.h ? z.h + 'h' : ''
          return (
            '<div class="pr-lst' +
            (z.done ? ' pr-got' : '') +
            (now ? ' pr-now' : '') +
            '"><span class="pr-dot">' +
            (z.done ? '✓' : i + 1) +
            '</span><span class="pr-lstn" dir="auto">' +
            esc(z.label) +
            '</span>' +
            (em ? '<em class="pr-lstm">' + em + '</em>' : '') +
            '</div>'
          )
        })
        .join('') +
      '</div>'
  }
  if (done) plan += '<div class="pr-kv"><b class="pr-kvk">Done when</b><span dir="auto">' + esc(done) + '</span></div>'
  if (each) plan += '<div class="pr-kv"><b class="pr-kvk">Each day</b><span dir="auto">' + esc(each) + '</span></div>'
  if (g.left && !st.calm)
    plan +=
      '<div class="pr-kv"><b class="pr-kvk">Pace</b><span class="pr-tr"><span>🐢 20 min/day · ~' +
      Math.ceil(g.left * 3) +
      ' days</span><span>🚀 3h/day · ~' +
      Math.max(1, Math.ceil(g.left / 3)) +
      ' days</span></span></div>'
  var path = (c.path && c.path.length ? c.path : P.path) || []
  if (path.length)
    plan +=
      '<ol class="pr-path">' +
      path
        .map(function (p) {
          var u = safeUrl(p.url)
          return (
            '<li class="pr-pli"><span dir="auto">' +
            (u ? '<a class="pr-a" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(p.t) + ' ↗</a>' : esc(p.t)) +
            '</span>' +
            (p.when && !st.calm ? '<em class="pr-plw">' + esc(p.when) + '</em>' : '') +
            '</li>'
          )
        })
        .join('') +
      '</ol>'
  if (!plan) plan = '<div class="pr-em">No plan in Notion yet.</div>'
  if (!g.habit) plan += '<a class="pr-a pr-notion" href="https://www.notion.so/" target="_blank" rel="noopener">Open in Notion ↗</a>'
  return plan
}
function detLog(g, M, each, mine) {
  var h = ''
  if (g.subs.length) {
    var m = minutesOf(each),
      td = M.today[g.subs[0]] || 0
    h +=
      '<div class="pr-td"><span class="pr-tdk">Today</span>' +
      (each ? '<span class="pr-tdn" dir="auto">' + esc(each) + '</span>' : '<span class="pr-tdn"></span>') +
      (td
        ? '<span class="pr-tdok">✓ ' + hm(td) + '</span>'
        : '<button type="button" class="pr-ql" data-quick="' + m + '|' + esc(g.subs[0]) + '">＋ ' + m + ' min</button>') +
      '</div>'
  }
  return (
    h +
    (mine.map(sessRow).join('') ||
      '<div class="pr-em">' + (g.subs.length ? 'Nothing logged yet.' : 'No time tracking for this goal.') + '</div>')
  )
}
var DSUB = { plan: ['🗺️', 'Plan'], songs: ['🎵', 'Songs'], log: ['🕒', 'Sessions'] }
function detail(g, M, D, st) {
  var plans = D.plans || {},
    c = (g.cur && plans[g.cur.id]) || {},
    P = plans[g.pid] || {}
  var each = c.each || P.each || '',
    done = c.short || c.done || P.short || P.done || ''
  var songs = songsOf(g, D, st),
    sub = st.dsub === 'songs' && !songs ? null : DSUB[st.dsub] ? st.dsub : null
  var mine = M.recent
    .filter(function (s) {
      return g.subs.indexOf(s.s) >= 0
    })
    .slice(0, 5)
  var grab = st.calm ? '<div class="pr-grab" aria-hidden="true"><i class="pr-grabi"></i></div>' : ''
  var wrap = function (inner, cls) {
    return '<div class="pr-det' + cls + '" role="region" aria-label="' + esc(g.label) + '">' + grab + inner + '</div>'
  }
  if (sub) {
    var body =
      sub === 'plan'
        ? detPlan(g, M, D, st, c, P, done, each)
        : sub === 'songs'
          ? '<div class="pr-songs">' + songs + '</div>'
          : detLog(g, M, each, mine)
    return wrap(
      '<div class="pr-dhd"><button type="button" class="pr-back" data-dback aria-label="Back to ' +
        esc(g.name) +
        '">‹ <span dir="auto">' +
        esc(g.name) +
        '</span></button></div>' +
        '<h3 class="pr-h3 pr-dsubt"><span class="pr-ic">' +
        DSUB[sub][0] +
        '</span>' +
        DSUB[sub][1] +
        '</h3><div class="pr-dsub" data-dsubv="' +
        sub +
        '">' +
        body +
        '</div>',
      ' pr-det-sub',
    )
  }
  var sid = !g.active && !g.habit && g.curG ? g.curG.id : null,
    sst = sid && st.started[sid],
    n = detNum(g, M)
  var act =
    (g.subs.length ? '<button type="button" class="pr-btn" data-log="' + esc(g.subs[0]) + '">Log session</button>' : '') +
    (sid
      ? '<button type="button" class="pr-btn2" data-start="' +
        esc(sid) +
        '"' +
        (sst ? ' disabled' : '') +
        '>' +
        (sst ? (sst.ok ? 'Started ✓' : 'Starting…') : '▶ Start') +
        '</button>'
      : '')
  var cur = ''
  ;(g.steps || []).forEach(function (z) {
    if (cur || !z.id || !plans[z.id] || !plans[z.id].songs) return
    var ov = st.song[z.id],
      gz = goalById(D, z.id)
    cur = ov ? ov.v : (gz && gz.now) || ''
  })
  var rowMeta = { plan: '', songs: cur, log: g.last ? dm(g.last) : '' }
  var rows = ['plan']
    .concat(songs ? ['songs'] : [])
    .concat(['log'])
    .map(function (k) {
      return (
        '<button type="button" class="pr-drow" data-dsub="' +
        k +
        '"><span class="pr-dri">' +
        DSUB[k][0] +
        '</span><span class="pr-drl">' +
        DSUB[k][1] +
        '</span>' +
        (rowMeta[k] ? '<span class="pr-drm" dir="auto">' + esc(rowMeta[k]) + '</span>' : '') +
        '<span class="pr-drc" aria-hidden="true">›</span></button>'
      )
    })
    .join('')
  return wrap(
    '<div class="pr-dhd"><button type="button" class="pr-back" data-close aria-label="Back">‹ Back</button></div>' +
      '<div class="pr-dtop"><h3 class="pr-h3"><span class="pr-ic">' +
      esc(g.icon) +
      '</span><span dir="auto">' +
      esc(g.name) +
      '</span></h3>' +
      (g.stageTxt ? '<span class="pr-dstage" dir="auto">' + esc(g.stageTxt) + '</span>' : '') +
      '</div>' +
      '<div class="pr-dhero">' +
      (n.t
        ? '<span class="pr-dhv"><b class="pr-dhn">' +
          esc(n.t) +
          '</b>' +
          (n.l ? '<span class="pr-kl">' + esc(n.l) + '</span>' : '') +
          '</span>'
        : '<span class="pr-dhv"></span>') +
      (act ? '<span class="pr-dact">' + act + '</span>' : '') +
      '</div>' +
      (n.f >= 0 ? bar(n.f) : '') +
      stepper(g) +
      chart12(g, M) +
      '<div class="pr-drows">' +
      rows +
      '</div>',
    ' pr-det-main',
  )
}

/* ---------- Areas: time this year per area vs wins per area ---------- */
var ASHORT = { Study: 'Study', Money: 'Money', Home: 'Home', Mind: 'Mind', Calm: 'Calm', Body: 'Body', Crafts: 'Crafts' }
var SAREA = { Ukulele: 'Crafts', Stretching: 'Calm', Birdwatching: 'Study', French: 'Mind', Cooking: 'Home' }
function areaOfCat(c) {
  var n = String(c || '')
    .replace(/^\S+\s+/, '')
    .trim()
  return TOPO.indexOf(n) >= 0 ? n : null
}
/* subject → area: the Topic of the goal that tracks it (active goals first), else the default map */
function areaMap(M) {
  var map = Object.assign({}, SAREA),
    set = {}
  M.groups
    .slice()
    .sort(function (a, b) {
      return b.active - a.active
    })
    .forEach(function (g) {
      if (TOPO.indexOf(g.topic) < 0) return
      g.subs.forEach(function (s) {
        if (!set[s]) {
          map[s] = g.topic
          set[s] = 1
        }
      })
    })
  return map
}
function areasOf(M, D) {
  var map = areaMap(M),
    t = {},
    w = {}
  TOPO.forEach(function (a) {
    t[a] = 0
    w[a] = 0
  })
  M.S.forEach(function (s) {
    if (s.d.slice(0, 4) !== M.Y) return
    var a = map[s.s]
    if (a) t[a] += s.h
  })
  var wy = {}
  TOPO.forEach(function (a) {
    wy[a] = 0
  })
  ;(D.ach || []).forEach(function (a) {
    var k = areaOfCat(a.cat)
    if (k) {
      w[k]++
      if (String(a.year) === M.Y) wy[k]++
    }
  })
  return TOPO.map(function (a) {
    return { k: a, n: ASHORT[a], i: TOPI[a], t: t[a], w: w[a], wy: wy[a] }
  })
}
function aVal(a, m) {
  return m === 'wins' ? a.w : a.t
}
function aTxt(a, m) {
  if (m === 'wins') return String(a.w)
  return a.t ? (a.t >= 10 ? Math.round(a.t) : r1(a.t)) + ' h' : '0'
}
function aMax(A, m) {
  return Math.max.apply(
    null,
    A.map(function (a) {
      return aVal(a, m)
    }).concat([m === 'wins' ? 1 : 0.5]),
  )
}
/* A · filled spider chart, 7 axes, labels at the corners */
function aRadar(A, m, W) {
  W = W || 370
  var H = 210,
    cx = W / 2,
    cy = 110,
    R = W < 340 ? 60 : 68,
    n = A.length,
    mx = aMax(A, m),
    out = ''
  var pt = function (i, r) {
    var an = -Math.PI / 2 + (i * 2 * Math.PI) / n
    return [cx + r * Math.cos(an), cy + r * Math.sin(an)]
  }
  var poly = function (f) {
    return A.map(function (a, i) {
      var p = pt(i, f(a))
      return p[0].toFixed(1) + ',' + p[1].toFixed(1)
    }).join(' ')
  }
  ;[0.25, 0.5, 0.75, 1].forEach(function (f) {
    out +=
      '<polygon class="pr-rdg" points="' +
      poly(function () {
        return R * f
      }) +
      '"></polygon>'
  })
  A.forEach(function (a, i) {
    var p = pt(i, R)
    out += '<line class="pr-rdx" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"></line>'
  })
  out +=
    '<polygon class="pr-rdf" points="' +
    poly(function (a) {
      return (R * aVal(a, m)) / mx
    }) +
    '"></polygon>'
  A.forEach(function (a, i) {
    var v = aVal(a, m)
    if (v > 0) {
      var p = pt(i, (R * v) / mx)
      out += '<circle class="pr-rdd" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3"></circle>'
    }
  })
  A.forEach(function (a, i) {
    var p = pt(i, R + 12),
      x = p[0],
      y = p[1],
      dx = x - cx,
      anc = dx > 6 ? 'start' : dx < -6 ? 'end' : 'middle'
    var y1 = y - cy < -R * 0.6 ? y - 18 : y - cy > R * 0.4 ? y + 8 : y - 3
    out +=
      '<text class="pr-rdl' +
      (aVal(a, m) ? '' : ' pr-z') +
      '" x="' +
      x.toFixed(1) +
      '" y="' +
      y1.toFixed(1) +
      '" text-anchor="' +
      anc +
      '" data-area="' +
      esc(a.k) +
      '">' +
      '<tspan class="pr-rdn">' +
      a.i +
      ' ' +
      esc(a.n) +
      '</tspan><tspan class="pr-rdv" x="' +
      x.toFixed(1) +
      '" dy="15">' +
      aTxt(a, m) +
      '</tspan></text>'
  })
  return (
    '<div class="pr-arc pr-arA"><svg class="pr-arsvg" viewBox="0 0 ' +
    W +
    ' ' +
    H +
    '" role="img" aria-label="' +
    (m === 'wins' ? 'Wins per area' : 'Hours this year per area') +
    '">' +
    out +
    '</svg></div>'
  )
}
/* B · horizontal bars, sorted, value at the end */
function aBars(A, m) {
  var mx = aMax(A, m),
    S = A.slice().sort(function (a, b) {
      return aVal(b, m) - aVal(a, m) || TOPO.indexOf(a.k) - TOPO.indexOf(b.k)
    })
  return (
    '<div class="pr-arc pr-arB" role="img" aria-label="' +
    (m === 'wins' ? 'Wins per area' : 'Hours this year per area') +
    '">' +
    S.map(function (a) {
      var v = aVal(a, m),
        p = v > 0 ? Math.max(3, Math.round((v / mx) * 100)) : 0
      return (
        '<div class="pr-abr' +
        (v ? '' : ' pr-z') +
        '" data-area="' +
        esc(a.k) +
        '"><span class="pr-abn"><span class="pr-abi">' +
        a.i +
        '</span>' +
        esc(a.n) +
        '</span><span class="pr-abt">' +
        (p ? '<i class="pr-abf" style="width:' + p + '%"></i>' : '') +
        '</span><span class="pr-abv">' +
        aTxt(a, m) +
        '</span></div>'
      )
    }).join('') +
    '</div>'
  )
}
/* C · donut ring + legend chips (zero areas stay in the legend, greyed) */
var DCOL = ['#1d5fd6', '#3f7be3', '#6696ec', '#8fb3f0', '#b3cbf4', '#d3e1f8', '#e6eefb']
function aDonut(A, m) {
  var tot = A.reduce(function (s, a) {
      return s + aVal(a, m)
    }, 0),
    S = A.slice().sort(function (a, b) {
      return aVal(b, m) - aVal(a, m) || TOPO.indexOf(a.k) - TOPO.indexOf(b.k)
    })
  var r = 46,
    C = 2 * Math.PI * r,
    off = 0,
    segs = '<circle class="pr-dnt" cx="60" cy="60" r="' + r + '"></circle>',
    col = {}
  S.forEach(function (a, i) {
    var v = aVal(a, m)
    col[a.k] = v > 0 ? DCOL[i] : ''
    if (!v || !tot) return
    var L = (C * v) / tot,
      gap =
        S.filter(function (x) {
          return aVal(x, m) > 0
        }).length > 1
          ? 1.5
          : 0
    segs +=
      '<circle class="pr-dns" cx="60" cy="60" r="' +
      r +
      '" stroke="' +
      DCOL[i] +
      '" stroke-dasharray="' +
      Math.max(0.5, L - gap).toFixed(1) +
      ' ' +
      C.toFixed(1) +
      '" stroke-dashoffset="' +
      (-off).toFixed(1) +
      '" transform="rotate(-90 60 60)" data-area="' +
      esc(a.k) +
      '"></circle>'
    off += L
  })
  var ctr = m === 'wins' ? String(tot) : hh(tot)
  return (
    '<div class="pr-arc pr-arC"><span class="pr-dnw"><svg class="pr-dn" viewBox="0 0 120 120" role="img" aria-label="' +
    (m === 'wins' ? 'Wins per area' : 'Hours this year per area') +
    '">' +
    segs +
    '</svg><span class="pr-dnc"><b class="pr-dnv">' +
    ctr +
    '</b><span class="pr-kl">' +
    (m === 'wins' ? 'Wins' : 'This year') +
    '</span></span></span>' +
    '<span class="pr-dlg2">' +
    S.map(function (a) {
      var v = aVal(a, m)
      return (
        '<span class="pr-dli' +
        (v ? '' : ' pr-z') +
        '" data-area="' +
        esc(a.k) +
        '"><i class="pr-dld"' +
        (col[a.k] ? ' style="background:' + col[a.k] + '"' : '') +
        '></i><span class="pr-dln">' +
        a.i +
        ' ' +
        esc(a.n) +
        '</span><span class="pr-dlv">' +
        aTxt(a, m) +
        '</span></span>'
      )
    }).join('') +
    '</span></div>'
  )
}
/* D · time vs wins side by side per area (both measures, no switch) */
function aVs(A) {
  var mt = aMax(A, 'time'),
    mw = aMax(A, 'wins')
  var cell = function (a, m, mx) {
    var v = aVal(a, m),
      p = v > 0 ? Math.max(4, Math.round((v / mx) * 100)) : 0
    return (
      '<span class="pr-avc pr-av-' +
      m +
      (v ? '' : ' pr-z') +
      '"><span class="pr-abt">' +
      (p ? '<i class="pr-abf" style="width:' + p + '%"></i>' : '') +
      '</span><span class="pr-abv">' +
      aTxt(a, m) +
      '</span></span>'
    )
  }
  return (
    '<div class="pr-arc pr-arD" role="img" aria-label="Hours this year and wins per area"><div class="pr-avr pr-avh"><span></span><span class="pr-kl">Hours this year</span><span class="pr-kl">Wins</span></div>' +
    A.map(function (a) {
      return (
        '<div class="pr-avr" data-area="' +
        esc(a.k) +
        '"><span class="pr-abn"><span class="pr-abi">' +
        a.i +
        '</span>' +
        esc(a.n) +
        '</span>' +
        cell(a, 'time', mt) +
        cell(a, 'wins', mw) +
        '</div>'
      )
    }).join('') +
    '</div>'
  )
}
/* E · "today → heading": blue = today (all wins ever), orange = this year's push (hours) on the same areas. Style by option ae. */
var AE = 'A',
  AL = 'B',
  HM = 'time'
/* heading measure: time → today = all wins, push = hours this year; wins → today = wins before this year, push = wins this year */
function hBase(a) {
  return HM === 'wins' ? a.w - a.wy : a.w
}
function hPush(a) {
  return HM === 'wins' ? a.wy : a.t
}
function hPushTxt(a) {
  return HM === 'wins' ? '+' + a.wy : '+' + aTxt(a, 'time')
}
function hMaxB(A) {
  return Math.max.apply(null, A.map(hBase).concat([1]))
}
function hMaxP(A) {
  return Math.max.apply(null, A.map(hPush).concat([HM === 'wins' ? 1 : 0.5]))
}
function aRadar2(A, W) {
  return AE === 'B' ? aHeadGhost(A, W) : AE === 'C' ? aHeadBars(A) : AE === 'D' ? aHeadRose(A, W) : aHeadArrows(A, W)
}
function aHeadLeg() {
  return (
    '<span class="pr-r2lg"><span class="pr-r2i"><i class="pr-r2d pr-r2w"></i>' +
    (HM === 'wins' ? 'Wins before ' + (+YR - 0) : 'Today · all wins') +
    '</span><span class="pr-r2i"><i class="pr-r2d pr-r2t"></i>' +
    (HM === 'wins' ? 'New wins ' + YR : 'Hours ' + YR) +
    '</span></span>'
  )
}
var YR = ''
function radarBase(A, W, H, R, cy) {
  var cx = W / 2,
    n = A.length
  var pt = function (i, r) {
    var an = -Math.PI / 2 + (i * 2 * Math.PI) / n
    return [cx + r * Math.cos(an), cy + r * Math.sin(an)]
  }
  var poly = function (f) {
    return A.map(function (a, i) {
      var p = pt(i, f(a))
      return p[0].toFixed(1) + ',' + p[1].toFixed(1)
    }).join(' ')
  }
  var grid = ''
  ;[0.5, 1].forEach(function (f) {
    grid +=
      '<polygon class="pr-rdg" points="' +
      poly(function () {
        return R * f
      }) +
      '"></polygon>'
  })
  A.forEach(function (a, i) {
    var p = pt(i, R)
    grid += '<line class="pr-rdx" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"></line>'
  })
  var labels = function (val) {
    return A.map(function (a, i) {
      var p = pt(i, R + 13),
        x = p[0],
        y = p[1],
        dx = x - cx,
        anc = dx > 6 ? 'start' : dx < -6 ? 'end' : 'middle',
        two = !!val(a)
      var y1 = y - cy < -R * 0.6 ? y - (two ? 17 : 4) : y - cy > R * 0.4 ? y + 9 : y + (two ? -3 : 4)
      return (
        '<text class="pr-rdl' +
        (hBase(a) || hPush(a) ? '' : ' pr-z') +
        '" x="' +
        x.toFixed(1) +
        '" y="' +
        y1.toFixed(1) +
        '" text-anchor="' +
        anc +
        '" data-area="' +
        esc(a.k) +
        '"><tspan class="pr-rdn">' +
        a.i +
        ' ' +
        esc(a.n) +
        '</tspan><tspan x="' +
        x.toFixed(1) +
        '" dy="15">' +
        val(a) +
        '</tspan></text>'
      )
    }).join('')
  }
  return { pt: pt, poly: poly, grid: grid, labels: labels, cx: cx }
}
function headVal(a) {
  var p = hPush(a)
  if (AL === 'A') return ''
  if (AL === 'B') return p ? '<tspan class="pr-rdv pr-rdvt">' + hPushTxt(a) + '</tspan>' : ''
  return (
    '<tspan class="pr-rdv pr-rdvw">' +
    hBase(a) +
    '</tspan>' +
    (p ? '<tspan class="pr-rdv pr-rdsep">  </tspan><tspan class="pr-rdv pr-rdvt">' + hPushTxt(a) + '</tspan>' : '')
  )
}
function svgWrap(W, H, body, cls) {
  return (
    '<div class="pr-arc pr-arA pr-arE ' +
    (cls || '') +
    '"><svg class="pr-arsvg" viewBox="0 0 ' +
    W +
    ' ' +
    H +
    '" role="img" aria-label="Where I am today (wins) and where I am heading (hours this year)">' +
    body +
    '</svg>' +
    aHeadLeg() +
    '</div>'
  )
}
/* A · arrows: filled today shape, orange arrows out along axes that got hours */
function aHeadArrows(A, W) {
  W = W || 370
  var H = 236,
    R = 74,
    cy = 124,
    b = radarBase(A, W, H, R, cy),
    mw = hMaxB(A),
    mt = hMaxP(A)
  var base = function (a) {
      return (R * 0.62 * hBase(a)) / mw
    },
    tip = function (a) {
      return base(a) + (R * 0.38 * hPush(a)) / mt
    }
  var out =
    '<defs><marker id="pr-ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#e8780a"></path></marker></defs>' +
    b.grid
  out += '<polygon class="pr-rdf pr-rdw" points="' + b.poly(base) + '"></polygon>'
  A.forEach(function (a, i) {
    if (!hPush(a)) return
    var p0 = b.pt(i, base(a)),
      p1 = b.pt(i, tip(a))
    out +=
      '<line class="pr-rdgo" x1="' +
      p0[0].toFixed(1) +
      '" y1="' +
      p0[1].toFixed(1) +
      '" x2="' +
      p1[0].toFixed(1) +
      '" y2="' +
      p1[1].toFixed(1) +
      '" marker-end="url(#pr-ah)"></line>'
  })
  return svgWrap(W, H, out + b.labels(headVal), 'pr-aeA')
}
/* B · ghost: today filled, a soft orange "next" shape behind it, grown only where hours went */
function aHeadGhost(A, W) {
  W = W || 370
  var H = 236,
    R = 74,
    cy = 124,
    b = radarBase(A, W, H, R, cy),
    mw = hMaxB(A),
    mt = hMaxP(A)
  var base = function (a) {
      return (R * 0.62 * hBase(a)) / mw
    },
    tip = function (a) {
      return base(a) + (R * 0.38 * hPush(a)) / mt
    }
  var out =
    b.grid +
    '<polygon class="pr-rdf pr-rdgh" points="' +
    b.poly(tip) +
    '"></polygon><polygon class="pr-rdf pr-rdw" points="' +
    b.poly(base) +
    '"></polygon>'
  return svgWrap(W, H, out + b.labels(headVal), 'pr-aeB')
}
/* C · bars: one row per area, blue = today, orange extension = this year's push; sorted by push then today */
function aHeadBars(A) {
  var mw = hMaxB(A),
    mt = hMaxP(A),
    S = A.slice().sort(function (x, y) {
      return hPush(y) - hPush(x) || hBase(y) - hBase(x)
    })
  return (
    '<div class="pr-arc pr-arE pr-aeC">' +
    S.map(function (a) {
      var bw = hBase(a) ? Math.max(3, (hBase(a) / mw) * 58) : 0,
        tw = hPush(a) ? Math.max(3, (hPush(a) / mt) * 42) : 0
      return (
        '<div class="pr-ahr' +
        (a.w || a.t ? '' : ' pr-z') +
        '" data-area="' +
        esc(a.k) +
        '"><span class="pr-abn"><span class="pr-abi">' +
        a.i +
        '</span>' +
        esc(a.n) +
        '</span><span class="pr-aht">' +
        (bw ? '<i class="pr-ahw" style="width:' + bw.toFixed(1) + '%"></i>' : '') +
        (tw ? '<i class="pr-aht2" style="width:' + tw.toFixed(1) + '%"></i>' : '') +
        '</span><span class="pr-ahv"><b class="pr-rdvw2">' +
        hBase(a) +
        '</b>' +
        (hPush(a) ? ' <b class="pr-rdvt2">' + hPushTxt(a) + '</b>' : '') +
        '</span></div>'
      )
    }).join('') +
    aHeadLeg() +
    '</div>'
  )
}
/* D · rose: one wedge per area, blue wedge = today, orange cap on top = this year's push */
function aHeadRose(A, W) {
  W = W || 370
  var H = 236,
    R = 76,
    cy = 124,
    cx = W / 2,
    n = A.length,
    mw = hMaxB(A),
    mt = hMaxP(A),
    out = ''
  var arc = function (i, r0, r1, cls) {
    if (r1 - r0 < 0.5) return ''
    var g = 0.05,
      a0 = -Math.PI / 2 + ((i - 0.5) * 2 * Math.PI) / n + g,
      a1 = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / n - g
    var P = function (r, an) {
      return (cx + r * Math.cos(an)).toFixed(1) + ',' + (cy + r * Math.sin(an)).toFixed(1)
    }
    return (
      '<path class="' +
      cls +
      '" d="M' +
      P(r0, a0) +
      ' A' +
      r0 +
      ',' +
      r0 +
      ' 0 0 1 ' +
      P(r0, a1) +
      ' L' +
      P(r1, a1) +
      ' A' +
      r1 +
      ',' +
      r1 +
      ' 0 0 0 ' +
      P(r1, a0) +
      ' Z"></path>'
    )
  }
  out +=
    '<circle class="pr-rdg" cx="' +
    cx +
    '" cy="' +
    cy +
    '" r="' +
    R +
    '"></circle><circle class="pr-rdg" cx="' +
    cx +
    '" cy="' +
    cy +
    '" r="' +
    R / 2 +
    '"></circle>'
  A.forEach(function (a, i) {
    var r0 = 6,
      rw = r0 + ((R * 0.62 - r0) * hBase(a)) / mw,
      rt = rw + (R * 0.38 * hPush(a)) / mt
    out += arc(i, r0, Math.max(rw, r0 + 1.5), 'pr-rsw' + (hBase(a) ? '' : ' pr-z')) + arc(i, rw + 1, rt, 'pr-rst')
  })
  var b = radarBase(A, W, H, R, cy)
  return svgWrap(W, H, out + b.labels(headVal), 'pr-aeD')
}
var AM = [
    ['time', 'Time'],
    ['wins', 'Wins'],
  ],
  AME = [
    ['time', 'Hours'],
    ['wins', 'Wins'],
  ]
function aLabel(av, m) {
  return av === 'E'
    ? m === 'wins'
      ? 'Wins: before → this year'
      : 'Today → hours this year'
    : av === 'D'
      ? 'Time vs wins'
      : m === 'wins'
        ? 'Wins, all years'
        : 'Hours this year'
}
function aChart(A, av, m, W) {
  return av === 'B' ? aBars(A, m) : av === 'C' ? aDonut(A, m) : av === 'D' ? aVs(A) : av === 'E' ? aRadar2(A, W) : aRadar(A, m, W)
}
/* phone section (own head row, not .pr-sh) */
function areasSec(M, D, st, av) {
  var A = areasOf(M, D),
    m = st.am
  return (
    '<div class="pr-ar pr-arv' +
    av +
    '" data-meas="' +
    (av === 'D' ? 'both' : m) +
    '"><div class="pr-arhd"><span class="pr-arh">Areas</span><span class="pr-kl">' +
    aLabel(av, m) +
    '</span>' +
    (av === 'D'
      ? ''
      : '<span class="pr-arseg">' +
        (av === 'E' ? AME : AM)
          .map(function (o) {
            return (
              '<button type="button" class="pr-arsb' +
              (m === o[0] ? ' pr-on' : '') +
              '" data-am="' +
              o[0] +
              '" aria-pressed="' +
              (m === o[0]) +
              '">' +
              o[1] +
              '</button>'
            )
          })
          .join('') +
        '</span>') +
    '</div>' +
    aChart(A, av, m) +
    '</div>'
  )
}
/* desktop section in the left column */
function areasDesk(M, D, st, av) {
  var A = areasOf(M, D),
    m = st.am
  return (
    '<section class="pr-sec pr-ars pr-arv' +
    av +
    '" data-meas="' +
    (av === 'D' ? 'both' : m) +
    '">' +
    sh('Areas', aLabel(av, m), av === 'D' ? '' : seg(av === 'E' ? AME : AM, m, 'data-am')) +
    aChart(A, av, m, 316) +
    '</section>'
  )
}

/* ---------- phone · Calm: the first tab shows every must-see item; tabs only for secondary views ---------- */
var TABS = [
  ['today', '☀️', 'Now'],
  ['sk', '📊', 'Skills'],
  ['nu', '🎯', 'Queue'],
]
var MI = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
var DW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
/* compact full-width year strip (weeks × 7 days, month initials) on top of every phone view */
function yStrip(M, lab) {
  /* one block per month (its weeks × 7 days) with a small gap between months, initial centred over each block */
  var Y = +M.Y,
    by = {},
    tot = 0,
    blocks = ''
  M.S.forEach(function (s) {
    if (s.d.slice(0, 4) !== M.Y) return
    by[s.d] = (by[s.d] || 0) + s.h
    tot += s.h
  })
  for (var mo = 0; mo < 12; mo++) {
    var first = new Date(Y, mo, 1),
      w0 = new Date(first)
    w0.setDate(1 - first.getDay())
    var last = new Date(Y, mo + 1, 0),
      nW = Math.ceil((first.getDay() + last.getDate()) / 7),
      cells = ''
    for (var w = 0; w < nW; w++)
      for (var r = 0; r < 7; r++) {
        var d = new Date(w0)
        d.setDate(w0.getDate() + w * 7 + r)
        if (d.getMonth() !== mo) {
          cells += '<i class="pr-ysc pr-x"></i>'
          continue
        }
        var k = ymd(d),
          v = by[k] || 0,
          lv = v <= 0 ? -1 : v <= 0.25 ? 0 : v <= 0.5 ? 1 : v <= 1 ? 2 : v <= 3 ? 3 : 4
        cells +=
          '<i class="pr-ysc' +
          (k > M.T ? ' pr-f' : '') +
          (k === M.T ? ' pr-t' : '') +
          '"' +
          (lv >= 0 ? ' style="background:' + HEAT[lv] + '"' : '') +
          ' title="' +
          dm(k) +
          (v ? ' · ' + hm(v) : '') +
          '" data-d="' +
          k +
          '"></i>'
      }
    blocks +=
      '<span class="pr-ysb" style="--pr-w:' +
      nW +
      '"><span class="pr-ysm">' +
      MI[mo] +
      '</span><span class="pr-ysg">' +
      cells +
      '</span></span>'
  }
  return (
    '<div class="pr-ys" role="img" aria-label="Practice this year by day">' +
    (lab === false
      ? ''
      : '<div class="pr-ysh"><span class="pr-kl">' +
        (lab || 'This year') +
        '</span>' +
        (lab ? '' : '<span class="pr-ysv">' + hh(tot) + '</span>') +
        '</div>') +
    '<div class="pr-ysbs">' +
    blocks +
    '</div></div>'
  )
}
/* the default Log skill: active, tracked, most recently practised (In progress first) */
function heroOf(M) {
  var a = M.act.filter(function (g) {
    return g.subs.length
  })
  if (!a.length) a = M.act.slice()
  a.sort(function (x, y) {
    return (
      (y.curG && y.curG.status === 'In progress') - (x.curG && x.curG.status === 'In progress') ||
      String(y.last || '').localeCompare(String(x.last || ''))
    )
  })
  return a[0] || M.habits[0] || null
}
function valueOf(g) {
  if (g.val) return { f: g.val.f, t: valTxt(g.val) }
  if (g.need) return { f: g.stageH / g.need, t: r1(g.stageH) + ' / ' + g.need + ' h' }
  return { f: -1, t: g.yearH ? hh(g.yearH) : '' }
}
function cRow(g, st, extra) {
  var v = valueOf(g)
  return (
    '<div class="pr-crow' +
    (st.sel === g.key ? ' pr-sel' : '') +
    '"><button type="button" class="pr-crb" data-open="' +
    esc(g.key) +
    '"><span class="pr-cic">' +
    esc(g.icon) +
    '</span><span class="pr-cnm" dir="auto">' +
    esc(g.name) +
    '</span>' +
    (v.t && !extra ? '<span class="pr-cvl">' + esc(v.t) + '</span>' : '') +
    '</button>' +
    (extra || '') +
    '</div>'
  )
}
function dailyMin(g, D) {
  var plans = D.plans || {},
    c = (g && g.cur && plans[g.cur.id]) || {},
    P = (g && plans[g.pid]) || {}
  return minutesOf(c.each || P.each || '')
}
/* one number per goal + the 2-word label that says what it is */
function goalNum(g, M) {
  if (g.val)
    return {
      f: g.val.f,
      t: valTxt(g.val),
      l: g.val.unit === 'h' ? 'Total hours' : g.val.unit === 'rating' ? 'Rating' : g.val.unit === 'approaches' ? 'Approaches' : 'Progress',
    }
  if (g.need) return { f: g.stageH / g.need, t: r1(g.stageH) + ' / ' + g.need + ' h', l: 'Stage hours' }
  if (!g.subs.length) return { f: -1, t: '', l: '' }
  return { f: -1, t: hh(g.stageH), l: 'Since ' + dm((g.curG && g.curG.created) || M.Y + '-01-01') }
}
/* the next concrete step: Notion "Now" → plan "Each day" → first path item → next stage → daily practice */
function nextStep(g, D) {
  var plans = D.plans || {},
    c = (g.cur && g.cur.id && plans[g.cur.id]) || {},
    P = plans[g.pid] || {}
  if (g.now && !g.val) return g.now
  if (c.each || P.each) return c.each || P.each
  var path = (c.path && c.path.length ? c.path : P.path) || []
  if (path.length) return path[0].t
  if (g.cur && g.steps.length > 1) return g.cur.label
  return g.subs.length ? 'Practice ' + dailyMin(g, D) + ' min' : ''
}
function week7(M) {
  var out = []
  for (var i = 6; i >= 0; i--) {
    var k = addDays(M.T, -i),
      h = 0
    M.S.forEach(function (s) {
      if (s.d === k) h += s.h
    })
    out.push({ k: k, h: h, l: DW[dt(k).getDay()], t: i === 0 })
  }
  return out
}
/* 7-day bar chart; lb: 'short' (Mon) | 'initial' (M); vals: minutes above bars */
function bars7(wk, cls, lb, vals) {
  var mx = Math.max.apply(
      null,
      wk
        .map(function (d) {
          return d.h
        })
        .concat([0.25]),
    ),
    mi = -1
  if (vals === 'max')
    wk.forEach(function (d, i) {
      if (d.h > 0 && (mi < 0 || d.h > wk[mi].h)) mi = i
    })
  return (
    '<div class="pr-w7 ' +
    cls +
    '" role="img" aria-label="Minutes per day, last 7 days">' +
    wk
      .map(function (d, i) {
        var p = d.h > 0 ? Math.max(8, Math.round((d.h / mx) * 100)) : 0,
          v = vals === 'max' ? (i === mi ? hm(d.h) : '') : d.h ? hm(d.h) : ''
        return (
          '<span class="pr-w7c' +
          (d.t ? ' pr-t' : '') +
          (i === mi ? ' pr-mx' : '') +
          '" data-d="' +
          d.k +
          '" title="' +
          dm(d.k) +
          (d.h ? ' · ' + hm(d.h) : '') +
          '">' +
          (vals ? '<em class="pr-w7v">' + v + '</em>' : '') +
          '<span class="pr-w7a"><i class="pr-w7b' +
          (p ? '' : ' pr-z') +
          '"' +
          (p ? ' style="height:' + p + '%"' : '') +
          '></i></span><b class="pr-w7l">' +
          (lb === 'initial' ? d.l.charAt(0) : d.l) +
          '</b></span>'
        )
      })
      .join('') +
    '</div>'
  )
}
/* three equal stat tiles, label above value, one baseline */
function tiles(M, wT) {
  return (
    '<div class="pr-tiles">' +
    [
      ['Today', hm(M.todayT)],
      ['7 days', hm(wT)],
      ['This year', hh(M.yearT)],
    ]
      .map(function (x) {
        return '<div class="pr-kpi pr-tile"><span class="pr-kl">' + x[0] + '</span><b class="pr-tv">' + esc(x[1]) + '</b></div>'
      })
      .join('') +
    '</div>'
  )
}
/* summary row options (sm) — A tiles · B one big number · C week bars · D rings */
var DAY_T = 20
function smB(M, wT) {
  return (
    '<div class="pr-sm pr-smB"><div class="pr-smh"><span class="pr-kl">This year</span><b class="pr-hn">' +
    esc(hh(M.yearT)) +
    '</b></div>' +
    '<div class="pr-sms">' +
    [
      ['Today', hm(M.todayT)],
      ['7 days', hm(wT)],
    ]
      .map(function (x) {
        return '<span class="pr-kl">' + x[0] + '</span><b class="pr-smv">' + esc(x[1]) + '</b>'
      })
      .join('') +
    '</div></div>'
  )
}
function smC(M, wk, wT) {
  return (
    '<div class="pr-sm pr-smC"><div class="pr-smh"><span class="pr-kl">Last 7 days</span><b class="pr-hn">' +
    esc(hm(wT)) +
    '</b>' +
    '<span class="pr-sml"><span class="pr-kl">Today</span> <b class="pr-smv2">' +
    esc(hm(M.todayT)) +
    '</b><span class="pr-smd">·</span><span class="pr-kl">This year</span> <b class="pr-smv2">' +
    esc(hh(M.yearT)) +
    '</b></span></div>' +
    bars7(wk, 'pr-w7sm', 'initial', 'max') +
    '</div>'
  )
}
/* the yearly target = active goals' current-stage Hours needed; progress = hours logged on those stages */
function goalTarget(M) {
  var n = 0,
    h = 0
  M.act.forEach(function (g) {
    if (g.need > 0) {
      n += g.need
      h += Math.min(g.stageH, g.need)
    }
  })
  return n > 0 ? { need: n, h: h } : null
}
function smRing(f, pct, val, of, lab, cls) {
  var C = 2 * Math.PI * 24
  return (
    '<div class="pr-smi' +
    (cls ? ' ' + cls : '') +
    '"><span class="pr-smrw"><svg class="pr-smrg" viewBox="0 0 56 56" aria-hidden="true"><circle class="pr-rgt" cx="28" cy="28" r="24"></circle>' +
    (f > 0
      ? '<circle class="pr-rgf" cx="28" cy="28" r="24" stroke-dasharray="' +
        (C * Math.min(1, f)).toFixed(1) +
        ' ' +
        C.toFixed(1) +
        '" transform="rotate(-90 28 28)"></circle>'
      : '') +
    '</svg><span class="pr-smrc">' +
    pct +
    '</span></span>' +
    '<span class="pr-smvl"><b class="pr-smv">' +
    esc(val) +
    '</b>' +
    (of ? '<span class="pr-kl">/ ' + esc(of) + '</span>' : '') +
    '</span><span class="pr-kl">' +
    lab +
    '</span></div>'
  )
}
function smD(M, D, wT) {
  var day = DAY_T,
    wkT = (day * 7) / 60,
    gt = goalTarget(M),
    p = function (f) {
      return Math.round(Math.min(1, f) * 100) + '%'
    }
  var h =
    smRing((M.todayT * 60) / day, p((M.todayT * 60) / day), hm(M.todayT), day + 'm', 'Today') +
    smRing(wT / wkT, p(wT / wkT), hm(wT), hm(wkT), '7 days')
  h += gt
    ? smRing(gt.h / gt.need, p(gt.h / gt.need), r1(gt.h) + ' h', gt.need + ' h', 'Goal stages')
    : '<div class="pr-smi pr-smn"><b class="pr-smbig">' + esc(hh(M.yearT)) + '</b><span class="pr-kl">This year</span></div>'
  return '<div class="pr-sm pr-smD">' + h + '</div>'
}
function summary(M, D, wk, wT, sm) {
  return sm === 'B' ? smB(M, wT) : sm === 'C' ? smC(M, wk, wT) : sm === 'D' ? smD(M, D, wT) : tiles(M, wT)
}
/* year strip label: with rings + a goal ring (D) the year total moves to the strip header */
function yLab(M, sm) {
  return sm === 'D' && goalTarget(M) ? undefined : YLAB
}
function kpi(l, v, big, cls) {
  return (
    '<div class="pr-kpi' +
    (cls ? ' ' + cls : '') +
    '"><span class="pr-kl">' +
    l +
    '</span><b class="' +
    (big ? 'pr-hn' : 'pr-kn') +
    '">' +
    esc(v) +
    '</b></div>'
  )
}
function winLine(M) {
  var w = M.wins[0]
  if (!w) return ''
  return (
    '<div class="pr-win"><span class="pr-kl">Latest win</span><span class="pr-wint" dir="auto">🏆 ' +
    esc(w.name) +
    '</span><span class="pr-winy">' +
    esc(w.year) +
    '</span></div>'
  )
}
function logBtn(M) {
  var g = heroOf(M)
  return '<button type="button" class="pr-cbtn" data-log="' + esc((g && g.subs[0]) || '') + '">Log session</button>'
}
function nextRows(M, D, st) {
  return M.act
    .slice(0, 3)
    .map(function (g) {
      var nx = nextStep(g, D)
      return nx
        ? '<button type="button" class="pr-nxr' +
            (st.sel === g.key ? ' pr-sel' : '') +
            '" data-open="' +
            esc(g.key) +
            '"><span class="pr-cic">' +
            esc(g.icon) +
            '</span><span class="pr-nxt" dir="auto">' +
            esc(nx) +
            '</span></button>'
        : ''
    })
    .join('')
}
function quickBtn(g, D) {
  var s = g.subs[0]
  if (!s) return ''
  var m = dailyMin(g, D)
  return (
    '<button type="button" class="pr-gcq" data-quick="' + m + '|' + esc(s) + '" aria-label="Log ' + m + ' min ' + esc(s) + '">＋</button>'
  )
}
var YLAB = false
/* A · Goal cards */
function homeA(M, D, st, wk, wT, av) {
  var cards = M.act
    .map(function (g) {
      var n = goalNum(g, M)
      return (
        '<div class="pr-gc' +
        (st.sel === g.key ? ' pr-sel' : '') +
        '"><button type="button" class="pr-gcb" data-open="' +
        esc(g.key) +
        '"><span class="pr-gch"><span class="pr-cic">' +
        esc(g.icon) +
        '</span><span class="pr-gcn" dir="auto">' +
        esc(g.name) +
        '</span>' +
        (g.stageTxt ? '<span class="pr-gcs" dir="auto">' + esc(g.stageTxt) + '</span>' : '') +
        '</span>' +
        (n.f >= 0 ? bar(n.f) : '') +
        (n.t ? '<span class="pr-gcm"><span class="pr-gcv">' + esc(n.t) + '</span><span class="pr-kl">' + esc(n.l) + '</span></span>' : '') +
        '</button>' +
        quickBtn(g, D) +
        '</div>'
      )
    })
    .join('')
  return (
    '<div class="pr-cv-today pr-lay pr-layA pr-lsm' +
    st.sm +
    '">' +
    yStrip(M, yLab(M, st.sm)) +
    summary(M, D, wk, wT, st.sm) +
    '<div class="pr-gcards">' +
    (cards || '<div class="pr-em">No active goals.</div>') +
    '</div>' +
    areasSec(M, D, st, av) +
    winLine(M) +
    logBtn(M) +
    '</div>'
  )
}
/* B · Week first */
function homeB(M, D, st, wk, wT, av) {
  var rows = M.act
    .map(function (g) {
      var n = goalNum(g, M)
      return (
        '<button type="button" class="pr-gr' +
        (st.sel === g.key ? ' pr-sel' : '') +
        '" data-open="' +
        esc(g.key) +
        '"><span class="pr-grh"><span class="pr-cic">' +
        esc(g.icon) +
        '</span><span class="pr-gcn" dir="auto">' +
        esc(g.name) +
        '</span>' +
        (g.stageTxt ? '<span class="pr-gcs" dir="auto">' + esc(g.stageTxt) + '</span>' : '') +
        '<span class="pr-grv">' +
        esc(n.t) +
        '</span></span>' +
        (n.f >= 0 ? bar(n.f) : '') +
        '</button>'
      )
    })
    .join('')
  /* sm C already is a 7-day chart → no second week chart */
  return (
    '<div class="pr-cv-today pr-lay pr-layB pr-lsm' +
    st.sm +
    '">' +
    yStrip(M, yLab(M, st.sm)) +
    summary(M, D, wk, wT, st.sm) +
    (st.sm === 'C' ? '' : '<div class="pr-wkc"><span class="pr-kl">Last 7 days</span>' + bars7(wk, 'pr-w7big', 'short', true) + '</div>') +
    '<div class="pr-bsec"><div class="pr-bsh"><span class="pr-kl">Goals</span><span class="pr-kl">Hours</span></div>' +
    (rows || '<div class="pr-em">No active goals.</div>') +
    '</div>' +
    areasSec(M, D, st, av) +
    winLine(M) +
    logBtn(M) +
    '</div>'
  )
}
/* C · Rings */
function ring(f, center) {
  var C = 2 * Math.PI * 33
  return (
    '<svg class="pr-rg" viewBox="0 0 80 80" aria-hidden="true"><circle class="pr-rgt" cx="40" cy="40" r="33"></circle>' +
    (f >= 0
      ? '<circle class="pr-rgf" cx="40" cy="40" r="33" stroke-dasharray="' +
        (C * Math.min(1, f)).toFixed(1) +
        ' ' +
        C.toFixed(1) +
        '" transform="rotate(-90 40 40)"></circle>'
      : '') +
    '</svg><span class="pr-rgc">' +
    esc(center) +
    '</span>'
  )
}
function homeC(M, D, st, wk, wT, av) {
  var rings = M.act
    .map(function (g) {
      var n = goalNum(g, M),
        ctr = n.f >= 0 ? Math.round(Math.min(1, n.f) * 100) + '%' : n.t || '—'
      return (
        '<button type="button" class="pr-ri' +
        (st.sel === g.key ? ' pr-sel' : '') +
        '" data-open="' +
        esc(g.key) +
        '"><span class="pr-rgw">' +
        ring(n.f, ctr) +
        '</span><span class="pr-rin" dir="auto">' +
        esc(g.icon) +
        ' ' +
        esc(g.name) +
        '</span><span class="pr-ris" dir="auto">' +
        esc(g.stageTxt || (n.f >= 0 ? n.t : n.l)) +
        '</span></button>'
      )
    })
    .join('')
  return (
    '<div class="pr-cv-today pr-lay pr-layC pr-lsm' +
    st.sm +
    '">' +
    yStrip(M, yLab(M, st.sm)) +
    summary(M, D, wk, wT, st.sm) +
    '<div class="pr-rings" style="--pr-rn:' +
    Math.max(1, Math.min(4, M.act.length)) +
    '">' +
    (rings || '<div class="pr-em">No active goals.</div>') +
    '</div>' +
    areasSec(M, D, st, av) +
    winLine(M) +
    logBtn(M) +
    '</div>'
  )
}
function cToday(M, st, D, ph, av) {
  var wk = week7(M),
    wT = wk.reduce(function (a, d) {
      return a + d.h
    }, 0)
  return ph === 'B' ? homeB(M, D, st, wk, wT, av) : ph === 'C' ? homeC(M, D, st, wk, wT, av) : homeA(M, D, st, wk, wT, av)
}
function cSkills(M, L, st) {
  var main = M.act.concat(M.habits)
  return (
    '<div class="pr-cv-sk">' +
    yStrip(M) +
    '<div class="pr-clist">' +
    main
      .map(function (g) {
        return cRow(g, st)
      })
      .join('') +
    '</div>' +
    (L.qRows.length
      ? '<div class="pr-clist pr-cq">' +
        L.qRows
          .map(function (g) {
            return cRow(g, st)
          })
          .join('') +
        '</div>'
      : '') +
    '</div>'
  )
}
function cNext(M, st) {
  return (
    '<div class="pr-cv-nu"><div class="pr-clist">' +
    M.nu
      .slice(0, 5)
      .map(function (g) {
        return cRow(
          g,
          st,
          '<button type="button" class="pr-star pr-cst' +
            (g.fav ? ' pr-on' : '') +
            '" data-fav="' +
            esc(g.curG.id) +
            '" aria-label="' +
            (g.fav ? 'Unstar' : 'Star') +
            '">' +
            (g.fav ? '★' : '☆') +
            '</button>',
        )
      })
      .join('') +
    '</div>' +
    (M.nu.length ? '' : '<div class="pr-em">Nothing queued.</div>') +
    '</div>'
  )
}
function calm(M, L, st, D, ph, av) {
  if (
    !TABS.some(function (t) {
      return t[0] === st.tab
    })
  )
    st.tab = 'today'
  var v = st.tab === 'sk' ? cSkills(M, L, st) : st.tab === 'nu' ? cNext(M, st) : cToday(M, st, D, ph, av)
  return (
    '<div class="pr-cview">' +
    v +
    '</div><nav class="pr-tabs" aria-label="View">' +
    TABS.map(function (t) {
      return (
        '<button type="button" class="pr-tab' +
        (st.tab === t[0] ? ' pr-on' : '') +
        '" data-tab="' +
        t[0] +
        '" aria-pressed="' +
        (st.tab === t[0]) +
        '"><span class="pr-tbi">' +
        t[1] +
        '</span><span class="pr-tbl">' +
        t[2] +
        '</span></button>'
      )
    }).join('') +
    '</nav>'
  )
}
function logDialog(M, st) {
  var L = st.log
  if (!L) return ''
  var mRaw = L.mRaw != null ? L.mRaw : L.m || ''
  return (
    '<div class="pr-ov" data-ovbg><div class="pr-dlg" role="dialog" aria-modal="true" aria-label="Log session"><div class="pr-dlh"><h3 class="pr-h3">Log session</h3><button type="button" class="pr-ib" data-logx aria-label="Close">×</button></div>' +
    '<div class="pr-fl"><label class="pr-fll">Skill</label><div class="pr-chips">' +
    SUBJ.map(function (s) {
      return (
        '<button type="button" class="pr-cp' +
        (L.s === s ? ' pr-on' : '') +
        '" data-ls="' +
        esc(s) +
        '">' +
        SICON[s] +
        ' ' +
        esc(s) +
        '</button>'
      )
    }).join('') +
    '</div></div>' +
    '<div class="pr-fl"><label class="pr-fll">Date</label><div class="pr-frow"><input class="pr-in" type="date" data-ld value="' +
    esc(L.dRaw != null ? L.dRaw : L.d) +
    '" max="' +
    esc(M.T) +
    '">' +
    seg(
      [
        [M.T, 'Today'],
        [addDays(M.T, -1), 'Yesterday'],
      ],
      L.d,
      'data-ldq',
    ) +
    '</div></div>' +
    '<div class="pr-fl"><label class="pr-fll">Time</label><div class="pr-frow">' +
    seg(
      [
        [15, '15 min'],
        [30, '30 min'],
        [60, '1 h'],
        [120, '2 h'],
      ].map(function (o) {
        return [String(o[0]), o[1]]
      }),
      String(L.m),
      'data-lm',
    ) +
    '<input type="number" class="pr-in pr-mi" data-lmi min="1" max="600" value="' +
    esc(mRaw) +
    '" aria-label="Minutes"><span class="pr-u">min</span></div></div>' +
    '<div class="pr-fl"><label class="pr-fll">Note</label><input class="pr-in pr-note" type="text" data-ln dir="auto" placeholder="' +
    (HABIT[L.s] ? 'Not saved for ' + esc(L.s) + ' (habit log has no note)' : 'What did you do?') +
    '" value="' +
    esc(L.n) +
    '"' +
    (HABIT[L.s] ? ' disabled' : '') +
    '></div>' +
    '<div class="pr-ft"><button type="button" class="pr-btn2" data-logx>Cancel</button><button type="button" class="pr-btn" data-lsave' +
    (L.s && L.m > 0 ? '' : ' disabled') +
    '>Save</button></div></div></div>'
  )
}

/* ---------- state ---------- */
function fetchKey(data) {
  return data.fetchedAt || null
}
function sync(root, data) {
  var st = root.__pst
  var key = fetchKey(data),
    changed = key != null ? key !== st.fetch : st.dataRef && st.dataRef !== data
  st.dataRef = data
  if (!changed) return
  st.fetch = key
  /* new data from Notion: resolved optimistic changes are now in it; keep only pending ones */
  st.added = st.added.filter(function (x) {
    return !x.ok
  })
  ;['song', 'favs', 'started'].forEach(function (k) {
    Object.keys(st[k]).forEach(function (id) {
      if (st[k][id].ok) delete st[k][id]
    })
  })
}
function applyOverrides(data, st) {
  if (!Object.keys(st.favs).length) return data
  return Object.assign({}, data, {
    goals: (data.goals || []).map(function (g) {
      return st.favs[g.id] ? Object.assign({}, g, { prio: st.favs[g.id].prio }) : g
    }),
  })
}

/* ---------- render ---------- */
function render(root, data, opts, api) {
  opts = opts || {}
  api = api || {
    write: function () {
      return Promise.resolve()
    },
  }
  var T0 = todayOf(data)
  var st =
    root.__pst ||
    (root.__pst = {
      strip: 'all',
      wy: T0.slice(0, 4),
      sel: null,
      nx: {},
      nuAll: false,
      added: [],
      started: {},
      song: {},
      favs: {},
      prevPrio: {},
      log: null,
      pop: null,
      err: '',
      rt: 'nu',
      am: 'time',
      dsub: null,
      pv: 'sk',
      tab: 'today',
      narrow: false,
      fetch: fetchKey(data),
      dataRef: data,
    })
  sync(root, data)
  root.__pdata = data
  root.__popts = opts
  root.__papi = api
  var narrow = isNarrow(root)
  st.narrow = narrow
  var D = applyOverrides(data, st),
    M = model(D, st),
    L = layout(M, opts)
  if (st.sel && !M.all[st.sel]) st.sel = null
  var sg = st.sel ? M.all[st.sel] : null,
    B = opts.p1 === 'B'
  var av = /^[ABCDE]$/.test(opts.av || '') ? opts.av : 'A'
  AE = /^[ABCD]$/.test(opts.ae || '') ? opts.ae : 'A'
  AL = /^[ABC]$/.test(opts.al || '') ? opts.al : 'B'
  HM = st.am === 'wins' ? 'wins' : 'time'
  YR = T0.slice(0, 4)
  var ph = /^[ABC]$/.test(opts.ph || '') ? opts.ph : 'A',
    isCalm = narrow
  st.calm = isCalm
  st.sm = /^[ABCD]$/.test(opts.sm || '') ? opts.sm : 'A'
  var tdK = Object.keys(M.today).sort(function (a, b) {
    return M.today[b] - M.today[a]
  })
  var hdr =
    '<header class="pr-hd"><div class="pr-hdt"><h1 class="pr-h1">Progress</h1><div class="pr-sub"><span class="pr-today' +
    (M.todayT ? ' pr-on' : '') +
    '">Today · ' +
    (M.todayT ? hm(M.todayT) : 'nothing yet') +
    '</span>' +
    tdK
      .map(function (k) {
        return '<span class="pr-chip">' + (SICON[k] || '') + ' ' + hm(M.today[k]) + '</span>'
      })
      .join('') +
    '<span class="pr-dsep">·</span><span>' +
    hh(M.yearT) +
    ' this year</span></div></div>' +
    '<div class="pr-hc"><button type="button" class="pr-btn" data-log="">Log session</button></div></header>'
  /* phone: detail is always a sheet over the page (p1 B keeps the right column for the panel) */
  var inCol = B && sg && !narrow,
    inDrw = sg && !inCol
  var right = inCol ? detail(sg, M, D, st) : nextUp(M, st, opts, L) + wins(M, st) + recent(M, st)
  /* phone view switch (hidden on desktop by CSS): Skills / Year / Next up — one view at a time, no page scroll */
  var pvs =
    '<nav class="pr-pvw" aria-label="View">' +
    seg(
      [
        ['sk', 'Skills'],
        ['nu', 'Next up'],
      ],
      st.pv,
      'data-pv',
    ) +
    '</nav>'
  var sheet = function () {
    return '<div class="pr-dbg" data-close aria-hidden="true"></div><div class="pr-drw">' + detail(sg, M, D, st) + '</div>'
  }
  var html = isCalm
    ? calm(M, L, st, D, ph, av) +
      (sg ? sheet() : '') +
      logDialog(M, st) +
      (st.err ? '<div class="pr-toast" role="alert">' + esc(st.err) + '</div>' : '')
    : hdr +
      pvs +
      '<div class="pr-body' +
      (B ? ' pr-pB' : ' pr-pA') +
      '"><div class="pr-lc">' +
      strip(M, st, opts) +
      '<div class="pr-lrow">' +
      skills(M, st, opts, L) +
      areasDesk(M, D, st, av) +
      '</div></div><div class="pr-rc pr-v-nu' +
      (inCol ? ' pr-hasdet' : '') +
      '">' +
      right +
      '</div></div>' +
      (inDrw ? sheet() : '') +
      logDialog(M, st) +
      (st.err ? '<div class="pr-toast" role="alert">' + esc(st.err) + '</div>' : '')
  /* keep a focused input (and caret) across the redraw — its value comes from raw state */
  var fa = root.ownerDocument && root.ownerDocument.activeElement,
    fk = null,
    fs = null
  if (fa && root.contains(fa) && fa.tagName === 'INPUT') {
    fk = ['data-ln', 'data-lmi', 'data-ld'].filter(function (a) {
      return fa.hasAttribute(a)
    })[0]
    try {
      fs = fa.selectionStart
    } catch (e) {
      fs = null
    }
  }
  root.className =
    'pg pg-progress pr-p1' +
    (opts.p1 || 'A') +
    ' pr-ph' +
    ph +
    ' pr-av' +
    av +
    ' pr-p3' +
    (opts.p3 || 'A') +
    ' pr-p4' +
    (opts.p4 || 'A') +
    (narrow ? ' pr-narrow' : '') +
    (isCalm ? ' pr-calm pr-tab-' + st.tab : ' pr-pv-' + st.pv)
  root.innerHTML = html
  if (fk) {
    var ni = root.querySelector('[' + fk + ']')
    if (ni) {
      ni.focus()
      if (fs != null)
        try {
          ni.setSelectionRange(fs, fs)
        } catch (e) {
          /* number/date inputs */
        }
    }
  }
  if (!root.__pwired) {
    root.__pwired = true
    wire(root)
  }
}
function isNarrow(root) {
  var w = root.clientWidth
  return w > 0 && w <= 640
}
function redraw(root) {
  render(root, root.__pdata, root.__popts, root.__papi)
}
function fail(root, msg) {
  var st = root.__pst
  st.err = msg
  redraw(root)
  clearTimeout(root.__perrT)
  root.__perrT = setTimeout(function () {
    if (st.err === msg) {
      st.err = ''
      redraw(root)
    }
  }, 4000)
}
function call(root, kind, payload) {
  var api = root.__papi
  try {
    return Promise.resolve(api.write(kind, payload))
  } catch (e) {
    return Promise.reject(e)
  }
}
function doLog(root, subj, date, minutes, note) {
  var st = root.__pst,
    h = Math.round(minutes) / 60
  var payload = {
    subject: subj,
    date: date,
    minutes: Math.round(minutes),
    hours: Math.round(h * 100) / 100,
    note: HABIT[subj] ? '' : note || '',
    target: HABIT[subj] ? 'habit' : 'study',
  }
  if (HABIT[subj]) payload.habitField = HABIT[subj]
  var entry = { d: date, s: subj, h: h, n: payload.note, local: true, ok: false }
  st.added.push(entry)
  call(root, 'logHours', payload).then(
    function () {
      entry.ok = true
    },
    function () {
      var i = st.added.indexOf(entry)
      if (i >= 0) st.added.splice(i, 1)
      fail(root, 'Could not save ' + subj + ' session (' + hm(h) + ') — not logged.')
    },
  )
  return entry
}
function wire(root) {
  root.addEventListener('click', function (e) {
    var st = root.__pst,
      t = e.target,
      b,
      D = root.__pdata
    if (!t || !t.closest) return
    if ((b = t.closest('[data-dd]'))) {
      var id = b.getAttribute('data-dd')
      st.pop = st.pop === id ? null : id
      redraw(root)
      return
    }
    if ((b = t.closest('[data-ddv]'))) {
      var pv = b.getAttribute('data-ddv').split('|')
      if (pv[0] === 'strip') st.strip = pv[1]
      else if (pv[0] === 'wy') st.wy = pv[1]
      st.pop = null
      redraw(root)
      return
    }
    if (st.pop && !t.closest('.pr-pop')) {
      st.pop = null
      redraw(root)
    }
    if ((b = t.closest('[data-am]'))) {
      st.am = b.getAttribute('data-am') === 'wins' ? 'wins' : 'time'
      redraw(root)
      return
    }
    if ((b = t.closest('[data-rt]'))) {
      st.rt = b.getAttribute('data-rt')
      redraw(root)
      return
    }
    if ((b = t.closest('[data-tab]'))) {
      st.tab = b.getAttribute('data-tab')
      st.sel = null
      st.dsub = null
      redraw(root)
      return
    }
    if ((b = t.closest('[data-pv]'))) {
      st.pv = b.getAttribute('data-pv')
      redraw(root)
      return
    }
    if ((b = t.closest('[data-dsub]'))) {
      st.dsub = b.getAttribute('data-dsub')
      redraw(root)
      return
    }
    if (t.closest('[data-dback]')) {
      st.dsub = null
      redraw(root)
      return
    }
    if ((b = t.closest('[data-open]'))) {
      var k = b.getAttribute('data-open')
      st.dsub = null
      st.sel = st.sel === k && !t.closest('.pr-nr') ? null : k
      redraw(root)
      return
    }
    if (t.closest('[data-close]')) {
      st.sel = null
      st.dsub = null
      redraw(root)
      return
    }
    if ((b = t.closest('[data-nx]'))) {
      var nk = b.getAttribute('data-nx')
      st.nx[nk] = !st.nx[nk]
      redraw(root)
      return
    }
    if (t.closest('[data-more]')) {
      st.nuAll = true
      redraw(root)
      return
    }
    if ((b = t.closest('[data-fav]'))) {
      var fid = b.getAttribute('data-fav'),
        on = !b.classList.contains('pr-on'),
        g0 = goalById(D, fid),
        prevOv = st.favs[fid]
      var curPrio = prevOv ? prevOv.prio : (g0 && g0.prio) || null
      if (on && curPrio !== 'High') st.prevPrio[fid] = curPrio || 'Medium'
      var prio = on ? 'High' : st.prevPrio[fid] || 'Medium'
      var ov = (st.favs[fid] = { prio: prio, ok: false })
      call(root, 'setFav', { goalId: fid, on: on, prio: prio }).then(
        function () {
          ov.ok = true
        },
        function () {
          if (st.favs[fid] === ov) {
            if (prevOv) st.favs[fid] = prevOv
            else delete st.favs[fid]
          }
          fail(root, 'Could not ' + (on ? 'star' : 'unstar') + ' goal — reverted.')
        },
      )
      redraw(root)
      return
    }
    if ((b = t.closest('[data-start]'))) {
      var sid = b.getAttribute('data-start')
      if (st.started[sid]) return
      var so = (st.started[sid] = { ok: false })
      call(root, 'startGoal', { goalId: sid }).then(
        function () {
          so.ok = true
          redraw(root)
        },
        function () {
          if (st.started[sid] === so) delete st.started[sid]
          fail(root, 'Could not start goal — try again.')
        },
      )
      redraw(root)
      return
    }
    if ((b = t.closest('[data-song]'))) {
      var sp = b.getAttribute('data-song').split('|'),
        gid = sp[0],
        gs = goalById(D, gid),
        prevS = st.song[gid]
      var cur = prevS ? prevS.v : (gs && gs.now) || '',
        nm = cur === sp[1] ? '' : sp[1]
      var so2 = (st.song[gid] = { v: nm, ok: false })
      call(root, 'setSong', { goalId: gid, name: nm }).then(
        function () {
          so2.ok = true
        },
        function () {
          if (st.song[gid] === so2) {
            if (prevS) st.song[gid] = prevS
            else delete st.song[gid]
          }
          fail(root, 'Could not change song — reverted.')
        },
      )
      redraw(root)
      return
    }
    if ((b = t.closest('[data-quick]'))) {
      var q = b.getAttribute('data-quick').split('|')
      doLog(root, q[1], todayOf(D), +q[0], '')
      redraw(root)
      return
    }
    if ((b = t.closest('[data-log]'))) {
      var s0 =
        b.getAttribute('data-log') ||
        (st.sel &&
          (function () {
            var g = model(applyOverrides(D, st), st).all[st.sel]
            return g && g.subs[0]
          })()) ||
        'Ukulele'
      st.log = { s: s0, d: todayOf(D), m: 30, n: '' }
      redraw(root)
      var dl = root.querySelector('.pr-dlg [data-lm="30"]')
      if (dl && dl.focus) dl.focus()
      return
    }
    if (t.closest('[data-logx]') || (t.hasAttribute && t.hasAttribute('data-ovbg'))) {
      st.log = null
      redraw(root)
      return
    }
    if (!st.log) return
    if ((b = t.closest('[data-ls]'))) {
      st.log.s = b.getAttribute('data-ls')
      redraw(root)
      return
    }
    if ((b = t.closest('[data-ldq]'))) {
      st.log.d = b.getAttribute('data-ldq')
      st.log.dRaw = null
      redraw(root)
      return
    }
    if ((b = t.closest('[data-lm]'))) {
      st.log.m = +b.getAttribute('data-lm')
      st.log.mRaw = null
      redraw(root)
      return
    }
    if (t.closest('[data-lsave]')) {
      var Lg = st.log
      if (!Lg.s || !(Lg.m > 0)) return
      doLog(root, Lg.s, Lg.d || todayOf(D), Lg.m, Lg.n)
      st.log = null
      redraw(root)
      return
    }
  })
  root.addEventListener('input', function (e) {
    var st = root.__pst,
      t = e.target
    if (!st.log || !t.hasAttribute) return
    if (t.hasAttribute('data-ln')) st.log.n = t.value
    else if (t.hasAttribute('data-lmi')) {
      st.log.mRaw = t.value
      st.log.m = Math.max(0, Math.min(600, Math.round(+t.value) || 0))
      var sv = root.querySelector('[data-lsave]')
      if (sv) sv.disabled = !(st.log.m > 0)
      Array.prototype.forEach.call(root.querySelectorAll('.pr-dlg [data-lm]'), function (x) {
        x.classList.toggle('pr-on', +x.getAttribute('data-lm') === st.log.m)
      })
    } else if (t.hasAttribute('data-ld')) {
      st.log.dRaw = t.value
      if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) st.log.d = t.value
      Array.prototype.forEach.call(root.querySelectorAll('.pr-dlg [data-ldq]'), function (x) {
        x.classList.toggle('pr-on', x.getAttribute('data-ldq') === st.log.d)
      })
    }
  })
  /* re-render when the width crosses the phone breakpoint (CSS @container/@media cover the moment before) */
  if (root.ownerDocument && root.ownerDocument.defaultView && root.ownerDocument.defaultView.ResizeObserver) {
    try {
      new root.ownerDocument.defaultView.ResizeObserver(function () {
        if (root.__pdata && isNarrow(root) !== root.__pst.narrow) redraw(root)
      }).observe(root)
    } catch (e) {
      /* ignore */
    }
  }
  /* phone sheet: drag the grab bar / header down > 80px to close */
  var drag = null,
    ptY = function (e) {
      var p = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e
      return +p.clientY || 0
    }
  root.addEventListener(
    'touchstart',
    function (e) {
      var t = e.target,
        st = root.__pst
      if (!st.calm || !st.sel || !t || !t.closest) return
      var h = t.closest('.pr-grab, .pr-dhd'),
        sh = h && h.closest('.pr-drw')
      if (!sh) return
      drag = { y0: ptY(e), dy: 0, el: sh }
    },
    { passive: true },
  )
  root.addEventListener(
    'touchmove',
    function (e) {
      if (!drag) return
      drag.dy = Math.max(0, ptY(e) - drag.y0)
      drag.el.style.transform = drag.dy ? 'translateY(' + drag.dy + 'px)' : ''
    },
    { passive: true },
  )
  var endDrag = function () {
    if (!drag) return
    var d = drag
    drag = null
    if (d.dy > 80) {
      var st = root.__pst
      st.sel = null
      st.dsub = null
      redraw(root)
    } else d.el.style.transform = ''
  }
  root.addEventListener('touchend', endDrag)
  root.addEventListener('touchcancel', endDrag)
  root.addEventListener('keydown', function (e) {
    var st = root.__pst
    if (e.key !== 'Escape') return
    if (st.log) st.log = null
    else if (st.pop) st.pop = null
    else if (st.sel) {
      st.sel = null
      st.dsub = null
    } else return
    redraw(root)
  })
}
PAGES.progress = {
  options: [
    {
      id: 'ph',
      title: 'טלפון',
      why: 'בטלפון: הכל במסך אחד ורגוע — היום, השבוע, השנה, כל מטרה עם שלב והתקדמות, התחומים והניצחון האחרון',
      choices: [
        {
          v: 'A',
          label: 'Goal cards',
          desc: 'היום · 7 ימים · השנה, רצועת השנה, כרטיס רגוע לכל מטרה (שלב, פס, שעות, ＋ לרישום מהיר), תחומים',
        },
        { v: 'B', label: 'Week first', desc: 'המספרים, גרף 7 ימים, רצועת השנה, רשימת מטרות קצרה עם פס דק, תחומים' },
        { v: 'C', label: 'Rings', desc: 'המספרים, רצועת השנה, טבעת התקדמות לכל מטרה, תחומים' },
      ],
      def: 'A',
      rec: 'A',
    },
    {
      id: 'sm',
      title: 'שורת סיכום',
      why: 'השורה העליונה בטלפון: כמה תרגלתי היום, ב-7 הימים האחרונים והשנה',
      choices: [
        { v: 'A', label: 'Tiles', desc: 'שלוש משבצות שוות: היום · 7 ימים · השנה' },
        { v: 'B', label: 'One big number', desc: 'מספר גדול אחד — שעות השנה, ולידו היום ו-7 ימים בקטן' },
        { v: 'C', label: 'Week bars', desc: '7 הימים האחרונים כמספר גדול + גרף עמודות לכל יום (היום מודגש), והיום · השנה בשורה קטנה' },
        { v: 'D', label: 'Rings', desc: 'טבעות מול יעד: היום מול 20 דק׳, 7 ימים מול 2h 20m, ושעות השלב של המטרות מול היעד שלהן' },
      ],
      def: 'A',
      rec: 'C',
    },
    {
      id: 'p1',
      title: 'פרטי מטרה (מחשב)',
      why: 'מה קורה כשלוחצים על מטרה',
      choices: [
        { v: 'A', label: 'חלון צף', desc: 'הפרטים נפתחים בחלון שצף מעל הצד הימני של הדף' },
        { v: 'B', label: 'במקום העמודה הימנית', desc: 'העמודה הימנית מתחלפת בפרטי המטרה, ו-× מחזיר אותה' },
      ],
      def: 'A',
      rec: 'B',
    },
    {
      id: 'p3',
      title: 'גרף השנה (מחשב)',
      why: 'איך נראה גרף הפעילות של השנה',
      choices: [
        { v: 'A', label: 'פס אחד', desc: 'פס אחד לכל השנה, משבצת לכל יום, עם בחירה של מיומנות' },
        { v: 'B', label: 'שורה לכל מיומנות', desc: 'שורה נפרדת לכל מיומנות, משבצת לכל שבוע' },
      ],
      def: 'A',
      rec: 'B',
    },
    {
      id: 'p4',
      title: 'Next up (מחשב)',
      why: 'איך מוצגות המטרות הבאות בתור',
      choices: [
        { v: 'A', label: 'שורה אחת', desc: 'רק המטרה הבאה בשורה אחת. השאר ברשימת המיומנויות' },
        { v: 'B', label: 'רשימה', desc: 'כל המטרות הבאות ברשימה: קודם המסומנות בכוכב, אחר כך לפי נושא' },
      ],
      def: 'A',
      rec: 'B',
    },
    {
      id: 'av',
      title: 'ויזואליזציית תחומים',
      why: 'לאיזה תחומים אני נמשך (שעות השנה) ואיפה אני חזק (ניצחונות) — כולל תחומים ריקים',
      choices: [
        { v: 'A', label: 'Radar', desc: 'גרף עכביש ממולא, 7 צירים, שם וערך בכל פינה' },
        { v: 'B', label: 'Bars', desc: 'פסים אופקיים ממוינים, הערך בסוף כל פס' },
        { v: 'C', label: 'Donut', desc: 'טבעת עם חלק לכל תחום ומקרא צ׳יפים' },
        { v: 'D', label: 'Time vs Wins', desc: 'שתי עמודות זו לצד זו: שעות השנה מול ניצחונות, לכל תחום' },
        { v: 'E', label: 'היום → לאן', desc: 'כחול: איפה אני היום (כל ההישגים). כתום: לאן אני מתקדם על אותם תחומים (שעות השנה)' },
      ],
      def: 'A',
      rec: 'B',
    },
    {
      id: 'ae',
      title: 'סגנון "היום → לאן"',
      why: 'איך מציירים את היום מול לאן אני מתקדם (רק כשבחרת "היום → לאן")',
      when: { av: ['E'] },
      choices: [
        { v: 'A', label: 'חצים', desc: 'צורת רדאר כחולה של היום, וחץ כתום החוצה רק בתחומים שהתקדמת בהם' },
        { v: 'B', label: 'צל', desc: 'צורת רדאר כחולה של היום, ומאחוריה צורה כתומה רכה של לאן אתה גדל' },
        { v: 'C', label: 'פסים', desc: 'שורה לכל תחום: פס כחול = היום, המשך כתום = ההתקדמות השנה. הכי קל לקרוא מספרים' },
        { v: 'D', label: 'פרחים', desc: 'עלה לכל תחום: כחול = היום, קצה כתום = ההתקדמות השנה' },
      ],
      def: 'D',
      rec: 'D',
    },
    {
      id: 'al',
      title: 'מספרים ליד התחומים',
      why: 'מה כתוב ליד שם התחום ב"היום → לאן" (בחצים, צל ופרחים)',
      when: { av: ['E'] },
      choices: [
        { v: 'A', label: 'שם בלבד', desc: 'רק שם ואייקון. הגרף עצמו מספר את הסיפור' },
        { v: 'B', label: 'רק ההתקדמות', desc: 'שם, ומתחתיו בכתום רק מה שהתווסף השנה' },
        { v: 'C', label: 'היום + התקדמות', desc: 'שם, ומתחתיו היום בכחול וההתקדמות בכתום' },
      ],
      def: 'B',
      rec: 'B',
    },
  ],
  render: render,
  _model: model,
  _areas: function (D) {
    return areasOf(model(D, { added: [] }), D)
  },
}

export const progress = PAGES.progress
