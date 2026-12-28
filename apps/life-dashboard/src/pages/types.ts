
export type Choice = { v: string; label: string; desc?: string }

export type Option = {
  id: string
  title: string
  why?: string
  choices: Choice[]
  def: string
  rec?: string

  when?: Record<string, string[]>
}

export type Picks = Record<string, string>

export type PageApi = { write: (kind: string, payload: unknown) => Promise<{ ok: boolean }> }

export type PageModule = {
  options: Option[]
  render: (root: HTMLElement, data: unknown, picks: Picks, api: PageApi) => void
}
