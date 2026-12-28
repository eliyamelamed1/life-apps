/** Made-up goals, practice hours and wins. Always the same numbers, no randomness between reloads. */
import { addDays, TODAY } from '../../lib/date'

const year = +TODAY.slice(0, 4)
/** In January and February the page shows the end of last year, so the year view is never empty */
const day = TODAY.slice(5) < '03-01' ? `${year - 1}-12-20` : TODAY
const thisYear = +day.slice(0, 4)

type Goal = {
  id: string
  name: string
  status: 'Not started' | 'In progress' | 'Completed'
  topic: string
  skill?: string
  stage?: number
  hours?: number
  prio: 'High' | 'Medium' | 'Low'
  parent?: string
  next: boolean
  created?: string
  /** What is being worked on right now, e.g. the song */
  now?: string
  start?: number
  end?: number
  goal?: number
  year?: string
  quarter?: string[]
  q?: string[]
}

/** A skill with its stages, in order: [stage, hours, extra?] */
const skill = (name: string, topic: string, prio: Goal['prio'], stages: [string, number, Partial<Goal>?][]): Goal[] => {
  const parent = `goal-${name.toLowerCase().replace(/\W+/g, '-')}`
  return [
    { id: parent, name, status: 'Not started', topic, skill: name, hours: stages.reduce((sum, s) => sum + s[1], 0), prio, next: false },
    ...stages.map(([stage, hours, extra], i): Goal => ({
      id: `${parent}-${i + 1}`,
      name: `${name} - ${stage}`,
      status: 'Not started',
      topic,
      skill: name,
      stage: i + 1,
      hours,
      prio,
      parent,
      next: false,
      ...extra,
    })),
  ]
}

/** The quarter the page shows, e.g. ['Q4'] */
const quarter = ['Q' + Math.ceil(+day.slice(5, 7) / 3)]

const active = (daysAgo: number, extra: Partial<Goal> = {}): Partial<Goal> => ({
  status: 'In progress',
  created: addDays(day, -daysAgo),
  year: String(thisYear),
  quarter,
  q: quarter,
  ...extra,
})

const goals: Goal[] = [
  ...skill('Ukulele', 'Play', 'High', [
    ['Three easy songs', 12, { status: 'Completed' }],
    ['Second full song', 20, active(70, { now: 'Paper Lanterns' })],
    ['Play by ear', 35],
  ]),
  ...skill('Cooking', 'Play', 'High', [
    ['5 weeknight dinners', 10, { status: 'Completed' }],
    ['12 dinners from memory', 24, active(60)],
    ['Dinner party for six', 8],
  ]),
  ...skill('Stretching', 'Inner', 'Medium', [
    ['Ten hours', 10, { status: 'Completed' }],
    ['Thirty hours', 30, active(150, { start: 600, end: 1080, goal: 1800 })],
  ]),
  ...skill('French', 'Mind', 'High', [
    ['Order in a café', 15],
    ['Ten-minute chat', 40],
  ]),
  ...skill('Cycling', 'Body', 'Medium', [
    ['60 km ride', 18],
    ['100 km ride', 30],
  ]),
  ...skill('Drawing', 'Play', 'Medium', [
    ['Basic shapes', 10],
    ['Faces', 20],
    ['Ten-minute portrait', 25],
  ]),
  ...skill('Bread', 'Play', 'High', [
    ['Simple loaf', 6],
    ['Sourdough', 14],
  ]),
  ...skill('Origami', 'Play', 'Low', [
    ['Crane from memory', 2],
    ['Five animals', 6],
  ]),
  ...skill('Memory', 'Mind', 'Medium', [
    ['20 names', 5],
    ['A full deck', 25],
  ]),
  { id: 'goal-swim', name: 'Swim 1 km without a break', status: 'Not started', topic: 'Body', hours: 15, prio: 'High', next: false },
  { id: 'goal-stars', name: 'Name 30 stars', status: 'Not started', topic: 'Mind', hours: 8, prio: 'Medium', next: false },
  { id: 'goal-saving', name: 'Saving for a sailing course', status: 'Not started', topic: 'Finance', hours: 3, prio: 'Medium', next: false },
  { id: 'goal-garden', name: 'Balcony garden', status: 'Not started', topic: 'Play', hours: 10, prio: 'Medium', next: false },
  { id: 'goal-pages', name: 'Morning pages for a month', status: 'Not started', topic: 'Inner', hours: 8, prio: 'Low', next: false },
]

