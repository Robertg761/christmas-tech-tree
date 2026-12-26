/**
 * Unit cubes share a small workspace while a model is being built.
 * Extract the exposed faces once, then rotate them without rebuilding the model.
 * Screen coordinates go right (+x), down (+y) and toward the viewer (+z).
 */
export type Vec = [number, number, number]
export type Face = { origin: Vec; u: number; v: number; color: number }
export type Mesh = {
  faces: Face[][]
  size: Vec
  center: Vec
  radius: number
  hinge?: {
    axis: 0 | 1
    rest: number
    leaves: [Mesh, Mesh]
  }
}
export const rgb = (hex: string) => Number.parseInt(hex.slice(1), 16)
export const tint = (color: number, to: number, weight: number) => {
  const channel = (s: number) => Math.round(((color >> s) & 255) * (1 - weight) + ((to >> s) & 255) * weight)
  return (channel(16) << 16) | (channel(8) << 8) | channel(0)
}
const side = 96
const padding = 20
const strides = [1, side, side * side]
const cells = new Uint32Array(side ** 3)
const index = (x: number, y: number, z: number) => x + side * (y + side * z)
const { min, max, round } = Math

export function sculpt(build: (pen: Pen) => void): Mesh {
  cells.fill(0)
  const minPos = [side, side, side]
  const maxPos = [0, 0, 0]
  // Allow negative coordinates for details that overhang the main case.
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    x = round(x) + padding
    y = round(y) + padding
    z = round(z) + padding
    w = round(w)
    h = round(h)
    d = round(d)
    for (let i = 0; i < 3; i++) {
      const start = [x, y, z][i]
      const end = start + [w, h, d][i]
      if (start < 1 || end > side - 1) throw Error('Voxel outside workspace')
      minPos[i] = min(minPos[i], start)
      maxPos[i] = max(maxPos[i], end)
    }
    for (let iz = z; iz < z + d; iz++)
      for (let iy = y; iy < y + h; iy++) {
        const p = index(x, iy, iz)
        cells.fill(color, p, p + w)
      }
  }
  function panel(x: number, y: number, z: number, w: number, h: number, d: number, r: number, c: number) {
    for (let i = 0; i < h; i++) {
      const dy = max(0, r - 0.5 - min(i, h - i - 1))
      const inset = round(r - Math.sqrt(r * r - dy * dy))
      box(x + inset, y + i, z, w - inset * 2, 1, d, c)
    }
  }
  function disc(x: number, y: number, z: number, r: number, depth: number, c: number) {
    for (let i = -r; i <= r; i++) {
      const span = Math.floor(Math.sqrt((r + 0.36) ** 2 - i * i))
      box(x - span, y + i, z, 2 * span + 1, 1, depth, c)
    }
  }
  const pixel = (x: number, y: number, z: number, c: number) => box(x, y, z, 1, 1, 1, c)
  build({ box, panel, disc, pixel })
  const size = maxPos.map((p, i) => p - minPos[i]) as Vec
  const center = minPos.map((p, i) => p + size[i] / 2)
  const faces: Face[][] = Array.from({ length: 6 }, () => [])
  let radius = 0
  // Join adjoining parallel faces of the same material into longer strips.
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3,
      v = (a + 2) % 3
    const delta = strides[a],
      step = strides[u]
    for (let normal = 0; normal <= 1; normal++) {
      const output = faces[a * 2 + normal]
      for (let s = minPos[a]; s < maxPos[a]; s++) {
        let prev = new Map<number, Face>()
        for (let j = minPos[v]; j < maxPos[v]; j++) {
          const row = new Map<number, Face>()
          const base = s * delta + j * strides[v]
          const exposed = (at: number) => (cells[at + (normal ? delta : -delta)] ? 0 : cells[at])
          for (let i = minPos[u]; i < maxPos[u];) {
            const color = exposed(base + i * step)
            if (!color) {
              i++
              continue
            }
            let end = i + 1
            while (end < maxPos[u] && exposed(base + end * step) === color) end++
            const last = prev.get(i)
            if (last && last.u === end - i && last.color === color) {
              last.v++
              row.set(i, last)
            } else {
              const origin: Vec = [0, 0, 0]
              origin[a] = s + normal - center[a]
              origin[u] = i - center[u]
              origin[v] = j - center[v]
              const face = { origin, u: end - i, v: 1, color }
              row.set(i, face)
              output.push(face)
            }
            i = end
          }
          prev = row
        }
      }
      for (const f of output) {
        const p = f.origin
        radius = max(radius, Math.hypot(p[a], max(-p[u], p[u] + f.u), max(-p[v], p[v] + f.v)))
      }
    }
  }
  return { faces, size, center: center.map((n) => n - padding) as Vec, radius }
}

type Pen = {
  box: (x: number, y: number, z: number, w: number, h: number, d: number, c: number) => void
  panel: (x: number, y: number, z: number, w: number, h: number, d: number, r: number, c: number) => void
  disc: (x: number, y: number, z: number, r: number, d: number, c: number) => void
  pixel: (x: number, y: number, z: number, c: number) => void
}
export type { Pen }
