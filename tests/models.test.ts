import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas } from '@napi-rs/canvas'
import { kinds, detectKind, suggestFinish } from '../src/lib/devices'
import { model, angle } from '../src/models'
import { renderer } from '../src/models/renderer'

test('all models have solid, distinct projected views at different angles', () => {
  const canvas = createCanvas(128, 128)
  const ctx = canvas.getContext('2d')
  const draw = renderer(ctx as unknown as CanvasRenderingContext2D)
  for (const kind of kinds) {
    const mesh = model(kind, 'ice')
    const view = angle(kind)
    let last: Uint8ClampedArray | undefined
    for (const yaw of [view.yaw, Math.PI / 2, Math.PI, -Math.PI * 0.35]) {
      draw(mesh, { ...view, yaw, zoom: 1 })
      const { data } = ctx.getImageData(0, 0, 128, 128)
      assert(
        data.filter((v, i) => i % 4 === 3 && v === 255).length > 130,
        kind + ' should have a visible silhouette',
      )
      if (last) assert.notDeepEqual(last, data, kind + ' should rotate')
      last = data
    }
  }
})
test('the suggested 3D model follows the device name', () => {
  for (const [name, kind] of [
    ['Wireless keyboard', 'keyboard'],
    ['Sony WH-1000XM5', 'headphones'],
    ['iPhone', 'phone'],
    ['PS5 controller', 'controller'],
    ['Xbox Series S', 'console'],
    ['Nintendo Switch 2', 'handheld'],
    ['AirPods Max', 'headphones'],
    ['AirPods Pro', 'earbuds'],
    ['RTX 5080', 'gpu'],
    ['Steam Deck', 'handheld'],
    ['Apple Watch', 'watch'],
    ['MacBook Pro', 'laptop'],
    ['Echo Dot', 'speaker'],
    ['Galaxy Tab S11', 'tablet'],
    ['Xbox wireless headset', 'headphones'],
    ['Gaming PC with RTX 5080', 'desktop'],
    ['Mac mini M4', 'minipc'],
    ['AMD Ryzen 7 9800X3D', 'cpu'],
    ['2 TB Samsung 990 PRO', 'ssd'],
    ['32GB DDR5 kit', 'ram'],
    ['Bambu Lab A1 mini', 'printer'],
    ['Nintendo Switch Pro controller', 'controller'],
  ])
    assert.equal(detectKind(name), kind, name)
})

test('a named finish takes precedence over the suggested device color', () => {
  assert.equal(suggestFinish('Rose gold iPad', 'tablet'), 'pink')
  assert.equal(suggestFinish('Steam Deck OLED', 'handheld'), 'graphite')
  assert.equal(suggestFinish('Nintendo Switch', 'handheld'), 'ice')
  assert.equal(suggestFinish('Nintendo Switch 2', 'handheld'), 'graphite')
  assert.equal(suggestFinish('White Nintendo Switch', 'handheld'), 'pearl')
  assert.equal(suggestFinish('Redmi Note 14', 'phone'), 'blue')
  assert.equal(suggestFinish('Midnight Macbook Air', 'laptop'), 'graphite')
})
