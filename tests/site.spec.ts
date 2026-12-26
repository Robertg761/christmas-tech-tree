import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import type { Device } from '../src/lib/devices'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function load(p: Page) {
  await p.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(p.locator('.tree-scene')).toHaveAttribute('data-loaded', 'true')
}

// Exercise the snapshot fallback, too. Simulated gifts remain in the browser.
async function fixture(p: Page, devices: object[]) {
  await p.route('**/api/live*', (route) => route.abort())
  await p.route('**/api/tree*', (route) =>
    route.fulfill({ json: { devices, removed: [], version: devices.length, me: 'visitor' } }),
  )
}

test('share, reload, visit the public profile, edit, remove', async ({ page: p, browser }) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await load(p)
  await button(p, 'My tech').click()
  await expect(p.getByText('Your first gift goes here')).toBeVisible()
  await p.getByRole('dialog').getByText('Add my tech').click()
  await p.getByPlaceholder('e.g. Steam Deck OLED').fill('Luna’s Steam Deck OLED')
  await expect(p.getByRole('button', { name: /^3D model/ })).toContainText('Steam Deck OLED')
  await expect(p.getByRole('radio', { name: 'Graphite' })).toBeChecked()
  await p.getByRole('radio', { name: 'Sky' }).check()
  await p.getByPlaceholder('e.g. Steam Deck OLED').fill('Luna’s Steam Deck')
  await expect(p.getByRole('radio', { name: 'Sky' })).toBeChecked()
  await p.getByPlaceholder('e.g. Steam Deck OLED').fill('Luna’s Steam Deck OLED')
  await p.getByPlaceholder('Anonymous').fill('Luna')
  await p.getByRole('button', { name: /Specs & note/ }).click()
  await button(p, 'Storage').click()
  await p.getByPlaceholder('Value').fill('1 TB')
  await button(p, 'Custom spec').click()
  await p.getByPlaceholder('Spec name').last().fill('Case')
  await p.getByPlaceholder('Value').last().fill('Blue shell')
  await p.getByRole('textbox', { name: /Gift note/ }).fill('The whole family plays together.')
  await button(p, 'Add to tree').click()
  await expect(p.getByText('Added to the tree!')).toBeVisible()
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await expect(p.locator('.ornament.highlighted')).toHaveAccessibleName('Inspect Luna’s Steam Deck OLED')
  await button(p, 'View gift').click()
  await expect(p.getByText('Blue shell')).toBeVisible()
  await expect(button(p, 'Edit')).toBeVisible()
  const url = p.url()
  await p.reload()
  await expect(button(p, 'Edit')).toBeVisible()
  await button(p, 'Close').click()
  await expect(button(p, 'Inspect Luna’s Steam Deck OLED')).toBeVisible()
  await button(p, 'Add my tech').click()
  await expect(p.getByPlaceholder('Anonymous')).toHaveValue('Luna')
  await p.getByPlaceholder('e.g. Steam Deck OLED').fill('Travel camera')
  await button(p, 'Add to tree').click()
  await expect(p.getByText('Added to the tree!')).toBeVisible()
  await button(p, 'View gift').click()
  const other = await browser.newPage()
  try {
    await other.goto(url)
    await expect(other.getByText('Blue shell')).toBeVisible()
    await expect(button(other, 'Edit')).toHaveCount(0)
    await expect(button(other, 'Remove device')).toHaveCount(0)
    await button(other, 'Luna').click()
    await expect(other.getByText('Luna’s tech', { exact: true })).toBeVisible()
    await expect(other.locator('.gallery-item')).toHaveCount(2)
    await other.reload()
    await expect(other.locator('.gallery-item')).toHaveCount(2)
    await button(other, 'Close').click()
    await button(other, 'My tech').click()
    await expect(other.getByText('Your first gift goes here')).toBeVisible()
    await button(other, 'Close').click()
    await button(other, 'All tech').click()
    await other.getByRole('searchbox').fill('1 TB')
    await expect(other.locator('.gallery-item')).toHaveCount(1)
    await other.locator('.gallery-item').click()
    await expect(button(other, 'Next device')).toHaveCount(0)
    await button(other, 'Back').click()
    await expect(other.getByRole('searchbox')).toHaveValue('1 TB')
    await expect(other.locator('.gallery-item')).toBeFocused()
  } finally {
    await other.close()
  }
  await button(p, 'Edit').click()
  await p.getByPlaceholder('e.g. Steam Deck OLED').fill('New travel camera')
  await button(p, 'Save changes').click()
  await expect(p.getByText('Changes saved!')).toBeVisible()
  await expect(p.getByText('New travel camera', { exact: true }).last()).toBeVisible()
  for (let i = 0; i < 2; i++) {
    await button(p, 'Remove device').click()
    await button(p, 'Remove').click()
    if (i === 0) await p.locator('.gallery-item').first().click()
  }
  await expect(p.getByText('Your first gift goes here')).toBeVisible()
  expect(errors).toEqual([])
})

