import type { Device } from './devices.js'

// A revision is assigned at commit, never by a visitor's clock.
export type Update = {
  devices: Device[]
  removed: string[]
  version: number
  more?: boolean
  reset?: boolean
}

export const newest = (a: Device, b: Device) => b.createdAt - a.createdAt || b.id.localeCompare(a.id)

export function applyUpdate(current: Device[], { devices, removed, reset }: Update) {
  if (reset) return [...devices].sort(newest)
  if (!removed.length && !devices.length) return current
  const byId = new Map(current.map((d) => [d.id, d]))
  for (const id of removed) byId.delete(id)
  for (const item of devices) {
    const previous = byId.get(item.id)
    if (!previous || previous.updatedAt < item.updatedAt) byId.set(item.id, item)
  }
  return Array.from(byId.values()).sort(newest)
}
