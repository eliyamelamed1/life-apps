// Styler widget (large): the figure on the left with ☆ ⟲ 🎲 👎 👍, item tabs and a 3×3 grid of your clothes on the right.
// Tap a tile = wear it. Looks like the Life Dashboard Styler.
import { Widget, VStack, HStack, ZStack, Text, Spacer, Button, Image, RoundedRectangle } from "scripting"
import { TABS, Tab, St, layers, thumb, tileItem, isOn, isFav, rating, isBasic } from "./styler_lib"
import { N, two } from "./lib"
import { getSt, imgPath } from "./styler_store"
import { StylerTap, StylerTab, StylerReset, StylerRandom, StylerFav, StylerRate } from "./app_intents"

const same = (c: string) => two(c, c)
// The photo tiles stay white in dark mode too: the clothes photos were made for a white background, and black trousers would vanish on a dark one.
const S = { bg: two("#1b1b1d", N.bg), tab: two("#2a2a2d", N.chip), on: two("#3b82f6", N.btn), ring: two("#3b82f6", N.pri), edge: two("#3a3a3e", N.line), tile: same("#ffffff"), btn: same("rgba(40,40,44,0.78)"), no: same("rgba(220,60,60,0.85)"), yes: same("rgba(34,160,90,0.85)"), sign: two("label", N.tx), text: two("#ffffff", N.tx), dim: two("#8a8a8a", N.mut) }

function Round({ label, intent, on }: { label: string; intent: any; on?: any }) {
  return <Button buttonStyle="plain" intent={intent}>
    <ZStack frame={{ width: 30, height: 30 }}>
      <RoundedRectangle cornerRadius={15} fill={on ?? S.btn} />
      <Text font={14} foregroundStyle={S.sign}>{label}</Text>
    </ZStack>
  </Button>
}

function Figure({ st, w, h }: { st: St; w: number; h: number }) {
  const basic = isBasic(st.look), r = rating(st)
  return <ZStack frame={{ width: w, height: h }} clipShape={{ type: "rect", cornerRadius: 14 }}>
    {layers(st.look).map(f => <Image filePath={imgPath(f)} resizable scaleToFill frame={{ width: w, height: h }} />)}
    <VStack padding={7} frame={{ width: w, height: h }}>
      <HStack>
        {basic ? null : <Round label={isFav(st) ? "★" : "☆"} intent={StylerFav()} />}
        <Spacer />
        <Round label="⟲" intent={StylerReset()} />
      </HStack>
      <Spacer />
      <HStack spacing={5}>
        <Round label="🎲" intent={StylerRandom()} />
        <Spacer />
        {basic ? null : <Round label="👎" intent={StylerRate(-1)} on={r < 0 ? S.no : undefined} />}
        {basic ? null : <Round label="👍" intent={StylerRate(1)} on={r > 0 ? S.yes : undefined} />}
      </HStack>
    </VStack>
  </ZStack>
}

function Tile({ st, tab, id, w, h }: { st: St; tab: Tab; id: string; w: number; h: number }) {
  const on = isOn(st, tab, id)
  return <Button buttonStyle="plain" intent={StylerTap({ tab, id })}>
    <ZStack frame={{ width: w, height: h }}>
      <RoundedRectangle cornerRadius={9} fill={on ? S.ring : S.edge} />
      <RoundedRectangle cornerRadius={7.5} fill={S.tile} frame={{ width: w - 4, height: h - 4 }} />
      <Image filePath={imgPath(thumb(tileItem(st, id)))} resizable scaleToFit frame={{ width: w * .8, height: h * .8 }} />
    </ZStack>
  </Button>
}

export function StylerWidget() {
  const W = Widget.displaySize?.width ?? 345, H = Widget.displaySize?.height ?? 354
  if (!FileManager.existsSync(imgPath("BASE.jpg")))
    return <VStack padding={14} spacing={6}>
      <Text font={15} fontWeight="bold" foregroundStyle={S.text}>👕 Styler</Text>
      <Text font={12} foregroundStyle={S.dim}>Open LifeWidgets → Setup → 5 · Styler, paste your key once to add your clothes.</Text>
      <Spacer />
    </VStack>
  const st = getSt(), pad = 8, gap = 8
  const fw = Math.round((W - pad * 2) * 0.42), fh = H - pad * 2
  const rw = W - pad * 2 - fw - gap, tabH = 28
  const tw = Math.floor((rw - 10) / 3), th = Math.floor((fh - tabH - 7 - 10) / 3)
  const items = TABS.find(t => t[0] === st.tab)![2]
  const rows = [0, 1, 2].map(r => items.slice(r * 3, r * 3 + 3))
  return <HStack spacing={gap} padding={pad} frame={{ width: W, height: H }}>
    <Figure st={st} w={fw} h={fh} />
    <VStack spacing={7} frame={{ width: rw, height: fh }}>
      <HStack spacing={4}>
        {TABS.map(([k, ic]) => <Button buttonStyle="plain" intent={StylerTab(k)}>
          <ZStack frame={{ width: Math.floor((rw - 4 * (TABS.length - 1)) / TABS.length), height: tabH }}>
            <RoundedRectangle cornerRadius={9} fill={st.tab === k ? S.on : S.tab} />
            <Text font={15}>{ic}</Text>
          </ZStack>
        </Button>)}
      </HStack>
      {rows.map(r => <HStack spacing={5} frame={{ width: rw, height: th }}>
        {r.map(id => <Tile st={st} tab={st.tab} id={id} w={tw} h={th} />)}
        <Spacer />
      </HStack>)}
      <Spacer />
    </VStack>
  </HStack>
}
export const STYLER_BG = S.bg
