import { test, expect, type Page } from '@playwright/test'
import en from '../src/locales/en.json' with { type: 'json' }
import fr from '../src/locales/fr.json' with { type: 'json' }
import ar from '../src/locales/ar.json' with { type: 'json' }

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const choose = async (p: Page, lang: string) => {
  const group = p.locator('.language:not(.expanded)')
  const flag = group.locator('button[lang="' + lang + '"]')
  await flag.click()
  await expect(flag).toHaveAttribute('aria-pressed', 'true')
  await expect(group.locator('[aria-pressed="true"]')).toHaveCount(1)
}
async function enter(p: Page, n: string) {
  for (const d of n) await button(p, d).click()
  await p.locator('.keypad .primary').click()
}
test('offline setup, custom lengths, visibility, repeated digits and language persistence', async ({
  page: p,
  context,
}) => {
  await p.goto('./')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await p.getByRole('link', { name: 'Play Higher or Lower' }).click()
  await expect(button(p, 'Create Room')).toBeDisabled()
  const presets = p.getByLabel('Match preset')
  await presets.selectOption('custom')
  await p.getByLabel('Number of digits').selectOption('1')
  await expect(p.locator('.range')).toContainText('1–9')
  await presets.selectOption('9')
  await button(p, 'Play vs AI').click()
  await button(p, 'Hard').click()
  await button(p, 'Start game').click()
  await expect(button(p, '0')).toBeDisabled()
  await button(p, 'Random number').click()
  await expect(p.locator('.inputs')).toHaveText(/^[1-9][0-9]{8}$/)
  await button(p, 'Hide my secret').click()
  await expect(p.locator('.inputs')).toHaveText('•••••••••')
  await button(p, 'Show my secret').click()
  await button(p, 'Clear').click()
  await enter(p, '711111111')
  await choose(p, 'ar')
  await expect(p.locator('.inputs')).toHaveCSS('direction', 'ltr')
  await enter(p, '444444444')
  await expect(p.locator('.higher-entry b')).toHaveText('444444444')
  await p.reload()
  await expect(p.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(p.locator('.higher-entry b')).toHaveText('444444444')
  await choose(p, 'fr')
  await expect(p.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(p.locator('.history-tabs button').first()).toHaveText(fr.higherOrLower.mine)
  await p.locator('.history-tabs button').last().click()
  await expect(p.locator('.higher-entry b')).toHaveText('549999999')
})
test('online Higher or Lower between French and Arabic players, reconnect, simultaneous finish, rematch', async ({
  page: host,
  browser,
  baseURL,
}) => {
  test.skip(!process.env.LIVE_PEER, 'Public signaling opt-in')
  const guest = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true })
  await host.goto('?game=higher')
  await host.getByLabel('Match preset').selectOption('2')
  await button(host, en.lobby.create).click()
  const code = await host.locator('.room-code strong').innerText({ timeout: 26000 })
  await choose(host, 'fr')
  await guest.goto(baseURL + '?room=' + code + '&game=higher')
  await expect(guest.locator('.code')).toHaveValue(code)
  await guest.getByRole('dialog').getByRole('button', { name: en.lobby.join }).click()
  await choose(guest, 'ar')
  await expect(host.locator('.range')).toContainText('10–99', { timeout: 30000 })
  await expect(guest.locator('.range')).toContainText('10–99', { timeout: 30000 })
  await enter(host, '88')
  await enter(guest, '55')
  await enter(host, '44')
  await expect(guest.locator('.higher-entry')).toHaveCount(0)
  await expect(guest.getByText('44', { exact: true })).not.toBeVisible()
  await host.reload()
  await expect(host.getByText(fr.numbers.locked)).toBeVisible({ timeout: 36000 })
  await enter(guest, '99')
  await expect(guest.locator('.LOWER')).toContainText(ar.higherOrLower.LOWER)
  await expect(host.locator('.HIGHER')).toContainText(fr.higherOrLower.HIGHER)
  await expect(host.locator('.range')).toContainText('45–99')
  await guest.locator('.history-tabs button').last().click()
  await expect(guest.locator('.higher-entry b')).toHaveText('44')
  await button(host, '5').click()
  await choose(host, 'en')
  await expect(host.locator('.inputs')).toHaveText('5')
  await enter(host, '5')
  await enter(guest, '88')
  await expect(host.getByText(en.results.draw)).toBeVisible()
  await expect(guest.getByText(ar.results.draw)).toBeVisible()
  await expect(guest.getByText(ar.results.verified)).toBeVisible()
  await expect(host.locator('.higher-entry')).toHaveCount(2)
  await expect(host.locator('.CORRECT')).toHaveCount(1)
  await expect(host.locator('.results')).toContainText('Duration')
  await button(guest, ar.results.request).click()
  await button(host, en.results.accept).click()
  await expect(guest.locator('.inputs span')).toHaveCount(2)
  await expect(host.locator('.inputs span')).toHaveCount(2)
  await guest.close()
})
for (const width of [320, 1280]) {
  test('language switching, grid coordinates and layout at ' + width + 'px', async ({ page: p }) => {
    await p.setViewportSize({ width, height: 820 })
    const fits = async () =>
      expect(
        await p.evaluate(
          () =>
            document.body.scrollWidth <= innerWidth &&
            Array.from(document.querySelectorAll('button,a,.inputs,.fc-grid,.cover,.language'))
              .filter((x) => x.getClientRects().length)
              .every(
                (x) =>
                  x.getBoundingClientRect().left >= -1 &&
                  x.getBoundingClientRect().right <= innerWidth + 1
              )
        )
      ).toBe(true)
    const languages = { en, fr, ar }
    for (const game of ['', 'digit', 'higher', 'fleet']) {
      await p.goto(game ? '?game=' + game : './')
      const flags = p.locator('header .flag-strip img')
      await expect(flags).toHaveCount(3)
      await expect
        .poll(() =>
          flags.evaluateAll((images) =>
            images.every((img) => img instanceof HTMLImageElement && img.naturalWidth > 0)
          )
        )
        .toBe(true)
      for (const [locale, d] of Object.entries(languages)) {
        await expect(p.locator('header .language button[lang="' + locale + '"]')).toHaveAccessibleName(
          d.language.name
        )
        await choose(p, locale)
        await expect(p.locator('html')).toHaveAttribute('dir', d.language.direction)
        await expect(p.locator('html')).toHaveAttribute('lang', locale)
        await expect(p.locator('h1')).toHaveAccessibleName(
          game === 'digit'
            ? d.home.digit
            : game === 'fleet'
              ? d.home.fleet
              : game === 'higher'
                ? d.home.higher
                : d.home.choose
        )
        const manifest = await p.evaluate(
          async () =>
            await (
              await fetch(document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href)
            ).json()
        )
        expect(manifest).toMatchObject({ name: d.home.title, lang: locale, dir: d.language.direction })
        await fits()
      }
    }
    await p.locator('button.fc-main').first().click()
    for (const locale of ['ar', 'fr', 'en']) {
      await choose(p, locale)
      await expect(p.locator('.fc-grid')).toHaveCSS('direction', 'ltr')
      const a = (await p.locator('[data-coordinate="0"]').boundingBox())!
      const b = (await p.locator('[data-coordinate="1"]').boundingBox())!
      expect(a.x).toBeLessThan(b.x)
      await expect(p.locator('[data-coordinate="0"]')).toHaveAccessibleName(
        'A1 ' + languages[locale as keyof typeof languages].fleetClash.cell.unknown
      )
      await fits()
    }
    await button(p, 'Settings').click()
    await p.getByRole('dialog').getByRole('button', { name: ar.language.name }).click()
    await expect(p.getByRole('dialog')).toHaveAccessibleName(ar.common.settings)
    await expect(p.locator('header .language button[lang="ar"]')).toHaveAttribute('aria-pressed', 'true')
  })
}
