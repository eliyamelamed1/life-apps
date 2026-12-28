import type { ReactNode } from 'react'

export type Size = 'small' | 'medium' | 'large'

export const WidgetFrame = ({ size, children }: { size: Size; children: ReactNode }) => (
  <div className={`w w-${size}`}>{children}</div>
)
