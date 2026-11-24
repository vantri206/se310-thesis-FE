import { test, expect, request as apiRequest } from '@playwright/test'
import { login, password } from './helpers'
let api, admin, customer, phone, userId, suffix
const registered = []
const base = process.env.API_BASE_URL ?? 'http://localhost:8082/api'
async function call(path, method = 'GET', body, token = admin) {
  const r = await api.fetch(base + path, {
    method,
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    data: body,
  })
  expect(r.ok(), method + ' ' + path + ' ' + (await r.text())).toBeTruthy()
  return r.status() === 204 ? undefined : r.json()
}
test.beforeAll(async () => {
  api = await apiRequest.newContext()
  suffix = Date.now().toString().slice(-8)
  admin = (await call('/auth/login', 'POST', { phone: '0900000001', password }, null)).accessToken
  phone = '05' + suffix
  const auth = await call(
    '/auth/register',
    'POST',
    { fullName: 'QA UI Sweep ' + suffix, phone, password, email: suffix + '@example.test' },
    null,
  )
  customer = auth.accessToken
  userId = auth.user.userId
})
test.afterAll(async () => {
  if (userId)
    await call('/admin/customers/' + userId + '/lock', 'POST', {
      reason: 'Kết thúc kiểm thử UI trên tài khoản QA riêng',
    })
  for (const id of registered)
    await call('/admin/customers/' + id + '/lock', 'POST', {
      reason: 'Kết thúc kiểm thử đăng ký QA riêng',
    })
  await api?.dispose()
})
function observe(page) {
  const errors = [],
    failed = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.url().includes('/api/') && r.status() >= 500) failed.push(r.status() + ' ' + r.url())
  })
  return { errors, failed }
}