test('rotate the model by dragging and keyboard, reset, page and toggle snow', async ({ page: p }) => {
  await load(p)
  await button(p, 'See examples').click()
  await p.locator('.gallery-item').getByText('Nintendo Switch', { exact: true }).click()
  const canvas = p.locator('.viewer canvas')
  const source = async () => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL())
  const rest = await source()
  const rect = (await canvas.boundingBox())!
  await p.mouse.move(rect.x + rect.width * 0.35, rect.y + rect.height * 0.5)
  await p.mouse.down()
  await p.mouse.move(rect.x + rect.width * 0.7, rect.y + rect.height * 0.42, { steps: 4 })
  await p.mouse.up()
  expect((await source()) !== rest).toBe(true)
  await button(p, 'Reset view').click()
  expect((await source()) === rest).toBe(true)
  await canvas.press('ArrowLeft')
  expect((await source()) !== rest).toBe(true)
  await canvas.press('Home')
  expect((await source()) === rest).toBe(true)
  await button(p, 'Zoom in').click()
  expect((await source()) !== rest).toBe(true)
  await button(p, 'Auto-rotate').click()
  await expect(button(p, 'Pause rotation')).toBeVisible()
  await button(p, 'Next device').click()
  await expect(p.locator('.description h3')).toHaveText('Nintendo Switch OLED')
  await p.keyboard.press('Escape')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await button(p, 'Turn off snow').click()
  await p.reload()
  await expect(button(p, 'Turn on snow')).toBeVisible()
})

test('older gifts remain reachable as the tree grows', async ({ page: p }) => {
  await load(p)
  const devices: Device[] = []
  try {
    for (let i = 0; i < 9; i++) {
      const response = await p.request.post('/api/tree', {
        data: { device: { name: 'Gift ' + i, kind: 'camera', finish: 'silver' } },
      })
      expect(response.ok()).toBe(true)
      devices.push((await response.json()).device)
    }
    await expect(p.locator('.tree-scene')).toHaveAttribute('data-connection', 'live')
    await expect(button(p, 'Inspect Gift 8')).toBeVisible()
    await expect(p.locator('.ornament')).toHaveCount(9)
    await expect(button(p, 'Inspect Gift 0')).toBeVisible()
    await button(p, 'All tech').click()
    await expect(p.locator('.gallery-item')).toHaveCount(9)
    await p.locator('.gallery-item').first().click()
    await button(p, 'Show on tree').click()
    await expect(p.locator('.highlighted')).toHaveAccessibleName('Inspect Gift 8')
    await expect(p.locator('.tree-status')).toContainText('9 gifts')
    await button(p, 'Explore tree').click()
    await expect(button(p, 'Inspect Gift 0')).toBeVisible()
    await button(p, 'Fit whole tree').click()
    await expect(button(p, 'Inspect Gift 8')).toBeVisible()
    await p.setViewportSize({ width: 320, height: 568 })
    await button(p, 'My tech').click()
    await expect(p.locator('.gallery-item')).toHaveCount(9)
    const fits = () => p.locator('.panel-foot').evaluate((el) => el.scrollWidth <= el.clientWidth)
    expect(await fits()).toBe(true)
    await p.locator('.gallery-item').first().click()
    expect(await fits()).toBe(true)
  } finally {
    for (const device of devices)
      await p.request.delete('/api/tree', { data: { id: device.id, updatedAt: device.updatedAt } })
  }
})

