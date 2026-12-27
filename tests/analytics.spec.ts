import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import type { Report } from '../src/lib/analytics'
import type { Device } from '../src/lib/devices'

async function accessible(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(result.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)])).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test('owner analytics, real page loads, new gifts and private exports', async ({ page, browser }) => {
  const requests: string[] = []
  page.on('request', (req) => requests.push(new URL(req.url()).pathname))
  await page.goto('/analytics')
  const key = page.getByLabel('Access key')
  const open = page.getByRole('button', { name: 'Open dashboard' })
  await expect(key).toBeVisible()
  await accessible(page)
  await key.fill('incorrect')
  await open.click()
  await expect(page.getByRole('alert')).toContainText('didn’t match')
  await key.fill(process.env.TREE_PLAYWRIGHT_KEY!)
  await open.click()
  await expect(page.getByRole('heading', { name: 'Participation' })).toBeVisible()
  const response = await page.request.get('/api/analytics?range=all')
  expect(response.status()).toBe(200)
  const { totals } = (await response.json()) as Report
  // Production screenshot bots identify themselves with the default
  // headless Chromium user agent. Exercise a normal visit in this test.
  const guest = await browser.newPage({ userAgent: 'Tree browser integration test' })
  let gift: Device | undefined
  try {
    const view = () => guest.waitForResponse((r) => r.url().endsWith('/api/visit'))
    const first = view()
    await guest.goto('/')
    expect((await first).status()).toBe(204)
    await guest.getByRole('button', { name: 'Add my tech' }).click()
    await guest.locator('#device-name').fill('Analytics test iPad')
    const saved = guest.waitForResponse(
      (r) => r.url().endsWith('/api/tree') && r.request().method() === 'POST',
    )
    await guest.getByRole('button', { name: 'Add to tree' }).click()
    gift = (await (await saved).json()).device
    const second = view()
    await guest.reload()
    expect((await second).status()).toBe(204)
    expect((await guest.request.get('/api/analytics')).status()).toBe(401)
    await page.getByRole('button', { name: 'All time' }).click()
    await expect(page.locator('.summary .visitors dd')).toHaveText(String(totals.visitors + 1))
    await expect(page.locator('.summary .views dd')).toHaveText(String(totals.views + 2))
    await expect(page.locator('.summary .contributors dd')).toHaveText(String(totals.contributors + 1))
    await expect(page.locator('.summary .gifts dd')).toHaveText(String(totals.gifts + 1))
    await expect(page.locator('.participation-line').first().locator('b')).toHaveText(
      String(totals.converted + 1),
    )
    await page.reload()
    await expect(page.getByRole('button', { name: 'All time' })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: '30 days' }).click()
    await expect(page.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Views & gifts' }).click()
    const plot = page.getByRole('slider')
    await plot.focus()
    await plot.press('Home')
    await expect(plot).toHaveAttribute('aria-valuenow', '0')
    await plot.press('ArrowRight')
    await expect(plot).toHaveAttribute('aria-valuenow', '1')
    await plot.press('End')
    await expect(plot).toHaveAttribute('aria-valuenow', '29')
    await expect(page.getByRole('tooltip')).toContainText('Page views')
    await plot.press('Escape')
    await page.getByRole('button', { name: 'Earlier' }).click()
    await expect(page.locator('.pager span')).toHaveText('2 of 5')
    await accessible(page)
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export CSV' }).click()
    const file = await download
    expect(file.suggestedFilename()).toMatch(/^unboxed-30d-.*\.csv$/)
    const bytes = await (await file.createReadStream()).toArray()
    const lines = Buffer.concat(bytes).toString().trim().split('\r\n')
    expect(lines).toHaveLength(32)
    expect(lines[0]).toContain('Unique visitors,Page views,Contributors,Gifts added')
    expect(lines.at(-1)).toContain('Whole period,' + (totals.visitors + 1) + ',' + (totals.views + 2) + ',')
    expect(requests.filter((url) => ['/api/visit', '/api/tree', '/api/live'].includes(url))).toEqual([])
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(key).toBeVisible()
    expect((await page.request.get('/api/analytics')).status()).toBe(401)
  } finally {
    if (gift) await guest.request.delete('/api/tree', { data: { id: gift.id, updatedAt: gift.updatedAt } })
    await guest.close()
  }
})

test('falling back to polling still records only one visit and analytics failure never blocks the tree', async ({
  page,
}) => {
  let attempts = 0
  await page.route('**/api/live*', (route) => route.abort())
  await page.route('**/api/visit', (route) => {
    attempts++
    return route.abort()
  })
  await page.goto('/')
  await expect(page.locator('.tree-scene')).toHaveAttribute('data-loaded', 'true')
  await expect.poll(() => attempts).toBe(1)
  const poll = page.waitForResponse((r) => r.url().includes('/api/tree?after='))
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await poll
  await page.getByRole('button', { name: 'Add my tech' }).click()
  await expect(page.locator('#device-name')).toBeVisible()
  expect(attempts).toBe(1)
})
