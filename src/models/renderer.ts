import type { Mesh, Vec } from './voxel'

const { cos, sin, min, max, ceil, floor, abs } = Math
export type View = { yaw: number; pitch: number; roll: number; zoom: number }

function rotate(yaw: number, pitch: number, roll: number): Vec[] {
  const s = sin(yaw),
    c = cos(yaw),
    v = sin(pitch),
    w = cos(pitch),
    t = sin(roll),
    r = cos(roll)
  return [
    [c * r + s * v * t, c * t - s * v * r, -s * w],
    [-w * t, w * r, -v],
    [s * r - c * v * t, s * t + c * v * r, c * w],
  ]
}

// Directional key, cool ambient fill and a soft edge light on the far side.
function shade(rgb: number, light: number) {
  const cast = max(0, 1 - light)
  const r = min(255, (rgb >> 16) * light + 6 * cast)
  const g = min(255, ((rgb >> 8) & 255) * light + 12 * cast)
  const b = min(255, (rgb & 255) * light + 36 * cast)
  return 0xff000000 | (b << 16) | (g << 8) | r
}

/** Orthographic software rasterizer. Deliberately render at sprite resolution.
 * A z-buffer keeps overlapping buttons, keycaps and straps correct at any angle,
 * including on browsers that have WebGL disabled. */
export function renderer(ctx: CanvasRenderingContext2D) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height
  const image = ctx.createImageData(w, h)
  const pixels = new Uint32Array(image.data.buffer)
  const depth = new Float32Array(w * h)
  return function draw(mesh: Mesh, view: View) {
    const axes = rotate(view.yaw, view.pitch, view.roll)
    const scale = ((min(w, h) * 0.46) / mesh.radius) * view.zoom
    const scaleX = axes.map((axis) => axis[0] * scale)
    const scaleY = axes.map((axis) => axis[1] * scale)
    depth.fill(-Infinity)
    pixels.fill(0)
    for (let k = 0; k < 6; k++) {
      const a = k >> 1,
        u = (a + 1) % 3,
        v = (a + 2) % 3
      const sign = k % 2 ? 1 : -1
      const [nx, ny, nz] = axes[a]
      if (sign * nz < 0.00001) continue
      const key = max(0, (-nx * 0.37 - ny * 0.7 + nz * 0.77) * sign)
      const light = 0.61 + 0.53 * key + 0.11 * max(0, nx * sign) * (1 - nz * sign)
      const ux = scaleX[u],
        uy = scaleY[u],
        vx = scaleX[v],
        vy = scaleY[v]
      const det = ux * vy - uy * vx
      const du = vy / det,
        dv = -uy / det
      const eu = -vx / det,
        ev = ux / det
      for (const face of mesh.faces[k]) {
        const [x, y, z] = face.origin
        const ox = w / 2 - 0.5 + x * scaleX[0] + y * scaleX[1] + z * scaleX[2]
        const oy = h / 2 - 0.5 + x * scaleY[0] + y * scaleY[1] + z * scaleY[2]
        const oz = x * axes[0][2] + y * axes[1][2] + z * axes[2][2]
        const p = face.u,
          q = face.v
        const left = max(0, ceil(ox + min(0, ux * p) + min(0, vx * q) - 0.0001))
        const right = min(w - 1, floor(ox + max(0, ux * p) + max(0, vx * q) + 0.0001))
        const top = max(0, ceil(oy + min(0, uy * p) + min(0, vy * q) - 0.0001))
        const bottom = min(h - 1, floor(oy + max(0, uy * p) + max(0, vy * q) + 0.0001))
        const color = shade(face.color, light)
        for (let j = top; j <= bottom; j++) {
          let s = (left - ox) * du + (j - oy) * eu
          let t = (left - ox) * dv + (j - oy) * ev
          let i = j * w + left
          for (let px = left; px <= right; px++, i++, s += du, t += dv) {
            if (s < -0.0001 || t < -0.0001 || s > p + 0.0001 || t > q + 0.0001) continue
            const d = oz + s * axes[u][2] + t * axes[v][2]
            if (d >= depth[i]) {
              pixels[i] = color
              depth[i] = d
            }
          }
        }
      }
    }
    // One-pixel ink contour for legibility among the tree lights.
    const radius = max(1, floor(min(w, h) / 128))
    for (let i = w; i < pixels.length - w; i++)
      if (!pixels[i]) {
        for (let j = 1; j <= radius; j++) {
          if (
            depth[i - j] > -Infinity ||
            depth[i + j] > -Infinity ||
            depth[i - j * w] > -Infinity ||
            depth[i + j * w] > -Infinity
          ) {
            pixels[i] = 0xff281309
            break
          }
        }
      }
    ctx.putImageData(image, 0, 0)
  }
}
export function framing(mesh: Mesh, yaw: number, pitch: number, roll = 0) {
  const axes = rotate(yaw, pitch, roll)
  const len = (axis: number) => axes.reduce((sum, p, i) => sum + abs(p[axis]) * mesh.size[i], 0)
  return min(1.5, (mesh.radius * 2) / max(len(0), len(1)))
}
