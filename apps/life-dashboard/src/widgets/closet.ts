
export type Kind = 't' | 'l' | 'b' | 's' | 'a'
export type Look = { t: string; l: string; b: string; s: string; a: string[] }

export const TEE_COLORS = ['T04', 'T06', 'T09', 'T08', 'T07', 'T05']
export const TEES = 'tees'

export const CLOSET_TABS: { id: string; kind: Kind; name: string; emoji: string; items: string[] }[] = [
  { id: 't', kind: 't', name: 'Shirts', emoji: '👕', items: [TEES, 'T02', 'T10', 'T11', 'T13', 'T14'] },
  { id: 'k', kind: 't', name: 'Tank tops', emoji: '🎽', items: ['T03'] },
  { id: 'l', kind: 'l', name: 'Layers', emoji: '🧥', items: ['K01', 'K02', 'K03', 'K04', 'K05', 'K06', 'K07'] },
  { id: 'b', kind: 'b', name: 'Pants', emoji: '👖', items: ['J03', 'J02', 'J04', 'J05', 'P01', 'P02'] },
  { id: 's', kind: 's', name: 'Shoes', emoji: '👟', items: ['S02', 'S05', 'S01', 'S03', 'S04'] },
  { id: 'a', kind: 'a', name: 'Extras', emoji: '🕶️', items: ['A01', 'A02', 'A03'] },
]

export const HATS = ['A01']

export const EXTRAS_ORDER = ['A01', 'A02', 'A03']

export function toggleExtra(a: string[], item: string): string[] {
  if (a.includes(item)) return a.filter((code) => code !== item)
  const kept = HATS.includes(item) ? a.filter((code) => !HATS.includes(code)) : a
  return [...kept, item].sort((x, y) => EXTRAS_ORDER.indexOf(x) - EXTRAS_ORDER.indexOf(y))
}

const PICTURES = './styler/'

import { stylerData } from '../data/pages/styler'
const IMG: Record<string, string> = Object.fromEntries(
  stylerData.wardrobe.flatMap((g: any) => g.items.map((i: any) => [i.c, i.img])),
)

export const itemPicture = (code: string) => `${PICTURES}${IMG[code] ?? `wardrobe/${code}.svg`}`

export function figurePictures(look: Look): string[] {
  const list = [`${look.b || 'J03'}.svg`]
  if (look.s) list.push(look.s === 'S04' && look.b ? `S04_${look.b}.svg` : `${look.s}.svg`)
  if (look.t) list.push(`top_${look.t}.svg`)
  if (look.l) list.push(`${look.l}.svg`)
  const extras = [...look.a].sort((x, y) => EXTRAS_ORDER.indexOf(x) - EXTRAS_ORDER.indexOf(y))
  for (const extra of extras) list.push(`${extra}.svg`)
  return list.map((file) => `${PICTURES}tryon/${file}`)
}