test('keep the search, category and list position while inspecting a selection', async ({ page: p }) => {
  await load(p)
  const devices = Array.from({ length: 31 }, (_, index) => ({
    id: 'g-' + index,
    name: 'North ' + index,
    author: 'Noel',
    owner: 'a',
    specs: [],
    note: '',
    kind: index % 3 === 0 ? 'camera' : 'laptop',
    finish: 'silver',
    createdAt: 500 - index,
    updatedAt: 500 - index,
  }))
  await fixture(p, devices)
  await p.reload()
  await button(p, 'All tech').click()
  await p.getByRole('searchbox').fill('noel')
  await button(p, 'Show more').click()
  await p.locator('.gallery-item').last().click()
  await button(p, 'Back').click()
  await expect(p.locator('.gallery-item')).toHaveCount(31)
  const position = () => p.locator('.gallery-body').evaluate((el) => el.scrollTop)
  expect(await position()).toBeGreaterThan(0)
  await p.getByLabel('Device type').selectOption('camera')
  await expect(p.locator('.gallery-item')).toHaveCount(11)
  await p.locator('.gallery-item').last().click()
  await button(p, 'Next device').click()
  await expect(p.locator('h3')).toHaveText('North 0')
  await button(p, 'Next device').click()
  await expect(p.locator('h3')).toHaveText('North 3')
  await button(p, 'Back').click()
  await expect(p.getByLabel('Device type')).toHaveValue('camera')
  await expect(p.getByRole('searchbox')).toHaveValue('noel')
})

test('check key interactive views for accessibility violations', async ({ page: p }) => {
  await load(p)
  const problems: string[] = []
  for (const route of ['', '#new', '#tech/example-headphones', '#all', '#help', '#examples']) {
    await p.goto('/' + route)
    if (route) await expect(p.getByRole('dialog')).toBeVisible()
    const { violations } = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    for (const { id, nodes } of violations)
      problems.push(
        route +
          ' ' +
          id +
          ' ' +
          nodes
            .slice(0, 2)
            .map((n) => n.target + ' ' + n.failureSummary)
            .join(' '),
      )
  }
  expect(problems).toEqual([])
})

