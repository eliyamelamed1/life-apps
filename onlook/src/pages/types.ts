/** One choice inside an option, e.g. phone layout "B" */
export type Choice = { v: string; label: string; desc?: string }

/** A design question with a few answers. `rec` is the recommended one, and the one shown at first. */
export type Option = {
  id: string
  title: string
  why?: string
  choices: Choice[]
  def: string
  rec?: string
  /** Only matters while other options have one of these values */
  when?: Record<string, string[]>
}

export type Picks = Record<string, string>

/** The pages would save through this. Here nothing is saved. */
export type PageApi = { write: (kind: string, payload: unknown) => Promise<{ ok: boolean }> }

export type PageModule = {
  options: Option[]
  render: (root: HTMLElement, data: unknown, picks: Picks, api: PageApi) => void
}
