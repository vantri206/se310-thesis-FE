import { test, expect } from '@playwright/test'
import { login } from './helpers'

test('real return picker fixture products are available for customer testing', async ({ page }) => {
  await login(page, '0900000021')
  await page.goto('/account/returns')
  const picker = page.locator('.customer-returnable-products')
  const more = picker.getByRole('button', { name: 'Xem thêm đơn đủ điều kiện', exact: true })
  await expect(picker.getByRole('link', { name: 'Đơn TEST-RETURN-NEW', exact: true })).toBeVisible()
  for (let i = 0; i < 10 && (await more.count()); i++) await more.click()
  await expect(
    picker.getByRole('link', { name: 'Đơn TEST-RETURN-PARTIAL', exact: true }),
  ).toBeVisible()
  await expect(picker.getByRole('link', { name: 'Đơn TEST-RETURN-FULL', exact: true })).toHaveCount(
    0,
  )
  await expect(
    picker.getByRole('link', { name: 'Đơn TEST-RETURN-EXPIRED', exact: true }),
  ).toHaveCount(0)
  const order = picker
    .locator('article')
    .filter({ has: page.getByRole('link', { name: 'Đơn TEST-RETURN-NEW', exact: true }) })
  await order.getByRole('link', { name: 'Gửi yêu cầu trả hàng', exact: true }).click()
  const detail = page.locator('.return-cart').first()
  await detail.getByRole('checkbox').first().check()
  const plus = detail.getByRole('button', { name: /^Tăng số lượng/ }).first()
  await plus.click()
  await expect(plus).toBeDisabled()
  await expect(detail.getByRole('group', { name: /^Số lượng/ }).first()).toContainText('2')
})
