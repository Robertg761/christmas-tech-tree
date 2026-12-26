/** Small, deterministic pixel brushes for the illustrated winter scene. */
import { createCanvas } from '@napi-rs/canvas'
import { writeFileSync } from 'node:fs'

export type Point = [number, number]
export const { sin, cos, PI, round, floor, abs, sqrt, min, max } = Math
export const clamp = (v: number, lo = 0, hi = 1) => max(lo, min(hi, v))
export function random(seed: number) {
  return (lo = 0, hi = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return lo + (hi - lo) * (seed / 4294967296)
  }
}

export function mix(a: string, b: string, f: number) {
  const c = parseInt(a.slice(1), 16),
    d = parseInt(b.slice(1), 16)
  const channel = (s: number) => round(((c >> s) & 255) * (1 - f) + ((d >> s) & 255) * f)
  return '#' + [channel(16), channel(8), channel(0)].map((x) => x.toString(16).padStart(2, '0')).join('')
}

export function brushes(w: number, h: number, seed: number) {
  const canvas = createCanvas(w, h)
  const ctx = canvas.getContext('2d')
  const rand = random(seed)
  const pick = <T>(list: T[]) => list[floor(rand() * list.length)]
  function rect(x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(round(x), round(y), round(width), round(height))
  }
  const dot = (x: number, y: number, color: string) => rect(x, y, 1, 1, color)
  function line(x: number, y: number, x1: number, y1: number, color: string, size = 1) {
    const count = max(1, round(max(abs(x1 - x), abs(y1 - y))))
    for (let i = 0; i <= count; i++)
      rect(x + ((x1 - x) * i) / count, y + ((y1 - y) * i) / count, size, size, color)
  }
  function oval(x: number, y: number, rx: number, ry: number, color: string) {
    for (let dy = -floor(ry); dy <= ry; dy++) {
      const dx = round(rx * sqrt(1 - (dy / (ry + 0.35)) ** 2))
      rect(x - dx, y + dy, dx * 2 + 1, 1, color)
    }
  }
  function poly(pts: Point[], color: string) {
    const ys = pts.map((p) => p[1])
    for (let y = floor(min(...ys)); y <= max(...ys); y++) {
      const intersections: number[] = []
      pts.forEach(([x0, y0], i) => {
        const [x1, y1] = pts[(i + 1) % pts.length]
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y))
          intersections.push(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0))
      })
      intersections.sort((a, b) => a - b)
      for (let i = 1; i < intersections.length; i += 2) {
        rect(
          round(intersections[i - 1]),
          y,
          round(intersections[i]) - round(intersections[i - 1]) + 1,
          1,
          color,
        )
      }
    }
  }
  function glow(x: number, y: number, r: number, color: string, power: number, aspect = 1) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.translate(x, y)
    ctx.scale(1, aspect)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, color)
    g.addColorStop(0.38, color + '68')
    g.addColorStop(1, color + '00')
    ctx.globalAlpha = power
    ctx.fillStyle = g
    ctx.fillRect(-r, -r, 2 * r, 2 * r)
    ctx.restore()
  }
  const save = (name: string) => writeFileSync('public/' + name + '.png', canvas.toBuffer('image/png'))
  return { canvas, ctx, rand, pick, w, h, rect, dot, line, oval, poly, glow, save }
}
export type Brushes = ReturnType<typeof brushes>
