import { financeData } from '../data/pages/finance'
import { progressData } from '../data/pages/progress'
import { stylerData } from '../data/pages/styler'
import { travelData } from '../data/pages/travel'
import { finance } from './finance/finance.js'
import './finance/finance.css'
import { progress } from './progress/progress.js'
import './progress/progress.css'
import { styler } from './styler/styler.js'
import './styler/styler.css'
import { travel } from './travel/travel.js'
import './travel/travel.css'
import type { Option, PageModule, Picks } from './types'

export type PageName = 'progress' | 'finance' | 'travel' | 'styler'

type PageInfo = {
  label: string
  module: PageModule
  data: unknown
  /** Options that change something on this screen size */
  phone: string[]
  desktop: string[]
}

export const PAGES: Record<PageName, PageInfo> = {
  progress: {
    label: 'Progress',
    module: progress,
    data: progressData,
    phone: ['ph', 'sm', 'av', 'ae', 'al'],
    desktop: ['p1', 'p3', 'p4', 'av', 'ae', 'al'],
  },
  finance: { label: 'Finance', module: finance, data: financeData, phone: ['ph', 'f4'], desktop: ['f5', 'f1', 'f2', 'f4'] },
  travel: { label: 'Travel', module: travel, data: travelData, phone: ['ph'], desktop: ['t1', 't2', 't3'] },
  styler: {
    label: 'Styler',
    module: styler,
    data: stylerData,
    phone: ['s1', 's2', 's3', 's4'],
    desktop: ['s1', 's2', 's3', 's4', 's5'],
  },
}

export const PAGE_NAMES = Object.keys(PAGES) as PageName[]
export const isPage = (name: string): name is PageName => name in PAGES

/** What is shown at first: the recommended choice of every option */
export const recommended = (page: PageName): Picks => Object.fromEntries(PAGES[page].module.options.map((o) => [o.id, o.rec ?? o.def]))

/** False while another choice makes this option meaningless */
export const applies = (option: Option, picks: Picks) =>
  Object.entries(option.when ?? {}).every(([id, values]) => values.includes(picks[id]))
