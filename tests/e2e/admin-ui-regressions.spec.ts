import { test, expect } from '@playwright/test'
import { login } from './helpers'

// All API calls in this suite are intercepted; inventory and accounts are never changed.
const supplier = { supplierId: 1, name: 'Nhà cung cấp kiểm thử', status: 'active' }
const line = {
  variantId: 1,
  sku: 'QA-SKU',
  productName: 'Sản phẩm kiểm thử',
  size: 'M',
  color: 'Đen',
  quantity: 2,
  unitCost: 10000,
  lineTotal: 20000,
}
let runtimeErrors: string[] = []
test.beforeEach(async ({ page }) => {
  runtimeErrors = []
  page.on('pageerror', (error) => runtimeErrors.push(error.message))
})
test.afterEach(() => {
  expect(runtimeErrors).toEqual([])
})
const original = {
  receiptCode: 'GR-REGRESSION',
  status: 'draft',
  supplierId: 1,
  supplier,
  supplierInvoiceNo: '',
  receivedAt: '2026-11-24T00:00:00+07:00',
  note: '',
  totalQuantity: 2,
  totalAmount: 20000,
  canEdit: true,
  canComplete: true,
  canCancel: true,
  items: [line],
}

async function mockApi(page) {
  let receipt = structuredClone(original)
  const writes: string[] = []
  const user = { userId: 1, fullName: 'QA Admin', phone: '0900000001', role: 'admin' }
  await page.route('**/api/**', async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname.replace('/api', '')
    let body: unknown = []
    if (request.method() !== 'GET') writes.push(request.method() + ' ' + path)
    if (path === '/auth/login')
      body = {
        user,
        accessToken: 'test-token',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      }
    else if (path === '/auth/me') body = user
    else if (path === '/admin/goods-receipts/GR-REGRESSION') {
      if (request.method() === 'PUT') {
        const payload = request.postDataJSON()
        receipt = {
          ...receipt,
          ...payload,
          items: payload.items.map((item) => ({ ...line, ...item })),
        }
      }
      body = receipt
    } else if (path === '/admin/suppliers')
      body = { items: [supplier], page: 1, pageSize: 100, totalCount: 1 }
    else if (path === '/admin/inventory')
      body = { items: [line], page: 1, pageSize: 100, totalCount: 1 }
    else if (path === '/admin/reports' || path === '/admin/dashboard')
      body = {
        range: { from: '2026-10-26', to: '2026-11-24', days: 30 },
        kpis: {
          orderCount: 0,
          deliveredCount: 0,
          unitsSold: 0,
          grossRevenue: 0,
          refundAmount: 0,
          netRevenue: 0,
          averageOrderValue: 0,
          merchandiseRevenue: 0,
          shippingRevenue: 0,
          discountAmount: 0,
          cancelledCount: 0,
        },
        counters: { ordersNeedingAction: 0, pendingOrders: 0, pendingReturns: 0, lowStockCount: 0 },
        recentOrders: [],
        series: [],
        topProducts: [],
        lowStock: [],
        definitions: {},
      }
    await route.fulfill({ json: body })
  })
  await login(page)
  return writes
}

