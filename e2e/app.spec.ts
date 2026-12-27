import { expect, test as base, type Page } from '@playwright/test'

/** Every test also fails on console errors or uncaught exceptions. */
const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      page.on('pageerror', (e) => errors.push(e.message))
      await use(errors)
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

/** Clicks the visible label, then waits: selections kept in the URL settle a tick after the click. */
async function pick(page: Page, name: string | RegExp) {
  const radio = page.getByRole('radio', { name })
  await page.locator('label').filter({ has: radio }).click()
  await expect(radio).toBeChecked()
}
const pesewas = (text: string) => Math.round(Number(text.replace(/[^\d.]/g, '')) * 100)
const row = (page: Page, market: string) => page.locator(`li[data-market="${market}"]`)

async function fillReport(page: Page, price: string) {
  await pick(page, 'Tomatoes')
  await page.getByLabel('Market', { exact: true }).selectOption('techiman')
  await pick(page, 'olonka')
  await pick(page, /^Retail/)
  await page.getByLabel('Price in Ghana cedis').fill(price)
  await page.getByRole('button', { name: 'Use current time' }).click()
}

test('navigation reaches every screen', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const [link, heading] of [
    ['Compare', 'Compare markets'],
    ['Trends', 'Tomatoes'],
    [/^Report/, 'Report a price'],
    ['Prices', 'Latest prices from the market'],
  ] as const) {
    await nav.getByRole('link', { name: link }).click()
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
  }
  await page.getByRole('link', { name: 'How to read these prices' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How to read these prices')
  await page.goto('/commodities/yams')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('We could not find that page')
})

test('dashboard switches sale type and shows a gap in the data', async ({ page, isMobile }) => {
  await page.goto('/')
  await expect(page.getByText('per olonka').filter({ visible: true }).first()).toBeVisible()
  await pick(page, 'Wholesale')
  if (isMobile) await pick(page, 'Pepper')
  await expect(page.getByText('per sack').filter({ visible: true }).first()).toBeVisible()
  await page.getByRole('link', { name: /No reports yet/ }).filter({ visible: true }).click()
  await expect(page.getByLabel('Market', { exact: true })).toHaveValue('kaneshie')
  await expect(page.getByRole('radio', { name: 'Pepper' })).toBeChecked()
})

test('lowest and highest match the prices on screen, with and without stale ones', async ({ page }) => {
  await page.goto('/compare?commodity=onions&basis=olonka-retail')
  await expect(page.locator('li[data-market]')).toHaveCount(5)
  const check = async (includeStale: boolean) => {
    const rows = await page.locator('li[data-market]').evaluateAll((items) =>
      items.map((li) => ({ text: li.textContent ?? '', price: li.querySelector('.display')?.textContent ?? '' })),
    )
    const ranked = rows.filter((r) => includeStale || !r.text.includes('Stale'))
    const values = ranked.map((r) => pesewas(r.price))
    for (const r of rows) {
      const counted = ranked.includes(r)
      expect(r.text.includes('Lowest')).toBe(counted && pesewas(r.price) === Math.min(...values))
      expect(r.text.includes('Highest')).toBe(counted && pesewas(r.price) === Math.max(...values))
    }
    return rows
  }
  const rows = await check(false)
  expect(rows.some((r) => r.text.includes('Stale'))).toBe(true)
  await page.getByLabel(/Include stale prices/).click()
  await expect(page.getByLabel(/Include stale prices/)).toBeChecked()
  await check(true)
})