const plans = {
  'goal-ukulele': {
    done: 'Hear a song, find the chords and play it from start to end.',
    path: [{ t: 'Chord changes' }, { t: 'Strumming patterns' }, { t: 'A song a week' }],
  },
  'goal-ukulele-2': {
    short: 'One full song from memory, at normal speed.',
    each: '15 min chords + 5 min listening',
    path: [
      { t: 'Learn the verse', when: 'Weeks 1–2' },
      { t: 'Learn the chorus', when: 'Weeks 3–4' },
      { t: 'Play it to a friend', when: 'Week 5' },
    ],
    songs: [
      { name: 'Paper Lanterns' },
      { name: 'Slow River', known: true },
      { name: 'Seven Kites' },
      { name: 'Harbor at Night' },
      { name: 'חלון לים' },
    ],
  },
  'goal-cooking-2': {
    short: 'Twelve dinners without opening a recipe.',
    each: '30 min, one dish',
    path: [
      { t: 'Soups and stews', when: 'Month 1' },
      { t: 'Pasta and rice', when: 'Month 2' },
      { t: 'Oven dishes', when: 'Month 3' },
    ],
  },
  'goal-stretching-2': { short: 'Thirty hours on the mat.', each: '10 min in the evening' },
}

/** [subject, share of days, shortest minutes, longest minutes, first month] */
const habits: [string, number, number, number, number][] = [
  ['Ukulele', 0.22, 15, 60, 3],
  ['Stretching', 0.24, 10, 25, 1],
  ['Birdwatching', 0.08, 45, 150, 2],
  ['French', 0.07, 20, 60, 5],
  ['Cooking', 0.12, 30, 90, 6],
]
const notes: Record<string, string[]> = {
  Birdwatching: ['River walk', 'Lake', 'General'],
  French: ['Listening', 'Words'],
  Cooking: ['Lentil soup', 'Pasta', 'Stew'],
}

const sessions = (() => {
  const list: { d: string; s: string; h: number; n: string }[] = [
    { d: day, s: 'Ukulele', h: 0.5, n: '' },
    { d: day, s: 'Stretching', h: 0.25, n: '' },
    { d: addDays(day, -1), s: 'Cooking', h: 1.25, n: 'Lentil soup' },
    { d: addDays(day, -3), s: 'Ukulele', h: 0.75, n: '' },
    { d: addDays(day, -4), s: 'Birdwatching', h: 1.5, n: 'Lake' },
  ]
  let seed = 11
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let d = addDays(day, -5); d >= `${thisYear}-01-01`; d = addDays(d, -1)) {
    for (const [s, share, min, max, from] of habits) {
      const chance = next()
      const minutes = Math.round((min + next() * (max - min)) / 5) * 5
      const note = notes[s]?.[Math.floor(next() * notes[s].length)] ?? ''
      if (chance < share && +d.slice(5, 7) >= from) list.push({ d, s, h: Math.round((minutes / 60) * 1000) / 1000, n: note })
    }
  }
  return list
})()

const winRows: [name: string, area: string, yearsAgo: number, impact: 'Minor' | 'Moderate' | 'Major'][] = [
  ['Ukulele - Slow River', '🎨 Play', 0, 'Moderate'],
  ['First glazed bowl', '🎨 Play', 0, 'Minor'],
  ['5 weeknight dinners', '🎨 Play', 0, 'Minor'],
  ['50 bird species', '✈️ Experiences', 0, 'Moderate'],
  ['Rode 50 km', '💪 Body', 0, 'Moderate'],
  ['Built a bird feeder', '🎨 Play', 1, 'Minor'],
  ['French alphabet song', '🧠 Mind', 1, 'Minor'],
  ['Got a raise', '💼 Career', 1, 'Major'],
  ['Slept in a tent for a week', '✈️ Experiences', 1, 'Moderate'],
  ['First yearly budget', '💰 Finance', 1, 'Moderate'],
  ['Swam across the lake', '💪 Body', 2, 'Moderate'],
  ['Knitted a scarf', '🎨 Play', 2, 'Minor'],
  ['Solved the cube', '🧠 Mind', 2, 'Minor'],
  ['Finished a drawing course', '🎨 Play', 3, 'Moderate'],
  ['A week without a phone', '🧘 Inner', 3, 'Moderate'],
  ['Joined the book club', '🤝 People', 3, 'Minor'],
  ['Gave a talk at the library', '🤝 People', 3, 'Moderate'],
  ['Fixed the kitchen shelf', '🎨 Play', 4, 'Minor'],
  ['First 10 km run', '💪 Body', 4, 'Major'],
  ['First job', '💼 Career', 5, 'Major'],
]

export const progressData = {
  asOf: day,
  fetchedAt: TODAY,
  today: day,
  goals,
  plans,
  sessions,
  ach: winRows.map(([name, cat, ago, imp], i) => ({ name, cat, year: thisYear - ago, imp, added: `${thisYear - ago}-${String(12 - (i % 12)).padStart(2, '0')}-01T10:00:00Z` })),
}
