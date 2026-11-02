import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

async function setup(page, { fail = true, locale = 'en' } = {}) {
  const user = { id: 'a1000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'editor@example.test', app_metadata: { role: 'editor' }, user_metadata: {} }
  const expiresAt = Math.floor(Date.now() / 1000) + 3600
  const token = `${Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: user.id, exp: expiresAt, role: 'authenticated' })).toString('base64url')}.test`
  await page.addInitScript(({ session, locale }) => {
    localStorage.setItem('sb-preview-auth-auth-token', JSON.stringify(session))
    localStorage.setItem('a1-web-locale', locale)
    localStorage.setItem('a1-web-reduced-motion', 'true')
  }, { session: { access_token: token, refresh_token: 'test-refresh', expires_at: expiresAt, expires_in: 3600, token_type: 'bearer', user }, locale })
  const state = { fail, writes: 0, reads: 0 }
  const items = [{ id: 'ticket-2805', number: 2805, title: 'Timeout investigation', description: 'A1-2805 regression fixture.', type: 'bug', status: 'new', scope_kind: 'general', created_at: '2026-11-02T00:00:00Z', updated_at: '2026-11-02T00:00:00Z' }]
  await page.route('https://preview-auth.example/**', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname.endsWith('/user')) return route.fulfill({ json: user })
    if (url.pathname.endsWith('/backlog_items')) {
      if (request.method() === 'GET') {
        state.reads++
        if (state.fail) return route.fulfill({ status: 500, json: { code: '57014', message: 'canceling statement due to statement timeout' } })
        const before = Number(url.searchParams.get('number')?.replace('lt.', '') ?? Infinity)
        const limit = Number(url.searchParams.get('limit') ?? 100)
        return route.fulfill({ json: items.filter(item => item.number < before).sort((a, b) => b.number - a.number).slice(0, limit) })
      }
      state.writes++
      const item = { ...items[0], ...request.postDataJSON(), id: `seed-${state.writes}`, number: 2805 + state.writes }
      items.push(item)
      return route.fulfill({ json: item })
    }
    return route.fulfill({ json: request.headers().accept?.includes('object') || url.pathname.endsWith('/workspace_labels') ? null : [] })
  })
  return state
}

const loadError = page => page.getByRole('alert').filter({ hasText: 'Backlog could not be loaded' })

test('failed reads never seed tickets; translated retry works by keyboard across core themes and xs–xl', async ({ page }) => {
  const state = await setup(page)
  for (const theme of ['a1Light', 'a1Accessible', 'a1Heritage']) {
    for (const width of [375, 560, 768, 1280, 1536]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`/backlog?theme=${theme}`)
      const error = loadError(page)
      await expect(error).toBeVisible()
      await expect(error).toContainText('57014')
      expect(state.writes).toBe(0)
      const bounds = await error.boundingBox()
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1)
      await page.evaluate(() => document.fonts.ready)
      const scan = await new AxeBuilder({ page }).include('.a1-banner--error').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      expect(scan.violations).toEqual([])
    }
  }
  state.fail = false
  const retry = loadError(page).getByRole('button', { name: 'Try again', exact: true })
  await retry.focus()
  await expect(retry).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(loadError(page)).toHaveCount(0)
  await expect(page.getByText('Timeout investigation', { exact: true })).toBeVisible()
})

test('failed detail loads show a recoverable error instead of ticket not found', async ({ page }) => {
  const state = await setup(page)
  await page.goto('/backlog/A1-2805')
  await expect(loadError(page)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ticket not found' })).toHaveCount(0)
  expect(state.writes).toBe(0)
  state.fail = false
  await loadError(page).getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'A1-2805 — Timeout investigation' })).toBeVisible()
})

test('a failed later refresh keeps the previously loaded tickets', async ({ page }) => {
  const state = await setup(page, { fail: false })
  await page.goto('/backlog')
  await expect(page.getByText('Timeout investigation', { exact: true })).toBeVisible()
  // Navigate inside the app so the existing provider and its snapshot stay mounted.
  await page.evaluate(() => { history.pushState(null, '', '/account'); window.dispatchEvent(new PopStateEvent('popstate')) })
  await expect(page.getByRole('button', { name: 'Sync now', exact: true })).toBeVisible()
  state.fail = true
  const reads = state.reads
  await page.getByRole('button', { name: 'Sync now', exact: true }).click()
  await expect.poll(() => state.reads).toBeGreaterThan(reads)
  await page.evaluate(() => { history.pushState(null, '', '/backlog'); window.dispatchEvent(new PopStateEvent('popstate')) })
  await expect(loadError(page)).toBeVisible()
  await expect(page.getByText('Timeout investigation', { exact: true })).toBeVisible()
})

for (const [locale, title, retry] of [
  ['es', 'No se pudo cargar el backlog', 'Intentar de nuevo'],
  ['ar', 'تعذر تحميل قائمة المهام', 'حاول مرة أخرى'],
]) {
  test(`backlog failure uses the ${locale} labels on a narrow screen`, async ({ page }) => {
    await setup(page, { locale })
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/backlog')
    const banner = page.getByRole('alert').filter({ hasText: title })
    await expect(banner).toBeVisible()
    await expect(banner.getByRole('button', { name: retry, exact: true })).toBeVisible()
    const bounds = await banner.boundingBox()
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(376)
  })
}
