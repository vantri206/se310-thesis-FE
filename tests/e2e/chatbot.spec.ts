import { test, expect, type Page, type Route } from '@playwright/test'
import { login } from './helpers'

// Every API request is intercepted: these tests check the chat UI, not the real chatbot backend.
const customer = {
  userId: 21,
  fullName: 'Khách kiểm thử',
  phone: '0900000012',
  role: 'customer',
  createdAt: '2026-10-01T00:00:00Z',
}
const size = (suggestedSize: string, matchType: string, inStock = true) => ({
  suggestedSize,
  matchType,
  inStock,
  candidates: [{ sizeLabel: suggestedSize, distance: 0 }],
})
const product = (productId: number, extra = {}) => ({
  productId,
  slug: 'ao-' + productId,
  name: 'Áo sơ mi mẫu ' + productId,
  priceMin: 250000,
  priceMax: 300000,
  imageUrl: null,
  sizes: ['S', 'M'],
  inStock: true,
  sizeRecommendation: null,
  ...extra,
})
const answer = (extra = {}) => ({
  reply: 'Mình tìm thấy một số Áo sơ mi phù hợp:',
  products: [product(1)],
  sizeRecommendation: null,
  ...extra,
})
type Body = { message: string; productId?: unknown }

let errors: string[] = []
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
})
test.afterEach(() => expect(errors).toEqual([]))

async function mockApi(page: Page, chat: (route: Route, body: Body, call: number) => unknown) {
  const bodies: Body[] = []
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api', '')
    if (path === '/chat') {
      const body = route.request().postDataJSON() as Body
      bodies.push(body)
      return chat(route, body, bodies.length)
    }
    let json: unknown = []
    if (path === '/auth/login')
      json = {
        user: customer,
        accessToken: 'ui-test-token',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      }
    else if (path === '/auth/me') json = customer
    else if (path === '/storefront/policies')
      json = { freeShippingThreshold: 500000, returnWindowDays: 7 }
    else if (path === '/cart')
      json = {
        items: [],
        totalQuantity: 0,
        selectedSubtotal: 0,
        selectedQuantity: 0,
        subtotal: 0,
      }
    else if (path === '/customers/me/notifications/unread-count') json = { unreadCount: 0 }
    else if (path === '/catalog/facets')
      json = { sizes: [], colors: [], materials: [], occasions: [] }
    else if (path === '/products') json = { items: [], page: 1, pageSize: 12, totalCount: 0 }
    else if (/^\/products\/\d+$/.test(path))
      json = {
        productId: 3,
        name: 'Áo kiểm thử',
        categoryId: 1,
        categoryName: 'Áo',
        basePrice: 200000,
        status: 'active',
        description: '',
        material: 'Cotton',
        images: [],
        variants: [],
        sizeChart: null,
      }
    else if (/\/reviews$/.test(path))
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
  return bodies
}
const panel = (page: Page) => page.getByRole('dialog', { name: 'Trợ lý mua sắm' })
const input = (page: Page) => panel(page).getByLabel('Nhập câu hỏi')
const open = (page: Page) => page.getByRole('button', { name: 'Mở trợ lý mua sắm' }).click()

test('sends a message and shows the reply with product cards', async ({ page }) => {
  const bodies = await mockApi(page, (route) =>
    route.fulfill({
      json: answer({
        reply: '<b>Gợi ý</b> cho bạn',
        products: [
          product(1, { imageUrl: '/broken.jpg' }),
          product(2, { priceMax: 250000, inStock: false }),
          product(3, { priceMin: null, priceMax: null }),
          product(4),
        ],
      }),
    }),
  )
  await page.route('**/broken.jpg', (route) => route.fulfill({ status: 404 }))
  await page.goto('/')
  await open(page)
  await expect(input(page)).toBeFocused()
  await input(page).fill('Tìm áo')
  await input(page).press('Shift+Enter')
  await input(page).pressSequentially('sơ mi')
  expect(bodies).toHaveLength(0)
  await input(page).press('Enter')
  await expect(panel(page).getByText('<b>Gợi ý</b> cho bạn', { exact: true })).toBeVisible()
  expect(bodies).toEqual([{ message: 'Tìm áo\nsơ mi' }])
  await expect(input(page)).toHaveValue('')
  const cards = panel(page).locator('.chat-product')
  await expect(cards).toHaveCount(3)
  await expect(cards.nth(0)).toContainText(/Từ 250\.000.*Size S, M.*Còn hàng/)
  await expect(cards.nth(0).locator('svg')).toBeVisible()
  await expect(cards.nth(1)).toContainText('Hết hàng')
  await expect(cards.nth(1)).not.toContainText('Từ')
  await expect(cards.nth(1).locator('svg')).toBeVisible()
  await expect(cards.nth(2)).toContainText('Chưa có giá')
  await panel(page).getByRole('button', { name: 'Xem thêm 1 sản phẩm' }).click()
  await expect(cards).toHaveCount(4)
  await cards.nth(3).click()
  await expect(page).toHaveURL(/\/products\/4$/)
  await expect(panel(page).getByText('<b>Gợi ý</b> cho bạn', { exact: true })).toBeVisible()
})

