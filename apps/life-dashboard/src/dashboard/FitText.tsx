import { useLayoutEffect, useRef } from 'react'

const R = /[\u0590-\u05FF\u0600-\u06FF]/
const L = /[A-Za-z\u00C0-\u024F]/
const dirOf = (c: string) => (R.test(c) ? 'r' : L.test(c) ? 'l' : '')

export function cutAt(full: string, n: number): string {
  const base = [...full].map(dirOf).find(Boolean) || 'l'
  let pre = full.slice(0, n)
  let last = -1
  for (let i = pre.length - 1; i >= 0; i--) if (dirOf(pre[i])) { last = i; break }
  let next = ''
  for (let i = n; i < full.length; i++) if ((next = dirOf(full[i]))) break
  if (last >= 0 && dirOf(pre[last]) !== base && next && next !== base) {
    let s = last
    while (s > 0 && dirOf(pre[s - 1]) !== base) s--
    while (s < pre.length && !dirOf(pre[s])) s++
    pre = pre.slice(0, s).replace(/[\s(\[{"'״]+$/u, '')
  }
  return pre.trimEnd() + '…'
}

export function FitText({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const t = ref.current
    const box = t?.parentElement
    if (!t || !box) return
    const fit = () => {
      t.textContent = text
      const whole = (box.textContent || '').trim()
      const own = !box.title || box.dataset.fitTitle === '1'
      if (box.scrollWidth <= box.clientWidth + 1) {
        if (own && box.dataset.fitTitle) { box.removeAttribute('title'); delete box.dataset.fitTitle }
        return
      }
      let lo = 0, hi = text.length - 1
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2)
        t.textContent = text.slice(0, mid) + '…'
        if (box.scrollWidth <= box.clientWidth + 1) lo = mid
        else hi = mid - 1
      }
      t.textContent = cutAt(text, lo)
      if (own) { box.title = whole; box.dataset.fitTitle = '1' }
    }
    fit()
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => fit()) : null
    ro?.observe(box)
    document.fonts?.ready.then(fit)
    return () => ro?.disconnect()
  }, [text])
  return <span ref={ref} />
}
