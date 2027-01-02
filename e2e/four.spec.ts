import { test, expect, type Page } from '@playwright/test'
import en from '../src/locales/en.json' with { type: 'json' }
import fr from '../src/locales/fr.json' with { type: 'json' }
import ar from '../src/locales/ar.json' with { type: 'json' }

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const col = (p: Page, i: number) => p.locator('[data-column="' + i + '"]')
const saved = (p: Page) => p.evaluate(() => sessionStorage.getItem('digit:v1:four-match'))
const choose = (p: Page, locale: string) => p.locator('header button[lang="' + locale + '"]').click()
const start = (p: Page) => p.getByRole('dialog').locator('.fr-action').click()
async function offline(p: Page) {
  await p.goto('./')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  await p.getByRole('link', { name: 'Play Four in a Row' }).click()
  await expect(button(p, en.lobby.create)).toBeDisabled()
}

test('offline AI runs in a worker with reduced motion, then resumes from session storage', async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await offline(p)
  await button(p, en.common.ai).click()
  await button(p, en.common.Hard).click()
  await button(p, en.common.p1).click()
  await start(p)
  const worker = p.waitForEvent('worker', { timeout: 8000 })
  await col(p, 2).tap()
  expect((await worker).url()).toContain('worker-')
  await expect(p.locator('.fr-piece')).toHaveCount(2)
  await expect(p.locator('.fr-board')).not.toHaveClass(/animate-last/)
  await expect(col(p, 0)).toBeEnabled()
  await p.reload()
  await expect(p.locator('.fr-piece')).toHaveCount(2)
  await expect(p.locator('.fr-turn')).toContainText(en.four.yours)
})

test('offline local series, language and cosmetic independence, winning line and review', async ({
  page: p,
}) => {
  await offline(p)
  await button(p, en.four.local).click()
  await button(p, 'Best of 3').click()
  await button(p, en.common.p1).click()
  await start(p)
  await col(p, 0).tap()
  await expect(p.locator('.fr-piece.falling')).toHaveCount(1)
  await expect(col(p, 1)).toBeDisabled()
  await expect(col(p, 1)).toBeEnabled()
  const state = await saved(p)
  await button(p, en.four.style).click()
  for (let i = 0; i < 5; i++) {
    await p.locator('.fr-skin').nth(i).click()
    await p.locator('.fr-materials button').nth(i).click()
    expect(await saved(p)).toBe(state)
  }
  await button(p, en.four.symbols).click()
  await button(p, en.common.close).click()
  await choose(p, 'fr')
  await expect(p.locator('.fr-top strong')).toHaveText(fr.home.four)
  await choose(p, 'ar')
  await expect(p.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(p.locator('.fr-board')).toHaveCSS('direction', 'ltr')
  expect((await col(p, 0).boundingBox())!.x).toBeLessThan((await col(p, 6).boundingBox())!.x)
  expect(await saved(p)).toBe(state)
  await choose(p, 'en')
  for (const n of [1, 0, 1, 0, 1, 0]) await col(p, n).click()
  await expect(p.locator('.fr-hole.winner')).toHaveCount(4)
  await expect(p.locator('.fr-join line')).toHaveCount(1)
  await expect(p.locator('.fr-person b')).toHaveText(['1', '0'])
  await expect(col(p, 2)).toBeDisabled()
  await button(p, en.four.review).click()
  await button(p, en.four.prev).click()
  await expect(p.locator('.fr-piece')).toHaveCount(6)
  await expect(p.locator('.fr-join')).toHaveCount(0)
  await button(p, en.four.forward).click()
  await button(p, en.four.finishReview).click()
  await button(p, en.four.next).click()
  await expect(p.locator('.fr-turn')).toContainText('Player 2')
  await expect(p.locator('.fr-person b')).toHaveText(['1', '0'])
  await expect(p.locator('.fr-piece')).toHaveCount(0)
  await expect(p.locator('.fr-app')).toHaveClass(/fr-galaxy/)
})

test('custom dimensions, touch layout and timed auto-drop', async ({ page: p }) => {
  await p.goto('?game=four')
  await button(p, en.four.custom).click()
  for (const [i, n] of [3, 2, 2].entries()) {
    for (let k = 0; k < n; k++)
      await p.locator('.fr-steppers .fr-row').nth(i).locator('button').last().click()
  }
  await button(p, '15 s').click()
  await start(p)
  await expect(p.locator('.fr-hole')).toHaveCount(80)
  await expect(p.locator('.fr-meta')).toContainText('Connect 6')
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [844, 390],
    [768, 1024],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height })
    await expect(p.locator('.fr-frame')).toBeInViewport({ ratio: 0.999 })
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await expect(p.locator('.fr-clock.urgent')).toBeVisible({ timeout: 14000 })
  await expect(p.locator('.fr-piece')).toHaveCount(1, { timeout: 7000 })
  await expect(p.locator('.fr-hole').nth(74).locator('.fr-piece')).toHaveCount(1)
  await expect(p.locator('.fr-details')).toContainText('Time up')
})

