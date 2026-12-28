"""Builds src/ds/dark.css: the dark theme, from the light CSS.
Light stays exactly as it is. Every colour that the light CSS writes is mapped to its dark twin and put under
@media (prefers-color-scheme: dark), with the same selector made one class stronger (:root ...), so it wins in any load order.
Design tokens (--ds-*, the dashboard's --bg/--tx/...) get hand-picked values (TOKENS); every other colour is mapped by rule:
backgrounds and lines go dark, text goes light, colours keep their hue. Run: python3 tools/gen_dark.py  (needs tinycss2)."""
import re, colorsys, sys, os, tinycss2
ROOT = os.path.join(os.path.dirname(__file__), '..', 'src')
FILES = ['dashboard/dashboard.css', 'ds/ds.css', 'pages/page.css', 'pages/progress/progress.css', 'pages/finance/finance.css', 'pages/travel/travel.css', 'pages/styler/styler.css']
# the dark design tokens (the widget uses the same: see ds/dark-tokens.md)
TOKENS = {
  '--ds-tx': '#f4f4f5', '--ds-mut': '#a1a1aa', '--ds-soft': '#8a8a93', '--ds-pri': '#5b9bff', '--ds-pri-bg': '#1d2a40',
  '--ds-red': '#f28b82', '--ds-red-bg': '#3b2422', '--ds-green': '#5fd39a', '--ds-green-bg': '#183026', '--ds-chip': '#2c2c30', '--ds-bg': '#1c1c1e',
  '--ds-div': '1px solid #2e2e33',
  '--bg': '#1c1c1e', '--side': '#161618', '--line': '#2e2e33', '--tx': '#f4f4f5', '--mut': '#a1a1aa', '--pri': '#5b9bff', '--pri2': '#7aafff',
  '--acc': '#1d2a40', '--hol': '#1f2d45', '--red': '#f28b82', '--chip': '#2c2c30',
}
# hand-picked ramps for variables set outside :root (wherever they are declared)
VAROVR = {
  # Progress year heatmap, empty -> most hours (Dec 28 review: the light steps vanished on dark; round 3: steps 1-2 apart)
  '--d7b0': '#22365c', '--d7b1': '#2c4f8c', '--d7b2': '#2f5fb0', '--d7b3': '#4f86e8', '--d7b4': '#7aafff',
}
SURF = (0x1c, 0x1c, 0x1e)
SEG_ON, SEG_TX, SEG_SHADOW = '#4a4a50', '#ffffff', '0 1px 2px rgba(0,0,0,.4)'   # switch: the selected segment (round 3: #4a4a50, white text)
BGPROPS = ('background', 'background-color', 'background-image', 'box-shadow', 'outline', 'outline-color', 'caret-color')
LINEPROPS = ('border', 'border-color', 'border-top', 'border-bottom', 'border-left', 'border-right', 'border-top-color', 'border-bottom-color', 'border-left-color', 'border-right-color', 'column-rule', 'text-decoration-color', 'scrollbar-color')
TEXTPROPS = ('color', '-webkit-text-fill-color', 'text-shadow')
# SVG paint is mapped by lightness, not like text (Dec 28 review): light fills (areas, tracks, halos, #fff) go to dark surfaces/tints,
# dark/strong marks get lighter. White fill on an SVG label (text over a blue bar) stays white: KEEP_WHITE_FILL.
PAINTPROPS = ('fill', 'stroke', 'stop-color', 'flood-color')
KEEP_WHITE_FILL = re.compile(r'(\btext\b|fi-qal1|fi-qtl3)')
HEX = re.compile(r'#([0-9a-fA-F]{3,8})\b'); RGBA = re.compile(r'rgba?\(([^)]*)\)')
NAMED = {'white': (255, 255, 255), 'black': (0, 0, 0)}

def hx(c, a=None):
    r, g, b = [max(0, min(255, int(round(v)))) for v in c]
    return ('#%02x%02x%02x' % (r, g, b)) if a is None or a >= 1 else 'rgba(%d,%d,%d,%s)' % (r, g, b, ('%.3f' % a).rstrip('0').rstrip('.'))

