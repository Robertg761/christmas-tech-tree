import { finishKeys, kinds } from './devices.js'
import { productIds, type Shape } from './products.js'

export const tile = 42
export const shapes: Shape[] = [...kinds, ...productIds]
export const columns = 42
export const tiles = shapes.flatMap((shape) => finishKeys.map((finish) => ({ shape, finish })))
export function tileAt(index: number) {
  return { x: (index % columns) * tile, y: Math.floor(index / columns) * tile }
}
