import { deviceTypes, type Device } from './devices'

export type Filters = { q: string; kind: string }
export type GalleryPosition = Filters & {
  limit: number
  top: number
  focused?: string
}

export function matches(devices: Device[], filters?: Filters) {
  if (!filters) return devices
  const { q, kind } = filters
  const needle = q.trim().toLowerCase()
  return devices.filter(
    (d) =>
      (kind === 'all' || d.kind === kind) &&
      (!needle ||
        [d.name, d.author, deviceTypes[d.kind], ...d.specs.flatMap((s) => [s.label, s.value])]
          .join(' ')
          .toLowerCase()
          .includes(needle)),
  )
}
