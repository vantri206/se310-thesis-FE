import { test, expect } from '@playwright/test'
import { login } from './helpers'

// These UI regressions intercept every API request. They never change real reviews or orders.
const customer = {
  userId: 21,
  fullName: 'Khách kiểm thử',
  phone: '0900000012',
  role: 'customer',
  createdAt: '2026-10-01T00:00:00Z',
}
const product = {
  productId: 3,
  name: 'Áo kiểm thử đầy đủ thông tin',
  categoryId: 1,
  categoryName: 'Áo thun',
  basePrice: 200000,
  status: 'active',
  description: 'Sản phẩm dùng để kiểm tra giao diện.',
  material: 'Cotton',
  images: [],
  variants: [],
  sizeChart: null,
}
const line = {
  orderItemId: 1,
  productId: 3,
  productName: product.name,
  imageUrl: null,
  sku: 'QA-M-BLACK',
  size: 'M',
  color: 'Đen',
  quantity: 2,
  unitPrice: 200000,
  lineTotal: 400000,
  reviewable: true,
  discountAmount: 0,
}
const order = {
  orderCode: 'THM-UI',
  status: 'delivered',
  placedAt: '2026-11-20T00:00:00Z',
  deliveredAt: '2026-11-22T00:00:00Z',
  totalAmount: 430000,
  itemCount: 2,
  canCancel: false,
  canReturn: true,
  recipientName: customer.fullName,
  recipientPhone: customer.phone,
  addressLine: '12 Nguyễn Huệ',
  ward: 'Phường Bến Nghé',
  district: 'Quận 1',
  province: 'TP. Hồ Chí Minh',
  paymentMethod: 'cod',
  paymentStatus: 'paid',
  subtotal: 400000,
  discountAmount: 0,
  shippingFee: 30000,
  items: [line],
  preview: [line],
  timeline: [{ status: 'delivered', note: 'Giao hàng thành công', at: '2026-11-22T00:00:00Z' }],
}
let errors: string[] = []
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
})
test.afterEach(() => expect(errors).toEqual([]))
async function mockApi(page) {
  let submitted: { rating: number; comment: string } | undefined
  await page.route('**/api/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname.replace('/api', '')
    let json: unknown = []
    if (path === '/auth/login')
      json = {
        user: customer,
        accessToken: 'ui-test-token',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      }
    else if (path === '/auth/me') json = customer
    else if (path === '/customers/me/reviewable-items')
      json = submitted
        ? []
        : [{ ...line, orderCode: order.orderCode, deliveredAt: order.deliveredAt }]
    else if (path === '/customers/me/reviews')
      json = submitted
        ? [
            {
              reviewId: 7,
              productId: 3,
              productName: product.name,
              rating: submitted.rating,
              comment: submitted.comment,
              status: 'published',
              createdAt: '2026-11-24T00:00:00Z',
            },
          ]
        : []
    else if (path === '/products/3/reviews' && req.method() === 'POST') {
      submitted = req.postDataJSON()
      json = { reviewId: 7 }
    } else if (path === '/products/3/reviews') {
      const all = [
        {
          reviewId: 1,
          productId: 3,
          reviewerName: 'Khách A',
          rating: 5,
          comment: 'Chất vải tốt và rất dễ mặc.',
          createdAt: '2026-11-23T00:00:00Z',
        },
        {
          reviewId: 2,
          productId: 3,
          reviewerName: 'Khách B',
          rating: 4,
          comment: 'Phom dáng phù hợp với tôi.',
          createdAt: '2026-11-22T00:00:00Z',
        },
      ]
      const items = all.filter(
        (item) =>
          !url.searchParams.get('rating') || item.rating === Number(url.searchParams.get('rating')),
      )
      json = {
        items,
        page: 1,
        pageSize: 10,
        totalCount: items.length,
        reviewCount: 2,
        averageRating: 4.5,
        ratingCounts: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
        withCommentCount: 2,
      }
    } else if (path === '/storefront/policies')
      json = { freeShippingThreshold: 500000, returnWindowDays: 7 }
    else if (path === '/cart')
      json = { items: [], totalQuantity: 0, selectedSubtotal: 0, selectedQuantity: 0, subtotal: 0 }
    else if (path === '/products/3') json = product
    else if (path === '/customers/me/orders/counts')
      json = { all: 1, active: 0, shipping: 0, delivered: 1, cancelled: 0, deliveryFailed: 0 }
    else if (path === '/customers/me/orders/THM-UI') json = order
    else if (path === '/customers/me/orders')
      json = { items: [order], page: 1, pageSize: 10, totalCount: 1 }
    else if (path === '/customers/me/orders/actionable')
      json = { items: [order], cancellableCount: 0, returnableCount: 1 }
    else if (path === '/customers/me/notifications/unread-count') json = { unreadCount: 1 }
    else if (path === '/customers/me/notifications')
      json = {
        items: [
          {
            notificationId: 1,
            title: 'Ưu đãi mới',
            body: 'Voucher đã được gửi vào ví.',
            type: 'voucher_issued',
            isRead: false,
            createdAt: '2026-11-23T00:00:00Z',
          },
        ],
        page: 1,
        pageSize: 20,
        totalCount: 1,
      }
    else if (path === '/customers/me/vouchers')
      json = [
        {
          userCouponId: 1,
          status: 'available',
          expiresAt: '2026-12-30T00:00:00Z',
          usedAt: null,
          coupon: {
            couponId: 1,
            code: 'WELCOME',
            summary: 'Giảm 10% cho đơn hàng',
            minimumOrderAmount: 200000,
          },
        },
      ]
    else if (path === '/customers/me/returns')
      json = [
        {
          returnId: 1,
          returnCode: 'RTN-UI',
          orderCode: 'THM-UI',
          status: 'requested',
          itemCount: 1,
          estimatedRefund: 200000,
          requestedAt: '2026-11-23T00:00:00Z',
          waitingDays: 1,
        },
      ]
    await route.fulfill({ json })
  })
  await login(page, customer.phone)
  return () => submitted
}

