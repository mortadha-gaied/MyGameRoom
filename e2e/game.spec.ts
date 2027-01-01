import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function enter(page: Page, digits: string, secret = false) {
  for (const d of digits) await button(page, d).click()
  await button(page, secret ? 'Lock secret' : 'Submit guess').click()
}

test('offline install, input restrictions, settings, AI and pass-and-play', async ({
  page,
  context,
}) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Play Digit Duel' }).click()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await button(page, 'Light theme').click()
  await page.getByRole('button', { name: /Edit nickname/ }).click()
  await page.getByRole('textbox').fill('Ada')
  await button(page, 'Save nickname').click()
  await context.setOffline(true)
  await page.reload()
  await expect(button(page, 'Create Room')).toBeDisabled()
  await expect(button(page, 'Dark theme')).toBeVisible()
  await button(page, 'Solo').click()
  await expect(button(page, '0')).toBeDisabled()
  await button(page, '1').click()
  await expect(button(page, '1')).toBeDisabled()
  await expect(button(page, '0')).toBeEnabled()
  await button(page, 'Clear').click()
  await enter(page, '1234')
  await expect(page.locator('.attempt b')).toHaveText('1234')
  await page.reload()
  await expect(page.locator('.attempt b')).toHaveText('1234')
  if (await button(page, 'Back home').isVisible()) await button(page, 'Back home').click()
  else {
    await button(page, 'Leave').click()
    await button(page, 'Leave game').click()
  }
  await button(page, 'Play vs AI').click()
  await button(page, 'Hard').click()
  await button(page, 'Start game').click()
  await enter(page, '1234', true)
  await enter(page, '2345')
  await expect(page.locator('.attempt')).toHaveCount(2)
  if (await button(page, 'Back home').isVisible()) await button(page, 'Back home').click()
  else {
    await button(page, 'Leave').click()
    await button(page, 'Leave game').click()
  }
  await button(page, 'Local 2P').click()
  await button(page, 'Start game').click()
  for (const [index, digits] of ['1234', '5678', '5678', '1234'].entries()) {
    await expect(page.getByText(digits, { exact: true })).not.toBeVisible()
    await button(page, 'I’m ready').click()
    await enter(page, digits, index < 2)
  }
  await expect(page.getByText('It’s a draw!')).toBeVisible()
  await button(page, 'Back home').click()
  await button(page, 'Personal statistics').click()
  await expect(page.locator('.stat').filter({ hasText: 'Draws' })).toContainText('1')
})

test('public PeerJS connection, third player rejection, locked round, reconnect and rematch', async ({
  browser,
  page: host,
  baseURL,
}) => {
  test.skip(!process.env.LIVE_PEER, 'Opt in to the public signaling service')
  const guest = await browser.newPage({ viewport: { width: 360, height: 780 }, hasTouch: true })
  const late = await browser.newPage()
  await host.goto('?game=digit')
  await button(host, 'Create Room').click()
  const code = await host.locator('.room-code').innerText({ timeout: 26000 })
  await host.bringToFront()
  await host.context().grantPermissions(['clipboard-read', 'clipboard-write'], {
    origin: new URL(baseURL!).origin,
  })
  await button(host, 'Copy link').click()
  await expect(button(host, 'Copied!')).toBeVisible()
  const invite = await host.evaluate(() => navigator.clipboard.readText())
  expect(invite).toBe(baseURL + '?room=' + code)
  await guest.goto(invite)
  await expect(guest.locator('input.code')).toHaveValue(code)
  await guest.getByPlaceholder('Player 2').fill('Grace')
  await guest.getByRole('dialog').getByRole('button', { name: 'Join Room' }).click()
  await expect(host.getByText('Grace', { exact: true })).toBeVisible({ timeout: 28000 })
  await late.goto(baseURL! + '?game=digit')
  await button(late, 'Join Room').click()
  await late.locator('input.code').fill(code.toLowerCase())
  await late.getByRole('dialog').getByRole('button', { name: 'Join Room' }).click()
  await expect(late.getByText(/Room full/)).toBeVisible()
  await late.close()

  await enter(host, '5831', true)
  await expect(host.getByText('Secret locked')).toBeVisible()
  await enter(guest, '1023', true)
  await enter(guest, '1537')
  await expect(guest.getByText('Guess locked')).toBeVisible()
  await expect(host.getByText('1537')).not.toBeVisible()
  await guest.reload()
  await expect(guest.getByText('Guess locked')).toBeVisible({ timeout: 33000 })
  await enter(host, '9087')
  await expect(host.getByText('Round 2')).toBeVisible()
  await expect(guest.getByRole('img', { name: '1 exact, 2 misplaced, 1 absent' })).toBeVisible()
  await host.reload()
  await expect(host.getByText('Round 2')).toBeVisible({ timeout: 35000 })
  await enter(host, '1023')
  await enter(guest, '5831')
  for (const p of [host, guest]) {
    await expect(p.getByText('It’s a draw!')).toBeVisible()
    await expect(p.getByText('Secrets and clues verified')).toBeVisible()
  }
  await button(guest, 'Request rematch').click()
  await button(host, 'Accept rematch').click()
  await enter(guest, '9254', true)
  await enter(host, '4012', true)
  await enter(guest, '4012')
  await enter(host, '1987')
  await expect(guest.getByText('You win!')).toBeVisible()
  await expect(host.getByText('You lost')).toBeVisible()
  await button(host, 'Back home').click()
  await expect(guest.getByText('Your opponent left.')).toBeVisible()
  await guest.close()
})
