// @ts-nocheck
// Exact copy of apps/styler-scorer/scorer.js, made by tools/sync_scorer.ts. Edit the original, then re-run the tool.
// Outfit scorer for the Styler try-on (extracted from the Life Dashboard).
// Scores a look {t, l, b, s} (tee, layer, bottoms, shoes ids). Higher = better; >= 3.5 = green.

export const AT = {
  T02:{L:.2,f:'e',h:35,s:.15,tx:'jersey',fm:1.5,pt:'stripe'},T03:{L:1,f:'n',s:0,tx:'jersey',fm:0},T04:{L:0,f:'n',s:0,tx:'jersey',fm:1.5},T05:{L:1,f:'n',s:0,tx:'jersey',fm:1.5},T15:{L:.35,f:'n',h:100,s:.2,tx:'jersey',fm:1.5},T16:{L:.1,f:'n',h:45,s:.12,tx:'jersey',fm:1.5},
          T06:{L:.3,f:'e',h:35,s:.25,tx:'jersey',fm:1.5},T07:{L:.85,f:'e',h:25,s:.4,tx:'jersey',fm:1.5},T08:{L:.7,f:'n',s:0,tx:'jersey',fm:1.5},T09:{L:.25,f:'b',h:205,s:.3,tx:'jersey',fm:1.5},
          T10:{L:.75,f:'e',h:25,s:.4,tx:'jersey',fm:1,pt:'graphic'},T11:{L:.1,f:'e',h:45,s:.12,tx:'jersey',fm:1,pt:'graphic'},T12:{L:.1,f:'e',h:45,s:.12,tx:'jersey',fm:1,pt:'graphic'},T13:{L:.95,f:'n',s:0,tx:'jersey',fm:1,pt:'graphic'},T14:{L:.55,f:'n',s:0,tx:'jersey',fm:1,pt:'graphic'},
          K01:{L:.2,f:'e',w:3,h:35,s:.2,tx:'pile',fm:1.5,pt:'ethnic',pal:[[40,.15,.15],[30,.65,.35]]},K02:{L:1,f:'n',w:2,s:0,tx:'fleece',fm:1},K03:{L:.7,f:'b',w:1,h:200,s:.3,tx:'flannel',fm:1.5,pt:'plaid',pal:[[220,.8,.35],[75,.55,.3],[210,.2,.15]]},K04:{L:.2,f:'e',w:1,h:45,s:.15,tx:'flannel',fm:1.5,pt:'plaid',pal:[[45,.15,.15],[25,.85,.35]]},
          K05:{L:.95,f:'n',w:2,o:1,s:0,tx:'tech',fm:1},K06:{L:.95,f:'n',w:2,o:1,s:0,tx:'tech',fm:1},K07:{L:.45,f:'e',w:3,o:1,h:45,s:.75,tx:'tech',fm:.5,pal:[[45,.45,.75]]},
          J02:{L:.2,f:'d',h:210,s:.25,tx:'denim',fm:1},J03:{L:.3,f:'d',h:210,s:.2,tx:'denim',fm:1},J04:{L:.5,f:'d',h:215,s:.4,tx:'denim',fm:1},J05:{L:.9,f:'d',h:225,s:.4,tx:'denim',fm:1.5},
          P01:{L:.4,f:'e',o:1,h:35,s:.3,tx:'tech',fm:.5},P02:{L:.75,f:'n',o:1,s:0,tx:'tech',fm:.5},
          S01:{L:0,f:'n',s:0,fm:2},S02:{L:.1,f:'n',s:0,fm:1},S03:{L:.6,f:'e',sum:1,h:30,s:.35,fm:1},S04:{L:.35,f:'e',o:1,h:38,s:.3,fm:.5},S05:{L:.85,f:'n',s:0,fm:1} };

const lookKey = (g) => [g.t, g.l || '-', g.b, g.s].join('|')
const pairs = (g) => { const a = [g.t, g.l, g.b, g.s].filter(Boolean), out = []; for (let x = 0; x < a.length; x++) for (let y = x + 1; y < a.length; y++) out.push(a[x] < a[y] ? a[x] + '+' + a[y] : a[y] + '+' + a[x]); return out }
const hueD = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }
export const TRIPG = { S04: 1, P01: 1, P02: 1 }
export const GREEN = 3.5

