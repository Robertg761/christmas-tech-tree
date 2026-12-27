import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer, get, type ClientRequest } from 'node:http'
import { test } from 'node:test'
import { Client } from 'pg'
import { postgresRepository } from '../server/postgres.ts'
import { liveHandler } from '../server/live.ts'
import { pageSize, type Command, type Saved } from '../server/repository.ts'
import { Problem } from '../server/store.ts'
import type { Update } from '../src/lib/updates.ts'

const source = new URL(process.env.TEST_DATABASE_URL || 'invalid:')
if (!['localhost', '127.0.0.1', '[::1]'].includes(source.hostname) || source.search)
  throw Error('TEST_DATABASE_URL must point to a local disposable Postgres server with no query parameters.')
const visitorCount = Number(process.env.TREE_TEST_VISITORS ?? 40)
assert(Number.isInteger(visitorCount) && visitorCount > 0 && visitorCount <= 4000)

function command(i: number): Command {
  return {
    method: 'POST',
    owner: 'person-' + i,
    ip: 'client-' + i,
    id: randomUUID(),
    updatedAt: null,
    details: {
      name: 'MacBook Air ' + i,
      kind: 'laptop',
      finish: 'silver',
      author: 'Visitor ' + i,
      note: '',
      specs: [{ label: 'RAM', value: i % 2 ? '32 GB' : '16 GB' }],
    },
  }
}
type Published = Extract<Saved, { device: unknown }>

test(
  'concurrent Postgres commits, shared live listeners and replay across instances',
  { timeout: 60000 },
  async (t) => {
    const name = 'unboxed_test_' + randomUUID().replaceAll('-', '')
    const admin = new Client({ connectionString: source.href })
    await admin.connect()
    try {
      await admin.query('CREATE DATABASE ' + name)
    } catch (e) {
      await admin.end()
      throw e
    }
    const url = new URL('/' + name, source)
    const db = new Client({ connectionString: url.href })
    const store = postgresRepository(url.href, url.href)
    const other = postgresRepository(url.href, url.href)
    const requests: ClientRequest[] = []
    const left = liveHandler(store)
    const right = liveHandler(other)
    const server = createServer((req, res) => void (req.url?.startsWith('/a') ? left : right)(req, res))
    t.after(async () => {
      for (const request of requests) request.destroy()
      server.closeAllConnections()
      server.close()
      await Promise.all([store.end(), other.end(), db.end()])
      try {
        await admin.query('DROP DATABASE ' + name + ' WITH (FORCE)')
      } finally {
        await admin.end()
      }
    })
    await db.connect()
    await db.query(await readFile(new URL('../scripts/schema.sql', import.meta.url), 'utf8'))
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    assert(address && typeof address === 'object')
    const base = 'http://127.0.0.1:' + address.port
    // Independent connections distributed between two serverless instances.
    function connect(index: number, after?: number) {
      let last = after ?? 0
      const seen = new Set<string>()
      const received: Update[] = []
      let ready!: () => void
      let failed!: (error: Error) => void
      const started = new Promise<void>((resolve, reject) => {
        ready = resolve
        failed = reject
      })
      let waiting: { version: number; resolve: () => void } | undefined
      const req = get(
        base + (index % 2 ? '/a' : '/b') + (after === undefined ? '' : '?after=' + after),
        (res) => {
          assert.match(res.headers['content-type'] || '', /event-stream/)
          let data = ''
          res.setEncoding('utf8')
          res.on('data', (part: string) => {
            data += part
            const split = data.split('\n\n')
            data = split.pop()!
            for (const frame of split) {
              if (!frame.startsWith('data: ')) continue
              const update = JSON.parse(frame.slice(6)) as Update
              assert(update.version >= last)
              last = update.version
              received.push(update)
              if (update.reset) seen.clear()
              for (const id of update.removed) seen.delete(id)
              for (const d of update.devices) seen.add(d.id)
              if (!update.more) ready()
              if (waiting && last >= waiting.version) {
                waiting.resolve()
                waiting = undefined
              }
            }
          })
        },
      )
      req.once('error', failed)
      requests.push(req)
      return {
        seen,
        received,
        ready: started,
        at: (version: number) =>
          new Promise<void>((resolve) => {
            if (last >= version) resolve()
            else waiting = { version, resolve }
          }),
      }
    }

    const clients: ReturnType<typeof connect>[] = []
    for (let i = 0; i < visitorCount; i += 100) {
      const group = Array.from({ length: Math.min(100, visitorCount - i) }, (_, j) => connect(i + j))
      await Promise.all(group.map((c) => c.ready))
      clients.push(...group)
    }
    const listeners = await db.query(
      "SELECT count(*)::int AS count FROM pg_stat_activity WHERE datname=current_database() AND query LIKE 'SELECT id, revision%'",
    )
    assert.equal(listeners.rows[0].count, Math.min(visitorCount, 2))
    const total = pageSize * 2 + 9
    const commands = Array.from({ length: total }, (_, i) => command(i))
    const start = performance.now()
    const published = (await Promise.all(
      commands.map((cmd, i) => (i % 2 ? store : other).write(cmd)),
    )) as Published[]
    await Promise.all(clients.map((client) => client.at(total)))
    t.diagnostic(
      `${total} concurrent writes received by ${clients.length} local SSE clients in ${Math.round(performance.now() - start)}ms through ${listeners.rows[0].count} listener(s)`,
    )
    for (const client of clients) assert.equal(client.seen.size, total)
    assert.deepEqual(
      published.map((p) => p.version).sort((a, b) => a - b),
      Array.from({ length: total }, (_, i) => i + 1),
    )
    const snapshot = connect(1)
    await snapshot.ready
    assert.equal(snapshot.seen.size, total)
    assert.equal(snapshot.received.length, 3)
    assert(snapshot.received[0].reset)
    const first = published[0]
    assert.deepEqual(await other.write(commands[0]), first)
    const edit: Command = {
      ...commands[0],
      method: 'PUT',
      updatedAt: first.device.updatedAt,
      details: { ...first.device, name: 'Updated Air' },
    }
    const updated = (await store.write(edit)) as Published
    assert.equal(updated.version, total + 1)
    await assert.rejects(other.write(edit), (e) => e instanceof Problem && e.status === 409)
    await assert.rejects(
      other.write({ ...edit, owner: 'someone-else' }),
      (e) => e instanceof Problem && e.status === 403,
    )
    const deleted = await other.write({ ...edit, method: 'DELETE', updatedAt: updated.device.updatedAt })
    await Promise.all(clients.map((c) => c.at(deleted.version)))
    for (const c of clients) assert(!c.seen.has(first.device.id))
    const replay = connect(0, total)
    await replay.ready
    assert.deepEqual(replay.received, [{ version: total + 2, devices: [], removed: [first.device.id] }])
    const result = await db.query('SELECT gift FROM unboxed.gifts WHERE id=$1', [first.device.id])
    assert.equal(result.rows[0].gift, null)
    const cleanup = await store.changes(total, pageSize)
    assert.deepEqual(cleanup, [{ id: first.device.id, version: total + 2, device: null }])

    // Concurrent views on multiple instances don't touch the live cursor.
    const now = Date.now()
    const page = randomUUID()
    await Promise.all([store, other].map((repo) => repo.metrics.recordView(commands[0].owner, page, now)))
    await Promise.all(
      Array.from({ length: 30 }, (_, i) =>
        (i % 2 ? store : other).metrics.recordView('viewer', randomUUID(), now),
      ),
    )
    const report = await store.metrics.report('all', now)
    assert.deepEqual(report.totals, {
      visitors: 2,
      views: 31,
      contributors: total,
      gifts: total,
      converted: 1,
    })
    assert.deepEqual(await other.changes(deleted.version, pageSize), [])
    assert.equal(report.series.at(-1)?.views, 31)
    assert(!JSON.stringify(report).includes(commands[0].owner))
    await db.query(await readFile(new URL('../scripts/schema.sql', import.meta.url), 'utf8'))
    assert.deepEqual(await other.metrics.report('all', now), report)
  },
)

