import { test, expect, type Page } from '@playwright/test'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const cell = (p: Page, n: number) => p.locator('[data-coordinate="' + n + '"]')

async function singleShip(p: Page) {
  await button(p, '7 × 7').click()
  await p.getByText('Custom battle', { exact: true }).click()
  for (const name of [
    'Dreadnought',
    'Assault Cruiser',
    'Shadow Submarine',
    'Escort Frigate',
    'Interceptor',
  ]) {
    await p.getByRole('checkbox', { name: new RegExp(name) }).uncheck()
  }
  await expect(p.getByText('Ship classes · 1 selected')).toBeVisible()
}
async function deploy(p: Page) {
  await cell(p, 0).click()
  await expect(button(p, 'Ready')).toBeEnabled()
  await button(p, 'Ready').click()
}
async function aim(p: Page, n: number, kind = 'attack') {
  await expect(p.getByRole('heading', { name: 'Your turn', exact: true })).toBeVisible()
  await cell(p, n).click()
  await button(p, 'Confirm ' + kind).click()
}

test('game picker, offline quick battle, drag, rotation, mobile controls and AI', async ({
  page: p,
  context,
}) => {
  await p.goto('./')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await expect(p.getByRole('link', { name: 'Play Digit Duel' })).toBeVisible()
  await context.setOffline(true)
  await p.getByRole('link', { name: 'Play Fleet Clash' }).click()
  await expect(button(p, 'Create Room')).toBeDisabled()
  await p.getByRole('button', { name: /Quick Battle/ }).click()
  await expect(button(p, 'Ready')).toBeDisabled()
  await cell(p, 6).click()
  await expect(p.getByText(/Ship overlaps/)).toBeVisible()
  await button(p, 'Rotate ship').click()
  await cell(p, 6).click()
  await expect(p.locator('.fc-ship.v')).toHaveCount(1)
  await button(p, 'Reset').click()
  await p.locator('.fc-pick').first().dragTo(cell(p, 0))
  await expect(p.locator('.fc-ship')).toHaveCount(1)
  await button(p, 'Random').click()
  await expect(p.locator('.fc-ship')).toHaveCount(4)
  await button(p, 'Ready').click()
  await expect(p.getByText('Your turn')).toBeVisible()
  await button(p, 'Radar').click()
  await aim(p, 0, 'radar')
  await expect(p.locator('.fc-log')).toContainText('Intact sections')
  await expect(p.getByText('Your turn')).toBeVisible()
  await p.reload()
  await expect(p.locator('.fc-log')).toContainText('Intact sections')
  await expect(cell(p, 0).locator('.scan-count')).toBeVisible()
  await expect(p.locator('.fc-cell.scanned')).toHaveCount(4)
  await p.getByRole('button', { name: /My Fleet/ }).click()
  await expect(p.locator('.fc-ship')).toHaveCount(4)
  await button(p, 'Leave').click()
  await button(p, 'Leave battle').click()
  await p.getByRole('link', { name: 'Game menu' }).click()
  await expect(p.getByText('Choose your game')).toBeVisible()
})
test('local custom Standard battle, hidden handovers, series and statistics', async ({ page: p }) => {
  await p.goto('?game=fleet')
  await button(p, 'Local 2P').click()
  await button(p, 'Standard').click()
  await singleShip(p)
  await p.getByLabel('Best of').selectOption('3')
  await button(p, 'Start battle').click()
  for (let i = 0; i < 2; i++) {
    await button(p, 'I’m ready').click()
    await deploy(p)
  }
  for (const n of [0, 3, 1]) {
    await expect(p.locator('.fc-grid')).toHaveCount(0)
    await button(p, 'I’m ready').click()
    await expect(p.locator('.fc-powers')).toHaveCount(0)
    await aim(p, n)
  }
  await expect(p.getByText('Ships sunk', { exact: true })).toBeVisible()
  await button(p, 'Next battle').click()
  await expect(button(p, 'I’m ready')).toBeVisible()
  await button(p, 'Leave').click()
  await button(p, 'Leave battle').click()
  await button(p, 'Statistics').click()
  await expect(p.locator('.fc-stats>div').first()).toHaveText('Battles1')
})
test('live Fleet room, secret fleets, mines, recovery, verified sink and rematch', async ({
  page: host,
  browser,
  baseURL,
}) => {
  test.skip(!process.env.LIVE_PEER, 'Public signaling opt-in')
  const guest = await browser.newPage({ viewport: { width: 360, height: 760 }, hasTouch: true })
  await host.goto('?game=fleet')
  await button(host, 'Create Room').click()
  await singleShip(host)
  await host.getByLabel('Capacity', { exact: false }).selectOption('10')
  await host.getByLabel('Start energy').selectOption('10')
  await button(host, 'Create room').click()
  const code = (await host.locator('.fc-code').innerText({ timeout: 26000 })).trim()
  await host.bringToFront()
  await host
    .context()
    .grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(baseURL!).origin })
  await button(host, 'Copy link').click()
  await expect(button(host, 'Copied!')).toBeVisible()
  const link = await host.evaluate(() => navigator.clipboard.readText())
  expect(link).toBe(baseURL + '?room=' + code + '&game=fleet')
  await guest.goto(link)
  await expect(button(host, 'Begin deployment')).toBeVisible({ timeout: 30000 })
  await button(host, 'Begin deployment').click()
  await deploy(host)
  await expect(host.getByText('Fleet locked')).toBeVisible()
  await deploy(guest)
  await expect(host.getByText('Turn 1', { exact: true })).toBeVisible()
  const [first, second] = (await host.getByText('Your turn').isVisible()) ? [host, guest] : [guest, host]
  await expect(first.locator('.fc-ship')).toHaveCount(0)
  await expect(second.locator('.fc-ship')).toHaveCount(1)
  await expect(button(second, 'Attack')).toBeDisabled()
  await button(first, 'Sea Mine').click()
  await expect(first.locator('.fc-ship')).toHaveCount(1)
  await cell(first, 0).click()
  await expect(button(first, 'Place sea mine')).toBeDisabled()
  await cell(first, 7).click()
  await button(first, 'Place sea mine').click()
  await expect(first.locator('.armed-mine')).toHaveCount(1)
  await expect(second.getByText('Your turn')).toBeVisible()
  await expect(second.locator('.armed-mine')).toHaveCount(0)
  await expect(cell(second, 7)).toHaveAccessibleName('A2 unknown')
  await first.getByRole('button', { name: /Enemy Fleet/ }).click()
  await expect(first.locator('.fc-ship')).toHaveCount(0)
  await expect(cell(first, 0)).toBeDisabled()
  await aim(second, 7)
  await expect(first.locator('.fc-last')).toContainText('Incoming attack')
  await expect(first.locator('.fc-log')).toContainText('Bonus turn awarded')
  await expect(first.locator('.fc-ship')).toHaveCount(0)
  await guest.reload()
  await expect(guest.getByText('Turn 3', { exact: true })).toBeVisible({ timeout: 40000 })
  await button(first, 'Radar').click()
  await aim(first, 0, 'radar')
  await expect(first.locator('.fc-bonus')).toContainText('Second consecutive turn')
  await expect(cell(first, 0).locator('.scan-count')).toHaveText('2')
  await expect(second.locator('.fc-ship')).toHaveCount(1)
  await expect(button(second, 'Sea Mine')).toBeDisabled()
  await button(first, 'Line Strike').click()
  await cell(first, 2).click()
  await expect(first.locator('.fc-cell.aim')).toHaveCount(7)
  await button(first, 'Confirm line strike').click()
  for (const p of [first, second]) {
    await expect(p.getByText('Fleets and actions verified')).toBeVisible()
    await expect(p.locator('.fc-ship')).toHaveCount(1)
  }
  await expect(first.getByText('Victory')).toBeVisible()
  await expect(second.getByText('Defeat')).toBeVisible()
  await button(guest, 'Request rematch').click()
  await button(host, 'Accept rematch').click()
  await expect(host.getByText('Deploy your fleet')).toBeVisible()
  await expect(guest.getByText('Deploy your fleet')).toBeVisible()
  await button(host, 'Leave').click()
  await button(host, 'Leave battle').click()
  await expect(guest.getByRole('heading', { name: 'Opponent left' })).toBeVisible()
  await guest.close()
})
test('Bomb Fire lets players edit five targets, with persistent radar readings over damaged cells', async ({
  page: p,
}) => {
  await p.goto('?game=fleet')
  await button(p, 'Local 2P').click()
  await singleShip(p)
  await p.getByLabel('Start energy').selectOption('8')
  await button(p, 'Start battle').click()
  for (let i = 0; i < 2; i++) {
    await button(p, 'I’m ready').click()
    await deploy(p)
  }
  await button(p, 'I’m ready').click()
  await button(p, 'Radar').click()
  await aim(p, 0, 'radar')
  await button(p, 'I’m ready').click()
  await aim(p, 14)
  await button(p, 'I’m ready').click()
  await button(p, 'Bomb Fire').click()
  for (const n of [0, 7, 11, 45]) await cell(p, n).click()
  await expect(button(p, 'Confirm bomb fire')).toBeDisabled()
  await cell(p, 11).click()
  await expect(p.locator('.fc-target')).toContainText('3/5')
  for (const n of [18, 19]) await cell(p, n).click()
  await expect(p.locator('.fc-cell.aim')).toHaveCount(5)
  await button(p, 'Confirm bomb fire').click()
  await button(p, 'I’m ready').click()
  await expect(p.locator('.fc-cell.incoming-cell')).toHaveCount(5)
  await aim(p, 15)
  await button(p, 'I’m ready').click()
  await expect(cell(p, 0).locator('.scan-count.stale')).toHaveText('2')
  await expect(cell(p, 0)).toHaveClass(/hit/)
  await button(p, 'Bomb Fire').click()
  await cell(p, 0).click()
  await expect(p.locator('.fc-target')).toContainText('0/5')
  await button(p, 'Cancel').click()
  await aim(p, 1)
  await expect(p.locator('.fc-results')).toBeVisible()
})
