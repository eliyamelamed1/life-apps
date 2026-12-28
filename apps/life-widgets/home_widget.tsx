// Large widget, Parameter "home": the Life Dashboard's Home on the phone. Same colours, squares and list as the dashboard, in light and in dark.
import { Script, VStack, HStack, Text, Spacer, Button, Link, Image, RoundedRectangle } from "scripting"
import { N, two, Ev, Row, wide, getUI, todayKey, addDays, donePage, DONE_KEY, getFold } from "./lib"
import { Data, Entry, Group, NAMES, ROW, LOW, MORE, HEADER, TALL, evsOn, holOn, lateDays, marksOn, chipsOn, pick, heads, layout, monthGrid, weekPlan, rowH, fit, emWidth, shortTitle, plain, isHe } from "./home_lib"
import { ToggleTask, Stay, CalDay, CalMonth, Page, Refresh, Fold } from "./app_intents"

export const HOME_BG = two("#ffffff", N.bg)
const P = {
  bg: HOME_BG, tx: two("#18181b", N.tx), mut: two("#71717a", N.mut), more: two("#63636b", N.mut), line: two("#dfdfe6", N.line), pri: two("#1d5fd6", N.pri), btn: two("#1d5fd6", N.btn), onBtn: two("#ffffff", N.white), priCnt: two("#1d4ed8", N.pri), priBg: two("#dde9fc", N.priBg), red: two("#b91c1c", N.red), cnt: two("#b42318", N.red), redBg: two("#fde4e4", N.redBg),
  chip: two("#f1f1f4", N.chip), chipTx: two("#3f3f46", N.chipTx), sel: two("#f1f1f4", N.sel), selChip: two("#ffffff", N.on), hol: two("#e8780a", N.hol), box: two("#c9c9cf", N.soft), bar: two("#a1a1aa", N.mut), ring: two("#a1a1aa", N.soft),
  strike: "#71717a", // the line through a word takes one colour only
}
const EMO: Record<string, string> = { Finance: "💰", Code: "💻", "Job Search": "💼", Admin: "📋", Health: "❤️", Home: "🏠", Other: "📌" }
const DN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const at = (k: string) => new Date(k + "T12:00:00"), dn = (k: string) => DN[at(k).getDay()], dd = (k: string) => String(at(k).getDate())
const r = (cornerRadius: number) => ({ type: "rect", cornerRadius }) as any