/** pref: {w, no, yes, mid, fav} learned ratings; mode: 'day' | 'trip'; band: 'hot'|'warm'|'mild'|'cool'; rain: bool */
export function createScorer({ pref = {}, mode = 'day', band = 'mild', rain = false } = {}) {
  const PREF = { w: {}, no: {}, yes: {}, ...pref }, MODE = mode, WXB = band, WXR = rain
  const scoreLook = function (g, why, band, rain) {
          if (band === undefined) { band = WXB; rain = WXR; }
          var t = AT[g.t] || AT.T04, b = AT[g.b] || AT.J03, s = AT[g.s] || AT.S02, l = g.l ? (AT[g.l] || null) : null, sc = 0;
          var veto = 0, add = function (v, txt, hard) { sc += v; if (hard) veto = 1; if (why && txt) why.push([hard ? v - 5 : v, txt]); };
          // 1 value contrast (light vs dark) — the #1 menswear rule
          var dtb = Math.abs(t.L - b.L); if (dtb >= .35) add(2, 'light/dark contrast'); else if (dtb < .15 && !l && !(t.f === 'n' && b.f === 'n')) add(-2, 'top and pants too similar');   // an open layer splits them (user: black tee + plaid + raw jeans = good)
          if (l) { var dl = Math.abs(l.L - t.L); if (dl >= .35) add(1.5, 'layer stands out from shirt'); else if (dl < .15) add(-1.5, 'layer blends into shirt'); }
          // 2 color harmony on the color wheel (neutrals go with everything)
          var col = [t, l, b, s].filter(function (x) { return x && x.s >= .2; }), comp = 0, ana = 0, clash = 0;
          for (var i = 0; i < col.length; i++) for (var j = i + 1; j < col.length; j++) { var dh = hueD(col[i].h, col[j].h);
            if (dh >= 150) comp = 1; else if (dh <= 35) ana = 1; else if (col[i].s > .35 && col[j].s > .35) clash = 1; }
          if (comp) add(1.5, 'complementary colors (blue + earth)'); else if (ana && col.length >= 2) add(.5, 'analogous colors');
          if (clash) add(-2, 'colors clash', 1);
          if (!col.length) add(.5, 'clean neutral palette');
          var hues = []; [t, l, b, s].forEach(function (x) { if (!x || x.tx === 'denim') return; (x.pal || [[x.h, x.L, x.s]]).forEach(function (c) { if (c[2] >= .2 && !hues.some(function (h) { return hueD(h, c[0]) <= 30; })) hues.push(c[0]); }); });
          if (hues.length > 2) add(-2, 'too many colors', 1);
          // tone groups incl. neutrals (user: black + brown + blue = too many). light = white/cream, dark = black/charcoal, grey, earth, blue
          var grp = function (x) { if (x.tx === 'denim' || (x.s >= .2 && x.h >= 180 && x.h <= 260)) return 'blue'; if (x.s >= .2) return x.h < 70 ? 'earth' : 'c' + Math.round(x.h / 40);
            return x.L <= .25 ? 'light' : x.L >= .8 ? 'dark' : 'grey'; };
          var G = {}; [t, l, b, s].forEach(function (x) { if (!x) return; G[grp(x)] = 1; (x.pal || []).forEach(function (c) { if (c[2] >= .3) G[grp({ h: c[0], L: c[1], s: c[2] })] = 1; }); });
          var nG = Object.keys(G).filter(function (k) { return k !== 'light' && k !== 'dark' && k !== 'grey'; }).length;   // max 2 colors + any neutrals (white/black/grey)
          if (nG > 2) add(-2, 'too many colors (' + nG + ')', 1); else if (nG <= 1) add(.5, 'calm palette');
          var brownDark = [t, l, b].some(function (x) { return x && x.f === 'e' && x.L >= .6; }), blackPc = [t, l, b, s].some(function (x) { return x && x.s < .2 && x.L >= .85; });
          if (brownDark && blackPc) add(-2, 'brown with black', 1);                  // max 2 colors + neutrals/denim (user: no "lots of colors")
          if (col.filter(function (x) { return x.s > .6; }).length && col.filter(function (x) { return x.s > .35; }).length > 1) add(-1, 'two loud colors');
          if (t.f === 'e' && b.f === 'e' && s.L > .2) add(-1, 'tonal earth needs a white anchor');
          // shirt under a layer must relate: a colored shirt has to echo a color of the layer (or pants); neutrals (white/black/grey) always work
          var pal = l ? (l.pal || (l.s >= .2 ? [[l.h, l.L, l.s]] : [])) : [];                                                        // neutral layer (black/grey) = any shirt OK
          if (l && t.s >= .2 && pal.length) {
            var echo = pal.some(function (c) { return hueD(c[0], t.h) <= 30 && Math.abs(c[1] - t.L) <= .35; });
            if (echo) add(1, 'shirt echoes a color in the outfit'); else add(-3, 'shirt color doesn\'t relate to the layer', 1); }
          // open layer vs pants: two dark blocks of similar tone merge into one mass
          var lightAcc = (l && l.pal || []).some(function (c) { return c[1] <= .35; });   // plaid with a light stripe breaks up the mass
          if (l && !lightAcc && l.L >= .65 && b.L >= .65 && Math.abs(l.L - b.L) < .3) add(-2, 'dark layer melts into dark pants', 1);
          // 3 texture: contrast between pieces, and fabrics that belong together
          if (l && (l.tx === 'pile' || l.tx === 'flannel' || l.tx === 'fleece')) add(.5, 'texture contrast over smooth tee');
          if (l && l.tx === 'flannel' && b.tx === 'denim') add(1, 'flannel + denim (heritage)');
          if (l && (l.tx === 'pile' || l.tx === 'fleece') && (b.tx === 'denim' || b.o)) add(.5, 'cozy fleece + rugged pants');
          if (l && l.tx === 'tech' && b.tx === 'tech') add(1, 'technical set (outdoor)');
          if (l && l.tx === 'tech' && g.s === 'S01') add(-1, 'tech shell with dress sneakers');
          // 4 garment type / formality: pieces from the same world
          var fms = [t, l, b, s].filter(Boolean).map(function (x) { return x.fm; }), span = Math.max.apply(null, fms) - Math.min.apply(null, fms);
          if (span > 1) add(-1.5 * (span - 1) * 2, 'mixes sporty and dressy pieces'); else if (span <= .5) add(.5, 'consistent style');
          var pats = [t, l].filter(function (x) { return x && x.pt; }); if (pats.length > 1) add(pats.some(function (x) { return x.pt === 'plaid' || x.pt === 'ethnic'; }) && pats.some(function (x) { return x.pt === 'stripe' || x.pt === 'graphic'; }) ? -2 : -1, 'two patterns fight', 1);
          if (t.pt === 'graphic' && !l) add(.3, 'graphic tee as the focus');
          if (g.t === 'T03') add(-3, 'gym tank');
          // 5 shoes + season
          if (s.L < .15) add(.5, 'white sneakers anchor it');
          if (g.s === 'S05' && (t.L > .8 || (l && l.L > .8) || b.L > .8)) add(1, 'black shoes echo a dark piece');
          if (g.s === 'S05' && t.L < .2 && b.L < .35 && !l) add(-1, 'black shoes heavy under light outfit');
          if (s.sum && l && l.w >= 1) add(-3, 'sandals with a jacket', 1);
          if (b.o && (g.s === 'S04' || (l && l.o))) add(1, 'outdoor pieces together'); if (g.s === 'S04' && !b.o && b.L < .4) add(-.5, 'boots with light jeans');
          var lw = 0; pairs(g).forEach(function (p) { lw += .8 * (PREF.w[p] || 0); }); if (lw) add(lw, lw > 0 ? 'you liked similar' : 'you disliked similar');
          // 6 weather (band from the 🌡 chips; default = Tel Aviv month normals)
          var lw2 = l ? (l.w || 0) : 0, hot = band === 'hot';
          if (b.sh) add(hot ? 2 : band === 'warm' ? 1 : band === 'mild' ? -3 : band === 'cool' ? -5 : 0, hot || band === 'warm' ? 'shorts for the heat' : 'too cool for shorts');
          if (hot) { if (l) add(-4, 'too hot for a layer'); if (b.sh) {} else if (b.o) add(.5, 'zip-off pants for the heat'); else if (b.L > .6) add(-1, 'dark denim in the heat'); if (s.sum) add(1, 'sandals for the heat'); if (g.s === 'S04') add(-2, 'boots in the heat'); }
          if (band === 'warm') { if (lw2 >= 2 && !(rain && g.l === 'K05')) add(-3, 'layer too warm'); else if (lw2 === 1) add(.3, 'light open layer'); if (g.s === 'S04') add(-1, 'boots on a warm day'); }
          if (band === 'mild') { if (!l) add(-1, 'a bit cool for just a tee'); else if (lw2 <= 2) add(1.5, 'right layer for mild weather'); else add(-2, 'too warm a layer'); if (s.sum) add(-2, 'too cool for sandals'); }
          if (band === 'cool') { if (!l) add(-4, 'too cold without a layer'); else if (lw2 >= 2) add(1.5, 'warm layer for the cold'); else add(-1, 'layer too light'); if (s.sum) add(-4, 'too cold for sandals'); }
          if (rain) { if (g.l === 'K05') add(3, 'rain jacket'); else if (g.l === 'K06') add(1, 'softshell sheds drizzle'); else add(-1, 'no rain layer'); if (s.sum) add(-3, 'sandals in rain'); }
          if (MODE === 'trip') { if (g.s !== 'S04') add(-3, 'a trip needs hiking boots', 1); if (!b.o) add(-1, 'jeans on a trip'); else add(1, 'trip pants'); }
          else if (TRIPG[g.s] || TRIPG[g.b]) add(-3, 'trip gear, not everyday', 1);
          if (veto) sc = Math.min(sc, -.5);                                                                                          // a hard rule broken = never green
          var mk = lookKey(g);
          if ((PREF.yes || {})[mk] || (PREF.fav || []).indexOf(mk) >= 0) { if (why) why.unshift([9, 'you liked this look']); sc = Math.max(sc, 6); }   // 👍 / 🟢 / ★ = always green, beats any rule
          else if ((PREF.mid || {})[mk]) sc = Math.min(Math.max(sc, 0), 3);
          if (PREF.no[mk]) sc -= 50;
          return sc;
        };
  return { scoreLook, lookKey }
}
