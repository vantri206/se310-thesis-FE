import { test, expect, type Page } from '@playwright/test'
import { login } from './helpers'

// Every API request is intercepted: these tests check the storefront presentation, not the backend.
const image = '/images/products/P17-1.webp'
const names = ['Áo thun', 'Áo sơ mi', 'Quần dài', 'Áo polo']
const products = Array.from({ length: 50 }, (_, i) => ({
  productId: i + 1,
  slug: null,
  name: names[i % 4] + ' mẫu ' + (i + 1),
  categoryId: (i % 4) + 1,
  categoryName: names[i % 4],
  priceMin: 200000,
  priceMax: 200000,
  compareAtPrice: i < 12 ? 250000 : null,
  discountPercent: i === 5 ? 40 : i < 12 ? 20 : null,
  inStock: true,
  image: { imageUrl: image, altText: null },
  hoverImage: null,
  colors: [],
  occasions: [{ id: 1, name: 'Đi làm', slug: i % 2 ? 'work' : 'casual' }],
}))
const detail = {
  ...products[0],
  basePrice: 200000,
  status: 'active',
  description: 'Mô tả',
  material: 'Cotton',
  images: [{ imageUrl: image, altText: null }],
  sizeChart: null,
  variants: ['S', 'M'].map((size, i) => ({
    variantId: i + 1,
    colorId: 1,
    size,
    color: 'Trắng',
    hexCode: '#fff',
    price: 200000,
    status: 'active',
    quantityOnHand: i * 5,
    quantityReserved: 0,
  })),
}
let errors: string[] = []
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
})
test.afterEach(() => expect(errors).toEqual([]))

async function mockApi(page: Page, list: unknown[] | 'error' = products) {
  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.replace('/api', '')
    const number = Number(url.searchParams.get('page') ?? 1)
    const size = Number(url.searchParams.get('pageSize') ?? 12)
    if (path === '/products' && list === 'error') return route.fulfill({ status: 500, body: '' })
    let json: unknown = []
    if (path === '/products' && list !== 'error')
      json = {
        items: list.slice((number - 1) * size, number * size),
        page: number,
        pageSize: size,
        totalCount: list.length,
      }
    else if (path === '/products/1') json = detail
    else if (path === '/categories')
      json = names.map((name, i) => ({
        categoryId: i + 1,
        name,
        slug: 'c' + i,
        displayOrder: i,
        productCount: 5,
      }))
    else if (path === '/catalog/facets')
      json = { sizes: [], colors: [], materials: [], occasions: [], productCount: 0 }
    else if (path === '/storefront/policies')
      json = { shippingFee: 30000, freeShippingThreshold: 500000, returnWindowDays: 7 }
    else if (path === '/coupons')
      json = [
        {
          coupon: { couponId: 1, code: 'XINCHAO', summary: 'Giảm 10%' },
          expiresAt: '2027-01-20T00:00:00Z',
          remainingUses: null,
        },
      ]
    else if (path.endsWith('/reviews'))
      json = {
        items: [],
        page: 1,
        pageSize: 10,
        totalCount: 0,
        reviewCount: 0,
        averageRating: 0,
        ratingCounts: {},
        withCommentCount: 0,
      }
    return route.fulfill({ json })
  })
}
const banner = (page: Page) => page.getByRole('region', { name: 'Nổi bật' })

test('category menu stays open while hovering into its panel', async ({ page }) => {
  await mockApi(page)
  await page.goto('/')

  await page.getByRole('button', { name: 'Áo & Quần' }).hover()
  const categoryLink = page.locator('.mega-panel a').first()
  await categoryLink.hover()

  await expect(categoryLink).toBeVisible()
  await expect(page.locator('.mega-panel')).toBeVisible()
})

