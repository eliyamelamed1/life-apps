/**
 * Where the live data comes from. The real Notion and Google Calendar ids are private, so they are not in this repo:
 * set them in a local .env file (never committed), e.g. VITE_NOTION_TASKS_DS=... . Without them the live reads are
 * skipped and every page shows its made-up demo data from src/data.
 */
const env: Record<string, string | undefined> = (import.meta as any).env || {}
const v = (k: string) => String(env[k] || '')

export const CFG = {
  /** Notion data sources and views */
  tasksDs: v('VITE_NOTION_TASKS_DS'),
  tasksView: v('VITE_NOTION_TASKS_VIEW'),
  hoursView: v('VITE_NOTION_HOURS_VIEW'),
  goalsView: v('VITE_NOTION_GOALS_VIEW'),
  studyView: v('VITE_NOTION_STUDY_VIEW'),
  habitsView: v('VITE_NOTION_HABITS_VIEW'),
  achView: v('VITE_NOTION_ACH_VIEW'),
  finInputsView: v('VITE_NOTION_FIN_INPUTS_VIEW'),
  finHistoryView: v('VITE_NOTION_FIN_HISTORY_VIEW'),
  tripsView: v('VITE_NOTION_TRIPS_VIEW'),
  looksView: v('VITE_NOTION_LOOKS_VIEW'),
  wishView: v('VITE_NOTION_WISH_VIEW'),
  goalsDs: v('VITE_NOTION_GOALS_DS'),
  achDs: v('VITE_NOTION_ACH_DS'),
  /** a second Google calendar besides 'primary' (optional) */
  calendar2: v('VITE_GCAL_SECOND'),
}

/** Google's public Jewish holidays calendar */
export const HOLIDAY_CAL = 'iw.jewish#holiday' + '@' + 'group.v.calendar.google.com'

/** true when the ids are set; otherwise the pages stay on their demo data */
export const LIVE_READY = !!(CFG.tasksDs && CFG.goalsView)