test('bar lengths are in proportion to prices at every width', async ({ page }) => {
  await page.goto('/compare?commodity=onions&basis=olonka-retail')
  await expect(page.locator('li[data-market]')).toHaveCount(5)
  for (const width of [320, 390, 768, 820, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    const bars = await page.locator('li[data-market]').evaluateAll((items) =>
      items.map((li) => ({
        width: li.querySelector('[data-bar]')!.getBoundingClientRect().width,
        price: li.querySelector('.display')!.textContent ?? '',
      })),
    )
    expect(bars).toHaveLength(5)
    const perPesewa = bars.map((b) => b.width / pesewas(b.price))
    expect(Math.max(...perPesewa) / Math.min(...perPesewa), `at ${width}px`).toBeLessThan(1.02)
  }
})

test('comparison keeps units apart and filters markets', async ({ page }) => {
  await page.goto('/compare')
  await pick(page, /One crate/)
  await expect(page.locator('li[data-market]').first()).toContainText('per crate')
  await expect(page.locator('ol')).not.toContainText('olonka')
  await page.getByLabel('Makola').click()
  await expect(page.locator('li[data-market]')).toHaveCount(4)
  await page.goto('/compare?markets=')
  await expect(page.getByRole('heading', { name: 'No markets selected' })).toBeVisible()
  await page.goto('/compare?commodity=pepper&basis=kg-retail')
  await expect(page.getByText('not enough current prices')).toBeVisible()
})

test('trend chart ends on the displayed latest price and agrees with the history table', async ({ page }) => {
  await page.goto('/commodities/pepper?basis=olonka-retail&market=makola&days=30')
  const latest = (await page.getByTestId('latest-price').textContent())!
  const chart = page.getByRole('slider')
  expect(await chart.getAttribute('aria-valuetext')).toContain(latest)
  const points = Number(await chart.getAttribute('aria-valuemax'))
  const showAll = page.getByRole('button', { name: /Show all/ })
  if (await showAll.isVisible()) await showAll.click()
  const table = page.getByRole('table').last()
  await expect(table.locator('tbody tr')).toHaveCount(points)
  await expect(table.locator('tbody tr').first()).toContainText(latest)
  await chart.focus()
  await page.keyboard.press('Home')
  await expect(chart).toHaveAttribute('aria-valuenow', '1')
  await expect(table.locator('tbody tr').last()).toContainText((await chart.getAttribute('aria-valuetext'))!.split(',')[0]!)
  await page.getByRole('button', { name: 'Techiman' }).click()
  await expect(page.getByRole('heading', { name: 'Latest reported price, Techiman Market' })).toBeVisible()
  await pick(page, '7 days')
  await expect(page).toHaveURL(/days=7/)
})

test('form explains every missing or invalid field', async ({ page }) => {
  await page.goto('/report')
  await page.getByRole('button', { name: 'Submit report' }).click()
  for (const message of ['Choose a commodity.', 'Choose the market', 'Choose what the price is for', 'Choose retail', 'Enter the price in Ghana', 'Enter the date']) {
    await expect(page.getByText(message)).toBeVisible()
  }
  await expect(page.getByRole('radio', { name: 'Tomatoes' })).toBeFocused()
  await fillReport(page, '-4')
  await page.getByRole('button', { name: 'Submit report' }).click()
  await expect(page.getByText('Price must be more than zero.')).toBeVisible()
  await expect(page.getByLabel('Price in Ghana cedis')).toBeFocused()
})

test('a submitted report appears in every view', async ({ page }) => {
  await page.goto('/report')
  await fillReport(page, '12.5')
  await page.getByLabel(/Notes/).fill('<b>Late</b> afternoon')
  await page.getByRole('button', { name: 'Submit report' }).click()
  await expect(page.getByRole('heading', { name: 'Price report added' })).toBeFocused()
  await expect(page.getByText('It is now the latest price for Techiman Market.')).toBeVisible()
  await expect(page.locator('dl')).toContainText('GH₵ 12.50 per olonka, retail')
  await expect(page.locator('dl')).toContainText('Pending review')
  await expect(page.locator('dl')).toContainText('<b>Late</b> afternoon')

  await page.getByRole('link', { name: 'Compare markets' }).click()
  await expect(row(page, 'techiman')).toContainText('GH₵ 12.50')
  await expect(row(page, 'techiman')).toContainText('Lowest')
  await row(page, 'techiman').getByRole('link').click()
  await expect(page.getByTestId('latest-price')).toHaveText('GH₵ 12.50')
  await expect(page.getByRole('table').last()).toContainText('You')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Prices' }).click()
  await expect(page.getByText('GH₵ 12.50').filter({ visible: true })).toHaveCount(2)
})

test('an older sighting does not replace the latest price, and repeats are flagged', async ({ page }) => {
  await page.goto('/report')
  await fillReport(page, '99')
  const old = new Date(Date.now() - 10 * 86_400_000).toISOString().slice(0, 16)
  await page.getByLabel('When did you see this price?').fill(old)
  await page.getByRole('button', { name: 'Submit report' }).click()
  await expect(page.getByText('already has a more recent price')).toBeVisible()

  await page.getByRole('button', { name: 'Report another price' }).click()
  await fillReport(page, '99')
  await page.getByLabel('When did you see this price?').fill(old)
  await page.getByRole('button', { name: 'Submit report' }).click()
  await expect(page.getByText('This price is already reported.')).toBeVisible()
  await page.getByRole('button', { name: 'Submit anyway' }).click()
  await expect(page.getByRole('heading', { name: 'Price report added' })).toBeVisible()
})

test('empty and error states offer a way forward', async ({ page }) => {
  await page.goto('/?mock=empty')
  await expect(page.getByRole('heading', { name: 'No prices reported yet' })).toBeVisible()
  await page.goto('/?mock=error')
  await expect(page.getByRole('heading', { name: 'Price reports did not load' })).toBeVisible()
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'Price reports did not load' })).toBeVisible()
})

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`no screen scrolls sideways or shows another currency at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const path of ['/', '/?type=wholesale', '/compare', '/commodities/onions?basis=sack-wholesale&days=90', '/report', '/guide']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByText('Loading price reports')).toHaveCount(0)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, path).toBeLessThanOrEqual(0)
      expect(await page.locator('body').innerText()).not.toMatch(/\$|USD/)
    }
  })
}
