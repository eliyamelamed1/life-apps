/** The wardrobe in the Styler widget. Names and pictures come from src/data/pages/styler.ts and public/styler/. */
export type Kind = 't' | 'l' | 'b' | 's' | 'a'
export type Look = { t: string; l: string; b: string; s: string; a: string[] }

/** The oversized tee is one tile with six colors: tap it again for the next color */
export const TEE_COLORS = ['T04', 'T06', 'T09', 'T08', 'T07', 'T05']
export const TEES = 'tees'

export const CLOSET_TABS: { kind: Kind; name: string; emoji: string; items: string[] }[] = [
  { kind: 't', name: 'Shirts', emoji: '👕', items: [TEES, 'T02', 'T03', 'T10', 'T11', 'T13', 'T14'] },
  { kind: 'l', name: 'Layers', emoji: '🧥', items: ['K01', 'K02', 'K03', 'K04', 'K05', 'K06', 'K07'] },
  { kind: 'b', name: 'Pants', emoji: '👖', items: ['J03', 'J02', 'J04', 'J05', 'P01', 'P02'] },
  { kind: 's', name: 'Shoes', emoji: '👟', items: ['S02', 'S05', 'S01', 'S03', 'S04'] },
  { kind: 'a', name: 'Extras', emoji: '🕶️', items: ['A01', 'A02', 'A03'] },
]

const PICTURES = '/styler/'

/** Picture of one item, for a tile */
export const itemPicture = (code: string) => `${PICTURES}wardrobe/${code}.svg`

/** Pictures of the figure, bottom to top. The base photo already wears the pants. */
export function figurePictures(look: Look): string[] {
  const list = [`${look.b || 'J03'}.svg`]
  if (look.s) list.push(look.s === 'S04' && look.b ? `S04_${look.b}.svg` : `${look.s}.svg`)
  if (look.t) list.push(`top_${look.t}.svg`)
  if (look.l) list.push(`${look.l}.svg`)
  for (const extra of look.a) list.push(`${extra}.svg`)
  return list.map((file) => `${PICTURES}tryon/${file}`)
}
