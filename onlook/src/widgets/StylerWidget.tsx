import { useState } from 'react'
import { stylerData } from '../data/pages/styler'
import { CLOSET_TABS, figurePictures, itemPicture, TEE_COLORS, TEES, type Kind, type Look } from './closet'
import { WidgetFrame } from './WidgetFrame'

const START: Look = { t: 'T04', l: '', b: 'J03', s: 'S02', a: [] }
const NOTHING: Look = { t: '', l: '', b: '', s: '', a: [] }

const nameOf = (code: string) => stylerData.wardrobe.flatMap((group) => group.items).find((item) => item.c === code)?.n ?? code
const lookKey = (look: Look) => [look.t, look.l || '-', look.b, look.s].join('|')
const oneOf = (codes: string[]) => codes[Math.floor(Math.random() * codes.length)]

/** Large widget: pick clothes on the right, see them on the figure */
export function StylerWidget() {
  const [look, setLook] = useState<Look>(START)
  const [tab, setTab] = useState<Kind>('t')
  const [tee, setTee] = useState(START.t)
  const [favorites, setFavorites] = useState<string[]>([])
  const [ratings, setRatings] = useState<Record<string, number>>({})

  const key = lookKey(look)
  const dressed = !!(look.t && look.b && look.s)
  const rating = ratings[key] ?? 0
  const wearsTee = TEE_COLORS.includes(look.t)

  const isOn = (item: string) => (item === TEES ? wearsTee : tab === 'a' ? look.a.includes(item) : look[tab] === item)

  const wear = (item: string) => {
    if (item === TEES) {
      const next = wearsTee ? TEE_COLORS[(TEE_COLORS.indexOf(look.t) + 1) % TEE_COLORS.length] : tee
      setTee(next)
      setLook({ ...look, t: next })
    } else if (tab === 'a') setLook({ ...look, a: isOn(item) ? look.a.filter((code) => code !== item) : [...look.a, item].sort() })
    else if (tab === 'l') setLook({ ...look, l: isOn(item) ? '' : item })
    else setLook({ ...look, [tab]: item })
  }
  const shuffle = () =>
    setLook({
      t: oneOf([...TEE_COLORS, 'T02', 'T10', 'T11', 'T13', 'T14']),
      l: Math.random() < 0.45 ? '' : oneOf(['K01', 'K02', 'K03', 'K04', 'K05', 'K06']),
      b: oneOf(['J03', 'J02', 'J04', 'J05']),
      s: oneOf(['S02', 'S05', 'S01', 'S03']),
      a: look.a,
    })
  const rate = (value: number) => {
    setRatings({ ...ratings, [key]: rating === value ? 0 : value })
    if (value < 0 && rating !== value) shuffle()
  }

  return (
    <WidgetFrame size="large">
      <div className="w-styler">
        <div className="w-figure">
          {figurePictures(look).map((src) => (
            <img key={src} src={src} alt="" />
          ))}
          <div className="w-figure-buttons is-top">
            {dressed && (
              <button
                className="w-round"
                aria-label="Favorite"
                onClick={() => setFavorites(favorites.includes(key) ? favorites.filter((k) => k !== key) : [...favorites, key])}
              >
                {favorites.includes(key) ? '★' : '☆'}
              </button>
            )}
            <span className="w-space" />
            <button className="w-round" aria-label="Start over" onClick={() => setLook(NOTHING)}>
              ⟲
            </button>
          </div>
          <div className="w-figure-buttons is-bottom">
            <button className="w-round" aria-label="Random look" onClick={shuffle}>
              🎲
            </button>
            <span className="w-space" />
            {dressed && (
              <>
                <button className={rating < 0 ? 'w-round is-disliked' : 'w-round'} aria-label="Dislike" onClick={() => rate(-1)}>
                  👎
                </button>
                <button className={rating > 0 ? 'w-round is-liked' : 'w-round'} aria-label="Like" onClick={() => rate(1)}>
                  👍
                </button>
              </>
            )}
          </div>
        </div>
        <div className="w-closet">
          <div className="w-closet-tabs">
            {CLOSET_TABS.map((t) => (
              <button key={t.kind} className={tab === t.kind ? 'is-on' : undefined} aria-label={t.name} onClick={() => setTab(t.kind)}>
                {t.emoji}
              </button>
            ))}
          </div>
          <div className="w-closet-grid">
            {CLOSET_TABS.find((t) => t.kind === tab)!.items.map((item) => {
              const code = item === TEES ? (wearsTee ? look.t : tee) : item
              return (
                <button key={item} className={isOn(item) ? 'w-tile is-on' : 'w-tile'} aria-label={nameOf(code)} onClick={() => wear(item)}>
                  <img src={itemPicture(code)} alt="" />
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </WidgetFrame>
  )
}