test('receipt completion requires saved changes and explicit confirmation', async ({ page }) => {
  const writes = await mockApi(page)
  await page.goto('/admin/goods-receipts/GR-REGRESSION')
  const complete = page.getByRole('button', { name: 'Hoàn tất nhập kho', exact: true })
  await expect(complete).toBeEnabled()
  await page.getByRole('spinbutton', { name: 'Số lượng dòng 1' }).fill('3')
  await expect(complete).toBeDisabled()
  await expect(page.getByText('Có thay đổi chưa lưu.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(complete).toBeEnabled()
  expect(writes).toContain('PUT /admin/goods-receipts/GR-REGRESSION')
  await complete.click()
  await expect(page.getByRole('dialog', { name: 'Xác nhận hoàn tất nhập kho' })).toBeVisible()
  expect(writes.some((path) => path.endsWith('/complete'))).toBe(false)
  await page.getByRole('button', { name: 'Quay lại', exact: true }).click()
  await page.getByRole('textbox', { name: 'Ghi chú', exact: true }).fill('Cần kiểm lại')
  await expect(complete).toBeDisabled()
})

test('receipt rows remain usable and labelled on a narrow screen', async ({ page }) => {
  await mockApi(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/admin/goods-receipts/new')
  const quantity = page.getByRole('spinbutton', { name: 'Số lượng dòng 1' })
  const cost = page.getByRole('textbox', { name: 'Đơn giá nhập dòng 1' })
  await expect(quantity).toBeVisible()
  expect((await quantity.boundingBox())!.width).toBeGreaterThan(90)
  expect((await cost.boundingBox())!.width).toBeGreaterThan(120)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Thêm dòng', exact: true }).click()
  await expect(page.getByRole('spinbutton', { name: 'Số lượng dòng 2' })).toBeVisible()
})

test('money limits block zero prices and clear after correction', async ({ page }) => {
  await mockApi(page)
  await page.goto('/admin/products/new')
  const price = page.getByRole('textbox', { name: /^Giá cơ bản/ })
  await price.fill('0')
  await expect(price).toHaveAttribute('aria-invalid', 'true')
  expect(await price.evaluate((input: HTMLInputElement) => input.validity.valid)).toBe(false)
  await price.fill('120000')
  await expect(price).toHaveValue('120.000')
  expect(await price.evaluate((input: HTMLInputElement) => input.validity.valid)).toBe(true)
})

test('report reset and manual filters clear the previous preset', async ({ page }) => {
  await mockApi(page)
  await page.goto('/admin/reports')
  const preset = page.getByRole('combobox', { name: 'Khoảng thời gian', exact: true })
  await preset.selectOption('7')
  await expect(preset).toHaveValue('7')
  await page.getByRole('button', { name: 'Đặt lại', exact: true }).click()
  await expect(preset).toHaveValue('')
  await preset.selectOption('30')
  await expect(page.getByRole('button', { name: 'Áp dụng', exact: true })).toHaveCount(0)
  await page.locator('.admin-filters input[name="from"]').fill('2026-11-01')
  await expect(preset).toHaveValue('')
})

test('product search runs without an apply button and resets pagination', async ({ page }) => {
  await mockApi(page)
  await page.route('**/api/admin/products?**', (route) =>
    route.fulfill({ json: { items: [], page: 1, pageSize: 20, totalCount: 0 } }),
  )
  await page.goto('/admin/products')
  await expect(page.getByRole('button', { name: 'Áp dụng', exact: true })).toHaveCount(0)
  const searched = page.waitForRequest(
    (request) =>
      request.url().includes('/admin/products?') &&
      new URL(request.url()).searchParams.get('q') === 'áo thun',
  )
  await page.getByRole('textbox', { name: 'Tìm tên hoặc SKU', exact: true }).fill('áo thun')
  const request = await searched
  expect(new URL(request.url()).searchParams.get('page')).toBe('1')
  await expect(page.getByRole('link', { name: 'Voucher', exact: true })).toBeVisible()
})

test('failed receipt save preserves edits and keeps completion blocked', async ({ page }) => {
  await mockApi(page)
  await page.route('**/api/admin/goods-receipts/GR-REGRESSION', (route) =>
    route.request().method() === 'PUT'
      ? route.fulfill({ status: 400, json: { message: 'Không thể lưu phiếu kiểm thử.' } })
      : route.fallback(),
  )
  await page.goto('/admin/goods-receipts/GR-REGRESSION')
  await page.getByRole('textbox', { name: 'Ghi chú', exact: true }).fill('Giữ thay đổi khi lưu lỗi')
  await page.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Ghi chú', exact: true })).toHaveValue(
    'Giữ thay đổi khi lưu lỗi',
  )
  await expect(page.getByRole('button', { name: 'Hoàn tất nhập kho', exact: true })).toBeDisabled()
})

test('product form places usage and photos below details and keeps a primary photo after removal', async ({
  page,
}) => {
  await mockApi(page)
  await page.route('**/api/admin/occasions', (route) =>
    route.fulfill({
      json: [
        { id: 1, name: 'Đi làm' },
        { id: 2, name: 'Đi học' },
      ],
    }),
  )
  let uploaded = 0
  await page.route('**/api/admin/uploads/images', (route) =>
    route.fulfill({
      json: { url: '/test-photo-' + ++uploaded + '.png', mediaId: uploaded, warnings: [] },
    }),
  )
  await page.goto('/admin/products/new')
  const details = page.locator('.admin-edit-form .form-grid').first()
  const usages = page.getByRole('group', { name: 'Công dụng', exact: true })
  const media = page.locator('.admin-product-media')
  expect((await usages.locator('.inline-check').first().boundingBox())!.width).toBeLessThan(400)
  expect((await usages.boundingBox())!.y).toBeGreaterThan((await details.boundingBox())!.y)
  expect((await media.boundingBox())!.y).toBeGreaterThan((await usages.boundingBox())!.y)
  await media.locator('input[type=file]').setInputFiles([
    { name: 'front.png', mimeType: 'image/png', buffer: Buffer.from('fixture-front') },
    { name: 'back.png', mimeType: 'image/png', buffer: Buffer.from('fixture-back') },
  ])
  await expect(media.locator('.admin-editor-images img')).toHaveCount(2)
  await media.getByRole('button', { name: 'Bỏ ảnh', exact: true }).first().click()
  await expect(media.locator('.admin-editor-images img')).toHaveCount(1)
  await expect(media.getByRole('button', { name: 'Ảnh chính', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('size chart saves height and weight changes and reopens updated values', async ({ page }) => {
  await mockApi(page)
  let chart = {
    sizeChartId: 7,
    name: 'Bảng kiểm thử',
    categoryId: 1,
    categoryName: 'Áo',
    isDefault: false,
    itemCount: 1,
    productCount: 0,
    items: [
      {
        sizeLabel: 'M',
        chestCm: 90,
        waistCm: 70,
        hipCm: 95,
        lengthCm: 65,
        heightMinCm: 160,
        heightMaxCm: 170,
        weightMinKg: 50,
        weightMaxKg: 65,
        notes: '',
      },
    ],
  }
  await page.route('**/api/admin/categories', (route) =>
    route.fulfill({ json: [{ categoryId: 1, name: 'Áo' }] }),
  )
  await page.route('**/api/admin/size-charts', (route) => route.fulfill({ json: [chart] }))
  await page.route('**/api/admin/size-charts/7', async (route) => {
    if (route.request().method() === 'PUT') chart = { ...chart, ...route.request().postDataJSON() }
    await route.fulfill({ json: chart })
  })
  await page.goto('/admin/size-charts')
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  let dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('columnheader', { name: 'Dài (cm)', exact: true })).toHaveCount(0)
  const height = dialog.getByRole('spinbutton', { name: 'Chiều cao từ dòng 1', exact: true })
  await height.fill('0155')
  await expect(height).toHaveValue('155')
  await dialog.getByRole('spinbutton', { name: 'Cân nặng từ dòng 1', exact: true }).fill('0052')
  await dialog.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  expect(chart.items[0].heightMinCm).toBe(155)
  expect(chart.items[0].weightMinKg).toBe(52)
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  dialog = page.getByRole('dialog')
  await expect(
    dialog.getByRole('spinbutton', { name: 'Chiều cao từ dòng 1', exact: true }),
  ).toHaveValue('155')
  await expect(
    dialog.getByRole('spinbutton', { name: 'Cân nặng từ dòng 1', exact: true }),
  ).toHaveValue('52')
})
