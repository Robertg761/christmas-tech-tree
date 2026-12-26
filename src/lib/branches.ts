import type { Device } from './devices'
import { examples } from './examples'

// In the coordinate system of tree.png. The third number is the size of
// a square in which the model is projected.
export const hooks = [
  [98, 76, 39],
  [148, 99, 52],
  [66, 125, 42],
  [121, 141, 48],
  [175, 158, 45],
  [95, 187, 50],
  [48, 205, 46],
  [151, 213, 56],
]
export const pageSize = hooks.length

export function branches(items: Device[], page: number) {
  const slice = items.slice(pageSize * page, pageSize * (page + 1))
  const open = pageSize - slice.length
  if (page || !open) return slice
  return [...slice, ...examples.filter((d) => !slice.some((s) => s.kind === d.kind)).slice(0, open)]
}
