import type { ReactElement } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppState, EngineStatus, PhysicalDevice, Slot, Strip } from '../../shared/types'
import { changedName, newStrip } from '../../shared/effects'
import { setLevels } from './levelStore'
import { RightPanel } from './components/RightPanel'
import { StripView } from './components/StripView'

const uid = (): string => Math.random().toString(36).slice(2, 10)

export function App(): ReactElement {
  const [state, setState] = useState<AppState | null>(null)
  const [devices, setDevices] = useState<PhysicalDevice[]>([])
  const [presets, setPresets] = useState<string[]>([])
  const [status, setStatus] = useState<EngineStatus | null>(null)
  const [message, setMessage] = useState('')
  const [hint, setHint] = useState('')
  const [saveName, setSaveName] = useState<string | null>(null) // preset name dialog
  const stateRef = useRef<AppState | null>(null)
  stateRef.current = state
  const loaded = useRef(false)

  const flash = useCallback((m: string) => {
    setMessage(m)
    window.setTimeout(() => setMessage((cur) => (cur === m ? '' : cur)), 7000)
  }, [])

  // ---- load + subscriptions ------------------------------------------------------------------------
  useEffect(() => {
    const s = window.studio
    void s.loadState().then((st) => {
      setState(st)
      loaded.current = true
    })
    void s.devices().then(setDevices)
    void s.presets().then(setPresets)
    void s.status().then(setStatus)
    const offs = [
      s.onLevels(setLevels),
      s.onStatus(setStatus),
      s.onMessage(flash),
      s.onAssigned((id, virtualId) =>
        setState((cur) => (cur ? { ...cur, strips: cur.strips.map((x) => (x.id === id ? { ...x, virtualId } : x)) } : cur))
      )
    ]
    return () => offs.forEach((o) => o())
  }, [flash])

  // ---- debounced save --------------------------------------------------------------------------------
  useEffect(() => {
    if (!state || !loaded.current) return
    const t = window.setTimeout(() => void window.studio.saveState(state), 250)
    return () => window.clearTimeout(t)
  }, [state])

  const strips = state?.strips ?? []
  const selected = strips.find((s) => s.id === state?.selected) ?? null

  const patchStrip = useCallback((id: string, patch: Partial<Strip> | ((s: Strip) => Partial<Strip>)) => {
    setState((cur) =>
      cur ? { ...cur, strips: cur.strips.map((s) => (s.id === id ? { ...s, ...(typeof patch === 'function' ? patch(s) : patch) } : s)) } : cur
    )
  }, [])

  // ---- actions -----------------------------------------------------------------------------------------
  const addStrip = (): void => {
    const s = newStrip(strips.length, uid())
    setState({ strips: [...strips, s], selected: s.id })
  }

  const deleteStrip = async (id: string): Promise<void> => {
    await window.studio.release(id)
    setState((cur) => {
      if (!cur) return cur
      const rest = cur.strips.filter((s) => s.id !== id)
      return { strips: rest, selected: rest[0]?.id ?? '' }
    })
  }

  const renameStrip = (s: Strip, name: string): void => {
    const n = name.trim()
    patchStrip(s.id, n
      ? { name: n, customName: true }
      : { customName: false, name: s.physicalName ? changedName(s.physicalName) : `Insert ${strips.indexOf(s) + 1}` })
  }

  /** choosing a device creates/assigns the virtual device and starts the engine for it */
  const chooseDevice = async (s: Strip, dev: PhysicalDevice | null): Promise<void> => {
    const next: Strip = {
      ...s,
      physicalId: dev?.id ?? '',
      physicalName: dev?.name ?? '',
      kind: dev?.kind ?? s.kind,
      virtualId: '',
      name: s.customName ? s.name : dev ? changedName(dev.name) : `Insert ${strips.indexOf(s) + 1}`
    }
    const nextState: AppState = { strips: strips.map((x) => (x.id === s.id ? next : x)), selected: state!.selected }
    setState(nextState)
    await window.studio.saveState(nextState) // the controller needs the new state before it assigns
    if (!dev) {
      await window.studio.release(s.id)
      setHint('')
      return
    }
    const r = await window.studio.assign(next)
    if (r.ok) {
      patchStrip(s.id, { virtualId: r.virtualId ?? '' })
      setHint('')
      flash(`Virtual ${next.kind} device "${next.name}" is active.${r.renamed ? '' : ' (Windows name unchanged - run as administrator to rename.)'}`)
    } else {
      setHint(`Could not create the virtual device: ${r.error}`)
      flash(r.error ?? 'Could not create the virtual device')
    }
    void window.studio.status().then(setStatus)
  }

  const applyPreset = async (s: Strip, name: string): Promise<void> => {
    const p = await window.studio.loadPreset(name)
    if (p) patchStrip(s.id, { slots: p.slots, volumeDb: p.volumeDb, preset: name })
  }

  const savePreset = async (name: string): Promise<void> => {
    if (!selected) return
    if (await window.studio.savePreset(name, selected)) {
      patchStrip(selected.id, { preset: name.trim() })
      setPresets(await window.studio.presets())
      flash(`Preset "${name.trim()}" saved.`)
    }
  }

  if (!state) return <div className="loading">Loading...</div>

  const virtualHint =
    hint ||
    (selected?.physicalId
      ? `Virtual ${selected.kind} device: "${selected.name}". Apps use it; the effects below only affect it.`
      : 'Choose a device: an output creates a virtual output, an input a virtual input.')

  return (
    <div className="app">
      <div className="main">
        <section className="strips">
          {strips.map((s, i) => (
            <StripView
              key={s.id}
              strip={s}
              index={i}
              selected={s.id === state.selected}
              presets={presets}
              onSelect={() => state.selected !== s.id && setState({ ...state, selected: s.id })}
              onChange={(p) => patchStrip(s.id, p)}
              onRename={(n) => renameStrip(s, n)}
              onDelete={() => void deleteStrip(s.id)}
              onPreset={(n) => void applyPreset(s, n)}
              onSavePreset={() => setSaveName(s.preset || '')}
            />
          ))}
          <button className="add" onClick={addStrip} title="Add a virtual device">
            +
          </button>
        </section>

        <RightPanel
          strip={selected}
          devices={devices}
          hint={virtualHint}
          onChooseDevice={(d) => selected && void chooseDevice(selected, d)}
          onSlotChange={(i, slot: Slot) => selected && patchStrip(selected.id, (s) => ({ slots: s.slots.map((x, k) => (k === i ? slot : x)) }))}
        />
      </div>

      <footer className="statusbar">
        <span className="msg">{message || 'Click + to add a virtual device, then pick the real device on the right.'}</span>
        <span className={`chip${status && !status.driverInstalled ? ' warn' : ''}`}>
          {status
            ? status.engine === 'mock'
              ? 'Demo engine (no audio)'
              : status.driverInstalled
                ? `Driver OK - ${status.poolFree} of ${status.poolTotal} virtual endpoints free`
                : 'Virtual audio driver not installed'
            : ''}
        </span>
      </footer>

      {saveName !== null && (
        <div className="modal" onPointerDown={() => setSaveName(null)}>
          <form
            className="dialog"
            onPointerDown={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault()
              if (saveName.trim()) void savePreset(saveName)
              setSaveName(null)
            }}
          >
            <div>Save the effects of this strip as a preset</div>
            <input autoFocus value={saveName} placeholder="Preset name" onChange={(e) => setSaveName(e.target.value)} />
            <div className="dialog-buttons">
              <button type="button" className="btn" onClick={() => setSaveName(null)}>
                Cancel
              </button>
              <button type="submit" className="btn primary">
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
