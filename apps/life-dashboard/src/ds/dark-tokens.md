# Dark theme tokens (Dec 28)
Follows the device setting (prefers-color-scheme: dark). Light is unchanged. Same values for the pages and the widget.

| token | light | dark |
|---|---|---|
| page background | #f6f6f8 / #fafafb | #111113 / #161618 |
| surface (--ds-bg, --bg) | #fff | #1c1c1e |
| text (--ds-tx) | #18181b | #f4f4f5 |
| muted (--ds-mut) | #71717a | #a1a1aa |
| soft (--ds-soft) | #a1a1aa | #8a8a93 |
| blue (--ds-pri) | #1d5fd6 | #5b9bff |
| blue soft (--ds-pri-bg) | #eef4fe | #1d2a40 |
| late (--ds-red) | #b4504d | #f28b82 |
| late soft (--ds-red-bg) | #fbeceb | #3b2422 |
| green (--ds-green) | #1f8a63 | #5fd39a |
| green soft (--ds-green-bg) | #e6f4ec | #183026 |
| chip (--ds-chip) | #f2f2f5 | #2c2c30 |
| divider (--ds-div) | #efeff2 | #2e2e33 |

Contrast on the dark surface: text 15.5:1, muted 6.6:1, soft 5.0:1, blue 6.1:1, late 7.1:1, green 9.1:1.
Every other colour in the page CSS is mapped by tools/gen_dark.py into src/ds/dark.css (generated).

## Hand-tuned (Dec 28 review, src/ds/dark-extra.css)
| what | dark |
|---|---|
| switch: selected segment | #4a4a50, text #ffffff, shadow 0 1px 2px rgba(0,0,0,.4) (generator: any white "on" pill with a shadow); unselected text #a1a1aa |
| heat ramp, less → more (Progress year + quarter, `--d7b0..4`, HEAT inline, legend) | empty #34343a · #22365c · #2c4f8c · #2f5fb0 · #4f86e8 · #7aafff; quarter grid l1/l2/l3 #2c4f8c / #3d74d6 / #7aafff; month labels #a1a1aa |
| empty weeks of this quarter (`.pr-d7qe`) | #383d4a (a step above empty, as in light) |
| Home activity (`.act i`, a1..a4) | #2a2a2d · #1e3a6e · #2856a8 · #3478f6 · #5a9bff |
| chart area under a line (Finance, Progress sparklines) | #1d2a40 |
| halos, rings, map borders (were #fff) | surface #1c1c1e |
| chart baseline (#e5e7eb) | #2e2e33 |
| Finance plan colours (#374151 / #3b6fd8 / #c27a1a / #8b5cf6) | #d4d4d8 / #5b9bff / #e0a04a / #a78bfa |
| mid swatches (#8fb3f0) | #6c9bef |
| Finance plain values (Retire at, If today, plan names, balances) / labels | #f4f4f5 / #a1a1aa; blue only on chart keys (plan ages, bar labels, legends) |
| Finance desktop legend From today / From deposits | #715ce0 / #4a86ef (= the bars) |
| Travel phone map (green/amber) | been #3a9e72 (key dot too); want/upcoming fill rgba(242,180,90,.30), stroke 1.5px #f2b45a |
| Travel land / hover | #3a3a40 / #46464d; wishlist #1d2a40 (dashed blue stroke kept); upcoming #2a3f63 |
| Home add bar (input, tag, clock) | chip #2c2c30, + stays blue |
| calendar chips / inside the selected day / selected day | #2c2c30 / #38383c / #232327; chip text and "+N more" #c7c7cc |
| calendar holiday (`.d.hol`, orange in light) | number #f4f4f5 bold + 4px #a1a1aa dot; today keeps blue |
| Styler garment tile | #2c2c30, 3px padding, photo corners 4px |
| Styler try-on photo (`.sty-fig img`) | filter brightness(.9) |

Generator rules (tools/gen_dark.py): `fill`/`stroke` are mapped by lightness (light fills → dark surfaces/tints, dark strokes → light, #fff stroke → surface); white `fill` on SVG labels and `color: #fff` stay white; every colour declaration is written (changed or not) so the light cascade order holds in dark; `[data-dk]` rules (old ?dk=1 preview) are skipped; slate-grey text (#111827, #374151, #4b5563: chroma < 30, dark) is mapped as grey, not blue (round 3).
