export type Topic = 'Learning' | 'Projects' | 'Home' | 'Fitness' | 'Budget' | 'Admin' | 'Other'

export type Task = {
  id: string
  name: string
  /** YYYY-MM-DD, or '' when the task has no date */
  due: string
  /** HH:MM, or '' */
  time: string
  topic: Topic
  details?: string
}

export type CalEvent = {
  name: string
  day: string
  start: string
  end: string
  holiday?: boolean
  /** Shown before the name in the iPhone widgets */
  icon?: string
}
