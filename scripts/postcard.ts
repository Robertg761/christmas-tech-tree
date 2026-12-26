import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas'
import { shapeOf, formFactor } from '../src/lib/identity'
import { angle, model } from '../src/models'
import { renderer, framing } from '../src/models/renderer'
import { hooks } from '../src/lib/branches'
import { examples } from '../src/lib/examples'
import { brushes } from './pixels.ts'
import { sparkle } from './festive.ts'

// Reuse the actual scene and renderer to make a public sharing image. This
// always uses the example set, so a build never needs to read visitor data.
export async function postcard() {
  GlobalFonts.registerFromPath(
    'node_modules/@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2',
    'Jersey',
  )
  const b = brushes(1200, 630, 612)
  const { ctx, save } = b
  ctx.imageSmoothingEnabled = false
  const image = (name: string) => loadImage('public/' + name + '.png')
  ctx.drawImage(await image('valley'), 0, 0, 1200, 630)
  ctx.drawImage(await image('moon'), 1001, 47, 170, 170)
  ctx.drawImage(await image('tree'), 601, 2, 464, 576)
  ctx.drawImage(await image('star'), 761, -12, 144, 144)
  examples.forEach((device, i) => {
    const [x, y, w] = hooks[i]
    const shape = shapeOf(device)
    const mesh = model(shape, device.finish, formFactor(device, shape))
    const v = angle(shape)
    const c = createCanvas(72, 72)
    renderer(c.getContext('2d') as unknown as CanvasRenderingContext2D)(mesh, {
      ...v,
      zoom: framing(mesh, v.yaw, v.pitch, v.roll),
    })
    ctx.save()
    ctx.shadowColor = '#030e25'
    ctx.shadowBlur = 8
    ctx.shadowOffsetY = 5
    ctx.drawImage(c, 601 + x * 2 - w, 2 + y * 2 - w, w * 2, w * 2)
    ctx.restore()
  })
  ctx.drawImage(await image('gift'), 78, 90, 55, 55)
  ctx.font = '48px Jersey'
  ctx.fillStyle = '#fffcee'
  ctx.fillText('Unboxed', 140, 130)
  ctx.font = '142px Jersey'
  const letters = (text: string, y: number, colors: string[]) => {
    for (const [i, color] of colors.entries()) {
      ctx.fillStyle = color
      ctx.fillText(text, 82, y + 13 - i * 4)
    }
  }
  letters('Christmas', 259, ['#0a1740', '#698abd', '#b7d6fc', '#fffbee'])
  letters('Tech Tree', 370, ['#0a1740', '#c66828', '#ffab33', '#ffdb58'])
  for (const [x, y, r] of [
    [566, 166, 10],
    [593, 190, 4],
    [57, 294, 6],
    [514, 408, 5],
  ])
    sparkle(b, x, y, r, '#ffdc63')
  save('postcard')
  const icon = brushes(180, 180, 1)
  icon.ctx.imageSmoothingEnabled = false
  icon.rect(0, 0, 180, 180, '#101e3f')
  icon.ctx.drawImage(await image('gift'), 10, 10, 160, 160)
  icon.save('touch-icon')
}
