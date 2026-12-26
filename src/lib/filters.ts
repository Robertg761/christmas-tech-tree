import { deviceTypes, finishes, type Device } from './devices'
import { configuration, fieldKey, modelName } from './identity'
import { profiles } from './tags'
import { words } from './products'

export type Filters = { q: string; kind: string }
export type GalleryPosition = Filters & {
  limit: number
  top: number
  focused?: string
}

const norm = (s: string) => words(s).replace(/(\d)\s+(gb|tb|mb|hz)\b/g, '$1$2')
// Each server revision replaces the affected record. Keep the normalized
// search text for unchanged gifts across keystrokes and live updates.
const index = new WeakMap<Device, string>()
function searchText(d: Device) {
  const cached = index.get(d)
  if (cached !== undefined) return cached
  const values = [
    d.name,
    d.author,
    deviceTypes[d.kind],
    finishes[d.finish][0],
    d.model ? modelName(d.model) : '',
    ...profiles(d.tags).flatMap((t) => [t.label, t.handle]),
    ...configuration(d).flatMap((s) => [
      s.label,
      fieldKey(s.label),
      s.value,
      fieldKey(s.label) === 'ram' ? 'memory' : '',
    ]),
  ]
  const result = norm(values.join(' '))
  index.set(d, result)
  return result
}
export function matches(devices: Device[], filters?: Filters) {
  if (!filters) return devices
  const { q, kind } = filters
  const tokens = norm(q).split(' ').filter(Boolean)
  return devices.filter((d) => {
    if (kind !== 'all' && d.kind !== kind) return false
    if (!tokens.length) return true
    const haystack = searchText(d)
    return tokens.every((token) => haystack.includes(token))
  })
}
