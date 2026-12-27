import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { dashboard, visit } from '../server/analytics.ts'
import { fileStore } from '../server/local.ts'
import { hourOf, interval, viewLimit } from '../server/metrics.ts'
import { snapshotRepository } from '../server/repository.ts'
import { handle } from '../server/tree.ts'
import type { Report } from '../src/lib/analytics.ts'
import { csv, measured } from '../src/dashboard/format.ts'
import type { Device } from '../src/lib/devices.ts'

const gift = {
  kind: 'phone',
  finish: 'silver',
  name: 'Test gift',
  author: 'Sam',
  specs: [],
  note: '',
} as const

async function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'tree-analytics-'))
  const store = fileStore(dir)
  const repo = snapshotRepository(store)
  const key = randomBytes(32).toString('base64url')
  const source = () => repo.metrics
  const server = createServer((req, res) => {
    const path = req.url?.split('?')[0]
    if (path === '/visit') void visit(req, res, source)
    else if (path === '/tree') void handle(req, res, repo)
    else void dashboard(req, res, source, path === '/disabled' ? undefined : key)
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert(address && typeof address === 'object')
  const url = 'http://127.0.0.1:' + address.port
  const call = (path: string, method = 'GET', headers: Record<string, string> = {}) =>
    fetch(url + path, { method, headers })
  return {
    store,
    repo,
    key,
    call,
    close() {
      server.close()
      server.closeAllConnections()
      rmSync(dir, { recursive: true, force: true })
    },
  }
}

test('the owner dashboard requires its own session, fails closed and never exposes the key', async (t) => {
  const { key, call, close } = await setup()
  t.after(close)
  const tree = await call('/tree')
  const edit = tree.headers.get('set-cookie')!.split(';')[0]
  const authorization = 'Bearer ' + key
  assert.equal((await call('/analytics')).status, 401)
  assert.equal((await call('/analytics?key=' + key, 'GET', { cookie: edit })).status, 401)
  assert.equal((await call('/disabled', 'POST', { authorization })).status, 503)
  assert.equal((await call('/analytics', 'POST', { authorization: authorization.slice(0, -1) })).status, 401)
  assert.equal(
    (await call('/analytics', 'POST', { authorization, origin: 'https://unrelated.test' })).status,
    403,
  )
  assert.equal((await call('/analytics', 'PUT')).status, 405)
  const login = await call('/analytics', 'POST', { authorization, 'x-forwarded-proto': 'https' })
  const raw = login.headers.get('set-cookie')!
  assert.equal(login.status, 204)
  assert.match(raw, /^__Host-unboxed-dashboard=.*HttpOnly; SameSite=Strict; Max-Age=86400; Secure$/)
  assert(!raw.includes(key))
  const headers = { cookie: raw.split(';')[0], 'x-forwarded-proto': 'https' }
  const response = await call('/analytics', 'GET', headers)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('cache-control')!, /no-store/)
  const report = (await response.json()) as Report
  assert.equal(report.firstView, null)
  assert.equal(report.totals.visitors, 0)
  assert.equal((await call('/analytics?range=constructor', 'GET', headers)).status, 400)
  assert.equal((await call('/analytics', 'GET', { ...headers, cookie: headers.cookie + 'a' })).status, 401)
  assert.equal((await call('/analytics', 'GET', { ...headers, 'sec-fetch-site': 'cross-site' })).status, 403)
  const logout = await call('/analytics', 'DELETE', headers)
  assert.match(logout.headers.get('set-cookie')!, /Max-Age=0/)
})

