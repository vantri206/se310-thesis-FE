import { expect } from '@playwright/test'
import { deflateSync } from 'node:zlib'
export const password = 'Demo@12345'
export async function login(page, phone = '0900000001', passwordValue = password) {
  await page.goto('/login')
  await page.getByLabel('Số điện thoại').fill(phone)
  await page.getByLabel('Mật khẩu', { exact: false }).fill(passwordValue)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).not.toHaveURL(/\/login/)
}
export function png(r = 180, g = 60, b = 45) {
  function crc32(data) {
    let crc = 0xffffffff
    for (const x of data) {
      crc ^= x
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
    return (crc ^ 0xffffffff) >>> 0
  }
  function chunk(name, data) {
    const type = Buffer.from(name),
      len = Buffer.alloc(4),
      crc = Buffer.alloc(4)
    len.writeUInt32BE(data.length)
    crc.writeUInt32BE(crc32(Buffer.concat([type, data])))
    return Buffer.concat([len, type, data, crc])
  }
  const width = 900,
    height = 1200,
    header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 2
  const raw = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * (width * 3 + 1) + 1 + x * 3
      raw[i] = r
      raw[i + 1] = g
      raw[i + 2] = b
    }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
export async function setup(request) {
  const base = process.env.API_BASE_URL ?? 'http://localhost:8082/api',
    suffix = Date.now().toString().slice(-8)
  async function call(path, method = 'GET', body, token = admin) {
    const response = await request.fetch(base + path, {
      method,
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      data: body,
    })
    expect(response.ok(), `${method} ${path}: ${await response.text()}`).toBeTruthy()
    return response.status() === 204 ? undefined : response.json()
  }
  const admin = (await call('/auth/login', 'POST', { phone: '0900000001', password }, null))
    .accessToken
  const phone = '08' + suffix,
    auth = await call(
      '/auth/register',
      'POST',
      { phone, password, fullName: 'QA Browser ' + suffix, email: suffix + '@example.test' },
      null,
    ),
    customer = auth.accessToken
  const demo = (await call('/auth/login', 'POST', { phone: '0900000011', password }, null))
    .accessToken
  const template = (await call('/customers/me/addresses', 'GET', undefined, demo))[0]
  await call(
    '/customers/me/addresses',
    'POST',
    {
      recipientName: 'QA Browser',
      recipientPhone: phone,
      addressLine: '123 Test Demo',
      provinceCode: template.provinceCode,
      districtCode: template.districtCode,
      wardCode: template.wardCode,
      isDefault: true,
    },
    customer,
  )
  const materials = await call('/admin/materials'),
    occasions = await call('/admin/occasions'),
    sizes = await call('/admin/sizes'),
    colors = await call('/admin/colors')
  const size = sizes.find((s) => s.name === 'M') ?? sizes[0],
    large = sizes.find((s) => s.name === 'L') ?? sizes[1],
    color = colors[0],
    color2 = colors[1]
  async function upload(buffer) {
    const r = await request.post(base + '/admin/uploads/images', {
      headers: { Authorization: 'Bearer ' + admin },
      multipart: { file: { name: 'qa.png', mimeType: 'image/png', buffer } },
    })
    expect(r.ok(), await r.text()).toBeTruthy()
    return r.json()
  }
  const media = await upload(png()),
    media2 = await upload(png(30, 80, 130))
  let product = await call('/admin/products', 'POST', {
    name: 'QA Browser ' + suffix,
    slug: 'qa-browser-' + suffix,
    categoryId: 3,
    description: 'Sản phẩm kiểm thử trình duyệt cho demo SE310.',
    basePrice: 120000,
    materialId: materials[0].id,
    occasionIds: [occasions[0].id],
    images: [
      { mediaId: media.mediaId, altText: 'QA đỏ', colorId: color.colorId, isPrimary: true },
      { mediaId: media2.mediaId, altText: 'QA xanh', colorId: color2.colorId },
    ],
  })
  for (const [s, c, tag] of [
    [size, color, 'A'],
    [large, color, 'B'],
    [size, color2, 'C'],
  ])
    product = await call('/admin/products/' + product.productId + '/variants', 'POST', {
      sku: 'QA-BROWSER-' + suffix + '-' + tag,
      sizeId: s.sizeId,
      colorId: c.colorId,
      price: 120000,
      status: 'active',
      initialOnHand: 0,
    })
  const variant = product.variants.find((v) => v.sku.endsWith('-A')),
    second = product.variants.find((v) => v.sku.endsWith('-C'))
  const supplier = await call('/admin/suppliers', 'POST', {
    name: 'QA Browser Supplier ' + suffix,
    status: 'active',
  })
  const receipt = await call('/admin/goods-receipts', 'POST', {
    supplierId: supplier.supplierId,
    receivedAt: new Date().toISOString(),
    items: [
      { variantId: variant.variantId, quantity: 12, unitCost: 60000 },
      { variantId: second.variantId, quantity: 12, unitCost: 60000 },
    ],
  })
  await call('/admin/goods-receipts/' + receipt.receiptCode + '/complete', 'POST')
  const chart = await call('/admin/size-charts', 'POST', {
    name: 'QA Browser chart ' + suffix,
    categoryId: 3,
    items: [
      {
        sizeLabel: size.name,
        heightMinCm: 160,
        heightMaxCm: 180,
        weightMinKg: 55,
        weightMaxKg: 75,
        chestCm: 96,
        notes: 'QA',
      },
      {
        sizeLabel: large.name,
        heightMinCm: 181,
        heightMaxCm: 195,
        weightMinKg: 76,
        weightMaxKg: 95,
        chestCm: 104,
        notes: 'QA',
      },
    ],
  })
  await call('/admin/products/' + product.productId, 'PATCH', { sizeChartId: chart.sizeChartId })
  const campaign = await call('/admin/campaigns', 'POST', {
    name: 'QA Browser Coupon ' + suffix,
    distribution: 'public_code',
    trigger: 'none',
    startsAt: new Date(Date.now() - 3600000).toISOString(),
    endsAt: new Date(Date.now() + 86400000).toISOString(),
    draft: false,
    coupon: {
      code: 'QAB' + suffix,
      discountType: 'fixed',
      discountValue: 10000,
      minimumOrderAmount: 0,
      appliesTo: 'all',
      perUserLimit: 1,
      usageLimit: 5,
    },
  })
  await call('/admin/products/' + product.productId + '/status', 'PATCH', { status: 'active' })
  return {
    base,
    suffix,
    admin,
    customer,
    phone,
    product,
    variant,
    second,
    size,
    large,
    color,
    color2,
    receipt,
    supplier,
    media,
    chart,
    campaign,
    call,
  }
}
