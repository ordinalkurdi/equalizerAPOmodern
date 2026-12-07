import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { AppState, Strip } from '../shared/types'
import { SLOT_COUNT } from '../shared/types'
import { defaultEq, emptySlot, newStrip } from '../shared/effects'
import { stripToConfig } from '../shared/configWriter'

const safeName = (n: string): string => n.replace(/[\\/:*?"<>|]/g, '').trim()

function atomicWrite(file: string, text: string): void {
  const tmp = file + '.tmp'
  writeFileSync(tmp, text, 'utf8')
  renameSync(tmp, file)
}

/** Everything lives under one data directory:  studio.json, presets/<name>.json, devices/<id>/config.txt */
export class Store {
  constructor(readonly dir: string) {
    mkdirSync(join(dir, 'presets'), { recursive: true })
    mkdirSync(join(dir, 'devices'), { recursive: true })
  }

  private get stateFile(): string {
    return join(this.dir, 'studio.json')
  }

  configPath(strip: Pick<Strip, 'id'>): string {
    return join(this.dir, 'devices', strip.id, 'config.txt')
  }

  writeConfig(strip: Strip): void {
    mkdirSync(join(this.dir, 'devices', strip.id), { recursive: true })
    atomicWrite(this.configPath(strip), stripToConfig(strip))
  }

  load(): AppState {
    try {
      const s = JSON.parse(readFileSync(this.stateFile, 'utf8')) as AppState
      const strips = (s.strips ?? []).map((st) => {
        const base = newStrip(0, st.id) // defaults for fields that older files do not have
        return {
          ...base,
          ...st,
          eq: { ...defaultEq(), ...(st.eq ?? {}) },
          slots: Array.from({ length: SLOT_COUNT }, (_, i) => st.slots?.[i] ?? emptySlot())
        }
      })
      return { strips, selected: strips.some((x) => x.id === s.selected) ? s.selected : (strips[0]?.id ?? '') }
    } catch {
      return { strips: [], selected: '' }
    }
  }

  save(state: AppState): void {
    atomicWrite(this.stateFile, JSON.stringify(state, null, 2))
    for (const s of state.strips) this.writeConfig(s)
  }

  presets(): string[] {
    return readdirSync(join(this.dir, 'presets'))
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.slice(0, -5))
      .sort((a, b) => a.localeCompare(b))
  }

  savePreset(name: string, strip: Strip): boolean {
    const n = safeName(name)
    if (!n) return false
    atomicWrite(join(this.dir, 'presets', n + '.json'), JSON.stringify({ volumeDb: strip.volumeDb, slots: strip.slots }, null, 2))
    return true
  }

  loadPreset(name: string): Pick<Strip, 'slots' | 'volumeDb'> | null {
    try {
      const p = JSON.parse(readFileSync(join(this.dir, 'presets', safeName(name) + '.json'), 'utf8'))
      return { volumeDb: Number(p.volumeDb) || 0, slots: Array.from({ length: SLOT_COUNT }, (_, i) => p.slots?.[i] ?? emptySlot()) }
    } catch {
      return null
    }
  }
}
