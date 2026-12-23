export const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const noon = (day: string) => new Date(day + 'T12:00:00')

export const TODAY = ymd(new Date())

export const addDays = (day: string, n: number) => {
  const d = noon(day)
  d.setDate(d.getDate() + n)
  return ymd(d)
}

/** Same day next month (Jan 31 becomes Feb 28) */
export const addMonth = (day: string) => {
  const d = noon(day)
  const date = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + 1)
  d.setDate(Math.min(date, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  return ymd(d)
}

/** "Today" or "Dec 23" */
export const shortDue = (day: string) => (day === TODAY ? 'Today' : shortDate(day))
export const shortDate = (day: string) => noon(day).toLocaleString('en', { month: 'short', day: 'numeric' })
/** "Wed, Dec 23" */
export const longDate = (day: string) => noon(day).toLocaleString('en', { weekday: 'short', month: 'short', day: 'numeric' })
export const weekday = (day: string) => noon(day).toLocaleString('en', { weekday: 'short' })
/** "09:30" becomes "9:30" */
export const clock = (time: string) => time.replace(/^0/, '')
