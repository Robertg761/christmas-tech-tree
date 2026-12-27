import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import type { Device } from '../src/lib/devices'
import { pageSize } from '../server/repository'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function start(p: Page) {
  await p.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(p.locator('.tree-scene')).toHaveAttribute('data-connection', 'live')
}

test('the tree and All tech start empty and never mix in the examples', async ({ page }) => {
  await start(page)
  await expect(page.locator('.tree-status')).toContainText('0 gifts')
  await expect(page.locator('.ornament')).toHaveCount(0)
  await button(page, 'All tech').click()
  await expect(page.locator('.gallery-item')).toHaveCount(0)
  await button(page, 'Compare example gifts').click()
  await expect(page.locator('.gallery-item')).toHaveCount(12)
  await button(page, 'Close').click()
  await expect(page.locator('.ornament')).toHaveCount(0)
  await button(page, 'Your gift here').click()
  await expect(page.locator('#device-name')).toBeVisible()
})

test('two visitors see adds, edits and removals in place and recover changes made offline', async ({
  page: owner,
  browser,
}) => {
  const guest = await browser.newPage()
  const loads: string[] = []
  guest.on('load', () => loads.push(guest.url()))
  let gift: Device | undefined
  const calls: string[] = []
  guest.on('request', (req) => {
    if (req.url().includes('/api/')) calls.push(new URL(req.url()).pathname + new URL(req.url()).search)
  })
  try {
    await Promise.all([start(owner), start(guest)])
    const scene = guest.locator('.tree-scene')
    await button(owner, 'Add my tech').click()
    await owner.locator('#device-name').fill('Blue iPhone Duo')
    const saved = owner.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/api/tree'),
    )
    await button(owner, 'Add to tree').click()
    gift = (await (await saved).json()).device as Device
    await expect(owner.getByRole('dialog')).toHaveCount(0)
    await expect(owner.locator('.highlighted canvas')).toHaveAttribute('data-model', 'duo')
    await expect(scene).toHaveAttribute('data-count', '1')
    await expect(button(guest, 'Inspect Blue iPhone Duo')).toBeVisible()
    await expect(button(guest, 'New gift')).toBeVisible()
    await button(guest, 'Inspect Blue iPhone Duo').click()
    await expect(button(guest, 'Edit')).toHaveCount(0)

    async function edit(name: string) {
      const result = await owner.request.put('/api/tree', {
        data: {
          id: gift!.id,
          updatedAt: gift!.updatedAt,
          device: { name, kind: 'phone', finish: 'ice', model: 'duo' },
        },
      })
      expect(result.ok()).toBe(true)
      gift = (await result.json()).device
    }
    await edit('Dream phone')
    await expect(guest.locator('.description h3')).toHaveText('Dream phone')
    await button(guest, 'Show on tree').click()
    await expect(guest.locator('.highlighted')).toHaveAccessibleName('Inspect Dream phone')
    expect(calls.filter((url) => !url.startsWith('/api/live'))).toEqual(['/api/visit'])

    await guest.evaluate(() => window.dispatchEvent(new Event('offline')))
    await expect(scene).toHaveAttribute('data-connection', 'offline')
    await edit('Folding phone')
    await expect(button(guest, 'Inspect Dream phone')).toBeVisible()
    await guest.evaluate(() => window.dispatchEvent(new Event('online')))
    await expect(scene).toHaveAttribute('data-connection', 'live')
    await expect(button(guest, 'Inspect Folding phone')).toBeVisible()
    expect(calls.some((url) => /live\?after=\d+/.test(url))).toBe(true)
    expect(calls.filter((url) => url === '/api/visit')).toHaveLength(1)

    const deletion = await owner.request.delete('/api/tree', {
      data: { id: gift.id, updatedAt: gift.updatedAt },
    })
    expect(deletion.ok()).toBe(true)
    gift = undefined
    await expect(scene).toHaveAttribute('data-count', '0')
    await expect(guest.locator('.ornament')).toHaveCount(0)
    expect(loads).toHaveLength(1)
  } finally {
    if (gift) await owner.request.delete('/api/tree', { data: { id: gift.id, updatedAt: gift.updatedAt } })
    await guest.close()
  }
})

