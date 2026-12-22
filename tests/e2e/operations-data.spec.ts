import { test, expect } from '@playwright/test'
import { login } from './helpers'

test('operations data is visible across customer and admin screens', async ({ page }) => {
  test.setTimeout(90000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await login(page, '0900000031')
  for (const path of ['/account/orders', '/account/returns', '/account/returns/new?orderCode=OPS-PARTIAL-RETURN', '/account/reviews', '/account/vouchers', '/account/notifications', '/cart']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible()
    if(path.includes('orderCode=')) {
      await expect(page.getByRole('checkbox').first()).toBeVisible()
      await expect(page.getByRole('button', { name: /^Tăng số lượng/ }).first()).toBeDisabled()
    }
  }
  await page.evaluate(() => localStorage.clear())
  await login(page)
  for(const path of ['/admin/orders?q=OPS', '/admin/returns', '/admin/campaigns', '/admin/reports']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible()
  }
  expect(errors).toEqual([])
})
