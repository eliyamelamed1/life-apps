import type { ReactNode } from 'react'

export type Size = 'small' | 'medium' | 'large'

/** Rounded widget card in one of the three iPhone sizes */
export const WidgetFrame = ({ size, children }: { size: Size; children: ReactNode }) => (
  <div className={`w w-${size}`}>{children}</div>
)
