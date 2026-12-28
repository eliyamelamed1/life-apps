import type { ReactNode } from 'react'
import { TOPICS } from '../data/demo'
import type { Topic } from '../data/types'

const Line = ({ color, className = 'si', children }: { color?: string; className?: string; children: ReactNode }) => (
  <svg className={className} viewBox="0 0 16 16" style={color ? { color } : undefined}>
    {children}
  </svg>
)

export const OverdueIcon = () => (
  <Line color="var(--red)">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3.2l2 1.4" />
  </Line>
)
export const HolidayIcon = () => (
  <Line color="#c98a3a">
    <path d="M8 2l1.6 3.6 3.9.4-2.9 2.6.8 3.8L8 10.4l-3.4 2 .8-3.8L2.5 6l3.9-.4z" />
  </Line>
)
export const EventsIcon = () => (
  <Line color="#4b6aa8">
    <rect x="2" y="3" width="12" height="11" rx="2" />
    <path d="M2 7h12M5 1.5v3M11 1.5v3" />
  </Line>
)
export const TasksIcon = () => (
  <Line>
    <path d="M3 4l1.5 1.5L7 3M3 10.5L4.5 12 7 9.5M9.5 4.5H13M9.5 11H13" />
  </Line>
)
export const SnoozeIcon = () => (
  <Line>
    <circle cx="8" cy="8.5" r="5.5" />
    <path d="M8 5.8v2.9l1.9 1.2" />
  </Line>
)
export const ClockIcon = () => (
  <Line className="si pi">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.5V8l2.3 1.4" />
  </Line>
)

export const TopicEmoji = ({ topic }: { topic: Topic }) => (
  <span className="emo" role="img" aria-label={topic}>
    {TOPICS.find((t) => t.name === topic)?.emoji}
  </span>
)

export const TagIcon = () => (
  <Line className="si pi">
    <path d="M2.5 8V3a.5.5 0 0 1 .5-.5h5l5.5 5.5L8 13.5z" />
    <circle cx="5.5" cy="5.5" r="1" />
  </Line>
)