test('planned rotation and early transport closure reconnect from the last complete event', async ({
  page,
}) => {
  let live = 0
  let fallback = 0
  const urls: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/tree')) fallback++
  })
  await page.route('**/api/live*', (route) => {
    ++live
    urls.push(new URL(route.request().url()).search)
    if (live > 2) return route.continue()
    const events = [
      'event: session\ndata: {"me":"guest"}',
      'data: ' + JSON.stringify({ devices: [], removed: [], version: live * 10 }),
      'event: beat\ndata: 1',
    ]
    if (live === 1) events.push('event: renew\ndata: 1')
    return route.fulfill({ contentType: 'text/event-stream', body: events.join('\n\n') + '\n\n' })
  })
  await start(page)
  await expect.poll(() => live).toBe(3)
  await expect(page.locator('.tree-scene')).toHaveAttribute('data-connection', 'live')
  expect(urls).toEqual(['', '?after=10', '?after=20'])
  expect(fallback).toBe(0)
})

test('4,000 gifts share a single navigable tree, including the oldest configuration', async ({ page: p }) => {
  const devices: Device[] = Array.from({ length: 4000 }, (_, i) => ({
    id: 'gift-' + i,
    owner: 'visitor-' + i,
    author: 'Noel ' + i,
    kind: 'laptop',
    name: 'MacBook Air',
    finish: 'silver',
    specs: [{ label: 'RAM', value: i ? '16 GB' : '32 GB' }],
    note: '',
    createdAt: 1 + i,
    updatedAt: 1 + i,
  }))
  // An HTTP proxy blocking EventSource should still support large collections.
  await p.route('**/api/live*', (r) => r.abort())
  let pages = 0
  await p.route('**/api/tree*', (r) => {
    const start = Number(new URL(r.request().url()).searchParams.get('after'))
    const end = Math.min(start + pageSize, devices.length)
    pages++
    return r.fulfill({
      json: {
        me: 'guest',
        version: end,
        removed: [],
        more: end < devices.length,
        devices: devices.slice(start, end),
      },
    })
  })
  await p.goto('/', { waitUntil: 'domcontentloaded' })
  const scene = p.locator('.tree-scene')
  await expect(scene).toHaveAttribute('data-count', '4000')
  expect(pages).toBeGreaterThanOrEqual(Math.ceil(4000 / pageSize))
  expect(await p.locator('.ornament').count()).toBeLessThan(16)
  await button(p, 'All tech').click()
  await p.getByRole('searchbox').fill('MacBook Air 32GB')
  await expect(p.locator('.gallery-item')).toHaveCount(1)
  await p.locator('.gallery-item').click()
  await button(p, 'Show on tree').click()
  await expect(scene).toHaveClass(/exploring/)
  const selected = p.locator('.highlighted')
  await expect(selected).toBeInViewport()
  await selected.hover()
  await expect(p.getByRole('tooltip')).toContainText('Noel 0')
  await expect(p.getByRole('tooltip')).toContainText('32 GB')
  await p.mouse.move(12, 12)
  await expect(p.getByRole('tooltip')).toHaveCount(0)
  expect(await p.locator('.ornament').count()).toBeLessThan(161)
  const plane = p.locator('.fir')
  const pointer = p.locator('.minimap span')
  const camera = () => pointer.getAttribute('style')
  const initial = await camera()
  await plane.press('ArrowRight')
  await expect.poll(camera).not.toBe(initial)
  const moved = await camera()
  await button(p, 'Zoom in').click()
  await expect.poll(camera).not.toBe(moved)
  const zoomed = await camera()
  const box = (await plane.boundingBox())!
  await p.mouse.move(box.width / 2, box.y + box.height / 2)
  await p.mouse.down()
  await p.mouse.move(box.width / 2 - 85, box.y + box.height / 2 + 60, { steps: 6 })
  await p.mouse.up()
  await expect.poll(camera).not.toBe(zoomed)
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await button(p, 'Fit whole tree').click()
  await expect(p.locator('.zoom-hint')).toBeVisible()
  await plane.click({ position: { x: box.width / 2, y: box.height / 2 } })
  await expect(p.locator('.zoom-hint')).toHaveCount(0)
  await button(p, 'Latest').click()
  await expect(selected).toBeInViewport()
  await selected.hover()
  await expect(p.getByRole('tooltip')).toContainText('Noel 3999')
  await p.mouse.move(12, 12)
  await expect(p.getByRole('tooltip')).toHaveCount(0)
  const audit = await new AxeBuilder({ page: p })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(audit.violations.map((v) => [v.id, v.nodes[0].target])).toEqual([])
  await button(p, 'Back to home').click()
  await expect(button(p, 'Explore tree')).toBeVisible()
  if (p.viewportSize()!.width > 1000) {
    await p.setViewportSize({ width: 3840, height: 2160 })
    await button(p, 'All tech').click()
    await p.getByRole('searchbox').fill('32GB')
    await p.locator('.gallery-item').click()
    await button(p, 'Show on tree').click()
    await expect(selected).toBeInViewport()
    await expect(scene).toHaveAttribute('data-crowded', 'false')
  }
})
