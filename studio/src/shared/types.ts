export type Kind = 'output' | 'input'
export const SLOT_COUNT = 10

export type FilterType = 'PK' | 'LP' | 'HP' | 'BP' | 'LS' | 'HS' | 'NO' | 'AP' | 'LSC' | 'HSC'

export interface Band {
  on: boolean
  type: FilterType
  freq: number // Hz
  gain: number // dB (ignored by LP/HP/BP/NO/AP)
  q: number
}

export type EffectType = 'preamp' | 'peq' | 'graphic' | 'delay' | 'convolution' | 'vst' | 'copy' | 'custom'

export type Slot = { enabled: boolean } & (
  | { type: null }
  | { type: 'preamp'; gain: number }
  | { type: 'peq'; bands: Band[] }
  | { type: 'graphic'; gains: number[] } // GRAPHIC_FREQS.length values, dB
  | { type: 'delay'; value: number; unit: 'ms' | 'samples' }
  | { type: 'convolution'; file: string }
  | { type: 'vst'; library: string; extra: string }
  | { type: 'copy'; expr: string }
  | { type: 'custom'; line: string }
)

/** One strip = one virtual device ("<original> (Changed)") */
export interface Strip {
  id: string
  name: string // name of the virtual device
  customName: boolean // false: name follows "<original> (Changed)"
  kind: Kind
  physicalId: string // real device behind it ('' = none chosen yet)
  physicalName: string
  virtualId: string // endpoint id of the driver device assigned to this strip
  preset: string
  volumeDb: number
  muted: boolean
  enabled: boolean // bypass switch of the whole strip
  slots: Slot[]
}

export interface PhysicalDevice {
  id: string
  name: string
  kind: Kind
}

export interface EngineStatus {
  engine: 'native' | 'mock'
  driverInstalled: boolean
  poolTotal: number
  poolFree: number
  message: string // '' = fine
}

export interface AssignResult {
  ok: boolean
  virtualId?: string
  renamed?: boolean
  error?: string
}

export interface AppState {
  strips: Strip[]
  selected: string // strip id or ''
}

/** What the preload script exposes to the renderer as window.studio */
export interface StudioApi {
  loadState(): Promise<AppState>
  saveState(state: AppState): Promise<void>
  devices(): Promise<PhysicalDevice[]>
  status(): Promise<EngineStatus>
  assign(strip: Strip): Promise<AssignResult>
  release(stripId: string): Promise<void>
  presets(): Promise<string[]>
  savePreset(name: string, strip: Strip): Promise<boolean>
  loadPreset(name: string): Promise<Pick<Strip, 'slots' | 'volumeDb'> | null>
  pickFile(kind: 'ir' | 'vst'): Promise<string | null>
  onLevels(cb: (levels: Record<string, number>) => void): () => void
  onStatus(cb: (status: EngineStatus) => void): () => void
  onMessage(cb: (text: string) => void): () => void
  onAssigned(cb: (stripId: string, virtualId: string) => void): () => void
}

declare global {
  interface Window {
    studio: StudioApi
  }
}
