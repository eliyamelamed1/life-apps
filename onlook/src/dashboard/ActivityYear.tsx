import { demoHours } from '../data/demo'
import { ymd } from '../lib/date'

const shade = (hours: number) => (hours >= 3 ? 'a4' : hours >= 2 ? 'a3' : hours >= 1 ? 'a2' : hours > 0 ? 'a1' : '')

/** One square per day of this year. Darker = more hours. */
export function ActivityYear() {
  const year = new Date().getFullYear()
  const firstWeekday = new Date(year, 0, 1).getDay()
  const days: { key: string; inYear: boolean }[] = []
  for (const d = new Date(year, 0, 1 - firstWeekday); d <= new Date(year, 11, 31); d.setDate(d.getDate() + 1)) {
    days.push({ key: ymd(d), inYear: d.getFullYear() === year })
  }
  const total = days.filter((d) => d.inYear).length
  const active = days.filter((d) => d.inYear && demoHours[d.key]).length

  return (
    <>
      <h4 style={{ marginTop: 10 }}>Activity this year</h4>
      <div className="sub">
        {active} active days · {Math.round((active / total) * 100)}% of your year
      </div>
      <div className="mo">
        {['Jan', 'Apr', 'Jul', 'Oct'].map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
      <div className="act">
        {days.map((d) => (
          <i key={d.key} className={d.inYear ? shade(demoHours[d.key] ?? 0) : ''} />
        ))}
      </div>
    </>
  )
}
