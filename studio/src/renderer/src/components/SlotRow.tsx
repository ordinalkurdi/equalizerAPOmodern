import type { ReactElement } from 'react'
import type { Slot } from '../../../shared/types'
import { EFFECTS, effectLabel, emptySlot } from '../../../shared/effects'
import { slotLines } from '../../../shared/configWriter'
import { DelayEditor, FileEditor, GraphicEditor, PeqEditor, PreampEditor, TextEditor } from './Editors'

interface Props {
  index: number
  slot: Slot
  open: boolean
  onToggleOpen: () => void
  onChange: (slot: Slot) => void
}

function summary(slot: Slot): string {
  switch (slot.type) {
    case null:
      return ''
    case 'peq':
      return `${slot.bands.filter((b) => b.on).length} bands`
    case 'graphic':
      return slot.gains.some((g) => g !== 0) ? 'custom curve' : 'flat'
    default:
      return slotLines(slot)[0]?.replace(/^[A-Za-z]+:\s*/, '') ?? ''
  }
}

export function SlotRow({ index, slot, open, onToggleOpen, onChange }: Props): ReactElement {
  const empty = slot.type === null
  // shallow patch helper: keeps the discriminated union intact
  const set = (p: Partial<Slot>): void => onChange({ ...slot, ...p } as Slot)

  let editor: ReactElement | null = null
  if (open) {
    switch (slot.type) {
      case 'preamp':
        editor = <PreampEditor slot={slot} set={set} />
        break
      case 'peq':
        editor = <PeqEditor slot={slot} set={set} />
        break
      case 'graphic':
        editor = <GraphicEditor slot={slot} set={set} />
        break
      case 'delay':
        editor = <DelayEditor slot={slot} set={set} />
        break
      case 'convolution':
        editor = <FileEditor label="IR file" kind="ir" value={slot.file} placeholder="impulse response (wav, flac)" onChange={(file) => set({ file })} />
        break
      case 'vst':
        editor = (
          <FileEditor
            label="Plug-in"
            kind="vst"
            value={slot.library}
            placeholder="C:\...\plugin.vst3"
            onChange={(library) => set({ library })}
            extra={{ label: 'Options', value: slot.extra, placeholder: 'e.g. ChunkData "..."', onChange: (extra) => set({ extra }) }}
          />
        )
        break
      case 'copy':
        editor = <TextEditor label="Mix" value={slot.expr} placeholder="L=0.5*L+0.5*R R=0.5*L+0.5*R" onChange={(expr) => set({ expr })} />
        break
      case 'custom':
        editor = <TextEditor label="Lines" multiline value={slot.line} placeholder="any Equalizer APO config line" onChange={(line) => set({ line })} />
        break
    }
  }

  return (
    <div className={`slot${empty ? ' empty' : ''}${open ? ' open' : ''}`}>
      <div className="slot-head">
        <button className={`led${slot.enabled && !empty ? ' on' : ''}`} disabled={empty} title="Enable / disable this effect" onClick={() => set({ enabled: !slot.enabled })} />
        <span className="slot-index">Slot {index + 1}</span>
        <select
          value={slot.type ?? ''}
          onChange={(e) => {
            const t = e.target.value
            onChange(t === '' ? emptySlot() : { ...EFFECTS.find((x) => x.type === t)!.create(), enabled: true })
          }}
        >
          <option value="">{effectLabel(null)}</option>
          {EFFECTS.map((x) => (
            <option key={x.type} value={x.type}>
              {x.label}
            </option>
          ))}
        </select>
        <button className="icon" disabled={empty} onClick={onToggleOpen} title={open ? 'Close editor' : 'Edit'}>
          {open ? '▾' : '▸'}
        </button>
      </div>
      {!open && !empty && <div className="slot-summary">{summary(slot)}</div>}
      {editor}
    </div>
  )
}
