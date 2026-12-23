import { CalendarWidget } from './CalendarWidget'
import { StylerWidget } from './StylerWidget'
import { TasksWidget } from './TasksWidget'
import './widgets.css'

/** All iPhone widgets side by side, at their real size */
export const WidgetsPage = () => (
  <main className="widgets-page">
    <h1>iPhone widgets</h1>
    <section className="w-shelf">
      <h2>Tasks</h2>
      <div className="w-shelf-row">
        <TasksWidget size="large" />
        <TasksWidget size="medium" />
        <TasksWidget size="small" />
      </div>
    </section>
    <section className="w-shelf">
      <h2>Calendar</h2>
      <div className="w-shelf-row">
        <CalendarWidget size="large" />
        <CalendarWidget size="medium" />
        <CalendarWidget size="small" />
      </div>
    </section>
    <section className="w-shelf">
      <h2>Styler</h2>
      <div className="w-shelf-row">
        <StylerWidget />
      </div>
    </section>
  </main>
)