test('the example gallery compares matching Airs with a Pro without adding devices to the live tree', async ({
  page: p,
}) => {
  const device = {
    id: 'real-gift',
    name: 'Local device',
    kind: 'phone',
    author: 'Local user',
    owner: 'owner',
    finish: 'blue',
    specs: [],
    note: '',
    createdAt: 1,
    updatedAt: 1,
  }
  await fixture(p, [device])
  await load(p)
  await button(p, 'How it works').click()
  await button(p, 'Compare example gifts').click()
  await expect(p).toHaveURL(/#examples$/)
  const tiles = p.locator('.gallery-item')
  await expect(tiles).toHaveCount(12)
  await expect(tiles.nth(0)).toContainText('16 GB RAM')
  await expect(tiles.nth(1)).toContainText('32 GB RAM')
  const image = (n: number) =>
    tiles
      .nth(n)
      .locator('canvas')
      .evaluate((c: HTMLCanvasElement) => c.toDataURL())
  expect(await image(0)).toEqual(await image(1))
  expect(await image(0)).not.toEqual(await image(2))
  await tiles.nth(0).hover()
  await expect(p.getByRole('tooltip')).toContainText('16 GB')
  await tiles.nth(1).hover()
  await expect(p.getByRole('tooltip')).toContainText('32 GB')
  await p.getByRole('searchbox').fill('MacBook')
  await expect(tiles).toHaveCount(3)
  await tiles.first().click()
  await expect(p.locator('.description dd').getByText('16 GB')).toBeVisible()
  await button(p, 'Next device').click()
  await expect(p.locator('.description dd').getByText('32 GB')).toBeVisible()
  await button(p, 'Next device').click()
  await expect(p.locator('.viewer canvas')).toHaveAttribute('data-model', 'mbPro')
  await button(p, 'Next device').click()
  await expect(p.locator('.description dd').getByText('16 GB')).toBeVisible()
  await button(p, 'Back').click()
  await expect(p.getByRole('searchbox')).toHaveValue('MacBook')
  await p.reload()
  await expect(p.getByRole('heading', { name: 'Example gifts' })).toBeVisible()
  await button(p, 'Close').click()
  await button(p, 'All tech').click()
  await expect(tiles).toHaveCount(1)
  await expect(tiles).toContainText('Local device')
  // Direct links to an example stay in the separate comparison gallery.
  await p.goto('/#tech/example-air-16')
  await expect(button(p, 'Back')).toHaveCount(0)
  await button(p, 'Next device').click()
  await expect(p.locator('.description dd').getByText('32 GB')).toBeVisible()
  await button(p, 'Next device').click()
  await expect(p.locator('.viewer canvas')).toHaveAttribute('data-model', 'mbPro')
})

test('iPhone Duo can fold and unfold, and custom nicknames keep the chosen model and opt-in profile links', async ({
  page: p,
  browser,
}) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await load(p)
  await button(p, 'Add my tech').click()
  const field = p.locator('#device-name')
  await field.fill('iPhone Duo')
  await expect(p.locator('#choose-model')).toContainText('iPhone Duo')
  const image = p.locator('.viewer canvas')
  await expect(image).toHaveAttribute('data-model', 'duo')
  const source = () => image.evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const openImage = await source()
  await button(p, 'Fold').click()
  await expect.poll(source).not.toBe(openImage)
  const folded = await source()
  await button(p, 'Unfold').click()
  await expect.poll(source).toBe(openImage)
  await field.fill('Holiday surprise')
  await expect(image).toHaveAttribute('data-model', 'other')
  await p.locator('#choose-model').click()
  await p.getByRole('searchbox').fill('iphone duo')
  await p.locator('.gallery-item').filter({ hasText: 'iPhone Duo' }).click()
  await expect(field).toHaveValue('Holiday surprise')
  await expect(image).toHaveAttribute('data-model', 'duo')
  await p.getByRole('button', { name: /Profile tags/ }).click()
  await p.getByLabel('X handle').fill('@winter_dev')
  await p.getByLabel('GitHub handle').fill('https://example.org/snow')
  await button(p, 'Add to tree').click()
  await expect(p.getByRole('alert')).toContainText('valid GitHub username')
  await p.getByLabel('GitHub handle').fill('https://github.com/winter-code/')
  await button(p, 'Add to tree').click()
  await expect(p.getByText('Added to the tree!')).toBeVisible()
  await expect(p.locator('.highlighted canvas')).toHaveAttribute('data-model', 'duo')
  await button(p, 'View gift').click()
  await expect(image).toHaveAttribute('data-model', 'duo')
  await expect(p.locator('.profile-links a')).toHaveCount(2)
  const other = await browser.newPage()
  try {
    await other.goto(p.url())
    await expect(other.locator('.viewer canvas')).toHaveAttribute('data-model', 'duo')
    await expect(other.locator('.description h3')).toHaveText('Holiday surprise')
    await expect(other.locator('.category')).toContainText('iPhone Duo')
    await expect(other.getByRole('link', { name: 'X profile @winter_dev' })).toHaveAttribute(
      'href',
      'https://x.com/winter_dev',
    )
    await expect(other.getByRole('link', { name: 'GitHub profile @winter-code' })).toHaveAttribute(
      'href',
      'https://github.com/winter-code',
    )
    await expect(button(other, 'Edit')).toHaveCount(0)
    await button(other, 'Fold').click()
    await expect(button(other, 'Unfold')).toBeVisible()
    await button(other, 'Show on tree').click()
    await expect(other.locator('.highlighted canvas')).toHaveAttribute('data-model', 'duo')
    await button(other, 'All tech').click()
    await other.getByRole('searchbox').fill('@winter_dev')
    await expect(other.locator('.gallery-item')).toHaveCount(1)
    await other.getByRole('searchbox').fill('iPhone Duo')
    await expect(other.locator('.gallery-item canvas')).toHaveAttribute('data-model', 'duo')
  } finally {
    await other.close()
  }
  await button(p, 'Edit').click()
  await expect(image).toHaveAttribute('data-model', 'duo')
  expect(await source()).not.toBe(folded)
  await p.getByLabel('GitHub handle').fill('')
  await p.getByLabel('X handle').fill('')
  await field.fill('My iPhone Duo')
  await button(p, 'Save changes').click()
  await expect(p.getByText('Changes saved!')).toBeVisible()
  await p.reload()
  await expect(image).toHaveAttribute('data-model', 'duo')
  await expect(p.locator('.profile-links a')).toHaveCount(0)
  await button(p, 'Remove device').click()
  await button(p, 'Remove').click()
  await expect(p.getByText('Your first gift goes here')).toBeVisible()
  expect(errors).toEqual([])
})

