import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas } from '@napi-rs/canvas'
import { productIds, products, matchProduct, type ProductId } from '../src/lib/products'
import { detectKind, kinds, suggestFinish, type Device } from '../src/lib/devices'
import { configuration, formFactor, shapeOf, summarySpecs, matchedLabel } from '../src/lib/identity'
import { matches } from '../src/lib/filters'
import { parseTag, profiles } from '../src/lib/tags'
import { model, angle } from '../src/models'
import { foldables } from '../src/models/phones'
import { renderer } from '../src/models/renderer'

function card(overrides: Partial<Device> = {}): Device {
  return {
    id: 'example',
    owner: 'visitor',
    kind: 'laptop',
    name: 'MacBook Air',
    author: 'Luna',
    finish: 'silver',
    specs: [],
    note: '',
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  }
}

test('every catalog item matches its name, rotates and has a distinct silver rendering', () => {
  const canvas = createCanvas(120, 120)
  const ctx = canvas.getContext('2d')
  const draw = renderer(ctx as unknown as CanvasRenderingContext2D)
  const frames = new Set<string>()
  assert(productIds.length >= 100)
  for (const key of productIds) {
    const { name, kind } = products[key]
    assert(!new Set<string>(kinds).has(key), 'product IDs cannot collide with categories')
    assert.equal(matchProduct(name), key)
    assert.equal(matchProduct('My ' + name + ' (silver)'), key, key)
    assert.equal(detectKind(name), kind)
    const mesh = model(key, 'silver')
    const view = angle(key)
    draw(mesh, { ...view, zoom: 1 })
    const frame = canvas.toDataURL()
    assert(!frames.has(frame), 'duplicate ornament ' + key)
    frames.add(frame)
    const { data } = ctx.getImageData(0, 0, 120, 120)
    assert(data.filter((v, i) => i % 4 === 3 && v > 0).length > 350, key)
    draw(mesh, { ...view, yaw: view.yaw + 1.5, zoom: 1 })
    assert(canvas.toDataURL() !== frame, 'rotate ' + key)
  }
})
test('each hinged model retains a visible exterior throughout its movement', () => {
  const canvas = createCanvas(120, 120)
  const ctx = canvas.getContext('2d')
  const draw = renderer(ctx as unknown as CanvasRenderingContext2D)
  for (const key of foldables) {
    const mesh = model(key, 'graphite')
    const frames = new Set<string>()
    for (const fold of [0, 0.33, 0.5, 0.75, 1]) {
      draw(mesh, { ...angle(key), zoom: 1, fold })
      const { data } = ctx.getImageData(0, 0, 120, 120)
      assert(data.filter((v, i) => i % 4 === 3 && v > 0).length > 400, key + ' at ' + fold)
      frames.add(canvas.toDataURL())
    }
    assert.equal(frames.size, 5, key)
  }
})
test('recognize specific devices, accessories and model names entered as custom specs', () => {
  const pairs: [string, ProductId][] = [
    ['APPLE iPhone-Duo 512 GB Night Sky', 'duo'],
    ['iPhoneDuo', 'duo'],
    ['Mac Book Air 15″ M5', 'mbAir'],
    ['M4 Macbook Pro 16" 48 GB', 'mbPro'],
    ['MBA M2', 'mbAir'],
    ['MBP', 'mbPro'],
    ['Galaxy Z Fold 8', 'galaxyFold'],
    ['Surface Duo 2', 'surfaceDuo'],
    ['Galaxy S26 Ultra', 'sUltra'],
    ['iPhone 16 Pro Max', 'iMax'],
    ['iPad Pro 13 inch', 'ipadPro'],
    ['Nintendo Switch 2 Pro Controller', 'proPad'],
    ['Xbox Series X controller', 'xboxPad'],
    ['PS5 controller', 'dualsense'],
    ['ROG Xbox Ally X', 'ally'],
    ['Pixel 10 Pro Fold', 'pixelFold'],
    ['Apple Magic Keyboard for iPad Pro', 'magicKeys'],
    ['Steam Deck OLED 1TB', 'deckOled'],
    ['Stream Deck Mini', 'streamDeck'],
    ['RTX 5080', 'rtx'],
    ['Sony WH-1000XM5', 'sonyXM'],
    ['Apple Watch Ultra 3', 'watchUltra'],
  ]
  for (const [name, key] of pairs) assert.equal(matchProduct(name), key, name)
  assert.equal(matchedLabel('sonyXM', 'Sony WH-1000XM5'), 'Sony WH-1000X')
  assert.equal(matchedLabel('iBase', 'iPhone 16'), 'iPhone')
  assert.equal(matchProduct('iPhone', [{ label: 'Model', value: 'Duo' }]), 'duo')
  assert.equal(matchProduct('Favorite laptop', [{ label: 'Model', value: 'MacBook Air M4' }]), 'mbAir')
  assert.equal(suggestFinish('iPhone Duo Night Sky', 'phone'), 'graphite')
  assert.equal(suggestFinish('iPhone Duo Star White', 'phone'), 'pearl')
  assert.equal(shapeOf(card({ model: 'mbPro', name: 'New computer' })), 'mbPro')
  assert.equal(shapeOf(card({ model: 'laptop' })), 'laptop')
  assert.equal(shapeOf(card({ name: 'New indie laptop' })), 'laptop')
  assert.equal(detectKind('iPhone 17 case'), 'other')
  assert.equal(detectKind('Razer Blade 16 RTX 5090'), 'laptop')
  assert.equal(detectKind('Galaxy Watch Ultra'), 'watch')
  assert.equal(detectKind('Unlisted concept phone'), 'phone')
  assert.equal(detectKind('Something else'), undefined)
})
test('physical attributes change geometry, internal configuration changes the preview only', () => {
  const air = card()
  const pro = card({ name: 'MacBook Pro', specs: [{ label: 'Display', value: '16-inch' }] })
  assert.equal(shapeOf(air), 'mbAir')
  assert.equal(shapeOf(pro), 'mbPro')
  assert.equal(formFactor(pro, 'mbPro'), 'large')
  assert.equal(formFactor(card({ name: 'MacBook Air 15″' }), 'mbAir'), 'large')
  assert.equal(formFactor(card({ name: 'MacBook Pro 16 GB RAM' }), 'mbPro'), '')
  assert.notDeepEqual(model('mbPro', 'silver').size, model('mbPro', 'silver', 'large').size)
  assert.notDeepEqual(model('mbAir', 'silver').size, model('mbPro', 'silver').size)
  const common = [
    { label: 'Storage', value: '512 GB' },
    { label: 'Chip', value: 'M4' },
    { label: 'GPU', value: '10-core' },
    { label: 'Display', value: '13.6 inch' },
    { label: 'Keyboard', value: 'US' },
  ]
  const a = card({ specs: [...common, { label: 'Memory', value: '16 GB' }] })
  const b = card({ specs: [...common, { label: 'Unified Memory', value: '32 GB' }] })
  const look = (d: Device) => model(shapeOf(d), d.finish, formFactor(d, shapeOf(d)))
  assert.equal(look(a), look(b))
  assert.equal(summarySpecs(a, [a, b])[0].value, '16 GB')
  assert.equal(summarySpecs(b, [a, b])[0].value, '32 GB')
  const c = card({ specs: [...common, { label: 'Layout', value: 'UK' }] })
  const d = card({ specs: [...common, { label: 'Layout', value: 'JIS' }] })
  assert.equal(summarySpecs(c, [c, d])[0].value, 'UK')
  assert.deepEqual(configuration(air), [])
  const inline = card({ name: 'MacBook Air M4 32GB RAM 1TB SSD' })
  assert.deepEqual(
    summarySpecs(inline).map((s) => s.value),
    ['32 GB', 'M4', '1 TB'],
  )
  assert.deepEqual(
    configuration(card({ name: 'MacBook Air 32GB RAM', specs: [{ label: 'Memory', value: '16 GB' }] })),
    [{ label: 'Memory', value: '16 GB' }],
  )
})
test('search matches specific models, RAM and optional handles', () => {
  const a = card({
    name: 'Desk buddy',
    model: 'mbAir',
    tags: { x: 'noel_2', github: 'frost-dev' },
    specs: [{ label: 'Unified memory', value: '32 GB' }],
  })
  const b = card({ author: 'Noah', specs: [{ label: 'RAM', value: '16 GB' }] })
  for (const q of ['MacBook Air 32GB', '@noel_2', 'github frost-dev', '32 GB RAM', '32gb memory'])
    assert.deepEqual(matches([a, b], { kind: 'all', q }), [a], q)
  assert.deepEqual(matches([a, b], { kind: 'phone', q: '32GB RAM' }), [])
})
test('tags accept handles or recognized profile URLs and store only the handle', () => {
  assert.equal(parseTag('x', ' https://twitter.com/noel_2?s=21 '), 'noel_2')
  assert.equal(parseTag('github', '@frost-dev'), 'frost-dev')
  assert.equal(parseTag('github', 'github.com/Noel/'), 'Noel')
  assert.equal(parseTag('github', 'https://evil.test/github.com/name'), null)
  assert.equal(parseTag('x', 'this_is_too_long_for_x'), null)
  assert.equal(parseTag('github', 'user/repo'), null)
  assert.deepEqual(
    profiles({ x: 'noel_2', github: 'frost-dev' }).map((p) => p.url),
    ['https://x.com/noel_2', 'https://github.com/frost-dev'],
  )
  assert.deepEqual(profiles(), [])
})
