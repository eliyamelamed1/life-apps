
export type Route = { name: string; query: Record<string, string> }

export const HAS_OVERVIEW = true

export const readRoute = (): Route => {
  const [path, search = ''] = location.hash.replace(/^#\/?/, '').split('?')
  return {
    name: path.replace(/^\/+|\/+$/g, '') || 'home',
    query: Object.fromEntries(new URLSearchParams(search)),
  }
}

export const linkTo = (name: string, query: Record<string, string> = {}) => {
  const search = new URLSearchParams(query).toString()
  return `#/${name === 'home' ? '' : name}${search ? `?${search}` : ''}`
}
