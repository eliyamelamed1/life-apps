export type Topic = 'Learning' | 'Projects' | 'Home' | 'Fitness' | 'Budget' | 'Admin' | 'Other'

export type Task = {
  id: string
  name: string

  due: string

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

  bday?: boolean

  icon?: string
}
