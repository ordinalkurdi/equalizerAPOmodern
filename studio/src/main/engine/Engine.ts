import type { EventEmitter } from 'node:events'
import type { Kind, PhysicalDevice } from '../../shared/types'

export interface PoolEndpoint {
  id: string
  name: string
}

export interface StartOptions {
  stripId: string
  kind: Kind
  physicalId: string
  physicalName: string
  virtualId: string // pool endpoint to record
  virtualName: string // wanted Windows name of the virtual device (best effort)
  configPath: string
}

/**
 * The audio side. Events:
 *   'levels' (Record<stripId, 0..1>)  peak levels, ~20 Hz
 *   'lost'   (stripId)                a device of that strip was removed / changed
 *   'crashed'                         the engine process died
 */
export interface Engine extends EventEmitter {
  readonly kind: 'native' | 'mock'
  devices(): Promise<PhysicalDevice[]>
  /** all virtual endpoints created by the EapoVad driver (assigned or not, also renamed ones) */
  pool(): Promise<PoolEndpoint[]>
  start(options: StartOptions): Promise<{ renamed: boolean }>
  stop(stripId: string): Promise<void>
  dispose(): void
}