// The solid backgrounds on rows and arrows make the whole area take the tap, not only the letters.
// ---- rows: the left 44 pt hold the time, or the tick box and topic, so all names start on one line ----
// Rows start at the widget's own edge, so the tick box can take taps from there too: BOX wide, the whole row high.
const LEAD = 44, PAD = 12, BOX = PAD + 24
const Edge = ({ children }: any) => <HStack spacing={0} padding={{ leading: PAD }} frame={{ maxWidth: "infinity", alignment: "leading" }}>{children}</HStack>
const Line = () => <RoundedRectangle cornerRadius={0} fill={P.line} frame={wide(1)} />
const Gap = ({ h }: { h: number }) => <Spacer frame={{ height: h }} />
const Title = ({ s, color, strike }: { s: string; color: any; strike?: boolean }) => <Text font={13} lineLimit={1} strikethrough={strike ? P.strike : undefined} foregroundStyle={color} frame={{ maxWidth: "infinity", alignment: "leading" }}>{plain(s)}</Text>
function Lined({ h, line, children }: any) {
  return <VStack spacing={0} frame={wide(h)}>{line ? <Edge><Line /></Edge> : null}<HStack spacing={0} frame={wide(h - 1)} background={P.bg}>{children}</HStack></VStack>
}
// The box marks it. A tap anywhere else on the row does nothing; a ticked task shows Undo.
// fin = in the list of what was finished today: struck through, and the box opens it again.
function TaskLine({ t, h, line, fin }: { t: Row; h: number; line: boolean; fin?: boolean }) {
  const late = t.done ? 0 : lateDays(t), top = line ? <Line /> : null, end = (a: string = "center") => wide(h - 1, a)
  return <HStack spacing={0} frame={wide(h)}>
    <Button buttonStyle="plain" intent={ToggleTask({ id: t.id, done: !t.done, t })}>
      <VStack spacing={0} padding={{ leading: PAD }} frame={{ width: BOX, height: h }} background={P.bg}>{top}<HStack frame={end("leading")}><Image systemName={t.done ? "checkmark.square.fill" : "square"} font={15} foregroundStyle={t.done ? P.pri : P.box} /></HStack></VStack>
    </Button>
    <Button buttonStyle="plain" intent={Stay({ id: t.id })}><VStack spacing={0} frame={wide(h)} background={P.bg}>{top}<HStack spacing={6} frame={end()}>
      <Text font={12.5} frame={{ width: PAD + LEAD - BOX, alignment: "leading" }}>{EMO[t.tp] ?? "📌"}</Text>
      <Title s={t.n} color={t.done ? P.mut : P.tx} strike={fin && t.done} />
      {late ? <Text font={11.5} fontWeight="semibold" lineLimit={1} foregroundStyle={P.red} frame={{ width: late > 999 ? 40 : late > 99 ? 32 : 24, alignment: "trailing" }}>{`${late}d`}</Text> : null}
    </HStack></VStack></Button>
    {t.done && !fin ? <Button buttonStyle="plain" intent={ToggleTask({ id: t.id, done: false, t })}><VStack spacing={0} frame={{ width: 52, height: h }} background={P.bg}>{top}<Text font={12.5} fontWeight="semibold" lineLimit={1} foregroundStyle={P.pri} frame={end("trailing")}>Undo</Text></VStack></Button> : null}
  </HStack>
}
function EvLine({ e, h, line }: { e: Ev; h: number; line: boolean }) {
  return <Lined h={h} line={line}><Edge><HStack spacing={6} frame={{ maxWidth: "infinity" }}>
    {e.hol ? <Text font={12} foregroundStyle={P.hol} frame={{ width: LEAD }}>✦</Text>
      : <HStack spacing={0} padding={{ leading: 5 }} frame={{ width: LEAD, height: 17, alignment: "leading" }} background={P.chip} clipShape={r(5)}><Text font={e.tm ? 11 : 10} fontDesign={e.tm ? "monospaced" : "default"} lineLimit={1} foregroundStyle={P.chipTx}>{e.tm ? e.tm.replace(/^0/, "") : "All day"}</Text></HStack>}
    <Title s={shortTitle(e.title)} color={e.hol ? P.hol : P.tx} />
  </HStack></Edge></Lined>
}

