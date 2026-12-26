import type { Device } from './devices.js'

// Positions in the 232 × 288 illustration. The postcard keeps these eight
// hand-placed gifts. The live tree fills the same canopy progressively.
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
export type Point = { x: number; y: number }
export type Hanging = Point & { device: Device; size: number; slot: number }
export const center = { x: 116, y: 144 }
const points: Point[] = [3, 5, 1, 2, 7, 0, 6, 4].map((i) => ({ x: hooks[i][0], y: hooks[i][1] }))
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(v, high))
export const spacing = (n: number) => Math.min(63, 149 / Math.sqrt(Math.max(n, 1)))

class Grid {
  private buckets = new Map<number, Point[]>()
  readonly step: number
  constructor(count: number) {
    this.step = spacing(count)
  }
  add(p: Point) {
    const key = Math.floor(p.x / this.step) * 65536 + Math.floor(p.y / this.step)
    const cell = this.buckets.get(key)
    if (cell) cell.push(p)
    else this.buckets.set(key, [p])
  }
  nearest(p: Point) {
    const cx = Math.floor(p.x / this.step),
      cy = Math.floor(p.y / this.step)
    let dist = 4 * this.step * this.step
    for (let x = cx - 2; x <= cx + 2; x++)
      for (let y = cy - 2; y <= cy + 2; y++) {
        const neighbors = this.buckets.get(x * 65536 + y)
        if (neighbors)
          for (const q of neighbors)
            if (p !== q) {
              dist = Math.min(dist, (q.x - p.x) ** 2 + (q.y - p.y) ** 2)
            }
      }
    return Math.sqrt(dist)
  }
}

// Best-candidate sampling fills gaps between branches without reshuffling
// previous ornaments. A spatial grid bounds the work per added gift.
let seed = 816079
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
let grid: Grid
function extend(count: number) {
  while (points.length < count) {
    if (!grid || (points.length & (points.length - 1)) === 0) {
      grid = new Grid(points.length)
      for (const p of points) grid.add(p)
    }
    let best = 0,
      choice = center
    for (let trial = 0; trial < 24; trial++) {
      const depth = Math.sqrt(0.012 + 0.988 * random())
      const u = 2 * random() - 1
      const p = { x: 116 + u * depth * 93, y: 38 + depth * (198 - 9 * u * u) }
      const dist = grid.nearest(p)
      if (dist > best) {
        best = dist
        choice = p
      }
    }
    grid.add(choice)
    points.push(choice)
  }
}

// Preserve assignments during live updates. If someone removes a gift, only
// the last occupied slot needs to move into the gap.
export function hang(devices: Device[], previous: Hanging[] = []): Hanging[] {
  const n = devices.length
  extend(n)
  const slots = new Map(previous.filter((g) => g.slot < n).map((g) => [g.device.id, g.slot]))
  const free = new Set(Array.from({ length: n }, (_, i) => i))
  const active = new Grid(n)
  for (let i = 0; i < n; i++) {
    free.delete(slots.get(devices[i].id) ?? -1)
    active.add(points[i])
  }
  const vacancies = [...free]
  const width = spacing(n)
  return devices.map((device) => {
    const slot = slots.get(device.id) ?? vacancies.pop()!
    const p = points[slot]
    return {
      ...p,
      device,
      slot,
      size:
        n <= 8 ? Math.min(width * 1.04, active.nearest(p) * 1.04) : Math.min(width, active.nearest(p) * 1.07),
    }
  })
}

export type Viewport = { width: number; height: number }
export type Camera = Point & { scale: number }
export function fit({ width, height }: Viewport) {
  return Math.min(width / 232, height / 288)
}
// Keep a close-up below the interaction limit even on a very wide display.
// A fixed pixel size would leave hundreds of gifts on a 4K screen.
export function detailSize(box: Viewport) {
  return Math.max(111, Math.sqrt((box.width * box.height) / 68))
}
export function constrain(view: Camera, box: Viewport, count: number): Camera {
  const scale = clamp(view.scale, fit(box), Math.max(fit(box) * 3, (1.6 * detailSize(box)) / spacing(count)))
  const bound = (v: number, mid: number, pixels: number) => {
    const space = Math.max(0, mid - pixels / (2 * scale))
    return clamp(v, mid - space, mid + space)
  }
  return { x: bound(view.x, 116, box.width), y: bound(view.y, 144, box.height), scale }
}
export function project(point: Point, view: Camera, box: Viewport): Point {
  return {
    x: box.width / 2 + (point.x - view.x) * view.scale,
    y: box.height / 2 + (point.y - view.y) * view.scale,
  }
}
export function unproject(point: Point, view: Camera, box: Viewport): Point {
  return {
    x: view.x + (point.x - box.width / 2) / view.scale,
    y: view.y + (point.y - box.height / 2) / view.scale,
  }
}
export function zoomAt(view: Camera, box: Viewport, n: number, factor: number, point: Point) {
  const target = unproject(point, view, box)
  const { scale } = constrain({ ...view, scale: view.scale * factor }, box, n)
  return constrain(
    {
      scale,
      x: target.x - (point.x - box.width / 2) / scale,
      y: target.y - (point.y - box.height / 2) / scale,
    },
    box,
    n,
  )
}