test('my reviews opens a real composer, supports keyboard stars and posts trimmed content', async ({
  page,
}) => {
  const submitted = await mockApi(page)
  await page.goto('/account/reviews?productId=3')
  const modal = page.getByRole('dialog', { name: 'Đánh giá sản phẩm', exact: true })
  await expect(modal).toBeVisible()
  await modal.getByRole('radio', { name: '5 sao', exact: true }).focus()
  await modal.getByRole('radio', { name: '5 sao', exact: true }).press('ArrowLeft')
  await expect(modal.getByRole('radio', { name: '4 sao', exact: true })).toBeChecked()
  await modal
    .getByRole('textbox', { name: 'Nội dung đánh giá *', exact: true })
    .fill('  Chất vải tốt và form rất vừa vặn.  ')
  await expect(modal.getByRole('textbox', { name: 'Tên hiển thị', exact: true })).toHaveValue(
    customer.fullName,
  )
  await modal.getByRole('button', { name: 'Gửi đánh giá', exact: true }).click()
  await expect(modal).toHaveCount(0)
  expect(submitted()).toEqual({ rating: 4, comment: 'Chất vải tốt và form rất vừa vặn.' })
  await expect(page.getByText('Chất vải tốt và form rất vừa vặn.', { exact: true })).toBeVisible()
})