test('all customer account pages render desktop/mobile without runtime errors or overflow', async ({
  page,
}) => {
  test.setTimeout(120000)
  const seen = observe(page)
  await login(page, phone)
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
    for (const path of [
      'profile',
      'addresses',
      'orders',
      'orders/actions',
      'actions',
      'returns',
      'returns/new',
      'reviews',
      'notifications',
      'vouchers',
      'password',
    ]) {
      await page.goto('/account/' + path)
      await page.waitForLoadState('networkidle')
      await expect(page.locator('main').getByRole('heading').first()).toBeVisible()
      await expect(page.locator('.account-layout')).toBeVisible()
      await expect(page.locator('main [role=alert]')).toHaveCount(0)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow /account/' + path + ' width=' + width,
      ).toBe(true)
      test
        .info()
        .annotations.push({
          type: 'checked-route',
          description: '/account/' + path + ' ' + width + 'px',
        })
    }
    await page.screenshot({
      path: 'test-results/account-password-' + width + '.png',
      fullPage: true,
    })
  }
  expect(seen.errors).toEqual([])
  expect(seen.failed).toEqual([])
})
test('all admin routes render desktop/mobile and list requests succeed', async ({ page }) => {
  test.setTimeout(180000)
  const seen = observe(page)
  await login(page)
  const paths = [
    '',
    'reports',
    'products',
    'products/new',
    'categories',
    'attributes',
    'materials',
    'occasions',
    'size-charts',
    'inventory',
    'suppliers',
    'goods-receipts',
    'goods-receipts/new',
    'orders',
    'returns',
    'customers',
    'reviews',
    'campaigns',
    'campaigns/new',
    'admins',
    'password',
  ]
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
    for (const path of paths) {
      await page.goto('/admin/' + path)
      await page.waitForLoadState('networkidle')
      await expect(page.locator('main').getByRole('heading').first()).toBeVisible()
      await expect(page.locator('main [role=alert]')).toHaveCount(0)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow /admin/' + path + ' width=' + width,
      ).toBe(true)
      test
        .info()
        .annotations.push({
          type: 'checked-route',
          description: '/admin/' + path + ' ' + width + 'px',
        })
    }
    await page.screenshot({ path: 'test-results/admin-password-' + width + '.png', fullPage: true })
  }
  expect(seen.errors).toEqual([])
  expect(seen.failed).toEqual([])
})
test('customer profile, cascading address CRUD, wallet tabs and mark notifications read', async ({
  page,
}) => {
  await login(page, phone)
  await page
    .getByRole('textbox', { name: 'Họ và tên', exact: false })
    .fill('QA UI Sweep Updated ' + suffix)
  await page
    .getByRole('textbox', { name: 'Email', exact: true })
    .fill('updated-' + suffix + '@example.test')
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click()
  await expect(page.getByText('Đã lưu thông tin.', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Email', exact: true })).toHaveValue(
    'updated-' + suffix + '@example.test',
  )
  const profile = await call('/customers/me', 'GET', undefined, customer)
  expect(profile.email).toBe('updated-' + suffix + '@example.test')
  await page.goto('/account/addresses')
  await page.getByRole('button', { name: '+ Thêm địa chỉ', exact: true }).click()
  const d = page.getByRole('dialog')
  await d.getByRole('textbox', { name: 'Người nhận', exact: false }).fill('QA Address ' + suffix)
  await d.getByRole('textbox', { name: 'Số điện thoại', exact: false }).fill(phone)
  const province = d.getByRole('combobox', { name: 'Tỉnh/Thành', exact: false }),
    district = d.getByRole('combobox', { name: 'Quận/Huyện', exact: false }),
    ward = d.getByRole('combobox', { name: 'Phường/Xã', exact: false })
  await expect(district).toBeDisabled()
  await province.selectOption({ index: 1 })
  await expect.poll(() => district.locator('option').count()).toBeGreaterThan(1)
  await district.selectOption({ index: 1 })
  await expect.poll(() => ward.locator('option').count()).toBeGreaterThan(1)
  await ward.selectOption({ index: 1 })
  await province.selectOption({ index: 2 })
  await expect(district).toHaveValue('')
  await expect(ward).toHaveValue('')
  await expect(ward).toBeDisabled()
  await expect.poll(() => district.locator('option').count()).toBeGreaterThan(1)
  await district.selectOption({ index: 1 })
  await expect.poll(() => ward.locator('option').count()).toBeGreaterThan(1)
  await ward.selectOption({ index: 1 })
  await d.getByRole('textbox', { name: 'Địa chỉ cụ thể', exact: false }).fill('123 QA Demo')
  await d.getByRole('button', { name: 'Lưu địa chỉ', exact: true }).click()
  await expect(d).toHaveCount(0)
  await expect(page.getByText('123 QA Demo,', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  await d.getByRole('textbox', { name: 'Địa chỉ cụ thể', exact: false }).fill('456 QA Demo')
  await d.getByRole('button', { name: 'Lưu địa chỉ', exact: true }).click()
  await expect(d).toHaveCount(0)
  await expect(page.getByText('456 QA Demo,', { exact: false })).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Chưa có địa chỉ', exact: true })).toBeVisible()
  await page.goto('/account/vouchers')
  for (const [name, status] of [
    ['Còn dùng', 'available'],
    ['Đã dùng', 'used'],
    ['Hết hạn', 'expired'],
  ]) {
    const response =
      status === 'available'
        ? undefined
        : page.waitForResponse(
            (r) =>
              r.url().includes('/customers/me/vouchers?status=' + status) && r.status() === 200,
          )
    await page.getByRole('button', { name, exact: true }).click()
    if (response) await response
    await expect(page.locator('main [role=alert]')).toHaveCount(0)
  }
  await page.goto('/account/notifications')
  const read = page.waitForResponse(
    (r) => r.url().endsWith('/notifications/read-all') && r.request().method() === 'POST',
  )
  await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).click()
  expect((await read).ok()).toBe(true)
  await expect(page.locator('main [role=alert]')).toHaveCount(0)
  await page.goto('/account/password')
  await page.getByRole('textbox', { name: 'Mật khẩu hiện tại', exact: true }).fill(password)
  await page
    .getByRole('textbox', { name: 'Mật khẩu mới', exact: true })
    .fill('CustomerChanged@12345')
  await page
    .getByRole('textbox', { name: 'Xác nhận mật khẩu mới', exact: true })
    .fill('Mismatch@12345')
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click()
  await expect(page.getByText('Mật khẩu xác nhận không khớp.', { exact: true })).toBeVisible()
  await page
    .getByRole('textbox', { name: 'Xác nhận mật khẩu mới', exact: true })
    .fill('CustomerChanged@12345')
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click()
  await expect(page.getByText('Đã đổi mật khẩu.', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.locator('.account-layout')).toBeVisible()
})
test('guest cart merges after UI registration, guards and unknown pages behave correctly', async ({
  page,
}) => {
  const seen = observe(page)
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/login/)
  const products = await call('/products?inStock=true'),
    detail = await call('/products/' + products.items.find((i) => i.productId < 18).productId),
    variant = detail.variants.find((v) => (v.quantityOnHand ?? 0) - (v.quantityReserved ?? 0) > 0)
  await page.goto('/products/' + detail.productId)
  await page
    .locator('.color-options')
    .getByRole('button', { name: variant.color, exact: true })
    .click()
  await page
    .locator('.size-options')
    .getByRole('button', { name: variant.size, exact: true })
    .click()
  await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).click()
  await expect(page.getByText('Đã thêm vào giỏ hàng.', { exact: true })).toBeVisible()
  await page.goto('/cart')
  await expect(
    page.getByText('Giá và tồn kho sẽ được kiểm tra lại khi đăng nhập.', { exact: true }),
  ).toBeVisible()
  const newPhone = '03' + suffix
  await page.goto('/register')
  await page
    .getByRole('textbox', { name: 'Họ và tên', exact: false })
    .fill('QA UI Register ' + suffix)
  await page.getByRole('textbox', { name: 'Số điện thoại', exact: false }).fill(newPhone)
  await page
    .getByRole('textbox', { name: 'Email (tùy chọn)', exact: true })
    .fill(newPhone + '@example.test')
  await page.getByRole('textbox', { name: 'Mật khẩu *', exact: true }).fill(password)
  await page.getByRole('textbox', { name: 'Xác nhận mật khẩu *', exact: true }).fill(password)
  await page
    .getByRole('checkbox', { name: 'Tôi đồng ý với điều khoản mua hàng.', exact: true })
    .click()
  await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click()
  await expect(page).toHaveURL(/\/account\/profile/)
  const list = await call('/admin/customers?q=' + newPhone)
  registered.push(list.items[0].userId)
  await page.goto('/cart')
  await expect(page.locator('article')).toHaveCount(1)
  await expect(page.locator('article')).toContainText(detail.name)
  await expect(page.getByText('Đã gộp giỏ hàng vào tài khoản.', { exact: true })).toBeVisible()
  await page.goto('/admin')
  await expect(
    page.getByRole('heading', { name: 'Không có quyền truy cập', exact: true }),
  ).toBeVisible()
  await page.goto('/does-not-exist')
  await expect(page.getByRole('link', { name: 'Về trang chủ', exact: true })).toBeVisible()
  expect(seen.errors).toEqual([])
  expect(seen.failed).toEqual([])
})
test('admin finds, locks/unlocks QA customer and material CRUD works', async ({ page }) => {
  await login(page)
  await page.goto('/admin/customers')
  await page.getByRole('textbox', { name: 'Tên, điện thoại hoặc email', exact: true }).fill(phone)
  await page.getByRole('button', { name: 'Áp dụng', exact: true }).click()
  await page.locator('tbody').getByRole('button').first().click()
  const d = page.getByRole('dialog')
  await expect(d.getByText(phone, { exact: false }).first()).toBeVisible()
  await d.getByRole('button', { name: 'Khóa tài khoản', exact: true }).click()
  await d
    .getByRole('textbox', { name: 'Lý do khóa', exact: false })
    .fill('QA UI kiểm thử khóa tài khoản riêng')
  await d.getByRole('button', { name: 'Xác nhận khóa', exact: true }).click()
  await expect(d.getByRole('button', { name: 'Mở khóa', exact: true })).toBeVisible()
  await d.getByRole('button', { name: 'Mở khóa', exact: true }).click()
  await d.getByRole('button', { name: 'Xác nhận mở khóa', exact: true }).click()
  await expect(d.getByRole('button', { name: 'Khóa tài khoản', exact: true })).toBeVisible()
  await d.getByRole('button', { name: 'Đóng', exact: true }).click()
  await page.goto('/admin/materials')
  await page.getByRole('button', { name: 'Thêm mới', exact: true }).click()
  await d.getByRole('textbox', { name: 'Tên', exact: false }).fill('QA UI Material ' + suffix)
  await d.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(d).toHaveCount(0)
  const row = page.locator('tbody tr').filter({ hasText: 'QA UI Material ' + suffix })
  await expect(row).toBeVisible()
  await row.getByRole('button', { name: 'Sửa', exact: true }).click()
  await d
    .getByRole('textbox', { name: 'Tên', exact: false })
    .fill('QA UI Material Updated ' + suffix)
  await d.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(d).toHaveCount(0)
  const updated = page.locator('tbody tr').filter({ hasText: 'QA UI Material Updated ' + suffix })
  await expect(updated).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await updated.getByRole('button', { name: 'Xóa', exact: true }).click()
  await expect(updated).toHaveCount(0)
})
