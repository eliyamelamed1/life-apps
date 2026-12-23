import { linkTo } from '../lib/route'

const PAGES = [
  { name: 'home', label: 'Home', icon: <path d="M2 7l6-5 6 5v7H2z" /> },
  { name: 'progress', label: 'Progress', icon: <path d="M2 13V3M2 13h12M5 10V7M8 10V5M11 10V8" /> },
  { name: 'finance', label: 'Finance', icon: <rect x="2" y="3" width="12" height="10" rx="2" /> },
  { name: 'travel', label: 'Travel', icon: <path d="M2 8l12-5-5 12-2-5z" /> },
  { name: 'styler', label: 'Styler', icon: <path d="M8 2l1.5 4.5L14 8l-4.5 1.5L8 14l-1.5-4.5L2 8l4.5-1.5z" /> },
]

/** Library is a placeholder, as in the live dashboard */
export function Sidebar({ current = 'home', onCollapse }: { current?: string; onCollapse: () => void }) {
  return (
    <aside className="side">
      <div className="logo">
        <i>∿</i>
        <span>Life Dashboard</span>
      </div>
      <nav className="nav" style={{ marginTop: 26 }}>
        {PAGES.map((page) => (
          <button
            key={page.name}
            className={page.name === current ? 'on' : undefined}
            onClick={() => page.name !== current && location.assign(linkTo(page.name))}
          >
            <svg viewBox="0 0 16 16">{page.icon}</svg>
            <span className="lb">{page.label}</span>
          </button>
        ))}
        <button className="later">
          <svg viewBox="0 0 16 16">
            <path d="M3 3v10M6 3v10M9 4l3 9" />
          </svg>
          <span className="lb">Library</span>
          <b>Later</b>
        </button>
      </nav>
      <button className="cl" aria-label="Collapse sidebar" onClick={onCollapse}>
        <svg viewBox="0 0 16 16">
          <path d="M10 3L5 8l5 5" />
        </svg>
        <span>Collapse</span>
      </button>
      <div className="sync">
        <span>Synced just now</span>
        <span className="av">A</span>
      </div>
    </aside>
  )
}