// One button of the list's last line. "N more" keeps its place on every page, so tapping again goes on; Back returns one page.
function Turn({ w, to, k, end, start, children }: { w?: number; to: number | null; k: string; end?: boolean; start?: boolean; children?: any }) {
  if (to === null) return <Spacer frame={{ width: w! }} />
  const f = w ? { width: w, height: MORE - 1, alignment: end ? "trailing" : "leading" } : wide(MORE - 1, end ? "trailing" : start ? "leading" : "center")
  return <Button buttonStyle="plain" intent={Page({ key: k, to })}><HStack spacing={5} frame={f as any} background={P.bg}>{children}</HStack></Button>
}
// A group's header, as in the dashboard. It is on every page. Arrow up = open, a tap closes the group; arrow down = closed, a tap opens it; Show = open, but its rows are on another page: a tap goes there.
const ICONS: Record<Group, string> = { ev: "calendar", late: "clock", tasks: "checklist" }
function GroupLine({ x, line, hh, k }: { x: Entry; line: boolean; hh: number; k: string }) {
  const g = x.head!, intent = x.closed ? Fold({ g, key: k, to: x.to! }) : x.up ? Fold({ g }) : Page({ key: k, to: x.to! })
  return <Button buttonStyle="plain" intent={intent}><VStack spacing={0} padding={{ leading: PAD }} frame={wide(hh)} background={P.bg}>{line ? <Line /> : null}
    <HStack spacing={0} padding={{ leading: 2 }} frame={wide(hh - 1)}>
      <Image systemName={ICONS[g]} font={10} foregroundStyle={g === "late" ? P.red : P.mut} /><Spacer frame={{ width: 6 }} />
      <Text font={11.5} fontWeight="semibold" lineLimit={1} foregroundStyle={P.tx} frame={{ maxWidth: "infinity", alignment: "leading" }}>{`${NAMES[g]} (${x.n})`}</Text>
      {x.up || x.closed ? <Image systemName={x.up ? "chevron.up" : "chevron.down"} font={10} foregroundStyle={P.chipTx} /> : <Text font={11.5} fontWeight="medium" lineLimit={1} foregroundStyle={P.pri}>Show</Text>}
    </HStack></VStack></Button>
}
// One day's list in a fixed space. What doesn't fit is one tap away: the last line turns to the next items, then back to the first.
// On today that line also holds "Done today": a tap puts what was finished in the list's place, another tap brings the list back.
const SIDE = 62, WIDE = 106
type DoneT = { rows: Row[]; n: number; show: boolean }
const More = ({ s, up, on }: { s: string; up: boolean; on?: boolean }) => <HStack spacing={5}><Text font={12} fontWeight={on ? "semibold" : "medium"} lineLimit={1} foregroundStyle={on ? P.pri : P.mut}>{s}</Text><Image systemName={up ? "chevron.up" : "chevron.down"} font={9} foregroundStyle={on ? P.pri : P.mut} /></HStack>
function DayList({ d, k, room, none, done, hh }: { d: Data; k: string; room: number; none: string; done: DoneT | null; hh: number }) {
  const ui = getUI(), dp = done ? donePage() : 0, open = dp > 0, foot = !!done
  const fper = Math.max(1, Math.floor((room - MORE) / ROW)), fin: Entry[][] = []; if (open) for (let i = 0; i < Math.max(1, done!.rows.length); i += fper) fin.push(done!.rows.slice(i, i + fper).map(t => ({ t })))
  const day = layout(d, k, room, foot, getFold(), hh), ps = open ? fin : day.pages, key = open ? DONE_KEY : "home" + k, base = open ? 1 : 0, i = Math.min(open ? dp - 1 : ui.page[key] ?? 0, ps.length - 1), last = i === ps.length - 1, rest = ps.slice(i + 1).flat().filter(x => !x.head), late = open ? 0 : rest.filter(x => x.t && !x.t.done && lateDays(x.t)).length
  const more = ps.length > 1, line = more || foot, back = !open && ps.length > 2 // Done today always stands on the right, open or closed
  const tight = back && rest.length > 9 && late > 9 // no room for both lines in full
  const hs = ps[i].filter(x => x.head).length, n = more && open ? fper : ps[i].length - hs, h = !open && !i ? day.h : rowH(room - hs * hh - (line ? MORE : 0), n)
  return <VStack spacing={0} frame={wide(room, "top")}>
    {ps[i].length ? ps[i].map((x, j) => x.head ? <GroupLine x={x} line={j > 0} hh={hh} k={key} /> : x.e ? <EvLine e={x.e} h={h} line={j > 0} /> : <TaskLine t={x.t!} h={h} line={j > 0} fin={open} />)
      : <Edge><Text font={13} foregroundStyle={P.mut} frame={wide(Math.min(30, room), "leading")} lineLimit={1}>{none}</Text></Edge>}
    <Spacer />
    {line ? <Edge><Line /></Edge> : null}
    {line ? <Edge><HStack spacing={0} frame={wide(MORE - 1)}>
      {more && (back || open) ? <Turn w={SIDE} to={back && i ? base + i - 1 : null} k={key}><Image systemName="chevron.left" font={9} foregroundStyle={P.mut} /><Text font={12} fontWeight="medium" foregroundStyle={P.mut}>Back</Text></Turn> : null}
      {more ? <Turn start={!back && !open} to={base + (last ? 0 : i + 1)} k={key}><More s={last ? "To the top" : `${rest.length} more${late ? ` · ${late} overdue` : ""}`} up={last} on /></Turn> : null}
      {foot ? <Turn w={!more ? undefined : open || tight ? SIDE : WIDE} end to={open ? 0 : 1} k={DONE_KEY}><More s={open ? more ? "Hide" : "Hide done" : tight ? `${done!.n} done` : `Done today · ${done!.n}`} up={open} /></Turn> : back ? <Spacer frame={{ width: SIDE }} /> : null}
    </HStack></Edge> : null}
  </VStack>
}