test('banner moves, pauses and links to real products', async ({ page }) => {
  await page.clock.install()
  const featured = [
    'coolmate-ao-phao-ultrawarm-puffer',
    'yody-ao-khoac-gio-2-mat',
    'torano-ao-khoac-da-lon-velora',
  ]
  await mockApi(
    page,
    products.map((product, i) => ({ ...product, slug: featured[i] ?? null })),
  )
  await page.goto('/')
  const slide = banner(page).locator('.hero-slide.current')
  await expect(slide.getByRole('link', { name: 'Mùa Lễ Hội Giáng Sinh 2026' })).toHaveAttribute(
    'href',
    '#campaign-winter',
  )
  await page.clock.runFor(6600)
  await expect(slide.getByRole('heading')).toHaveText('Áo Phao & Layering Giữ Ấm')
  await expect(slide.locator('.hero-preview-chip')).toHaveCount(3)
  await expect(slide.locator('.hero-preview-chip').first()).toHaveAttribute('href', '/products/1')
  await banner(page).getByRole('button', { name: 'Tạm dừng banner' }).click()
  await page.mouse.move(0, 0)
  await page.getByRole('link', { name: 'Tài khoản' }).focus()
  await page.clock.runFor(20000)
  await expect(slide.getByRole('heading')).toHaveText('Áo Phao & Layering Giữ Ấm')
  await banner(page).getByRole('button', { name: 'Banner sau' }).click()
  await slide.getByRole('link', { name: 'Giảm Giá Sốc Cuối Năm đến 70%' }).click()
  await expect(page).toHaveURL(/\/sale$/)
  await expect(page.locator('.product-card')).toHaveCount(12)
  await expect(page.locator('.photo-badge.sale').first()).toHaveText('-40%')
})

test('banner stands still for people who prefer reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install()
  await mockApi(page)
  await page.goto('/')
  await expect(banner(page).getByRole('button', { name: 'Tự chuyển banner' })).toBeVisible()
  await page.clock.runFor(20000)
  await expect(
    banner(page).locator('.current').getByRole('link', { name: 'Mùa Lễ Hội Giáng Sinh 2026' }),
  ).toBeVisible()
})

test('home sections show sale prices and a voucher that can be copied', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await mockApi(page)
  await page.goto('/')
  const showcase = page.locator('.showcase-section')
  await expect(showcase.getByRole('tab', { name: 'Giảm giá sốc' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(showcase.locator('.product-card')).toHaveCount(8)
  await expect(showcase.locator('s').first()).toContainText('250.000')
  await expect(showcase.getByRole('link', { name: /Xem 12 sản phẩm giảm giá/ })).toBeVisible()
  await page.getByRole('button', { name: 'Sao chép mã XINCHAO' }).click()
  await expect(page.getByText('Đã chép', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('XINCHAO')
})

test('home without discounts, without products and with a failing API', async ({ page }) => {
  await mockApi(
    page,
    products.map((item) => ({ ...item, discountPercent: null, compareAtPrice: null })),
  )
  await page.goto('/')
  const newestTab = page.getByRole('tab', { name: 'Hàng mới về' })
  await expect(newestTab).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tab', { name: 'Giảm giá sốc', exact: true })).toHaveCount(0)
  await expect(banner(page).locator('.hero-slide')).toHaveCount(5)
  await page.goto('/sale')
  await expect(page.getByText('Hiện chưa có sản phẩm giảm giá')).toBeVisible()
  await page.unrouteAll()
  await mockApi(page, [])
  await page.goto('/')
  await expect(page.getByText('Cửa hàng chưa có sản phẩm')).toBeVisible()
  await page.unrouteAll()
  await mockApi(page, 'error')
  await page.goto('/')
  await expect(page.getByText(/Không thể kết nối máy chủ/)).toBeVisible()
  await page.unrouteAll()
  await mockApi(page)
  await page.getByRole('button', { name: 'Thử lại' }).click()
  await expect(page.locator('.showcase-section .product-card')).toHaveCount(8)
})

test('adding to the cart confirms the item and the free-shipping gap', async ({ page }) => {
  await mockApi(page)
  await page.goto('/products/1')
  const add = page.getByRole('button', { name: 'Thêm vào giỏ', exact: true })
  await page.getByRole('button', { name: 'M', exact: true }).click()
  await add.click()
  const dialog = page.getByRole('dialog', { name: 'Đã thêm vào giỏ' })
  await expect(dialog).toContainText('Áo thun mẫu 1')
  await expect(dialog).toContainText('300.000')
  await dialog.getByRole('button', { name: 'Mua tiếp' }).click()
  await expect(dialog).toHaveCount(0)
  await page.getByLabel('Số lượng').fill('2')
  await add.click()
  await expect(dialog).toContainText('Đơn này đã được miễn phí vận chuyển')
  await dialog.getByRole('link', { name: 'Xem giỏ hàng' }).click()
  await expect(page).toHaveURL(/\/cart$/)
})

test('phone: purchase bar works and nothing overflows', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await mockApi(page)
  for (const path of ['/', '/sale', '/products/1']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      path,
    ).toBe(true)
  }
  const bar = page.locator('.mobile-buy')
  await bar.getByRole('button', { name: 'Chọn size' }).click()
  await page.locator('.size-options').getByRole('button', { name: 'M', exact: true }).click()
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(bar).toContainText('Trắng, size M')
  await bar.getByRole('button', { name: 'Thêm vào giỏ' }).click()
  await expect(page.getByRole('dialog', { name: 'Đã thêm vào giỏ' })).toBeVisible()
})

test('sold-out products come after the ones that can be bought', async ({ page }) => {
  await mockApi(
    page,
    products.map((product, i) => ({ ...product, inStock: i !== 0 })),
  )
  await page.goto('/')
  await page.getByRole('tab', { name: 'Hàng mới về' }).click()
  const section = page.locator('.showcase-section')
  await expect(section.locator('.product-grid h3').first()).toHaveText('Áo sơ mi mẫu 2')
  await expect(section.locator('.product-grid h3').filter({ hasText: /mẫu 1$/ })).toHaveCount(0)
})

test('search asks for the best match and offers it as a sort order', async ({ page }) => {
  await mockApi(page)
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/api/products?')) requests.push(new URL(r.url()).search)
  })
  await page.goto('/products?q=qu%E1%BA%A7n')
  const sort = page.getByRole('combobox', { name: 'Sắp xếp' })
  await expect(sort.locator('option:checked')).toHaveText('Phù hợp nhất')
  expect(requests.at(-1)).not.toContain('sort=')
  await sort.selectOption('price_asc')
  await expect.poll(() => requests.at(-1)).toContain('sort=price_asc')
  await page.goto('/products')
  await expect(sort.locator('option:checked')).toHaveText('Mới nhất')
  await expect(sort.locator('option', { hasText: 'Phù hợp nhất' })).toHaveCount(0)
})