test('identical MacBook Airs reveal different RAM on hover, focus and hold, with searchable profile tags', async ({
  page: p,
}) => {
  const data: Device[] = [16, 32, 64].map((ram, i) => ({
    kind: 'laptop',
    finish: 'silver',
    name: i === 2 ? 'MacBook Pro' : 'MacBook Air',
    id: 'air-' + i,
    owner: 'person-' + i,
    author: ['Sam', 'Dev', 'Rob'][i],
    createdAt: 10 - i,
    updatedAt: 10 - i,
    tags: i === 1 ? { github: 'snow-dev', x: 'snowday' } : undefined,
    note: '',
    specs: [
      { label: 'Chip', value: 'M4' },
      { label: 'Storage', value: '512 GB' },
      { label: 'Graphics', value: 'Integrated' },
      { label: 'Keyboard', value: 'US' },
      { label: 'Display', value: '13.6-inch' },
      { label: i === 0 ? 'Memory' : 'RAM', value: ram + ' GB' },
    ],
  }))
  await fixture(p, data)
  await load(p)
  const items = p.locator('.ornament')
  const tip = p.getByRole('tooltip')
  for (const [i, n] of [16, 32, 64, 16].entries()) {
    const item = items.nth(i % 3)
    await item.hover()
    await expect(tip).toContainText(n + ' GB')
    await expect(tip).toContainText(i === 2 ? 'MacBook Pro' : 'MacBook Air')
    await expect(item.locator('canvas')).toHaveAttribute('data-model', i === 2 ? 'mbPro' : 'mbAir')
    if (n === 32) {
      await expect(tip).toContainText('@snow-dev')
      await expect(tip).toContainText('@snowday')
    }
    const box = await tip.boundingBox()
    const viewport = p.viewportSize()!
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width)
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height)
  }
  await p.mouse.move(0, 0)
  await expect(tip).toHaveCount(0)
  await p.keyboard.press('Tab')
  await items.nth(1).focus()
  await expect(tip).toContainText('32 GB')
  await p.keyboard.press('Escape')
  await expect(tip).toHaveCount(0)
  const first = items.first()
  await first.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 5, isPrimary: true })
  await expect(tip).toContainText('16 GB')
  await first.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 5, isPrimary: true })
  await first.dispatchEvent('click', { detail: 1 })
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await expect(tip).toContainText('16 GB')
  await button(p, 'All tech').click()
  const results = p.locator('.gallery-item')
  await expect(results.nth(0)).toContainText('16 GB RAM')
  await expect(results.nth(1)).toContainText('32 GB RAM')
  await results.nth(0).hover()
  await expect(tip).toContainText('16 GB')
  await results.nth(1).hover()
  await expect(tip).toContainText('32 GB')
  await p.getByRole('searchbox').fill('MacBook Air 32GB')
  await expect(results).toHaveCount(1)
  await expect(results).toContainText('Dev')
  await p.getByRole('searchbox').fill('@snow-dev')
  await expect(results).toHaveCount(1)
  await results.click()
  await expect(p.locator('.description dd').last()).toHaveText('32 GB')
})

test('quick RAM entry publishes exact values on the ornament and retains generic choices', async ({
  page: p,
}) => {
  await load(p)
  await button(p, 'Add my tech').click()
  await p.locator('#device-name').fill('MacBook Air')
  const preview = p.locator('.viewer canvas')
  await expect(preview).toHaveAttribute('data-model', 'mbAir')
  await p.getByRole('button', { name: /Specs & note/ }).click()
  await button(p, '32 GB').click()
  await expect(p.getByLabel('Spec 1 value')).toHaveValue('32 GB')
  await button(p, '16 GB').click()
  await expect(p.getByLabel('Spec 1 value')).toHaveValue('16 GB')
  await button(p, 'Display').click()
  await p.getByLabel('Spec 2 value').fill('15-inch')
  await expect(preview).toHaveAttribute('data-variant', 'large')
  await button(p, 'Add to tree').click()
  await expect(p.getByText('Added to the tree!')).toBeVisible()
  await expect(p.locator('.highlighted')).toHaveCount(1)
  await p.locator('.highlighted').hover()
  await expect(p.getByRole('tooltip')).toContainText('16 GB')
  await p.locator('.highlighted').click()
  await button(p, 'Edit').click()
  await p.locator('#choose-model').click()
  await p.getByLabel('Filter models').selectOption('generic')
  await p.getByRole('searchbox').fill('Laptop')
  await p.locator('.gallery-item').first().click()
  await expect(preview).toHaveAttribute('data-model', 'laptop')
  await button(p, 'Save changes').click()
  await expect(p.getByText('Changes saved!')).toBeVisible()
  await p.reload()
  await expect(preview).toHaveAttribute('data-model', 'laptop')
  await button(p, 'Remove device').click()
  await button(p, 'Remove').click()
  await expect(p.getByText('Your first gift goes here')).toBeVisible()
})
