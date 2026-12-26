import { createCanvas } from '@napi-rs/canvas'
import { writeFileSync } from 'node:fs'
import { angle, model } from '../src/models/index.ts'
import { renderer, framing } from '../src/models/renderer.ts'
import { tile, tiles, tileAt, columns } from '../src/lib/atlas.ts'

// Use the same sculpted geometry for small ornaments, without baking a
// separate 3D mesh in the visitor's browser for every distant gift.
export function ornaments() {
  const sheet = createCanvas(columns * tile, Math.ceil(tiles.length / columns) * tile)
  const ctx = sheet.getContext('2d')
  const one = createCanvas(tile, tile)
  const paint = renderer(one.getContext('2d') as unknown as CanvasRenderingContext2D)
  for (const [i, { shape, finish }] of tiles.entries()) {
    const mesh = model(shape, finish)
    const view = angle(shape)
    paint(mesh, { ...view, zoom: framing(mesh, view.yaw, view.pitch, view.roll) })
    const { x, y } = tileAt(i)
    ctx.drawImage(one, x, y)
  }
  writeFileSync('public/ornaments.png', sheet.toBuffer('image/png'))
}