test('migration counts existing posts once and hourly and daily reports agree across dates', async (t) => {
  const name = 'unboxed_history_' + randomUUID().replaceAll('-', '')
  const admin = new Client({ connectionString: source.href })
  await admin.connect()
  try {
    await admin.query('CREATE DATABASE ' + name)
  } catch (e) {
    await admin.end()
    throw e
  }
  const url = new URL('/' + name, source).href
  const db = new Client({ connectionString: url })
  const repo = postgresRepository(url, url)
  t.after(async () => {
    try {
      await Promise.all([repo.end(), db.end()])
      await admin.query('DROP DATABASE ' + name + ' WITH (FORCE)')
    } finally {
      await admin.end()
    }
  })
  await db.connect()
  const schema = await readFile(new URL('../scripts/schema.sql', import.meta.url), 'utf8')
  await db.query(`CREATE SCHEMA unboxed;
    CREATE TABLE unboxed.gifts(id uuid PRIMARY KEY, revision bigint UNIQUE NOT NULL, gift jsonb)`)
  const before = Date.parse('2026-12-26T03:29:59Z')
  const after = before + 1000
  for (const [i, owner] of ['a', 'a', 'b', 'c', 'd'].entries()) {
    const item = { id: randomUUID(), owner, createdAt: i ? after : before, example: i === 3 }
    await db.query('INSERT INTO unboxed.gifts VALUES ($1,$2,$3)', [item.id, i + 1, i === 4 ? null : item])
  }
  await db.query(schema)
  const history = await repo.metrics.report('all', after)
  assert.equal(history.firstView, null)
  assert.equal(history.totals.gifts, 3)
  assert.equal(history.totals.contributors, 2)
  await repo.metrics.recordView('a', randomUUID(), before)
  await repo.metrics.recordView('a', randomUUID(), after)
  await repo.metrics.recordView('c', randomUUID(), after)
  await db.query(schema)
  const daily = await repo.metrics.report('7d', after)
  assert.equal(daily.firstView, '2026-12-25T23')
  assert.deepEqual(daily.totals, { visitors: 2, views: 3, contributors: 2, gifts: 3, converted: 1 })
  assert.equal(daily.series[5].visitors, 1)
  assert.equal(daily.series[6].visitors, 2)
  const hourly = await repo.metrics.report('today', after)
  assert.deepEqual(hourly.series, [
    { period: '2026-12-26T00', visitors: 2, views: 2, contributors: 2, gifts: 2, converted: 1 },
  ])
  const empty = await repo.metrics.report('today', after + 86_400_000)
  assert.equal(empty.firstView, daily.firstView)
  assert.equal(empty.totals.visitors, 0)
  assert.equal(empty.totals.gifts, 0)
})
