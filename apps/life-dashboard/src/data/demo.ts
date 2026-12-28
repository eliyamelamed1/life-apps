/**
 * Made-up data. Nothing here is real, and nothing is loaded from any account.
 * Dates are counted from today, so the pages always look full.
 */
import { addDays, TODAY, ymd } from '../lib/date'
import type { CalEvent, Task, Topic } from './types'
import { eventsOnLive } from '../live/home'

export const DATA_AS_OF = TODAY

export const TOPICS: { name: Topic; emoji: string; glyph: string }[] = [
  { name: 'Learning', emoji: '📚', glyph: '✎' },
  { name: 'Projects', emoji: '🛠️', glyph: '⚒' },
  { name: 'Home', emoji: '🏠', glyph: '⌂' },
  { name: 'Fitness', emoji: '🚲', glyph: '♥' },
  { name: 'Budget', emoji: '💰', glyph: '$' },
  { name: 'Admin', emoji: '📋', glyph: '📄' },
  { name: 'Other', emoji: '📌', glyph: '•' },
]

const day = (n: number) => addDays(TODAY, n)

type Row = [name: string, dayFromToday: number | null, topic: Topic, time?: string, details?: string]

const taskRows: Row[] = [
  ['Return the library books', -3, 'Other', '', 'Three books. The return box is open all night.'],
  ['לתקן את הברז במטבח', -1, 'Home', '', 'אטם חדש בגודל חצי אינץ׳. לסגור את הברז הראשי קודם.'],
  ['Glaze the blue bowl', 0, 'Projects', '', 'Two thin coats, then dry overnight.\nTest the color on a spare tile first.'],
  ['Read chapter 4 of the bird guide', 0, 'Learning', '20:30', 'Water birds. Write down three new ones.'],
  ['לקנות אדמה לעציצים', 0, 'Home'],
  ['Evening bike ride, 12 km', 0, 'Fitness', '18:00', 'River path and back.'],
  ['Compare tent prices', 0, 'Budget', '', 'Two people, under 3 kg.'],
  ['Pick a frame for the poster', 1, 'Home'],
  ['Renew the library card', 1, 'Admin', '10:00'],
  ['Bake a practice loaf', 2, 'Projects', '', '70% water, 12 hours in the fridge.'],
  ['לשלוח תמונות לרובין', 3, 'Other'],
  ['Learn ten star names', 4, 'Learning'],
  ['Clean the bike chain', 5, 'Fitness'],
  ['Plan the monthly budget', 6, 'Budget'],
  ['Paint the garden bench', 9, 'Home'],
  ['Fill in the pottery course form', 12, 'Admin'],
  ['Build a small bird feeder', 16, 'Projects', '', 'Pine board, 6 screws, a bit of rope.'],
  ['Swim 1 km without a break', 20, 'Fitness'],
  ['Make a list of films to watch', null, 'Other'],
  ['Sketch ideas for a balcony shelf', null, 'Projects'],
]

export const demoTasks: Task[] = taskRows.map(([name, offset, topic, time = '', details = ''], i) => ({
  id: `task-${i + 1}`,
  name,
  due: offset === null ? '' : day(offset),
  time,
  topic,
  details,
}))

const eventRows: [name: string, dayFromToday: number, start: string, end: string, icon?: string][] = [
  ['Pottery class', -21, '18:00', '20:00'],
  ['Farmers market', -18, '09:00', '11:00'],
  ['Book club', -14, '19:30', '21:00'],
  ['Pottery class', -14, '17:00', '19:00'],
  ['Bike trip', -11, '', '', '🧳'],
  ['Film night', -8, '20:00', '22:30'],
  ['Pottery class', -7, '18:00', '20:00'],
  ['Farmers market', -4, '09:00', '11:00'],
  ['Jazz in the park', -2, '17:30', '19:30', '🎤'],
  ['Coffee with Robin', 0, '09:30', '10:30'],
  ['Pottery class', 0, '19:00', '21:00'],
  ['Open studio day', 2, '11:00', '14:00'],
  ['ארוחת ערב עם השכנים', 2, '19:30', '22:00'],
  ['Farmers market', 3, '09:00', '11:00'],
  ["Robin's birthday", 5, '', '', '🎂'],
  ['Book club', 7, '19:30', '21:00'],
  ['Pottery class', 7, '18:00', '20:00'],
  ['Star watching', 7, '22:00', '23:30'],
  ['Lake weekend', 10, '', '', '🧳'],
  ['Pottery class', 14, '18:00', '20:00'],
  ['Craft fair', 17, '10:00', '15:00', '🎉'],
  ['Pottery class', 21, '18:00', '20:00'],
  ['Book club', 24, '19:30', '21:00'],
]

const holidayRows: [name: string, dayFromToday: number][] = [
  ['Kite Day', -9],
  ['Lantern Festival', 1],
  ['River Day', 15],
]

export const demoEvents: CalEvent[] = [
  ...holidayRows.map(([name, offset]) => ({ name, day: day(offset), start: '', end: '', holiday: true, icon: '✦' })),
  ...eventRows.map(([name, offset, start, end, icon = '●']) => ({ name, day: day(offset), start, end, icon, ...(icon === '🎂' ? { bday: true } : {}) })),
]

export const eventsOn = (d: string): CalEvent[] =>
  eventsOnLive(d) ?? demoEvents.filter((e) => e.day === d).sort((a, b) => a.start.localeCompare(b.start))

/** Active hours per day, from Jan 1 to today. Always the same numbers, no randomness between reloads. */
export const demoHours: Record<string, number> = (() => {
  const out: Record<string, number> = {}
  const now = new Date()
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const d = new Date(now.getFullYear(), 0, 1); d <= now; d.setDate(d.getDate() + 1)) {
    const busy = 0.35 + 0.3 * Math.sin((d.getMonth() + 1) / 2) ** 2
    const active = next() < busy
    const hours = next() * 3.8
    if (active) out[ymd(d)] = Math.round(hours * 10) / 10 || 0.5
  }
  return out
})()