def remap(c, kind, a=1.0):
    r, g, b = [v / 255 for v in c]; h, l, s = colorsys.rgb_to_hls(r, g, b)
    neutral = s < 0.12 or (max(c) - min(c)) < 14
    if kind == 'text' and not neutral and l < 0.5 and (max(c) - min(c)) < 30:
        neutral, s = True, min(s, 0.05)              # slate greys (#111827, #374151, #4b5563) are grey text, not blue (round 3)
    if kind == 'text':
        if neutral:
            if l > 0.93: return c                      # white text sits on a coloured button: keep it
            nl = 0.955 - max(0, l - 0.09) * 0.55        # dark text -> light, grey stays a step softer
            return tuple(v * 255 for v in colorsys.hls_to_rgb(h, nl, s))
        nl = max(l, 0.68) if l < 0.68 else l            # coloured text gets light enough to read on dark
        return tuple(v * 255 for v in colorsys.hls_to_rgb(h, nl, min(1, s * 1.05)))
    if kind == 'fill':
        if neutral:
            if l > 0.8: return remap(c, 'bg', a)            # white/light grey areas, halos, tracks -> surface / dark grey
            return remap(c, 'text', a)                      # dark grey marks -> light grey
        if l > 0.82: return remap(c, 'bg', a)               # pale tints (chart areas) -> deep tints
        if l > 0.6: return tuple(v * 255 for v in colorsys.hls_to_rgb(h, l - 0.07, s))   # mid swatches a step deeper (#8fb3f0 -> #6c9bef)
        return tuple(v * 255 for v in colorsys.hls_to_rgb(h, max(l, 0.55), s))         # strong marks (bars, dots) a bit lighter
    if kind == 'stroke':
        if neutral and l >= 0.98: return SURF               # white separators (map borders, halos) -> the surface
        if l > 0.8: return remap(c, 'line', a)              # light rules -> dark rules
        return remap(c, 'text', a)                          # dark/coloured strokes -> light enough to see
    if kind == 'line':
        if neutral: return (0x2e, 0x2e, 0x33) if l > 0.5 else (0x5a, 0x5a, 0x62)
        if l > 0.8: return tuple(v * 255 for v in colorsys.hls_to_rgb(h, 0.26, min(s, 0.45)))
        return tuple(v * 255 for v in colorsys.hls_to_rgb(h, max(l, 0.55), s))
    # backgrounds
    if neutral:
        if a < 1 and l > 0.9: return SURF                 # frosted white panels -> frosted dark
        if l >= 0.995: return SURF
        if l > 0.85: return tuple(v * 255 for v in colorsys.hls_to_rgb(h, 0.11 + (1 - l) * 0.55, s * 0.4))
        if l < 0.2: return (0x3a, 0x3a, 0x40) if a >= 0.9 else c   # dark tooltips stay dark (a bit lifted); shadows stay
        return tuple(v * 255 for v in colorsys.hls_to_rgb(h, 1 - l * 0.85, s * 0.5))
    if l > 0.82: return tuple(v * 255 for v in colorsys.hls_to_rgb(h, 0.13 + (1 - l) * 0.5, min(s, 0.42)))  # pale tints -> deep tints
    if l > 0.6: return tuple(v * 255 for v in colorsys.hls_to_rgb(h, 0.42, min(1, s)))
    return tuple(v * 255 for v in colorsys.hls_to_rgb(h, max(l, 0.45), s))       # strong fills (buttons, bars) keep their colour

def parse_hex(t):
    t = t.lstrip('#')
    if len(t) in (3, 4): t = ''.join(ch * 2 for ch in t)
    a = int(t[6:8], 16) / 255 if len(t) == 8 else None
    return (int(t[0:2], 16), int(t[2:4], 16), int(t[4:6], 16)), a

def kind_of(prop):
    p = prop.lower()
    if p.startswith('--'):
        return 'text' if re.search(r'(tx|text|mut|soft|ink|fg|pri|red|green|ok|warn|link)', p) and not re.search(r'(bg|back|fill|surf|chip|side|line|div|hol|acc)', p) else ('line' if re.search(r'(line|div|border|rule)', p) else 'bg')
    if p in TEXTPROPS: return 'text'
    if p in PAINTPROPS: return 'stroke' if p == 'stroke' else 'fill'
    if p in LINEPROPS or p.startswith('border'): return 'line'
    if p in BGPROPS or p.startswith('background'): return 'bg'
    return None

