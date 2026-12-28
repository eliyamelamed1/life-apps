export const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const noon = (day: string) => new Date(day + 'T12:00:00')

export const TODAY = ymd(new Date())

export const addDays = (day: string, n: number) => {
  const d = noon(day)
  d.setDate(d.getDate() + n)
  return ymd(d)
}

export const addMonth = (day: string) => {
  const d = noon(day)
  const date = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + 1)
  d.setDate(Math.min(date, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  return ymd(d)
}

export const shortDue = (day: string) => (day === TODAY ? 'Today' : shortDate(day))
export const shortDate = (day: string) => noon(day).toLocaleString('en', { month: 'short', day: 'numeric' })

export const longDate = (day: string) => noon(day).toLocaleString('en', { weekday: 'short', month: 'short', day: 'numeric' })
export const weekday = (day: string) => noon(day).toLocaleString('en', { weekday: 'short' })

export const clock = (time: string) => time.replace(/^0/, '')

export const HX = ((typeof location !== 'undefined' && location.hash.match(/[?&]hx=([0-9]+)/)) || [])[1] || ''
