import { randomBytes } from 'node:crypto'
import type { Device } from '../src/lib/devices.js'
import type { History } from './metrics.js'

export type Activity = { key: string; time: number }
export type Tree = {
  devices: Device[]
  activity: Activity[]
  salt: string
  revisions?: Record<string, number>
  metrics?: History
}
export type Snapshot = { tree: Tree; version: string | null }
export type Store = {
  read(): Promise<Snapshot>
  // Compare-and-swap. A concurrent change returns false and the caller must
  // validate the operation again with the new state.
  commit(next: Tree, version: string | null): Promise<boolean>
}

export function emptyTree(): Tree {
  return { devices: [], activity: [], salt: randomBytes(32).toString('hex') }
}

export async function modify<T>(store: Store, apply: (tree: Tree) => T) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const { tree, version } = await store.read()
    const result = apply(tree)
    if (await store.commit(tree, version)) return result
    await new Promise((resolve) => setTimeout(resolve, 12 + Math.random() * 2 ** attempt * 15))
  }
  throw new Problem(503, 'The tree is busy. Give it a moment and try again.')
}

export class Problem extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
