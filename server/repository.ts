import { createHmac } from 'node:crypto'
import type { Device, GiftInput } from '../src/lib/devices.js'
import type { Update } from '../src/lib/updates.js'
import { modify, Problem, type Store, type Tree } from './store.js'
import { historyFor, recordGift, snapshotMetrics, type Metrics } from './metrics.js'

export type Change = { version: number; id: string; device: Device | null }
export type Command = {
  method: 'POST' | 'PUT' | 'DELETE'
  id: string
  owner: string
  ip: string
  details: GiftInput | null
  updatedAt: unknown
}
export type Saved = { device: Device; version: number } | { removed: string; version: number }
export type Subscription = { read: (after: number) => Promise<Change[]>; close: () => void }

export interface Repository {
  metrics: Metrics
  changes(after: number, limit: number): Promise<Change[]>
  write(input: Command): Promise<Saved>
  subscribe(changed: () => void, failed: () => void): Promise<Subscription>
}

export const windowMs = 600_000
export const pageSize = 96
export const addressKey = (ip: string, salt: string) =>
  createHmac('sha256', salt).update(ip).digest('hex').slice(0, 24)

export function decide(
  command: Command,
  current: Device | undefined,
  recent: number,
  fromAddress: number,
  now: number,
) {
  const { method, details, owner, id, updatedAt } = command
  if (method === 'POST') {
    if (current) {
      if (current.owner === owner) return current
      throw new Problem(409, 'Please reopen the form to get a new device ID.')
    }
    if (recent >= 15)
      throw new Problem(429, 'You’ve added 15 devices. Wait a few minutes before sharing another.')
  } else {
    if (!current) throw new Problem(404, 'This device has been removed.')
    if (current.owner !== owner)
      throw new Problem(403, 'Only the person who added this device can change it.')
    if (updatedAt !== current.updatedAt)
      throw new Problem(409, 'This device changed. Refresh the tree before saving again.')
  }
  if (fromAddress >= 70)
    throw new Problem(429, 'A lot of changes came in at once. Please try again in a few minutes.')
  if (method === 'DELETE') return null
  const result: Device = {
    ...details!,
    id,
    owner,
    createdAt: current?.createdAt ?? now,
    updatedAt: current ? Math.max(current.updatedAt + 1, now) : now,
  }
  return result
}

export function batch(rows: Change[], after: number): Update {
  const devices: Device[] = []
  const removed: string[] = []
  for (const row of rows) {
    if (row.device) devices.push(row.device)
    else if (after) removed.push(row.id)
  }
  return { devices, removed, version: rows.at(-1)?.version ?? after }
}

// Local Vite sessions and isolated preview deployments use the original snapshot
// store. Public commits use the row-based implementation in postgres.ts.
function history(tree: Tree) {
  return (tree.revisions ??= Object.fromEntries(tree.devices.map((d, i) => [d.id, tree.devices.length - i])))
}
export function snapshotRepository(store: Store): Repository {
  const watchers = new Set<() => void>()
  async function changes(after: number, limit = Infinity) {
    const { tree } = await store.read()
    const devices = new Map(tree.devices.map((item) => [item.id, item]))
    return Object.entries(history(tree))
      .filter(([, v]) => v > after)
      .sort((a, b) => a[1] - b[1])
      .slice(0, limit)
      .map(([id, version]) => ({ id, version, device: devices.get(id) ?? null }))
  }
  return {
    changes,
    metrics: snapshotMetrics(store),
    async write(command) {
      const saved = await modify<Saved>(store, (tree) => {
        const { id, owner, ip } = command
        const revisions = history(tree)
        const current = tree.devices.find((d) => d.id === id)
        const now = Date.now()
        const key = addressKey(ip, tree.salt)
        const activity = tree.activity.filter((e) => e.time > now - windowMs)
        const recent = tree.devices.filter((d) => d.owner === owner && now - d.createdAt < windowMs).length
        const device = decide(command, current, recent, activity.filter((e) => e.key === key).length, now)
        if (device && device === current) return { device, version: revisions[id] }
        historyFor(tree)
        if (command.method === 'POST') recordGift(tree, owner, now)
        tree.activity = [...activity, { key, time: now }]
        const version = Object.values(revisions).reduce((a, b) => Math.max(a, b), 0) + 1
        revisions[id] = version
        tree.devices = tree.devices.filter((d) => d.id !== id)
        if (device) tree.devices.unshift(device)
        return device ? { device, version } : { removed: id, version }
      })
      for (const notify of watchers) notify()
      return saved
    },
    async subscribe(changed) {
      watchers.add(changed)
      return {
        read: changes,
        close: () => {
          watchers.delete(changed)
        },
      }
    },
  }
}