test('shows exact and closest size suggestions', async ({ page }) => {
  await mockApi(page, (route) =>
    route.fulfill({
      json: answer({
        products: [
          product(1, { sizeRecommendation: size('M', 'exact') }),
          product(2, { sizeRecommendation: size('L', 'closest', false) }),
        ],
      }),
    }),
  )
  await page.goto('/')
  await open(page)
  await panel(page)
    .getByRole('button', { name: /^Cao 165 cm/ })
    .click()
  await expect(panel(page).getByText('Size M · Phù hợp', { exact: true })).toBeVisible()
  await expect(panel(page).getByText('Size L · Gần nhất · Hết size', { exact: true })).toBeVisible()
})

test('sends the viewed product as a string until it is dismissed or left', async ({ page }) => {
  const bodies = await mockApi(page, (route) =>
    route.fulfill({
      json: answer({ products: [], sizeRecommendation: size('M', 'exact') }),
    }),
  )
  await page.goto('/products/3')
  await open(page)
  const context = panel(page).getByText('Đang hỏi về sản phẩm này')
  const ask = async (text: string, count: number) => {
    await input(page).fill(text)
    await input(page).press('Enter')
    await expect(panel(page).getByText('Size M · Phù hợp')).toHaveCount(count)
  }
  await expect(context).toBeVisible()
  await ask('Cao 165 cm', 1)
  await panel(page).getByRole('button', { name: 'Bỏ sản phẩm khỏi câu hỏi' }).click()
  await expect(context).toBeHidden()
  await ask('Tìm quần', 2)
  await page.getByRole('link', { name: 'Tất cả', exact: true }).click()
  await expect(page).toHaveURL(/\/products$/)
  await expect(page.getByRole('heading', { name: 'Tất cả sản phẩm' })).toBeVisible()
  await page.goBack()
  await expect(context).toBeVisible()
  await page.goForward()
  await expect(context).toBeHidden()
  await ask('Tìm áo', 3)
  expect(bodies).toEqual([
    { message: 'Cao 165 cm', productId: '3' },
    { message: 'Tìm quần' },
    { message: 'Tìm áo' },
  ])
})

test('keeps a failed message and retries it without a duplicate', async ({ page }) => {
  const bodies = await mockApi(page, (route, _body, call) =>
    call === 1 ? route.fulfill({ status: 500, body: '' }) : route.fulfill({ json: answer() }),
  )
  await page.goto('/')
  await open(page)
  await input(page).fill('Tìm áo sơ mi')
  await panel(page).getByRole('button', { name: 'Gửi', exact: true }).click()
  await expect(panel(page).getByText(/Không thể kết nối máy chủ/)).toBeVisible()
  await panel(page).getByRole('button', { name: 'Thử lại' }).click()
  await expect(panel(page).getByText(answer().reply)).toBeVisible()
  await expect(panel(page).locator('.chat-message.user')).toHaveCount(1)
  await expect(panel(page).getByRole('button', { name: 'Thử lại' })).toHaveCount(0)
  expect(bodies).toHaveLength(2)
})

test('times out after 15 seconds', async ({ page }) => {
  await page.clock.install()
  await mockApi(page, () => undefined)
  await page.goto('/')
  await open(page)
  await input(page).fill('Tìm áo')
  await input(page).press('Enter')
  await expect(panel(page).getByText('Đang trả lời…')).toBeVisible()
  await page.clock.runFor(15100)
  await expect(panel(page).getByText(/phản hồi quá lâu/)).toBeVisible()
  await expect(panel(page).getByRole('button', { name: 'Thử lại' })).toBeEnabled()
})

