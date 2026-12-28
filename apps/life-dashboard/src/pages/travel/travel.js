import './travel.geo.js'
import './travel.dots.js'
import { geoOrthographic, geoPath, geoGraticule10 } from 'd3-geo'
import { feature } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'

window.TRAVEL_GLOBE = { orth: geoOrthographic, path: geoPath, grat: geoGraticule10, feats: feature(world, world.objects.countries).features.filter(function (f) { return f.properties.name !== 'Antarctica'; }) };

(function () {
  window.PAGES = window.PAGES || {};
  var REG = ['Europe', 'Asia', 'Africa', 'South America', 'Central America', 'North America', 'Oceania', 'Other'];
  var TYPES = ['Nature', 'City', 'Ski', 'Beach', 'Other'];
  var STATUSES = ['Dream', 'Planning', 'Booked', 'Done'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAY = 864e5;
  var VB0 = [28, 24, 932, 422];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pd = function (s) { var p = String(s).slice(0, 10).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); };
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  function todayStr(data) {
    if (data && data.asOf && window.__TV_TODAY) return String(window.__TV_TODAY);
    var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  }
  function cp(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }
  var isUpSt = function (s) { return s === 'Planning' || s === 'Booked'; };
  function geoC(name) { var G = window.TRAVEL_GEO, n = String(name || '').trim().toLowerCase(); return G && n ? G.c.filter(function (c) { return c.n.toLowerCase() === n; })[0] : null; }
  function regionOf(data, name) {
    var c = geoC(name); if (c) return c.r;
    var dm = data.dreamMap || {}, k = Object.keys(dm).filter(function (x) { return x.toLowerCase() === String(name || '').trim().toLowerCase(); })[0];
    if (k && geoC(dm[k][0])) return geoC(dm[k][0]).r;
    var t = (data.trips || []).filter(function (x) { return String(x.name).toLowerCase() === String(name || '').trim().toLowerCase() && x.region; })[0];
    return t ? t.region : null;
  }
  function durOf(a, b) { if (!a || !b || b < a) return ''; var n = Math.round((pd(b) - pd(a)) / DAY) + 1; return n + (n === 1 ? ' day' : ' days'); }

  function model(root) {
    var X = root._tv, data = X.data, S = X.S, dm = data.dreamMap || {};
    var trips = (data.trips || []).concat(S.added).map(function (t) { var o = cp(t); if (S.over[t.id] && !t.pend) o.status = S.over[t.id]; return o; });
    var been = {}, list = {}, rowBy = {};
    trips.forEach(function (t) {
      rowBy[t.name] = t;
      (dm[t.name] || [t.name]).forEach(function (n) {
        if (t.status === 'Done') been[n] = t;
        else if (t.status) (list[n] = list[n] || []).push(t);
      });
    });
    var today = pd(todayStr(data));
    var cal = (data.upcoming || []).filter(function (u) { return pd(u.end || u.start) >= today; });
    var up = trips.filter(function (t) { return isUpSt(t.status); }).map(function (t) {
      return { id: t.id, source: 'notion', title: t.name, sub: '', country: (dm[t.name] || [t.name])[0], region: t.region, start: t.start || null, end: t.end || null, note: [t.status, t.duration].filter(Boolean).join(' · '), row: t };
    });
    var calRows = [];
    cal.forEach(function (c) {
      var hit = up.filter(function (n) { return n.country === c.country || n.title === c.country; })[0];
      if (hit) { hit.start = hit.start || c.start; hit.end = hit.end || c.end; hit.cal = true; hit.sub = c.title; hit.row.start = hit.row.start || c.start; return; }
      var o = cp(c); o.title = c.country || c.title; o.sub = c.title !== o.title ? c.title : ''; o.unsaved = true; up.push(o);
      calRows.push({ id: c.id, calId: c.id, source: 'calendar', name: o.title, sub: o.sub, status: 'Upcoming', region: c.region || regionOf(data, o.title) || 'Other', types: [], style: [], duration: '', notes: '', note: c.note || '', start: c.start, end: c.end });
    });
    up.sort(function (a, b) { return (a.start ? pd(a.start) : 9e15) - (b.start ? pd(b.start) : 9e15); });
    var upC = {}; up.forEach(function (u) { if (u.country && !upC[u.country]) upC[u.country] = u; });
    var pt = {};
    Object.keys(list).forEach(function (n) { if (!been[n] && !upC[n] && list[n].every(function (t) { return PLACE_XY[t.name]; })) pt[n] = PLACE_XY[list[n][0].name]; });
    var calBy = {}; calRows.forEach(function (r) { calBy[r.name] = r; });
    return { trips: trips, rows: trips.concat(calRows), calBy: calBy, been: been, list: list, pt: pt, rowBy: rowBy, up: up, upC: upC, today: today };
  }
  function citiesOf(t) {
    return String(t.notes || '').split(',').map(function (s) { var m = s.trim().match(/^([^(]+?)\s*(\((.*)\))?$/); return m ? { city: m[1].trim(), extra: m[3] || '' } : null; }).filter(function (c) { return c && c.city && !/^marked from/i.test(c.city); });
  }
  function fmtRange(a, b) {
    if (!a) return 'No dates yet';
    var A = new Date(pd(a)), B = b ? new Date(pd(b)) : null;
    var s = MON[A.getUTCMonth()] + ' ' + A.getUTCDate();
    if (B && +B !== +A) s += '–' + (B.getUTCMonth() === A.getUTCMonth() ? '' : MON[B.getUTCMonth()] + ' ') + B.getUTCDate();
    s += ', ' + (B || A).getUTCFullYear();
    if (B) { var n = Math.round((+B - +A) / DAY); if (n > 0) s += ' · ' + n + (n === 1 ? ' night' : ' nights'); }
    return s;
  }
  function shortD(a) { var A = new Date(pd(a)); return MON[A.getUTCMonth()] + ' ' + A.getUTCDate(); }
  function inDays(d, today) { var n = Math.round((pd(d) - today) / DAY); return n <= 0 ? 'now' : n === 1 ? 'tomorrow' : n < 60 ? 'in ' + n + ' days' : 'in ' + Math.round(n / 30) + ' months'; }
  function countryOf(root, name) { var dm = root._tv.data.dreamMap || {}; return dm[name] ? dm[name][0] : name; }

  function twoState(name, st, ctx) {
    var b = function (s, on, ic, lb) { return '<button data-a="set" data-n="' + esc(name) + '" data-ctx="' + ctx + '" data-s="' + s + '" class="' + (on ? 'tv-on' : '') + '" aria-pressed="' + on + '" aria-label="' + lb + '" title="' + lb + '"><i class="tv-li" aria-hidden="true">' + ic + '</i><span class="tv-lt">' + lb + '</span></button>'; };
    return '<span class="tv-two" role="group" aria-label="Status of ' + esc(name) + '">' + b('Done', st === 'Done', '✓', 'Been there') + b('Dream', !!st && st !== 'Done', '☆', 'On the list') + '</span>';
  }

  function rowCtl(t, ctx) {
    if (t.source === 'calendar') return '<button class="tv-link" data-a="saveup" data-id="' + esc(t.calId) + '" title="Save to Notion">Save<span class="tv-lx"> to Notion</span></button>';
    if (isUpSt(t.status)) return '<span class="tv-st">' + esc(t.status) + '</span>';
    return twoState(t.name, t.status, ctx);
  }
  function ddHtml(S) {
    var cur = S.grp === 'type' ? 'Trip type' : 'Continent';
    return '<span class="tv-ddw"><button class="tv-dd" data-a="dd" title="Group by" aria-haspopup="menu" aria-expanded="' + !!S.dd + '">' + cur + ' <span class="tv-car">▾</span></button>' +
      (S.dd ? '<div class="tv-menu" role="menu">' + [['cont', 'Continent'], ['type', 'Trip type']].map(function (x) { return '<button role="menuitem" data-a="grp" data-v="' + x[0] + '" class="' + (S.grp === x[0] ? 'tv-on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' : '') + '</span>';
  }
  function segHtml(S) {
    return '<span class="tv-seg" role="group" aria-label="Show">' + [['all', 'All'], ['been', 'Visited'], ['list', 'Wishlist']].map(function (x) { return '<button data-a="show" data-v="' + x[0] + '" class="' + (S.show === x[0] ? 'tv-on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span>';
  }

  var EU = null;
  function euBox(G) {
    if (EU) return EU;
    var xs = [], ys = [];
    G.c.forEach(function (c) { if (c.r === 'Europe' && ['Russia', 'Iceland', 'Turkey', 'Georgia', 'Armenia', 'Azerbaijan'].indexOf(c.n) < 0 || c.n === 'Georgia') { xs.push(c.c[0]); ys.push(c.c[1]); } });
    var x0 = Math.min.apply(null, xs) - 22, x1 = Math.max.apply(null, xs) + 22, y0 = Math.min.apply(null, ys) - 18, y1 = Math.max.apply(null, ys) + 18;
    var ar = VB0[2] / VB0[3], w = x1 - x0, h = w / ar; if (h < y1 - y0) { h = y1 - y0; w = h * ar; }
    EU = [Math.round(x0), Math.round((y0 + y1) / 2 - h / 2), Math.round(w), Math.round(h)];
    return EU;
  }
  function popCtl(M, name) {
    if (M.been[name]) return twoState(name, 'Done', 'map');
    var l = M.list[name] || [], b = l.filter(function (t) { return isUpSt(t.status); })[0];
    if (b) return '<span class="tv-st">' + esc(b.status) + '</span>';
    if (l.length) return twoState(name, 'Dream', 'map');
    if (M.calBy[name]) return '<span class="tv-badge">Upcoming</span>' + rowCtl(M.calBy[name], 'map');
    return twoState(name, '', 'map');
  }
  function mapHtml(root, M) {
    var X = root._tv, S = X.S, o = X.opts, G = window.TRAVEL_GEO;
    if (!G) return '<div class="tv-empty">Map data missing (travel.geo.js).</div>';
    var showB = S.show !== 'list', showL = S.show !== 'been';
    var vb = S.zoom === 'eu' ? euBox(G) : VB0, k = VB0[2] / vb[2];
    var q = S.q.trim().toLowerCase();
    var paths = G.c.map(function (c) {
      var b = showB && M.been[c.n], l = showL && M.list[c.n], u = showL && M.upC[c.n];
      var cls = 'tv-c';
      if (o.t1 === 'A') cls += b ? ' tv-is-been' : u ? ' tv-is-up' : l ? ' tv-is-list' : '';
      if (S.sel === c.n) cls += ' tv-is-sel';
      if (q && c.n.toLowerCase().indexOf(q) === 0) cls += ' tv-is-hit';
      var tip = c.n + (M.been[c.n] ? ' · been there' + (M.been[c.n].notes ? ' (' + M.been[c.n].notes + ')' : '') : '') + (M.list[c.n] ? ' · on the list' + (M.list[c.n][0].name !== c.n ? ' (' + M.list[c.n][0].name + ')' : '') : '') + (M.upC[c.n] ? ' · upcoming ' + fmtRange(M.upC[c.n].start, M.upC[c.n].end) : '');
      return '<path class="' + cls + '" data-n="' + esc(c.n) + '" d="' + c.d + '"><title>' + esc(tip) + '</title></path>';
    }).join('');
    var dots = '';
    if (o.t1 === 'B') {
      var r = 4.2 / k;
      G.c.forEach(function (c) {
        var b = showB && M.been[c.n], l = showL && M.list[c.n], u = showL && M.upC[c.n];
        if (!b && !l && !u) return;
        var cx = c.c[0], cy = c.c[1];
        if (u) dots += '<circle class="tv-dot tv-d-ring" cx="' + cx + '" cy="' + cy + '" r="' + (r * 1.9).toFixed(2) + '" data-n="' + esc(c.n) + '"/>';
        dots += '<circle class="tv-dot ' + (b ? 'tv-d-been' : u && !l ? 'tv-d-upc' : 'tv-d-list') + '" cx="' + cx + '" cy="' + cy + '" r="' + r.toFixed(2) + '" data-n="' + esc(c.n) + '"><title>' + esc(c.n) + '</title></circle>';
      });
    }
    var lg = [];
    if (showB) lg.push('<span><i class="tv-lg-been"></i>Been there</span>');
    if (showL) lg.push('<span><i class="tv-lg-list"></i>On the list</span>');
    if (showL && M.up.length) lg.push('<span><i class="tv-lg-up"></i>Upcoming</span>');
    var pop = '';
    if (S.sel) {
      var cc = G.c.filter(function (c) { return c.n === S.sel; })[0];
      if (cc) {
        var px = (cc.c[0] - vb[0]) / vb[2] * 100, py = (cc.c[1] - vb[1]) / vb[3] * 100;
        var via = !M.been[S.sel] && M.list[S.sel] && M.list[S.sel][0].name !== S.sel ? '<span class="tv-meta">via ' + esc(M.list[S.sel][0].name) + '</span>' : '';
        var lx = Math.min(98, Math.max(2, px));
        pop = '<div class="tv-pop" style="left:' + lx.toFixed(1) + '%;transform:translateX(-' + lx.toFixed(1) + '%);' + (py > 55 ? 'bottom:' + (100 - py + 4).toFixed(1) + '%' : 'top:' + (py + 4).toFixed(1) + '%') + '"><b dir="auto">' + esc(S.sel) + '</b>' + via + popCtl(M, S.sel) + '<button class="tv-ib tv-x" data-a="close" aria-label="Close">✕</button></div>';
      }
    }
    return '<div class="tv-mscr"><div class="tv-mapin"><svg class="tv-svg tv-map-' + o.t1 + '" viewBox="' + vb.join(' ') + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="World map: places you have been and want to go">' + paths + dots + '</svg>' + pop + '</div></div>' +
      '<div class="tv-leg">' + lg.join('') + '</div>' +
      '<div class="tv-seg tv-zoom"><button data-a="zoom" data-v="world" class="' + (S.zoom !== 'eu' ? 'tv-on' : '') + '">World</button><button data-a="zoom" data-v="eu" class="' + (S.zoom === 'eu' ? 'tv-on' : '') + '">Europe</button></div>';
  }

  function rowsFor(root, M, show) {
    var S = root._tv.S, q = S.q.trim().toLowerCase(), dm = root._tv.data.dreamMap || {};
    show = show || S.show;
    return M.rows.filter(function (t) {
      if (!t.status) return false;
      if (show === 'been' && t.status !== 'Done') return false;
      if (show === 'list' && t.status === 'Done') return false;
      if (q) { var hay = [t.name, t.sub, t.notes, t.note, (dm[t.name] || []).join(' '), t.region, t.status].join(' ').toLowerCase(); if (hay.indexOf(q) < 0) return false; }
      return true;
    });
  }
  function groupKey(S, t) { return S.grp === 'type' ? ((t.types && t.types[0]) || 'Other') : (t.region || 'Other'); }
  function groupOrder(S) { return S.grp === 'type' ? TYPES : REG; }
  function rowMeta(root, t) {
    var dm = root._tv.data.dreamMap || {};
    if (t.source === 'calendar') return [t.sub, t.note].filter(Boolean).join(' · ');
    if (t.status === 'Done') return citiesOf(t).map(function (c) { return c.city; }).join(', ');
    return [(dm[t.name] || []).join(', '), t.duration, (t.style || []).slice(0, 2).join(', ')].filter(Boolean).join(' · ');
  }
  function rank(t) { return t.source === 'calendar' || isUpSt(t.status) ? 0 : t.status === 'Done' ? 1 : 2; }
  function sortRows(rs) { return rs.sort(function (a, b) { return rank(a) - rank(b) || (a.start && b.start ? pd(a.start) - pd(b.start) : 0) || (a.name < b.name ? -1 : 1); }); }
  function upBadge(M, t, c) {
    var s = t.start || (M.upC[c] && M.upC[c].start);
    if (t.status === 'Done' || !s || pd(s) < M.today) return '';
    return '<span class="tv-badge"><span class="tv-lx">Upcoming · </span>' + esc(shortD(s)) + '</span>';
  }
  function listA(root, M) {
    var S = root._tv.S, rows = rowsFor(root, M), by = {};
    rows.forEach(function (t) { var g = groupKey(S, t); (by[g] = by[g] || []).push(t); });
    var html = groupOrder(S).filter(function (g) { return by[g]; }).map(function (g) {
      var rs = sortRows(by[g]);
      return '<div class="tv-g"><div class="tv-gh">' + esc(g) + '<span>' + rs.length + '</span></div>' + rs.map(function (t) {
        var c = countryOf(root, t.name);
        return '<div class="tv-row' + (S.sel === c ? ' tv-on' : '') + '"><button class="tv-nm" data-a="pick" data-n="' + esc(c) + '" title="' + esc([t.name, rowMeta(root, t)].filter(Boolean).join(' · ')) + '"><span class="tv-rn" dir="auto">' + esc(t.name) + '</span>' + upBadge(M, t, c) + '<span class="tv-meta" dir="auto">' + esc(rowMeta(root, t)) + '</span></button>' + rowCtl(t, 'row') + '</div>';
      }).join('') + '</div>';
    }).join('');
    return (html + otherHits(root, M)) || '<div class="tv-empty">Nothing matches.</div>';
  }
  function listB(root, M) {
    var S = root._tv.S, rows = rowsFor(root, M);
    function chip(key, t) {
      var c = countryOf(root, t.name), kk = t.source === 'calendar' ? 'up' : key;
      var mv = t.source === 'calendar' ? '' : '<button class="tv-mv" data-a="set" data-ctx="row" data-n="' + esc(t.name) + '" data-s="' + (t.status === 'Done' ? 'Dream' : 'Done') + '" title="' + (t.status === 'Done' ? 'Move to On the list' : 'Mark as Been there') + '" aria-label="' + (t.status === 'Done' ? 'Move ' + esc(t.name) + ' to On the list' : 'Mark ' + esc(t.name) + ' as Been there') + '">' + (t.status === 'Done' ? '→' : '←') + '</button>';
      var tag = t.status !== 'Done' && t.start && pd(t.start) >= M.today ? ' <em>' + esc(shortD(t.start)) + '</em>' : isUpSt(t.status) ? ' <em>' + esc(t.status) + '</em>' : '';
      return '<span class="tv-chip tv-chip-' + kk + (S.sel === c ? ' tv-on' : '') + '"><button data-a="pick" data-n="' + esc(c) + '" title="' + esc(rowMeta(root, t) || t.name) + '"><span dir="auto">' + esc(t.name) + '</span>' + tag + '</button>' + mv + '</span>';
    }
    function col(key, title, pred) {
      var rs = rows.filter(pred), by = {};
      rs.forEach(function (t) { var g = groupKey(S, t); (by[g] = by[g] || []).push(t); });
      return '<div class="tv-col" data-col="' + key + '"><div class="tv-colh">' + title + '<span>' + rs.length + '</span></div>' + (groupOrder(S).filter(function (g) { return by[g]; }).map(function (g) {
        return '<div class="tv-cg"><div class="tv-gh">' + esc(g) + '</div><div class="tv-chips">' + sortRows(by[g]).map(function (t) { return chip(key, t); }).join('') + '</div></div>';
      }).join('') || '<div class="tv-empty">None</div>') + '</div>';
    }
    var cols = [];
    if (S.show !== 'list') cols.push(col('been', 'Been there', function (t) { return t.status === 'Done'; }));
    if (S.show !== 'been') cols.push(col('list', 'On the list', function (t) { return t.status !== 'Done'; }));
    return '<div class="tv-cols tv-n' + cols.length + '">' + cols.join('') + '</div>' + otherHits(root, M);
  }
  function otherHits(root, M) {
    var S = root._tv.S, q = S.q.trim().toLowerCase(), G = window.TRAVEL_GEO;
    if (q.length < 2 || !G) return '';
    var hits = G.c.filter(function (c) { return c.n.toLowerCase().indexOf(q) >= 0 && !M.rowBy[c.n] && !M.calBy[c.n] && !M.been[c.n] && !M.list[c.n]; }).slice(0, 6);
    if (!hits.length) return '';
    return '<div class="tv-g"><div class="tv-gh">Not in your list yet</div>' + hits.map(function (c) {
      return '<div class="tv-row"><button class="tv-nm" data-a="pick" data-n="' + esc(c.n) + '"><span class="tv-rn">' + esc(c.n) + '</span><span class="tv-meta">' + esc(c.r) + '</span></button>' + twoState(c.n, '', 'map') + '</div>';
    }).join('') + '</div>';
  }

  function upSrc(u) {
    return u.unsaved ? '<button class="tv-link" data-a="saveup" data-id="' + esc(u.id) + '">Save to Notion</button>' : '';
  }
  function upcomingHtml(root, M) {
    var body = M.up.length ? M.up.map(function (u) {
      return '<div class="tv-up"><div class="tv-up1"><b dir="auto">' + esc(u.title) + '</b>' + (u.sub ? '<span class="tv-meta" dir="auto">' + esc(u.sub) + '</span>' : '') + (u.start ? '<span class="tv-when">' + inDays(u.start, M.today) + '</span>' : '') + '</div>' +
        '<div class="tv-meta">' + esc(fmtRange(u.start, u.end)) + (u.note ? ' · <span dir="auto">' + esc(u.note) + '</span>' : '') + '</div>' +
        (u.unsaved ? '<div class="tv-meta tv-src">' + upSrc(u) + '</div>' : '') + '</div>';
    }).join('') : '<div class="tv-empty">No trips coming up. Add one, or set a trip to Planning or Booked.</div>';
    return '<div class="tv-sh"><h2 class="tv-h2">Upcoming</h2><span class="tv-meta">' + M.up.length + '</span></div><div class="tv-scroll">' + body + '</div>';
  }
  function bannerHtml(root, M) {
    if (!M.up.length) return '<section class="tv-next tv-next-empty"><span class="tv-nl">Next trip</span><span class="tv-meta">Nothing booked yet. Add a trip, or set one to Planning or Booked.</span></section>';
    var u = M.up[0], rest = M.up.slice(1, 3);
    return '<section class="tv-next" aria-label="Next trip"><div class="tv-nx1"><span class="tv-nl">Next trip</span><button class="tv-nt" data-a="pick" data-n="' + esc(u.country || u.title) + '" dir="auto">' + esc(u.title) + '</button>' + (u.sub ? '<span class="tv-meta" dir="auto">' + esc(u.sub) + '</span>' : '') + (u.start ? '<span class="tv-when">' + inDays(u.start, M.today) + '</span>' : '') +
      '<span class="tv-meta">' + esc(fmtRange(u.start, u.end)) + (u.note ? ' · <span dir="auto">' + esc(u.note) + '</span>' : '') + '</span>' + (u.unsaved ? '<span class="tv-meta tv-src">' + upSrc(u) + '</span>' : '') + '</div>' +
      (rest.length ? '<div class="tv-then"><span class="tv-meta">Then</span>' + rest.map(function (r) { return '<button class="tv-thn" data-a="pick" data-n="' + esc(r.country || r.title) + '"><b dir="auto">' + esc(r.title) + '</b> <span class="tv-meta">' + esc(r.start ? shortD(r.start) + ' · ' + inDays(r.start, M.today) : 'no dates') + '</span></button>' + (r.unsaved ? '<button class="tv-link" data-a="saveup" data-id="' + esc(r.id) + '">Save</button>' : ''); }).join('') + '</div>' : '') + '</section>';
  }
  function statsHtml(root, M) {
    var done = M.trips.filter(function (t) { return t.status === 'Done'; });
    var nb = Object.keys(M.been).length, nc = 0;
    done.forEach(function (t) { nc += citiesOf(t).length; });
    var nl = M.rows.filter(function (t) { return t.status && t.status !== 'Done'; }).length;
    var by = {};
    M.rows.forEach(function (t) { if (!t.status) return; var r = t.region || 'Other'; by[r] = by[r] || { b: 0, l: 0 }; if (t.status === 'Done') by[r].b++; else by[r].l++; });
    var rs = REG.filter(function (r) { return by[r]; }), mx = Math.max.apply(null, rs.map(function (r) { return by[r].b + by[r].l; }).concat([1]));
    return '<div class="tv-sh"><h2 class="tv-h2">Places visited</h2></div><div class="tv-sum"><b>' + nb + '</b> countries · <b>' + nc + '</b> cities · ' + Math.round(nb / 195 * 100) + '% of the world</div>' +
      '<div class="tv-scroll"><div class="tv-bars">' + rs.map(function (r) {
        var b = by[r].b, l = by[r].l;
        return '<div class="tv-bar"><span class="tv-bl">' + esc(r) + '</span><span class="tv-btr"><i class="tv-fb" style="width:' + (b / mx * 100).toFixed(1) + '%"></i><i class="tv-fl" style="width:' + (l / mx * 100).toFixed(1) + '%"></i></span><span class="tv-bv">' + b + (l ? ' <em>+' + l + '</em>' : '') + '</span></div>';
      }).join('') + '</div><div class="tv-meta tv-barlg"><i class="tv-fb"></i>Been there <i class="tv-fl"></i>On the list · ' + nl + ' to go</div></div>';
  }

  function sugList(root, v) {
    var q = String(v || '').trim().toLowerCase(), G = window.TRAVEL_GEO, data = root._tv.data;
    if (q.length < 2 || !G) return [];
    var names = G.c.map(function (c) { return c.n; }).concat(Object.keys(data.dreamMap || {}));
    var exact = names.some(function (n) { return n.toLowerCase() === q; });
    if (exact) return [];
    return names.filter(function (n) { return n.toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return (a.toLowerCase().indexOf(q) - b.toLowerCase().indexOf(q)) || (a < b ? -1 : 1); }).slice(0, 6);
  }
  function sugHtml(root, v) { return sugList(root, v).map(function (n) { return '<button type="button" data-a="sug" data-v="' + esc(n) + '">' + esc(n) + '</button>'; }).join(''); }
  function regHint(root, v) { var r = regionOf(root._tv.data, v); return String(v || '').trim() ? (r ? 'Region: ' + r : 'Region unknown — pick a country to set it') : ''; }
  function durHint(D) { var d = durOf(D.start, D.end); return d ? 'Duration: ' + d : ''; }
  function dialogHtml(root) {
    var D = root._tv.S.dlg; if (!D) return '';
    var sg = sugHtml(root, D.destination);
    return '<div class="tv-scrim" data-a="dlgclose"></div><div class="tv-dlg" role="dialog" aria-label="Add a trip"><div class="tv-sh"><h2 class="tv-h2">Add a trip</h2><button class="tv-ib tv-x" data-a="dlgclose" aria-label="Close">✕</button></div>' +
      '<label class="tv-fl1">Destination<input name="destination" dir="auto" autocomplete="off" value="' + esc(D.destination) + '" placeholder="Country or place"><span class="tv-meta tv-dreg">' + esc(regHint(root, D.destination)) + '</span></label>' +
      '<div class="tv-sug' + (sg ? '' : ' tv-hide') + '" role="listbox">' + sg + '</div>' +
      '<div class="tv-fl1">Status<span class="tv-seg">' + STATUSES.map(function (s) { return '<button type="button" data-a="dlgst" data-s="' + s + '" class="' + (D.status === s ? 'tv-on' : '') + '">' + s + '</button>'; }).join('') + '</span></div>' +
      '<div class="tv-f2"><label class="tv-fl1">From<input type="date" name="start" value="' + esc(D.start) + '"></label><label class="tv-fl1">To<input type="date" name="end" value="' + esc(D.end) + '"></label></div>' +
      '<span class="tv-meta tv-ddur">' + esc(durHint(D)) + '</span>' +
      '<label class="tv-fl1">Notes<input name="notes" dir="auto" value="' + esc(D.notes) + '" placeholder="Cities, ideas"></label>' +
      (D.err ? '<div class="tv-err" role="alert">' + esc(D.err) + '</div>' : '') +
      '<div class="tv-dlgf"><button class="tv-sb" data-a="dlgclose">Cancel</button><button class="tv-pb" data-a="dlgsave">Save to Notion</button></div></div>';
  }

  function fmtShort(a, b, today) {
    if (!a) return 'No dates yet';
    var A = new Date(pd(a)), B = b ? new Date(pd(b)) : null, s = MON[A.getUTCMonth()] + ' ' + A.getUTCDate();
    if (B && +B !== +A) s += '–' + (B.getUTCMonth() === A.getUTCMonth() ? '' : MON[B.getUTCMonth()] + ' ') + B.getUTCDate();
    if (pd(a) - today > 330 * DAY) s += ', ' + A.getUTCFullYear();
    if (B) { var n = Math.round((+B - +A) / DAY); if (n > 0) s += ' · ' + n + (n === 1 ? ' night' : ' nights'); }
    return s;
  }
  function picon(root, t) {
    var nm = esc(t.name);
    if (t.source === 'calendar') return '<button class="tv-pic tv-pic-save" data-a="saveup" data-id="' + esc(t.calId) + '" aria-label="Save ' + nm + ' to Notion" title="Save to Notion">＋</button>';
    if (t.status === 'Done') return '<button class="tv-pic tv-pic-been" data-a="set" data-ctx="row" data-n="' + nm + '" data-s="Dream" aria-label="' + nm + ': been there. Move to wishlist" title="Been there">✓</button>';
    return '<button class="tv-pic tv-pic-list" data-a="set" data-ctx="row" data-n="' + nm + '" data-s="Done" aria-label="' + nm + ': on the wishlist. Mark as been there" title="On the wishlist">☆</button>';
  }

  var CATS = [
    { k: 'winter', ic: '❄️', n: 'Winter', tags: ['Winter', 'Northern Lights'] },
    { k: 'safari', ic: '🦁', n: 'Safari', tags: ['Safari', 'Wildlife'] },
    { k: 'hike', ic: '🥾', n: 'Hiking', tags: ['Hiking', 'Mountains'] },
    { k: 'road', ic: '🚗', n: 'Road trip', tags: ['Road Trip'] },
    { k: 'culture', ic: '🍜', n: 'Culture', tags: ['Culture', 'Food'] },
    { k: 'other', ic: '📍', n: 'Other', tags: [] }];
  function catOf(t) { var st = t.style || []; for (var i = 0; i < CATS.length - 1; i++) if (CATS[i].tags.some(function (g) { return st.indexOf(g) >= 0; })) return CATS[i].k; return 'other'; }
  function inCat(t, k) { var c = CATS.filter(function (x) { return x.k === k; })[0], st = t.style || []; return k === 'other' ? catOf(t) === 'other' : c.tags.some(function (g) { return st.indexOf(g) >= 0; }); }
  function wishSplit(rows) {
    var dream = [], booked = [];
    rows.forEach(function (t) { (t.source === 'calendar' || isUpSt(t.status) ? booked : dream).push(t); });
    return { dream: dream, booked: booked };
  }
  function bookedLine(root, b) {
    if (!b.length) return '';
    return '<div class="tv-pbk"><span class="tv-pbkl">✈️ Booked</span>' + b.map(function (t) { return '<button class="tv-pbkn" data-a="pv" data-v="trips" dir="auto">' + esc(t.name) + '</button>'; }).join('') + '</div>';
  }
  function placeBtn(root, t) { return '<button class="tv-pcn" data-a="pick" data-pv="map" data-n="' + esc(countryOf(root, t.name)) + '" dir="auto">' + esc(t.name) + '</button>'; }
  function wishGroups(root, M, rows) {
    var w = wishSplit(rows), by = {};
    w.dream.forEach(function (t) { var k = catOf(t); (by[k] = by[k] || []).push(t); });
    return '<div class="tv-pcg">' + CATS.filter(function (c) { return by[c.k]; }).map(function (c) {
      return '<div class="tv-pcs"><div class="tv-pch"><span>' + c.ic + '</span>' + esc(c.n) + '</div><div class="tv-pcl">' + by[c.k].map(function (t) { return placeBtn(root, t); }).join('') + '</div></div>';
    }).join('') + '</div>' + bookedLine(root, w.booked);
  }
  function wishTiles(root, M, rows) {
    var w = wishSplit(rows), by = {};
    w.dream.forEach(function (t) { var k = catOf(t); (by[k] = by[k] || []).push(t); });
    var cs = CATS.filter(function (c) { return by[c.k]; });
    return '<div class="tv-pct" style="--n:' + cs.length + '">' + cs.map(function (c) {
      return '<div class="tv-pcc"><div class="tv-pcch"><span class="tv-pcci">' + c.ic + '</span><b>' + esc(c.n) + '</b></div><div class="tv-pccl">' + by[c.k].map(function (t) { return placeBtn(root, t); }).join('') + '</div></div>';
    }).join('') + '</div>' + bookedLine(root, w.booked);
  }
  function wishChips(root, M, rows) {
    var S = root._tv.S, w = wishSplit(rows), k = S.pcat || 'all';
    var cs = CATS.filter(function (c) { return w.dream.some(function (t) { return inCat(t, c.k); }); });
    var list = k === 'all' ? w.dream : w.dream.filter(function (t) { return inCat(t, k); });
    var chip = function (v, ic, n, c) { return '<button class="tv-pcf' + (k === v ? ' tv-on' : '') + '" data-a="pcat" data-v="' + v + '" aria-pressed="' + (k === v) + '">' + (ic ? '<span>' + ic + '</span>' : '') + esc(n) + '</button>'; };
    return '<div class="tv-pcfs">' + chip('all', '', 'All', w.dream.length) + cs.map(function (c) { return chip(c.k, c.ic, c.n, w.dream.filter(function (t) { return inCat(t, c.k); }).length); }).join('') + '</div>' +
      '<div class="tv-plist tv-pcfl">' + list.map(function (t) { return '<div class="tv-prow"><button class="tv-pnm" data-a="pick" data-pv="map" data-n="' + esc(countryOf(root, t.name)) + '" dir="auto">' + esc(t.name) + '</button>' + picon(root, t) + '</div>'; }).join('') + '</div>' + bookedLine(root, w.booked);
  }
  function hdr(h) { return h === '' || h == null ? '' : h.indexOf('__BK__') === 0 ? h.slice(6) : '<div class="tv-phh">' + h + '</div>'; }
  function backHead(title, extra) { return '<div class="tv-bkh"><button class="tv-bk" data-a="pv" data-v="map" aria-label="Back to the map">‹</button><b class="tv-bkt">' + title + '</b>' + (extra || '') + '</div>'; }
  function phPlaces(root, M) {
    var S = root._tv.S, q = S.q.trim();
    if (q) S.qOpen = true;
    var rows = sortRows(rowsFor(root, M, q ? 'all' : S.pshow));
    var head = S.qOpen
      ? '<input class="tv-q tv-q2" data-q="ph" type="search" placeholder="Search places" value="' + esc(S.q) + '" aria-label="Search places"><button class="tv-ib tv-pq" data-a="qclose" aria-label="Close search">✕</button>'
      : '<span class="tv-seg tv-pseg" role="group" aria-label="Show">' + [['been', 'Been'], ['list', 'Wishlist']].map(function (x) { return '<button data-a="pshow" data-v="' + x[0] + '" class="' + (S.pshow === x[0] ? 'tv-on' : '') + '" aria-pressed="' + (S.pshow === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</span>' +
        '<button class="tv-ib tv-pq" data-a="qopen" aria-label="Search places"><svg viewBox="0 0 16 16" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg></button>';
    var body = rows.map(function (t) {
      var c = countryOf(root, t.name);
      return '<div class="tv-prow"><button class="tv-pnm" data-a="pick" data-pv="map" data-n="' + esc(c) + '" dir="auto">' + esc(t.name) + '</button>' + picon(root, t) + '</div>';
    }).join('');
    var G = window.TRAVEL_GEO;
    if (q.length >= 2 && G) {
      body += G.c.filter(function (c) { return c.n.toLowerCase().indexOf(q.toLowerCase()) >= 0 && !M.rowBy[c.n] && !M.calBy[c.n] && !M.been[c.n] && !M.list[c.n]; }).slice(0, 6).map(function (c) {
        var st = S.pshow === 'been' ? 'Done' : 'Dream';
        return '<div class="tv-prow tv-pnew"><button class="tv-pnm" data-a="pick" data-pv="map" data-n="' + esc(c.n) + '">' + esc(c.n) + '</button><button class="tv-pic tv-pic-add" data-a="set" data-ctx="map" data-n="' + esc(c.n) + '" data-s="' + st + '" aria-label="Add ' + esc(c.n) + (st === 'Done' ? ' as been there' : ' to wishlist') + '">＋</button></div>';
      }).join('');
    }
    if (NAV !== 'A' && !S.qOpen) head = null;
    if (NAV !== 'A') {
      var srch = '<button class="tv-ib tv-pq" data-a="qopen" aria-label="Search places"><svg viewBox="0 0 16 16" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg></button>';
      var showHead = NAV === 'B' || S.pshow === 'been';
      head = S.qOpen ? head : showHead ? null : '';
      if (!S.qOpen && showHead) { var hh = backHead(S.pshow === 'been' ? 'Been' : 'Wishlist', srch); head = '__BK__' + hh; }
    }
    var pc = root._tv.opts.pc;
    if (!q && S.pshow === 'list' && /^[BCD]$/.test(pc)) {
      var inner = pc === 'B' ? wishGroups(root, M, rows) : pc === 'C' ? wishTiles(root, M, rows) : wishChips(root, M, rows);
      return '<section class="tv-php tv-pc' + pc + '">' + hdr(head) + inner + '</section>';
    }
    return '<section class="tv-php">' + hdr(head) + '<div class="tv-plist">' + (body || '<div class="tv-pempty">Nothing here yet</div>') + '</div></section>';
  }
  function phTrips(root, M) {
    var S = root._tv.S, all = M.up, list = S.tAll ? all : all.slice(0, 3);
    var rows = list.map(function (u) {
      return '<div class="tv-trow"><button class="tv-tb" data-a="pick" data-pv="map" data-n="' + esc(u.country || u.title) + '"><span class="tv-tn" dir="auto">' + esc(u.title) + '</span><span class="tv-td">' + esc(fmtShort(u.start, u.end, M.today)) + '</span></button>' +
        (u.start ? '<span class="tv-tw">' + esc(inDays(u.start, M.today).replace(/^in /, '')) + '</span>' : '') +
        (u.unsaved ? '<button class="tv-pic tv-pic-save" data-a="saveup" data-id="' + esc(u.id) + '" aria-label="Save ' + esc(u.title) + ' to Notion" title="Save to Notion">＋</button>' : '') + '</div>';
    }).join('');
    var more = all.length > 3 && !S.tAll ? '<button class="tv-tmore" data-a="tall">+' + (all.length - 3) + ' more</button>' : '';
    return '<section class="tv-pht">' + (NAV !== 'A' ? backHead('Trips') : '') + (rows || '<div class="tv-pempty">No trips coming up</div>') + more + '<button class="tv-pb tv-tadd" data-a="add">+ Add trip</button></section>';
  }
  function tabsHtml(S) {
    if (NAV === 'B') return '';
    if (NAV === 'C') {
      if (S.pv === 'trips' || (S.pv === 'places' && S.pshow === 'been' && !S.qOpen)) return '';
      var onW = S.pv === 'places';
      return '<nav class="tv-tabs tv-tabs2" aria-label="View"><button data-a="pv" data-v="map" class="tv-tab' + (!onW ? ' tv-on' : '') + '" aria-pressed="' + !onW + '"><span class="tv-tlb">Map</span></button><button data-a="pv" data-v="places" data-ps="list" class="tv-tab' + (onW ? ' tv-on' : '') + '" aria-pressed="' + onW + '"><span class="tv-tlb">Wishlist</span></button></nav>';
    }
    return '<nav class="tv-tabs" aria-label="View">' + [['map', '🌍', 'Overview'], ['places', '📍', 'Places'], ['trips', '✈️', 'Trips']].map(function (x) {
      return '<button data-a="pv" data-v="' + x[0] + '" class="tv-tab' + (S.pv === x[0] ? ' tv-on' : '') + '" aria-pressed="' + (S.pv === x[0]) + '"><span class="tv-tico" aria-hidden="true">' + x[1] + '</span><span class="tv-tlb">' + x[2] + '</span></button>';
    }).join('') + '</nav>';
  }

  function phCounts(M) {
    var cont = {};
    Object.keys(M.been).forEach(function (n) { var r = M.been[n].region; if (r && r !== 'Other') cont[r] = 1; });
    return { been: Object.keys(M.been).length, cont: Object.keys(cont).length, wish: wishOf(M).length };
  }
  function wishOf(M) { return M.trips.filter(function (t) { return t.status && t.status !== 'Done'; }); }
  function daysTo(d, today) { return Math.round((pd(d) - today) / DAY); }
  function lbl(s) { return '<span class="tv-lbl">' + s + '</span>'; }
  function kpis(M) {
    var c = phCounts(M);
    return '<div class="tv-kpis">' +
      '<button class="tv-kpi" data-a="pv" data-v="places" data-ps="been"><b>' + c.been + '</b>' + lbl('Countries been') + '</button>' +
      '<div class="tv-kpi"><b>' + c.cont + '</b>' + lbl('Continents') + '</div>' +
      '<button class="tv-kpi" data-a="pv" data-v="places" data-ps="list"><b>' + c.wish + '</b>' + lbl('On wishlist') + '</button></div>';
  }
  function cdHtml(u, today) {
    if (!u.start) return '<span class="tv-cd">' + lbl('No dates yet') + '</span>';
    var n = daysTo(u.start, today);
    if (n <= 0) return '<span class="tv-cd"><b>Now</b> ' + lbl('on the trip') + '</span>';
    return '<span class="tv-cd"><b>' + n + '</b> ' + lbl((n === 1 ? 'day' : 'days') + ' to go') + '</span>';
  }
  function noTrip() { return '<div class="tv-nc tv-nc-none">' + lbl('Next trip') + '<b>Nothing planned</b><button class="tv-pb" data-a="add">+ Add trip</button></div>'; }
  function nextCard(M) {
    var u = M.up[0]; if (!u) return noTrip();
    return '<button class="tv-nc" data-a="pv" data-v="trips"><span class="tv-ncl">' + lbl('Next trip') + '<b dir="auto">' + esc(u.title) + '</b><span class="tv-ncd">' + esc(fmtShort(u.start, u.end, M.today)) + '</span></span>' + cdHtml(u, M.today) + '</button>';
  }
  function nextBig(M) {
    var u = M.up[0]; if (!u) return noTrip();
    var v = M.up[1];
    return '<section class="tv-nb"><button class="tv-nbm" data-a="pv" data-v="trips">' + (NAV !== 'A' ? lbl('Next trip <i class="tv-nbch" aria-hidden="true">›</i>') : lbl('Next trip')) +
      '<span class="tv-nbr"><b class="tv-nbd" dir="auto">' + esc(u.title) + '</b>' + cdHtml(u, M.today) + '</span>' +
      '<span class="tv-ncd">' + esc(fmtShort(u.start, u.end, M.today)) + '</span></button>' +
      (v ? '<button class="tv-nb2" data-a="pv" data-v="trips">' + lbl('Then') + ' <b dir="auto">' + esc(v.title) + '</b> <span class="tv-ncd">' + esc(v.start ? shortD(v.start) : 'No dates yet') + '</span>' + (v.start ? ' <span class="tv-nbw">' + daysTo(v.start, M.today) + ' days</span>' : '') + '</button>' : '') + '</section>';
  }
  function nextLine(M) {
    var u = M.up[0]; if (!u) return '<div class="tv-nl2">' + lbl('Next trip') + '<b>Nothing planned</b><button class="tv-link" data-a="add">+ Add trip</button></div>';
    return '<button class="tv-nl2" data-a="pv" data-v="trips">' + lbl('Next trip') + '<b dir="auto">' + esc(u.title) + '</b><span class="tv-ncd">' + esc(u.start ? shortD(u.start) + (u.end && u.end !== u.start ? '–' + (new Date(pd(u.end)).getUTCMonth() === new Date(pd(u.start)).getUTCMonth() ? new Date(pd(u.end)).getUTCDate() : shortD(u.end)) : '') : 'No dates yet') + '</span>' +
      (u.start ? '<span class="tv-cdp">' + (daysTo(u.start, M.today) <= 0 ? 'Now' : daysTo(u.start, M.today) + ' days') + '</span>' : '') + '</button>';
  }
  function wchip(root, t, kind) {
    var S = root._tv.S, on = S.sel === t.name;
    return '<button class="tv-wc tv-wc-' + kind + (isUpSt(t.status) ? ' tv-wc-up' : '') + (on ? ' tv-on' : '') + '" data-a="pick" data-n="' + esc(t.name) + '" dir="auto">' + esc(t.name) + '</button>';
  }
  function wishHtml(root, M) {
    var w = wishOf(M);
    return '<div class="tv-wl">' + lbl('Wishlist') + '<div class="tv-wchips">' + (w.length ? w.map(function (t) { return wchip(root, t, 'list'); }).join('') : '<span class="tv-lbl">Empty</span>') + '</div></div>';
  }

  function stCls(M, n, selC) { return (M.been[n] ? ' tv-is-been' : M.upC[n] ? ' tv-is-up' : M.list[n] ? ' tv-is-list' : '') + (selC === n ? ' tv-is-sel' : '') + (root0hl(M, n)); }
  var HL = null, NAV = 'A';
  function root0hl(M, n) { return HL === 'been' ? (M.been[n] ? ' tv-hl' : '') : HL === 'list' ? ((M.list[n] || M.upC[n]) && !M.been[n] ? ' tv-hl' : '') : ''; }
  function flatSvg(root, M, look, selC, only) {
    var G = { c: window.TRAVEL_GEO.c.filter(only || function () { return true; }) }, Dt = window.TRAVEL_DOTS, body = '';
    if (look === 'dots' && Dt) {
      var r = Dt.s * 0.36;
      body = G.c.map(function (c) {
        var xy = Dt.c[c.n] || c.c, st = stCls(M, c.n, selC), one = xy.length === 2, rr = one && st.indexOf('tv-is-') >= 0 ? r * 1.5 : r, h = '';
        for (var k = 0; k < xy.length; k += 2) h += '<circle cx="' + xy[k] + '" cy="' + xy[k + 1] + '" r="' + rr.toFixed(2) + '"></circle>';
        return '<g class="tv-c tv-dg' + st + '" data-n="' + esc(c.n) + '"><title>' + esc(c.n) + '</title><path class="tv-dhit" d="' + c.d + '"></path>' + h + '</g>';
      }).join('');
    } else {
      body = G.c.map(function (c) { return '<path class="tv-c' + (M.pt && M.pt[c.n] ? (selC === c.n ? ' tv-is-sel' : '') : stCls(M, c.n, selC)) + '" data-n="' + esc(c.n) + '" d="' + c.d + '"><title>' + esc(c.n) + '</title></path>'; }).join('');
      if (look === 'simple') {
        var Dt2 = window.TRAVEL_DOTS;
        body += G.c.filter(function (c) { return (M.been[c.n] || M.list[c.n] || M.upC[c.n]) && Dt2 && Dt2.c[c.n] && Dt2.c[c.n].length <= 6; }).map(function (c) {
          var xy = (M.pt && M.pt[c.n]) || c.c, ttl = M.pt && M.pt[c.n] ? M.list[c.n][0].name : c.n;
          return '<circle class="tv-c tv-mk' + stCls(M, c.n, selC) + '" data-n="' + esc(c.n) + '" cx="' + xy[0] + '" cy="' + xy[1] + '" r="5"><title>' + esc(ttl) + '</title></circle>';
        }).join('');
      }
    }
    return '<svg class="tv-svg tv-lk-' + look + '" viewBox="' + VB0.join(' ') + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="World map: visited filled, wishlist outlined">' + body + '</svg>';
  }
  function globeProj(S, size) {
    var G3 = window.TRAVEL_GLOBE, rot = S.grot || [-15, -28], k = S.mz ? 2.1 : 1;
    return G3.orth().rotate(rot).scale(size / 2 * 0.96 * k).translate([size / 2, size / 2]).clipAngle(90);
  }
  function globeSvg(root, M, selC) {
    var S = root._tv.S, G3 = window.TRAVEL_GLOBE, P = globeProj(S, 400), pa = G3.path(P);
    var body = '<circle class="tv-gsea" cx="200" cy="200" r="' + P.scale().toFixed(1) + '"></circle><path class="tv-ggr" d="' + (pa(G3.grat()) || '') + '"></path>';
    body += G3.feats.map(function (f) { var n = f.properties.name, d = pa(f); return '<path class="tv-c' + stCls(M, n, selC) + '" data-n="' + esc(n) + '" d="' + (d || '') + '"><title>' + esc(n) + '</title></path>'; }).join('');
    return '<svg class="tv-svg tv-lk-globe" viewBox="0 0 400 400" role="img" aria-label="Globe: drag to turn. Visited filled, wishlist outlined">' + body + '</svg>';
  }
  function regloBe(root) {
    var S = root._tv.S, G3 = window.TRAVEL_GLOBE, svg = root.querySelector('.tv-lk-globe'); if (!svg) return;
    var P = globeProj(S, 400), pa = G3.path(P), ps = svg.querySelectorAll('path.tv-c');
    svg.querySelector('.tv-ggr').setAttribute('d', pa(G3.grat()) || '');
    G3.feats.forEach(function (f, i) { if (ps[i]) ps[i].setAttribute('d', pa(f) || ''); });
  }

  function hint(t) { var seen = false; try { seen = localStorage.getItem('tvhint') === '1'; } catch (e) {  } return seen ? '' : '<span class="tv-mzh" aria-hidden="true">' + (t || 'Tap to zoom') + '</span>'; }
  function phMap(root, M, fit, big) {
    var S = root._tv.S, o = root._tv.opts, G = window.TRAVEL_GEO, look = o.tm;
    if (!G) return '<div class="tv-pmap"></div>';
    var selC = S.sel ? countryOf(root, S.sel) : null;
    if (look === 'globe') {
      return '<div class="tv-pmap tv-pmap-globe' + (S.mz ? ' tv-gz' : '') + (HL ? ' tv-hlon' : '') + '">' + globeSvg(root, M, selC) +
        (S.mz ? '<button class="tv-mzb" data-a="mfull" aria-label="Show the whole globe">⤡ All</button>' : hint('Drag to turn')) + '</div>';
    }
    if (big === 'halves' && !S.mz && !fit) {
      var cut = 400, part = function (x0, y0, w, hh, west) {
        var only = function (c) { return west ? c.c[0] < cut : c.c[0] >= cut; };
        var sv = flatSvg(root, M, look, selC, only).replace(/viewBox="[^"]*"/, 'viewBox="' + x0 + ' ' + y0 + ' ' + w + ' ' + hh + '"');
        return '<div class="tv-half" data-x0="' + x0 + '" data-y0="' + y0 + '" data-w="' + w + '" data-h="' + hh + '" style="--hw:' + w + ';--hh:' + hh + '">' + sv + '</div>';
      };
      return '<div class="tv-pmap tv-pmap-halves' + (HL ? ' tv-hlon' : '') + '">' + part(0, 24, cut, 416, true) + part(cut, 40, 960 - cut, 380, false) + hint() + '</div>';
    }
    var mode = fit ? ' tv-pmap-fit' : S.mz ? ' tv-pmap-zoom' : big ? ' tv-pmap-big' : ' tv-pmap-whole';
    var ctl = fit ? '' : S.mz
      ? '<button class="tv-mzb" data-a="mfull" aria-label="Show the whole map">⤡ All</button>'
      : hint();
    return '<div class="tv-pmap' + mode + (HL ? ' tv-hlon' : '') + '"><div class="tv-mscr"><div class="tv-mapin">' + flatSvg(root, M, look, selC) + '</div></div>' + ctl + '</div>';
  }
  function beenHtml(root, M) {
    var b = M.trips.filter(function (t) { return t.status === 'Done'; });
    if (!b.length) return '';
    return '<div class="tv-wl tv-bl">' + lbl('Been') + '<div class="tv-wchips">' + b.map(function (t) { return wchip(root, t, 'been'); }).join('') + '</div></div>';
  }

  function kpiBtns(M, S) {
    var c = phCounts(M), b = function (k, n, l) { return '<button class="tv-kpi tv-kf' + (S.hl === k ? ' tv-on' : '') + '" data-a="hl" data-v="' + k + '" aria-pressed="' + (S.hl === k) + '"><b>' + n + '</b>' + lbl(l) + '</button>'; };
    return '<div class="tv-kpis">' + b('been', c.been, 'Countries been') + b('cont', c.cont, 'Continents') + b('list', c.wish, 'On wishlist') + '</div>';
  }
  function kpiRows(M, S) {
    var c = phCounts(M);
    if (NAV !== 'A') {
      var g = function (ps, n, l) { return '<button class="tv-kr tv-krgo" data-a="pv" data-v="places" data-ps="' + ps + '" data-v2="' + ps + '"><b>' + n + '</b><span class="tv-krl">' + l + '</span><i class="tv-chev" aria-hidden="true">›</i></button>'; };
      return '<div class="tv-krs">' + g('been', c.been, 'countries been').replace('tv-krgo"', 'tv-krgo" data-k="been"') + g('list', c.wish, 'on the wishlist').replace('tv-krgo"', 'tv-krgo" data-k="list"') + '<div class="tv-kr tv-krst"><b>' + c.cont + '</b><span class="tv-krl">continents</span></div></div>';
    }
    var r = function (k, n, l, sw) { return '<button class="tv-kr' + (S.hl === k ? ' tv-on' : '') + '" data-a="hl" data-v="' + k + '" aria-pressed="' + (S.hl === k) + '"><b>' + n + '</b><span class="tv-krl">' + l + '</span>' + (sw ? '<i class="tv-sw tv-sw-' + sw + '" aria-hidden="true"></i>' : '') + '</button>'; };
    return '<div class="tv-krs">' + r('been', c.been, 'countries been', 'been') + r('list', c.wish, 'on the wishlist', 'list') + r('cont', c.cont, 'continents', 'none') + '</div>';
  }
  function hlLine(root, M, S) {
    if (!S.hl) return '';
    var names;
    if (S.hl === 'cont') {
      var cont = {}; Object.keys(M.been).forEach(function (n) { var r = M.been[n].region; if (r && r !== 'Other') cont[r] = (cont[r] || 0) + 1; });
      names = Object.keys(cont).sort(function (a, b) { return cont[b] - cont[a]; }).map(function (r) { return '<span class="tv-wc tv-wc-been tv-wc-st">' + esc(r) + ' ' + cont[r] + '</span>'; });
    } else {
      var rows = S.hl === 'been' ? M.trips.filter(function (t) { return t.status === 'Done'; }) : wishOf(M);
      names = rows.map(function (t) { return wchip(root, t, S.hl === 'been' ? 'been' : 'list'); });
    }
    return '<div class="tv-hll">' + names.join('') + '</div>';
  }
  function phD(root, M) { var S = root._tv.S; return phMap(root, M, false) + kpiRows(M, S) + nextBig(M); }
  function euInset(root, M) {
    var S = root._tv.S, G = window.TRAVEL_GEO, look = root._tv.opts.tm === 'globe' ? 'simple' : root._tv.opts.tm, selC = S.sel ? countryOf(root, S.sel) : null;
    var xs = [], ys = [];
    G.c.forEach(function (c) { if ((c.r === 'Europe' && c.n !== 'Russia') || ['Egypt', 'Georgia', 'Turkey', 'Israel'].indexOf(c.n) >= 0) { if (M.been[c.n] || M.list[c.n] || M.upC[c.n] || c.n === 'Israel') { xs.push(c.c[0]); ys.push(c.c[1]); } } });
    var x0 = Math.min.apply(null, xs) - 20, x1 = Math.max.apply(null, xs) + 26, y0 = Math.min.apply(null, ys) - 22, y1 = Math.max.apply(null, ys) + 12, ar = 1.75, w = x1 - x0, h = y1 - y0;
    if (w / h < ar) { var nw = h * ar; x0 -= (nw - w) / 2; w = nw; } else { var nh = w / ar; y0 -= (nh - h) / 2; h = nh; }
    var sv = flatSvg(root, M, look, selC).replace(/viewBox="[^"]*"/, 'viewBox="' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + '"').replace('preserveAspectRatio="xMidYMid meet"', 'preserveAspectRatio="xMidYMid meet"');
    return '<div class="tv-eu' + (HL ? ' tv-hlon' : '') + '"><span class="tv-eul">Europe</span>' + sv + '</div>';
  }
  function phE(root, M) {
    var c = phCounts(M);
    return phMap(root, M, false) + euInset(root, M) +
      '<div class="tv-fkp tv-ekp"><button data-a="pv" data-v="places" data-ps="been"><b>' + c.been + '</b> been</button><button data-a="pv" data-v="places" data-ps="list"><b>' + c.wish + '</b> wishlist</button><span><b>' + c.cont + '</b> continents</span></div>' + nextLine(M);
  }
  function phF(root, M) { return nextBig(M) + phMap(root, M, false) + kpiRows(M, root._tv.S); }
  function phA(root, M) { return phMap(root, M, false) + kpis(M) + nextBig(M) + wishHtml(root, M) + beenHtml(root, M); }
  function phB(root, M) { return nextBig(M) + phMap(root, M, false) + kpis(M) + wishHtml(root, M) + beenHtml(root, M); }
  function phC(root, M) {
    var by = {};
    M.trips.forEach(function (t) { if (!t.status) return; var r = t.region || 'Other'; by[r] = by[r] || { b: [], l: [] }; (t.status === 'Done' ? by[r].b : by[r].l).push(t); });
    var rows = REG.filter(function (r) { return by[r]; }).sort(function (a, b) { return (by[b].b.length - by[a].b.length) || (REG.indexOf(a) - REG.indexOf(b)); }).map(function (r) {
      var g = by[r];
      return '<div class="tv-cont" data-r="' + esc(r) + '"><span class="tv-cn">' + esc(r) + ' <em>' + g.b.length + '</em></span>' +
        g.b.map(function (t) { return wchip(root, t, 'been'); }).join('') + g.l.map(function (t) { return wchip(root, t, 'list'); }).join('') + '</div>';
    }).join('');
    return kpis(M) + phMap(root, M, true) + '<div class="tv-conts">' + rows + '</div>' + nextLine(M);
  }

  var PLACE_XY = {};
  var GVB = [165, 5, 710, 459];
  var GORD = ['Central America', 'North America', 'South America', 'Europe', 'Africa', 'Asia', 'Oceania', 'Other'];
  function gsort(list) { return list.slice().sort(function (x, y) { return GORD.indexOf(x.region || 'Other') - GORD.indexOf(y.region || 'Other'); }); }
  function gchip(root, t, tick) {
    var S = root._tv.S, c = countryOf(root, t.name), k = t.status === 'Done' ? 'b' : (t.source === 'calendar' || isUpSt(t.status)) ? 'u' : 'w';
    return '<button class="tv-gc tv-gc-' + k + (S.sel === c ? ' tv-on' : '') + '" data-a="pick" data-n="' + esc(c) + '" dir="auto">' + (k === 'u' ? '<i aria-hidden="true">✈</i>' : tick && k === 'b' ? '<i aria-hidden="true">✓</i>' : '') + esc(t.name) + '</button>';
  }
  function gtop(root, M, legend) {
    var c = phCounts(M), u = M.up[0];
    var nx = u ? '<button class="tv-gn" data-a="pv" data-v="trips"><i aria-hidden="true">✈</i><b dir="auto">' + esc(u.title) + '</b>' + (u.start ? '<span>' + (daysTo(u.start, M.today) <= 0 ? 'now' : daysTo(u.start, M.today) + 'd') + '</span>' : '') + '<em aria-hidden="true">›</em></button>' : '<button class="tv-gn" data-a="add">+ Add trip</button>';
    var map = phMap(root, M, true).replace(/viewBox="[^"]*"/, 'viewBox="' + GVB.join(' ') + '"');
    return '<div class="tv-gm" style="--gar:' + (GVB[2] / GVB[3]).toFixed(3) + '">' + map + nx + '</div>' +
      (legend ? '<div class="tv-gl">' + (typeof legend === 'string' ? gfl(root, 'been', c.been, 'been') + gfl(root, 'want', c.wish, 'want') : '<span class="tv-gk"><i class="tv-gd tv-gd-b"></i><b>' + c.been + '</b> been</span><span class="tv-gk"><i class="tv-gd tv-gd-w"></i><b>' + c.wish + '</b> want</span>') + (typeof legend === 'string' ? '<span class="tv-gsws" role="group" aria-label="Sort by">' + legend + '</span>' : '') + '</div>' : '');
  }
  function gfl(root, v, n, l) {
    var sh = root._tv.S.gshow || 'all', off = sh !== 'all' && sh !== v, k = v === 'been' ? 'b' : 'w';
    return '<button class="tv-gk tv-gf' + (off ? ' tv-off' : '') + '" data-a="gshow" data-v="' + v + '" aria-pressed="' + !off + '" aria-label="' + (sh === v ? 'Show all places' : 'Show only ' + n + ' ' + l) + '"><i class="tv-gd tv-gd-' + k + '"></i><b>' + n + '</b> <span class="tv-gfl">' + l + '</span></button>';
  }
  function gsec(k, n, l) { return '<div class="tv-gsec tv-gsec-' + k + '"><b>' + n + '</b> ' + l + '</div>'; }

  var GKIND = [
    { k: 'winter', ic: '❄️', n: 'Winter', st: ['Winter', 'Northern Lights'], ty: ['Ski'] },
    { k: 'safari', ic: '🦁', n: 'Safari', st: ['Safari', 'Wildlife'], ty: [] },
    { k: 'hike', ic: '⛰️', n: 'Nature', st: ['Hiking', 'Mountains'], ty: ['Nature'] },
    { k: 'road', ic: '🚗', n: 'Road trip', st: ['Road Trip'], ty: [] },
    { k: 'beach', ic: '🏖️', n: 'Beach', st: ['Beach'], ty: ['Beach'] },
    { k: 'city', ic: '🏙️', n: 'City', st: ['Culture', 'Food'], ty: ['City'] }];
  function gkind(t) {
    var st = t.style || [], ty = t.types || [], i;
    for (i = 0; i < GKIND.length; i++) if (GKIND[i].st.some(function (g) { return st.indexOf(g) >= 0; })) return GKIND[i].k;
    for (i = 0; i < GKIND.length; i++) if (GKIND[i].ty.some(function (g) { return ty.indexOf(g) >= 0; })) return GKIND[i].k;
    return 'other';
  }
  function phG(root, M) {
    var S = root._tv.S, by = {}, grp = S.ggrp || 'cont';
    var keys = grp === 'type' ? GKIND.map(function (g) { return g.k; }).concat('other') : REG;
    var show = S.gshow || 'all';
    M.trips.forEach(function (t) { if (!t.status) return; var done = t.status === 'Done'; if ((show === 'been' && !done) || (show === 'want' && done)) return; var r = grp === 'type' ? gkind(t) : (t.region || 'Other'); (by[r] = by[r] || { b: [], w: [] })[done ? 'b' : 'w'].push(t); });
    var label = function (r) {
      if (grp === 'type') { var g = GKIND.filter(function (x) { return x.k === r; })[0]; return g ? '<i aria-hidden="true">' + g.ic + '</i>' + esc(g.n) : 'No type'; }
      return esc(r === 'South America' ? 'S. America' : r === 'Central America' ? 'C. America' : r === 'North America' ? 'N. America' : r);
    };
    var rows = keys.filter(function (r) { return by[r]; }).sort(function (a, b) { return grp === 'type' ? keys.indexOf(a) - keys.indexOf(b) : (by[b].b.length + by[b].w.length) - (by[a].b.length + by[a].w.length) || REG.indexOf(a) - REG.indexOf(b); }).map(function (r) {
      return '<div class="tv-gg"><span class="tv-gh">' + label(r) + '</span><div class="tv-gcs">' + by[r].b.concat(by[r].w).map(function (t) { return gchip(root, t, true); }).join('') + '</div></div>';
    }).join('');
    var sw = function (v, l) { return '<button class="tv-gsw' + (grp === v ? ' tv-on' : '') + '" data-a="ggrp" data-v="' + v + '" aria-pressed="' + (grp === v) + '">' + l + '</button>'; };
    return gtop(root, M, sw('cont', 'Continent') + sw('type', 'Type')).replace('<div class="tv-gm"', '<div class="tv-gm tv-gshow-' + show + '"') + '<div class="tv-gls tv-gls-' + grp + '">' + rows + '</div>';
  }
  function phH(root, M) {
    var w = wishSplit(wishOf(M)), by = {}, been = gsort(M.trips.filter(function (t) { return t.status === 'Done'; }));
    w.dream.forEach(function (t) { var k = catOf(t); (by[k] = by[k] || []).push(t); });
    var flow = CATS.filter(function (c) { return by[c.k]; }).map(function (c) {
      return '<span class="tv-gkd"><span class="tv-gki" aria-hidden="true">' + c.ic + '</span><span class="tv-gkn">' + esc(c.n) + '</span>' + by[c.k].map(function (t) { return gchip(root, t); }).join('') + '</span>';
    }).join('') + w.booked.map(function (t) { return gchip(root, t); }).join('');
    return gtop(root, M) + '<div class="tv-gls">' + gsec('w', wishOf(M).length, 'want') + '<div class="tv-gcs tv-gflow">' + flow + '</div>' + gsec('b', been.length, 'been') + '<div class="tv-gcs">' + been.map(function (t) { return gchip(root, t); }).join('') + '</div></div>';
  }
  function phI(root, M) {
    var want = gsort(wishOf(M)), been = gsort(M.trips.filter(function (t) { return t.status === 'Done'; }));
    return gtop(root, M) + '<div class="tv-gls">' + gsec('w', want.length, 'want') + '<div class="tv-gcs">' + want.map(function (t) { return gchip(root, t); }).join('') + '</div>' + gsec('b', been.length, 'been') + '<div class="tv-gcs">' + been.map(function (t) { return gchip(root, t); }).join('') + '</div></div>';
  }
  function sheetHtml(root, M) {
    var S = root._tv.S, n = S.sel; if (!n) return '';
    var row = M.rowBy[n], ctl = row ? rowCtl(row, 'row') : popCtl(M, n);
    return '<div class="tv-sscrim" data-a="close"></div><div class="tv-sheet" role="dialog" aria-label="' + esc(n) + '"><b dir="auto">' + esc(n) + '</b>' + ctl + '<button class="tv-ib tv-x" data-a="close" aria-label="Close">✕</button></div>';
  }
  function phoneHtml(root, M) {
    var X = root._tv, S = X.S, o = X.opts, pv = S.pv === 'places' || S.pv === 'trips' ? S.pv : 'map';
    NAV = /^[GHI]$/.test(o.ph) ? 'B' : /^[BC]$/.test(o.tn) ? o.tn : 'A';
    HL = pv === 'map' && (o.ph === 'D' || o.ph === 'F') ? S.hl || null : null;
    var body = pv === 'places' ? phPlaces(root, M) : pv === 'trips' ? phTrips(root, M) : ({ B: phB, C: phC, D: phD, E: phE, F: phF, G: phG, H: phH, I: phI }[o.ph] || phA)(root, M);
    return '<div class="tv-pg tv-phone tv-t1A tv-ph' + o.ph + ' tv-tm-' + o.tm + ' tv-nav' + NAV + ' tv-pv-' + pv + '">' +
      (S.err ? '<div class="tv-errbar" role="alert"><span>' + esc(S.err) + '</span><button class="tv-ib tv-x" data-a="errx" aria-label="Dismiss">✕</button></div>' : '') +
      '<div class="tv-pbody' + (HL ? ' tv-hlact' : '') + '">' + body + '</div>' + tabsHtml(S) + (pv === 'map' ? sheetHtml(root, M) : '') + dialogHtml(root) + '</div>';
  }
  function gfit(root) {
    var gm = root.querySelector('.tv-gm'); if (!gm) return;
    var sv = gm.querySelector('.tv-pmap svg'); if (!sv) return;
    var w = gm.clientWidth, h = gm.clientHeight; if (!w || !h) return;
    var a = w / h, vw = GVB[2], vh = GVB[3], x0 = GVB[0], y0 = GVB[1];
    if (a > vw / vh) {
      var nw = Math.min(vh * a, 930 - 120); x0 = Math.max(120, Math.min(930 - nw, x0 + vw / 2 - nw / 2)); vw = nw;
    } else { var nh3 = vw / a; y0 -= (nh3 - vh) / 2; vh = nh3; }
    sv.setAttribute('viewBox', x0.toFixed(1) + ' ' + y0.toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1));
  }
  function panBig(root, M) {
    var S = root._tv.S, scr = root.querySelector('.tv-pmap-big .tv-mscr'), G = window.TRAVEL_GEO;
    if (!scr || !G) return;
    if (S.bigx == null) {
      var xs = G.c.filter(function (c) { return M.been[c.n] || M.upC[c.n]; }).map(function (c) { return c.c[0]; });
      var mid = xs.length ? (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2 : 480;
      S.bigx = (mid - VB0[0]) / VB0[2];
    }
    scr.scrollLeft = Math.max(0, Math.min(scr.scrollWidth - scr.clientWidth, Math.round(S.bigx * scr.scrollWidth - scr.clientWidth / 2)));
    if (!scr.__tvb) { scr.__tvb = 1; scr.addEventListener('scroll', function () { S.bigx = (scr.scrollLeft + scr.clientWidth / 2) / scr.scrollWidth; }); }
  }
  function panMap(root) {
    var S = root._tv.S, scr = root.querySelector('.tv-pmap-zoom .tv-mscr'), G = window.TRAVEL_GEO;
    if (!scr || !G) return;
    var W = scr.scrollWidth, H = scr.scrollHeight, w = scr.clientWidth, h = scr.clientHeight;
    if (S.panTo || S.mzx == null) {
      var c = S.panTo && geoC(countryOf(root, S.panTo)), eu = euBox(G);
      var cx = c ? c.c[0] : eu[0] + eu[2] / 2, cy = c ? c.c[1] : eu[1] + eu[3] / 2;
      S.mzx = (cx - VB0[0]) / VB0[2]; S.mzy = (cy - VB0[1]) / VB0[3]; S.panTo = null;
    }
    scr.scrollLeft = Math.max(0, Math.min(W - w, Math.round(S.mzx * W - w / 2)));
    scr.scrollTop = Math.max(0, Math.min(H - h, Math.round(S.mzy * H - h / 2)));
  }

  function draw(root) {
    var X = root._tv, S = X.S, o = X.opts;
    readDlg(root);
    var ae = root.ownerDocument && root.ownerDocument.activeElement, fk = null, ss = null, se = null;
    if (ae && root.contains(ae) && ae.tagName === 'INPUT') { fk = ae.getAttribute('name') || (ae.classList.contains('tv-q2') ? '.tv-q2' : ae.classList.contains('tv-q') ? '.tv-q' : null); try { ss = ae.selectionStart; se = ae.selectionEnd; } catch (e) {} }
    var M = model(root), nRows = rowsFor(root, M).length;
    var rw = root.clientWidth || 0, nar = X.narrow = rw > 0 && rw <= 640;
    if (nar) root.innerHTML = phoneHtml(root, M);
    else {
      var low = (o.t2 === 'A' ? '<section class="tv-sec tv-ups">' + upcomingHtml(root, M) + '</section>' : '') + '<section class="tv-sec tv-stats">' + statsHtml(root, M) + '</section>';
      root.innerHTML = '<div class="tv-pg tv-t1' + o.t1 + ' tv-t2' + o.t2 + ' tv-t3' + o.t3 + '">' +
        '<header class="tv-hd"><h1 class="tv-h1">Travel</h1><div class="tv-hctl">' +
        '<input class="tv-q" type="search" placeholder="Search places" value="' + esc(S.q) + '" aria-label="Search places"><button class="tv-pb" data-a="add">+ Add trip</button></div></header>' +
        (S.err ? '<div class="tv-errbar" role="alert"><span>' + esc(S.err) + '</span><button class="tv-ib tv-x" data-a="errx" aria-label="Dismiss">✕</button></div>' : '') +
        (o.t2 === 'B' ? bannerHtml(root, M) : '') +
        '<div class="tv-body"><div class="tv-map">' + mapHtml(root, M) + '</div>' +
        '<div class="tv-low tv-low' + (o.t2 === 'A' ? '2' : '1') + '">' + low + '</div>' +
        '<section class="tv-right"><div class="tv-sh"><h2 class="tv-h2">Places</h2><span class="tv-meta">' + nRows + '</span><span class="tv-shc">' + segHtml(S) + ddHtml(S) + '</span></div><div class="tv-places' + (o.t3 === 'B' ? '' : ' tv-dense') + '">' + (o.t3 === 'B' ? listB(root, M) : listA(root, M)) + '</div></section>' +
        '</div>' + dialogHtml(root) + '</div>';
    }
    if (S.focusQ && !fk) fk = S.focusQ === 'ph' ? '.tv-q2' : '.tv-q';
    if (fk) {
      var el = fk === '.tv-q' || fk === '.tv-q2' ? root.querySelector(fk) : root.querySelector('.tv-dlg [name="' + fk + '"]');
      if (el) { el.focus(); try { if (ss != null) el.setSelectionRange(ss, se); else el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} }
    }
    if (nar) { panMap(root); panBig(root, M); gfit(root); }
  }

  function doWrite(root, kind, payload, label, onOk, onFail) {
    var X = root._tv, p;
    try { p = X.api && X.api.write ? X.api.write(kind, payload) : Promise.resolve(); } catch (e) { p = Promise.reject(e); }
    return Promise.resolve(p).then(function (r) { if (onOk) onOk(r); draw(root); return r; }, function (e) {
      if (onFail) onFail(e);
      X.S.err = 'Couldn’t save ' + label + ' to Notion' + (e && (e.message || typeof e === 'string') ? ': ' + (e.message || e) : '.');
      draw(root);
    });
  }
  function writeStatus(root, id, status, label) {
    var S = root._tv.S, had = Object.prototype.hasOwnProperty.call(S.over, id), prev = S.over[id], over = S.over;
    over[id] = status; S.err = null; draw(root);
    return doWrite(root, 'setStatus', { pageId: id, status: status }, label, null, function () { if (over[id] === status) { if (had) over[id] = prev; else delete over[id]; } });
  }
  function addRow(root, t, payload, onFail) {
    var S = root._tv.S, added = S.added;
    t.pend = true; t.wrote = t.status; added.push(t); S.err = null; draw(root);
    return doWrite(root, 'addTrip', payload, '“' + t.name + '”', function (r) {
      t.pend = false;
      var nid = r && (r.id || r.pageId);
      if (!nid) { t.local = true; return; }
      t.id = nid;
      if (t.status !== t.wrote) { var st = t.status; t.status = t.wrote; writeStatus(root, nid, st, '“' + t.name + '”'); }
    }, function () { var i = added.indexOf(t); if (i >= 0) added.splice(i, 1); if (onFail) onFail(); });
  }
  function setStatus(root, name, status, ctx) {
    var X = root._tv, S = X.S, M = model(root);
    var row = M.rowBy[name];
    if (!row && ctx === 'map') {
      if (status === 'Done' && M.been[name]) return;
      if (status === 'Dream' && M.list[name] && !M.been[name]) return;
      if (M.calBy[name]) return;
    }
    if (row) {
      if (row.status === status) return;
      if (isUpSt(row.status) && status !== 'Done') return;
      var real = S.added.filter(function (a) { return a.id === row.id; })[0];
      if (real && (real.pend || real.local)) { real.status = status; draw(root); return; }
      return writeStatus(root, row.id, status, '“' + name + '”');
    }
    var t = { id: 'tmp-' + (++S.seq), name: name, status: status, region: regionOf(X.data, name) || 'Other', types: [], style: [], duration: '', notes: '' };
    return addRow(root, t, { destination: name, region: regionOf(X.data, name), status: status, start: null, end: null, duration: '', notes: '' });
  }
  function saveDlg(root) {
    var S = root._tv.S, D = S.dlg, dest = (D.destination || '').trim();
    if (!dest) { D.err = 'Add a destination.'; draw(root); return; }
    if (D.start && D.end && D.end < D.start) { D.err = 'The end date is before the start date.'; draw(root); return; }
    var region = regionOf(root._tv.data, dest);
    var payload = { destination: dest, region: region, status: D.status, start: D.start || null, end: D.end || null, duration: durOf(D.start, D.end), notes: (D.notes || '').trim() };
    var keep = cp(D); keep.err = null;
    S.dlg = null;
    return addRow(root, { id: 'tmp-' + (++S.seq), name: dest, status: D.status, region: region || 'Other', types: [], style: [], duration: payload.duration, notes: payload.notes, start: payload.start, end: payload.end }, payload,
      function () { if (!S.dlg) { keep.err = 'Not saved. Try again.'; S.dlg = keep; } });
  }
  function saveUp(root, id) {
    var X = root._tv, S = X.S, u = (X.data.upcoming || []).filter(function (x) { return x.id === id; })[0];
    if (!u || S.saved[id]) return;
    S.saved[id] = true;
    var name = u.country || u.title, region = u.region || regionOf(X.data, name);
    return addRow(root, { id: 'tmp-' + (++S.seq), name: name, status: 'Booked', region: region || 'Other', types: [], style: [], duration: durOf(u.start, u.end), notes: u.note || '', start: u.start, end: u.end, fromCal: id },
      { destination: name, region: region || null, status: 'Booked', start: u.start, end: u.end, duration: durOf(u.start, u.end), notes: u.note || '', calendarEventId: id.replace(/^cal-/, '') },
      function () { delete S.saved[id]; });
  }

  function readDlg(root) {
    var D = root._tv.S.dlg, box = root.querySelector('.tv-dlg'); if (!D || !box) return;
    ['destination', 'start', 'end', 'notes'].forEach(function (k) { var i = box.querySelector('[name="' + k + '"]'); if (i) D[k] = i.value; });
  }
  function wire(root) {
    root.addEventListener('click', function (e) {
      var X = root._tv, S = X.S, t = e.target, el = t.closest ? t.closest('[data-a]') : null;
      if (root._tv.narrow && t.closest && t.closest('.tv-pmap')) { try { localStorage.setItem('tvhint', '1'); } catch (e2) {  } }
      var glo = root._tv.narrow && t.closest && t.closest('.tv-pmap-globe');
      if (glo && S.gdrag && Date.now() - S.gdrag < 400) return;
      if (glo && !S.mz && t.closest('svg')) {
        var gs = glo.querySelector('svg').getBoundingClientRect(), P0 = globeProj(S, 400);
        var ll = P0.invert([(e.clientX - gs.left) / gs.width * 400, (e.clientY - gs.top) / gs.height * 400]);
        if (ll && !isNaN(ll[0])) S.grot = [-ll[0], -ll[1]];
        S.mz = true; draw(root); return;
      }
      var hf = root._tv.narrow && t.closest && t.closest('.tv-pmap-halves .tv-half');
      if (hf && !(t.closest('[data-a]') && !t.closest('svg'))) {
        var hr = hf.querySelector('svg').getBoundingClientRect(), x0 = +hf.getAttribute('data-x0'), hw = +hf.getAttribute('data-w'), y0 = +hf.getAttribute('data-y0'), hh = +hf.getAttribute('data-h');
        var gx = x0 + (e.clientX - hr.left) / (hr.width || 1) * hw, gy = y0 + (e.clientY - hr.top) / (hr.height || 1) * hh;
        S.mzx = Math.max(0, Math.min(1, (gx - VB0[0]) / VB0[2])); S.mzy = Math.max(0, Math.min(1, (gy - VB0[1]) / VB0[3])); S.mz = true; S.panTo = null; draw(root); return;
      }
      var whole = root._tv.narrow && t.closest && t.closest('.tv-pmap-whole, .tv-pmap-big');
      if (whole && !(t.closest('[data-a]') && !t.closest('svg'))) {
        var sv = whole.querySelector('svg').getBoundingClientRect();
        root._tv.S.mzx = Math.max(0, Math.min(1, (e.clientX - sv.left) / (sv.width || 1)));
        root._tv.S.mzy = Math.max(0, Math.min(1, (e.clientY - sv.top) / (sv.height || 1)));
        root._tv.S.mz = true; root._tv.S.panTo = null; draw(root); return;
      }
      if (!el && t.closest && t.closest('path.tv-c, circle.tv-dot, g.tv-dg, circle.tv-mk')) el = t.closest('path.tv-c, circle.tv-dot, g.tv-dg, circle.tv-mk');
      if (!el || !root.contains(el)) {
        var ch = false;
        if (S.dd && !(t.closest && t.closest('.tv-menu'))) { S.dd = false; ch = true; }
        if (S.sel && !(t.closest && t.closest('.tv-pop, .tv-sheet'))) { S.sel = null; ch = true; }
        if (ch) { S.focusQ = false; draw(root); }
        return;
      }
      var a = el.getAttribute('data-a');
      if (!a) { var n = el.getAttribute('data-n'); S.sel = S.sel === n ? null : n; S.focusQ = false; S.dd = false; draw(root); return; }
      if (a === 'dd') { S.dd = !S.dd; S.focusQ = false; draw(root); return; }
      if (S.dd && a !== 'grp') S.dd = false;
      if (a === 'show') { S.show = el.getAttribute('data-v'); S.sel = null; }
      else if (a === 'grp') { S.grp = el.getAttribute('data-v'); S.dd = false; }
      else if (a === 'zoom') { S.zoom = el.getAttribute('data-v'); }
      else if (a === 'pv') { S.pv = el.getAttribute('data-v'); S.dd = false; if (el.getAttribute('data-ps')) { S.pshow = el.getAttribute('data-ps'); S.qOpen = false; S.q = ''; } }
      else if (a === 'pick') { var pn = el.getAttribute('data-n'); if (el.getAttribute('data-pv')) { S.pv = 'map'; S.sel = pn; S.panTo = pn; S.mz = true; } else S.sel = S.sel === pn ? null : pn; }
      else if (a === 'hl') { var hv = el.getAttribute('data-v'); S.hl = S.hl === hv ? null : hv; S.sel = null; }
      else if (a === 'pcat') { S.pcat = el.getAttribute('data-v'); }
      else if (a === 'gshow') { var gv = el.getAttribute('data-v'); S.gshow = (S.gshow || 'all') === gv ? 'all' : gv;  try { localStorage.setItem('tvgshow', S.gshow); } catch (x) {} }
      else if (a === 'ggrp') { S.ggrp = el.getAttribute('data-v'); try { localStorage.setItem('tvgrp', S.ggrp); } catch (x) {} }
      else if (a === 'pshow') { S.pshow = el.getAttribute('data-v'); }
      else if (a === 'qopen') { S.qOpen = true; S.focusQ = 'ph'; draw(root); return; }
      else if (a === 'qclose') { S.qOpen = false; S.q = ''; }
      else if (a === 'tall') { S.tAll = true; }
      else if (a === 'close') { S.sel = null; }
      else if (a === 'mfull') { S.mz = false; S.mzx = S.mzy = null; S.grot = null; S.bigx = null; }
      else if (a === 'errx') { S.err = null; }
      else if (a === 'set') { e.stopPropagation(); S.focusQ = false; return setStatus(root, el.getAttribute('data-n'), el.getAttribute('data-s'), el.getAttribute('data-ctx')); }
      else if (a === 'add') { S.dlg = { destination: '', status: 'Dream', start: '', end: '', notes: '' }; }
      else if (a === 'dlgclose') { S.dlg = null; }
      else if (a === 'dlgst') { readDlg(root); S.dlg.status = el.getAttribute('data-s'); }
      else if (a === 'sug') { var di = root.querySelector('.tv-dlg [name="destination"]'); if (di) di.value = el.getAttribute('data-v'); readDlg(root); }
      else if (a === 'dlgsave') { readDlg(root); S.focusQ = false; return saveDlg(root); }
      else if (a === 'saveup') { S.focusQ = false; return saveUp(root, el.getAttribute('data-id')); }
      S.focusQ = false; draw(root);
    });
    root.addEventListener('input', function (e) {
      var tg = e.target, S = root._tv.S;
      if (tg.classList && tg.classList.contains('tv-q')) { S.q = tg.value; S.focusQ = tg.classList.contains('tv-q2') ? 'ph' : true; draw(root); return; }
      var box = tg.closest && tg.closest('.tv-dlg'); if (!box || !S.dlg) return;
      readDlg(root);
      if (tg.name === 'destination') {
        var sg = box.querySelector('.tv-sug'), h = sugHtml(root, tg.value); sg.innerHTML = h; sg.classList.toggle('tv-hide', !h);
        box.querySelector('.tv-dreg').textContent = regHint(root, tg.value);
      }
      if (tg.name === 'start' || tg.name === 'end') box.querySelector('.tv-ddur').textContent = durHint(S.dlg);
    });
    root.addEventListener('change', function (e) { var tg = e.target, S = root._tv.S; if (S.dlg && (tg.name === 'start' || tg.name === 'end')) { readDlg(root); var b = root.querySelector('.tv-ddur'); if (b) b.textContent = durHint(S.dlg); } });
    var RO = root.ownerDocument && root.ownerDocument.defaultView && root.ownerDocument.defaultView.ResizeObserver;
    if (RO) { try { new RO(function () { var X = root._tv, w = root.clientWidth || 0; if (X && X.data && (w > 0 && w <= 640) !== !!X.narrow) draw(root); }).observe(root); } catch (e) {  } }
    root.addEventListener('scroll', function (e) { var tg = e.target, S = root._tv.S; if (tg && tg.classList && tg.classList.contains('tv-mscr') && root._tv.narrow && tg.parentElement && tg.parentElement.classList.contains('tv-pmap-zoom') && tg.scrollWidth) { S.mzx = (tg.scrollLeft + tg.clientWidth / 2) / tg.scrollWidth; S.mzy = (tg.scrollTop + tg.clientHeight / 2) / tg.scrollHeight; } }, true);
    var gd = null;
    root.addEventListener('pointerdown', function (e) { var S = root._tv.S, g = e.target.closest && e.target.closest('.tv-lk-globe'); if (!g) return; gd = { x: e.clientX, y: e.clientY, r: (S.grot || [-15, -28]).slice(), w: g.getBoundingClientRect().width, moved: false }; });
    root.addEventListener('pointermove', function (e) {
      if (!gd) return; var S = root._tv.S, dx = e.clientX - gd.x, dy = e.clientY - gd.y;
      if (!gd.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
      gd.moved = true; var k = 180 / (gd.w || 300) / (S.mz ? 2.1 : 1);
      S.grot = [gd.r[0] + dx * k, Math.max(-80, Math.min(80, gd.r[1] - dy * k))]; regloBe(root); e.preventDefault();
    });
    var gend = function () { if (gd && gd.moved) root._tv.S.gdrag = Date.now(); gd = null; };
    root.addEventListener('pointerup', gend); root.addEventListener('pointercancel', gend);

    var onKey = function (e) {
      if (!root.isConnected) { document.removeEventListener('keydown', onKey); return; }
      var S = root._tv.S;
      if (e.key === 'Escape') { if (S.dlg) S.dlg = null; else if (S.dd) S.dd = false; else if (S.sel) S.sel = null; else if (S.qOpen) { S.qOpen = false; S.q = ''; } else return; S.focusQ = false; draw(root); }
    };
    if (root.__tvKey) document.removeEventListener('keydown', root.__tvKey);
    root.__tvKey = onKey; document.addEventListener('keydown', onKey);
  }

  window.PAGES.travel = {
    options: [
      { id: 't1', title: 'מפה', why: 'כמה מהר רואים איפה הייתי ומה ברשימה', choices: [
        { v: 'A', label: 'מדינות צבועות', desc: 'כל מדינה שהייתי בה צבועה כחול, רשימה במסגרת מקווקוות (כמו v1)' },
        { v: 'B', label: 'נקודות', desc: 'מפה אפורה עם נקודה לכל מדינה, כמו בעיצוב Flowstep' }], def: 'A', rec: 'A' },
      { id: 't2', title: 'טיולים קרובים', why: 'הטיול הבא צריך להיות מול העיניים; נושן + יומן ממוזגים בשתי האפשרויות', choices: [
        { v: 'A', label: 'מקטע מתחת למפה', desc: 'רשימת "Upcoming" ליד סיכום היבשות' },
        { v: 'B', label: 'באנר "הטיול הבא"', desc: 'שורה בראש העמוד: הטיול הבא + ספירה לאחור, ואחריו הבאים בתור' }], def: 'B', rec: 'B' },
      { id: 't3', title: 'רשימת מקומות', why: 'לסמן מהר "הייתי / ברשימה" בלי לחפש במפה', choices: [
        { v: 'A', label: 'שורות + מתג', desc: 'שורה לכל יעד לפי יבשת, עם מתג Been there | On the list' },
        { v: 'B', label: 'שתי עמודות', desc: 'Been there מול On the list, צ׳יפים לפי יבשת, חץ להעביר' }], def: 'A', rec: 'A' },
      { id: 'ph', title: 'טלפון: Overview', why: 'מסך הפתיחה של Travel בטלפון. רשימות המקומות נמצאות ב-Places והטיולים ב-Trips, אז כאן נשאר רק מה שאין שם', choices: [
        { v: 'G', label: '1 · כמו היום, מסודר', desc: 'מסך אחד: מפה, שורה של מספרים והטיול הבא, ושורה לכל יבשת או לכל סוג טיול (מתג Continent / Type). ירוק = הייתי, חום = רוצה' },
        { v: 'H', label: '2 · לפי סוג טיול', desc: 'מסך אחד: מפה, ה-Want מחולק לפי סוג טיול, וה-Been בגוש אחד' },
        { v: 'I', label: '3 · שני גושים', desc: 'מסך אחד: מפה, כל ה-Want בגוש אחד וכל ה-Been בגוש אחד, בלי קבוצות' },
        { v: 'A', label: 'היום', desc: 'מפה, 3 מספרים, כרטיס הטיול הבא + הטיול שאחריו, ה-Wishlist וה-Been כצ׳יפים' },
        { v: 'D', label: '2 · מפה + מספרים', desc: 'כל העולם, 3 מספרים (הנקודה ליד כל מספר היא גם המקרא), הטיול הבא ואחריו השני. לחיצה על מספר מדגישה את המדינות במפה' },
        { v: 'E', label: '3 · עולם + אירופה', desc: 'כל העולם, ומתחתיו הגדלה של אירופה (שם רוב המדינות שלך, שבמפת העולם הן נקודות קטנות). שורת מספרים ושורת הטיול הבא' },
        { v: 'F', label: '4 · הטיול הבא קודם', desc: 'כרטיס הטיול הבא והשני למעלה, מתחתיו כל העולם, ו-3 המספרים' },
        { v: 'B', label: '5 · Next trip first (ישן)', desc: 'כרטיס גדול של הטיול הבא ואחריו הבא בתור, מתחת מפה, מספרים ורשימה' },
        { v: 'C', label: '6 · Continents (ישן)', desc: 'מספרים, רצועת מפה קטנה, שורה לכל יבשת; הטיול הבא בשורה למטה' }], def: 'G', rec: 'G' },
      { id: 'tm', title: 'מראה המפה', why: 'איך המפה עצמה נראית, בכל אחת מגרסאות הטלפון. כחול מלא = הייתי, תכלת עם מסגרת = ברשימה', choices: [
        { v: 'flat', label: '1 · שטוחה (היום)', desc: 'כל המדינות עם גבולות, כמו היום' },
        { v: 'globe', label: '2 · גלובוס', desc: 'כדור שמסובבים באצבע. לחיצה מסובבת לשם ומגדילה' },
        { v: 'dots', label: '3 · נקודות', desc: 'העולם מנקודות. גם מדינה קטנה מקבלת נקודה גדולה כשהיית בה' },
        { v: 'simple', label: '4 · רכה', desc: 'בלי קווי גבול בין המדינות, צבעים רכים, ונקודה למדינות קטנות שהיית בהן או ברשימה' }], def: 'simple', rec: 'simple' },
      { id: 'pc', title: 'Places → Wishlist: לפי סוג טיול', why: 'כדי לבחור לאן לטוס: היעדים מחולקים לפי התגיות Style שלך ב-Notion. הטיולים שכבר הוזמנו בשורה נפרדת', choices: [
        { v: 'A', label: '1 · היום', desc: 'רשימה אחת בשני טורים, כולל הטיולים שכבר הוזמנו' },
        { v: 'B', label: '2 · קבוצות', desc: 'כותרת קצרה לכל סוג (חורף, ספארי, טרקים, רואד טריפ, תרבות) והיעדים מתחתיה' },
        { v: 'C', label: '3 · כרטיסים', desc: 'כרטיס לכל סוג עם היעדים בתוכו' },
        { v: 'D', label: '4 · סינון', desc: 'שורת סוגים אחת למעלה ורשימה מסוננת מתחת. יעד עם שני סוגים מופיע בשניהם' }], def: 'B', rec: 'B' },
      { id: 'tn', title: 'מעבר בין המסכים של Travel', why: 'פחות שורות של טאבים: היום יש 3 (Overview/Places/Trips, Been/Wishlist, והעמודים למטה)', choices: [
        { v: 'A', label: '1 · היום', desc: 'Overview / Places / Trips, ובתוך Places עוד Been / Wishlist' },
        { v: 'B', label: '2 · בלי טאבים', desc: 'המפה היא המסך הראשי. לחיצה על מספר ה-Been פותחת אותו, על מספר ה-Wishlist אותו, ועל כרטיס הטיול את Trips. חץ אחד חוזר' },
        { v: 'C', label: '3 · שני טאבים', desc: 'Map | Wishlist למעלה. Been נפתח מהמספר במפה ו-Trips מכרטיס הטיול, עם חץ חזרה' }], def: 'B', rec: 'B' }
    ],
    render: function (root, data, opts, api) {
      data = data || {};
      if (!root._tv) { root._tv = { S: { gshow: (function () { try { return localStorage.getItem('tvgshow') || 'all'; } catch (x) { return 'all'; } })(), ggrp: (function () { try { return localStorage.getItem('tvgrp') || 'cont'; } catch (x) { return 'cont'; } })(), over: {}, added: [], saved: {}, seq: 0, pv: 'map', show: 'all', pshow: 'been', qOpen: false, panX: null, panTo: null, grp: 'cont', zoom: 'world', q: '', sel: null, dd: false, dlg: null, focusQ: false, err: null } }; wire(root); }
      var X = root._tv, key = data.fetchedAt ? 'f:' + data.fetchedAt : data;
      if (X.data && X.key !== key) { X.S.over = {}; X.S.added = []; X.S.saved = {}; X.S.err = null; }
      X.key = key; X.data = data; X.api = api;
      X.opts = { t1: (opts && opts.t1) || 'A', t2: (opts && opts.t2) || 'B', t3: (opts && opts.t3) || 'A', ph: (opts && opts.ph) || 'G', tm: (opts && opts.tm) || 'simple', pc: (opts && opts.pc) || 'B', tn: (opts && opts.tn) || 'B' };
      draw(root);
    }
  };
})();
export const travel = window.PAGES.travel
