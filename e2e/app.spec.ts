import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { pathToFileURL } from 'node:url'
import { expect, test as base, type Page } from '@playwright/test'

/** A 1 by 1 image. Tests never load real map pictures, which would burden OpenStreetMap. */
const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')

/**
 * Each test gets its own server and empty in-memory database, so tests cannot affect each other.
 * Every test also fails on console errors or uncaught exceptions.
 */
const test = base.extend<{ consoleErrors: string[]; site: string }>({
  site: ['dist', { option: true }],
  baseURL: async ({ site }, use) => {
    const { createApp } = (await import(pathToFileURL('dist-server/app.js').href)) as {
      createApp: (options: { database: string; site: string }) => Server
    }
    const server = createApp({ database: ':memory:', site })
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
    await use(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)
    server.closeAllConnections()
    await new Promise((done) => server.close(done))
  },
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      await page.route('https://tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: TILE }))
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
    ['Map', 'Find the markets'],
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

test('dashboard ranks only verified, current prices and shows why others are left out', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the grid shows every commodity at once on wide screens only')
  await page.goto('/')
  await expect(page.getByText('Lowest and highest count verified prices only')).toBeVisible()
  const cells = await page.locator('table tbody td').allTextContents()
  expect(cells).toHaveLength(15)
  for (const cell of cells.filter((c) => /Lowest|Highest/.test(c))) expect(cell).not.toMatch(/Stale|Pending|Unverified/)
  expect(cells.some((c) => c.includes('Pending review'))).toBe(true)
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

test('lowest and highest match the prices on screen, with and without unranked ones', async ({ page }) => {
  await page.goto('/compare?commodity=onions&basis=olonka-retail')
  await expect(page.locator('li[data-market]')).toHaveCount(5)
  const check = async (includeAll: boolean) => {
    const rows = await page.locator('li[data-market]').evaluateAll((items) =>
      items.map((li) => ({ text: li.textContent ?? '', price: li.querySelector('.display')?.textContent ?? '' })),
    )
    const ranked = rows.filter((r) => includeAll || (r.text.includes('Verified') && !r.text.includes('Stale')))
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
  await page.getByLabel(/Also rank prices/).click()
  await expect(page.getByLabel(/Also rank prices/)).toBeChecked()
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
  await expect(page.getByText('not enough current, verified prices')).toBeVisible()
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
  await expect(page.getByText(/It is now the latest price for Techiman Market/)).toBeVisible()
  await expect(page.locator('dl')).toContainText('GH₵ 12.50 per olonka, retail')
  await expect(page.locator('dl')).toContainText('Pending review')
  await expect(page.locator('dl')).toContainText('<b>Late</b> afternoon')

  await page.getByRole('link', { name: 'Compare markets' }).click()
  await expect(row(page, 'techiman')).toContainText('GH₵ 12.50')
  await expect(row(page, 'techiman')).not.toContainText('Lowest')
  await page.getByLabel(/Also rank prices/).click()
  await expect(row(page, 'techiman')).toContainText('Lowest')
  await expect(page.getByText('Transport is not included')).toBeVisible()
  await row(page, 'techiman').getByRole('link').click()
  await expect(page.getByTestId('latest-price')).toHaveText('GH₵ 12.50')
  await expect(page.getByRole('table').last()).toContainText('Guest')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Prices' }).click()
  await expect(page.getByText('GH₵ 12.50').filter({ visible: true })).toHaveCount(2)
  await page.reload()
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

test('map shows city pins, then each market with its price and directions', async ({ page }) => {
  await page.goto('/map')
  const pin = (text: string) => page.locator('.pin', { hasText: text })
  await expect(pin('Accra')).toContainText('2 markets')
  await expect(pin('Kumasi')).toContainText('2 markets')
  await expect(pin('Techiman')).toContainText('GH₵')

  await pin('Accra').click()
  await expect(pin('Kaneshie')).toBeVisible()
  await pin('Makola').click()
  const makola = page.locator('[data-place="makola"]')
  await expect(page).toHaveURL(/market=makola/)
  await expect(makola.getByRole('button', { expanded: true })).toBeVisible()
  await expect(pin('Makola')).toContainText((await makola.locator('.display').textContent())!)
  await expect(makola.getByRole('link', { name: /Directions/ })).toHaveAttribute('href', /destination=5\.548\d*,-0\.206\d*$/)

  await page.getByRole('button', { name: 'Show all markets' }).click()
  await expect(pin('Accra')).toBeVisible()
  await page.locator('[data-place="kumasi-central"]').getByRole('button').click()
  await expect(page.getByText('under construction')).toBeVisible()
  await expect(pin('Kumasi Central')).toBeInViewport()
  await pick(page, 'Pepper')
  await expect(page.locator('[data-place="kumasi-central"]')).toContainText('GH₵ 51.00')
  await expect(pin('Kumasi Central')).toContainText('GH₵ 51.00')
})

test('the map page still helps when map pictures do not load', async ({ page, consoleErrors }) => {
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort())
  await page.goto('/map')
  await expect(page.getByText('The map picture did not load.')).toBeVisible()
  await expect(page.locator('[data-place]')).toHaveCount(5)
  expect(consoleErrors.every((e) => e.includes('ERR_FAILED'))).toBe(true)
  consoleErrors.length = 0
})

test('map pins work from the keyboard', async ({ page }) => {
  await page.goto('/map?market=techiman')
  await page.locator('.pin-anchor', { hasText: 'Techiman' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-place="techiman"]').getByRole('button', { expanded: true })).toBeVisible()
})

test.describe('motion', () => {
  test('prices settle on the right values, and every section ends fully visible', async ({ page }) => {
    await page.goto('/')
    const prices = page.locator('.display').filter({ hasText: 'GH₵', visible: true })
    await expect(prices.first()).toBeVisible()
    const still = await prices.allTextContents()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await pick(page, 'Wholesale')
    await expect(prices.first()).not.toHaveText(still[0]!)
    await pick(page, 'Retail')
    await expect.poll(() => prices.allTextContents()).toEqual(still)
    for (const section of await page.locator('.reveal').all()) {
      await section.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await expect(section).toHaveCSS('opacity', '1')
    }
  })

  test('a link to one market opens the map there', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/map?market=techiman')
    await expect(page.locator('.pin', { hasText: 'Techiman' })).toBeInViewport()
    await page.locator('[data-place="makola"]').getByRole('button').click()
    await expect(page.locator('.pin', { hasText: 'Makola' })).toBeInViewport()
  })

  test('people who ask for less motion get none', async ({ page }) => {
    for (const path of ['/', '/compare', '/commodities/onions', '/map']) {
      await page.goto(path)
      await expect(page.locator('.display').filter({ hasText: 'GH₵', visible: true }).first()).toBeVisible()
      expect(await page.evaluate(() => document.getAnimations().length), path).toBe(0)
    }
  })
})

test('a report that fails to send can be corrected and sent again', async ({ page, consoleErrors }) => {
  await page.goto('/report')
  await fillReport(page, '71')
  await page.route('**/api/reports', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()))
  await page.getByRole('button', { name: 'Submit report' }).click()
  await expect(page.getByText('Your report was not sent.')).toBeVisible()
  await page.unroute('**/api/reports')
  consoleErrors.length = 0
  await page.getByLabel('Price in Ghana cedis').fill('72')
  await page.getByRole('button', { name: 'Submit report' }).click()
  await expect(page.locator('dl')).toContainText('GH₵ 72.00')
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
    for (const path of ['/', '/?type=wholesale', '/compare', '/commodities/onions?basis=sack-wholesale&days=90', '/map?market=kumasi-central', '/report', '/guide']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByText('Loading price reports')).toHaveCount(0)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, path).toBeLessThanOrEqual(0)
      expect(await page.locator('body').innerText()).not.toMatch(/\$|USD/)
    }
  })
}

test.describe('demo version', () => {
  test.use({ site: 'dist-demo' })

  test('works without a backend and keeps a report in this browser', async ({ page }) => {
    const apiCalls: string[] = []
    await page.route('**/api/**', (route) => {
      apiCalls.push(route.request().url())
      return route.abort()
    })
    await page.goto('/report')
    await expect(page.getByText('saved only in this browser')).toBeVisible()
    await fillReport(page, '61.37')
    await page.getByRole('button', { name: 'Submit report' }).click()
    await expect(page.getByRole('heading', { name: 'Price report added' })).toBeVisible()

    await page.goto('/')
    await expect(page.getByText('61.37').filter({ visible: true }).first()).toBeVisible()
    await page.goto('/map')
    await expect(page.locator('.pin', { hasText: 'Accra' })).toBeVisible()
    expect(apiCalls).toEqual([])
  })
})
