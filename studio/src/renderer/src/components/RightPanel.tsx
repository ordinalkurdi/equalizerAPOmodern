import type { ReactElement } from 'react'
import { useEffect, useState } from 'react'
import type { PhysicalDevice, Slot, Strip } from '../../../shared/types'
import { stripToConfig } from '../../../shared/configWriter'
import { SlotRow } from './SlotRow'

interface Props {
  strip: Strip | null
  devices: PhysicalDevice[]
  hint: string
  onChooseDevice: (device: PhysicalDevice | null) => void
  onSlotChange: (index: number, slot: Slot) => void
}

export function RightPanel({ strip, devices, hint, onChooseDevice, onSlotChange }: Props): ReactElement {
  const [open, setOpen] = useState<number | null>(null)
  const [showConfig, setShowConfig] = useState(false)
  useEffect(() => setOpen(null), [strip?.id])

  const outputs = devices.filter((d) => d.kind === 'output')
  const inputs = devices.filter((d) => d.kind === 'input')

  return (
    <aside className="right">
      <div className="right-title">{strip ? `Mixer - ${strip.name}` : 'Mixer - add a device with +'}</div>

      <select
        className="device-select"
        disabled={!strip}
        value={strip?.physicalId ?? ''}
        onChange={(e) => onChooseDevice(devices.find((d) => d.id === e.target.value) ?? null)}
        title="Choose the real device. An output creates a virtual output device, an input a virtual input device."
      >
        <option value="">(none)</option>
        <optgroup label="Outputs - creates a virtual output device">
          {outputs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Inputs - creates a virtual input device">
          {inputs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </optgroup>
      </select>
      <div className="hint">{hint}</div>

      <div className="slots">
        {strip?.slots.map((slot, i) => (
          <SlotRow key={i} index={i} slot={slot} open={open === i} onToggleOpen={() => setOpen(open === i ? null : i)} onChange={(s) => onSlotChange(i, s)} />
        ))}
      </div>

      <button className="btn config-toggle" disabled={!strip} onClick={() => setShowConfig(!showConfig)}>
        {showConfig ? 'Hide config.txt' : 'Show config.txt'}
      </button>
      {showConfig && strip && <pre className="config">{stripToConfig(strip)}</pre>}
    </aside>
  )
}
