import { test, expect } from '@playwright/test'
import { login } from './helpers'

test('real return picker fixture products are available for customer testing', async ({ page }) => {
  await login(page, '0900000021')
  await page.goto('/account/returns')
  const picker = page.locator('.customer-returnable-products')
  const more = picker.getByRole('button', { name: 'Xem thêm đơn đủ điều kiện', exact: true })
  const link = (code: string) => picker.getByRole('link', { name: 'Đơn ' + code, exact: true })
  await expect(picker.locator('article').first()).toBeVisible()
  for (let i = 0; i < 10 && (await more.count()); i++) await more.click()
  await expect(link('TEST-RETURN-6')).toBeVisible()
  await expect(link('TEST-OUTSIDE-RETURN-WINDOW')).toHaveCount(0)
  const order = picker.locator('article').filter({ has: link('TEST-RETURN-6') })
  await order.getByRole('link', { name: 'Gửi yêu cầu trả hàng', exact: true }).click()
  const detail = page.locator('.return-cart').first()
  await detail.getByRole('checkbox').first().check()
  const plus = detail.getByRole('button', { name: /^Tăng số lượng/ }).first()
  await plus.click()
  await expect(plus).toBeDisabled()
  await expect(detail.getByRole('group', { name: /^Số lượng/ }).first()).toContainText('2')
})
