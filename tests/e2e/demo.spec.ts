import { test, expect } from '@playwright/test'
const password = 'Demo@12345'
async function login(page, phone = '0900000001') {
  await page.goto('/login')
  await page.getByLabel('Số điện thoại').fill(phone)
  await page.getByLabel('Mật khẩu', { exact: false }).fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).not.toHaveURL(/\/login/)
}
test('catalog: navigation, restored filters, currency, mobile layout', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('.brand').first()).toBeVisible()
  await page
    .locator('nav[aria-label="Danh mục sản phẩm"]')
    .getByRole('link', { name: 'QUẦN', exact: true })
    .click()
  await expect(page).toHaveURL(/category=3/)
  await expect(page.locator('.product-card').first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Bộ lọc', exact: true })).toBeVisible()
  await page.locator('.filters').getByLabel('M', { exact: true }).click()
  await expect(page.locator('.filters').getByLabel('M', { exact: true })).toBeChecked()
  await expect(page).toHaveURL(/size=M/)
  await page.getByPlaceholder('Từ', { exact: true }).fill('100000')
  await expect(page.getByPlaceholder('Từ', { exact: true })).toHaveValue('100.000')
  await page.locator('.filters').getByRole('button', { name: 'Áp dụng', exact: true }).click()
  await expect(page).toHaveURL(/minPrice=100000/)
  await page.screenshot({ path: 'test-results/catalog-desktop.png', fullPage: true })
  await page.locator('.brand').first().click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading').first()).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/products')
  await page.getByRole('button', { name: 'Bộ lọc', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Bộ lọc', exact: true })).toBeVisible()
  await page.screenshot({ path: 'test-results/catalog-mobile.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(errors).toEqual([])
})
test('admin: live inventory, color swatches, chart rows, campaign select-all', async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: 'Tồn kho', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Tồn kho', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Áp dụng', exact: true })).toHaveCount(0)
  const response = page.waitForResponse(
    (r) => r.url().includes('/api/admin/inventory?') && r.url().includes('q=TS'),
  )
  await page.getByLabel('Tìm sản phẩm/SKU').fill('TS')
  await response
  await page.getByRole('link', { name: 'Size và màu', exact: true }).click()
  await expect(page.locator('.admin-color-options > i').first()).toBeVisible()
  await page.screenshot({ path: 'test-results/admin-colors.png', fullPage: true })
  await page.getByRole('link', { name: 'Bảng size', exact: true }).click()
  await page.getByRole('button', { name: /Thêm bảng/ }).click()
  await expect(page.getByLabel('Size dòng 1', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Thêm dòng', exact: true }).click()
  await expect(page.getByLabel('Size dòng 2', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'test-results/admin-size-rows.png', fullPage: true })
  await page.getByRole('button', { name: 'Đóng', exact: true }).click()
  await page.goto('/admin/campaigns/new')
  await page.getByRole('combobox', { name: 'Phạm vi', exact: true }).selectOption('categories')
  await page.getByLabel('Chọn tất cả', { exact: true }).check()
  const boxes = page.locator('.campaign-category-options input[type=checkbox]')
  expect(await boxes.count()).toBeGreaterThan(0)
  for (const box of await boxes.all()) await expect(box).toBeChecked()
  await boxes.first().uncheck()
  await expect(page.getByLabel('Chọn tất cả', { exact: true })).toHaveJSProperty(
    'indeterminate',
    true,
  )
  await page.screenshot({ path: 'test-results/admin-campaign-categories.png', fullPage: true })
})
