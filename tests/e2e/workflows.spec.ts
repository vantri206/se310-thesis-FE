import { test, expect, request as apiRequest } from '@playwright/test'
import { setup, login, png, password } from './helpers'
let f, api
const createdProducts = []
test.beforeAll(async () => {
  api = await apiRequest.newContext()
  f = await setup(api)
})
test.afterAll(async () => {
  if (!f) return
  await f.call('/admin/products/' + f.product.productId + '/status', 'PATCH', { status: 'hidden' })
  for (const id of createdProducts)
    await f.call('/admin/products/' + id + '/status', 'PATCH', { status: 'hidden' })
  await f.call('/admin/suppliers/' + f.supplier.supplierId, 'PATCH', {
    name: f.supplier.name,
    status: 'hidden',
  })
  await f.call('/admin/campaigns/' + f.campaign.campaignId + '/end', 'POST')
  await api.dispose()
})
test('purchase, payment, delivery, keyboard stars, return and refund through UI', async ({
  browser,
}) => {
  test.setTimeout(120000)
  const context = await browser.newContext(),
    page = await context.newPage(),
    admin = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  admin.on('pageerror', (e) => errors.push(e.message))
  try {
    await login(page, f.phone)
    await page.goto('/products/' + f.product.productId)
    await expect(page.getByRole('heading', { name: f.product.name, exact: true })).toBeVisible()
    await expect(page.locator('.product-material')).not.toHaveText('Chất liệu:')
    await page
      .locator('.color-options')
      .getByRole('button', { name: f.color.name, exact: true })
      .click()
    await expect(
      page.locator('.size-options').getByRole('button', { name: f.large.name, exact: true }),
    ).toBeDisabled()
    const image = await page.locator('.gallery-main img').getAttribute('src')
    await page
      .locator('.color-options')
      .getByRole('button', { name: f.color2.name, exact: true })
      .click()
    await expect(page.locator('.gallery-main img')).not.toHaveAttribute('src', image)
    await page
      .locator('.color-options')
      .getByRole('button', { name: f.color.name, exact: true })
      .click()
    await page
      .locator('.size-options')
      .getByRole('button', { name: f.size.name, exact: true })
      .click()
    await page.getByText('Gợi ý kích thước theo chiều cao/cân nặng', { exact: true }).click()
    await page.getByRole('spinbutton', { name: 'Chiều cao (cm)', exact: true }).fill('170')
    await page.getByRole('spinbutton', { name: 'Cân nặng (kg)', exact: true }).fill('65')
    await page.getByRole('button', { name: 'Gợi ý size', exact: true }).click()
    await expect(page.getByText('Size tham khảo:', { exact: false })).toBeVisible()
    await page.screenshot({ path: 'test-results/product-desktop.png', fullPage: true })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: 'test-results/product-mobile.png', fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).click()
    const added = page.getByRole('dialog', { name: 'Đã thêm vào giỏ', exact: true })
    await expect(added).toBeVisible()
    await added.getByRole('button', { name: 'Mua tiếp', exact: true }).click()
    await f.call('/cart/items', 'POST', { variantId: f.second.variantId, quantity: 1 }, f.customer)
    await page.getByRole('link', { name: 'Giỏ hàng', exact: true }).click()
    await expect(page.locator('article')).toHaveCount(2)
    const first = page
      .locator('article')
      .filter({ hasText: f.color.name })
      .filter({ hasNotText: f.color2.name })
      .first()
    await first.getByRole('button', { name: /^Tăng số lượng/ }).click()
    await expect(first.getByRole('group', { name: /^Số lượng/ })).toContainText('2')
    await first.getByRole('button', { name: /^Giảm số lượng/ }).click()
    await expect(first.getByRole('group', { name: /^Số lượng/ })).toContainText('1')
    const second = page.locator('article').filter({ hasText: f.color2.name })
    await second.getByRole('checkbox', { name: /^Chọn thanh toán/ }).click()
    await expect(second.getByRole('checkbox')).not.toBeChecked()
    await expect(page.getByRole('heading', { name: /Đã chọn 1 sản phẩm/ })).toBeVisible()
    await page.getByRole('link', { name: 'Thanh toán', exact: true }).click()
    await page
      .getByRole('textbox', { name: 'Mã khuyến mãi', exact: true })
      .fill(f.campaign.coupon.code)
    await page.getByRole('button', { name: 'Áp mã', exact: true }).click()
    await expect(
      page.getByText('Mã áp dụng ' + f.campaign.coupon.code, { exact: true }),
    ).toBeVisible()
    await page
      .getByRole('combobox', { name: 'Địa chỉ nhận hàng', exact: true })
      .selectOption({ index: 1 })
    await page.getByRole('combobox', { name: 'Thanh toán', exact: true }).selectOption('cod')
    await expect(
      page
        .getByRole('combobox', { name: 'Thanh toán', exact: true })
        .locator('option[value=bank_transfer]'),
    ).toBeDisabled()
    await page
      .getByRole('textbox', { name: 'Ghi chú', exact: true })
      .fill('QA Browser purchase ' + f.suffix)
    const purchaseResponse = page.waitForResponse(
      (r) => r.url().endsWith('/api/orders') && r.request().method() === 'POST',
    )
    await page.getByRole('button', { name: 'Đặt hàng', exact: true }).click()
    const response = await purchaseResponse
    expect(response.ok(), await response.text()).toBeTruthy()
    const order = await response.json()
    await expect(page).toHaveURL(new RegExp('/account/orders/' + order.orderCode))
    await expect(page.getByText(/Thanh toán khi nhận hàng/)).toBeVisible()
    const remaining = await f.call('/cart', 'GET', undefined, f.customer)
    expect(remaining.items).toHaveLength(1)
    expect(remaining.items[0].variantId).toBe(f.second.variantId)
    await login(admin)
    await admin.goto('/admin/orders/' + order.orderCode)
    await expect(
      admin.getByRole('button', { name: 'Chuyển sang đã xác nhận', exact: true }),
    ).toBeVisible()
    for (const status of ['đã xác nhận', 'đang đóng gói', 'đang giao', 'đã giao']) {
      await admin.getByRole('button', { name: 'Chuyển sang ' + status, exact: true }).click()
      await admin
        .getByRole('dialog')
        .getByRole('textbox', { name: 'Ghi chú', exact: true })
        .fill('QA Browser transition')
      await admin
        .getByRole('dialog')
        .getByRole('button', { name: 'Xác nhận chuyển trạng thái', exact: true })
        .click()
      await expect(admin.getByRole('dialog')).toHaveCount(0)
    }
    await page.goto('/account/reviews?productId=' + f.product.productId)
    await expect(page.getByRole('dialog', { name: 'Đánh giá sản phẩm', exact: true })).toBeVisible()
    await page.getByRole('radio', { name: '3 sao', exact: true }).click()
    await page.getByRole('radio', { name: '3 sao', exact: true }).press('ArrowRight')
    await expect(page.getByRole('radio', { name: '4 sao', exact: true })).toBeChecked()
    await page
      .getByRole('textbox', { name: 'Nội dung đánh giá *', exact: true })
      .fill('Sản phẩm kiểm thử giao diện đánh giá ' + f.suffix)
    await page.screenshot({ path: 'test-results/review-stars.png', fullPage: true })
    await page.getByRole('button', { name: 'Gửi đánh giá', exact: true }).click()
    await expect(
      page.getByText('Cảm ơn bạn! Đánh giá đã được gửi thành công.', { exact: true }),
    ).toBeVisible()
    await page.goto('/account/returns/new?orderCode=' + order.orderCode)
    const returnForm = page.locator('.return-cart')
    await returnForm.getByRole('checkbox', { name: /^Chọn trả/ }).check()
    await page.getByRole('combobox', { name: 'Lý do', exact: true }).selectOption('wrong_size')
    await page
      .getByRole('textbox', { name: 'Mô tả lý do', exact: true })
      .fill('QA Browser yêu cầu đổi trả hàng ' + f.suffix)
    const returnedResponse = page.waitForResponse(
      (r) => r.url().endsWith('/api/customers/me/returns') && r.request().method() === 'POST',
    )
    await page.getByRole('button', { name: 'Gửi yêu cầu trả hàng', exact: true }).click()
    const returned = await returnedResponse
    expect(returned.ok(), await returned.text()).toBeTruthy()
    const detail = await returned.json()
    await expect(
      page.getByText('Đã gửi yêu cầu trả hàng cho đơn ' + order.orderCode + '.', { exact: true }),
    ).toBeVisible()
    // The coupon took 10.000đ off the only unit, so the refund is what the customer paid.
    expect(detail.estimatedRefund).toBe(order.subtotal - order.discountAmount)
    await page.goto('/account/returns/' + detail.returnCode)
    await admin.goto('/admin/returns/' + detail.returnCode)
    for (const action of ['Duyệt yêu cầu', 'Đã nhận hàng', 'Kiểm hàng đạt', 'Xác nhận hoàn tiền']) {
      await admin.getByRole('button', { name: action, exact: true }).click()
      const dialog = admin.getByRole('dialog')
      await dialog
        .getByRole('textbox', { name: 'Ghi chú', exact: true })
        .fill('QA Browser hoàn tất kiểm thử')
      if (action === 'Xác nhận hoàn tiền')
        await dialog
          .getByRole('textbox', { name: 'Mã giao dịch hoàn tiền', exact: false })
          .fill('QA-REFUND-' + f.suffix)
      await dialog.getByRole('button', { name: 'Xác nhận', exact: true }).click()
      await expect(dialog).toHaveCount(0)
    }
    await page.reload()
    await expect(
      page.getByText(new RegExp('Đơn ' + order.orderCode + ' · Đã hoàn tiền')),
    ).toBeVisible()
    await admin.screenshot({ path: 'test-results/return-refunded.png', fullPage: true })
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})
test('admin product image create and cross-tab price synchronization', async ({
  page,
  context,
}) => {
  await login(page)
  await page.goto('/admin/products/new')
  await page
    .getByLabel('Thêm hình ảnh', { exact: true })
    .setInputFiles({ name: 'qa-browser.png', mimeType: 'image/png', buffer: png() })
  await expect(page.locator('.admin-editor-images img')).toHaveCount(1)
  const form = page.locator('form').filter({ has: page.locator('input[name=name]') })
  await form.locator('[name=name]').fill('QA UI Create ' + f.suffix)
  await form.locator('[name=categoryId]').selectOption('3')
  await form.locator('[name=description]').fill('QA tạo sản phẩm với ảnh và mô tả')
  await form.locator('[name=materialId]').selectOption({ index: 1 })
  await form.getByRole('textbox', { name: 'Giá cơ bản', exact: false }).fill('100000')
  await expect(form.getByRole('textbox', { name: 'Giá cơ bản', exact: false })).toHaveValue(
    '100.000',
  )
  await page
    .locator('fieldset')
    .filter({ has: page.locator('legend').filter({ hasText: 'Công dụng' }) })
    .getByRole('checkbox')
    .first()
    .click()
  const created = page.waitForResponse(
    (r) => r.url().endsWith('/api/admin/products') && r.request().method() === 'POST',
  )
  await form.getByRole('button', { name: 'Lưu', exact: true }).click()
  const response = await created
  expect(response.ok(), await response.text()).toBeTruthy()
  const product = await response.json()
  createdProducts.push(product.productId)
  await expect(page).toHaveURL(new RegExp('/admin/products/' + product.productId + '/edit'))
  await expect(page.locator('.admin-editor-images img').first()).toBeVisible()
  await page.screenshot({ path: 'test-results/product-created-image.png', fullPage: true })
  const storefront = await context.newPage()
  await storefront.goto('/products/' + f.product.productId)
  await expect(storefront.locator('.detail-price')).toContainText('120.000')
  await page.goto('/admin/products/' + f.product.productId + '/edit')
  const edit = page.locator('form').filter({ has: page.locator('input[name=name]') })
  await edit.getByRole('textbox', { name: 'Giá cơ bản', exact: false }).fill('137000')
  const refresh = storefront.waitForResponse((r) =>
    r.url().endsWith('/api/products/' + f.product.productId),
  )
  await edit.getByRole('button', { name: 'Lưu', exact: true }).click()
  await refresh
  // Variant prices intentionally override the product base price; assert the synchronized payload.
  await expect
    .poll(async () => storefront.evaluate(() => document.body.innerText.includes('137.000')))
    .toBe(true)
  await storefront.close()
  await f.call('/admin/products/' + f.product.productId, 'PATCH', { basePrice: 120000 })
})
test('admin campaign pause and resume, reports CSV and receipt print PDF', async ({ page }) => {
  await login(page)
  await page.goto('/admin/campaigns/' + f.campaign.campaignId)
  await page.getByRole('button', { name: 'Tạm dừng', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Chạy lại / kích hoạt', exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Chạy lại / kích hoạt', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tạm dừng', exact: true })).toBeVisible()
  await page.goto('/admin/reports')
  await page.getByRole('combobox', { name: 'Nhóm theo', exact: true }).selectOption('month')
  await page.getByRole('button', { name: 'Áp dụng', exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Xuất CSV', exact: true }).click()
  const csv = await download
  expect(csv.suggestedFilename()).toContain('month')
  await page.goto('/admin/goods-receipts/' + f.receipt.receiptCode)
  const printing = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản in', exact: true }).click()
  const html = await printing
  await html.saveAs('test-results/' + f.receipt.receiptCode + '.html')
  const fs = await import('node:fs/promises')
  const text = await fs.readFile('test-results/' + f.receipt.receiptCode + '.html', 'utf8')
  expect(text).toContain(f.receipt.receiptCode)
  await page.setContent(text)
  await page.emulateMedia({ media: 'print' })
  await page.pdf({ path: 'test-results/receipt-print.pdf', format: 'A4', printBackground: true })
  await page.screenshot({ path: 'test-results/receipt-print.png', fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ media: 'screen' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('isolated QA admin password rotation keeps the session usable', async ({ page }) => {
  const phone = '07' + f.suffix
  await f.call('/admin/admins', 'POST', {
    fullName: 'QA Browser Admin ' + f.suffix,
    phone,
    password,
  })
  await login(page, phone)
  await page.goto('/admin/password')
  await page.getByRole('textbox', { name: 'Mật khẩu hiện tại', exact: true }).fill(password)
  await page.getByRole('textbox', { name: 'Mật khẩu mới', exact: true }).fill('Changed@12345')
  await page
    .getByRole('textbox', { name: 'Xác nhận mật khẩu mới', exact: true })
    .fill('Changed@12345')
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click()
  await expect(page.getByText('Đã đổi mật khẩu.', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Tổng quan', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Tổng quan cửa hàng', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
  await login(page, phone, 'Changed@12345')
})

test('bank-transfer fallback and admin payment confirmation on an isolated order', async ({
  browser,
}) => {
  const address = (await f.call('/customers/me/addresses', 'GET', undefined, f.customer))[0]
  const order = await f.call(
    '/orders',
    'POST',
    {
      addressId: address.addressId,
      items: [{ variantId: f.variant.variantId, quantity: 1 }],
      paymentMethod: 'bank_transfer',
    },
    f.customer,
  )
  const context = await browser.newContext(),
    customer = await context.newPage(),
    admin = await context.newPage()
  try {
    await login(customer, f.phone)
    await customer.goto('/account/orders/' + order.orderCode)
    await expect(customer.getByText(/Cửa hàng chưa cung cấp thông tin chuyển khoản/)).toBeVisible()
    await login(admin)
    await admin.goto('/admin/orders/' + order.orderCode)
    await admin.getByRole('button', { name: 'Xác nhận đã thanh toán', exact: true }).click()
    const dialog = admin.getByRole('dialog')
    await dialog
      .getByRole('textbox', { name: 'Mã giao dịch / đối soát', exact: true })
      .fill('QA-PAYMENT-' + f.suffix)
    await dialog.getByRole('button', { name: 'Xác nhận', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    const paid = await f.call('/admin/orders/' + order.orderCode)
    expect(paid.paymentStatus).toBe('paid')
    await f.call('/admin/orders/' + order.orderCode + '/transitions', 'POST', {
      toStatus: 'cancelled',
      reason: 'QA kiểm thử xác nhận thanh toán, hủy đơn riêng',
    })
    const cancelled = await f.call('/admin/orders/' + order.orderCode)
    if (cancelled.canConfirmRefunded)
      await f.call('/admin/orders/' + order.orderCode + '/payment', 'POST', {
        action: 'confirm_refunded',
        reference: 'QA-REFUND-' + f.suffix,
      })
  } finally {
    await context.close()
  }
})
test('goods receipt UI creates and completes stock, concurrent completion applies once', async ({
  page,
}) => {
  await login(page)
  await page.goto('/admin/goods-receipts/new')
  await page.getByRole('textbox', { name: 'Tìm sản phẩm/SKU', exact: true }).fill(f.variant.sku)
  await page
    .getByRole('combobox', { name: 'Nhà cung cấp', exact: false })
    .selectOption(String(f.supplier.supplierId))
  const row = page.locator('tbody tr').first()
  await expect(
    row.getByRole('combobox').locator('option[value="' + f.variant.variantId + '"]'),
  ).toHaveCount(1)
  await row.getByRole('combobox').selectOption(String(f.variant.variantId))
  await row.getByRole('spinbutton').fill('2')
  await row.getByRole('textbox').fill('45000')
  await expect(row.getByRole('textbox')).toHaveValue('45.000')
  const before = await f.call('/admin/inventory/' + f.variant.variantId)
  const created = page.waitForResponse(
    (r) => r.url().endsWith('/api/admin/goods-receipts') && r.request().method() === 'POST',
  )
  await page.getByRole('button', { name: 'Lưu', exact: true }).click()
  const response = await created
  expect(response.ok(), await response.text()).toBeTruthy()
  const receipt = await response.json()
  await expect(page).toHaveURL(new RegExp('/admin/goods-receipts/' + receipt.receiptCode))
  await page.getByRole('button', { name: 'Hoàn tất nhập kho', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Hoàn tất nhập kho', exact: true })).toHaveCount(0)
  const after = await f.call('/admin/inventory/' + f.variant.variantId)
  expect(after.onHand - before.onHand).toBe(2)
  const duplicate = await f.call('/admin/goods-receipts', 'POST', {
    supplierId: f.supplier.supplierId,
    receivedAt: new Date().toISOString(),
    items: [{ variantId: f.variant.variantId, quantity: 2, unitCost: 45000 }],
  })
  const url = f.base + '/admin/goods-receipts/' + duplicate.receiptCode + '/complete',
    options = { headers: { Authorization: 'Bearer ' + f.admin } }
  const results = await Promise.all([api.post(url, options), api.post(url, options)])
  expect(results.map((r) => r.status()).sort()).toEqual([200, 409])
  const final = await f.call('/admin/inventory/' + f.variant.variantId)
  expect(final.onHand - after.onHand).toBe(2)
})
test('responsive uploaded image actually loads a srcset candidate on mobile', async ({
  browser,
}) => {
  const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
    }),
    page = await context.newPage()
  try {
    await page.goto('/products/' + f.product.productId)
    const img = page.locator('.gallery-main img')
    await expect(img).toBeVisible()
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0))
      .toBe(true)
    const result = await img.evaluate((i: HTMLImageElement) => ({
      src: i.currentSrc,
      srcset: i.srcset,
      width: i.naturalWidth,
    }))
    expect(result.srcset).toContain('400w')
    const candidate = result.srcset
      .split(',')
      .find((v) => v.trim().endsWith(' 400w'))
      ?.trim()
      .split(/\s+/)[0]
    expect(candidate).toBeTruthy()
    expect(result.src).toBe(new URL(candidate!, page.url()).href)
    test.info().annotations.push({ type: 'loaded-image', description: JSON.stringify(result) })
  } finally {
    await context.close()
  }
})