test('public star filters keep global rating and show empty results correctly', async ({
  page,
}) => {
  await mockApi(page)
  await page.goto('/products/3#reviews')
  await page.getByRole('button', { name: '4 sao (1)', exact: true }).click()
  await expect(page.locator('.public-review')).toHaveCount(1)
  await expect(page.getByText('Phom dáng phù hợp với tôi.', { exact: true })).toBeVisible()
  await expect(page.locator('.rating-score strong')).toHaveText('4,5')
  await page.getByRole('button', { name: '1 sao (0)', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Chưa có đánh giá phù hợp với bộ lọc' }),
  ).toBeVisible()
  await expect(page.locator('.rating-score strong')).toHaveText('4,5')
})

test('order cards and detail expose products, prices, address and review destination', async ({
  page,
}) => {
  await mockApi(page)
  await page.goto('/account/orders')
  await expect(page.getByText('Phân loại: Size M · Đen', { exact: true })).toBeVisible()
  await expect(page.locator('.customer-product-amount')).toHaveText('400.000₫')
  await expect(page.locator('.customer-order-total')).toContainText('430.000₫')
  await page.getByRole('link', { name: 'Xem chi tiết', exact: false }).click()
  await expect(page.getByRole('heading', { name: 'Địa chỉ nhận hàng', exact: true })).toBeVisible()
  await expect(
    page.getByText('12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Viết đánh giá', exact: true })).toHaveAttribute(
    'href',
    '/account/reviews?productId=3',
  )
})

test('customer screens and review modal fit mobile viewports', async ({ page }) => {
  await mockApi(page)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    for (const path of [
      '/account/orders',
      '/account/orders/THM-UI',
      '/account/reviews',
      '/account/vouchers',
      '/account/notifications',
      '/account/returns',
      '/account/actions',
    ]) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible()
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        path + ' at ' + width,
      ).toBe(true)
    }
    await page.goto('/account/reviews?productId=3')
    const modal = page.getByRole('dialog')
    await expect(modal).toBeVisible()
    expect((await modal.boundingBox())!.width).toBeLessThanOrEqual(width)
    await modal.getByRole('button', { name: 'Hủy đánh giá', exact: true }).click()
    await expect(modal).toHaveCount(0)
  }
})

test('failed review submission preserves the selected stars and written content', async ({
  page,
}) => {
  await mockApi(page)
  await page.route('**/api/products/3/reviews', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 409, json: { message: 'Đánh giá đã tồn tại, vui lòng tải lại.' } })
      : route.fallback(),
  )
  await page.goto('/account/reviews?productId=3')
  const modal = page.getByRole('dialog')
  await modal.getByRole('radio', { name: '3 sao', exact: true }).check()
  await modal
    .getByRole('textbox', { name: 'Nội dung đánh giá *', exact: true })
    .fill('Nội dung cần được giữ lại khi gửi lỗi.')
  await modal.getByRole('button', { name: 'Gửi đánh giá', exact: true }).click()
  await expect(modal.getByRole('alert')).toBeVisible()
  await expect(modal.getByRole('radio', { name: '3 sao', exact: true })).toBeChecked()
  await expect(
    modal.getByRole('textbox', { name: 'Nội dung đánh giá *', exact: true }),
  ).toHaveValue('Nội dung cần được giữ lại khi gửi lỗi.')
  await expect(modal.getByRole('button', { name: 'Gửi đánh giá', exact: true })).toBeEnabled()
})

test('cancelling an eligible order requires a reason and confirmation', async ({ page }) => {
  await mockApi(page)
  let cancelled = false
  let reason = ''
  await page.route('**/api/customers/me/orders/THM-UI**', async (route) => {
    if (route.request().method() === 'POST') {
      reason = route.request().postDataJSON().reason
      cancelled = true
      await route.fulfill({ json: {} })
    } else
      await route.fulfill({
        json: {
          ...order,
          status: cancelled ? 'cancelled' : 'pending',
          canCancel: !cancelled,
          canReturn: false,
          cancelReason: reason,
        },
      })
  })
  await page.goto('/account/orders/THM-UI?action=cancel')
  const modal = page.getByRole('dialog', { name: 'Hủy đơn THM-UI', exact: true })
  await expect(modal).toBeVisible()
  expect(cancelled).toBe(false)
  await modal
    .getByRole('textbox', { name: 'Lý do hủy *', exact: true })
    .fill('  Tôi muốn đổi sang sản phẩm khác.  ')
  await modal.getByRole('button', { name: 'Xác nhận hủy đơn', exact: true }).click()
  await expect(modal).toHaveCount(0)
  expect(reason).toBe('Tôi muốn đổi sang sản phẩm khác.')
  await expect(
    page.locator('.order-detail-summary').getByText('Đã hủy', { exact: true }),
  ).toBeVisible()
})