// ---- month ----
const Nav = ({ n, d, w }: { n: string; d: number; w: number }) => <Button buttonStyle="plain" intent={CalMonth(d)}><HStack frame={{ width: w, height: 30, alignment: d < 0 ? "leading" : "center" }} background={P.bg}><Image systemName={n} font={9.5} foregroundStyle={P.chipTx} /></HStack></Button>
function Head({ title, sel, away }: { title: string; sel: string; away: boolean }) {
  const T = todayKey()
  return <HStack spacing={0} frame={wide(30)}>
    <Nav n="chevron.left" d={-1} w={26} /><Text font={13.5} fontWeight="semibold" foregroundStyle={P.tx} lineLimit={1}>{title}</Text><Nav n="chevron.right" d={1} w={30} />
    <Spacer />
    {away ? <Button buttonStyle="plain" intent={CalMonth(0)}><Text font={11.5} foregroundStyle={P.tx} padding={{ horizontal: 8 }} frame={{ height: 24 }} background={P.chip} clipShape={r(6)}>Today</Text></Button>
      : <Text font={12.5} fontWeight="semibold" foregroundStyle={P.tx} lineLimit={1}>{`${dn(sel)} ${dd(sel)}`}</Text>}
    <Button buttonStyle="plain" intent={Refresh()}><HStack frame={{ width: 34, height: 30 }} background={P.bg}><Image systemName="arrow.clockwise" font={12} foregroundStyle={P.chipTx} /></HStack></Button>
    <Link url={Script.createRunURLScheme(Script.name, sel > T ? { add: "1", day: sel } : { add: "1" })}>
      <HStack frame={{ width: 30, height: 30 }} background={P.btn} clipShape={r(15)}><Image systemName="plus" font={13} foregroundStyle={P.onBtn} /></HStack></Link>
  </HStack>
}
// A count in a soft box: blue = open tasks, red = overdue
function Mark({ n, red, two }: { n: number; red: boolean; two: boolean }) {
  const small = two && n > 9, w = small ? 12 : n > 99 ? 20 : n > 9 ? 15 : 11
  return <HStack frame={{ width: w, height: 12 }} background={red ? P.redBg : P.priBg} clipShape={r(3.5)}><Text font={small ? 8 : 9} fontWeight="bold" lineLimit={1} foregroundStyle={red ? P.cnt : P.priCnt}>{n > 99 ? "99+" : String(n)}</Text></HStack>
}
function Square({ k, d, sel, w, h, evLines }: { k: string; d: Data; sel: string; w: number; h: number; evLines: number }) {
  const isT = k === todayKey(), isS = k === sel, hol = holOn(d.evs, k).length > 0, marks = marksOn(d.rows, k), two = marks.length > 1
  const { names, rest } = chipsOn(d.evs, k, evLines), side = rest > 0 && evLines === 1 // one line only: the rest stands beside the name
  const long = `+${rest} more`, more = <Text font={9.5} fontWeight="medium" lineLimit={1} foregroundStyle={P.more} padding={{ leading: side ? 0 : 2 }} frame={side ? { height: 13 } : { width: w - 3, height: 11, alignment: "leading" }}>{side || emWidth(long) * 9.8 > w - 5 ? `+${rest}` : long}</Text>
  const cw = w - 6 - (side ? rest > 9 ? 19 : 14 : 0)
  const chip = (s: string) => <Text font={9.5} lineLimit={1} foregroundStyle={P.chipTx} padding={{ horizontal: 2 }} frame={{ width: cw, height: 13, alignment: isHe(s) ? "trailing" : "leading" }} background={isS ? P.selChip : P.chip}>{fit(plain(s), cw - 4, 9.5)}</Text>
  return <Button buttonStyle="plain" intent={CalDay({ which: "month", day: k })} frame={{ width: w, height: h }}>
    <VStack spacing={0} frame={{ width: w, height: h }}>
      <VStack alignment="leading" spacing={0} padding={{ leading: 3, top: 1 }} frame={{ width: w, height: h - (isT ? 2 : 0), alignment: "topLeading" }} background={isS ? P.sel : P.bg}
        overlay={isS && !isT ? <RoundedRectangle cornerRadius={0} stroke={{ shapeStyle: P.ring, strokeStyle: { lineWidth: 1 } }} /> : undefined}>
        <HStack spacing={!two ? 3 : marks.some(m => m.n > 9) ? 1.5 : 2} frame={{ height: 14 }}>
          <Text font={12} fontWeight={isT || isS || hol ? "bold" : "regular"} foregroundStyle={isT ? P.pri : hol ? P.hol : P.tx}>{dd(k)}</Text>
          {marks.map(m => <Mark n={m.n} red={m.red} two={two} />)}
          {!evLines && evsOn(d.evs, k).length ? <RoundedRectangle cornerRadius={1.5} fill={P.bar} frame={{ width: 10, height: 3 }} /> : null}
        </HStack>
        {side ? <HStack spacing={1} frame={{ height: 13 }}>{chip(names[0])}{more}</HStack> : names.map(chip)}
        {rest && !side ? <Gap h={2} /> : null}{rest && !side ? more : null}
      </VStack>
      {isT ? <RoundedRectangle cornerRadius={0} fill={P.pri} frame={{ width: w, height: 2 }} /> : null}
    </VStack>
  </Button>
}

