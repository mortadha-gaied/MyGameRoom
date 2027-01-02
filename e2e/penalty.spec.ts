import { test, expect, type Page } from '@playwright/test'
import en from '../src/locales/en.json' with { type: 'json' }
import ar from '../src/locales/ar.json' with { type: 'json' }
import fr from '../src/locales/fr.json' with { type: 'json' }
import type { Match, Direction } from '../src/penalty/engine'
const pd = en.penaltyDuel
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const club = (p: Page, code: string) => p.locator('[data-club="' + code + '"]')
const choose = (p: Page) => p.locator('.pd-pick-end .pd-action').click()
const start = (p: Page) => p.locator('.pd-config .pd-action').click()
const flags = (p: Page, key: string) => p.locator('header button[lang="' + key + '"]').click()
const read = async (p: Page): Promise<Match> =>
  p.evaluate(() => JSON.parse(sessionStorage.getItem('digit:v1:penalty-match')!))
const spot = (p: Page, d: Direction) => p.locator('[data-spot="' + d + '"]')
async function confirm(p: Page, d: Direction) {
  await spot(p, d).click()
  await p.locator('.pd-deck .pd-action').click()
}
async function offline(p: Page) {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.goto('./')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  await p.getByRole('link', { name: 'Play Penalty Duel' }).click()
  await expect(btn(p, en.lobby.create)).toBeDisabled()
}
test('club registry, original kits, filtering, favorites and EST stars', async ({ page: p }) => {
  await offline(p)
  await btn(p, en.common.ai).click()
  const cards = p.locator('[data-club]')
  await expect(cards).toHaveCount(33)
  expect(
    await cards.evaluateAll((xs) => xs.slice(0, 4).map((x) => x.getAttribute('data-club')))
  ).toEqual(['EST', 'CA', 'CSS', 'ESS'])
  for (const where of [
    club(p, 'EST').locator(':scope > .pd-badge'),
    club(p, 'EST').locator('.pd-shirt'),
    p.locator('.pd-team-detail'),
    p.locator('.pd-figure'),
  ]) {
    await expect(where.locator('[data-stars="3"] path')).toHaveCount(3)
    await expect(where.locator('[data-stars="4"] path')).toHaveCount(4)
  }
  const model = p.locator('.pd-model .pd-athlete')
  await expect(model).toHaveAttribute('data-color', '#ed1832')
  await btn(p, pd.keeper).click()
  await expect(model).toHaveAttribute('data-color', '#15edb2')
  await btn(p, pd.field).click()
  await p.locator('.pd-search select').selectOption('GB')
  await expect(cards).toHaveCount(7)
  await p.locator('.pd-search input').fill('ars')
  await expect(cards).toHaveCount(1)
  await club(p, 'ARS').click()
  await expect(model).toHaveAttribute('data-team', 'ARS')
  await expect(model).toHaveAttribute('data-color', '#e91732')
  await p.locator('.pd-fav').click()
  await p.locator('.pd-search input').clear()
  await p.locator('.pd-search select').selectOption('')
  await btn(p, pd.favorites).click()
  await expect(cards).toHaveCount(1)
  await choose(p)
  await btn(p, en.common.Hard).click()
  await btn(p, pd.format[10]).click()
  await start(p)
  await p.locator('.pd-intro button').click()
  const s = await read(p)
  expect(s.level).toBe('Hard')
  expect(s.rules.kicks).toBe(10)
  expect(s.teams[0]).toBe('ARS')
  await confirm(p, 'br')
  await expect(p.locator('.pd-status')).toContainText('Kick 2')
  expect((await read(p)).log).toHaveLength(1)
})
test('offline practice supports Arabic coordinates, touch screens and independent stadium changes', async ({
  page: p,
}) => {
  await offline(p)
  await btn(p, pd.practice).click()
  await choose(p)
  await start(p)
  await p.locator('.pd-intro button').click()
  const before = await read(p)
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height })
    for (const [code, words] of [
      ['ar', ar.penaltyDuel],
      ['fr', fr.penaltyDuel],
      ['en', pd],
    ] as const) {
      await flags(p, code)
      await expect(spot(p, 'tl')).toHaveAccessibleName(words.dir.tl)
      const rects = await p
        .locator('.pd-target')
        .evaluateAll((nodes) => nodes.map((x) => x.getBoundingClientRect().toJSON()))
      expect(rects).toHaveLength(5)
      expect(rects[0].x).toBeLessThan(rects[2].x)
      expect(rects[3].x).toBeLessThan(rects[4].x)
      expect(rects[2].y).toBeLessThan(rects[4].y)
      expect(
        rects.every(
          (r) => r.width >= 40 && r.left >= 0 && r.right <= width && r.top > 0 && r.bottom < height
        )
      ).toBe(true)
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      await expect(p.locator('.pd-deck .pd-action')).toBeInViewport({ ratio: 0.99 })
    }
  }
  for (let j = 0; j < 5; j++) {
    await btn(p, pd.stadium).click()
    await p.locator('.pd-venue').nth(j).click()
    await expect(p.locator('.pd-stands')).toHaveCSS('background-image', /penalty-/)
  }
  expect(await read(p)).toEqual(before)
  await confirm(p, 'tr')
  await expect(p.locator('.pd-status')).toContainText('Kick 2')
  await p.reload()
  expect((await read(p)).log).toHaveLength(1)
})
test('private handovers, saves, sudden death, win and alternating rematch', async ({ page: p }) => {
  await offline(p)
  await btn(p, en.four.local).click()
  await choose(p)
  await club(p, 'EST').click()
  await choose(p)
  await btn(p, pd.format[3]).click()
  await start(p)
  await expect(p.locator('.pd-intro .pd-model')).toHaveCount(2)
  await btn(p, pd.skip).click()
  const m = await read(p)
  expect(m.teams).toEqual(['EST', 'EST'])
  for (const d of ['tl', 'tr', 'center', 'br', 'bl', 'tl', 'br', 'center'] as const) {
    const prior = (await read(p)).log.length
    await expect(p.locator('.pd-role b')).toHaveText(pd.shooting)
    await spot(p, 'center').click()
    await confirm(p, d)
    await expect(p.locator('.pd-target')).toHaveCount(0)
    await expect(p.locator('.pd-pass')).not.toContainText(pd.dir[d])
    await btn(p, en.common.ready).click()
    await expect(p.locator('.pd-role b')).toHaveText(pd.defending)
    await expect(p.locator('.pd-target[aria-pressed=true]')).toHaveCount(0)
    await confirm(p, prior === 6 ? 'tl' : d)
    await expect(p.locator('.pd-call')).toHaveText(prior === 6 ? pd.goal : pd.saved)
    if (prior === 5) await expect(p.locator('.pd-status')).toContainText(pd.sudden)
  }
  await expect(p.locator('.pd-result')).toBeVisible()
  await expect(p.locator('.pd-banner [data-stars="4"] path')).toHaveCount(4)
  await btn(p, pd.history).click()
  await expect(p.locator('.pd-record > div')).toHaveCount(9)
  await btn(p, en.common.close).click()
  await btn(p, en.results.rematch).click()
  expect((await read(p)).first).not.toBe(m.first)
  expect((await read(p)).log).toHaveLength(0)
})
test('online lock privacy, reconnect, verified result and best of three across languages', async ({
  page: a,
  browser,
  baseURL,
}) => {
  test.skip(!process.env.LIVE_PEER, 'Public PeerJS opt-in')
  const b = await browser.newPage({ viewport: { width: 375, height: 812 }, hasTouch: true })
  try {
    for (const p of [a, b]) await p.emulateMedia({ reducedMotion: 'reduce' })
    await a.goto('?game=penalty')
    await btn(a, en.lobby.create).click()
    await choose(a)
    await btn(a, pd.format[3]).click()
    await btn(a, 'Best of 3').click()
    await start(a)
    const code = await a.locator('.room-code strong').innerText({ timeout: 30000 })
    await b.goto(baseURL + '?room=' + code + '&game=penalty')
    await club(b, 'CA').click()
    await choose(b)
    await expect(b.locator('.code')).toHaveValue(code)
    await start(b)
    for (const p of [a, b]) await expect(p.locator('.pd-target')).toHaveCount(5, { timeout: 30000 })
    await flags(a, 'fr')
    await flags(b, 'ar')
    const first = (await read(a)).first
    for (let j = 0; j < 4; j++) {
      await confirm(a, 'tl')
      await expect.poll(async () => (await read(b)).locks[0]).toHaveLength(64)
      expect((await read(b)).choice).toBeNull()
      if (!j) {
        await a.reload()
        await expect(a.locator('.pd-deck .pd-action')).toBeDisabled({ timeout: 38000 })
        expect((await read(a)).choice).toBe('tl')
      }
      await confirm(b, j % 2 === first ? 'br' : 'tl')
      await expect.poll(async () => (await read(a)).log.length).toBe(j + 1)
      await expect.poll(async () => (await read(b)).log.length).toBe(j + 1)
      expect((await read(a)).log).toEqual((await read(b)).log)
    }
    for (const p of [a, b]) {
      await expect(p.locator('.pd-result')).toBeVisible()
      await expect(p.locator('.pd-final b')).toHaveText('2 – 0')
      expect((await read(p)).wins).toEqual([1, 0])
    }
    await a.screenshot({ path: test.info().outputPath('winner.png'), fullPage: true })
    await b.screenshot({ path: test.info().outputPath('defeat.png'), fullPage: true })
    await a.locator('.pd-result .pd-action').click()
    await b.locator('.pd-result .pd-action').click()
    for (const p of [a, b]) {
      await expect(p.locator('.pd-target')).toHaveCount(5)
      const m = await read(p)
      expect(m.index).toBe(2)
      expect(m.first).not.toBe(first)
      expect(m.wins).toEqual([1, 0])
      expect(m.code).toBe(code)
    }
  } finally {
    await b.close()
  }
})
test('animated kick hides targets and updates the score only at impact', async ({ page: p }) => {
  await p.goto('?game=penalty')
  await btn(p, en.four.local).click()
  await choose(p)
  await choose(p)
  await start(p)
  await btn(p, pd.skip).click()
  await confirm(p, 'tl')
  await btn(p, en.common.ready).click()
  await confirm(p, 'br')
  await expect(p.locator('.pd-target')).toHaveCount(0)
  await expect(p.locator('.pd-scoreline strong')).toHaveText('0–0')
  const m = await read(p)
  expect(m.log[0]).toEqual({ taker: m.first, shot: 'tl', dive: 'br', goal: true })
  await expect(p.locator('.pd-call')).toHaveText(pd.goal)
  await expect(p.locator('.pd-scoreline strong')).toHaveText(m.first ? '0–1' : '1–0')
  await expect(p.locator('.pd-dots .scored')).toHaveCount(1)
  await expect(p.locator('.pd-target')).toHaveCount(5)
  await expect(p.locator('.pd-role b')).toHaveText(pd.shooting)
})