test('blocks empty, oversized, composing and duplicate messages', async ({ page }) => {
  let release = () => {}
  const bodies = await mockApi(page, async (route) => {
    await new Promise<void>((resolve) => (release = resolve))
    await route.fulfill({ json: answer() })
  })
  await page.goto('/')
  await open(page)
  const submit = panel(page).getByRole('button', { name: 'Gửi', exact: true })
  await expect(submit).toBeDisabled()
  await input(page).fill('   ')
  await input(page).press('Enter')
  await expect(submit).toBeDisabled()
  await expect(input(page)).toHaveAttribute('maxlength', '500')
  await input(page).fill('áo')
  await input(page).dispatchEvent('keydown', {
    key: 'Enter',
    isComposing: true,
  })
  await expect(panel(page).locator('.chat-message.user')).toHaveCount(0)
  expect(bodies).toHaveLength(0)
  await input(page).press('Enter')
  await expect(panel(page).getByText('Đang trả lời…')).toBeVisible()
  await input(page).fill('quần')
  await input(page).press('Enter')
  await expect(submit).toBeDisabled()
  await expect(input(page)).toHaveValue('quần')
  await expect(panel(page).locator('.chat-message.user')).toHaveCount(1)
  release()
  await expect(panel(page).getByText(answer().reply)).toBeVisible()
  expect(bodies).toHaveLength(1)
})

test('clearing drops the pending answer', async ({ page }) => {
  let release = () => {}
  await mockApi(page, async (route, _body, call) => {
    if (call === 1) await new Promise<void>((resolve) => (release = resolve))
    await route
      .fulfill({ json: answer({ reply: 'Trả lời ' + call, products: [] }) })
      .catch(() => {})
  })
  await page.goto('/')
  await open(page)
  await input(page).fill('câu một')
  await input(page).press('Enter')
  await panel(page).getByRole('button', { name: 'Xóa hội thoại' }).click()
  await expect(panel(page).getByText('câu một')).toHaveCount(0)
  await input(page).fill('câu hai')
  await input(page).press('Enter')
  release()
  await expect(panel(page).getByText('Trả lời 2')).toBeVisible()
  await expect(panel(page).getByText('Trả lời 1')).toHaveCount(0)
})

test('survives reload and is removed on sign out', async ({ page }) => {
  await mockApi(page, (route) => route.fulfill({ json: answer() }))
  await login(page, customer.phone)
  await open(page)
  await input(page).fill('Mình nặng 55 kg')
  await input(page).press('Enter')
  await expect(panel(page).getByText(answer().reply)).toBeVisible()
  await page.goto('/account/profile')
  await open(page)
  await expect(panel(page).getByText('Mình nặng 55 kg')).toBeVisible()
  await expect(panel(page).locator('.chat-product')).toHaveCount(1)
  await page
    .getByRole('main')
    .getByRole('button', { name: /Đăng xuất/ })
    .first()
    .click()
  await expect(panel(page).getByText('Mình nặng 55 kg')).toHaveCount(0)
  expect(await page.evaluate(() => sessionStorage.getItem('se310:chat'))).toBeNull()
})

test('ignores broken stored data', async ({ page }) => {
  await mockApi(page, (route) => route.fulfill({ json: answer() }))
  await page.addInitScript(() =>
    sessionStorage.setItem(
      'se310:chat',
      JSON.stringify({
        owner: null,
        messages: [{ role: 'bot', id: 'x', products: 5 }, 7],
      }),
    ),
  )
  await page.goto('/')
  await open(page)
  await expect(panel(page).getByRole('button', { name: 'Tìm áo sơ mi' })).toBeVisible()
})

test('Escape closes the panel and returns focus', async ({ page }) => {
  await mockApi(page, (route) => route.fulfill({ json: answer() }))
  await page.goto('/')
  await open(page)
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Mở trợ lý mua sắm' })).toBeFocused()
})

test('fits a 390 px phone and reveals the opened product', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await mockApi(page, (route) =>
    route.fulfill({
      json: answer({
        reply: 'a'.repeat(300),
        products: [product(1, { name: 'Áo sơ mi ' + 'rất dài '.repeat(20) })],
      }),
    }),
  )
  await page.goto('/')
  await open(page)
  await input(page).fill('Tìm áo')
  await input(page).press('Enter')
  await expect(panel(page).locator('.chat-product')).toBeVisible()
  const box = (await panel(page).boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(390)
  expect(
    await page.evaluate(() => {
      const log = document.querySelector('.chat-log')!
      return (
        document.documentElement.scrollWidth <= innerWidth && log.scrollWidth <= log.clientWidth
      )
    }),
  ).toBe(true)
  await panel(page).locator('.chat-product').click()
  await expect(page).toHaveURL(/\/products\/1$/)
  await expect(panel(page)).toHaveCount(0)
})
