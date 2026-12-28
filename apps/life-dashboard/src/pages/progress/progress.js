
(function () {
  'use strict';
  var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var SUBJ = ['Ukulele', 'Stretching', 'Cooking', 'French', 'Birdwatching'];
  var SUBJ_HE = {};
  var HABIT = { 'Ukulele': 'Ukulele min', 'Stretching': 'Stretching min' };
  var SICON = { 'Ukulele': '🪕', 'Stretching': '🧘', 'Cooking': '🍳', 'French': '🗣️', 'Birdwatching': '🐦' };

  var AREAS = [['Career', 'Career', '💼', []], ['Finance', 'Finance', '💰', ['Money', 'Practical']], ['People', 'People', '🤝', []], ['Body', 'Body', '💪', []], ['Play', 'Play', '🎨', ['Arts & Tricks']], ['Experiences', 'Experiences', '✈️', ['Travel']], ['Inner', 'Inner', '🧘', []], ['Mind', 'Mind', '🧠', []]];

  var WANT_QGRID = false;
  var NOFLOWER = true;
  var NOFL_YEAR = typeof location !== 'undefined' && /[?&]nfy=1/.test(String(location.hash) + location.search);
  var PFOC = null;
  var AREA_ALIAS = {}; AREAS.forEach(function (a) { AREA_ALIAS[a[0]] = a[0]; a[3].forEach(function (x) { AREA_ALIAS[x] = a[0]; }); });
  var NAME_AREA = { 'First yearly budget': 'Finance', 'Joined the book club': 'People' };
  var GOAL_AREA = [[/^Public speaking/i, 'People']];

  var AREA_GROUPS = {
    Career: [['Job & pay', /raise|first job|promotion/i], ['Freelance', /freelance/i], ['Software', /software|course/i]],
    Finance: [['Net worth', /net worth/i], ['Investing', /invest/i], ['Budget', /budget/i]],
    People: [['Talking to people', /talk|speech|speaking/i], ['Friends & family', /friend|family|book club/i]],
    Body: [['Endurance', /run|ride|rode|swam|swim/i], ['Movement', /stretch|yoga/i], ['Health & shape', /health/i]],
    Mind: [['Languages', /french|language/i], ['Brain games', /cube|puzzle|chess/i]],
    Inner: [['Calm', /calm|phone|stretch/i], ['Habits & meaning', /habit|meaning/i]],
    Play: [['Music', /ukulele|song/i], ['Tricks', /juggl|card/i], ['Making', /drawing|bowl|feeder|scarf|shelf/i]],
    Experiences: [['Trips', /travel|trip|tent/i], ['Outdoors', /hike|lake|bird/i]]
  };

  var BOOKS = {
    Career: ['The Patient Builder', 'Notes on Simple Code'],
    Finance: ['Money Without Fuss'],
    People: ['Plain Talk'],
    Inner: ['Slow Mornings', 'Small Steps Every Day']
  };
  var BOOK_GROUP = { Career: 'Software', Finance: 'Investing', People: 'Talking to people', Inner: 'Habits & meaning' };
  var TOPO = AREAS.map(function (a) { return a[0]; });
  var TOPI = { Habits: '⏱️', Other: '▫️' }; AREAS.forEach(function (a) { TOPI[a[0]] = a[2]; });
  function goalArea(name, topic) { for (var i = 0; i < GOAL_AREA.length; i++) if (GOAL_AREA[i][0].test(name || '')) return GOAL_AREA[i][1]; return AREA_ALIAS[topic] || null; }
  var HEAT = ['#eef3fc', '#c9daf5', '#8fb3f0', '#4f86e8', '#1d5fd6'];
  var DEFAULT_NOTES = { 'General': 1 };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dt(k) { return new Date(k + 'T12:00:00'); }
  function addDays(k, n) { var d = dt(k); d.setDate(d.getDate() + n); return ymd(d); }
  function dm(k) { if (!k) return ''; var p = k.split('-'); return +p[2] + ' ' + MN[+p[1] - 1]; }
  function hm(h) { var m = Math.round(h * 60); if (m < 60) return m + 'm'; var H = Math.floor(m / 60), M = m % 60; return H + 'h' + (M ? ' ' + M + 'm' : ''); }
  function r1(x) { return Math.round(x * 10) / 10; }
  function hh(h) { return (h >= 10 ? Math.round(h) : r1(h)) + ' h'; }
  function rx(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function joinp(a) { return a.filter(function (x) { return x != null && x !== ''; }).join(' · '); }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }
  function todayOf(D) { return ymd(new Date()); }

  function goalSubs(name) { var n = String(name || '').toLowerCase(); if (/stretch/.test(n)) return ['Stretching']; if (/ukulele/.test(n)) return ['Ukulele']; if (/french/.test(n)) return ['French']; if (/cook|dinner/.test(n)) return ['Cooking']; if (/bird/.test(n)) return ['Birdwatching']; return []; }
  function goalIcon(name) { var n = String(name || '').toLowerCase(); return /ukulele/.test(n) ? '🪕' : /french/.test(n) ? '🗣️' : /stretch/.test(n) ? '🧘' : /cook|dinner/.test(n) ? '🍳' : /bread|loaf/.test(n) ? '🍞' : /cycl|ride/.test(n) ? '🚲' : /bird/.test(n) ? '🐦' : /draw/.test(n) ? '✏️' : /juggl/.test(n) ? '🤹' : /card/.test(n) ? '🃏' : /read/.test(n) ? '📖' : '🎯'; }

  function valOf(g, name) {
    if (g.goal == null || (g.end == null && g.start == null)) return null;
    var cur = g.end != null ? g.end : g.start, goal = g.goal, n = String(name || g.name).toLowerCase(), unit = '';
    if (/stretch/.test(n)) { cur = cur / 60; goal = goal / 60; unit = 'h'; }
    else if (/chess/.test(n)) unit = 'rating';
    else if (/reading/.test(n)) unit = 'pages';
    return { cur: cur, goal: goal, unit: unit, f: goal ? (g.end != null ? g.end : g.start) / g.goal : 0 };
  }
  function valTxt(v) { var f = function (x) { return v.unit === 'h' ? r1(x) : Math.round(x * 100) / 100; }; return f(v.cur) + ' / ' + f(v.goal) + (v.unit ? ' ' + v.unit : ''); }
  function ti(t) { var i = TOPO.indexOf(t); return i < 0 ? 98 : i; }

  function model(D, st) {
    var T = todayOf(D), Y = T.slice(0, 4), G = D.goals || [];
    var S = (D.sessions || []).concat(st.added).filter(function (s) { return s.d && s.h > 0; });
    var mStart = T.slice(0, 7) + '-01';
    var pStart = Y + '-01-01';
    var hasKid = {}; G.forEach(function (g) { if (g.parent) hasKid[g.parent] = 1; });
    var isParent = function (g) { return !!hasKid[g.id] || (!!g.skill && String(g.name).trim().toLowerCase() === String(g.skill).toLowerCase()); };
    var parentOf = function (sk) { return G.filter(function (g) { return isParent(g) && g.skill === sk; })[0] || null; };
    var leaves = G.filter(function (g) { return !isParent(g); });
    function sum(subs, from, to) { var h = 0, n = 0, last = null; S.forEach(function (s) { if (subs.indexOf(s.s) < 0) return; if (from && s.d < from) return; if (to && s.d > to) return; h += s.h; n++; if (!last || s.d > last) last = s.d; }); return { h: h, n: n, last: last }; }
    var byKey = {}, order = [];
    leaves.forEach(function (g) { var k = g.skill || ('g:' + g.id); if (!byKey[k]) { byKey[k] = []; order.push(k); } byKey[k].push(g); });
    var groups = order.map(function (k) {
      var grp = byKey[k].slice().sort(function (a, b) { return (a.stage || 99) - (b.stage || 99); }), sk = grp[0].skill || '', P = sk ? parentOf(sk) : null;
      var subs = goalSubs(sk || grp[0].name);
      var strip = function (n) { var s = String(n || '').trim(); if (sk) s = s.replace(new RegExp('^' + rx(sk) + '\\s*[-·:]?\\s*', 'i'), '').trim(); return s || String(n || ''); };
      var steps = [];
      if (sk && subs.length) (D.ach || []).filter(function (a) { return !/Life event/.test(a.cat) && goalSubs(a.name).some(function (q) { return subs.indexOf(q) >= 0; }); }).sort(function (a, b) { return a.year - b.year; }).forEach(function (a) {
        var lb = strip(a.name).replace(/^(french|ukulele)\s*[-·:]?\s*/i, '');
        if (grp.some(function (x) { return strip(x.name).toLowerCase() === lb.toLowerCase(); })) return;
        steps.push({ label: lb, done: true, year: a.year, ach: true });
      });
      grp.forEach(function (g) { steps.push({ id: g.id, label: strip(g.name), h: g.hours || 0, done: g.status === 'Completed', now: g.status === 'In progress', g: g }); });
      var cur = steps.filter(function (z) { return z.now; })[0] || steps.filter(function (z) { return !z.done; })[0] || null;
      var curG = cur && cur.g ? cur.g : grp[0], idx = cur ? steps.indexOf(cur) + 1 : steps.length;
      var active = grp.some(function (g) { return g.status === 'In progress' || g.next; });
      var closed = grp.every(function (g) { return g.status === 'Completed' || g.status === 'Incomplete'; });
      var name = sk || String(grp[0].name);
      var staged = steps.length > 1 && !!cur;
      var stageTxt = staged ? idx + '/' + steps.length + ' ' + cur.label : '';
      var label = staged ? name + ' - ' + stageTxt : (cur && cur.g ? cur.g.name : name);
      var stageFrom = curG.created || (Y + '-01-01'), stageH = subs.length ? sum(subs, stageFrom).h : 0;
      var yr = sum(subs, Y + '-01-01'), per = sum(subs, pStart), mon = sum(subs, mStart), all = sum(subs);
      var need = cur ? cur.h || 0 : 0;
      return { key: k, name: name, skill: sk, label: label, stageTxt: stageTxt, icon: goalIcon(sk || grp[0].name), topic: goalArea(curG.name, curG.topic || (P && P.topic)) || 'Other', subs: subs, steps: steps, cur: cur, curG: curG, pid: P ? P.id : curG.id,
        idx: idx, total: steps.length, active: active, closed: closed, fav: curG.prio === 'High', need: need, stageH: stageH,
        left: need ? Math.max(0, need - stageH) : 0, yearH: yr.h, perH: per.h, perN: per.n, monN: mon.n, last: all.last, val: valOf(curG, name), now: curG.now || '' };
    });
    var act = groups.filter(function (g) { return g.active; });
    var covered = {}; act.forEach(function (g) { g.subs.forEach(function (s) { covered[s] = 1; }); });
    var habits = SUBJ.filter(function (s) { return !covered[s] && sum([s], Y + '-01-01').h > 0; }).map(function (s) {
      var yr = sum([s], Y + '-01-01'), per = sum([s], pStart), mon = sum([s], mStart);
      return { key: 'h:' + s, habit: true, name: s, label: s, stageTxt: '', icon: SICON[s], topic: 'Habits', subs: [s], steps: [], yearH: yr.h, perH: per.h, perN: per.n, monN: mon.n, last: yr.last };
    });
    var queued = groups.filter(function (g) { return !g.active && !g.closed && g.fav; });
    var nu = groups.filter(function (g) { return !g.active && !g.closed; }).sort(function (a, b) { return (b.fav - a.fav) || ti(a.topic) - ti(b.topic) || a.name.localeCompare(b.name); });
    var wins = (D.ach || []).filter(function (a) { return (!/Life event/.test(a.cat) || NAME_AREA[String(a.name).trim()]) && !(NWH && /net worth/i.test(a.name)); }).slice().sort(function (a, b) { return (b.year || 0) - (a.year || 0); });
    var recent = S.slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; });
    var today = {}, todayT = 0; S.forEach(function (s) { if (s.d === T) { today[s.s] = (today[s.s] || 0) + s.h; todayT += s.h; } });
    var yearT = 0; S.forEach(function (s) { if (s.d.slice(0, 4) === Y) yearT += s.h; });
    var all = {}; groups.concat(habits).forEach(function (g) { all[g.key] = g; });
    return { T: T, Y: Y, S: S, groups: groups, act: act, habits: habits, queued: queued, nu: nu, wins: wins, recent: recent, today: today, todayT: todayT, yearT: yearT, all: all };
  }

  function dd(id, label, items, cur, st) {
    var open = st.pop === id;
    return '<span class="pr-ddw"><button type="button" class="pr-dd" data-dd="' + id + '" aria-haspopup="menu" aria-expanded="' + open + '">' + esc(label) + ' <span class="pr-cv">▾</span></button>' +
      '<span class="pr-pop' + (open ? ' pr-on' : '') + '" data-pop="' + id + '" role="menu">' + items.map(function (it) { return '<button type="button" role="menuitem" class="pr-pi' + (it[0] === cur ? ' pr-cur' : '') + '" data-ddv="' + id + '|' + esc(it[0]) + '">' + esc(it[1]) + '</button>'; }).join('') + '</span></span>';
  }
  function sh(title, meta, ctl) { return '<div class="pr-sh"><h2 class="pr-h2">' + title + '</h2>' + (meta ? '<span class="pr-meta">' + meta + '</span>' : '') + (ctl ? '<span class="pr-ctl">' + ctl + '</span>' : '') + '</div>'; }
  function bar(f) { return '<span class="pr-bar"><i class="pr-bari" style="width:' + Math.max(0, Math.min(100, Math.round(f * 100))) + '%"></i></span>'; }
  function seg(items, cur, attr) { return '<span class="pr-seg">' + items.map(function (o) { return '<button type="button" class="pr-segb' + (cur === o[0] ? ' pr-on' : '') + '" ' + attr + '="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</span>'; }

  function skillRow(g, st) {
    var badge = g.habit ? 'Habit' : g.active ? 'Active' : 'Queued', f = -1, left = '', right = '';
    var perTxt = g.subs.length ? hh(g.perH) + ' this year' : '';
    var sess = function (n) { return n + (n === 1 ? ' session' : ' sessions') + ' this month'; };
    if (g.habit) { left = perTxt; right = sess(g.monN); }
    else if (g.val) { f = g.val.f; left = valTxt(g.val); right = perTxt; }
    else if (g.need) { f = g.stageH / g.need; left = r1(g.stageH) + ' / ' + g.need + ' h'; right = g.active ? sess(g.monN) : '~' + Math.ceil(g.left) + 'h to go'; }
    else { left = perTxt; }
    var mt = left || right ? '<span class="pr-mt">' + (left ? '<span class="pr-mtl">' + esc(left) + '</span>' : '') + (right ? '<span class="pr-mtr">' + esc(right) + '</span>' : '') + '</span>' : '';
    return '<button type="button" class="pr-sk' + (st.sel === g.key ? ' pr-sel' : '') + (g.active || g.habit ? '' : ' pr-q') + '" data-open="' + esc(g.key) + '">' +
      '<span class="pr-skh"><span class="pr-ic">' + esc(g.icon) + '</span><span class="pr-nm" dir="auto">' + esc(g.label) + '</span><span class="pr-badge' + (g.active ? ' pr-on' : '') + '">' + badge + '</span>' + (f >= 0 ? '<span class="pr-pc">' + Math.round(Math.min(1, f) * 100) + '%</span>' : '') + '</span>' +
      (f >= 0 ? bar(f) : '') + (g.now && !g.val ? '<span class="pr-nw" dir="auto">' + esc(g.now) + '</span>' : '') + mt + '</button>';
  }

  function layout(M, opts) {
    var nuOne = opts.p4 === 'B' ? null : (M.queued[0] || M.nu[0] || null);
    var qRows = opts.p4 === 'B' ? [] : M.queued.filter(function (g) { return g !== nuOne; });
    return { nuOne: nuOne, qRows: qRows };
  }
  function skills(M, st, opts, L) {
    var main = M.act.concat(M.habits);
    var h = '<div class="pr-sl">Active</div>' + main.map(function (g) { return skillRow(g, st); }).join('') + (L.qRows.length ? '<div class="pr-sl">Queued</div>' + L.qRows.map(function (g) { return skillRow(g, st); }).join('') : '');
    return '<section class="pr-sec pr-sks pr-v-sk">' + sh('Skills &amp; habits', '') + h + '</section>';
  }
  function weeksOf(Y) { var j1 = dt(Y + '-01-01'), s0 = new Date(j1); s0.setDate(s0.getDate() - s0.getDay()); var out = []; for (var c = new Date(s0); c.getFullYear() <= Y && out.length < 54; c.setDate(c.getDate() + 7)) out.push(new Date(c)); return out; }
  function strip(M, st, opts) {
    var Y = +M.Y, weeks = weeksOf(Y), N = weeks.length;
    if (opts.p3 === 'B') {
      var subs = SUBJ.filter(function (s) { return M.S.some(function (x) { return x.s === s && x.d.slice(0, 4) === M.Y; }); });
      var tot = 0, rows = '', mon = '<span class="pr-srl"></span>', lastM = -1;
      weeks.forEach(function (w0) { var th = new Date(w0); th.setDate(th.getDate() + 3); var m = th.getFullYear() === Y ? th.getMonth() : (th.getFullYear() < Y ? 0 : 11); mon += '<span class="pr-srm">' + (m !== lastM ? MN[m] : '') + '</span>'; lastM = m; });
      mon += '<span class="pr-srt"></span>';
      subs.forEach(function (s) {
        var wk = weeks.map(function () { return 0; }), t = 0;
        M.S.forEach(function (x) { if (x.s !== s || x.d.slice(0, 4) !== M.Y) return; var i = Math.floor((dt(x.d) - weeks[0]) / 6048e5); if (i >= 0 && i < N) { wk[i] += x.h; t += x.h; } });
        tot += t;
        rows += '<span class="pr-srl" dir="auto" title="' + esc(s) + '">' + SICON[s] + '<span class="pr-srn"> ' + esc(s) + '</span></span>' + wk.map(function (v, i) {
          var k = ymd(weeks[i]), fut = k > M.T, lv = v <= 0 ? -1 : v <= 0.5 ? 0 : v <= 1 ? 1 : v <= 2 ? 2 : v <= 4 ? 3 : 4;
          return '<i class="pr-src' + (fut ? ' pr-f' : '') + '"' + (lv >= 0 ? ' style="background:' + HEAT[lv] + '"' : '') + ' title="' + esc(s) + ' · week of ' + dm(k) + (v ? ' · ' + hm(v) : '') + '"></i>';
        }).join('') + '<span class="pr-srt">' + hh(t) + '</span>';
      });
      return '<section class="pr-sec pr-yr pr-yrB pr-v-sk">' + sh('Progress · ' + M.Y, hh(tot)) +
        '<div class="pr-srows" style="--pr-n:' + N + '">' + mon + rows + '</div>' +
        (subs.length ? '' : '<div class="pr-em">Nothing logged this year.</div>') + '</section>';
    }
    var f = st.strip, by = {}, tot2 = 0;
    M.S.forEach(function (s) { if (s.d.slice(0, 4) !== M.Y) return; if (f !== 'all' && s.s !== f) return; by[s.d] = (by[s.d] || 0) + s.h; tot2 += s.h; });
    var cols = '', mons = '', lm = -1;
    weeks.forEach(function (w0, w) {
      var col = '';
      for (var r = 0; r < 7; r++) {
        var d = new Date(w0); d.setDate(d.getDate() + r); var k = ymd(d), v = by[k] || 0, inY = d.getFullYear() === Y;
        var cls = !inY ? ' pr-x' : k > M.T ? ' pr-f' : '';
        var lv = v <= 0 ? -1 : v <= 0.25 ? 0 : v <= 0.5 ? 1 : v <= 1 ? 2 : v <= 3 ? 3 : 4;
        col += '<i class="pr-cell' + cls + (k === M.T ? ' pr-t' : '') + '"' + (lv >= 0 && inY ? ' style="background:' + HEAT[lv] + '"' : '') + (inY ? ' title="' + dm(k) + (v ? ' · ' + hm(v) : '') + '"' : '') + ' data-d="' + k + '"></i>';
        if (inY && d.getMonth() !== lm && (r === 0 || (lm < 0 && r === 6))) { lm = d.getMonth(); mons += '<span class="pr-mon" style="grid-column:' + (w + 1) + '">' + MN[lm] + '</span>'; }
      }
      cols += '<span class="pr-wk">' + col + '</span>';
    });
    var subjects = SUBJ.filter(function (s) { return M.S.some(function (x) { return x.s === s && x.d.slice(0, 4) === M.Y; }); });
    var items = [['all', 'All skills']].concat(subjects.map(function (s) { return [s, SICON[s] + ' ' + s]; }));
    return '<section class="pr-sec pr-yr pr-yrA pr-v-sk">' + sh('Progress · ' + M.Y, hh(tot2), dd('strip', f === 'all' ? 'All skills' : f, items, f, st)) +
      '<div class="pr-mons">' + mons + '</div><div class="pr-grid">' + cols + '</div>' +
      '<div class="pr-lg"><span>Less</span>' + HEAT.map(function (c) { return '<i class="pr-lgc" style="background:' + c + '"></i>'; }).join('') + '<span>More</span></div></section>';
  }

  var RT = [['nu', 'Next'], ['wins', 'Wins'], ['rec', 'Recent']];
  function rtSeg(st) { return seg(RT, st.rt, 'data-rt'); }
  function rtCls(st, k) { return ' pr-rtp' + (st.rt === k ? '' : ' pr-off'); }
  function nuMeta(g) { return joinp([g.stageTxt, g.left ? '~' + Math.ceil(g.left) + 'h' : '']); }
  function nextUp(M, st, opts, L) {
    var list = M.nu;
    if (opts.p4 !== 'B') {
      var g = L.nuOne; if (!g) return '<section class="pr-sec pr-nu1' + rtCls(st, 'nu') + '">' + sh('Next up', '', rtSeg(st)) + '<div class="pr-em">Nothing queued.</div></section>';
      var m1 = nuMeta(g);
      return '<section class="pr-sec pr-nu1' + rtCls(st, 'nu') + '">' + sh('Next up', '', rtSeg(st)) + '<button type="button" class="pr-nl" data-open="' + esc(g.key) + '"><span class="pr-ic">' + esc(g.icon) + '</span><span class="pr-nlt"><span class="pr-nlname" dir="auto">' + esc(g.name) + '</span>' + (m1 ? '<span class="pr-nlmeta" dir="auto">' + esc(m1) + '</span>' : '') + '</span></button></section>';
    }
    if (!list.length) return '<section class="pr-sec pr-nuB' + rtCls(st, 'nu') + '">' + sh('Next up', '', rtSeg(st)) + '<div class="pr-em">Nothing queued.</div></section>';
    var star = list.filter(function (x) { return x.fav; }), rest = list.filter(function (x) { return !x.fav; }), by = {}, ks = [];
    rest.forEach(function (x) { if (!by[x.topic]) { by[x.topic] = []; ks.push(x.topic); } by[x.topic].push(x); });
    var row = function (x) {
      var op = !!st.nx[x.key], m = nuMeta(x);
      var h = '<div class="pr-nr' + (st.sel === x.key ? ' pr-sel' : '') + '"><button type="button" class="pr-cvb" data-nx="' + esc(x.key) + '" aria-expanded="' + op + '" aria-label="Steps">' + (op ? '▾' : '▸') + '</button>' +
        '<button type="button" class="pr-nn" data-open="' + esc(x.key) + '"><span class="pr-ic">' + esc(x.icon) + '</span><span class="pr-nlt"><span class="pr-nlname" dir="auto">' + esc(x.name) + '</span>' + (m ? '<span class="pr-nlmeta" dir="auto">' + esc(m) + '</span>' : '') + '</span></button>' +
        '<button type="button" class="pr-star' + (x.fav ? ' pr-on' : '') + '" data-fav="' + esc(x.curG.id) + '" aria-label="' + (x.fav ? 'Unstar' : 'Star') + '">' + (x.fav ? '★' : '☆') + '</button></div>';
      if (op && x.steps.length) h += '<div class="pr-nsteps">' + x.steps.map(function (z) { var tag = joinp([z.done ? 'done' : z === x.cur ? 'next' : '', z.h && !z.done ? z.h + 'h' : '']); return '<div class="pr-ns' + (z.done ? ' pr-done' : z === x.cur ? ' pr-next' : '') + '"><i class="pr-nsd"></i><span class="pr-nst" dir="auto">' + esc(z.label) + '</span>' + (tag ? '<em class="pr-nsm">' + tag + '</em>' : '') + '</div>'; }).join('') + '</div>';
      return h;
    };
    var shown = 0, max = st.narrow ? 6 : 8, out = '';
    var add = function (head, arr) { var part = ''; arr.forEach(function (x) { if (!st.nuAll && shown >= max) return; shown++; part += row(x); }); if (part) out += '<div class="pr-tg"><span>' + head + '</span></div>' + part; };
    add('★ Starred', star);
    ks.sort(function (a, b) { return ti(a) - ti(b); }).forEach(function (t) { add((TOPI[t] || '▫️') + ' ' + esc(t), by[t]); });
    if (!st.nuAll && list.length > max) out += '<button type="button" class="pr-more" data-more="nu">Show all ' + list.length + '</button>';
    return '<section class="pr-sec pr-nuB' + rtCls(st, 'nu') + '">' + sh('Next up', '', rtSeg(st)) + out + '</section>';
  }
  function wins(M, st) {
    var w = st.wy === 'all' ? M.wins : M.wins.filter(function (a) { return String(a.year) === M.Y; });
    var ys = [], by = {}; w.forEach(function (a) { var y = yKey(a); if (!by[y]) { by[y] = []; ys.push(y); } by[y].push(a); }); ys.sort(ySort);
    var row = function (a) { var m = a.h ? a.h + 'h' : (ASHORT[areaOfCat(a.cat, a.name)] || String(a.cat || '').replace(/^\S+\s/, '')); return '<div class="pr-wn"><span class="pr-ic">' + esc(a.icon || String(a.cat).split(' ')[0]) + '</span><span class="pr-wnt" dir="auto">' + esc(a.name) + '</span>' + (m ? '<em class="pr-wnm">' + esc(m) + '</em>' : '') + '</div>'; };
    var body = st.wy === 'all' ? ys.map(function (y) { return '<div class="pr-tg"><span>' + y + '</span></div>' + by[y].map(row).join(''); }).join('') : w.map(row).join('');
    return '<section class="pr-sec pr-wins' + rtCls(st, 'wins') + '">' + sh('Wins', '', dd('wy', st.wy === 'all' ? 'All years' : M.Y, [[M.Y, M.Y], ['all', 'All years']], st.wy === 'all' ? 'all' : M.Y, st) + rtSeg(st)) + (body || '<div class="pr-em">No wins yet this year.</div>') + '</section>';
  }
  function sessRow(s) { var n = s.n && !DEFAULT_NOTES[String(s.n).trim()] ? s.n : ''; return '<div class="pr-ss"><div class="pr-ssb"><b class="pr-ssh">' + dm(s.d) + ' · ' + esc(s.s) + '</b>' + (n ? '<span class="pr-ssn" dir="auto">' + esc(n) + '</span>' : '') + '</div><em class="pr-ssm">' + hm(s.h) + '</em></div>'; }
  function recent(M, st) { return '<section class="pr-sec pr-rec' + rtCls(st, 'rec') + '">' + sh('Recent', '', rtSeg(st)) + (M.recent.slice(0, 6).map(sessRow).join('') || '<div class="pr-em">Nothing logged yet.</div>') + '</section>'; }

  function minutesOf(each) { var m = 0; String(each || '').replace(/(\d+)\s*(?:min|m\b|דק)/gi, function (x, n) { m += +n; }); return m > 0 && m <= 240 ? m : 20; }
  function goalById(D, id) { return (D.goals || []).filter(function (g) { return g.id === id; })[0] || null; }
  function songsOf(g, D, st) {
    var plans = D.plans || {}, out = '';
    (g.steps || []).forEach(function (z) {
      var pl = z.id && plans[z.id]; if (!pl || !pl.songs) return;
      var gz = goalById(D, z.id), ov = st.song[z.id], cur = ov ? ov.v : (gz && gz.now) || '';
      out += pl.songs.map(function (s) {
        if (s.known) return '<div class="pr-sg pr-dn"><span class="pr-ic">✓</span><span dir="auto">' + esc(s.name) + '</span></div>';
        var on = cur === s.name;
        return '<button type="button" class="pr-sg' + (on ? ' pr-on' : '') + '" data-song="' + esc(z.id) + '|' + esc(s.name) + '"><span class="pr-ic">' + (on ? '●' : '○') + '</span><span dir="auto">' + esc(s.name) + '</span>' + (on ? '<em class="pr-sgm">now</em>' : '') + '</button>';
      }).join('');
    });
    return out;
  }

  function week12(M, subs) {
    var out = []; for (var i = 11; i >= 0; i--) { var to = addDays(M.T, -7 * i), from = addDays(to, -6), h = 0; M.S.forEach(function (s) { if (subs.indexOf(s.s) >= 0 && s.d >= from && s.d <= to) h += s.h; }); out.push({ from: from, to: to, h: h, t: i === 0 }); }
    return out;
  }

  function chart12(g, M) {
    if (!g.subs || !g.subs.length) return '';
    var wk = week12(M, g.subs), mx = Math.max.apply(null, wk.map(function (w) { return w.h; }).concat([0.25])), tot = wk.reduce(function (a, w) { return a + w.h; }, 0);
    return '<div class="pr-c12"><div class="pr-c12h"><span class="pr-kl">Last 12 weeks</span><span class="pr-c12t">' + hm(tot) + '</span></div>' +
      '<div class="pr-c12b" role="img" aria-label="Minutes per week, last 12 weeks">' + wk.map(function (w) {
        var p = w.h > 0 ? Math.max(8, Math.round(w.h / mx * 100)) : 0;
        return '<span class="pr-c12c' + (w.t ? ' pr-t' : '') + '" data-d="' + w.to + '" title="' + dm(w.from) + ' – ' + dm(w.to) + (w.h ? ' · ' + hm(w.h) : '') + '"><i class="pr-c12i' + (p ? '' : ' pr-z') + '"' + (p ? ' style="height:' + p + '%"' : '') + '></i></span>';
      }).join('') + '</div><div class="pr-c12x"><span class="pr-kl">' + dm(wk[0].from) + '</span><span class="pr-kl">Now</span></div></div>';
  }

  function stepper(g) {
    if (!g.steps || g.steps.length < 2) return '';
    return '<ol class="pr-stp" aria-label="Stages">' + g.steps.map(function (z, i) {
      var now = z === g.cur;
      return '<li class="pr-stpi' + (z.done ? ' pr-got' : '') + (now ? ' pr-now' : '') + '"' + (now ? ' aria-current="step"' : '') + '><span class="pr-stpd">' + (z.done ? '✓' : i + 1) + '</span><span class="pr-stpl" dir="auto">' + esc(z.label) + '</span></li>';
    }).join('') + '</ol>';
  }
  function detNum(g, M) { return g.habit ? { f: -1, t: hh(g.yearH), l: 'This year' } : goalNum(g, M); }
  function detPlan(g, M, D, st, c, P, done, each) {
    var plan = '';
    if (g.steps && g.steps.length > 1) {
      plan += '<div class="pr-lad">' + g.steps.map(function (z, i) {
        var now = z === g.cur, em = z.done ? (z.year || 'done') : now ? (g.need ? r1(g.stageH) + ' / ' + z.h + 'h' : 'now') : (z.h ? z.h + 'h' : '');
        return '<div class="pr-lst' + (z.done ? ' pr-got' : '') + (now ? ' pr-now' : '') + '"><span class="pr-dot">' + (z.done ? '✓' : i + 1) + '</span><span class="pr-lstn" dir="auto">' + esc(z.label) + '</span>' + (em ? '<em class="pr-lstm">' + em + '</em>' : '') + '</div>';
      }).join('') + '</div>';
    }
    if (done) plan += '<div class="pr-kv"><b class="pr-kvk">Done when</b><span dir="auto">' + esc(done) + '</span></div>';
    if (each) plan += '<div class="pr-kv"><b class="pr-kvk">Each day</b><span dir="auto">' + esc(each) + '</span></div>';
    if (g.left && !st.calm) plan += '<div class="pr-kv"><b class="pr-kvk">Pace</b><span class="pr-tr"><span>🐢 20 min/day · ~' + Math.ceil(g.left * 3) + ' days</span><span>🚀 3h/day · ~' + Math.max(1, Math.ceil(g.left / 3)) + ' days</span></span></div>';
    var path = (c.path && c.path.length ? c.path : P.path) || [];
    if (path.length) plan += '<ol class="pr-path">' + path.map(function (p) { var u = safeUrl(p.url); return '<li class="pr-pli"><span dir="auto">' + (u ? '<a class="pr-a" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(p.t) + ' ↗</a>' : esc(p.t)) + '</span>' + (p.when && !st.calm ? '<em class="pr-plw">' + esc(p.when) + '</em>' : '') + '</li>'; }).join('') + '</ol>';
    if (!plan) plan = '<div class="pr-em">No plan in Notion yet.</div>';
    if (!g.habit && /^[0-9a-f]{32}$/i.test(g.pid)) plan += '<a class="pr-a pr-notion" href="https://www.notion.so/' + g.pid + '" target="_blank" rel="noopener">Open in Notion ↗</a>';
    return plan;
  }
  function detLog(g, M, each, mine) {
    var h = '';
    if (g.subs.length) {
      var m = minutesOf(each), td = M.today[g.subs[0]] || 0;
      h += '<div class="pr-td"><span class="pr-tdk">Today</span>' + (each ? '<span class="pr-tdn" dir="auto">' + esc(each) + '</span>' : '<span class="pr-tdn"></span>') + (td ? '<span class="pr-tdok">✓ ' + hm(td) + '</span>' : '<button type="button" class="pr-ql" data-quick="' + m + '|' + esc(g.subs[0]) + '">＋ ' + m + ' min</button>') + '</div>';
    }
    return h + (mine.map(sessRow).join('') || '<div class="pr-em">' + (g.subs.length ? 'Nothing logged yet.' : 'No time tracking for this goal.') + '</div>');
  }
  var DSUB = { plan: ['🗺️', 'Plan'], songs: ['🎵', 'Songs'], log: ['🕒', 'Sessions'] };
  function detail(g, M, D, st) {
    var plans = D.plans || {}, c = (g.cur && plans[g.cur.id]) || {}, P = plans[g.pid] || {};
    var each = c.each || P.each || '', done = c.short || c.done || P.short || P.done || '';
    var songs = songsOf(g, D, st), sub = st.dsub === 'songs' && !songs ? null : (DSUB[st.dsub] ? st.dsub : null);
    var mine = M.recent.filter(function (s) { return g.subs.indexOf(s.s) >= 0; }).slice(0, 5);
    var grab = st.calm ? '<div class="pr-grab" aria-hidden="true"><i class="pr-grabi"></i></div>' : '';
    var wrap = function (inner, cls) { return '<div class="pr-det' + cls + '" role="region" aria-label="' + esc(g.label) + '">' + grab + inner + '</div>'; };
    if (sub) {
      var body = sub === 'plan' ? detPlan(g, M, D, st, c, P, done, each) : sub === 'songs' ? '<div class="pr-songs">' + songs + '</div>' : detLog(g, M, each, mine);
      return wrap('<div class="pr-dhd"><button type="button" class="pr-back" data-dback aria-label="Back to ' + esc(g.name) + '">‹ <span dir="auto">' + esc(g.name) + '</span></button></div>' +
        '<h3 class="pr-h3 pr-dsubt"><span class="pr-ic">' + DSUB[sub][0] + '</span>' + DSUB[sub][1] + '</h3><div class="pr-dsub" data-dsubv="' + sub + '">' + body + '</div>', ' pr-det-sub');
    }
    var sid = !g.active && !g.habit && g.curG ? g.curG.id : null, sst = sid && st.started[sid], n = detNum(g, M);
    var act = (g.subs.length ? '<button type="button" class="pr-btn" data-log="' + esc(g.subs[0]) + '">Log session</button>' : '') +
      (sid ? '<button type="button" class="pr-btn2" data-start="' + esc(sid) + '"' + (sst ? ' disabled' : '') + '>' + (sst ? (sst.ok ? 'Started ✓' : 'Starting…') : '▶ Start') + '</button>' : '') +
      (sid ? '<button type="button" class="pr-btn2 pr-star pr-dpk' + (g.fav ? ' pr-on' : '') + '" data-fav="' + esc(sid) + '" aria-pressed="' + !!g.fav + '" aria-label="' + (g.fav ? 'Take off next quarter' : 'Add to next quarter') + '" title="' + (g.fav ? 'In next quarter' : 'Add to next quarter') + '">' + (g.fav ? '\u2605' : '\u2606') + '</button>' : '');
    var cur = ''; (g.steps || []).forEach(function (z) { if (cur || !z.id || !plans[z.id] || !plans[z.id].songs) return; var ov = st.song[z.id], gz = goalById(D, z.id); cur = ov ? ov.v : (gz && gz.now) || ''; });
    var rowMeta = { plan: '', songs: cur, log: g.last ? dm(g.last) : '' };
    var rows = ['plan'].concat(songs ? ['songs'] : []).concat(['log']).map(function (k) {
      return '<button type="button" class="pr-drow" data-dsub="' + k + '"><span class="pr-dri">' + DSUB[k][0] + '</span><span class="pr-drl">' + DSUB[k][1] + '</span>' + (rowMeta[k] ? '<span class="pr-drm" dir="auto">' + esc(rowMeta[k]) + '</span>' : '') + '<span class="pr-drc" aria-hidden="true">›</span></button>';
    }).join('');
    return wrap('<div class="pr-dhd"><button type="button" class="pr-back" data-close aria-label="Back">‹ Back</button></div>' +
      '<div class="pr-dtop"><h3 class="pr-h3"><span class="pr-ic">' + esc(g.icon) + '</span><span dir="auto">' + esc(g.name) + '</span></h3>' + (g.stageTxt ? '<span class="pr-dstage" dir="auto">' + esc(g.stageTxt) + '</span>' : '') + '</div>' +
      '<div class="pr-dhero">' + (n.t ? '<span class="pr-dhv"><b class="pr-dhn">' + esc(n.t) + '</b>' + (n.l ? '<span class="pr-kl">' + esc(n.l) + '</span>' : '') + '</span>' : '<span class="pr-dhv"></span>') + (act ? '<span class="pr-dact">' + act + '</span>' : '') + '</div>' +
      (n.f >= 0 ? bar(n.f) : '') + stepper(g) + chart12(g, M) + '<div class="pr-drows">' + rows + '</div>', ' pr-det-main');
  }

  var ASHORT = {}; AREAS.forEach(function (a) { ASHORT[a[0]] = a[1]; });
  var SAREA = { 'Ukulele': 'Play', 'Stretching': 'Inner', 'Cooking': 'Play', 'French': 'Mind', 'Birdwatching': 'Experiences' };
  function areaOfCat(c, name) { var nm = String(name || '').trim(); if (NAME_AREA[nm]) return NAME_AREA[nm]; var n = String(c || '').replace(/^\S+\s+/, '').trim(); return AREA_ALIAS[n] || null; }

  function areaMap(M) {
    var map = Object.assign({}, SAREA), set = {};
    M.groups.slice().sort(function (a, b) { return b.active - a.active; }).forEach(function (g) {
      if (TOPO.indexOf(g.topic) < 0) return;
      g.subs.forEach(function (s) { if (!set[s]) { map[s] = g.topic; set[s] = 1; } });
    });
    return map;
  }
  function areasOf(M, D) {
    var map = areaMap(M), t = {}, w = {};
    TOPO.forEach(function (a) { t[a] = 0; w[a] = 0; });
    M.S.forEach(function (s) { if (s.d.slice(0, 4) !== M.Y) return; var a = map[s.s]; if (a) t[a] += s.h; });
    var wy = {}; TOPO.forEach(function (a) { wy[a] = 0; });
    (D.ach || []).forEach(function (a) { var k = areaOfCat(a.cat, a.name); if (k) { w[k]++; if (String(a.year) === M.Y) wy[k]++; } });
    return TOPO.map(function (a) { return { k: a, n: ASHORT[a], i: TOPI[a], t: t[a], w: w[a], wy: wy[a] }; });
  }
  function aVal(a, m) { return m === 'wins' ? a.w : a.t; }
  function aTxt(a, m) { if (m === 'wins') return String(a.w); return a.t ? (a.t >= 10 ? Math.round(a.t) : r1(a.t)) + ' h' : '0'; }
  function aMax(A, m) { return Math.max.apply(null, A.map(function (a) { return aVal(a, m); }).concat([m === 'wins' ? 1 : 0.5])); }

  function aRadar(A, m, W) {
    W = W || 370; var H = 210, cx = W / 2, cy = 110, R = W < 340 ? 60 : 68, n = A.length, mx = aMax(A, m), out = '';
    var pt = function (i, r) { var an = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + r * Math.cos(an), cy + r * Math.sin(an)]; };
    var poly = function (f) { return A.map(function (a, i) { var p = pt(i, f(a)); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };
    [0.25, 0.5, 0.75, 1].forEach(function (f) { out += '<polygon class="pr-rdg" points="' + poly(function () { return R * f; }) + '"></polygon>'; });
    A.forEach(function (a, i) { var p = pt(i, R); out += '<line class="pr-rdx" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"></line>'; });
    out += '<polygon class="pr-rdf" points="' + poly(function (a) { return R * aVal(a, m) / mx; }) + '"></polygon>';
    A.forEach(function (a, i) { var v = aVal(a, m); if (v > 0) { var p = pt(i, R * v / mx); out += '<circle class="pr-rdd" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3"></circle>'; } });
    A.forEach(function (a, i) {
      var p = pt(i, R + 12), x = p[0], y = p[1], dx = x - cx, anc = dx > 6 ? 'start' : dx < -6 ? 'end' : 'middle';
      var y1 = y - cy < -R * 0.6 ? y - 18 : y - cy > R * 0.4 ? y + 8 : y - 3;
      out += '<text class="pr-rdl' + (aVal(a, m) ? '' : ' pr-z') + '" x="' + x.toFixed(1) + '" y="' + y1.toFixed(1) + '" text-anchor="' + anc + '" data-area="' + esc(a.k) + '">' +
        '<tspan class="pr-rdn">' + a.i + ' ' + esc(a.n) + '</tspan><tspan class="pr-rdv" x="' + x.toFixed(1) + '" dy="15">' + aTxt(a, m) + '</tspan></text>';
    });
    return '<div class="pr-arc pr-arA"><svg class="pr-arsvg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (m === 'wins' ? 'Wins per area' : 'Hours this year per area') + '">' + out + '</svg></div>';
  }

  function aBars(A, m) {
    var mx = aMax(A, m), S = A.slice().sort(function (a, b) { return aVal(b, m) - aVal(a, m) || TOPO.indexOf(a.k) - TOPO.indexOf(b.k); });
    return '<div class="pr-arc pr-arB" role="img" aria-label="' + (m === 'wins' ? 'Wins per area' : 'Hours this year per area') + '">' + S.map(function (a) {
      var v = aVal(a, m), p = v > 0 ? Math.max(3, Math.round(v / mx * 100)) : 0;
      return '<div class="pr-abr' + (v ? '' : ' pr-z') + '" data-area="' + esc(a.k) + '"><span class="pr-abn"><span class="pr-abi">' + a.i + '</span>' + esc(a.n) + '</span><span class="pr-abt">' + (p ? '<i class="pr-abf" style="width:' + p + '%"></i>' : '') + '</span><span class="pr-abv">' + aTxt(a, m) + '</span></div>';
    }).join('') + '</div>';
  }

  var DCOL = ['#1d5fd6', '#3f7be3', '#6696ec', '#8fb3f0', '#b3cbf4', '#d3e1f8', '#e6eefb'];
  function aDonut(A, m) {
    var tot = A.reduce(function (s, a) { return s + aVal(a, m); }, 0), S = A.slice().sort(function (a, b) { return aVal(b, m) - aVal(a, m) || TOPO.indexOf(a.k) - TOPO.indexOf(b.k); });
    var r = 46, C = 2 * Math.PI * r, off = 0, segs = '<circle class="pr-dnt" cx="60" cy="60" r="' + r + '"></circle>', col = {};
    S.forEach(function (a, i) {
      var v = aVal(a, m); col[a.k] = v > 0 ? DCOL[i] : ''; if (!v || !tot) return;
      var L = C * v / tot, gap = S.filter(function (x) { return aVal(x, m) > 0; }).length > 1 ? 1.5 : 0;
      segs += '<circle class="pr-dns" cx="60" cy="60" r="' + r + '" stroke="' + DCOL[i] + '" stroke-dasharray="' + Math.max(0.5, L - gap).toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '" transform="rotate(-90 60 60)" data-area="' + esc(a.k) + '"></circle>';
      off += L;
    });
    var ctr = m === 'wins' ? String(tot) : hh(tot);
    return '<div class="pr-arc pr-arC"><span class="pr-dnw"><svg class="pr-dn" viewBox="0 0 120 120" role="img" aria-label="' + (m === 'wins' ? 'Wins per area' : 'Hours this year per area') + '">' + segs + '</svg><span class="pr-dnc"><b class="pr-dnv">' + ctr + '</b><span class="pr-kl">' + (m === 'wins' ? 'Wins' : 'This year') + '</span></span></span>' +
      '<span class="pr-dlg2">' + S.map(function (a) { var v = aVal(a, m); return '<span class="pr-dli' + (v ? '' : ' pr-z') + '" data-area="' + esc(a.k) + '"><i class="pr-dld"' + (col[a.k] ? ' style="background:' + col[a.k] + '"' : '') + '></i><span class="pr-dln">' + a.i + ' ' + esc(a.n) + '</span><span class="pr-dlv">' + aTxt(a, m) + '</span></span>'; }).join('') + '</span></div>';
  }

  function aVs(A) {
    var mt = aMax(A, 'time'), mw = aMax(A, 'wins');
    var cell = function (a, m, mx) { var v = aVal(a, m), p = v > 0 ? Math.max(4, Math.round(v / mx * 100)) : 0; return '<span class="pr-avc pr-av-' + m + (v ? '' : ' pr-z') + '"><span class="pr-abt">' + (p ? '<i class="pr-abf" style="width:' + p + '%"></i>' : '') + '</span><span class="pr-abv">' + aTxt(a, m) + '</span></span>'; };
    return '<div class="pr-arc pr-arD" role="img" aria-label="Hours this year and wins per area"><div class="pr-avr pr-avh"><span></span><span class="pr-kl">Hours this year</span><span class="pr-kl">Wins</span></div>' + A.map(function (a) {
      return '<div class="pr-avr" data-area="' + esc(a.k) + '"><span class="pr-abn"><span class="pr-abi">' + a.i + '</span>' + esc(a.n) + '</span>' + cell(a, 'time', mt) + cell(a, 'wins', mw) + '</div>';
    }).join('') + '</div>';
  }

  var AE = 'A', AL = 'B', HM = 'time';

  function hBase(a) { return HM === 'wins' ? a.w - a.wy : a.w; }
  function hPush(a) { return HM === 'wins' ? a.wy : a.t; }
  function hPushTxt(a) { return HM === 'wins' ? '+' + a.wy : '+' + aTxt(a, 'time'); }
  function hMaxB(A) { return Math.max.apply(null, A.map(hBase).concat([1])); }
  function hMaxP(A) { return Math.max.apply(null, A.map(hPush).concat([HM === 'wins' ? 1 : 0.5])); }
  function aRadar2(A, W) { return AE === 'B' ? aHeadGhost(A, W) : AE === 'C' ? aHeadBars(A) : AE === 'D' ? aHeadRose(A, W) : aHeadArrows(A, W); }
  function aHeadLeg() { return '<span class="pr-r2lg"><span class="pr-r2i"><i class="pr-r2d pr-r2w"></i>' + (HM === 'wins' ? 'Wins before ' + (+YR - 0) : 'Today · all wins') + '</span><span class="pr-r2i"><i class="pr-r2d pr-r2t"></i>' + (HM === 'wins' ? 'New wins ' + YR : 'Hours ' + YR) + '</span></span>'; }
  var YR = '';
  function radarBase(A, W, H, R, cy) {
    var cx = W / 2, n = A.length;
    var pt = function (i, r) { var an = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + r * Math.cos(an), cy + r * Math.sin(an)]; };
    var poly = function (f) { return A.map(function (a, i) { var p = pt(i, f(a)); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };
    var grid = '';
    [0.5, 1].forEach(function (f) { grid += '<polygon class="pr-rdg" points="' + poly(function () { return R * f; }) + '"></polygon>'; });
    A.forEach(function (a, i) { var p = pt(i, R); grid += '<line class="pr-rdx" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"></line>'; });
    var labels = function (val) {
      return A.map(function (a, i) {
        var p = pt(i, R + 13), x = p[0], y = p[1], dx = x - cx, anc = dx > 6 ? 'start' : dx < -6 ? 'end' : 'middle', two = !!val(a);
        var y1 = y - cy < -R * 0.6 ? y - (two ? 17 : 4) : y - cy > R * 0.4 ? y + 9 : y + (two ? -3 : 4);
        return '<text class="pr-rdl' + (hBase(a) || hPush(a) ? '' : ' pr-z') + '" x="' + x.toFixed(1) + '" y="' + y1.toFixed(1) + '" text-anchor="' + anc + '" data-area="' + esc(a.k) + '"><tspan class="pr-rdn">' + a.i + ' ' + esc(a.n) + '</tspan><tspan x="' + x.toFixed(1) + '" dy="15">' + val(a) + '</tspan></text>';
      }).join('');
    };
    return { pt: pt, poly: poly, grid: grid, labels: labels, cx: cx };
  }
  function headVal(a) {
    var p = hPush(a);
    if (AL === 'A') return '';
    if (AL === 'B') return p ? '<tspan class="pr-rdv pr-rdvt">' + hPushTxt(a) + '</tspan>' : '';
    return '<tspan class="pr-rdv pr-rdvw">' + hBase(a) + '</tspan>' + (p ? '<tspan class="pr-rdv pr-rdsep">  </tspan><tspan class="pr-rdv pr-rdvt">' + hPushTxt(a) + '</tspan>' : '');
  }
  function svgWrap(W, H, body, cls) { return '<div class="pr-arc pr-arA pr-arE ' + (cls || '') + '"><svg class="pr-arsvg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Where I am today (wins) and where I am heading (hours this year)">' + body + '</svg>' + aHeadLeg() + '</div>'; }

  function aHeadArrows(A, W) {
    W = W || 370; var H = 236, R = 74, cy = 124, b = radarBase(A, W, H, R, cy), mw = hMaxB(A), mt = hMaxP(A);
    var base = function (a) { return R * 0.62 * hBase(a) / mw; }, tip = function (a) { return base(a) + R * 0.38 * hPush(a) / mt; };
    var out = '<defs><marker id="pr-ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#e8780a"></path></marker></defs>' + b.grid;
    out += '<polygon class="pr-rdf pr-rdw" points="' + b.poly(base) + '"></polygon>';
    A.forEach(function (a, i) { if (!hPush(a)) return; var p0 = b.pt(i, base(a)), p1 = b.pt(i, tip(a)); out += '<line class="pr-rdgo" x1="' + p0[0].toFixed(1) + '" y1="' + p0[1].toFixed(1) + '" x2="' + p1[0].toFixed(1) + '" y2="' + p1[1].toFixed(1) + '" marker-end="url(#pr-ah)"></line>'; });
    return svgWrap(W, H, out + b.labels(headVal), 'pr-aeA');
  }

  function aHeadGhost(A, W) {
    W = W || 370; var H = 236, R = 74, cy = 124, b = radarBase(A, W, H, R, cy), mw = hMaxB(A), mt = hMaxP(A);
    var base = function (a) { return R * 0.62 * hBase(a) / mw; }, tip = function (a) { return base(a) + R * 0.38 * hPush(a) / mt; };
    var out = b.grid + '<polygon class="pr-rdf pr-rdgh" points="' + b.poly(tip) + '"></polygon><polygon class="pr-rdf pr-rdw" points="' + b.poly(base) + '"></polygon>';
    return svgWrap(W, H, out + b.labels(headVal), 'pr-aeB');
  }

  function aHeadBars(A) {
    var mw = hMaxB(A), mt = hMaxP(A), S = A.slice().sort(function (x, y) { return (hPush(y) - hPush(x)) || (hBase(y) - hBase(x)); });
    return '<div class="pr-arc pr-arE pr-aeC">' + S.map(function (a) {
      var bw = hBase(a) ? Math.max(3, hBase(a) / mw * 58) : 0, tw = hPush(a) ? Math.max(3, hPush(a) / mt * 42) : 0;
      return '<div class="pr-ahr' + (a.w || a.t ? '' : ' pr-z') + '" data-area="' + esc(a.k) + '"><span class="pr-abn"><span class="pr-abi">' + a.i + '</span>' + esc(a.n) + '</span><span class="pr-aht">' +
        (bw ? '<i class="pr-ahw" style="width:' + bw.toFixed(1) + '%"></i>' : '') + (tw ? '<i class="pr-aht2" style="width:' + tw.toFixed(1) + '%"></i>' : '') + '</span><span class="pr-ahv"><b class="pr-rdvw2">' + hBase(a) + '</b>' + (hPush(a) ? ' <b class="pr-rdvt2">' + hPushTxt(a) + '</b>' : '') + '</span></div>';
    }).join('') + aHeadLeg() + '</div>';
  }

  function aHeadRose(A, W) {
    W = W || 370; var H = 236, R = 76, cy = 124, cx = W / 2, n = A.length, mw = hMaxB(A), mt = hMaxP(A), out = '';
    var arc = function (i, r0, r1, cls) {
      if (r1 - r0 < 0.5) return '';
      var g = 0.05, a0 = -Math.PI / 2 + (i - 0.5) * 2 * Math.PI / n + g, a1 = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / n - g;
      var P = function (r, an) { return (cx + r * Math.cos(an)).toFixed(1) + ',' + (cy + r * Math.sin(an)).toFixed(1); };
      return '<path class="' + cls + '" d="M' + P(r0, a0) + ' A' + r0 + ',' + r0 + ' 0 0 1 ' + P(r0, a1) + ' L' + P(r1, a1) + ' A' + r1 + ',' + r1 + ' 0 0 0 ' + P(r1, a0) + ' Z"></path>';
    };
    out += '<circle class="pr-rdg" cx="' + cx + '" cy="' + cy + '" r="' + R + '"></circle><circle class="pr-rdg" cx="' + cx + '" cy="' + cy + '" r="' + (R / 2) + '"></circle>';
    A.forEach(function (a, i) {
      var r0 = 6, rw = r0 + (R * 0.62 - r0) * hBase(a) / mw, rt = rw + R * 0.38 * hPush(a) / mt;
      out += arc(i, r0, Math.max(rw, r0 + 1.5), 'pr-rsw' + (hBase(a) ? '' : ' pr-z')) + arc(i, rw + 1, rt, 'pr-rst');
    });
    var b = radarBase(A, W, H, R, cy);
    return svgWrap(W, H, out + b.labels(headVal), 'pr-aeD');
  }
  var AM = [['time', 'Time'], ['wins', 'Wins']], AME = [['time', 'Hours'], ['wins', 'Wins']];
  function aLabel(av, m) { return av === 'E' ? (m === 'wins' ? 'Wins: before → this year' : 'Today → hours this year') : av === 'D' ? 'Time vs wins' : m === 'wins' ? 'Wins, all years' : 'Hours this year'; }
  function aChart(A, av, m, W) { return av === 'B' ? aBars(A, m) : av === 'C' ? aDonut(A, m) : av === 'D' ? aVs(A) : av === 'E' ? aRadar2(A, W) : aRadar(A, m, W); }

  function areasSec(M, D, st, av) {
    var A = areasOf(M, D), m = st.am;
    return '<div class="pr-ar pr-arv' + av + '" data-meas="' + (av === 'D' ? 'both' : m) + '"><div class="pr-arhd"><span class="pr-arh">Areas</span><span class="pr-kl">' + aLabel(av, m) + '</span>' +
      (av === 'D' ? '' : '<span class="pr-arseg">' + (av === 'E' ? AME : AM).map(function (o) { return '<button type="button" class="pr-arsb' + (m === o[0] ? ' pr-on' : '') + '" data-am="' + o[0] + '" aria-pressed="' + (m === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</span>') + '</div>' + aChart(A, av, m) + '</div>';
  }

  function areasDesk(M, D, st, av) {
    var A = areasOf(M, D), m = st.am;
    return '<section class="pr-sec pr-ars pr-arv' + av + '" data-meas="' + (av === 'D' ? 'both' : m) + '">' + sh('Areas', aLabel(av, m), av === 'D' ? '' : seg(av === 'E' ? AME : AM, m, 'data-am')) + aChart(A, av, m, 316) + '</section>';
  }

  var TABS = [['today', '☀️', 'Now'], ['sk', '📊', 'Skills'], ['nu', '🎯', 'Queue']];
  var MI = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  var DW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function yStrip(M, lab) {

    var Y = +M.Y, by = {}, tot = 0, blocks = '';
    M.S.forEach(function (s) { if (s.d.slice(0, 4) !== M.Y) return; by[s.d] = (by[s.d] || 0) + s.h; tot += s.h; });
    for (var mo = 0; mo < 12; mo++) {
      var first = new Date(Y, mo, 1), w0 = new Date(first); w0.setDate(1 - first.getDay());
      var last = new Date(Y, mo + 1, 0), nW = Math.ceil((first.getDay() + last.getDate()) / 7), cells = '';
      for (var w = 0; w < nW; w++) for (var r = 0; r < 7; r++) {
        var d = new Date(w0); d.setDate(w0.getDate() + w * 7 + r);
        if (d.getMonth() !== mo) { cells += '<i class="pr-ysc pr-x"></i>'; continue; }
        var k = ymd(d), v = by[k] || 0, lv = v <= 0 ? -1 : v <= 0.25 ? 0 : v <= 0.5 ? 1 : v <= 1 ? 2 : v <= 3 ? 3 : 4;
        cells += '<i class="pr-ysc' + (k > M.T ? ' pr-f' : '') + (k === M.T ? ' pr-t' : '') + '"' + (lv >= 0 ? ' style="background:' + HEAT[lv] + '"' : '') + ' title="' + dm(k) + (v ? ' · ' + hm(v) : '') + '" data-d="' + k + '"></i>';
      }
      blocks += '<span class="pr-ysb" style="--pr-w:' + nW + '"><span class="pr-ysm">' + MI[mo] + '</span><span class="pr-ysg">' + cells + '</span></span>';
    }
    return '<div class="pr-ys" role="img" aria-label="Practice this year by day">' + (lab === false ? '' : '<div class="pr-ysh"><span class="pr-kl">' + (lab || 'This year') + '</span>' + (lab ? '' : '<span class="pr-ysv">' + hh(tot) + '</span>') + '</div>') +
      '<div class="pr-ysbs">' + blocks + '</div></div>';
  }

  function heroOf(M) {
    var a = M.act.filter(function (g) { return g.subs.length; });
    if (!a.length) a = M.act.slice();
    a.sort(function (x, y) { return ((y.curG && y.curG.status === 'In progress') - (x.curG && x.curG.status === 'In progress')) || String(y.last || '').localeCompare(String(x.last || '')); });
    return a[0] || M.habits[0] || null;
  }
  function valueOf(g) {
    if (g.val) return { f: g.val.f, t: valTxt(g.val) };
    if (g.need) return { f: g.stageH / g.need, t: r1(g.stageH) + ' / ' + g.need + ' h' };
    return { f: -1, t: g.yearH ? hh(g.yearH) : '' };
  }
  function cRow(g, st, extra) {
    var v = valueOf(g);
    return '<div class="pr-crow' + (st.sel === g.key ? ' pr-sel' : '') + '"><button type="button" class="pr-crb" data-open="' + esc(g.key) + '"><span class="pr-cic">' + esc(g.icon) + '</span><span class="pr-cnm" dir="auto">' + esc(g.name) + '</span>' +
      (v.t && !extra ? '<span class="pr-cvl">' + esc(v.t) + '</span>' : '') + '</button>' + (extra || '') + '</div>';
  }
  function dailyMin(g, D) { var plans = D.plans || {}, c = (g && g.cur && plans[g.cur.id]) || {}, P = (g && plans[g.pid]) || {}; return minutesOf(c.each || P.each || ''); }

  function goalNum(g, M) {
    if (g.val) return { f: g.val.f, t: valTxt(g.val), l: g.val.unit === 'h' ? 'Total hours' : g.val.unit === 'rating' ? 'Rating' : g.val.unit === 'pages' ? 'Pages' : 'Progress' };
    if (g.need) return { f: g.stageH / g.need, t: r1(g.stageH) + ' / ' + g.need + ' h', l: 'Stage hours' };
    if (!g.subs.length) return { f: -1, t: '', l: '' };
    return { f: -1, t: hh(g.stageH), l: 'Since ' + dm((g.curG && g.curG.created) || M.Y + '-01-01') };
  }

  function nextStep(g, D) {
    var plans = D.plans || {}, c = (g.cur && g.cur.id && plans[g.cur.id]) || {}, P = plans[g.pid] || {};
    if (g.now && !g.val) return g.now;
    if (c.each || P.each) return c.each || P.each;
    var path = (c.path && c.path.length ? c.path : P.path) || [];
    if (path.length) return path[0].t;
    if (g.cur && g.steps.length > 1) return g.cur.label;
    return g.subs.length ? 'Practice ' + dailyMin(g, D) + ' min' : '';
  }
  function week7(M) {
    var out = []; for (var i = 6; i >= 0; i--) { var k = addDays(M.T, -i), h = 0; M.S.forEach(function (s) { if (s.d === k) h += s.h; }); out.push({ k: k, h: h, l: DW[dt(k).getDay()], t: i === 0 }); }
    return out;
  }

  function bars7(wk, cls, lb, vals) {
    var mx = Math.max.apply(null, wk.map(function (d) { return d.h; }).concat([0.25])), mi = -1;
    if (vals === 'max') wk.forEach(function (d, i) { if (d.h > 0 && (mi < 0 || d.h > wk[mi].h)) mi = i; });
    return '<div class="pr-w7 ' + cls + '" role="img" aria-label="Minutes per day, last 7 days">' + wk.map(function (d, i) {
      var p = d.h > 0 ? Math.max(8, Math.round(d.h / mx * 100)) : 0, v = vals === 'max' ? (i === mi ? hm(d.h) : '') : (d.h ? hm(d.h) : '');
      return '<span class="pr-w7c' + (d.t ? ' pr-t' : '') + (i === mi ? ' pr-mx' : '') + '" data-d="' + d.k + '" title="' + dm(d.k) + (d.h ? ' · ' + hm(d.h) : '') + '">' + (vals ? '<em class="pr-w7v">' + v + '</em>' : '') +
        '<span class="pr-w7a"><i class="pr-w7b' + (p ? '' : ' pr-z') + '"' + (p ? ' style="height:' + p + '%"' : '') + '></i></span><b class="pr-w7l">' + (lb === 'initial' ? d.l.charAt(0) : d.l) + '</b></span>';
    }).join('') + '</div>';
  }

  function tiles(M, wT) { return '<div class="pr-tiles">' + [['Today', hm(M.todayT)], ['7 days', hm(wT)], ['This year', hh(M.yearT)]].map(function (x) { return '<div class="pr-kpi pr-tile"><span class="pr-kl">' + x[0] + '</span><b class="pr-tv">' + esc(x[1]) + '</b></div>'; }).join('') + '</div>'; }

  var DAY_T = 20;
  function smB(M, wT) {
    return '<div class="pr-sm pr-smB"><div class="pr-smh"><span class="pr-kl">This year</span><b class="pr-hn">' + esc(hh(M.yearT)) + '</b></div>' +
      '<div class="pr-sms">' + [['Today', hm(M.todayT)], ['7 days', hm(wT)]].map(function (x) { return '<span class="pr-kl">' + x[0] + '</span><b class="pr-smv">' + esc(x[1]) + '</b>'; }).join('') + '</div></div>';
  }
  function smC(M, wk, wT) {
    return '<div class="pr-sm pr-smC"><div class="pr-smh"><span class="pr-kl">Last 7 days</span><b class="pr-hn">' + esc(hm(wT)) + '</b>' +
      '<span class="pr-sml"><span class="pr-kl">Today</span> <b class="pr-smv2">' + esc(hm(M.todayT)) + '</b><span class="pr-smd">·</span><span class="pr-kl">This year</span> <b class="pr-smv2">' + esc(hh(M.yearT)) + '</b></span></div>' +
      bars7(wk, 'pr-w7sm', 'initial', 'max') + '</div>';
  }

  function goalTarget(M) { var n = 0, h = 0; M.act.forEach(function (g) { if (g.need > 0) { n += g.need; h += Math.min(g.stageH, g.need); } }); return n > 0 ? { need: n, h: h } : null; }
  function smRing(f, pct, val, of, lab, cls) {
    var C = 2 * Math.PI * 24;
    return '<div class="pr-smi' + (cls ? ' ' + cls : '') + '"><span class="pr-smrw"><svg class="pr-smrg" viewBox="0 0 56 56" aria-hidden="true"><circle class="pr-rgt" cx="28" cy="28" r="24"></circle>' + (f > 0 ? '<circle class="pr-rgf" cx="28" cy="28" r="24" stroke-dasharray="' + (C * Math.min(1, f)).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 28 28)"></circle>' : '') + '</svg><span class="pr-smrc">' + pct + '</span></span>' +
      '<span class="pr-smvl"><b class="pr-smv">' + esc(val) + '</b>' + (of ? '<span class="pr-kl">/ ' + esc(of) + '</span>' : '') + '</span><span class="pr-kl">' + lab + '</span></div>';
  }
  function smD(M, D, wT) {
    var day = DAY_T, wkT = day * 7 / 60, gt = goalTarget(M), p = function (f) { return Math.round(Math.min(1, f) * 100) + '%'; };
    var h = smRing(M.todayT * 60 / day, p(M.todayT * 60 / day), hm(M.todayT), day + 'm', 'Today') + smRing(wT / wkT, p(wT / wkT), hm(wT), hm(wkT), '7 days');
    h += gt ? smRing(gt.h / gt.need, p(gt.h / gt.need), r1(gt.h) + ' h', gt.need + ' h', 'Goal stages') : '<div class="pr-smi pr-smn"><b class="pr-smbig">' + esc(hh(M.yearT)) + '</b><span class="pr-kl">This year</span></div>';
    return '<div class="pr-sm pr-smD">' + h + '</div>';
  }
  function summary(M, D, wk, wT, sm) { return sm === 'B' ? smB(M, wT) : sm === 'C' ? smC(M, wk, wT) : sm === 'D' ? smD(M, D, wT) : tiles(M, wT); }

  function yLab(M, sm) { return sm === 'D' && goalTarget(M) ? undefined : YLAB; }
  function kpi(l, v, big, cls) { return '<div class="pr-kpi' + (cls ? ' ' + cls : '') + '"><span class="pr-kl">' + l + '</span><b class="' + (big ? 'pr-hn' : 'pr-kn') + '">' + esc(v) + '</b></div>'; }
  function winLine(M) {
    var w = M.wins[0]; if (!w) return '';
    return '<div class="pr-win"><span class="pr-kl">Latest win</span><span class="pr-wint" dir="auto">🏆 ' + esc(w.name) + '</span><span class="pr-winy">' + esc(yKey(w)) + '</span></div>';
  }
  function logBtn(M) { var g = heroOf(M); return '<button type="button" class="pr-cbtn" data-log="' + esc((g && g.subs[0]) || '') + '">Log session</button>'; }
  function nextRows(M, D, st) {
    return M.act.slice(0, 3).map(function (g) { var nx = nextStep(g, D); return nx ? '<button type="button" class="pr-nxr' + (st.sel === g.key ? ' pr-sel' : '') + '" data-open="' + esc(g.key) + '"><span class="pr-cic">' + esc(g.icon) + '</span><span class="pr-nxt" dir="auto">' + esc(nx) + '</span></button>' : ''; }).join('');
  }
  function quickBtn(g, D) { var s = g.subs[0]; if (!s) return ''; var m = dailyMin(g, D); return '<button type="button" class="pr-gcq" data-quick="' + m + '|' + esc(s) + '" aria-label="Log ' + m + ' min ' + esc(s) + '">＋</button>'; }
  var YLAB = false;

  function homeA(M, D, st, wk, wT, av) {
    var cards = M.act.map(function (g) {
      var n = goalNum(g, M);
      return '<div class="pr-gc' + (st.sel === g.key ? ' pr-sel' : '') + '"><button type="button" class="pr-gcb" data-open="' + esc(g.key) + '"><span class="pr-gch"><span class="pr-cic">' + esc(g.icon) + '</span><span class="pr-gcn" dir="auto">' + esc(g.name) + '</span>' + (g.stageTxt ? '<span class="pr-gcs" dir="auto">' + esc(g.stageTxt) + '</span>' : '') + '</span>' +
        (n.f >= 0 ? bar(n.f) : '') + (n.t ? '<span class="pr-gcm"><span class="pr-gcv">' + esc(n.t) + '</span><span class="pr-kl">' + esc(n.l) + '</span></span>' : '') + '</button>' + quickBtn(g, D) + '</div>';
    }).join('');
    return '<div class="pr-cv-today pr-lay pr-layA pr-lsm' + st.sm + '">' + yStrip(M, yLab(M, st.sm)) + summary(M, D, wk, wT, st.sm) +
      '<div class="pr-gcards">' + (cards || '<div class="pr-em">No active goals.</div>') + '</div>' + areasSec(M, D, st, av) + winLine(M) + logBtn(M) + '</div>';
  }

  function homeB(M, D, st, wk, wT, av) {
    var rows = M.act.map(function (g) {
      var n = goalNum(g, M);
      return '<button type="button" class="pr-gr' + (st.sel === g.key ? ' pr-sel' : '') + '" data-open="' + esc(g.key) + '"><span class="pr-grh"><span class="pr-cic">' + esc(g.icon) + '</span><span class="pr-gcn" dir="auto">' + esc(g.name) + '</span>' + (g.stageTxt ? '<span class="pr-gcs" dir="auto">' + esc(g.stageTxt) + '</span>' : '') + '<span class="pr-grv">' + esc(n.t) + '</span></span>' + (n.f >= 0 ? bar(n.f) : '') + '</button>';
    }).join('');

    return '<div class="pr-cv-today pr-lay pr-layB pr-lsm' + st.sm + '">' + yStrip(M, yLab(M, st.sm)) + summary(M, D, wk, wT, st.sm) + (st.sm === 'C' ? '' : '<div class="pr-wkc"><span class="pr-kl">Last 7 days</span>' + bars7(wk, 'pr-w7big', 'short', true) + '</div>') +
      '<div class="pr-bsec"><div class="pr-bsh"><span class="pr-kl">Goals</span><span class="pr-kl">Hours</span></div>' + (rows || '<div class="pr-em">No active goals.</div>') + '</div>' +
      areasSec(M, D, st, av) + winLine(M) + logBtn(M) + '</div>';
  }

  function ring(f, center) {
    var C = 2 * Math.PI * 33;
    return '<svg class="pr-rg" viewBox="0 0 80 80" aria-hidden="true"><circle class="pr-rgt" cx="40" cy="40" r="33"></circle>' + (f >= 0 ? '<circle class="pr-rgf" cx="40" cy="40" r="33" stroke-dasharray="' + (C * Math.min(1, f)).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 40 40)"></circle>' : '') + '</svg><span class="pr-rgc">' + esc(center) + '</span>';
  }
  function homeC(M, D, st, wk, wT, av) {
    var rings = M.act.map(function (g) {
      var n = goalNum(g, M), ctr = n.f >= 0 ? Math.round(Math.min(1, n.f) * 100) + '%' : (n.t || '—');
      return '<button type="button" class="pr-ri' + (st.sel === g.key ? ' pr-sel' : '') + '" data-open="' + esc(g.key) + '"><span class="pr-rgw">' + ring(n.f, ctr) + '</span><span class="pr-rin" dir="auto">' + esc(g.icon) + ' ' + esc(g.name) + '</span><span class="pr-ris" dir="auto">' + esc(g.stageTxt || (n.f >= 0 ? n.t : n.l)) + '</span></button>';
    }).join('');
    return '<div class="pr-cv-today pr-lay pr-layC pr-lsm' + st.sm + '">' + yStrip(M, yLab(M, st.sm)) + summary(M, D, wk, wT, st.sm) +
      '<div class="pr-rings" style="--pr-rn:' + Math.max(1, Math.min(4, M.act.length)) + '">' + (rings || '<div class="pr-em">No active goals.</div>') + '</div>' +
      areasSec(M, D, st, av) + winLine(M) + logBtn(M) + '</div>';
  }
  function cToday(M, st, D, ph, av) {
    var wk = week7(M), wT = wk.reduce(function (a, d) { return a + d.h; }, 0);
    return ph === 'B' ? homeB(M, D, st, wk, wT, av) : ph === 'C' ? homeC(M, D, st, wk, wT, av) : homeA(M, D, st, wk, wT, av);
  }
  function cSkills(M, L, st) {
    var main = M.act.concat(M.habits);
    return '<div class="pr-cv-sk">' + yStrip(M) + '<div class="pr-clist">' + main.map(function (g) { return cRow(g, st); }).join('') + '</div>' +
      (L.qRows.length ? '<div class="pr-clist pr-cq">' + L.qRows.map(function (g) { return cRow(g, st); }).join('') + '</div>' : '') + '</div>';
  }
  function cNext(M, st) {
    return '<div class="pr-cv-nu"><div class="pr-clist">' + M.nu.slice(0, 5).map(function (g) {
      return cRow(g, st, '<button type="button" class="pr-star pr-cst' + (g.fav ? ' pr-on' : '') + '" data-fav="' + esc(g.curG.id) + '" aria-label="' + (g.fav ? 'Unstar' : 'Star') + '">' + (g.fav ? '★' : '☆') + '</button>');
    }).join('') + '</div>' + (M.nu.length ? '' : '<div class="pr-em">Nothing queued.</div>') + '</div>';
  }

  function mStat(M, wT) {
    return '<div class="pr-mst"><b class="pr-msb">' + esc(hm(wT)) + '</b><span class="pr-msl">7 days</span><span class="pr-msd">·</span><b>' + esc(hm(M.todayT)) + '</b><span class="pr-msl">today</span><span class="pr-msd">·</span><b>' + esc(hh(M.yearT)) + '</b><span class="pr-msl">' + esc(M.Y) + '</span>' + mLog(M) + '</div>';
  }
  function mLog(M) { var g = heroOf(M); return '<button type="button" class="pr-mlog" data-log="' + esc((g && g.subs[0]) || '') + '" aria-label="Log session">＋ Log</button>'; }
  function mGoal(g, M, D, st) {
    var n = goalNum(g, M);
    return '<div class="pr-mg' + (st.sel === g.key ? ' pr-sel' : '') + '"><button type="button" class="pr-mgb" data-open="' + esc(g.key) + '"><span class="pr-mgh"><span class="pr-mgi">' + esc(g.icon) + '</span><span class="pr-mgn" dir="auto">' + esc(g.name) + '</span>' + (g.stageTxt ? '<span class="pr-mgs" dir="auto">' + esc(g.stageTxt) + '</span>' : '') + '<span class="pr-mgv">' + esc(n.t) + '</span></span>' +
      (n.f >= 0 ? bar(n.f) : '') + '</button>' + quickBtn(g, D) + '</div>';
  }
  function mGoals(M, D, st) { return '<div class="pr-mgs-l">' + (M.act.map(function (g) { return mGoal(g, M, D, st); }).join('') || '<div class="pr-em">No active goals.</div>') + '</div>'; }
  function winShort(n) { return String(n).replace(/\s*\(.*\)$/, ''); }
  function mChipW(a) { return '<span class="pr-mc pr-mc-w" dir="auto"><i aria-hidden="true">✓</i>' + esc(winShort(a.name)) + '</span>'; }
  function mChipN(g, st) { return '<button type="button" class="pr-mc pr-mc-n' + (g.fav ? ' pr-mc-f' : '') + '" data-open="' + esc(g.key) + '" dir="auto">' + (g.fav ? '<i aria-hidden="true">★</i>' : '') + esc(g.name) + '</button>'; }
  function mChipA(g, st) { return '<button type="button" class="pr-mc pr-mc-a" data-open="' + esc(g.key) + '" dir="auto"><i aria-hidden="true">●</i>' + esc(g.name) + '</button>'; }
  function mAreas(M, D) {
    var A = areasOf(M, D).filter(function (a) { return a.t > 0; }).sort(function (a, b) { return b.t - a.t; });
    if (!A.length) return '';
    return '<div class="pr-mar"><span class="pr-msl">Hours ' + esc(M.Y) + '</span>' + A.map(function (a) { return '<span class="pr-mai">' + a.i + ' ' + esc(a.n) + ' <b>' + esc(aTxt(a, 'time')) + '</b></span>'; }).join('') + '</div>';
  }

  function phD(M, D, st, wk, wT) {
    var nx = M.nu.slice(0, 20), ws = M.wins.slice(0, 18);
    return '<div class="pr-min pr-minD">' + yStrip(M, false) + mStat(M, wT) + mGoals(M, D, st) + mAreas(M, D) +
      (nx.length ? '<div class="pr-mrow"><span class="pr-mrl">Next</span><div class="pr-mcs">' + nx.map(function (g) { return mChipN(g, st); }).join('') + (M.nu.length > nx.length ? '<button type="button" class="pr-mc pr-mc-more" data-tab="nu">+' + (M.nu.length - nx.length) + '</button>' : '') + '</div></div>' : '') +
      (ws.length ? '<div class="pr-mrow"><span class="pr-mrl">Wins</span><div class="pr-mcs">' + ws.map(mChipW).join('') + (M.wins.length > ws.length ? '<button type="button" class="pr-mc pr-mc-more" data-tab="sk">+' + (M.wins.length - ws.length) + '</button>' : '') + '</div></div>' : '') + '</div>';
  }

  function phE(M, D, st, wk, wT) {
    var grp = st.mg || 'area', byA = {}, keys;
    var put = function (k, kind, x) { (byA[k] = byA[k] || { a: [], w: [], n: [] })[kind].push(x); };
    if (grp === 'area') {
      M.wins.forEach(function (a) { put(areaOfCat(a.cat, a.name) || 'Other', 'w', a); });
      M.nu.forEach(function (g) { put(TOPO.indexOf(g.topic) >= 0 ? g.topic : 'Other', 'n', g); });
      keys = TOPO.concat('Other');
    } else {
      M.nu.forEach(function (g) { put('Next', 'n', g); }); M.wins.forEach(function (a) { put('Wins', 'w', a); });
      keys = ['Next', 'Wins'];
    }
    var hrs = {}; areasOf(M, D).forEach(function (a) { hrs[a.k] = a.t; });
    var lab = function (k) { return grp === 'area' ? (k !== 'Other' ? '<i aria-hidden="true">' + (TOPI[k] || '') + '</i>' : '<i></i>') + esc(ASHORT[k] || k) + (hrs[k] ? '<em class="pr-mrh">' + esc(aTxt({ t: hrs[k] }, 'time')).replace(' ', '') + '</em>' : '') : esc(k); };
    var rows = keys.filter(function (k) { return byA[k]; }).map(function (k) {
      var r = byA[k];
      var wc = !r.w.length ? '' : grp === 'status' ? r.w.slice(0, 10).map(mChipW).join('') + (r.w.length > 10 ? '<button type="button" class="pr-mc pr-mc-more" data-tab="sk">+' + (r.w.length - 10) + '</button>' : '') : '<button type="button" class="pr-mc pr-mc-w pr-mc-wc" data-tab="sk" title="' + esc(r.w.map(function (a) { return winShort(a.name); }).join(', ')) + '"><i aria-hidden="true">✓</i>' + r.w.length + '</button>';
      return '<div class="pr-mrow"><span class="pr-mrl">' + lab(k) + '</span><div class="pr-mcs">' + r.a.map(function (g) { return mChipA(g, st); }).join('') + wc + r.n.map(function (g) { return mChipN(g, st); }).join('') + '</div></div>';
    }).join('');
    var sw = function (v, l) { return '<button type="button" class="pr-msw' + (grp === v ? ' pr-on' : '') + '" data-mg="' + v + '" aria-pressed="' + (grp === v) + '">' + l + '</button>'; };
    return '<div class="pr-min pr-minE">' + yStrip(M, false) + mStat(M, wT) + mGoals(M, D, st) +
      '<div class="pr-mlg"><span class="pr-mlk">✓ wins · ★ starred · next</span><span class="pr-msws">' + sw('area', 'Area') + sw('status', 'Status') + '</span></div>' +
      '<div class="pr-mrows">' + rows + '</div></div>';
  }

  function phF(M, D, st, wk, wT) {
    var nav = function (tab, n, l) { return '<button type="button" class="pr-mnav" data-tab="' + tab + '"><b>' + n + '</b><span>' + l + '</span><i aria-hidden="true">›</i></button>'; };
    return '<div class="pr-min pr-minF"><div class="pr-mwk">' + '<div class="pr-mwkh"><b class="pr-msb">' + esc(hm(wT)) + '</b><span class="pr-msl">last 7 days</span>' + mLog(M) + '</div>' + bars7(wk, 'pr-w7sm', 'initial', 'max') + '</div>' +
      mGoals(M, D, st) + mAreas(M, D) + '<div class="pr-mnavs">' + nav('sk', M.wins.length, 'skills and wins') + nav('nu', M.nu.length, 'next up') + '</div>' + yStrip(M, false) + '</div>';
  }

  function qOf(k) { var m = +k.slice(5, 7); return { q: Math.ceil(m / 3), y: k.slice(0, 4) }; }
  function qInfo(M) {
    var c = qOf(M.T), end = new Date(+c.y, c.q * 3, 0), start = new Date(+c.y, c.q * 3 - 3, 1), t = dt(M.T);
    var left = Math.max(0, Math.round((end - t) / 864e5)), f = Math.min(1, (t - start) / (end - start));
    return { q: c.q, y: c.y, label: 'Q' + c.q + ' ' + c.y, left: left, f: f };
  }
  function qHead(M, extra) {
    var Q = qInfo(M);
    return '<div class="pr-qh"><div class="pr-qht"><b class="pr-qhl">' + Q.label + '</b><span class="pr-qhd">' + Q.left + ' days left</span>' + (extra || '') + '</div></div>';
  }
  function qGoal(g, M, D, st) {
    var n = goalNum(g, M), nx = nextStep(g, D), staged = g.steps.length > 1 && g.cur, where = staged ? n.t : joinp([g.stageTxt, n.t]);
    var path = staged ? '<span class="pr-qgp" aria-label="Stage ' + g.idx + ' of ' + g.total + '">' + g.steps.map(function (z) { return '<i class="' + (z.done ? 'd' : z === g.cur ? 'c' : '') + '" title="' + esc(z.label) + '"></i>'; }).join('') + '<span dir="auto">' + esc(g.cur.label) + '</span></span>' : '';
    return '<button type="button" class="pr-qg' + (st.sel === g.key ? ' pr-sel' : '') + '" data-open="' + esc(g.key) + '"><span class="pr-qgh"><span class="pr-qgi">' + esc(g.icon) + '</span><b class="pr-qgn" dir="auto">' + esc(g.name) + '</b>' + path + '</span>' +
      (where ? '<span class="pr-qgw" dir="auto">' + esc(where) + '</span>' : '') + (n.f >= 0 ? '<span class="pr-qgb"><i style="width:' + Math.max(2, Math.round(n.f * 100)) + '%"></i></span>' : '') +
      (nx ? '<span class="pr-qgx"><em>Next</em><bdi dir="auto">' + esc(nx) + '</bdi></span>' : '') + '</button>';
  }
  function isHabitG(g) { return /stretch/i.test(g.name) || (g.subs.length === 1 && g.subs[0] === 'Stretching'); }
  function qRange(M) { var Q = qInfo(M), a = Q.y + '-' + pad(Q.q * 3 - 2) + '-01', e = ymd(new Date(+Q.y, Q.q * 3, 0)); return { a: a, e: e }; }
  function qShow(M) {
    var R = qRange(M), d = {}; M.S.forEach(function (x) { if (x.d >= R.a && x.d <= R.e && x.h > 0) d[x.d] = (d[x.d] || 0) + x.h; });
    var h = 0; Object.keys(d).forEach(function (k) { h += d[k]; });
    return { days: d, n: Object.keys(d).length, h: h, a: R.a, e: R.e };
  }
  function habitStat(M, subj) {
    var R = qRange(M), wk = {}, q = {}, w0 = addDays(M.T, -6);
    M.S.forEach(function (x) { if (x.s !== subj || !(x.h > 0)) return; if (x.d >= R.a && x.d <= R.e) q[x.d] = 1; if (x.d >= w0 && x.d <= M.T) wk[x.d] = 1; });
    var dots = []; for (var i = 6; i >= 0; i--) dots.push(!!wk[addDays(M.T, -i)]);
    return { week: Object.keys(wk).length, q: Object.keys(q).length, dots: dots };
  }
  function qHabit(M, D) {
    var hs = M.act.filter(isHabitG); if (!hs.length) return '';
    return '<div class="pr-qhb">' + hs.map(function (g) {
      var st0 = habitStat(M, g.subs[0] || 'Stretching');
      return '<div class="pr-qhr"><span class="pr-qgi">' + esc(g.icon) + '</span><b dir="auto">' + esc(g.name) + '</b><span class="pr-qhn"><i aria-hidden="true">✓</i><b>' + st0.q + '</b> days this quarter</span></div>';
    }).join('') + '</div>';
  }

  function qShowGrid(M) {
    var S0 = qShow(M), a = dt(S0.a), e = dt(S0.e), w0 = new Date(a); w0.setDate(a.getDate() - a.getDay());
    var cols = '';
    for (var c = new Date(w0); c <= e; c.setDate(c.getDate() + 7)) {
      var cells = '';
      for (var r = 0; r < 7; r++) { var d = new Date(c); d.setDate(c.getDate() + r); var k = ymd(d); cells += '<i class="' + (d < a || d > e ? 'x' : k > M.T ? 'f' : S0.days[k] ? 'on' : '') + '"></i>'; }
      cols += '<span>' + cells + '</span>';
    }
    return '<div class="pr-qsg"><div class="pr-qsgt"><b>' + S0.n + '</b> days you showed up this quarter</div><div class="pr-qsgg">' + cols + '</div></div>';
  }
  function qTotals(M) {
    var S0 = qShow(M);
    return '<div class="pr-qtot"><b class="pr-qtb">' + esc(hh(S0.h)) + '</b><span>this quarter</span><i>·</i><b>' + S0.n + '</b><span>days showed up</span><i>·</i><b>' + esc(hh(M.yearT)) + '</b><span>in ' + esc(M.Y) + '</span></div>';
  }

  function qGoals(M, D, st) { return '<div class="pr-qgs">' + (M.act.filter(function (g) { return !isHabitG(g); }).map(function (g) { return qGoal(g, M, D, st); }).join('') || '<div class="pr-em">Nothing set for this quarter.</div>') + '</div>'; }
  function qLog(M) { var g = heroOf(M); return '<button type="button" class="pr-qlog" data-log="' + esc((g && g.subs[0]) || '') + '" aria-label="Log session">＋ Log</button>'; }
  function ideaGroups(M) {
    var by = {};
    M.nu.forEach(function (g) { var t = TOPO.indexOf(g.topic) >= 0 ? g.topic : 'Other'; (by[t] = by[t] || []).push(g); });
    return '<div class="pr-qls">' + TOPO.concat('Other').filter(function (t) { return by[t]; }).map(function (t) {
      return '<div class="pr-ql"><span class="pr-qlk">' + esc(ASHORT[t] || t) + '</span><span class="pr-qlv">' + by[t].map(function (g) { var b = '<button type="button" class="pr-qlb pr-qli" data-open="' + esc(g.key) + '">' + esc(g.name) + '</button>', id = g.curG && g.curG.id; return id ? '<span class="pr-qlw">' + b + '<button type="button" class="pr-qlpk pr-star' + (g.fav ? ' pr-on' : '') + '" data-fav="' + esc(id) + '" aria-pressed="' + !!g.fav + '" aria-label="' + (g.fav ? 'Take ' + esc(g.name) + ' off next quarter' : 'Add ' + esc(g.name) + ' to next quarter') + '">' + (g.fav ? '\u2605' : '\u2606') + '</button></span>' : b; }).join('') + '</span></div>';
    }).join('') + '</div>';
  }

  function yKey(a) { return a.year ? String(a.year) : 'No year'; }
  function ySort(a, b) { return (b === 'No year' ? -1 : 0) - (a === 'No year' ? -1 : 0) || b - a; }
  function wonGroups(M) {
    var by = {}, ys = [];
    M.wins.forEach(function (a) { var y = yKey(a); if (!by[y]) { by[y] = []; ys.push(y); } by[y].push(winShort(a.name)); });
    ys.sort(ySort);
    var cap = 5, rest = ys.slice(cap), more = rest.reduce(function (n, y) { return n + by[y].length; }, 0); ys = ys.slice(0, cap);
    return '<div class="pr-qls">' + ys.map(function (y) { return '<div class="pr-ql"><span class="pr-qlk">' + esc(y) + '</span><span class="pr-qlv">' + by[y].map(function (x) { return '<span class="pr-qli" dir="auto">' + esc(x) + '</span>'; }).join('') + '</span></div>'; }).join('') + (more ? '<div class="pr-ql pr-qlm"><span class="pr-qlk">' + esc(rest[rest.length - 1]) + '–' + esc(rest[0]) + '</span><span class="pr-qlv">' + rest.map(function (y) { return by[y].map(function (x) { return '<span class="pr-qli" dir="auto">' + esc(x) + '</span>'; }).join(''); }).join('') + '</span></div>' : '') + '</div>';
  }
  function qBack(st, t) { return '<div class="pr-mbk"><button type="button" class="pr-mbkb" data-qt="q" aria-label="Back"><svg width="11" height="18" viewBox="0 0 11 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2 2 9l7 7"/></svg></button><b>' + t + '</b></div>'; }

  function phG(M, D, st) {
    if (st.qt === 'won') return '<div class="pr-min pr-q pr-qsub">' + qBack(st, 'Achieved') + wonGroups(M) + '</div>';
    if (st.qt === 'ideas') return '<div class="pr-min pr-q pr-qsub">' + qBack(st, 'Long-term ideas') + ideaGroups(M) + '</div>';
    return '<div class="pr-min pr-q pr-qG">' + qHead(M, qLog(M)) + qGoals(M, D, st) + qHabit(M, D) + qShowGrid(M) +
      '<div class="pr-qmore"><button type="button" data-qt="won">Achieved <b>' + M.wins.length + '</b> ›</button><button type="button" data-qt="ideas">Long-term ideas <b>' + M.nu.length + '</b> ›</button></div></div>';
  }

  function phH(M, D, st) {
    var t = /^(q|won|ideas)$/.test(st.qt) ? st.qt : 'q';
    var tabs = '<nav class="pr-qtabs" aria-label="View">' + [['q', 'Quarter'], ['won', 'Achieved'], ['ideas', 'Ideas']].map(function (x) { return '<button type="button" class="pr-qtab' + (t === x[0] ? ' pr-on' : '') + '" data-qt="' + x[0] + '" aria-pressed="' + (t === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</nav>';
    var body = t === 'won' ? wonGroups(M) : t === 'ideas' ? ideaGroups(M) : qHead(M, qLog(M)) + qTotals(M) + qGoals(M, D, st) + qHabit(M, D);
    return '<div class="pr-min pr-q pr-qH">' + tabs + body + '</div>';
  }

  function phI(M, D, st) {
    var Q = qInfo(M), sel = st.qq || Q.q, G = D.goals || [];
    var inQ = function (n) { return G.filter(function (g) { return g.year === Q.y && (g.quarter || []).indexOf('Q' + n) >= 0; }); };
    var showN = function (n) { var a = Q.y + '-' + pad(n * 3 - 2) + '-01', e = ymd(new Date(+Q.y, n * 3, 0)), d = {}; M.S.forEach(function (x) { if (x.d >= a && x.d <= e && x.h > 0) d[x.d] = 1; }); return { n: Object.keys(d).length, of: Math.round((dt(e) - dt(a)) / 864e5) + 1 }; };
    var line = '<div class="pr-qy">' + [1, 2, 3, 4].map(function (n) { var sh = showN(n); return '<button type="button" class="pr-qyb' + (n === sel ? ' pr-on' : '') + (n === Q.q ? ' pr-now' : '') + (n > Q.q ? ' pr-fut' : '') + '" data-qq="' + n + '"><b>Q' + n + '</b><span class="pr-qyd">' + (n > Q.q ? '—' : sh.n + (n === Q.q ? ' so far' : ' days')) + '</span></button>'; }).join('') + '</div>';
    var body;
    if (sel === Q.q) body = '<div class="pr-qsh">Q' + Q.q + ' · ' + Q.left + ' days left</div>' + qGoals(M, D, st) + qHabit(M, D);
    else {
      var rows = inQ(sel), mark = function (g) { return g.status === 'Completed' ? ['✓', 'Done', 'pr-ok'] : g.status === 'In progress' ? ['→', 'Carried on', 'pr-go'] : ['·', 'Moved on', 'pr-ns']; };
      var shs = showN(sel);
      body = '<div class="pr-qsh"><b class="pr-qshb">' + shs.n + '</b> days you showed up in Q' + sel + ' · planned:</div>' + (rows.length ? '<div class="pr-qpl">' + rows.map(function (g) { var m = mark(g); return '<div class="pr-qp ' + m[2] + '"><span class="pr-qpm">' + m[0] + '</span><b dir="auto">' + esc(g.name) + '</b><span class="pr-qps">' + m[1] + '</span></div>'; }).join('') + '</div>' : '<div class="pr-em">Nothing was planned for this quarter.</div>');
    }
    return '<div class="pr-min pr-q pr-qI">' + '<div class="pr-qyh"><b>' + Q.y + '</b><span class="pr-qyc">days you showed up</span>' + qLog(M) + '</div>' + line + body + '</div>';
  }

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function qGoalH(M, g) { var R = qRange(M), h = 0; M.S.forEach(function (x) { if (x.d >= R.a && x.d <= R.e && x.h > 0 && g.subs.indexOf(x.s) >= 0) h += x.h; }); return h; }
  function pTop(M, title, big, body) { var Q = qInfo(M); return '<div class="pr-pt"><div class="pr-pth"><span class="pr-ptq">' + Q.label + ' · ' + Q.left + ' days left</span>' + qLog(M) + '</div><div class="pr-ptt"><b>' + big + '</b> ' + title + '</div>' + body + '</div>'; }

  function picDays(M) {
    var S0 = qShow(M), a = dt(S0.a), e = dt(S0.e), w0 = new Date(a); w0.setDate(a.getDate() - a.getDay());
    var cols = '', mon = '', last = -1;
    for (var c = new Date(w0); c <= e; c.setDate(c.getDate() + 7)) {
      var cells = '', mk = '';
      for (var r = 0; r < 7; r++) { var d = new Date(c); d.setDate(c.getDate() + r); var k = ymd(d); if (d >= a && d <= e && d.getMonth() !== last) { last = d.getMonth(); mk = MON[last]; } cells += '<i class="' + (d < a || d > e ? 'x' : k > M.T ? 'f' : S0.days[k] ? 'on' : '') + '"></i>'; }
      cols += '<span>' + cells + '</span>'; mon += '<em>' + mk + '</em>';
    }
    return pTop(M, 'days you logged time this quarter', S0.n, '<div class="pr-pd"><div class="pr-pdg">' + cols + '</div><div class="pr-pdm">' + mon + '</div></div>');
  }

  function picGoals(M) {
    var S0 = qShow(M), gs = M.act.map(function (g) { return { g: g, h: qGoalH(M, g) }; }), other = Math.max(0, S0.h - gs.reduce(function (a, z) { return a + z.h; }, 0));
    var rows = gs.concat(other > 0.05 ? [{ g: { icon: '·', name: 'Other learning' }, h: other, o: 1 }] : []), mx = Math.max.apply(null, rows.map(function (z) { return z.h; }).concat([1]));
    return pTop(M, 'logged this quarter', esc(hh(S0.h)), '<div class="pr-pb">' + rows.map(function (z) {
      return '<div class="pr-pbr' + (z.o ? ' pr-pbo' : '') + '"><span class="pr-pbn" dir="auto">' + esc(z.g.name) + '</span><span class="pr-pbt"><i style="width:' + Math.max(z.h > 0 ? 3 : 0, Math.round(z.h / mx * 100)) + '%"></i></span><b>' + esc(hh(z.h)) + '</b></div>';
    }).join('') + '</div>');
  }

  function picGrow(M) {
    var S0 = qShow(M), a = dt(S0.a), e = dt(S0.e), n = Math.round((e - a) / 864e5) + 1, W = 360, H = 120, cum = 0, pts = [], ti = Math.round((dt(M.T) - a) / 864e5);
    for (var i = 0; i <= Math.min(ti, n - 1); i++) { var k = ymd(new Date(a.getFullYear(), a.getMonth(), a.getDate() + i)); cum += S0.days[k] || 0; pts.push([i, cum]); }
    var top = Math.max(1, cum) * 1.15, X = function (i) { return 4 + i / (n - 1) * (W - 8); }, Y = function (v) { return H - 4 - v / top * (H - 14); };
    var d = pts.map(function (p, j) { return (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join('');
    var lx = X(pts[pts.length - 1][0]), ly = Y(cum), ms = '';
    for (var mI = 0; mI < 3; mI++) { var md = new Date(a.getFullYear(), a.getMonth() + mI, 1), mi = Math.round((md - a) / 864e5); ms += '<span style="left:' + (X(mi) / W * 100).toFixed(1) + '%">' + MON[md.getMonth()] + '</span>'; }
    var wk = 0; for (var wi = 0; wi < 7; wi++) wk += S0.days[addDays(M.T, -wi)] || 0;
    var wkL = wk > 0 ? '<span class="pr-pgw" style="left:' + (lx / W * 100).toFixed(1) + '%;top:' + (ly / H * 100).toFixed(1) + '%">+' + esc(hh(wk)) + ' this week</span>' : '';
    return pTop(M, 'logged this quarter', esc(hh(S0.h)), '<div class="pr-pg">' + wkL + '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + 'L' + lx.toFixed(1) + ' ' + (H - 4) + 'L4 ' + (H - 4) + 'Z" class="pr-pga"></path><path d="' + d + '" class="pr-pgl" vector-effect="non-scaling-stroke"></path></svg><i class="pr-pgd" style="left:' + (lx / W * 100).toFixed(1) + '%;top:' + (ly / H * 100).toFixed(1) + '%"></i><div class="pr-pgm">' + ms + '</div></div>');
  }
  function pRows(M) {
    return '<div class="pr-pr">' + M.act.map(function (g) {
      var f = hh(qGoalH(M, g));
      return '<button type="button" class="pr-prr" data-open="' + esc(g.key) + '"><span class="pr-pri">' + esc(g.icon) + '</span><b dir="auto">' + esc(g.name) + '</b><span class="pr-prf">' + esc(f) + '</span><span class="pr-prc" aria-hidden="true">›</span></button>';
    }).join('') + '</div>';
  }

  function qDays(M) { var R = qRange(M), a = dt(R.a), e = dt(R.e); return { a: a, n: Math.round((e - a) / 864e5) + 1, ti: Math.min(Math.round((dt(M.T) - a) / 864e5), Math.round((e - a) / 864e5)) }; }
  function dayKey(a, i) { return ymd(new Date(a.getFullYear(), a.getMonth(), a.getDate() + i)); }
  function goalDays(M, g) { var R = qRange(M), d = {}; M.S.forEach(function (x) { if (x.d >= R.a && x.d <= R.e && x.h > 0 && g.subs.indexOf(x.s) >= 0) d[x.d] = (d[x.d] || 0) + x.h; }); return d; }
  function topBoth(M) {
    var S0 = qShow(M), Q = qDays(M), W = 200, H = 64, cum = 0, pts = [];
    for (var i = 0; i <= Q.ti; i++) { cum += S0.days[dayKey(Q.a, i)] || 0; pts.push([i, cum]); }
    var top = Math.max(1, cum) * 1.12, X = function (i) { return 3 + i / (Q.n - 1) * (W - 9); }, Y = function (v) { return H - 3 - v / top * (H - 10); };
    var d = pts.map(function (p, j) { return (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(''), lx = X(Q.ti), ly = Y(cum);
    var chart = '<svg class="pr-p2c" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(hh(S0.h)) + ' adding up over the quarter"><path d="' + d + 'L' + lx.toFixed(1) + ' ' + (H - 3) + 'L3 ' + (H - 3) + 'Z" class="pr-pga"></path><path d="' + d + '" class="pr-pgl" vector-effect="non-scaling-stroke"></path><circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="3.2" class="pr-p2d"></circle></svg>';
    var w0 = new Date(Q.a); w0.setDate(Q.a.getDate() - Q.a.getDay()); var e = new Date(Q.a.getFullYear(), Q.a.getMonth(), Q.a.getDate() + Q.n - 1), cols = '';
    for (var c = new Date(w0); c <= e; c.setDate(c.getDate() + 7)) { var cells = ''; for (var r = 0; r < 7; r++) { var dd = new Date(c); dd.setDate(c.getDate() + r); var k = ymd(dd); cells += '<i class="' + (dd < Q.a || dd > e ? 'x' : k > M.T ? 'f' : S0.days[k] ? 'on' : '') + '"></i>'; } cols += '<span>' + cells + '</span>'; }
    var ms = ''; for (var mI = 0; mI < 3; mI++) { var md = new Date(Q.a.getFullYear(), Q.a.getMonth() + mI, 1); ms += '<span>' + MON[md.getMonth()] + '</span>'; }
    var Qi = qInfo(M);
    return '<div class="pr-pt pr-p2"><div class="pr-pth"><span class="pr-ptq">' + Qi.label + ' · ' + Qi.left + ' days left</span>' + qLog(M) + '</div>' +
      '<div class="pr-p2s"><div class="pr-p2a"><div class="pr-p2n"><b>' + esc(hh(S0.h)) + '</b> this quarter</div>' + chart + '<div class="pr-p2m">' + ms + '</div></div>' +
      '<div class="pr-p2b"><div class="pr-p2n"><b>' + S0.n + '</b> days</div><div class="pr-pdg pr-p2g">' + cols + '</div></div></div></div>';
  }
  function topRow(M, kind) {
    var S0 = qShow(M), Q = qDays(M), Qi = qInfo(M);
    var w0 = new Date(Q.a); w0.setDate(Q.a.getDate() - Q.a.getDay()); var e = new Date(Q.a.getFullYear(), Q.a.getMonth(), Q.a.getDate() + Q.n - 1), cols = '';
    for (var c = new Date(w0); c <= e; c.setDate(c.getDate() + 7)) { var cells = ''; for (var r = 0; r < 7; r++) { var dd = new Date(c); dd.setDate(c.getDate() + r); var k = ymd(dd); cells += '<i class="' + (dd < Q.a || dd > e ? 'x' : k > M.T ? 'f' : S0.days[k] ? 'on' : '') + '"></i>'; } cols += '<span>' + cells + '</span>'; }
    var habS = {}; M.act.filter(isHabitG).forEach(function (g) { g.subs.forEach(function (x) { habS[x] = 1; }); });
    var R0 = qRange(M), hrs = {}, tot = 0; M.S.forEach(function (x) { if (x.d >= R0.a && x.d <= R0.e && x.h > 0 && !habS[x.s]) { hrs[x.d] = (hrs[x.d] || 0) + x.h; tot += x.h; } });
    var W = 300, H = 96, gut = kind === 'N' ? 110 : 0, PW = W - gut, span = kind === 'N' ? Math.max(1, Q.ti) : Q.n - 1, X = function (i) { return 2 + i / span * (PW - 6); };
    var ms = ''; for (var mI = 0; mI < 3; mI++) { var md = new Date(Q.a.getFullYear(), Q.a.getMonth() + mI, 1), mi = Math.round((md - Q.a) / 864e5); if (mi > span) continue; ms += '<span style="left:' + (X(mi) / W * 100).toFixed(1) + '%">' + MON[md.getMonth()] + '</span>'; }
    var svg;
    if (kind === 'N') {
      var gs = M.act.filter(function (g) { return !isHabitG(g); }).map(function (g) { return { g: g, d: goalDays(M, g), h: qGoalH(M, g) }; }).sort(function (a, b) { return b.h - a.h; });
      var oth = Math.max(0, tot - gs.reduce(function (a, z) { return a + z.h; }, 0)); if (oth > 0.25) gs.push({ g: { name: 'Other' }, d: null, h: oth, o: 1 });
      var top = Math.max(1, tot) * 1.06, Y = function (v) { return H - 2 - v / top * (H - 6); }, base = [], tones = ['#cfeadb', '#3f9e74', '#1f6f4f', '#e5e7eb'], paths = '', labs = [], lx = X(Q.ti);
      for (var i = 0; i <= Q.ti; i++) base.push(0);
      var dayAll = {}; if (oth > 0.25) { gs.forEach(function (z) { if (z.d) Object.keys(z.d).forEach(function (k) { dayAll[k] = (dayAll[k] || 0) + z.d[k]; }); }); }
      gs.forEach(function (z, gi) {
        var cum = 0, lo = base.slice(), hi = [];
        for (var i = 0; i <= Q.ti; i++) { var k = dayKey(Q.a, i); cum += z.d ? (z.d[k] || 0) : Math.max(0, (hrs[k] || 0) - (dayAll[k] || 0)); hi.push(lo[i] + cum); }
        var up = hi.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join(''), dn = '';
        for (var j = Q.ti; j >= 0; j--) dn += 'L' + X(j).toFixed(1) + ' ' + Y(lo[j]).toFixed(1);
        paths += '<path d="' + up + dn + 'Z" fill="' + tones[Math.min(gi, 3)] + '" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"></path>';
        labs.push({ y: Y(hi[Q.ti]), dy: Y(hi[Q.ti]), t: z.g.name, h: z.h, c: tones[Math.min(gi, 3)] });
        base = hi;
      });
      for (var a = labs.length - 2; a >= 0; a--) if (labs[a].y - labs[a + 1].y < 20) labs[a + 1].y = labs[a].y - 20;
      var mn = Math.min.apply(null, labs.map(function (l) { return l.y; })); if (mn < 7) labs.forEach(function (l) { l.y += 7 - mn; });
      labs.slice().reverse().forEach(function (l, j) { if (j === 0 && l.y > H - 8) l.y = H - 8; });
      var dots = labs.map(function (l) { return '<i class="pr-p3o" style="left:' + (lx / W * 100).toFixed(1) + '%;top:' + (l.dy / H * 100).toFixed(1) + '%;background:' + (l.c === '#cfeadb' ? '#7cc4a0' : l.c) + '"></i>'; }).join('');
      var lead = labs.map(function (l) { return '<line x1="' + (lx + 1).toFixed(1) + '" y1="' + l.dy.toFixed(1) + '" x2="' + (lx + 8).toFixed(1) + '" y2="' + l.y.toFixed(1) + '" stroke="#9ca3af" stroke-width="1" vector-effect="non-scaling-stroke"></line>'; }).join('');
      var lt = dots + labs.map(function (l) { return '<span class="pr-p2t" style="top:' + (l.y / H * 100).toFixed(1) + '%;left:' + ((lx + 10) / W * 100).toFixed(1) + '%"><bdi dir="auto">' + esc(l.t) + '</bdi> <b>' + esc(hh(l.h)) + '</b></span>'; }).join('');
      svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(labs.map(function (l) { return l.t + ' ' + hh(l.h); }).join(', ')) + '">' + paths + lead + '</svg>' + lt;
    } else {
      var cum2 = 0, pts = []; for (var i2 = 0; i2 <= Q.ti; i2++) { cum2 += S0.days[dayKey(Q.a, i2)] || 0; pts.push(cum2); }
      var top2 = Math.max(1, cum2) * 1.1, Y2 = function (v) { return H - 2 - v / top2 * (H - 8); }, d = pts.map(function (v, j) { return (j ? 'L' : 'M') + X(j).toFixed(1) + ' ' + Y2(v).toFixed(1); }).join(''), lx2 = X(Q.ti);
      svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(hh(S0.h)) + ' adding up over the quarter"><path d="' + d + 'L' + lx2.toFixed(1) + ' ' + (H - 2) + 'L2 ' + (H - 2) + 'Z" class="pr-pga"></path><path d="' + d + '" class="pr-pgl" vector-effect="non-scaling-stroke"></path></svg><i class="pr-pgd" style="left:' + (lx2 / W * 100).toFixed(1) + '%;top:' + (Y2(cum2) / H * 100).toFixed(1) + '%"></i>';
    }
    return '<div class="pr-pt pr-p2"><div class="pr-pth"><span class="pr-ptq">' + Qi.label + ' · ' + Qi.left + ' days left</span>' + qLog(M) + '</div>' +
      '<div class="pr-p3h"><div class="pr-p2n"><b>' + esc(hh(tot)) + '</b> this quarter</div><div class="pr-p3d"><span class="pr-p2n"><b>' + S0.n + '</b> days</span><div class="pr-pdg pr-p2g">' + cols + '</div></div></div>' +
      '<div class="pr-p3c"><div class="pr-p3v">' + svg + '</div><div class="pr-p3m">' + ms + '</div></div></div>';
  }

  function miniLine(M, g, Q) {
    var d = goalDays(M, g), W = 120, H = 24, cum = 0, pts = [];
    for (var i = 0; i <= Q.ti; i++) { cum += d[dayKey(Q.a, i)] || 0; pts.push([i, cum]); }
    var top = Math.max(cum, 0.01), X = function (i) { return 2 + i / (Q.n - 1) * (W - 6); }, Y = function (v) { return H - 3 - v / top * (H - 7); };
    var p = pts.map(function (z, j) { return (j ? 'L' : 'M') + X(z[0]).toFixed(1) + ' ' + Y(z[1]).toFixed(1); }).join('');
    return '<svg class="pr-p2l" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><line x1="2" x2="' + (W - 4) + '" y1="' + (H - 3) + '" y2="' + (H - 3) + '" class="pr-p2bl"></line>' + (cum > 0 ? '<path d="' + p + '" class="pr-p2ll" vector-effect="non-scaling-stroke"></path><circle cx="' + X(Q.ti).toFixed(1) + '" cy="' + Y(cum).toFixed(1) + '" r="2.8" class="pr-p2d"></circle>' : '') + '</svg>';
  }
  function miniDots(M, g, Q) {
    var d = goalDays(M, g), W = 120, H = 24, mx = 0, o = '';
    Object.keys(d).forEach(function (k) { mx = Math.max(mx, d[k]); });
    var X = function (i) { return 4 + i / (Q.n - 1) * (W - 8); };
    for (var i = 0; i <= Q.ti; i++) { var h = d[dayKey(Q.a, i)]; if (h) o += '<circle cx="' + X(i).toFixed(1) + '" cy="' + (H / 2) + '" r="' + (1.6 + 2.6 * Math.sqrt(h / (mx || 1))).toFixed(2) + '" class="pr-p2dd"></circle>'; }
    return '<svg class="pr-p2l" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><line x1="2" x2="' + (W - 2) + '" y1="' + (H / 2) + '" y2="' + (H / 2) + '" class="pr-p2bl"></line>' + o + '</svg>';
  }
  function rows2(M, kind) {
    var Q = qDays(M);
    return '<div class="pr-pr pr-p2r">' + M.act.map(function (g) {
      var hab = isHabitG(g), dd = goalDays(M, g), f = hab ? Object.keys(dd).length + ' days' : hh(qGoalH(M, g));
      var mini = hab || kind === 'N' ? miniDots(M, g, Q) : miniLine(M, g, Q);
      return '<button type="button" class="pr-prr" data-open="' + esc(g.key) + '" aria-label="' + esc(g.name) + ', ' + esc(f) + ' this quarter"><span class="pr-pri">' + esc(g.icon) + '</span><b dir="auto">' + esc(g.name) + '</b>' + mini + '<span class="pr-prf">' + esc(f) + '</span><span class="pr-prc" aria-hidden="true">›</span></button>';
    }).join('') + '</div>';
  }
  var GCOL = ['#1f8a63', '#3b6fd8', '#c2410c', '#7c3aed'];
  function goalCols(M) { var m = {}, i = 0; M.act.filter(function (g) { return !isHabitG(g); }).map(function (g) { return { g: g, h: qGoalH(M, g) }; }).sort(function (a, b) { return b.h - a.h; }).forEach(function (z) { m[z.g.key] = GCOL[i++ % GCOL.length]; }); return m; }

  function topLines(M) {
    var S0 = qShow(M), Q = qDays(M), Qi = qInfo(M), col = goalCols(M), W = 340, H = 100, off = Q.a.getDay(), nc = Math.ceil((off + Q.n) / 7), X = function (i) { return (off + i + 0.5) / (nc * 7) * W; };
    var gs = M.act.filter(function (g) { return !isHabitG(g); }).map(function (g) { return { g: g, d: goalDays(M, g), h: qGoalH(M, g), c: col[g.key] }; });
    var tot = gs.reduce(function (a, z) { return a + z.h; }, 0), top = Math.max(1, Math.max.apply(null, gs.map(function (z) { return z.h; }).concat([1]))) * 1.12, Y = function (v) { return H - 8 - v / top * (H - 20); };
    var lines = '', dots = '', labs = [], lx = X(Q.ti);
    gs.forEach(function (z) {
      var cum = 0, pts = [];
      for (var i = 0; i <= Q.ti; i++) { cum += z.d[dayKey(Q.a, i)] || 0; pts.push(X(i).toFixed(1) + ' ' + Y(cum).toFixed(1)); }
      lines += '<path d="M' + pts.join('L') + '" fill="none" stroke="' + z.c + '" stroke-width="2.25" stroke-linejoin="round" vector-effect="non-scaling-stroke"></path>';
      dots += '<i class="pr-p3o" style="left:' + (lx / W * 100).toFixed(2) + '%;top:' + (Y(cum) / H * 100).toFixed(2) + '%;background:' + z.c + '"></i>';
      labs.push({ y: Y(cum), t: z.g.name, h: z.h });
    });
    labs.sort(function (a, b) { return a.y - b.y; }); for (var k = 1; k < labs.length; k++) if (labs[k].y - labs[k - 1].y < 20) labs[k].y = labs[k - 1].y + 20;
    var lt = labs.map(function (l) { return '<span class="pr-p4t" style="top:' + (l.y / H * 100).toFixed(2) + '%;right:' + ((W - lx - 2) / W * 100).toFixed(2) + '%"><bdi dir="auto">' + esc(l.t) + '</bdi> <b>' + esc(hh(l.h)) + '</b></span>'; }).join('');
    var ms = ''; for (var mI = 0; mI < 3; mI++) { var md = new Date(Q.a.getFullYear(), Q.a.getMonth() + mI, 1), mi = Math.round((md - Q.a) / 864e5); ms += '<span style="left:' + (X(mi) / W * 100).toFixed(1) + '%">' + MON[md.getMonth()] + '</span>'; }
    var w0 = new Date(Q.a); w0.setDate(Q.a.getDate() - Q.a.getDay()); var e = new Date(Q.a.getFullYear(), Q.a.getMonth(), Q.a.getDate() + Q.n - 1), cols = '';
    for (var c = new Date(w0); c <= e; c.setDate(c.getDate() + 7)) { var cells = ''; for (var r = 0; r < 7; r++) { var dd = new Date(c); dd.setDate(c.getDate() + r); var kk = ymd(dd); var hv = S0.days[kk]; cells += '<i class="' + (dd < Q.a || dd > e ? 'x' : kk > M.T ? 'f' : hv ? 'on' + (SHADE ? ' l' + dLvl(hv) : '') : '') + (kk === M.T ? ' t' : '') + '"' + (hv && SHADE ? ' title="' + hh(hv) + '" data-dday="' + MON[dd.getMonth()] + ' ' + dd.getDate() + ' · ' + (hv < 1 ? Math.round(hv * 60) + ' min' : hh(hv)) + '"' : '') + '></i>'; } var mL = ''; for (var r2 = 0; r2 < 7; r2++) { var d2 = new Date(c); d2.setDate(c.getDate() + r2); if (d2 >= Q.a && d2 <= e && d2.getDate() === 1) mL = MON[d2.getMonth()]; } if (!mL && +c <= +Q.a && +Q.a - +c < 7 * 864e5) mL = MON[Q.a.getMonth()]; cols += '<span><em>' + mL + '</em>' + cells + '</span>'; }
    if (/^[4-9a-d]$/.test(PM)) {
      var hdr = '<div class="pr-pth"><span class="pr-ptq">' + Qi.label + ' · ' + Qi.left + ' days left</span>' + qLog(M) + '</div>';
      var dn = '<div class="pr-p2n pr-p5n"><b>' + S0.n + '</b> days you showed up</div>', grid = '<div class="pr-p5g">' + cols + '</div>';
      var chartS = '<div class="pr-p4c pr-p4s"><div class="pr-p4v"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img">' + lines + '</svg>' + dots + lt + '</div></div>';
      if (PM === 'd') {
        var lgD = SHADE ? '<div class="pr-dkey pr-dkeyD" aria-live="polite"><span class="pr-dkk">less<i class="l1"></i><i class="l2"></i><i class="l3"></i>more</span><span class="pr-dkt"></span></div>' : '';
        if (NOFLOWER) return '<div class="pr-pt pr-p5 pr-pmB pr-pmD pr-nofl">' + hdr + (WANT_QGRID ? '<div class="pr-nfcap"><b>This quarter</b> showed up ' + S0.n + ' days</div><div class="pr-dgw">' + lgD + grid + '</div>' : yearRows(M, true, false, true)) + '</div>';
        return '<div class="pr-pt pr-p5 pr-pmB pr-pmD">' + hdr + paMain(M, 460, 380, 175, 'pr-pamD', 2) + oppLine(M) + '<div class="pr-dgw">' + lgD + grid + '</div></div>';
      }
      if (PM === 'a' || PM === 'b' || PM === 'c') {
        var lg = SHADE ? '<div class="pr-dkey"><i class="l1"></i>under 30m<i class="l2"></i>30m–3h<i class="l3"></i>3h+</div>' : '';
        return '<div class="pr-pt pr-p5 pr-pmB pr-pm' + PM + '">' + hdr + '<div class="pr-pm7r">' + paMain(M, 320, 260, 104, 'pr-pamB', 2) +
          '<div class="pr-pmBs"><div class="pr-p2n pr-p5n"><b>' + S0.n + '</b> days you showed up</div></div></div>' + grid + lg + '</div>';
      }
      if (PM === '7' || PM === '9') {
        var A7 = qAreas(M).filter(function (a) { return a.pot > 0; }).sort(function (a, b) { return b.pfrac - a.pfrac; });
        return '<div class="pr-pt pr-p5 pr-pm7 pr-pm' + PM + '">' + hdr + '<div class="pr-pm7r">' + paMain(M, 260, 220, 84, 'pr-pam7', 4) +
          '<div class="pr-pm7s">' + dn + '<div class="pr-pm7l">' + A7.map(function (a) { return '<div><span>' + a.i + '</span><b>' + esc(a.n) + '</b><em>' + Math.round(a.pfrac * 100) + '%</em></div>'; }).join('') + '</div></div></div>' + grid + '</div>';
      }
      return '<div class="pr-pt pr-p5 pr-pm' + PM + '">' + hdr + paMain(M, 400, PM === '5' ? 210 : PM === '8' ? 214 : 256, PM === '5' ? 82 : PM === '8' ? 96 : 104, 'pr-pamT', 2) + dn + grid + (PM === '5' ? chartS : '') + '</div>';
    }
    if (true) return '<div class="pr-pt pr-p5"><div class="pr-pth"><span class="pr-ptq">' + Qi.label + ' · ' + Qi.left + ' days left</span>' + qLog(M) + '</div>' +
      (PA === '2' && PM === '0' ? '<button type="button" class="pr-p2n pr-p5n pr-p5nb" data-qt="areas"><b>' + S0.n + '</b> days you showed up' + petalMini(M) + '</button>' : '<div class="pr-p2n pr-p5n"><b>' + S0.n + '</b> days you showed up</div>') + '<div class="pr-p5g">' + cols + '</div>' +
      (PM === '2' ? paMain(M, 340, 200, 70, 'pr-pam2') : PM === '3' ? '<div class="pr-pam3w">' + '<div class="pr-p4c"><div class="pr-p4v"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(labs.map(function (l) { return l.t + ' ' + hh(l.h); }).join(', ')) + '">' + lines + '</svg>' + dots + lt + '</div></div>' + paMain(M, 170, 130, 40, 'pr-pam3') + '</div>' : '<div class="pr-p4c"><div class="pr-p4v"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(labs.map(function (l) { return l.t + ' ' + hh(l.h); }).join(', ')) + '">' + lines + '</svg>' + dots + lt + '</div></div>') + '</div>';
    return '<div class="pr-pt pr-p4"><div class="pr-pth"><span class="pr-ptq">' + Qi.label + ' · ' + Qi.left + ' days left</span>' + qLog(M) + '</div>' +
      '<div class="pr-p2n"><b>' + esc(hh(tot)) + '</b> logged</div>' +
      '<div class="pr-p4c"><div class="pr-p4v"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(labs.map(function (l) { return l.t + ' ' + hh(l.h); }).join(', ')) + '">' + lines + '</svg>' + dots + lt + '</div><div class="pr-p3m">' + ms + '</div></div>' +
      '<div class="pr-p4d"><div class="pr-pdg pr-p2g">' + cols + '</div><span class="pr-p2n"><b>' + S0.n + '</b> days showed up</span></div></div>';
  }
  function rows4(M) {
    var col = goalCols(M), od = M.act.slice().sort(function (a, b) { return (isHabitG(a) - isHabitG(b)) || (qGoalH(M, b) - qGoalH(M, a)); });
    return '<div class="pr-pr">' + od.map(function (g) {
      var hab = isHabitG(g), f = hab ? Object.keys(goalDays(M, g)).length + ' days' : hh(qGoalH(M, g));
      if (RW !== '0') { var gd = goalDays(M, g), nd = Object.keys(gd).length, gh = 0; Object.keys(gd).forEach(function (k) { gh += gd[k]; });
        var big = hab ? nd + ' days' : hh(gh), sub = hab ? (gh < 1 ? Math.round(gh * 60) + ' min' : hh(gh)) : nd + (nd === 1 ? ' day' : ' days');
        return '<button type="button" class="pr-prr pr-prr2" data-open="' + esc(g.key) + '"><span class="pr-pri">' + esc(g.icon) + '</span><b dir="auto">' + esc(g.name) + '</b>' + (RW === '1' ? sparkA(M, g) : weekBars(M, g)) + '<span class="pr-prf2"><b>' + esc(big) + '</b><em>' + esc(sub) + '</em></span><span class="pr-prc" aria-hidden="true">›</span></button>'; }
      return '<button type="button" class="pr-prr" data-open="' + esc(g.key) + '"><span class="pr-pri">' + esc(g.icon) + '</span><b dir="auto">' + esc(g.name) + '</b>' + (PM === '6' || PM === '8' || PM === 'c' || PM === '9' ? spark(M, g, col[g.key] || '#1f8a5b') : '') + '<span class="pr-prf">' + (col[g.key] && PM !== 'd' ? '<i class="pr-p4k" style="background:' + col[g.key] + '"></i>' : '') + esc(f) + '</span><span class="pr-prc" aria-hidden="true">›</span></button>';
    }).join('') + '</div>';
  }
  function sparkA(M, g) {
    var Q = qDays(M), d = goalDays(M, g), hab = isHabitG(g), cum = 0, tot = 0, i, pts = [];
    for (i = 0; i <= Q.ti; i++) tot += hab ? (d[dayKey(Q.a, i)] ? 1 : 0) : (d[dayKey(Q.a, i)] || 0);
    for (i = 0; i <= Q.ti; i++) { cum += hab ? (d[dayKey(Q.a, i)] ? 1 : 0) : (d[dayKey(Q.a, i)] || 0); pts.push([i / Math.max(1, Q.n - 1) * 58 + 1, 17 - (tot ? cum / tot * 14 : 0)]); }
    var l = pts.map(function (p, j) { return (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(''), e = pts[pts.length - 1];
    return '<svg class="pr-spark pr-sparkA" viewBox="0 0 60 19" aria-hidden="true"><path d="' + l + 'L' + e[0].toFixed(1) + ' 18L1 18Z" fill="#e3f2ea"></path><path d="' + l + '" fill="none" stroke="#1f8a5b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"></path><circle cx="' + e[0].toFixed(1) + '" cy="' + e[1].toFixed(1) + '" r="2.2" fill="#1f8a5b"></circle></svg>';
  }
  function weekBars(M, g) {
    var Q = qDays(M), d = goalDays(M, g), hab = isHabitG(g), nw = Math.ceil(Q.n / 7), w = [], i, mx = 0;
    for (i = 0; i < nw; i++) w.push(0);
    for (i = 0; i <= Q.ti; i++) { var v = d[dayKey(Q.a, i)]; if (v) w[Math.floor(i / 7)] += hab ? 1 : v; }
    w.forEach(function (v) { if (v > mx) mx = v; });
    var cw = 60 / nw, out = '';
    for (i = 0; i < nw; i++) { var past = i * 7 <= Q.ti, hgt = w[i] ? Math.max(4, w[i] / (mx || 1) * 16) : 1; out += '<rect x="' + (i * cw + 0.6).toFixed(2) + '" y="' + (16 - hgt).toFixed(2) + '" width="' + (cw - 1.2).toFixed(2) + '" height="' + hgt.toFixed(2) + '" rx="0.8" fill="' + (w[i] ? '#1f8a5b' : '#eef1ef') + '"></rect>'; }
    return '<svg class="pr-spark pr-wbar" viewBox="0 0 60 16" aria-hidden="true">' + out + '</svg>';
  }
  function spark(M, g, c) {
    var Q = qDays(M), d = goalDays(M, g), hab = isHabitG(g), cum = 0, pts = [], tot = 0, i;
    for (i = 0; i <= Q.ti; i++) tot += hab ? (d[dayKey(Q.a, i)] ? 1 : 0) : (d[dayKey(Q.a, i)] || 0);
    for (i = 0; i <= Q.ti; i++) { cum += hab ? (d[dayKey(Q.a, i)] ? 1 : 0) : (d[dayKey(Q.a, i)] || 0); pts.push((i / Math.max(1, Q.n - 1) * 60).toFixed(1) + ' ' + (15 - (tot ? cum / tot * 12 : 0)).toFixed(1)); }
    return '<svg class="pr-spark" viewBox="0 0 60 16" aria-hidden="true"><path d="M' + pts.join('L') + '" fill="none" stroke="' + c + '" stroke-width="1.6" stroke-linejoin="round"></path></svg>';
  }
  function rows3(M) {
    return '<div class="pr-pr">' + M.act.map(function (g) {
      var hab = isHabitG(g), f = hab ? Object.keys(goalDays(M, g)).length + ' days' : (g.stage ? String(g.stage) : '');
      return '<button type="button" class="pr-prr" data-open="' + esc(g.key) + '"><span class="pr-pri">' + esc(g.icon) + '</span><b dir="auto">' + esc(g.name) + '</b><span class="pr-prf">' + esc(hab ? f : hh(qGoalH(M, g))) + '</span><span class="pr-prc" aria-hidden="true">›</span></button>';
    }).join('') + '</div>';
  }

  var WIC = [[/raise/i, '📈'], [/net worth/i, '💰'], [/budget/i, '📒'], [/ukulele/i, '🪕'], [/french/i, '🇫🇷'], [/juggl/i, '🤹'], [/bird/i, '🐦'], [/run|rode/i, '🏃'], [/first job/i, '💼'], [/freelance/i, '💻'], [/invest/i, '📊'], [/swam/i, '🏊'], [/windfall/i, '💵']];
  function winIcon(a) { if (a.icon) return a.icon; for (var i = 0; i < WIC.length; i++) if (WIC[i][0].test(a.name)) return WIC[i][1]; return String(a.cat || '').split(' ')[0] || '🏆'; }
  var WSHORT = { 'Ukulele - Slow River': 'Slow River', 'Slept in a tent for a week': 'Tent week' };
  function winLbl(a) { var n = winShort(a.name); return WSHORT[n] || n; }
  function winLatest(M) { return M.wins.slice().sort(function (a, b) { return ((b.year || 0) - (a.year || 0)) || String(b.added || '').localeCompare(String(a.added || '')); })[0]; }
  function winShelf(M, st) {
    var by = {}, ys = [];
    M.wins.forEach(function (a, i) { var y = yKey(a); if (!by[y]) { by[y] = []; ys.push(y); } by[y].push(i); });
    ys.sort(ySort);
    var sel = st.wsel != null ? M.wins[st.wsel] : null, dated = ys.filter(function (y) { return y !== 'No year'; }), first = dated[dated.length - 1] || '';
    var head = '<div class="pr-wsh"><b>' + M.wins.length + '</b> achieved since ' + esc(first) + '</div>';
    return '<div class="pr-min pr-q pr-qsub pr-ws">' + qBack(st, 'Achieved') + head + '<div class="pr-wl">' + ys.map(function (y) {
      return '<div class="pr-wy' + (y === M.Y ? ' pr-wyN' : '') + '"><span class="pr-wyk">' + esc(y) + '</span><div class="pr-wyt">' + by[y].map(function (i) {
        var a = M.wins[i];
        var k = by[y].indexOf(i), n = by[y].length, pos = k === 0 ? ' pr-wtpL' : k >= 4 ? ' pr-wtpR' : '';
        return '<button type="button" class="pr-wt' + (a.imp === 'Major' || a.imp === 'Huge' ? ' pr-wtM' : '') + (st.wsel === i ? ' pr-on' : '') + '" data-win="' + i + '" aria-label="' + esc(a.name + ', ' + yKey(a)) + '"><span class="pr-wti">' + winIcon(a) + '</span><span class="pr-wtn" dir="auto">' + esc(winLbl(a)) + '</span>' + (a.imp === 'Major' ? '<span class="pr-wts" aria-hidden="true">★</span>' : '') + (st.wsel === i ? '<span class="pr-wtp' + pos + '" dir="auto">' + esc(a.name) + ' · ' + esc(yKey(a)) + '</span>' : '') + '</button>';
      }).join('') + '</div><span class="pr-wyn">' + by[y].length + '</span></div>';
    }).join('') + '</div></div>';
  }

  function bTabs(M, st, max) {
    var picks = M.nu.filter(function (x) { return x.fav; }), wins = M.wins.slice().sort(function (a, b) { return ((b.year || 0) - (a.year || 0)) || String(b.added || '').localeCompare(String(a.added || '')); });
    var k = st.bt === 'won' || st.bt === 'ideas' ? st.bt : 'nq';
    var tabs = [['nq', 'Next quarter', picks.length], ['won', 'Achieved', M.wins.length], ['ideas', 'Ideas', M.nu.length]];
    var row = function (ic, nm, s, open) { return '<' + (open ? 'button type="button" data-open="' + esc(open) + '"' : 'div') + ' class="pr-btr"><span class="pr-bti">' + ic + '</span><bdi class="pr-btx">' + esc(nm) + '</bdi><span class="pr-bts" dir="auto">' + esc(s) + '</span></' + (open ? 'button' : 'div') + '>'; };

    var pk = function (x, html) { var on = !!x.fav, id = x.curG && x.curG.id; return id ? '<div class="pr-btw">' + html + '<button type="button" class="pr-btpk pr-star' + (on ? ' pr-on' : '') + '" data-fav="' + esc(id) + '" data-pick="' + esc(x.key) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Take ' + esc(x.name) + ' off next quarter' : 'Add ' + esc(x.name) + ' to next quarter') + '">' + (on ? '\u2605' : '\u2606') + '</button></div>' : html; };
    var list, foot;
    if (k === 'won') { list = wins.slice(0, max).map(function (w) { return row(winIcon(w), winLbl(w), w.year ? String(w.year) : 'No year', null); }).join(''); foot = '<button type="button" class="pr-btf pr-btfa" data-qt="won">All ' + M.wins.length + ' \u203a</button>'; }
    else if (k === 'ideas' && st.btAll) { list = '<div class="pr-btall">' + ideaGroups(M) + '</div>'; foot = '<button type="button" class="pr-btf" data-btall="0">Show less</button>'; }
    else if (k === 'ideas') { var ide = M.nu.slice().sort(function (a, b) { return (a.fav ? 1 : 0) - (b.fav ? 1 : 0); }); list = ide.slice(0, max).map(function (x) { return pk(x, row(esc(x.icon || '💡'), x.name, (x.fav ? 'next quarter' : nuMeta(x) || 'not started'), x.key)); }).join(''); foot = '<button type="button" class="pr-btf pr-btfa" data-btall="1">All ' + M.nu.length + ' \u203a</button>'; }
    else { var pmax = Math.max(max, 5); list = picks.slice(0, pmax).map(function (x) { return pk(x, row(esc(x.icon || '🎯'), x.name, nuMeta(x) || 'not started', x.key)); }).join('') || '<div class="pr-btr pr-bte">Nothing picked yet</div>'; foot = picks.length > pmax ? '<button type="button" class="pr-btf pr-btfa" data-qt="ideas">All ' + picks.length + ' picks \u203a</button>' : true ? '<button type="button" class="pr-btf" data-bt="ideas">+ Pick from ideas</button>' : ''; }
    return '<section class="pr-bt"><div class="pr-seg pr-btsg" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" class="pr-segb' + (k === t[0] ? ' pr-on' : '') + '" aria-selected="' + (k === t[0]) + '" data-bt="' + t[0] + '">' + t[1] + ' <i>\u00b7 ' + t[2] + '</i></button>'; }).join('') + '</div><div class="pr-btl">' + list + '</div>' + foot + '</section>';
  }
  function wonRow(M) {
    var l = winLatest(M);
    return '<button type="button" class="pr-prr pr-prw" data-qt="won"><span class="pr-pri">🏆</span><b>Achieved</b><span class="pr-prl" dir="auto">' + (l ? '<i>' + winIcon(l) + '</i>' + esc(winLbl(l)) : '') + '</span><span class="pr-prf"><b class="pr-prwn">' + M.wins.length + '</b>' + '</span><span class="pr-prc" aria-hidden="true">›</span></button>';
  }

  function dLvl(h) { return h < 0.5 ? 1 : h < 3 ? 2 : 3; }
  var RW = '0', SHADE = false, PA = '', NWH = false, PB = '1', PT = '1', PM = '0', CLOSE = false;
  var QGOAL_IMP = { 'Cooking - 12 dinners from memory': 'Major', 'Ukulele - Second full song': 'Moderate', 'Stretching': 'Moderate' };
  function qFrac(done, h, t, wn) { return done ? 1 : Math.min(0.9, t ? h / t : wn / 13); }
  function scoreAdd(L, w) { var b = areaScore(L); return areaScore(L.concat([{ imp: Object.keys(IMPW).filter(function (k) { return IMPW[k] === w; })[0] }])) - b; }
  var TIPMAX = 3;
  var IMPW = { Minor: 1, Moderate: 2, Major: 3, Huge: 5 };
  function areaScore(list) { var w = list.filter(function (a) { return !/windfall/i.test(a.name); }).map(function (a) { return (a.book ? 1 : IMPW[a.imp] || 2) * (a.fade || 1); }).sort(function (x, y) { return y - x; }), s = 0; w.forEach(function (v, k) { s += v * Math.pow(0.75, k); }); return s; }

  var ONE_TIME = /raise|net worth|salary|degree|travel|trip|first job|freelance|investing|moving|moved|windfall/i;
  function fadeOf(a, last, T) {
    if (a.book || ONE_TIME.test(a.name) || /Life event|Finance/.test(a.cat || '')) return 1;
    var subs = goalSubs(a.name), lt = ''; subs.forEach(function (s) { if (last[s] && last[s] > lt) lt = last[s]; });
    if (!lt) return 1;
    var d = Math.round((dt(T) - dt(lt)) / 864e5);
    return d <= 90 ? 1 : d >= 365 ? 0.5 : 1 - 0.5 * (d - 90) / 275;
  }
  function qAreas(M) {
    var R = qRange(M), map = areaMap(M), o = {};
    TOPO.forEach(function (a) { o[a] = { k: a, n: ASHORT[a], i: TOPI[a], days: {}, h: 0, w: 0 }; });
    M.S.forEach(function (x) { if (x.d >= R.a && x.d <= R.e && x.h > 0) { var a = map[x.s]; if (a) { o[a].days[x.d] = 1; o[a].h += x.h; (o[a].wk = o[a].wk || {})[Math.floor((new Date(x.d) - new Date(R.a)) / 6048e5)] = 1; } } });
    (M.act || []).forEach(function (g) { var k = goalArea(g.name, g.topic) || g.topic; if (o[k]) { if (!o[k].g) o[k].g = g; (o[k].G = o[k].G || []).push(g); } });
    (M.habits || []).forEach(function (h) { var k = map[h.name]; if (o[k]) (o[k].G = o[k].G || []).push(h); });
    var lastS = {}; M.S.forEach(function (x) { if (x.h > 0 && (!lastS[x.s] || x.d > lastS[x.s])) lastS[x.s] = x.d; });
    M.wins.forEach(function (a) { var k = areaOfCat(a.cat, a.name); if (k) { if (!/windfall/i.test(a.name)) o[k].w++; var f = fadeOf(a, lastS, M.T); (o[k].L = o[k].L || []).push(f < 1 ? Object.assign({}, a, { fade: f }) : a); } });
    Object.keys(BOOKS).forEach(function (k) { if (!o[k]) return; o[k].b = BOOKS[k].length; BOOKS[k].forEach(function (t) { (o[k].L = o[k].L || []).push({ name: t, book: true }); }); });
    var md = 1; TOPO.forEach(function (a) { md = Math.max(md, Object.keys(o[a].days).length); });
    return TOPO.map(function (a) {
      var z = o[a]; z.d = Object.keys(z.days).length; z.s = PB === '1' ? areaScore(z.L || []) : z.w;
      var gn = z.g ? String(z.g.curG ? z.g.curG.name : z.g.name) : '', size = QGOAL_IMP[gn] || 'Moderate', tgt = z.g && z.g.curG && z.g.curG.hours ? z.g.curG.hours : 0;
      z.gsize = size; z.gfrac = !z.d ? 0 : tgt ? Math.min(1, z.h / tgt) : Math.min(1, Object.keys(z.wk || {}).length / 13); z.gby = tgt ? 'hours of ' + tgt : 'weeks of 13';
      z.wn = Object.keys(z.wk || {}).length;

      var GG = (z.G || []).map(function (g) { var nm = String(g.curG ? g.curG.name : g.name), t = g.curG && g.curG.hours ? g.curG.hours : 0; var done = (g.curG || g).status === 'Completed';  return { size: QGOAL_IMP[nm] || 'Moderate', frac: qFrac(done, z.h, t, z.wn) }; });
      var base0 = areaScore(z.L || []), full = areaScore((z.L || []).concat(GG.map(function (x) { return { imp: x.size }; })));
      z.pot = Math.min(TIPMAX, full - base0); var ws = 0, wf = 0; GG.forEach(function (x) { ws += IMPW[x.size]; wf += IMPW[x.size] * x.frac; }); z.pfrac = ws ? wf / ws : 0; z.ng = GG.length; z.tip = PT === '5' || PT === '6' ? z.pot : PT === '4' ? TIPMAX * Math.min(1, z.wn / 13) : PT === '3' ? 0 : PT === '2' ? scoreAdd(z.L || [], IMPW[size]) * z.gfrac : TIPMAX * z.d / md;
      return z;
    });
  }
  function petals(A, W, H, R, big, main) {
    var cx = W / 2, cy = H / 2, n = A.length, r0 = big ? 6 : 3, mw = Math.max.apply(null, A.map(function (a) { return a.s; }).concat([1])), md = Math.max.apply(null, A.map(function (a) { return a.d; }).concat([1]));
    var P = function (r, an) { return (cx + r * Math.cos(an)).toFixed(1) + ',' + (cy + r * Math.sin(an)).toFixed(1); };
    var arc = function (i, r1, g, cls) {
      if (r1 - r0 < 0.5) return '';
      var a0 = -Math.PI / 2 + (i - 0.5) * 2 * Math.PI / n + g, a1 = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / n - g;
      return '<path class="' + cls + '" d="M' + P(r0, a0) + ' A' + r0 + ',' + r0 + ' 0 0 1 ' + P(r0, a1) + ' L' + P(r1, a1) + ' A' + r1 + ',' + r1 + ' 0 0 0 ' + P(r1, a0) + ' Z"></path>';
    };
    var arc2 = function (i, ra, r1, g, cls) {
      if (r1 - ra < 0.5) return '';
      var a0 = -Math.PI / 2 + (i - 0.5) * 2 * Math.PI / n + g, a1 = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / n - g;
      return '<path class="' + cls + '" d="M' + P(ra, a0) + ' A' + ra + ',' + ra + ' 0 0 1 ' + P(ra, a1) + ' L' + P(r1, a1) + ' A' + r1 + ',' + r1 + ' 0 0 0 ' + P(r1, a0) + ' Z"></path>';
    };
    var BX = null;
    var out = main ? '' : '<circle class="pr-pag" cx="' + cx + '" cy="' + cy + '" r="' + R + '"></circle>';

    var fb = function (a) { return a.s || 0; }, ft = function (a) { return a.tip || 0; };
    var fit = 1 / Math.max.apply(null, A.map(function (a) { return fb(a) + ft(a); }).concat([1]));
    A.forEach(function (a, i) {
      var rb = r0 + (R - r0) * fb(a) * fit, rt = rb + (R - r0) * ft(a) * fit; a._rt = rt;
      if ((PT === '5' || PT === '6') && a.pot > 0 && (big || main) && rt - rb < (big ? 7 : 5)) rt = rb + (big ? 7 : 5);
      var g = big ? 0.09 : 0.08, half = n % 2 === 0 ? n / 2 : 0, inF = !PFOC || !half || a.k === PFOC || (A[(i + half) % n] || {}).k === PFOC; out += (main && !big ? '<g data-pf="' + esc(a.k) + '" class="pr-pfg' + (inF ? '' : ' pr-pff') + '">' + arc(i, R + (big ? 0 : 10), g, 'pr-pfhit') : '') + (big ? '<g data-parea="' + esc(a.k) + '" data-b="' + fb(a).toFixed(2) + '" data-t="' + ft(a).toFixed(2) + '" data-d="' + a.d + '" data-gf="' + (a.gfrac || 0).toFixed(2) + '" data-gs="' + (a.gsize || '') + '" data-wn="' + (a.wn || 0) + '" data-pot="' + (a.pot || 0).toFixed(2) + '" data-pf="' + (a.pfrac || 0).toFixed(2) + '" data-len="' + (rt - r0).toFixed(1) + '" class="pr-pagrp">' : '') + arc(i, rb, g, 'pr-paw') + (PT === '5' || PT === '6' ? arc2(i, rb, rt, g, PT === '5' ? 'pr-papot pr-papotL' : 'pr-papot pr-papotF') + arc2(i, rb, rb + (rt - rb) * (a.pfrac || 0), g, 'pr-pad') : arc2(i, rb, rt, g, 'pr-pad')) + (PT === '3' && a.d ? (function () { var an = -Math.PI / 2 + i * 2 * Math.PI / n, dr = (big ? 3 : 1.4) + (big ? 5 : 2) * Math.sqrt(a.d / md), rr = rb + dr + 1; return '<circle class="pr-padot" cx="' + (cx + rr * Math.cos(an)).toFixed(1) + '" cy="' + (cy + rr * Math.sin(an)).toFixed(1) + '" r="' + dr.toFixed(1) + '"></circle>'; })() : '') + (big ? arc(i, R, g, 'pr-pahit') + '</g>' : '') + (main && !big ? '</g>' : '');
    });
    if ((main || big) && n % 2 === 0) { var gh = ''; for (var oi = 0; oi < n / 2; oi++) { var oa = A[oi], ob = A[oi + n / 2], lo = (oa._rt || r0) < (ob._rt || r0) ? oi : oi + n / 2, hi = lo === oi ? oi + n / 2 : oi, rh = A[hi]._rt || r0;
        if (rh - (A[lo]._rt || r0) > 1) { A[lo]._lr = rh;  if (!PFOC || big || A[lo].k === PFOC || A[hi].k === PFOC) gh += arc(lo, rh, big ? 0.09 : 0.08, 'pr-pagh' + (A[lo].s || A[lo].tip ? '' : ' pr-pagh0')).replace('<path ', '<path data-for="' + esc(A[lo].k) + '" '); } } out = gh + out; }
    A.forEach(function (a, i) {
      var an = -Math.PI / 2 + i * 2 * Math.PI / n, lr = (main && CLOSE ? Math.max(R * (PM === 'd' ? 0.32 : 0.55), Math.max(a._rt || 0, a._lr || 0) + (big ? 14 : PM === 'd' ? 11 : 13)) : R + (big ? 16 : 11)), x = cx + lr * Math.cos(an), y = cy + lr * Math.sin(an), dx = x - cx;
      var anc = dx > 8 ? 'start' : dx < -8 ? 'end' : 'middle', dy = y - cy > 8 ? (big ? 12 : main ? 10 : 9) : y - cy < -8 ? -2 : 4;
      if (main && CLOSE) { var tw = main === 3 ? 18 : (esc(a.n).length + 5) * 8.6, ex = [x - (anc === 'end' ? tw : anc === 'middle' ? tw / 2 : 0), x + (anc === 'start' ? tw : anc === 'middle' ? tw / 2 : 0), y + dy - 14, y + dy + 4]; BX = BX ? [Math.min(BX[0], ex[0]), Math.max(BX[1], ex[1]), Math.min(BX[2], ex[2]), Math.max(BX[3], ex[3])] : ex; var pr = Math.max(a._rt || r0, a._lr || 0) + 2; BX = [Math.min(BX[0], cx - pr), Math.max(BX[1], cx + pr * Math.abs(Math.cos(an)) * (Math.cos(an) > 0 ? 1 : 0) + 0), Math.min(BX[2], cy + Math.min(0, pr * Math.sin(an - 0.45)), cy + Math.min(0, pr * Math.sin(an + 0.45))), Math.max(BX[3], cy + Math.max(0, pr * Math.sin(an - 0.45)), cy + Math.max(0, pr * Math.sin(an + 0.45)))]; }
      var lf = main && !big && PFOC && n % 2 === 0 && a.k !== PFOC && (A[(i + n / 2) % n] || {}).k !== PFOC; out += '<text class="pr-pal pr-on' + (lf ? ' pr-palx' : '') + (big ? ' pr-palB' : main === 2 ? ' pr-palM2' : main === 4 ? ' pr-palM4' : main === 3 ? ' pr-palM3' : main ? ' pr-palM' + ((PT === '5' || PT === '6') && a.pot > 0 ? '' : ' pr-palF') : '') + '" x="' + x.toFixed(1) + '" y="' + (y + dy).toFixed(1) + '" text-anchor="' + anc + '">' + a.i + (main === 4 ? ' ' + esc(a.n) : (big || main === 2) ? ' ' + esc(a.n) + ((PT === '5' || PT === '6') && a.pot > 0 ? '<tspan class="pr-papct"> ' + Math.round((a.pfrac || 0) * 100) + '%</tspan>' : '') : '') + (main === 1 ? ((PT === '5' || PT === '6') && a.pot > 0 ? '<tspan class="pr-papct"> ' + Math.round((a.pfrac || 0) * 100) + '%</tspan>' : '') : !big && !main && a.d ? '<tspan class="pr-pav"> ' + a.d + 'd</tspan>' : '') + '</text>';
    });
    var vb = '0 0 ' + W + ' ' + H; if (main && CLOSE && BX) { var py = 4; var x0 = Math.min(BX[0], cx - R) - 12, x1 = Math.max(BX[1], cx + R) + 12;  vb = x0.toFixed(1) + ' ' + (BX[2] - py).toFixed(1) + ' ' + (x1 - x0).toFixed(1) + ' ' + (BX[3] - BX[2] + 2 * py).toFixed(1); }
    return '<svg class="pr-pasvg" viewBox="' + vb + '" role="img" aria-label="' + esc(A.map(function (a) { return a.n + ': ' + a.d + ' days this quarter, ' + a.w + ' achieved'; }).join('; ')) + '">' + out + '</svg>';
  }
  function petalMini(M) { return '<span class="pr-pami">' + petals(qAreas(M), 34, 34, 15, false).replace(/<text[^]*?<\/text>/g, '').replace('pr-pasvg', 'pr-pasvg pr-pamis') + '<span class="pr-prc" aria-hidden="true">›</span></span>'; }
  function paKey() { if (PT === '5' || PT === '6') return '<span class="pr-pak"><span><i class="pr-pakA"></i>All time</span><span><i class="pr-pakQ"></i>Done so far</span><span><i class="pr-pakP' + (PT === '5' ? 'L' : 'F') + '"></i>Quarter goal (max)</span></span>'; return '<span class="pr-pak"><span><i class="pr-pakA"></i>All time</span><span><i class="pr-pakQ' + (PT === '3' ? ' pr-pakDot' : '') + '"></i>This quarter</span></span>'; }
  function oppLine(M, desk) {
    var A = qAreas(M), n = A.length, len = function (a) { return (a.s || 0) + (a.tip || 0); };
    var key = desk ? '<div class="pr-oppc pr-oppe"></div>' : '<div class="pr-oppk"><i></i>Outline = room to match its opposite</div>';
    if (!PFOC || n % 2) return key;
    var i = A.map(function (a) { return a.k; }).indexOf(PFOC); if (i < 0) return key;
    var a = A[i], b = A[(i + n / 2) % n], lo = len(a) <= len(b) ? a : b, hi = lo === a ? b : a, r = len(hi) ? len(lo) / len(hi) : 1;
    var t = r >= 0.85 ? lo.i + ' ' + esc(lo.n) + ' and ' + hi.i + ' ' + esc(hi.n) + ' are in balance' : lo.i + ' ' + esc(lo.n) + ' has room to grow toward ' + hi.i + ' ' + esc(hi.n);
    return '<div class="pr-oppc" aria-live="polite">' + t + '</div>';
  }
  function paMain(M, W, H, R, cls, lab) { return '<button type="button" class="pr-pam ' + cls + '" data-qt="areas" aria-label="Your areas">' + petals(qAreas(M), W, H, R, false, lab || 1).replace('pr-pasvg', 'pr-pasvg pr-pamsvg') + '<span class="pr-prc pr-pamc" aria-hidden="true">\u203a</span></button>'; }
  function paSmall(M) {
    var A = qAreas(M), on = A.filter(function (a) { return a.d; }).sort(function (a, b) { return b.d - a.d; });
    return '<div class="pr-pa1"><b class="pr-pa1h">Where you pulled this quarter</b>' + petals(A, 300, 128, 40, false) + '</div>';
  }
  function yearAreas(M, D, A) {
    var Y = M.Y, map = areaMap(M), got = {}, days = {};
    M.wins.forEach(function (a) { var k = areaOfCat(a.cat, a.name); if (k && String(a.year) === Y) got[k] = 1; });
    M.S.forEach(function (x) { if (x.d.slice(0, 4) === Y && x.h > 0) { var k = map[x.s]; if (k) (days[k] = days[k] || {})[x.d] = 1; } });
    Object.keys(days).forEach(function (k) { if (Object.keys(days[k]).length >= 3) got[k] = 1; });
    (D.goals || []).forEach(function (g) { if (g.status === 'Completed' && String(g.year) === Y) { var k = goalArea(g.name, g.topic); if (k) got[k] = 1; } });
    return A.filter(function (a) { return got[a.k]; }).length;
  }
  function paScreen(M, D, st) {
    var A = qAreas(M), Qi = qInfo(M), S0 = qShow(M), od = A.slice().sort(function (a, b) { return (b.s - a.s) || (b.d - a.d); });
    if (st.parea) return paArea(M, D, st, A.filter(function (a) { return a.k === st.parea; })[0]);
    return '<div class="pr-min pr-q pr-qsub pr-pa2">' + qBack(st, 'Your areas · ' + esc(Qi.label.split(' ')[0])) +
      '<div class="pr-wsh"><b>' + S0.n + '</b> days in ' + esc(Qi.label) + '<span class="pr-pabal">' + yearAreas(M, D, A) + ' of ' + A.length + ' areas this year</span></div>' + petals(A, 440, 320, 120, true) + paKey() +
      '<div class="pr-pa2l">' + od.map(function (a) {
        var got = (a.w ? '\ud83c\udfc6 ' + a.w : '') + (a.b ? (a.w ? ' \u00b7 ' : '') + '\ud83d\udcda ' + a.b : '');
        return '<button type="button" class="pr-pa2r" data-parea="' + esc(a.k) + '"><span class="pr-pri">' + a.i + '</span><b>' + esc(a.n) + '</b><span class="pr-pa2d">' + (a.d ? a.d + ' days' : '') + ((PT === '5' || PT === '6') && a.pot > 0 ? ' \u00b7 ' + Math.round((a.pfrac || 0) * 100) + '%' : '') + '</span><span class="pr-pa2w">' + got + '</span><span class="pr-prc" aria-hidden="true">\u203a</span></button>';
      }).join('') + '</div></div>';
  }
  function paArea(M, D, st, a) {
    var G = AREA_GROUPS[a.k] || [], L = a.L || [], act = M.act.filter(function (g) { return g.topic === a.k; });
    var gp = (PT === '5' || PT === '6') && a.pot > 0 ? '<span class="pr-pabal">Quarter goal ' + Math.round((a.pfrac || 0) * 100) + '%</span>' : '';
    var head = !a.d && !gp ? '' : '<div class="pr-wsh pr-paah">' + (a.d ? '<b>' + a.d + '</b> days this quarter' : '') + gp + '</div>';
    var body = G.map(function (gr) {
      var re = gr[1], wins = L.filter(function (x) { return !x.book && !/windfall/i.test(x.name) && re.test(x.name); }), books = (BOOK_GROUP[a.k] === gr[0]) ? L.filter(function (x) { return x.book; }) : [], gs = act.filter(function (g) { return re.test(g.name) || re.test(g.label || ''); });
      if (!wins.length && !books.length && !gs.length) return '';
      return '<div class="pr-pag2"><div class="pr-pagn">' + esc(gr[0]) + '</div><div class="pr-pagc">' +
        wins.map(function (x) { return '<span class="pr-pachip' + (x.imp === 'Huge' || x.imp === 'Major' ? ' pr-pachipM' : '') + '" dir="auto">' + winIcon(x) + ' ' + esc(winLbl(x)) + '</span>'; }).join('') +
        (books.length ? '<span class="pr-pachip pr-pachipB">\ud83d\udcda ' + books.length + (books.length === 1 ? ' book' : ' books') + '</span>' : '') +
        gs.map(function (g) { return '<span class="pr-pachip pr-pachipQ" dir="auto">' + esc(g.icon || '') + ' ' + esc(g.name) + ' \u00b7 now</span>'; }).join('') + '</div></div>';
    }).join('');
    return '<div class="pr-min pr-q pr-qsub pr-pa2 pr-paa">' + '<div class="pr-mbk"><button type="button" class="pr-mbkb" data-parea="" aria-label="Back"><svg width="11" height="18" viewBox="0 0 11 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2 2 9l7 7"/></svg></button><b>' + a.i + ' ' + esc(a.n) + '</b></div>' + head + (body || '<div class="pr-em">Nothing here yet.</div>') + '</div>';
  }
  function phPic(M, D, st, ph) {
    if (ph === 'N' && st.qt === 'won') return winShelf(M, st);
    if (ph === 'N' && st.qt === 'areas') return paScreen(M, D, st);
    if (/^[MN]$/.test(ph) && st.qt !== 'won' && st.qt !== 'ideas') return '<div class="pr-min pr-q pr-p pr-p' + ph + (ph === 'N' && PA === '1' ? ' pr-pa1on' : '') + '">' + (ph === 'N' ? topLines(M) + rows4(M) + (PM === '1' ? paMain(M, 340, 200, 70, 'pr-pam1') : PA === '1' ? paSmall(M) : '') : topRow(M, ph) + rows2(M, ph)) + (ph === 'N' ? bTabs(M, st, 2) : '<div class="pr-pr pr-pr2"><button type="button" class="pr-prr" data-qt="won"><span class="pr-pri">🏆</span><b>Achieved</b><span class="pr-prf">' + M.wins.length + '</span><span class="pr-prc" aria-hidden="true">›</span></button><button type="button" class="pr-prr" data-qt="ideas"><span class="pr-pri">💡</span><b>Ideas for later</b><span class="pr-prf">' + M.nu.length + '</span><span class="pr-prc" aria-hidden="true">›</span></button></div>') + '</div>';
    if (st.qt === 'won' || st.qt === 'ideas') return phG(M, D, st);
    var pic = ph === 'K' ? picGoals(M) : ph === 'L' ? picGrow(M) : picDays(M);
    return '<div class="pr-min pr-q pr-p pr-p' + ph + '">' + pic + pRows(M) + '<div class="pr-pr pr-pr2"><button type="button" class="pr-prr" data-qt="won"><span class="pr-pri">🏆</span><b>Achieved</b><span class="pr-prf">' + M.wins.length + '</span><span class="pr-prc" aria-hidden="true">›</span></button><button type="button" class="pr-prr" data-qt="ideas"><span class="pr-pri">💡</span><b>Ideas for later</b><span class="pr-prf">' + M.nu.length + '</span><span class="pr-prc" aria-hidden="true">›</span></button></div></div>';
  }
  function minView(M, L, st, D, ph) {
    var wk = week7(M), wT = wk.reduce(function (a, d) { return a + d.h; }, 0);
    if (/^[JKLMN]$/.test(ph)) return phPic(M, D, st, ph);
    if (/^[GHI]$/.test(ph)) return ph === 'G' ? phG(M, D, st) : ph === 'H' ? phH(M, D, st) : phI(M, D, st);
    if (st.tab === 'sk' || st.tab === 'nu') {
      var t = st.tab === 'sk' ? 'Skills and wins' : 'Next up';
      return '<div class="pr-min pr-msub"><div class="pr-mbk"><button type="button" class="pr-mbkb" data-tab="today" aria-label="Back">‹</button><b>' + t + '</b></div>' +
        (st.tab === 'sk' ? '<div class="pr-mcs pr-mcs-all">' + M.wins.map(mChipW).join('') + '</div>' : cNext(M, st)) + '</div>';
    }
    st.tab = 'today';
    return ph === 'E' ? phE(M, D, st, wk, wT) : ph === 'F' ? phF(M, D, st, wk, wT) : phD(M, D, st, wk, wT);
  }
  function calm(M, L, st, D, ph, av) {
    if (/^[D-N]$/.test(ph)) return '<div class="pr-cview">' + minView(M, L, st, D, ph) + '</div>';
    if (!TABS.some(function (t) { return t[0] === st.tab; })) st.tab = 'today';
    var v = st.tab === 'sk' ? cSkills(M, L, st) : st.tab === 'nu' ? cNext(M, st) : cToday(M, st, D, ph, av);
    return '<div class="pr-cview">' + v + '</div><nav class="pr-tabs" aria-label="View">' + TABS.map(function (t) {
      return '<button type="button" class="pr-tab' + (st.tab === t[0] ? ' pr-on' : '') + '" data-tab="' + t[0] + '" aria-pressed="' + (st.tab === t[0]) + '"><span class="pr-tbi">' + t[1] + '</span><span class="pr-tbl">' + t[2] + '</span></button>';
    }).join('') + '</nav>';
  }

  var DK7NAME = {};
  function yearGrid(M) {
    var Y = String(M.T).slice(0, 4), a = dt(Y + '-01-01'), e = dt(Y + '-12-31'), d = {}, n = 0;
    M.S.forEach(function (x) { if (x.d >= Y + '-01-01' && x.d <= Y + '-12-31' && x.h > 0) d[x.d] = (d[x.d] || 0) + x.h; });
    n = Object.keys(d).length;
    var w0 = new Date(a); w0.setDate(a.getDate() - a.getDay()); var cols = '', ms = '', ci = 0, MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], lastM = -1;
    for (var c = new Date(w0); c <= e; c.setDate(c.getDate() + 7), ci++) {
      var cells = '';
      for (var r = 0; r < 7; r++) { var dd = new Date(c); dd.setDate(c.getDate() + r); var k = ymd(dd), hv = d[k]; cells += '<i class="' + (dd < a || dd > e ? 'x' : k > M.T ? 'f' : hv ? 'on' + (SHADE ? ' l' + dLvl(hv) : '') : '') + (k === M.T ? ' t' : '') + '"></i>'; }
      var cm = new Date(c); cm.setDate(c.getDate() + 6); if (cm.getMonth() !== lastM && cm <= e) { lastM = cm.getMonth(); ms += '<em style="grid-column:' + (ci + 1) + ' / span 4">' + MO[lastM] + '</em>'; }
      cols += '<span>' + cells + '</span>';
    }
    return { n: n, html: '<div class="pr-ygw"><div class="pr-ygm" style="grid-template-columns:repeat(' + ci + ',minmax(0,1fr))">' + ms + '</div><div class="pr-p5g pr-ygg">' + cols + '</div></div>' };
  }
  function yearRows(M, ph, noTot, roll) {

    var Q = qInfo(M), R = qRange(M), Y = M.Y, y0 = dt(Y + '-01-01'), NW = 53;
    if (roll) { y0 = dt(M.T); y0.setDate(y0.getDate() - 7 * (NW - 1) - y0.getDay()); }
    var d0 = ymd(y0), qi = Math.floor((dt(R.a) - y0) / 6048e5);
    var wk = function (fn) { var a = []; for (var i = 0; i < NW; i++) a.push(0); M.S.forEach(function (x) { if ((roll ? x.d < d0 || x.d > M.T : x.d.slice(0, 4) !== Y) || !fn(x)) return; var i = Math.min(NW - 1, Math.floor((dt(x.d) - y0) / 6048e5)); if (i >= 0) a[i] += x.h; }); return a; };
    var lv = function (h, big) { return h <= 0 ? -1 : big ? (h <= 1 ? 0 : h <= 2 ? 1 : h <= 4 ? 2 : h <= 8 ? 3 : 4) : (h <= 0.5 ? 0 : h <= 1 ? 1 : h <= 2 ? 2 : h <= 4 ? 3 : 4); };
    var cells = function (a, big, act) { return '<span class="pr-d7s" aria-hidden="true">' + a.map(function (h, i) { var l = lv(h, big), c = 'pr-d7c' + (l >= 0 ? ' pr-d7l' + l : '') + (act ? (i >= qi ? (l < 0 ? ' pr-d7qe' : '') : ' pr-d7past') : ''); return '<i class="' + c + '"></i>'; }).join('') + '</span>'; };
    var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], mh = '';
    if (roll) {
      for (var mi = 0, md = new Date(y0.getFullYear(), y0.getMonth() + 1, 1); mi < 12; mi++, md = new Date(md.getFullYear(), md.getMonth() + 1, 1)) { var c0 = Math.floor((md - y0) / 6048e5); if (c0 >= NW) break; mh += '<span style="grid-column:' + (c0 + 1) + ' / span 4">' + (ph && md.getMonth() % 3 ? '' : MO[md.getMonth()]) + '</span>'; }
    } else
    for (var m = 0; m < 12; m++) { var a0 = Math.max(0, Math.floor((dt(Y + '-' + pad(m + 1) + '-01') - y0) / 6048e5)), b0 = m === 11 ? NW : Math.floor((dt(Y + '-' + pad(m + 2) + '-01') - y0) / 6048e5); mh += '<span style="grid-column:' + (a0 + 1) + ' / ' + (Math.max(a0 + 1, b0) + 1) + '">' + (ph && m % 3 ? '' : MO[m]) + '</span>'; }
    var goals = M.act.map(function (g) { var a = wk(function (x) { return g.subs.indexOf(x.s) >= 0; }), t = 0; a.forEach(function (h) { t += h; }); return { g: g, a: a, t: t }; }).sort(function (x, y) { return y.t - x.t; });
    var all = wk(function () { return true; }), tot = 0; all.forEach(function (h) { tot += h; });
    var rows = (noTot ? '' : '<div class="pr-d7r pr-d7tot"><span class="pr-d7n">All areas</span>' + cells(all, true, false) + '<span class="pr-d7v">' + hh(tot) + '</span><span></span></div>') +
      goals.map(function (o) { var g = o.g, nm = DK7NAME[g.name] || g.name; return '<button type="button" class="pr-d7r" data-open="' + esc(g.key) + '"><span class="pr-d7n"><span class="pr-d7i">' + esc(g.icon) + '</span> <bdi>' + esc(nm) + '</bdi><span class="pr-d7q">Q' + Q.q + '</span></span>' + cells(o.a, false, true) + '<span class="pr-d7v">' + hh(o.t) + '</span><span class="pr-prc" aria-hidden="true">\u203a</span></button>'; }).join('');
    var key = '<span class="pr-d7k">less <i class="pr-d7c"></i><i class="pr-d7c pr-d7l0"></i><i class="pr-d7c pr-d7l2"></i><i class="pr-d7c pr-d7l4"></i> 4h+</span>';
    return '<div class="pr-d7right' + (ph ? ' pr-yph' : '') + '"><div class="pr-d7cap">' + (roll && ph ? '' : '<b>' + (roll ? 'Last 12 months' : 'This year') + '</b> · hours per week') + (ph ? '' : ' · <em>Q' + Q.q + '</em> = active this quarter') + key + '</div><div class="pr-d7h"><span></span><span class="pr-d7m">' + mh + '</span><span></span><span></span></div>' + rows + '</div>';
  }
  function dk7(M, st, D) {
    var Q = qInfo(M), R = qRange(M), Y = M.Y, y0 = dt(Y + '-01-01'), NW = 53, qi = Math.floor((dt(R.a) - y0) / 6048e5);
    var wk = function (fn) { var a = []; for (var i = 0; i < NW; i++) a.push(0); M.S.forEach(function (x) { if (x.d.slice(0, 4) !== Y || !fn(x)) return; var i = Math.min(NW - 1, Math.floor((dt(x.d) - y0) / 6048e5)); if (i >= 0) a[i] += x.h; }); return a; };
    var lv = function (h, big) { return h <= 0 ? -1 : big ? (h <= 1 ? 0 : h <= 2 ? 1 : h <= 4 ? 2 : h <= 8 ? 3 : 4) : (h <= 0.5 ? 0 : h <= 1 ? 1 : h <= 2 ? 2 : h <= 4 ? 3 : 4); };
    var cells = function (a, big, act) { return '<span class="pr-d7s" aria-hidden="true">' + a.map(function (h, i) { var l = lv(h, big), c = 'pr-d7c' + (l >= 0 ? ' pr-d7l' + l : '') + (act ? (i >= qi ? (l < 0 ? ' pr-d7qe' : '') : ' pr-d7past') : ''); return '<i class="' + c + '"></i>'; }).join('') + '</span>'; };
    var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], mh = '';
    for (var m = 0; m < 12; m++) { var a0 = Math.max(0, Math.floor((dt(Y + '-' + pad(m + 1) + '-01') - y0) / 6048e5)), b0 = m === 11 ? NW : Math.floor((dt(Y + '-' + pad(m + 2) + '-01') - y0) / 6048e5); mh += '<span style="grid-column:' + (a0 + 1) + ' / ' + (Math.max(a0 + 1, b0) + 1) + '">' + MO[m] + '</span>'; }
    var goals = M.act.map(function (g) { var a = wk(function (x) { return g.subs.indexOf(x.s) >= 0; }), t = 0; a.forEach(function (h) { t += h; }); return { g: g, a: a, t: t }; }).sort(function (x, y) { return y.t - x.t; });
    var all = wk(function () { return true; }), tot = 0; all.forEach(function (h) { tot += h; });
    var rows = '<div class="pr-d7r pr-d7tot"><span class="pr-d7n">All areas</span>' + cells(all, true, false) + '<span class="pr-d7v">' + hh(tot) + '</span><span></span></div>' +
      goals.map(function (o) { var g = o.g, nm = DK7NAME[g.name] || g.name; return '<button type="button" class="pr-d7r" data-open="' + esc(g.key) + '"><span class="pr-d7n"><span class="pr-d7i">' + esc(g.icon) + '</span> <bdi>' + esc(nm) + '</bdi><span class="pr-d7q">Q' + Q.q + '</span></span>' + cells(o.a, false, true) + '<span class="pr-d7v">' + hh(o.t) + '</span><span class="pr-prc" aria-hidden="true">\u203a</span></button>'; }).join('');
    var key = '<span class="pr-d7k">less <i class="pr-d7c"></i><i class="pr-d7c pr-d7l0"></i><i class="pr-d7c pr-d7l2"></i><i class="pr-d7c pr-d7l4"></i> 4h+</span>';
    var lgd = '<div class="pr-d7lg"><span><i class="pr-d7lga"></i>Achieved, all time</span><span><i class="pr-d7lgq"></i>Done this quarter</span><span><i class="pr-d7lgp"></i>Quarter goals, if finished</span><span><i class="pr-d7lgo"></i>Outline = room to match its opposite</span></div>' + oppLine(M, 1);
    if (NOFLOWER) {
      var S0q = qShow(M); WANT_QGRID = true; var qh = topLines(M); WANT_QGRID = false; var gi = qh.indexOf('<div class="pr-dgw">'), qg = gi >= 0 ? qh.slice(gi, qh.lastIndexOf('</div>')) : '';
      var qp = '<div class="pr-d7qp"><div class="pr-d7cap"><b>This quarter</b> · showed up ' + S0q.n + ' days</div>' + qg + rows4(M) + '</div>';
      var YG = yearGrid(M), body2 = NOFL_YEAR ? '<div class="pr-d7nf pr-d7nfy">' + yearRows(M, false, true) + '<div class="pr-d7nfrow pr-d7nfyr"><div class="pr-d7qp"><div class="pr-d7cap"><b>Showed up</b> · ' + YG.n + ' days this year</div>' + YG.html + '</div><div class="pr-d7nfb">' + bTabs(M, st, 4) + '</div></div></div>'
        : '<div class="pr-d7nf">' + yearRows(M, false) + '<div class="pr-d7nfrow">' + qp + '<div class="pr-d7nfb">' + bTabs(M, st, 4) + '</div></div></div>';
      return '<div class="pr-d7 pr-d7nofl"><div class="pr-d7top"><div class="pr-d7hd pr-d7h1"><b>Progress</b> <em>' + Q.label + ' · ' + Q.left + ' days left</em>' + qLog(M) + '</div></div>' + body2 + '</div>';
    }
    var top = '<div class="pr-d7band"><div class="pr-d7left"><div class="pr-d7cap"><b>This quarter</b> · how close to each goal</div>' + paMain(M, 460, 380, 175, 'pr-pamD pr-d7pam', 2) + lgd + '</div>' +
      '<div class="pr-d7right"><div class="pr-d7cap"><b>This year</b> · hours per week · <em>Q' + Q.q + '</em> = active this quarter' + key + '</div><div class="pr-d7h"><span></span><span class="pr-d7m">' + mh + '</span><span></span><span></span></div>' + rows + '</div></div>';
    var bot = bTabs(M, st, 4);
    return '<div class="pr-d7"><div class="pr-d7top"><div class="pr-d7hd pr-d7h1"><b>Progress</b> <em>' + Q.label + ' · ' + Q.left + ' days left</em>' + qLog(M) + '</div>' + top + '</div>' + bot + '</div>';
  }
  function logDialog(M, st) {
    var L = st.log; if (!L) return '';
    var mRaw = L.mRaw != null ? L.mRaw : (L.m || '');
    return '<div class="pr-ov" data-ovbg><div class="pr-dlg" role="dialog" aria-modal="true" aria-label="Log session"><div class="pr-dlh"><h3 class="pr-h3">Log session</h3><button type="button" class="pr-ib" data-logx aria-label="Close">×</button></div>' +
      '<div class="pr-fl"><label class="pr-fll">Skill</label><div class="pr-chips">' + SUBJ.map(function (s) { return '<button type="button" class="pr-cp' + (L.s === s ? ' pr-on' : '') + '" data-ls="' + esc(s) + '">' + SICON[s] + ' ' + esc(s) + '</button>'; }).join('') + '</div></div>' +
      '<div class="pr-fl"><label class="pr-fll">Date</label><div class="pr-frow"><input class="pr-in" type="date" data-ld value="' + esc(L.dRaw != null ? L.dRaw : L.d) + '" max="' + esc(M.T) + '">' + seg([[M.T, 'Today'], [addDays(M.T, -1), 'Yesterday']], L.d, 'data-ldq') + '</div></div>' +
      '<div class="pr-fl"><label class="pr-fll">Time</label><div class="pr-frow">' + seg([[15, '15 min'], [30, '30 min'], [60, '1 h'], [120, '2 h']].map(function (o) { return [String(o[0]), o[1]]; }), String(L.m), 'data-lm') + '<input type="number" class="pr-in pr-mi" data-lmi min="1" max="600" value="' + esc(mRaw) + '" aria-label="Minutes"><span class="pr-u">min</span></div></div>' +
      '<div class="pr-fl"><label class="pr-fll">Note</label><input class="pr-in pr-note" type="text" data-ln dir="auto" placeholder="' + (HABIT[L.s] ? 'Not saved for ' + esc(L.s) + ' (habit log has no note)' : 'What did you do?') + '" value="' + esc(L.n) + '"' + (HABIT[L.s] ? ' disabled' : '') + '></div>' +
      '<div class="pr-ft"><button type="button" class="pr-btn2" data-logx>Cancel</button><button type="button" class="pr-btn" data-lsave' + (L.s && L.m > 0 ? '' : ' disabled') + '>Save</button></div></div></div>';
  }

  function fetchKey(data) { return data.fetchedAt || null; }
  function sync(root, data) {
    var st = root.__pst;
    var key = fetchKey(data), changed = key != null ? key !== st.fetch : (st.dataRef && st.dataRef !== data);
    st.dataRef = data;
    if (!changed) return;
    st.fetch = key;

    st.added = st.added.filter(function (x) { return !x.ok || x.dev; });
    ['song', 'favs', 'started'].forEach(function (k) { Object.keys(st[k]).forEach(function (id) { if (st[k][id].ok && !st[k][id].dev) delete st[k][id]; }); });
  }
  function applyOverrides(data, st) {
    if (!Object.keys(st.favs).length) return data;
    return Object.assign({}, data, { goals: (data.goals || []).map(function (g) { return st.favs[g.id] ? Object.assign({}, g, { prio: st.favs[g.id].prio }) : g; }) });
  }

  var DKCALM = false;
  function render(root, data, opts, api) {
    opts = opts || {}; api = api || { write: function () { return Promise.resolve(); } };
    var T0 = todayOf(data);
    var st = root.__pst || (root.__pst = { strip: 'all', wy: T0.slice(0, 4), sel: null, nx: {}, nuAll: false, added: localLog(), started: localMarks('started'), song: localMarks('song'), favs: localMarks('favs'), prevPrio: {}, log: null, pop: null, err: '', rt: 'nu', am: 'time', dsub: null, pv: 'sk', tab: 'today', mg: (function () { try { return localStorage.getItem('prmg') || 'area'; } catch (x) { return 'area'; } })(), narrow: false, fetch: fetchKey(data), dataRef: data });
    sync(root, data);
    root.__pdata = data; root.__popts = opts; root.__papi = api;
    var narrow = isNarrow(root); st.narrow = narrow;
    NWH = opts.nw === '0';
    var D = applyOverrides(data, st), M = model(D, st), L = layout(M, opts);
    if (st.sel && !M.all[st.sel]) st.sel = null;
    var sg = st.sel ? M.all[st.sel] : null, B = opts.p1 === 'B';
    var av = /^[ABCDE]$/.test(opts.av || '') ? opts.av : 'A';
    AE = /^[ABCD]$/.test(opts.ae || '') ? opts.ae : 'A'; AL = /^[ABC]$/.test(opts.al || '') ? opts.al : 'B'; HM = st.am === 'wins' ? 'wins' : 'time'; YR = T0.slice(0, 4);
    PA = /^[012]$/.test(opts.pa || '') ? (opts.pa === '0' ? '' : opts.pa) : '2'; PB = opts.pb === '0' ? '0' : '1'; PT = /^[1-6]$/.test(opts.pt || '') ? opts.pt : '5'; PM = /^[0-9a-d]$/.test(opts.pm || '') ? opts.pm : 'd'; CLOSE = /^[789a-d]$/.test(PM); SHADE = PM === 'a' || PM === 'c' || (PM === 'd' && opts.dg !== '0'); RW = /^[012]$/.test(opts.rw || '') ? opts.rw : '1';
    var ph = /^[A-N]$/.test(opts.ph || '') ? opts.ph : 'N', isCalm = narrow; st.calm = isCalm;
    DKCALM = !narrow && opts.dk !== 'old';
    st.sm = /^[ABCD]$/.test(opts.sm || '') ? opts.sm : 'A';
    var tdK = Object.keys(M.today).sort(function (a, b) { return M.today[b] - M.today[a]; });
    var hdr = '<header class="pr-hd"><div class="pr-hdt"><h1 class="pr-h1">Progress</h1><div class="pr-sub"><span class="pr-today' + (M.todayT ? ' pr-on' : '') + '">Today · ' + (M.todayT ? hm(M.todayT) : 'nothing yet') + '</span>' +
      tdK.map(function (k) { return '<span class="pr-chip">' + (SICON[k] || '') + ' ' + hm(M.today[k]) + '</span>'; }).join('') + '<span class="pr-dsep">·</span><span>' + hh(M.yearT) + ' this year</span></div></div>' +
      '<div class="pr-hc"><button type="button" class="pr-btn" data-log="">Log session</button></div></header>';

    var inCol = B && sg && !narrow, inDrw = sg && !inCol;
    var right = inCol ? detail(sg, M, D, st) : nextUp(M, st, opts, L) + wins(M, st) + recent(M, st);

    var pvs = '<nav class="pr-pvw" aria-label="View">' + seg([['sk', 'Skills'], ['nu', 'Next up']], st.pv, 'data-pv') + '</nav>';
    var sheet = function () { return '<div class="pr-dbg" data-close aria-hidden="true"></div><div class="pr-drw">' + detail(sg, M, D, st) + '</div>'; };
    var html = isCalm ? calm(M, L, st, D, ph, av) + (sg ? sheet() : '') + logDialog(M, st) + (st.err ? '<div class="pr-toast" role="alert">' + esc(st.err) + '</div>' : '') + (st.cheer ? '<div class="pr-cheer" role="status"><i aria-hidden="true">✓</i>' + esc(st.cheer) + '</div>' : '') :
      (DKCALM && opts.dk !== '6' && (!st.qt || st.qt === 'q') ? dk7(M, st, D) + (sg ? sheet() : '') : DKCALM && opts.dk !== '6' ? '<div class="pr-d7sub">' + calm(M, L, st, D, ph, av) + '</div>' + (sg ? sheet() : '') : DKCALM ? '<div class="pr-dk">' + '<div class="pr-dkl">' + calm(M, L, st, D, ph, av) + areasDesk(M, D, st, av) + '<div class="pr-dkyr">' + strip(M, st, opts) + '</div></div><div class="pr-rc pr-dkr pr-v-nu' + (inCol ? ' pr-hasdet' : '') + '">' + right + '</div></div>' :
      hdr + pvs + '<div class="pr-body' + (B ? ' pr-pB' : ' pr-pA') + '"><div class="pr-lc">' + strip(M, st, opts) + '<div class="pr-lrow">' + skills(M, st, opts, L) + areasDesk(M, D, st, av) + '</div></div><div class="pr-rc pr-v-nu' + (inCol ? ' pr-hasdet' : '') + '">' + right + '</div></div>') +
      (inDrw ? sheet() : '') + logDialog(M, st) +
      (st.err ? '<div class="pr-toast" role="alert">' + esc(st.err) + '</div>' : '') + (st.cheer ? '<div class="pr-cheer" role="status"><i aria-hidden="true">✓</i>' + esc(st.cheer) + '</div>' : '');

    var fa = root.ownerDocument && root.ownerDocument.activeElement, fk = null, fs = null;
    if (fa && root.contains(fa) && fa.tagName === 'INPUT') { fk = ['data-ln', 'data-lmi', 'data-ld'].filter(function (a) { return fa.hasAttribute(a); })[0]; try { fs = fa.selectionStart; } catch (e) { fs = null; } }
    root.className = 'pg pg-progress pr-p1' + (opts.p1 || 'A') + ' pr-ph' + ph + ' pr-av' + av + ' pr-p3' + (opts.p3 || 'A') + ' pr-p4' + (opts.p4 || 'A') + (narrow ? ' pr-narrow' : '') + (isCalm ? ' pr-calm pr-tab-' + st.tab : DKCALM && opts.dk !== '6' && (!st.qt || st.qt === 'q') ? ' pr-calm pr-dk7on' + (sg ? ' pr-d7drwon' : '') : DKCALM && opts.dk !== '6' ? ' pr-calm pr-narrow pr-dk7on pr-d7subon pr-tab-' + st.tab : DKCALM ? ' pr-calm pr-dkcalm pr-tab-' + st.tab : ' pr-pv-' + st.pv);
    root.innerHTML = html;
    if (fk) { var ni = root.querySelector('[' + fk + ']'); if (ni) { ni.focus(); if (fs != null) try { ni.setSelectionRange(fs, fs); } catch (e) {  } } }
    if (!root.__pwired) { root.__pwired = true; wire(root); }
  }
  function cheer(root, act, h) {
    var st = root.__pst, D0 = applyOverrides(root.__pdata, st), M0 = model(D0, st), was = qShow(M0), had = !!was.days[M0.T];
    act();
    var M1 = model(applyOverrides(root.__pdata, st), st), now = qShow(M1);
    st.cheer = '+' + hm(h) + (had ? ' · ' + hh(now.h) + ' this quarter' : ' · day ' + now.n + ' this quarter');
    redraw(root); clearTimeout(root.__pchT); root.__pchT = setTimeout(function () { st.cheer = ''; redraw(root); }, 2600);
  }
  function isNarrow(root) { var w = root.clientWidth; return w > 0 && w <= 640; }
  function redraw(root) { render(root, root.__pdata, root.__popts, root.__papi); }
  function fail(root, msg) {
    var st = root.__pst; st.err = msg; redraw(root);
    clearTimeout(root.__perrT); root.__perrT = setTimeout(function () { if (st.err === msg) { st.err = ''; redraw(root); } }, 4000);
  }
  function call(root, kind, payload) { var api = root.__papi; try { return Promise.resolve(api.write(kind, payload)); } catch (e) { return Promise.reject(e); } }

  function localMarks(k) { try { var m = JSON.parse(localStorage.getItem('pr_local_marks') || '{}')[k] || {}; Object.keys(m).forEach(function (id) { m[id] = Object.assign({}, m[id], { ok: true, dev: true }); }); return m; } catch (x) { return {}; } }
  function keepMarks(st) { try { var o = {}; ['favs', 'started', 'song'].forEach(function (k) { o[k] = {}; Object.keys(st[k]).forEach(function (id) { var v = st[k][id]; if (v.dev) o[k][id] = k === 'favs' ? { prio: v.prio } : k === 'song' ? { v: v.v } : {}; }); }); localStorage.setItem('pr_local_marks', JSON.stringify(o)); } catch (x) {  } }
  function localLog() { try { return JSON.parse(localStorage.getItem('pr_local_log') || '[]').map(function (e) { return { d: e.d, s: e.s, h: e.h, n: e.n || '', local: true, ok: true, dev: true }; }); } catch (x) { return []; } }
  function keepLocal(st) { try { localStorage.setItem('pr_local_log', JSON.stringify(st.added.filter(function (x) { return x.dev; }).map(function (x) { return { d: x.d, s: x.s, h: x.h, n: x.n }; }))); } catch (x) {  } }
  function doLog(root, subj, date, minutes, note) {
    var st = root.__pst, h = Math.round(minutes) / 60;
    var payload = { subject: subj, date: date, minutes: Math.round(minutes), hours: Math.round(h * 100) / 100, note: HABIT[subj] ? '' : (note || ''), target: HABIT[subj] ? 'habit' : 'study' };
    if (SUBJ_HE[subj]) payload.subjectHe = SUBJ_HE[subj];
    if (HABIT[subj]) payload.habitField = HABIT[subj];
    var entry = { d: date, s: subj, h: h, n: payload.note, local: true, ok: false };
    st.added.push(entry);
    call(root, 'logHours', payload).then(function () { entry.ok = true; entry.dev = true; keepLocal(st); }, function () {
      var i = st.added.indexOf(entry); if (i >= 0) st.added.splice(i, 1);
      fail(root, 'Could not save ' + subj + ' session (' + hm(h) + ') — not logged.');
    });
    return entry;
  }
  function wire(root) {
    root.addEventListener('click', function (e) {
      var st = root.__pst, t = e.target, b, D = root.__pdata;
      if (!t || !t.closest) return;
      if ((b = t.closest('[data-dday]'))) { var kt = root.querySelector('.pr-dkeyD'); if (kt) { kt.querySelector('.pr-dkt').textContent = b.getAttribute('data-dday'); kt.classList.add('on'); clearTimeout(root.__dkt); root.__dkt = setTimeout(function () { kt.classList.remove('on'); }, 2500); } return; }
      if ((b = t.closest('[data-dd]'))) { var id = b.getAttribute('data-dd'); st.pop = st.pop === id ? null : id; redraw(root); return; }
      if ((b = t.closest('[data-ddv]'))) { var pv = b.getAttribute('data-ddv').split('|'); if (pv[0] === 'strip') st.strip = pv[1]; else if (pv[0] === 'wy') st.wy = pv[1]; st.pop = null; redraw(root); return; }
      if (st.pop && !t.closest('.pr-pop')) { st.pop = null; redraw(root); }
      if ((b = t.closest('[data-am]'))) { st.am = b.getAttribute('data-am') === 'wins' ? 'wins' : 'time'; redraw(root); return; }
      if ((b = t.closest('[data-rt]'))) { st.rt = b.getAttribute('data-rt'); redraw(root); return; }
      if ((b = t.closest('[data-pf]'))) { var pk = b.getAttribute('data-pf'), A8 = qAreas(model(applyOverrides(D, st), st)), ix = A8.map(function (a) { return a.k; }).indexOf(pk), op = ix >= 0 && A8.length % 2 === 0 ? A8[(ix + A8.length / 2) % A8.length].k : null; st.pfocus = st.pfocus === pk ? null : pk; void op; PFOC = st.pfocus; redraw(root); return; }
      if ((b = t.closest('[data-parea]'))) { st.parea = b.getAttribute('data-parea') || null; redraw(root); return; }
      if ((b = t.closest('[data-win]'))) { var wi = +b.getAttribute('data-win'); st.wsel = st.wsel === wi ? null : wi; redraw(root); return; }
      if ((b = t.closest('[data-bt]'))) { st.bt = b.getAttribute('data-bt'); st.btAll = false; redraw(root); return; }
      if ((b = t.closest('[data-btall]'))) { st.btAll = b.getAttribute('data-btall') === '1'; redraw(root); return; }
      if ((b = t.closest('[data-qt]'))) { st.qt = b.getAttribute('data-qt'); st.sel = null; st.wsel = null; st.parea = null; redraw(root); return; }
      if ((b = t.closest('[data-qq]'))) { st.qq = +b.getAttribute('data-qq'); redraw(root); return; }
      if ((b = t.closest('[data-mg]'))) { st.mg = b.getAttribute('data-mg'); try { localStorage.setItem('prmg', st.mg); } catch (x) {} redraw(root); return; }
      if ((b = t.closest('[data-tab]'))) { st.tab = b.getAttribute('data-tab'); st.sel = null; st.dsub = null; redraw(root); return; }
      if ((b = t.closest('[data-pv]'))) { st.pv = b.getAttribute('data-pv'); redraw(root); return; }
      if ((b = t.closest('[data-dsub]'))) { st.dsub = b.getAttribute('data-dsub'); redraw(root); return; }
      if (t.closest('[data-dback]')) { st.dsub = null; redraw(root); return; }
      if ((b = t.closest('[data-open]'))) { var k = b.getAttribute('data-open'); st.dsub = null; st.sel = st.sel === k && !t.closest('.pr-nr') ? null : k; redraw(root); return; }
      if (t.closest('[data-close]')) { st.sel = null; st.dsub = null; redraw(root); return; }
      if ((b = t.closest('[data-nx]'))) { var nk = b.getAttribute('data-nx'); st.nx[nk] = !st.nx[nk]; redraw(root); return; }
      if (t.closest('[data-more]')) { st.nuAll = true; redraw(root); return; }
      if ((b = t.closest('[data-fav]'))) {
        var fid = b.getAttribute('data-fav'), on = !b.classList.contains('pr-on'), g0 = goalById(D, fid), prevOv = st.favs[fid];
        var curPrio = prevOv ? prevOv.prio : (g0 && g0.prio) || null;
        if (on && curPrio !== 'High') st.prevPrio[fid] = curPrio || 'Medium';
        var prio = on ? 'High' : (st.prevPrio[fid] || 'Medium');
        var ov = st.favs[fid] = { prio: prio, ok: false, dev: true }; keepMarks(st);
        call(root, 'setFav', { goalId: fid, on: on, prio: prio }).then(function () { ov.ok = true; }, function () {
          if (st.favs[fid] === ov) { if (prevOv) st.favs[fid] = prevOv; else delete st.favs[fid]; keepMarks(st); }
          fail(root, 'Could not ' + (on ? 'star' : 'unstar') + ' goal — reverted.');
        });
        redraw(root); return;
      }
      if ((b = t.closest('[data-start]'))) {
        var sid = b.getAttribute('data-start'); if (st.started[sid]) return;
        var so = st.started[sid] = { ok: false, dev: true }; keepMarks(st);
        call(root, 'startGoal', { goalId: sid }).then(function () { so.ok = true; redraw(root); }, function () { if (st.started[sid] === so) { delete st.started[sid]; keepMarks(st); } fail(root, 'Could not start goal — try again.'); });
        redraw(root); return;
      }
      if ((b = t.closest('[data-song]'))) {
        var sp = b.getAttribute('data-song').split('|'), gid = sp[0], gs = goalById(D, gid), prevS = st.song[gid];
        var cur = prevS ? prevS.v : (gs && gs.now) || '', nm = cur === sp[1] ? '' : sp[1];
        var so2 = st.song[gid] = { v: nm, ok: false, dev: true }; keepMarks(st);
        call(root, 'setSong', { goalId: gid, name: nm }).then(function () { so2.ok = true; }, function () { if (st.song[gid] === so2) { if (prevS) st.song[gid] = prevS; else delete st.song[gid]; keepMarks(st); } fail(root, 'Could not change song — reverted.'); });
        redraw(root); return;
      }
      if ((b = t.closest('[data-quick]'))) { var q = b.getAttribute('data-quick').split('|'); cheer(root, function () { doLog(root, q[1], todayOf(D), +q[0], ''); }, +q[0] / 60); return; }
      if ((b = t.closest('[data-log]'))) {
        var s0 = b.getAttribute('data-log') || (st.sel && (function () { var g = model(applyOverrides(D, st), st).all[st.sel]; return g && g.subs[0]; })()) || 'Ukulele';
        st.log = { s: s0, d: todayOf(D), m: 30, n: '' }; redraw(root);
        var dl = root.querySelector('.pr-dlg [data-lm="30"]'); if (dl && dl.focus) dl.focus(); return;
      }
      if (t.closest('[data-logx]') || (t.hasAttribute && t.hasAttribute('data-ovbg'))) { st.log = null; redraw(root); return; }
      if (!st.log) return;
      if ((b = t.closest('[data-ls]'))) { st.log.s = b.getAttribute('data-ls'); redraw(root); return; }
      if ((b = t.closest('[data-ldq]'))) { st.log.d = b.getAttribute('data-ldq'); st.log.dRaw = null; redraw(root); return; }
      if ((b = t.closest('[data-lm]'))) { st.log.m = +b.getAttribute('data-lm'); st.log.mRaw = null; redraw(root); return; }
      if (t.closest('[data-lsave]')) {
        var Lg = st.log; if (!Lg.s || !(Lg.m > 0)) return;
        st.log = null; cheer(root, function () { doLog(root, Lg.s, Lg.d || todayOf(D), Lg.m, Lg.n); }, Lg.m / 60);
        return;
      }
    });
    root.addEventListener('input', function (e) {
      var st = root.__pst, t = e.target; if (!st.log || !t.hasAttribute) return;
      if (t.hasAttribute('data-ln')) st.log.n = t.value;
      else if (t.hasAttribute('data-lmi')) {
        st.log.mRaw = t.value; st.log.m = Math.max(0, Math.min(600, Math.round(+t.value) || 0));
        var sv = root.querySelector('[data-lsave]'); if (sv) sv.disabled = !(st.log.m > 0);
        Array.prototype.forEach.call(root.querySelectorAll('.pr-dlg [data-lm]'), function (x) { x.classList.toggle('pr-on', +x.getAttribute('data-lm') === st.log.m); });
      } else if (t.hasAttribute('data-ld')) {
        st.log.dRaw = t.value; if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) st.log.d = t.value;
        Array.prototype.forEach.call(root.querySelectorAll('.pr-dlg [data-ldq]'), function (x) { x.classList.toggle('pr-on', x.getAttribute('data-ldq') === st.log.d); });
      }
    });

    if (root.ownerDocument && root.ownerDocument.defaultView && root.ownerDocument.defaultView.ResizeObserver) {
      try { new root.ownerDocument.defaultView.ResizeObserver(function () { if (root.__pdata && isNarrow(root) !== root.__pst.narrow) redraw(root); }).observe(root); } catch (e) {  }
    }

    var drag = null, ptY = function (e) { var p = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e; return +p.clientY || 0; };
    root.addEventListener('touchstart', function (e) {
      var t = e.target, st = root.__pst; if (!st.calm || !st.sel || !t || !t.closest) return;
      var h = t.closest('.pr-grab, .pr-dhd'), sh = h && h.closest('.pr-drw'); if (!sh) return;
      drag = { y0: ptY(e), dy: 0, el: sh };
    }, { passive: true });
    root.addEventListener('touchmove', function (e) { if (!drag) return; drag.dy = Math.max(0, ptY(e) - drag.y0); drag.el.style.transform = drag.dy ? 'translateY(' + drag.dy + 'px)' : ''; }, { passive: true });
    var endDrag = function () {
      if (!drag) return; var d = drag; drag = null;
      if (d.dy > 80) { var st = root.__pst; st.sel = null; st.dsub = null; redraw(root); } else d.el.style.transform = '';
    };
    root.addEventListener('touchend', endDrag); root.addEventListener('touchcancel', endDrag);
    var onEsc = function (e) {
      if (!root.isConnected) { document.removeEventListener('keydown', onEsc); return; }
      var st = root.__pst; if (e.key !== 'Escape') return;
      if (st.log) st.log = null; else if (st.pop) st.pop = null; else if (st.sel) { st.sel = null; st.dsub = null; } else return;
      redraw(root);
    };
    if (root.__pesc) document.removeEventListener('keydown', root.__pesc);
    root.__pesc = onEsc; document.addEventListener('keydown', onEsc);
  }

  window.PAGES = window.PAGES || {};
  window.PAGES.progress = {
    options: [
      { id: 'ph', title: 'טלפון', why: 'בטלפון: הכל במסך אחד ורגוע — היום, השבוע, השנה, כל מטרה עם שלב והתקדמות, התחומים והניצחון האחרון', choices: [
        { v: 'M', label: 'חדש 1 · גרף קטן לכל מטרה', desc: 'למעלה: קו השעות וימי הרבעון, קטנים. בכל שורה: קו השעות של המטרה עם נקודה' },
        { v: 'N', label: 'חדש 2 · קו לכל מטרה', desc: 'למעלה: קו לכל מטרה מאפס, בסוף כל קו נקודה עם השם והשעות. מתחת: ימי הרבעון, קטנים' },
        { v: 'J', label: '1 · ימים ברבעון', desc: 'למעלה: כל יום שתרגלת ברבעון נצבע ירוק. מתחת: שורה אחת לכל דבר ברבעון' },
        { v: 'K', label: '2 · שעות לכל מטרה', desc: 'למעלה: כמה שעות הלכו לכל מטרה ברבעון. מתחת: אותן שורות' },
        { v: 'L', label: '3 · שעות שמצטברות', desc: 'למעלה: קו השעות שגדל לאורך הרבעון. מתחת: אותן שורות' },
        { v: 'G', label: 'ישן · רק הרבעון', desc: 'המטרות של הרבעון: מה זה, איפה אני, הצעד הבא. מה שהשגתי והמחשבות לטווח ארוך מאחורי לחיצה אחת' },
        { v: 'H', label: 'ישן · שלושה טאבים', desc: 'Quarter · Achieved · Ideas. כל מסך עונה על דבר אחד' },
        { v: 'I', label: 'ישן · ציר שנה', desc: 'Q1–Q4 בשורה. הרבעון הנוכחי פתוח; לחיצה על רבעון אחר מראה מה תכננת בו ואיך זה נגמר' },
        { v: 'D', label: 'ישן · כמו היום, מינימלי', desc: 'בלי טאבים: רצועת השנה, שורת מספרים אחת, שורה קטנה לכל מטרה, שורת תחומים, הניצחון האחרון ומה הבא' },
        { v: 'E', label: 'ישן · צ׳יפים לפי תחום', desc: 'כמו Travel 1: המטרות, ואז שורה לכל תחום עם צ׳יפים קטנים (● עכשיו, ✓ השגתי, הבא). מתג Area / Status' },
        { v: 'F', label: 'ישן · רק המטרות', desc: 'גרף 7 ימים, המטרות, שורת תחומים, ו-2 מספרים שפותחים את הניצחונות ואת הבא בתור' },
        { v: 'A', label: 'Goal cards', desc: 'היום · 7 ימים · השנה, רצועת השנה, כרטיס רגוע לכל מטרה (שלב, פס, שעות, ＋ לרישום מהיר), תחומים' },
        { v: 'B', label: 'Week first', desc: 'המספרים, גרף 7 ימים, רצועת השנה, רשימת מטרות קצרה עם פס דק, תחומים' },
        { v: 'C', label: 'Rings', desc: 'המספרים, רצועת השנה, טבעת התקדמות לכל מטרה, תחומים' }], def: 'N', rec: 'N' },
      { id: 'pb', title: 'איזון בין תחומים', why: 'כמה כל הישג שוקל בבסיס העלה', when: { pa: ['1', '2'] }, choices: [
        { v: '1', label: 'מאוזן', desc: 'הישג גדול שווה יותר, כל הישג נוסף באותו תחום מוסיף קצת פחות' },
        { v: '0', label: 'ספירה', desc: 'כל הישג שווה אחד' }], def: '1', rec: '1' },
      { id: 'pt', title: 'קצה העלה (הרבעון)', why: 'כמה הרבעון מאריך את העלה', when: { pa: ['1', '2'] }, choices: [
        { v: '1', label: '1 · תקרה', desc: 'הרבעון מוסיף לכל היותר הישג גדול אחד, לפי ימים' },
        { v: '2', label: '2 · לפי מטרה', desc: 'מה שהמטרה תהיה שווה כשתושלם, כפול כמה ממנה נעשה' },
        { v: '3', label: '3 · נקודה', desc: 'האורך רק הישגים, הימים כנקודה בקצה' },
        { v: '4', label: '4 · שבועות', desc: 'כל שבוע ברבעון שעבדת בו מוסיף, 13 שבועות = הישג גדול אחד' },
        { v: '5', label: '5 · מטרה + התקדמות (קו) · בחרת', desc: 'מסגרת מקווקוות = כמה המטרות של הרבעון יוסיפו כשיושלמו, מילוי = כמה התקדמת' },
        { v: '6', label: '6 · מטרה + התקדמות (בהיר)', desc: 'כמו 5, המסגרת כמילוי בהיר מאוד' }], def: '5', rec: '5' },
      { id: 'pm', title: 'העלים במסך הראשי', why: 'האם העלים מופיעים כבר במסך הראשון של Progress', when: { ph: ['N'] }, choices: [
        { v: '0', label: '0 · רק בלחיצה', desc: 'כמו היום: לחיצה על 23 days פותחת אותם' },
        { v: '1', label: '1 · למטה', desc: 'בחלל הריק מתחת לשורות' },
        { v: '2', label: '2 · במקום גרף השעות', desc: 'מתחת לרשת הימים, השעות נשארות בשורות' },
        { v: '3', label: '3 · ליד גרף השעות', desc: 'שניהם קטנים, זה לצד זה' },
        { v: '4', label: '4 · עלים ראשונים', desc: 'עלים גדולים למעלה, ימים מתחת, בלי גרף שעות' },
        { v: '5', label: '5 · עלים, ימים, גרף קטן', desc: 'אותו סדר, גרף השעות קטן שלישי' },
        { v: '6', label: '6 · עלים, ימים, קו בשורה', desc: 'בלי גרף, קו קטן לכל מטרה בשורה שלה' },
        { v: '7', label: '7 · עלים לצד הימים', desc: 'עלים מצד אחד, 23 ימים ואחוזים לידם, רשת מתחת' },
        { v: '8', label: 'A · עלים, שמות צמודים, קו בשורה', desc: 'כמו 6, השמות צמודים לעלים והקווים רגועים' },
        { v: '9', label: 'C · עלים בצד + קו בשורה', desc: 'החלק העליון של 7 עם קו קטן בכל שורה' },
        { v: 'a', label: '1 · עלים בצד, ימים לפי זמן', desc: 'יום קצר בהיר, יום ארוך כהה, רשת קטנה' },
        { v: 'b', label: '2 · עלים בצד, ימים בירוק אחד', desc: 'כמו 1, כל יום באותו ירוק' },
        { v: 'c', label: '3 · כמו 1 + קו בשורה', desc: 'ימים לפי זמן וקו קטן בכל מטרה' },
        { v: 'd', label: 'עלים במרכז, ימים קטנים · בחרת', desc: 'עלים גדולים במרכז, רשת ימים קטנה לפי זמן, בלי מספר' }], def: 'd', rec: 'd' },
      { id: 'dg', title: 'צבע הימים', why: 'האם כל יום ברשת מקבל גוון לפי הזמן שעשית בו', when: { pm: ['d'] }, choices: [
        { v: '1', label: 'לפי זמן', desc: 'קצר בהיר, ארוך כהה' },
        { v: '0', label: 'ירוק אחד', desc: 'כל יום באותו ירוק' }], def: '1', rec: '1' },
      { id: 'rw', title: 'שורות המטרות', why: 'מה רואים בכל שורת מטרה', when: { pm: ['d'] }, choices: [
        { v: '0', label: '1 · רק זמן', desc: 'רק שעות (או ימים)' },
        { v: '1', label: '2 · זמן + ימים + קו · בחרת', desc: 'שעות, ימים מתחת וקו מצטבר' },
        { v: '2', label: '3 · זמן + ימים + עמודות', desc: 'שעות, ימים מתחת ועמודה לכל שבוע' }], def: '1', rec: '1' },
      { id: 'nw', title: 'סכומי הון בהישגים', why: 'הפיננסים נעולים בסיסמה, אבל הישגים כמו Net worth נראים במדף', when: { ph: ['N'] }, choices: [
        { v: '1', label: 'להראות', desc: 'כמו בתמונה' },
        { v: '0', label: 'להסתיר', desc: 'בלי ההישגים של Net worth' }], def: '1', rec: '1' },
      { id: 'pa', title: 'איפה אני מושך ברבעון', why: 'עלה לכל תחום: בהיר = כמה השגתי בו, ירוק = כמה ימים עבדתי עליו ברבעון', when: { ph: ['N'] }, choices: [
        { v: '0', label: 'בלי', desc: 'כמו היום' },
        { v: '1', label: '1 · קטן במסך הראשי', desc: 'העלים מתחת לשורות המטרות' },
        { v: '2', label: '2 · נפתח מהימים', desc: 'לחיצה על "23 days you showed up" פותחת מסך עם העלים' }], def: '2', rec: '2' },
      { id: 'sm', title: 'שורת סיכום', why: 'השורה העליונה בטלפון: כמה תרגלתי היום, ב-7 הימים האחרונים והשנה', choices: [
        { v: 'A', label: 'Tiles', desc: 'שלוש משבצות שוות: היום · 7 ימים · השנה' },
        { v: 'B', label: 'One big number', desc: 'מספר גדול אחד — שעות השנה, ולידו היום ו-7 ימים בקטן' },
        { v: 'C', label: 'Week bars', desc: '7 הימים האחרונים כמספר גדול + גרף עמודות לכל יום (היום מודגש), והיום · השנה בשורה קטנה' },
        { v: 'D', label: 'Rings', desc: 'טבעות מול יעד: היום מול 20 דק׳, 7 ימים מול 2h 20m, ושעות השלב של המטרות מול היעד שלהן' }], def: 'A', rec: 'C' },
      { id: 'p1', title: 'פרטי מטרה (מחשב)', why: 'מה קורה כשלוחצים על מטרה', choices: [
        { v: 'A', label: 'חלון צף', desc: 'הפרטים נפתחים בחלון שצף מעל הצד הימני של הדף' },
        { v: 'B', label: 'במקום העמודה הימנית', desc: 'העמודה הימנית מתחלפת בפרטי המטרה, ו-× מחזיר אותה' }], def: 'A', rec: 'B' },
      { id: 'p3', title: 'גרף השנה (מחשב)', why: 'איך נראה גרף הפעילות של השנה', choices: [
        { v: 'A', label: 'פס אחד', desc: 'פס אחד לכל השנה, משבצת לכל יום, עם בחירה של מיומנות' },
        { v: 'B', label: 'שורה לכל מיומנות', desc: 'שורה נפרדת לכל מיומנות, משבצת לכל שבוע' }], def: 'A', rec: 'B' },
      { id: 'p4', title: 'Next up (מחשב)', why: 'איך מוצגות המטרות הבאות בתור', choices: [
        { v: 'A', label: 'שורה אחת', desc: 'רק המטרה הבאה בשורה אחת. השאר ברשימת המיומנויות' },
        { v: 'B', label: 'רשימה', desc: 'כל המטרות הבאות ברשימה: קודם המסומנות בכוכב, אחר כך לפי נושא' }], def: 'A', rec: 'B' },
      { id: 'av', title: 'ויזואליזציית תחומים', why: 'לאיזה תחומים אני נמשך (שעות השנה) ואיפה אני חזק (ניצחונות) — כולל תחומים ריקים', choices: [
        { v: 'A', label: 'Radar', desc: 'גרף עכביש ממולא, 7 צירים, שם וערך בכל פינה' },
        { v: 'B', label: 'Bars', desc: 'פסים אופקיים ממוינים, הערך בסוף כל פס' },
        { v: 'C', label: 'Donut', desc: 'טבעת עם חלק לכל תחום ומקרא צ׳יפים' },
        { v: 'D', label: 'Time vs Wins', desc: 'שתי עמודות זו לצד זו: שעות השנה מול ניצחונות, לכל תחום' },
        { v: 'E', label: 'היום → לאן', desc: 'כחול: איפה אני היום (כל ההישגים). כתום: לאן אני מתקדם על אותם תחומים (שעות 2026)' }], def: 'A', rec: 'B' },
      { id: 'ae', title: 'סגנון "היום → לאן"', why: 'איך מציירים את היום מול לאן אני מתקדם (רק כשבחרת "היום → לאן")', when: { av: ['E'] }, choices: [
        { v: 'A', label: 'חצים', desc: 'צורת רדאר כחולה של היום, וחץ כתום החוצה רק בתחומים שהתקדמת בהם' },
        { v: 'B', label: 'צל', desc: 'צורת רדאר כחולה של היום, ומאחוריה צורה כתומה רכה של לאן אתה גדל' },
        { v: 'C', label: 'פסים', desc: 'שורה לכל תחום: פס כחול = היום, המשך כתום = ההתקדמות השנה. הכי קל לקרוא מספרים' },
        { v: 'D', label: 'פרחים', desc: 'עלה לכל תחום: כחול = היום, קצה כתום = ההתקדמות השנה' }], def: 'D', rec: 'D' },
      { id: 'al', title: 'מספרים ליד התחומים', why: 'מה כתוב ליד שם התחום ב"היום → לאן" (בחצים, צל ופרחים)', when: { av: ['E'] }, choices: [
        { v: 'A', label: 'שם בלבד', desc: 'רק שם ואייקון. הגרף עצמו מספר את הסיפור' },
        { v: 'B', label: 'רק ההתקדמות', desc: 'שם, ומתחתיו בכתום רק מה שהתווסף השנה (+57h / +1)' },
        { v: 'C', label: 'היום + התקדמות', desc: 'שם, ומתחתיו 6 בכחול ו-+57h בכתום, בלי חץ' }], def: 'B', rec: 'B' }
    ],
    render: render,
    _model: model,
    _areas: function (D) { return areasOf(model(D, { added: [] }), D); }
  };
})();
export const progress = window.PAGES.progress
