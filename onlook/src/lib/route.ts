/**
 * Which screen to show, read from the address:
 *   /                    the dashboard
 *   /progress?ph=B       a page, with a design choice
 *   /widgets             the iPhone widgets
 *   /all, /all?page=...  every screen side by side
 */
export type Route = { name: string; query: Record<string, string> }

export const HAS_OVERVIEW = true

export const readRoute = (): Route => ({
  name: location.pathname.replace(/^\/+|\/+$/g, '') || 'home',
  query: Object.fromEntries(new URLSearchParams(location.search)),
})

export const linkTo = (name: string, query: Record<string, string> = {}) => {
  const search = new URLSearchParams(query).toString()
  return `/${name === 'home' ? '' : name}${search ? `?${search}` : ''}`
}
