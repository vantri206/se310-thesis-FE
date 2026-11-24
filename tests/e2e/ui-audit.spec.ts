import { test, expect } from '@playwright/test'
import { login } from './helpers'
import { mkdirSync, writeFileSync } from 'node:fs'

test('sequential read-only UI audit across storefront account and admin', async ({ page }) => {
  test.setTimeout(300000)
  mkdirSync('test-results/ui-audit', { recursive: true })
  const rows: object[] = [],
    failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('response', (response) => {
    if (response.url().includes('/api/') && response.status() >= 500)
      failures.push(response.url() + ' ' + response.status())
  })
  async function sweep(group: string, paths: string[]) {
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 })
      for (const path of paths) {
        await page.goto(path)
        await page.waitForLoadState('networkidle')
        const result = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > innerWidth,
          heading: document.querySelector('main h1, main h2, h1')?.textContent,
          alerts: [...document.querySelectorAll('main [role=alert]')].map((el) => el.textContent),
        }))
        rows.push({ group, path, width, ...result })
        if (result.overflow) failures.push('Overflow ' + path + ' at ' + width)
        if (
          result.alerts.some(
            (message) =>
              !(
                path === '/cart' && message?.includes('Sản phẩm không khả dụng hoặc vượt tồn kho.')
              ),
          )
        )
          failures.push('Alert ' + path + ': ' + result.alerts.join(' '))
        if (width !== 768)
          await page.screenshot({
            path:
              'test-results/ui-audit/' +
              group +
              '-' +
              (path.replace(/\W/g, '_') || 'home') +
              '-' +
              width +
              '.png',
            fullPage: true,
          })
      }
    }
  }
  await sweep('store', [
    '/',
    '/products',
    '/products?category=3',
    '/products/50',
    '/cart',
    '/login',
    '/register',
    '/policies/returns',
  ])
  await login(page, '0900000021')
  await sweep('account', [
    '/cart',
    '/checkout',
    '/account/profile',
    '/account/addresses',
    '/account/orders',
    '/account/orders/TEST-DELIVERED',
    '/account/orders/TEST-PENDING',
    '/account/actions',
    '/account/returns',
    '/account/returns/TEST-RTN-1',
    '/account/returns/new',
    '/account/reviews',
    '/account/notifications',
    '/account/vouchers',
    '/account/password',
  ])
  await page.evaluate(() => localStorage.clear())
  await login(page)
  await sweep('admin', [
    '/admin',
    '/admin/reports',
    '/admin/products',
    '/admin/products/new',
    '/admin/products/50/edit',
    '/admin/categories',
    '/admin/attributes',
    '/admin/materials',
    '/admin/occasions',
    '/admin/size-charts',
    '/admin/inventory',
    '/admin/suppliers',
    '/admin/goods-receipts',
    '/admin/goods-receipts/new',
    '/admin/goods-receipts/TEST-PN-1',
    '/admin/orders',
    '/admin/orders/TEST-DELIVERED',
    '/admin/returns',
    '/admin/returns/TEST-RTN-1',
    '/admin/customers',
    '/admin/reviews',
    '/admin/campaigns',
    '/admin/campaigns/new',
    '/admin/admins',
    '/admin/password',
  ])
  writeFileSync('test-results/ui-audit/results.json', JSON.stringify({ rows, failures }, null, 2))
  expect(failures).toEqual([])
})
