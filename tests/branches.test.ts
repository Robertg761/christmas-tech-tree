import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hang, project, unproject, zoomAt, constrain, fit, center } from '../src/lib/branches'
import { applyUpdate } from '../src/lib/updates'
import type { Device } from '../src/lib/devices'

const gift = (number: number): Device => ({
  id: String(number),
  owner: 'person-' + number,
  kind: 'laptop',
  author: 'Sam',
  name: 'Air',
  specs: [],
  note: '',
  finish: 'silver',
  createdAt: number,
  updatedAt: number,
})

test('10,000 unique hooks in the canopy, unchanged by new posts and edits', () => {
  const devices = Array.from({ length: 10000 }, (_, n) => gift(10000 - n))
  const initial = hang(devices)
  assert.equal(new Set(initial.map((g) => g.x + ',' + g.y)).size, devices.length)
  assert(initial.every((p) => p.x > 20 && p.x < 212 && p.y >= 44 && p.y <= 237 && p.size > 0))
  const changed = { ...devices[0], updatedAt: 11000, name: 'A different name' }
  const update = applyUpdate(devices, { version: 10002, devices: [changed, gift(10001)], removed: [] })
  const withMore = hang(update, initial)
  assert.equal(withMore[1].device.name, 'A different name')
  assert(withMore.slice(1).every((p, i) => p.x === initial[i].x && p.y === initial[i].y))
  const withGap = hang(
    update.filter((d) => d.id !== '1'),
    withMore,
  )
  assert.equal(new Set(withGap.map((g) => g.slot)).size, devices.length)
  assert.equal(withGap.filter((g, i) => g.slot !== withMore[i].slot).length, 1)
})

test('zoom keeps a gift under the cursor and clamps to the map on desktop and phone', () => {
  for (const box of [
    { width: 390, height: 780 },
    { width: 1366, height: 690 },
  ]) {
    const camera = { ...center, scale: 13 }
    const cursor = { x: box.width * 0.38, y: box.height * 0.64 }
    const point = unproject(cursor, camera, box)
    const next = zoomAt(camera, box, 4000, 2, cursor)
    const moved = project(point, next, box)
    assert(Math.hypot(cursor.x - moved.x, cursor.y - moved.y) < 0.00001)
    const home = constrain({ x: 1000, y: -10, scale: 0.1 }, box, 4000)
    assert.equal(home.scale, fit(box))
    assert(Math.hypot(home.x - center.x, home.y - center.y) < 0.00001)
  }
})

test('a delayed older event cannot overwrite an edit or duplicate an optimistic save', () => {
  const a = gift(1)
  const edit = { ...a, name: 'MacBook Pro', updatedAt: 5 }
  const after = applyUpdate([edit], { devices: [a, gift(2), gift(2)], removed: [], version: 4 })
  assert.deepEqual(after, [gift(2), edit])
  assert.deepEqual(applyUpdate(after, { devices: [], removed: [a.id], version: 6 }), [gift(2)])
  assert.deepEqual(applyUpdate(after, { devices: [], removed: [], version: 8, reset: true }), [])
})
