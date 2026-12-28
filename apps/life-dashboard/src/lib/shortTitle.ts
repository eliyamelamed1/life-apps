

export function shortTitle(s: string, tiny = false): string {
  const t = (s ?? '').replace(/\s+/g, ' ').trim()
  if (/prepar|\bprep\b|cancel|declined|הכנה|להתכונן|בוטל|נסיעה/i.test(t)) return t
  const he = tiny && t.match(/ראיון[^A-Za-z]*([A-Z][\w.&]*)/)
  if (he) return he[1]
  if (!/interview/i.test(t)) return t.replace(/^Ticket: /, '')
  const dot = tiny && t.match(/^([^·]+?) · [^·]*interview/i)
  if (dot) return dot[1]
  const m =
    t.match(/@ ?([^|,\-–(]+)/) ??
    t.match(/\b(?:with|at) ([A-Z][\w.&]*(?: [A-Z][\w.&]*)?)/) ??
    t.match(/\bin ([A-Z][\w.&]*(?: [A-Z][\w.&]*)?) offices?\b/) ??
    t.match(/ [-–] ([A-Z][^|,(]+)$/)
  if (!m) return t

  const co = m[1].replace(/ (office|offices)$/i, '').replace(/^.*\band /, '').trim()
  if (tiny) return co
  const kind = /phone/i.test(t) ? 'phone' : /video|zoom|google meet/i.test(t) ? 'video' : /in-person|office/i.test(t) ? 'in-person' : ''
  return `${co} · ${kind ? kind + ' ' : ''}interview`
}
