import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { handle } from '../server/tree.ts'
import { emptyTree, modify, type Tree } from '../server/store.ts'
import { fileStore } from '../server/local.ts'
import { snapshotRepository } from '../server/repository.ts'
import { validate } from '../server/validate.ts'

const sample = { name: 'Handheld', kind: 'handheld', finish: 'ice', author: ' Sam ' }

async function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'tech-tree-'))
  const store = snapshotRepository(fileStore(dir))
  const server = createServer((req, res) => void handle(req, res, store)).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert(address && typeof address === 'object')
  const url = 'http://127.0.0.1:' + address.port + '/api/tree'
  async function visit() {
    const response = await fetch(url)
    const raw = response.headers.get('set-cookie')
    assert.match(raw || '', /HttpOnly; SameSite=Lax/)
    const cookie = raw!.split(';')[0]
    const { me } = await response.json()
    assert.notEqual(cookie.split('=')[1], me)
    return {
      cookie,
      me,
      call: (method: string, body?: object, headers?: Record<string, string>) =>
        fetch(url, {
          method,
          body: body ? JSON.stringify(body) : undefined,
          headers: { 'content-type': 'application/json', cookie, ...headers },
        }),
    }
  }
  return {
    url,
    visit,
    close: () => {
      server.close()
      server.closeAllConnections()
      rmSync(dir, { recursive: true, force: true })
    },
  }
}

test('one tree with two independent owners, private credentials and durable edits', async (t) => {
  const app = await setup()
  t.after(app.close)
  const a = await app.visit(),
    b = await app.visit()
  assert.notEqual(a.me, b.me)
  const id = randomUUID()
  const device = { ...sample, specs: [{ label: 'Display', value: 'OLED' }], owner: b.me }
  const response = await a.call('POST', { id, device })
  assert.equal(response.status, 201)
  const saved = (await response.json()).device
  assert.equal(saved.owner, a.me)
  assert.equal(saved.author, 'Sam')
  assert.equal(saved.specs[0].value, 'OLED')
  const repeat = await a.call('POST', { id, device })
  assert.equal((await repeat.json()).device.id, id)
  const tree = await b.call('GET')
  assert.match(tree.headers.get('cache-control')!, /no-store/)
  const text = await tree.text()
  assert(!text.includes('activity') && !text.includes('salt') && !text.includes(a.cookie.split('=')[1]))
  assert.deepEqual(JSON.parse(text).devices, [saved])
  const change = { id, updatedAt: saved.updatedAt, device: { ...sample, name: 'My handheld' } }
  assert.equal((await b.call('DELETE', change)).status, 403)
  assert.equal((await b.call('PUT', change)).status, 403)
  assert.equal((await b.call('POST', change)).status, 409)
  assert.equal((await a.call('PUT', change)).status, 200)
  assert.equal((await a.call('PUT', change)).status, 409)
  const current = (await (await b.call('GET')).json()).devices[0]
  assert.equal(current.name, 'My handheld')
  assert.equal((await a.call('DELETE', current)).status, 200)
  assert.deepEqual((await (await b.call('GET')).json()).devices, [])
})

test('require a same-origin JSON submission and enforce input limits', async (t) => {
  const app = await setup()
  t.after(app.close)
  const a = await app.visit()
  assert.equal((await fetch(app.url, { method: 'POST' })).status, 401)
  assert.equal(
    (await a.call('POST', { device: sample }, { origin: 'https://third-party.example' })).status,
    403,
  )
  assert.equal((await a.call('POST', { device: sample }, { 'content-type': 'text/plain' })).status, 415)
  assert.equal((await a.call('POST', { device: { ...sample, name: 'x'.repeat(34000) } })).status, 413)
  assert.equal((await a.call('OPTIONS')).status, 405)
  assert.equal((await a.call('POST', { device: { ...sample, kind: 'constructor' } })).status, 400)
  assert.equal((await a.call('POST', { device: { ...sample, finish: '__proto__' } })).status, 400)
  assert.equal((await a.call('POST', { device: { ...sample, name: '  ' } })).status, 400)
  assert.equal((await a.call('POST', { device: { ...sample, name: '\u200b' } })).status, 400)
  assert.equal(
    (await a.call('POST', { device: { ...sample, specs: Array(33).fill({ label: 'a', value: 'b' }) } }))
      .status,
    400,
  )
  assert.equal(
    (await a.call('POST', { device: { ...sample, specs: [{ label: 'a', value: '' }] } })).status,
    400,
  )
  assert.equal(validate({ name: '雪のギフト', kind: 'other', finish: 'gold' }).author, 'Anonymous')
})

