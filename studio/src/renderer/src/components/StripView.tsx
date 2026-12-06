import type { ReactElement } from 'react'
import { useEffect, useState } from 'react'
import type { Strip } from '../../../shared/types'
import { Fader } from './Fader'
import { Meter } from './Meter'

interface Props {
  strip: Strip
  index: number
  selected: boolean
  presets: string[]
  onSelect: () => void
  onChange: (patch: Partial<Strip>) => void
  onRename: (name: string) => void
  onDelete: () => void
  onPreset: (name: string) => void
  onSavePreset: () => void
}

export function StripView(p: Props): ReactElement {
  const { strip: s } = p
  const [name, setName] = useState(s.name)
  const [confirmDelete, setConfirmDelete] = useState(false)
  useEffect(() => setName(s.name), [s.name])
  useEffect(() => {
    if (!p.selected) setConfirmDelete(false)
  }, [p.selected])

  return (
    <div className={`strip${p.selected ? ' selected' : ''}${s.enabled ? '' : ' bypassed'}`} onPointerDown={p.onSelect}>
      <div className="strip-top">
        <span className="strip-number">{p.index + 1}</span>
        <span className={`badge ${s.kind === 'input' ? 'in' : 'out'}`}>{s.kind === 'input' ? 'IN' : 'OUT'}</span>
      </div>

      <input
        className="strip-name"
        value={name}
        title={`${s.name}\nRename the virtual device. Empty = "<device> (Changed)"`}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => name !== s.name && p.onRename(name)}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
      <div className="strip-device">{s.physicalName || 'no device'}</div>

      <button className={`led${s.enabled ? ' on' : ''}`} title="Enable / bypass this virtual device" onClick={() => p.onChange({ enabled: !s.enabled })} />

      <select
        className="preset"
        value={s.preset}
        title="Preset"
        onChange={(e) => e.target.value && p.onPreset(e.target.value)}
      >
        <option value="">(preset)</option>
        {p.presets.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>

      <div className="strip-fader">
        <Meter id={s.id} />
        <Fader value={s.volumeDb} onChange={(db) => p.onChange({ volumeDb: db })} />
      </div>
      <div className="strip-db">{s.volumeDb.toFixed(1)} dB</div>

      <div className="strip-buttons">
        <button className="btn" title="Save the effects of this strip as a preset" onClick={p.onSavePreset}>
          Save
        </button>
        <button className={`btn mute${s.muted ? ' on' : ''}`} title="Mute" onClick={() => p.onChange({ muted: !s.muted })}>
          M
        </button>
      </div>

      {p.selected && (
        <button
          className={`strip-delete${confirmDelete ? ' sure' : ''}`}
          title="Delete this virtual device"
          onClick={() => (confirmDelete ? p.onDelete() : setConfirmDelete(true))}
        >
          {confirmDelete ? 'Really delete?' : 'Delete'}
        </button>
      )}
    </div>
  )
}
