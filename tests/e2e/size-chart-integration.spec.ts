import { test, expect } from '@playwright/test'
import { login } from './helpers'

test('real size chart changes reach the clothing product page', async ({
  page,
  context,
  request,
}) => {
  const base = 'http://127.0.0.1:8082/api'
  const auth = await request.post(base + '/auth/login', {
    data: { phone: '0900000001', password: 'Demo@12345' },
  })
  expect(auth.ok()).toBeTruthy()
  const token = (await auth.json()).accessToken
  async function call(path, method = 'GET', data?) {
    const response = await request.fetch(base + path, {
      method,
      data,
      headers: { Authorization: 'Bearer ' + token },
    })
    expect(response.ok(), path + ': ' + (await response.text())).toBeTruthy()
    return response.status() === 204 ? undefined : response.json()
  }
  const product = await call('/admin/products/50')
  let chart
  try {
    chart = await call('/admin/size-charts', 'POST', {
      name: 'Kiểm tra đồng bộ size ' + Date.now(),
      categoryId: product.categoryId,
      isDefault: false,
      items: [
        {
          sizeLabel: 'M',
          chestCm: 91,
          waistCm: 72,
          hipCm: 96,
          heightMinCm: 155,
          heightMaxCm: 170,
          weightMinKg: 50,
          weightMaxKg: 65,
        },
      ],
    })
    await call('/admin/products/50', 'PATCH', { sizeChartId: chart.sizeChartId })
    await login(page)
    const storefront = await context.newPage()
    await storefront.goto('/products/50')
    const table = storefront
      .locator('section')
      .filter({ has: storefront.getByRole('heading', { name: chart.name, exact: true }) })
      .getByRole('table')
    await expect(table.getByRole('cell', { name: '91', exact: true })).toBeVisible()
    await page.goto('/admin/size-charts')
    await page
      .getByRole('row')
      .filter({ hasText: chart.name })
      .getByRole('button', { name: 'Sửa', exact: true })
      .click()
    const modal = page.getByRole('dialog')
    await modal.getByRole('spinbutton', { name: 'Ngực dòng 1', exact: true }).fill('99')
    await modal.getByRole('spinbutton', { name: 'Chiều cao từ dòng 1', exact: true }).fill('158')
    await modal.getByRole('button', { name: 'Thêm dòng', exact: true }).click()
    await modal.getByRole('textbox', { name: 'Size dòng 2', exact: true }).fill('L')
    await modal.getByRole('spinbutton', { name: 'Ngực dòng 2', exact: true }).fill('104')
    await modal.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(modal).toHaveCount(0)
    await expect(table.getByRole('cell', { name: '99', exact: true })).toBeVisible()
    await expect(table.getByRole('cell', { name: '158 – 170', exact: true })).toBeVisible()
    await expect(table.getByRole('cell', { name: '104', exact: true })).toBeVisible()
    await expect(table.getByRole('columnheader', { name: 'Dài (cm)', exact: true })).toHaveCount(0)
    const saved = await call('/size-charts/' + chart.sizeChartId)
    expect(saved.items).toHaveLength(2)
    await storefront.screenshot({
      path: 'test-results/size-chart-real-desktop.png',
      fullPage: true,
    })
    await storefront.setViewportSize({ width: 390, height: 844 })
    expect(
      await storefront.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true)
    await storefront.screenshot({ path: 'test-results/size-chart-real-mobile.png', fullPage: true })
  } finally {
    await call('/admin/products/50', 'PATCH', { sizeChartId: product.sizeChartId ?? null })
    if (chart) await call('/admin/size-charts/' + chart.sizeChartId, 'DELETE')
  }
})
