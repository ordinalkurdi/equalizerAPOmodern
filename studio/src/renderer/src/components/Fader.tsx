import type { ReactElement } from 'react'
import { useRef } from 'react'

const MIN = -60
const MAX = 12

/** Vertical fader in dB. Drag, mouse wheel, double-click = 0 dB. */
export function Fader({ value, onChange }: { value: number; onChange: (db: number) => void }): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  const frac = (value - MIN) / (MAX - MIN)

  const fromPointer = (clientY: number): number => {
    const r = ref.current!.getBoundingClientRect()
    const f = 1 - Math.min(1, Math.max(0, (clientY - r.top) / r.height))
    return Math.round((MIN + f * (MAX - MIN)) * 10) / 10
  }

  return (
    <div
      className="fader"
      ref={ref}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        onChange(fromPointer(e.clientY))
      }}
      onPointerMove={(e) => {
        if (e.buttons & 1) onChange(fromPointer(e.clientY))
      }}
      onDoubleClick={() => onChange(0)}
      onWheel={(e) => onChange(Math.min(MAX, Math.max(MIN, Math.round((value - Math.sign(e.deltaY) * 0.5) * 10) / 10)))}
      title="Volume (dB). Double-click = 0 dB"
    >
      <div className="fader-groove">
        <div className="fader-fill" style={{ height: `${frac * 100}%` }} />
      </div>
      <div className="fader-handle" style={{ bottom: `calc(${frac * 100}% - 9px)` }} />
    </div>
  )
}