test('a stale storage version is retried without losing another writer’s post', async () => {
  let saved: Tree = emptyTree(),
    version = 0,
    retries = 0
  const store = {
    async read() {
      return { tree: structuredClone(saved), version: String(version) }
    },
    async commit(tree: Tree, seen: string | null) {
      if (seen !== String(version)) {
        retries++
        return false
      }
      saved = tree
      version++
      return true
    },
  }
  await Promise.all(
    ['a', 'b', 'c', 'd'].map((key) => modify(store, (tree) => tree.activity.push({ time: 0, key }))),
  )
  assert(retries > 0)
  assert.deepEqual(saved.activity.map((a) => a.key).sort(), ['a', 'b', 'c', 'd'])
})

test('a burst of posts is throttled for the author, other people can still share', async (t) => {
  const app = await setup()
  t.after(app.close)
  const a = await app.visit(),
    b = await app.visit()
  for (let i = 0; i < 15; i++) assert.equal((await a.call('POST', { device: sample })).status, 201)
  assert.equal((await a.call('POST', { device: sample })).status, 429)
  assert.equal((await b.call('POST', { device: sample })).status, 201)
})

test('profiles and manual models are validated, shared between visitors and removable', async (t) => {
  const app = await setup()
  t.after(app.close)
  const owner = await app.visit(),
    other = await app.visit()
  const a = {
    ...sample,
    name: 'My little phone',
    kind: 'phone',
    model: 'duo',
    tags: { x: '@example_dev', github: 'https://github.com/example-name/' },
  }
  const response = await owner.call('POST', { device: a })
  assert.equal(response.status, 201)
  const { device } = await response.json()
  assert.deepEqual(device.tags, { x: 'example_dev', github: 'example-name' })
  const devices = (await (await other.call('GET')).json()).devices
  assert.equal(devices[0].model, 'duo')
  assert.deepEqual(devices[0].tags, device.tags)
  assert.equal(
    (await other.call('PUT', { id: device.id, updatedAt: device.updatedAt, device: a })).status,
    403,
  )
  const change = {
    id: device.id,
    updatedAt: device.updatedAt,
    device: { ...a, name: 'iPhone Duo', tags: {}, model: undefined },
  }
  assert.equal((await owner.call('PUT', change)).status, 200)
  const updated = (await (await other.call('GET')).json()).devices[0]
  assert.equal(updated.tags, undefined)
  assert.equal(updated.model, undefined)
  for (const patch of [
    { model: 'not-a-model' },
    { model: 'constructor' },
    { model: 'mbAir' },
    { model: 'laptop' },
    { tags: [] },
    { tags: { github: 'https://example.org/user' } },
    { tags: { github: 'two--hyphens' } },
    { tags: { github: 'https://github.com/user/repo' } },
    { tags: { x: 'name/extra' } },
    { tags: { x: 42 } },
    { tags: { x: 'https://x.com@evil.example/somebody' } },
    { tags: { x: 'https://x.com/user/status/4' } },
  ])
    assert.equal(
      (await owner.call('POST', { device: { ...a, ...patch } })).status,
      400,
      JSON.stringify(patch),
    )
})
