import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import type { Device } from '../src/lib/devices'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function load(p: Page) {
  const ready = p.waitForResponse((r) => r.url().endsWith('/api/tree'))
  await p.goto('/')
  expect((await ready).ok()).toBe(true)
  await expect(p.locator('.ornament').first()).toBeVisible()
}

test('share, reload, visit the public profile, edit, remove', async ({ page: p, browser }) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await load(p)
  await button(p, 'My tech').click()
  await expect(p.getByText('Your first gift goes here')).toBeVisible()
  await p.getByRole('dialog').getByText('Add my tech').click()
  await p.getByPlaceholder('e.g. Steam Deck OLED').fill('Luna’s Steam Deck OLED')
  await expect(p.getByLabel('3D model', { exact: true })).toHaveValue('handheld')
  await p.getByRole('radio', { name: 'Sky' }).check()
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
  await button(p, 'Inspect Pocket arcade').click()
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
  await expect(p.locator('.description h3')).toHaveText('Midnight phone')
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
    await p.reload()
    await expect(button(p, 'Inspect Gift 8')).toBeVisible()
    await button(p, 'Next branches').click()
    await expect(button(p, 'Inspect Gift 0')).toBeVisible()
    await button(p, 'All tech').click()
    await expect(p.locator('.gallery-item')).toHaveCount(9)
  } finally {
    for (const device of devices)
      await p.request.delete('/api/tree', { data: { id: device.id, updatedAt: device.updatedAt } })
  }
})

test('check key interactive views for accessibility violations', async ({ page: p }) => {
  await load(p)
  const problems: string[] = []
  for (const route of ['', '#new', '#tech/example-headphones', '#all', '#help']) {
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