test('only same-origin views from an established browser count, without entering the public feed', async (t) => {
  const { call, repo, store, close } = await setup()
  t.after(close)
  const session = await call('/tree')
  const cookie = session.headers.get('set-cookie')!.split(';')[0]
  const { me } = await session.json()
  const send = (headers: Record<string, string> = {}) =>
    call('/visit', 'POST', { cookie, 'x-page-id': randomUUID(), ...headers })
  assert.equal((await call('/visit')).status, 405)
  assert.equal((await send({ 'x-page-id': 'invalid' })).status, 400)
  assert.equal((await send({ 'sec-fetch-site': 'cross-site' })).status, 403)
  await send({ cookie: '' })
  await send({ 'user-agent': 'Googlebot/2.1' })
  await send({ 'user-agent': 'Mozilla/5.0 HeadlessChrome/145.0.0.0 Safari/537.36' })
  await send({ dnt: '1' })
  await send({ 'sec-gpc': '1' })
  assert.equal((await repo.metrics.report('today', Date.now())).firstView, null)
  const page = randomUUID()
  assert.equal((await send({ 'x-page-id': page })).status, 204)
  await send({ 'x-page-id': page })
  await send()
  const report = await repo.metrics.report('today', Date.now())
  assert.deepEqual(report.totals, { views: 2, visitors: 1, contributors: 0, converted: 0, gifts: 0 })
  assert.deepEqual(await repo.changes(0, 10), [])
  const tree = (await store.read()).tree
  const raw = JSON.stringify(tree.metrics)
  for (const value of [me, cookie.split('=')[1], '127.0.0.1']) assert(!raw.includes(value))
  const pub = await (await call('/tree')).text()
  assert(!pub.includes('metrics') && !pub.includes(page))
  for (let i = 0; i < viewLimit; i++) await repo.metrics.recordView(me, randomUUID(), Date.now())
  assert.equal((await repo.metrics.report('all', Date.now())).totals.views, viewLimit)
})

test('calendar boundaries, legacy posts, period distinct counts, conversion and missing coverage', async (t) => {
  const { store, repo, close } = await setup()
  t.after(close)
  const before = Date.parse('2026-12-26T03:29:59Z')
  const after = before + 1000
  assert.equal(hourOf(before), '2026-12-25T23')
  assert.equal(hourOf(after), '2026-12-26T00')
  assert.equal(hourOf(Date.parse('2026-07-02T02:30:00Z')), '2026-07-02T00')
  assert.equal(interval('7d', after).start, '2026-12-20')
  assert.equal(interval('30d', after).start, '2026-11-27')
  const device = (owner: string, createdAt: number, example = false): Device => ({
    ...gift,
    specs: [],
    owner,
    createdAt,
    updatedAt: createdAt,
    id: randomUUID(),
    example,
  })
  const { tree } = await store.read()
  tree.devices = [device('a', before), device('a', after), device('b', after), device('c', after, true)]
  await store.commit(tree, null)
  await repo.metrics.recordView('a', randomUUID(), before)
  await repo.metrics.recordView('a', randomUUID(), after)
  await repo.metrics.recordView('c', randomUUID(), after)
  await repo.metrics.recordView('c', randomUUID(), after)
  const report = await repo.metrics.report('7d', after)
  assert.equal(report.series.length, 7)
  assert.deepEqual(report.totals, { visitors: 2, views: 4, gifts: 3, contributors: 2, converted: 1 })
  assert.equal(report.series[5].visitors, 1)
  assert.equal(report.series[6].visitors, 2)
  assert.equal(report.firstView, hourOf(before))
  assert(!measured(report, '2026-12-24'))
  assert(measured(report, '2026-12-25'))
  assert.match(
    csv(report),
    /2026-12-24,,,0,0,,\r\n2026-12-25,1,1,1,1,1,100%\r\n2026-12-26,2,3,2,2,1,50%\r\nWhole period,2,4,2,3,1,50%/,
  )
  assert.equal((await repo.metrics.report('today', after)).series.length, 1)
  assert.equal((await repo.metrics.report('all', after)).series.length, 2)
  assert.equal((await repo.metrics.report('30d', after)).series.length, 30)
  const later = await repo.metrics.report('today', after + 86_400_000)
  assert.equal(later.firstView, hourOf(before))
  assert.equal(later.totals.visitors, 0)
})

test('only successful creations increment contributions, including after a removal', async (t) => {
  const { repo, close } = await setup()
  t.after(close)
  const command = {
    method: 'POST' as const,
    id: randomUUID(),
    ip: 'client',
    details: { ...gift, specs: [] },
    owner: 'a',
    updatedAt: null,
  }
  const original = await repo.write(command)
  assert('device' in original)
  await repo.write(command)
  await assert.rejects(repo.write({ ...command, owner: 'b' }))
  const updated = await repo.write({ ...command, method: 'PUT', updatedAt: original.device.updatedAt })
  assert('device' in updated)
  await repo.write({ ...command, method: 'DELETE', updatedAt: updated.device.updatedAt })
  await repo.write({ ...command, id: randomUUID() })
  const report = await repo.metrics.report('all', Date.now())
  assert.deepEqual(report.totals, { gifts: 2, contributors: 1, views: 0, visitors: 0, converted: 0 })
  assert.equal(report.firstView, null)
  assert(!JSON.stringify(report).includes(original.device.name))
})