test('every page has its own tab title', async ({ page }) => {
  await mockApi(page)
  for (const [path, title] of [
    ['/', 'Themis Fashion Studio'],
    ['/products', 'Sản phẩm | Themis Fashion Studio'],
    ['/products?category=1', names[0] + ' | Themis Fashion Studio'],
    ['/products/1', 'Áo thun mẫu 1 | Themis Fashion Studio'],
    ['/cart', 'Giỏ hàng | Themis Fashion Studio'],
    ['/policies/returns', 'Chính sách đổi trả | Themis Fashion Studio'],
  ]) {
    await page.goto(path)
    await expect(page).toHaveTitle(title)
  }
  await page.goto('/products?category=1')
  await expect(page).toHaveTitle(names[0] + ' | Themis Fashion Studio')
  await page
    .getByRole('navigation', { name: 'Danh mục sản phẩm' })
    .getByRole('link', { name: 'Tất cả', exact: true })
    .click()
  await expect(page).toHaveTitle('Sản phẩm | Themis Fashion Studio')
})

test('checkout starts with the default address and explains an unused shipping voucher', async ({
  page,
}) => {
  await mockApi(page)
  const reply = (path: string, json: unknown) =>
    page.route('**/api' + path, (route) => route.fulfill({ json }))
  const user = { userId: 9, fullName: 'Khách', phone: '0900000000', role: 'customer' }
  const item = { variantId: 1, productId: 1, productName: 'Áo thun mẫu 1', quantity: 3 }
  const address = { recipientName: 'Khách', recipientPhone: '0900000000', ward: 'P', district: 'Q' }
  await reply('/auth/login', { accessToken: 'token', user })
  await reply('/auth/me', user)
  await reply('/cart', {
    items: [{ ...item, unitPrice: 200000, lineTotal: 600000, selected: true, isPurchasable: true }],
    totalQuantity: 3,
    subtotal: 600000,
    selectedQuantity: 3,
    selectedSubtotal: 600000,
  })
  await reply('/customers/me/addresses', [
    { ...address, addressId: 1, addressLine: 'Công ty', isDefault: false },
    { ...address, addressId: 2, addressLine: 'Nhà riêng', isDefault: true },
  ])
  await reply('/coupons/applicable', [
    {
      source: 'wallet',
      userCouponId: 5,
      coupon: { couponId: 5, code: 'TESTSHIP', summary: 'Miễn phí vận chuyển' },
      expiresAt: '2027-01-20T00:00:00Z',
      eligible: false,
      reason: 'COUPON_FREE_SHIPPING',
      discountAmount: 0,
      shippingDiscount: 0,
    },
  ])
  await login(page, '0900000000')
  await page.goto('/checkout')
  await expect(page.getByRole('combobox', { name: 'Địa chỉ nhận hàng' })).toHaveValue('2')
  await expect(page.getByText(/Đơn này đã được miễn phí vận chuyển, bạn nên giữ mã/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Chọn mã' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Đặt hàng', exact: true })).toBeEnabled()
})