def convert(prop, val, sel=''):
    k = kind_of(prop)
    if k == 'fill' and KEEP_WHITE_FILL.search(sel) and re.fullmatch(r'\s*(#fff|#ffffff|white)\s*(!important)?\s*', val, re.I): return None
    if not k: return None
    changed = [False]
    def fhex(m):
        c, a = parse_hex(m.group(0)); n = remap(c, k, 1 if a is None else a); changed[0] = changed[0] or n != c; return hx(n, a)
    def frgba(m):
        parts = [x.strip() for x in re.split(r'[,/ ]+', m.group(1).strip()) if x.strip()]
        if len(parts) < 3 or any('%' in x or 'var' in x for x in parts[:3]): return m.group(0)
        c = tuple(float(x) for x in parts[:3]); a = float(parts[3]) if len(parts) > 3 else 1.0
        if k == 'bg' and max(c) < 40 and a < 0.6: return m.group(0)   # shadows and dimmers keep their black
        n = remap(c, k, a); changed[0] = changed[0] or tuple(round(v) for v in n) != tuple(round(v) for v in c); return hx(n, a)
    out = HEX.sub(fhex, val); out = RGBA.sub(frgba, out)
    if k == 'bg' and re.search(r'var\(--(ds-)?pri2?\)', out):  # a blue FILL (white text on it) uses the deeper dark blue: 4.7:1 with white
        out = re.sub(r'var\(--(ds-)?pri2?\)', '#2f6fe0', out); changed[0] = True
    for nm, c in NAMED.items():
        if re.search(r'\b' + nm + r'\b', out) and not out.strip().startswith('url'):
            n = remap(c, k); 
            if n != c: out = re.sub(r'\b' + nm + r'\b', hx(n), out); changed[0] = True
    return out if changed[0] else None

def strong(sel):
    out = []
    for s in sel.split(','):
        s = s.strip()
        if not s: continue
        if s.startswith(':root'): s = ':root' + s
        elif re.match(r'html\b', s): s = 'html:root' + s[4:]
        else: s = ':root ' + s
        out.append(s)
    return ', '.join(out)

def rules(nodes, media):
    res = []
    for n in nodes:
        if n.type == 'qualified-rule':
            sel = tinycss2.serialize(n.prelude).strip()
            decls = tinycss2.parse_declaration_list(n.content, skip_whitespace=True, skip_comments=True)
            body = []
            # the selected segment of a switch (white pill with a small shadow on a grey track) is raised in dark: #3a3a3c + a darker shadow
            raw = tinycss2.serialize(n.content)
            seg = bool(re.search(r'(\.on\b|-on\b|\.cur\b|aria-(pressed|selected|current)|\.active\b)', sel) and re.search(r'background(-color)?\s*:\s*(#fff\b|#ffffff|white)', raw) and 'box-shadow' in raw)
            for d in decls:
                if d.type != 'declaration': continue
                val = tinycss2.serialize(d.value).strip(); name = d.lower_name
                if sel.strip() == ':root' and name in TOKENS: nv = TOKENS[name]
                elif name in VAROVR: nv = VAROVR[name]
                elif seg and name in ('background', 'background-color'): nv = SEG_ON
                elif seg and name == 'box-shadow': nv = SEG_SHADOW
                elif seg and name == 'color': nv = SEG_TX
                elif name == 'color-scheme': nv = 'dark'
                else:
                    nv = convert(name, val, sel)
                    # an unchanged colour is written too, boosted like the rest, so a more specific light rule
                    # (var(--d7b1), a kept #fff, a blue fill that maps to itself) still beats a less specific one that changed
                    if nv is None and kind_of(name) and not ('url(' in val and name.startswith('background')): nv = val
                if nv is not None: body.append('%s: %s%s' % (name, nv, ' !important' if d.important else ''))
            if body and '[data-dk]' not in sel: res.append((media, strong(sel), body))   # [data-dk] rules are the old ?dk=1 preview: already dark
        elif n.type == 'at-rule' and n.lower_at_keyword in ('media', 'supports'):
            cond = tinycss2.serialize(n.prelude).strip()
            if n.lower_at_keyword == 'media' and 'prefers-color-scheme' in cond: continue
            inner = tinycss2.parse_rule_list(n.content, skip_whitespace=True, skip_comments=True)
            res += rules(inner, (media + [('@' + n.lower_at_keyword, cond)]))
    return res

out = ['/* GENERATED by tools/gen_dark.py from the light CSS: do not edit by hand. Hand-tuned dark rules go in ds/dark-extra.css. */']
for f in FILES:
    css = open(os.path.join(ROOT, f), encoding='utf-8').read()
    rs = rules(tinycss2.parse_stylesheet(css, skip_whitespace=True, skip_comments=True), [])
    out.append('/* ---- %s: %d rules ---- */' % (f, len(rs)))
    for media, sel, body in rs:
        conds = ['(prefers-color-scheme: dark)'] + [c for kw, c in media if kw == '@media']
        sup = [c for kw, c in media if kw == '@supports']
        block = '%s { %s }' % (sel, '; '.join(body))
        block = '@media %s { %s }' % (' and '.join('(' + c + ')' if not c.startswith('(') and ' and ' not in c else c for c in conds), block)
        for c in sup: block = '@supports %s { %s }' % (c, block)
        out.append(block)
open(os.path.join(ROOT, 'ds', 'dark.css'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('wrote ds/dark.css', sum(1 for l in out if l.startswith('@')), 'rules')