test('online French and Tunisian Arabic peers agree after reconnect, victory and rematch', async ({
  page: host,
  browser,
  baseURL,
}) => {
  test.skip(!process.env.LIVE_PEER, 'Public signaling opt-in')
  const guest = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true })
  try {
    await host.goto('?game=four')
    await button(host, en.lobby.create).click()
    await button(host, en.common.p1).click()
    await start(host)
    const code = await host.locator('.room-code strong').innerText({ timeout: 30000 })
    await choose(host, 'fr')
    await guest.goto(baseURL + '?room=' + code + '&game=four')
    await expect(guest.locator('.code')).toHaveValue(code)
    await start(guest)
    await choose(guest, 'ar')
    await expect(col(host, 0)).toBeEnabled({ timeout: 32000 })
    await expect(col(guest, 0)).toBeDisabled()
    await button(guest, ar.four.style).click()
    await guest.locator('.fr-skin.fr-ocean').click()
    await button(guest, ar.common.close).click()
    await expect(host.locator('.fr-app')).toHaveClass(/fr-midnight/)
    await col(host, 0).click()
    await expect(guest.locator('.fr-hole').nth(35).locator('.fr-piece')).toHaveCount(1)
    await col(guest, 1).click()
    await expect(host.locator('.fr-piece')).toHaveCount(2)
    await guest.reload()
    await expect(guest.locator('.fr-piece')).toHaveCount(2, { timeout: 36000 })
    await expect(guest.locator('.fr-app')).toHaveClass(/fr-ocean/)
    for (const p of [host, guest, host, guest, host]) await col(p, p === host ? 0 : 1).click()
    await expect(host.locator('.fr-result')).toContainText(fr.results.win)
    await expect(guest.locator('.fr-result')).toContainText(ar.results.loss)
    for (const p of [host, guest]) {
      await expect(p.locator('.fr-hole.winner')).toHaveCount(4)
      await expect(p.locator('.fr-person b')).toHaveText(['1', '0'])
    }
    await host.waitForTimeout(1100)
    await host.screenshot({ path: test.info().outputPath('victory.png') })
    await guest.screenshot({ path: test.info().outputPath('defeat.png') })
    await button(host, fr.results.request).click()
    await button(guest, ar.four.accept).click()
    await expect(col(guest, 3)).toBeEnabled()
    await expect(col(host, 3)).toBeDisabled()
    await col(guest, 3).click()
    await expect(host.locator('.fr-piece')).toHaveCount(1)
    await expect(host.locator('.fr-person b')).toHaveText(['0', '0'])
  } finally {
    await guest.close()
  }
})

test('a full custom board is a draw, recorded once across refresh', async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.goto('?game=four')
  await button(p, en.four.custom).click()
  for (const [i, n] of [3, 2].entries()) {
    for (let k = 0; k < n; k++)
      await p.locator('.fr-steppers .fr-row').nth(i).locator('button').first().click()
  }
  await button(p, en.common.p1).click()
  await start(p)
  for (const c of [0, 2, 1, 3, 2, 0, 3, 1, 0, 2, 1, 3, 2, 0, 3, 1]) await col(p, c).click()
  await expect(p.locator('.fr-result.tie')).toContainText(en.results.draw)
  await expect(p.locator('.fr-person b')).toHaveText(['0', '0'])
  await expect(p.locator('.fr-column:enabled')).toHaveCount(0)
  await p.reload()
  await expect(p.locator('.fr-result.tie')).toBeVisible()
  await button(p, en.four.next).click()
  await expect(p.locator('.fr-turn')).toContainText('Player 2')
  await button(p, en.common.leave).click()
  await button(p, en.results.leave).click()
  await button(p, en.common.stats).click()
  await expect(p.locator('.fr-stats b').first()).toHaveText('1')
  await expect(p.locator('.fr-stats b').nth(3)).toHaveText('1')
  await expect(p.locator('.fr-stats b').nth(6)).toHaveText('16')
})