const HEAD = 30 + 2 + 14, RULE = 6
// warn = one line on what could not be read; it takes the place of "Nothing planned" on an empty day, since then we can't know. size = the widget's size in points.
export function HomeWidget({ evs, rows, warn, size, done }: Data & { done?: DoneT; warn: string; size: { width: number; height: number } }) {
  const ui = getUI(), T = todayKey(), { weeks, first, title } = monthGrid(ui.calMonth), sel = ui.calSel ?? (ui.calMonth === 0 ? T : first), d = { evs, rows }, n = pick(d, sel).length
  const w = (size.width - 2 * PAD) / 7, space = size.height - 2 * PAD - HEAD - RULE - (warn && n ? 14 : 0)
  const fin = sel === T && done && (done.show || donePage()) ? done : null, m = fin && donePage() ? fin.rows.length : n // the open list's own length: reopening a task never changes the space
  // closed groups count as open here, so closing one never moves the month or the headers above it
  const hd = size.height > 450 ? TALL : HEADER, hh = fin && donePage() ? 0 : heads(d, sel).size * hd, full = Math.max(1, m) * LOW + hh, foot = fin ? MORE : 0
  const short = size.height <= 450, min = Math.min(full + foot, 3 * ROW + MORE + hh)
  let plan = weekPlan(weeks, evs, sel, space, full + foot, min, short)
  if (short && full <= space - plan.used && full + foot > space - plan.used) plan = weekPlan(weeks, evs, sel, space, full + foot, full + foot, true) // the Done today line never pushes an open task to the next page
  // the smallest phones in the busiest month: headers get lower before one of them, or the last row, is cut
  const room = space - plan.used, hs = heads(d, sel).size, hr = hs ? Math.min(hd, Math.floor((room - MORE - LOW) / hs)) : hd
  return <VStack alignment="leading" spacing={0} padding={{ vertical: PAD, trailing: PAD }}>
    <Edge><Head title={title} sel={sel} away={sel !== T || ui.calMonth !== 0} /></Edge>
    <Gap h={2} />
    <Edge>{DN.map(x => <Text font={11} foregroundStyle={P.mut} frame={{ width: w, height: 14 }}>{x}</Text>)}</Edge>
    {weeks.map((wk, i) => <Edge>{wk.map(k => k
      ? <Square k={k} d={d} sel={sel} w={w} h={plan.hs[i]} evLines={plan.lines[i]} />
      : <Spacer frame={{ width: w, height: plan.hs[i] }} />)}</Edge>)}
    <Gap h={4} /><Edge><Line /></Edge><Gap h={1} />
    <DayList d={d} k={sel} room={room} none={warn || (fin ? "Nothing left for today." : "Nothing planned for this day.")} done={fin} hh={hr} />
    {warn && n ? <Edge><Text font={10.5} lineLimit={1} foregroundStyle={P.mut} frame={wide(14, "leading")}>{warn}</Text></Edge> : null}
  </VStack>
}
