import { test, expect, type Page } from '@playwright/test'
import en from '../src/locales/en.json' with { type: 'json' }
import fr from '../src/locales/fr.json' with { type: 'json' }
import ar from '../src/locales/ar.json' with { type: 'json' }
import type { Match } from '../src/lava/engine'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const start = (p: Page) => p.locator('dialog .lr-action').click()
const choose = (p: Page, code: string) => p.locator('header button[lang="' + code + '"]').click()
const read = async (p: Page): Promise<Match> =>
  p.evaluate(() => JSON.parse(sessionStorage.getItem('digit:v1:lava-match')!))
async function letter(p: Page, x: string) {
  await button(p, x).click()
  await p.locator('.lr-submit .lr-action').click()
}
async function secret(p: Page, word: string) {
  await p.locator('.lr-entry input').fill(word)
  await p.locator('.lr-center .lr-action').click()
}
async function offline(p: Page) {
  await p.goto('./')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  await p.getByRole('link', { name: 'Play Lava Rescue' }).click()
  await expect(button(p, en.lobby.create)).toBeDisabled()
}
test('online invitation, independent languages, locked letter recovery, verification and rematch', async ({
  page: a,
  browser,
  baseURL,
}) => {
  test.skip(!process.env.LIVE_PEER, 'Public signaling opt-in')
  const b = await browser.newPage({ viewport: { width: 375, height: 812 }, hasTouch: true })
  try {
    await a.goto('?game=lava')
    await button(a, en.lobby.create).click()
    await button(a, 'French').click()
    await button(a, 'Best of 3').click()
    await start(a)
    const code = await a.locator('.room-code strong').innerText({ timeout: 30000 })
    await a.screenshot({ path: test.info().outputPath('lobby.png') })
    await choose(a, 'fr')
    await b.goto(baseURL + '?room=' + code + '&game=lava')
    await expect(b.locator('.code')).toHaveValue(code)
    await b.locator('dialog .lr-choice').click()
    await button(b, 'Panda').click()
    await start(b)
    await choose(b, 'ar')
    await expect(b.locator('.lr-entry input')).toBeVisible({ timeout: 32000 })
    await expect(b.locator('.lr-tags')).toContainText(ar.lavaRescue.lang.fr)
    await secret(a, 'MAISON')
    await expect(a.getByText(fr.numbers.ready)).toBeVisible()
    await secret(b, 'Élève')
    await expect(a.locator('.lr-slots span')).toHaveCount(5)
    await expect(b.locator('.lr-slots span')).toHaveCount(6)
    expect((await read(a)).people[1].word).toBe('')
    expect((await read(b)).people[0].word).toBe('')
    await letter(a, 'E')
    await expect(a.locator('.lr-submit')).toContainText(fr.numbers.locked)
    await expect.poll(async () => (await read(b)).people[0].lock).toHaveLength(64)
    expect((await read(b)).people[0].letter).toBe('')
    await a.reload()
    await expect(a.locator('.lr-submit')).toContainText(fr.numbers.locked, { timeout: 38000 })
    await letter(b, 'M')
    await expect(a.locator('.lr-slots')).toHaveText('ÉÈE')
    await expect(b.locator('.lr-slots')).toHaveText('M')
    await expect(button(a, 'E')).toBeDisabled()
    await choose(a, 'en')
    await button(a, en.lavaRescue.theme).click()
    await button(a, en.lavaRescue.themes.temple).click()
    await button(a, en.common.ack).click()
    await expect(a.locator('.watch .lr-world')).toHaveClass(/env-temple/)
    await expect(b.locator('.watch .lr-world')).toHaveClass(/env-cave/)
    for (const [x, y] of [
      ['L', 'Z'],
      ['V', 'Y'],
    ]) {
      await letter(b, y)
      await letter(a, x)
    }
    await expect(a.locator('.lr-end')).toContainText(en.results.verified)
    await expect(b.locator('.lr-end')).toContainText(ar.results.verified)
    await expect(a.locator('.lr-end')).toContainText(en.results.win)
    await expect(b.locator('.lr-end')).toContainText(ar.results.loss)
    for (const p of [a, b]) {
      await expect(p.locator('.lr-answers bdi')).toHaveText(['MAISON', 'Élève'])
      await expect(p.locator('.lr-player strong')).toHaveText(['1', '0'])
    }
    await a.waitForTimeout(550)
    await a.screenshot({ path: test.info().outputPath('victory.png') })
    await b.screenshot({ path: test.info().outputPath('loss.png') })
    await button(a, en.four.ready).click()
    await button(b, ar.four.accept).click()
    for (const p of [a, b]) {
      await expect(p.locator('.lr-entry input')).toHaveValue('')
      const m = await read(p)
      expect(m.index).toBe(2)
      expect(m.score).toEqual([1, 0])
      expect(m.code).toBe(code)
    }
  } finally {
    await b.close()
  }
})
test('offline solo, customization, hints, history, effects, and match persistence', async ({
  page: p,
}) => {
  await offline(p)
  await button(p, en.lavaRescue.petLook).click()
  await expect(p.locator('.lr-pets button')).toHaveCount(8)
  await button(p, 'Baby dragon').click()
  await button(p, 'Crown').click()
  await button(p, 'Mint').click()
  await button(p, en.common.ack).click()
  await button(p, en.numbers.practice).click()
  await start(p)
  await expect(p.locator('.lr-stage .lr-dragon')).toHaveCount(1)
  const before = await read(p)
  for (let i = 0; i < 5; i++) {
    await button(p, en.lavaRescue.theme).click()
    await p.locator('.lr-themes button').nth(i).click()
    await button(p, en.common.ack).click()
    expect(await read(p)).toEqual(before)
  }
  await button(p, en.lavaRescue.hint).click()
  await expect(p.locator('.lr-key.removed')).toHaveCount(2)
  await expect(button(p, en.lavaRescue.hint)).toBeDisabled()
  const word = before.people[1].word.toUpperCase()

  const excluded = (await read(p)).people[0].removed
  const miss = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').find(
    (x) => !word.includes(x) && !excluded.includes(x)
  )!
  await letter(p, miss)
  await expect(p.locator('.lr-world')).toHaveAttribute('data-stage', '1')
  await expect(p.locator('.lr-key.miss')).toHaveText(miss)
  await p.reload()
  await expect(p.locator('.lr-world')).toHaveAttribute('data-mood', 'oops')
  await expect(button(p, miss)).toBeDisabled()
  for (const x of new Set(word)) await letter(p, x)
  await expect(p.locator('.lr-end')).toContainText(en.lavaRescue.solved)
  await button(p, en.numbers.history).click()
  await expect(p.locator('.lr-log span.miss')).toHaveCount(1)
  await button(p, en.common.close).click()
  await button(p, en.common.lobby).click()
  await button(p, en.common.stats).click()
  await expect(p.locator('.lr-stats strong').nth(1)).toHaveText('1')
})
test('private handovers and simultaneous solve in a local Arabic match', async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await offline(p)
  await button(p, en.four.local).click()
  await button(p, 'Arabic').click()
  await start(p)
  await p.locator('.lr-entry input').fill('سَمَا1')
  await expect(button(p, en.numbers.lock)).toBeDisabled()
  const word = 'تُوتَات'
  await secret(p, word)
  await expect(p.locator('.lr-entry')).toHaveCount(0)
  await expect(p.getByText(word)).not.toBeVisible()
  await button(p, en.common.ready).click()
  await expect(p.locator('.lr-entry input')).toHaveValue('')
  await secret(p, word)
  await choose(p, 'fr')
  await expect(p.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(p.locator('.lr-slots')).toHaveCSS('direction', 'rtl')
  await expect(p.locator('.lr-keys')).toHaveCSS('direction', 'rtl')
  await expect(p.locator('.lr-key')).toHaveCount(30)
  for (const [i, x] of ['ت', 'و', 'ا'].entries()) {
    await letter(p, x)
    await expect(p.locator('.lr-key')).toHaveCount(0)
    await button(p, fr.common.ready).click()
    await expect(p.locator('.lr-key[aria-pressed=true]')).toHaveCount(0)
    await letter(p, x)
    if (!i) await expect(p.locator('.lr-slots .known')).toHaveCount(3)
  }
  await expect(p.locator('.lr-end')).toContainText(fr.results.draw)
  await expect(p.locator('.lr-answers bdi')).toHaveText([word, word])
})
test('AI plays offline, secret suggestion, all languages and viewport sizes', async ({ page: p }) => {
  await offline(p)
  await button(p, en.common.ai).click()
  await p.locator('.lr-group').first().getByRole('button', { name: 'Hard' }).click()
  await p.locator('.lr-presets button').first().click()
  await start(p)
  await button(p, en.lavaRescue.suggest).click()
  await expect(p.locator('.lr-entry input')).toHaveValue(/^[A-Za-z]{4,6}$/)
  await button(p, en.numbers.lock).click()
  await letter(p, 'E')
  await expect(p.locator('.lr-summary')).toContainText('Round 2')
  const m = await read(p)
  expect(m.people[1].guesses).toHaveLength(1)
  expect(m.level).toBe('Hard')
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1280, 805],
  ]) {
    await p.setViewportSize({ width, height })
    for (const code of ['ar', 'en', 'fr']) {
      await choose(p, code)
      await expect(p.locator('.lr-slots')).toHaveCSS('direction', 'ltr')
      await expect(p.locator('.lr-keys')).toBeInViewport({ ratio: 0.999 })
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      expect(
        await p
          .locator('.lr-hearts')
          .evaluateAll((groups) => groups.every((group) => group.scrollWidth <= group.clientWidth + 1))
      ).toBe(true)
    }
    await expect(p.locator('.lr-world:visible')).toHaveCount(width >= 744 && height >= 565 ? 2 : 1)
  }
  expect(await read(p)).toEqual(m)
})
test('custom timer picks exactly one available letter, then the pet reaches its last life', async ({
  page: p,
}) => {
  await p.goto('?game=lava')
  await button(p, en.numbers.practice).click()
  await button(p, 'Custom').click()
  await button(p, 'Decrease · Lives').click()
  await button(p, 'Decrease · Lives').click()
  await button(p, '15 s').click()
  await start(p)
  await expect(p.locator('.lr-count.urgent')).toBeVisible({ timeout: 13000 })
  await expect(p.locator('.lr-summary')).toContainText('Round 2', { timeout: 7000 })
  const m = await read(p)
  expect(m.people[0].guesses).toHaveLength(1)
  const wrong = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').filter(
    (x) => !m.people[1].word.toUpperCase().includes(x) && x !== m.people[0].guesses[0].letter
  )
  for (const x of wrong.slice(0, m.people[0].guesses[0].hits.length ? 3 : 2)) await letter(p, x)
  await expect(p.locator('.lr-world')).toHaveAttribute('data-mood', 'panic')
  await letter(p, wrong[3])
  await expect(p.locator('.lr-end')).toContainText(en.lavaRescue.fell)
  await expect(p.locator('.lr-world')).toHaveAttribute('data-stage', '4')
})