test('product size table shows height and weight and refreshes after admin changes', async ({
  page,
}) => {
  await mockApi(page)
  let minimum = 155
  await page.route('**/api/products/3', (route) =>
    route.fulfill({
      json: {
        ...product,
        sizeChart: {
          name: 'Bảng size cập nhật',
          items: [
            {
              sizeLabel: 'M',
              heightMinCm: minimum,
              heightMaxCm: 170,
              weightMinKg: 52,
              weightMaxKg: 65,
              notes: 'Phom vừa',
              chestCm: 90,
            },
          ],
        },
      },
    }),
  )
  await page.goto('/products/3')
  const table = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Bảng size cập nhật', exact: true }) })
    .getByRole('table')
  await expect(table.getByRole('cell', { name: '155 – 170', exact: true })).toBeVisible()
  await expect(table.getByRole('columnheader', { name: 'Dài (cm)', exact: true })).toHaveCount(0)
  minimum = 158
  await page.evaluate(() => window.dispatchEvent(new Event('se310:catalog-updated')))
  await expect(table.getByRole('cell', { name: '158 – 170', exact: true })).toBeVisible()
})

test('inline return cart selects items and quantities and submits the reason for its order', async ({
  page,
}) => {
  await mockApi(page)
  let submitted
  await page.route('**/api/customers/me/orders/THM-UI/returnable-items', (route) =>
    route.fulfill({
      json: {
        orderCode: 'THM-UI',
        eligible: true,
        returnDeadline: '2026-12-01T00:00:00Z',
        items: [
          { ...line, purchasedQuantity: 3, remainingQuantity: 2, refundPerUnit: 200000 },
          { ...line, orderItemId: 2, productName: 'Đã trả hết', remainingQuantity: 0 },
        ],
      },
    }),
  )
  await page.route('**/api/customers/me/returns', (route) => {
    if (route.request().method() === 'POST') submitted = route.request().postDataJSON()
    return route.fulfill({
      json: route.request().method() === 'POST' ? { returnCode: 'RET-NEW' } : [],
    })
  })
  await page.goto('/account/returns')
  await expect(page.getByRole('link', { name: 'Tạo yêu cầu trả hàng', exact: true })).toHaveCount(0)
  const available = page.locator('.customer-returnable-products')
  await expect(available.getByText('Đã trả hết', { exact: true })).toHaveCount(0)
  await available.getByRole('link', { name: 'Gửi yêu cầu trả hàng', exact: true }).click()
  const submit = available.getByRole('button', { name: 'Gửi yêu cầu trả hàng', exact: true })
  await expect(submit).toBeDisabled()
  await available.getByRole('checkbox', { name: 'Chọn trả ' + product.name, exact: true }).check()
  const plus = available.getByRole('button', { name: 'Tăng số lượng ' + product.name, exact: true })
  await plus.click()
  await expect(plus).toBeDisabled()
  await available
    .getByRole('textbox', { name: 'Mô tả lý do', exact: true })
    .fill('  Sản phẩm không vừa, còn nguyên tem.  ')
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await submit.click()
  await expect(
    page.getByText('Đã gửi yêu cầu trả hàng cho đơn THM-UI.', { exact: true }),
  ).toBeVisible()
  expect(submitted).toEqual({
    orderCode: 'THM-UI',
    reason: 'wrong_size',
    description: 'Sản phẩm không vừa, còn nguyên tem.',
    items: [{ orderItemId: 1, quantity: 2 }],
  })
})
