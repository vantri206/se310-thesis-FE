import type {
  Address,
  Category,
  Coupon,
  DemoState,
  MaterialGroup,
  Order,
  OrderStatus,
  Product,
  ReturnRequest,
  ReturnStatus,
  SizeChart,
  SuitableFor,
  Variant,
} from './domain'
import { demoPolicy, shippingFeeFor } from './domain'

export const DEMO_NOW = '2026-10-18T03:00:00.000Z'
export const categories: Category[] = [
  { id: 'CAT1', name: 'Áo thun', slug: 'ao-thun' },
  { id: 'CAT2', name: 'Áo sơ mi', slug: 'ao-so-mi' },
  { id: 'CAT3', name: 'Quần', slug: 'quan' },
  { id: 'CAT4', name: 'Áo khoác', slug: 'ao-khoac' },
]

const names = [
  'Áo thun Body Cotton',
  'Áo thun Boxy Cotton',
  'Áo thun Cotton Oversize',
  'Áo thun dệt kim sọc ngang',
  'Sơ mi caro Cotton',
  'Sơ mi caro dáng rộng',
  'Sơ mi Cotton tay dài',
  'Sơ mi họa tiết tay ngắn',
  'Quần jean đen rách',
  'Quần jean đen Slimfit',
  'Quần jean Classic',
  'Quần jean Slimfit co giãn',
  'Áo blazer Premium',
  'Áo khoác dù hai lớp',
  'Áo khoác dù AirFlex',
  'Áo khoác dù không nón',
  'Áo thun Cotton Premium',
]
const prices = [
  199000, 259000, 289000, 329000, 449000, 499000, 529000, 559000, 599000, 549000, 349000, 649000,
  699000, 799000, 899000, 749000, 299000,
]
const productColors: { name: string; hex: string }[][] = [
  [{ name: 'Đen', hex: '#22252b' }, { name: 'Trắng', hex: '#f2f1eb' }],
  [{ name: 'Xanh dương', hex: '#3269a5' }, { name: 'Đỏ', hex: '#b63234' }],
  [{ name: 'Xanh nhạt', hex: '#ccd8e5' }, { name: 'Xanh lá', hex: '#216c67' }],
  [{ name: 'Sọc navy', hex: '#23324a' }],
  [{ name: 'Caro đỏ', hex: '#8a3436' }, { name: 'Caro đen', hex: '#34373a' }],
  [{ name: 'Caro đỏ', hex: '#692c35' }],
  [{ name: 'Đỏ', hex: '#b73731' }],
  [{ name: 'Vàng họa tiết', hex: '#e6c432' }],
  [{ name: 'Đen', hex: '#22252b' }],
  [{ name: 'Đen', hex: '#22252b' }],
  [{ name: 'Xanh denim', hex: '#486b8c' }],
  [{ name: 'Đen', hex: '#22252b' }, { name: 'Xanh denim', hex: '#486b8c' }],
  [{ name: 'Be', hex: '#ccb99e' }],
  [{ name: 'Đen', hex: '#22252b' }, { name: 'Xanh navy', hex: '#243b60' }],
  [{ name: 'Đen', hex: '#22252b' }, { name: 'Trắng', hex: '#f2f1eb' }],
  [{ name: 'Xám than', hex: '#484e56' }, { name: 'Xanh navy', hex: '#243b60' }],
  [{ name: 'Trắng', hex: '#f2f1eb' }],
]
const imageCount = [2, 2, 2, 1, 2, 1, 1, 1, 1, 1, 1, 2, 1, 2, 2, 2, 4]

export const products: Product[] = names.map((name, index) => {
  const id = `P${String(index + 1).padStart(2, '0')}`
  const materialGroup: MaterialGroup = index < 8 || index === 16 ? 'cotton' : index < 12 ? 'denim' : 'synthetic'
  const suitableFor: SuitableFor[] = index < 4 || index === 16
    ? ['daily', 'casual']
    : index < 8
      ? ['work', 'casual']
      : index < 12
        ? ['daily', 'casual']
        : ['casual', 'outdoor']
  return {
    id,
    categoryId: index === 16 ? 'CAT1' : categories[Math.floor(index / 4)].id,
    sizeChartId: `SC-${id}`,
    name,
    description: `${name} với phom dáng dễ phối cùng trang phục thường ngày.`,
    material: index === 16 ? '100% Cotton' : index < 8 ? 'Cotton pha' : index < 12 ? 'Denim co giãn' : 'Vải tổng hợp',
    materialGroup,
    suitableFor,
    careInstructions: index < 12 ? 'Giặt với nước mát, lộn trái trước khi giặt; phơi nơi thoáng mát.' : 'Giặt nhẹ với nước mát; không dùng chất tẩy mạnh, phơi nơi thoáng mát.',
    imageUrls: Array.from(
      { length: imageCount[index] },
      (_, i) => `/images/products/${id}-${i + 1}.${index === 16 ? 'webp' : 'jpg'}`,
    ),
    active: index !== 15,
    createdAt: new Date(Date.parse(DEMO_NOW) - index * 86400000).toISOString(),
  }
})

export const variants: Variant[] = products.flatMap((product, index) => {
  const sizes = [3, 7, 11, 15].includes(index) ? ['S', 'M', 'L', 'XL'] : ['S', 'M', 'L']
  return sizes.flatMap((size) =>
    productColors[index].map(({ name: color, hex }, colorIndex) => {
      const id = `${product.id}-${size}-${colorIndex}`
      const soldOut = id === 'P02-M-0' || id === 'P11-L-0'
      const lowStock = id === 'P07-S-0' || id === 'P15-M-0'
      return {
        id,
        productId: product.id,
        sku: `${product.id}-${size}-${colorIndex}`,
        size,
        color,
        hex,
        imageUrl: product.imageUrls[colorIndex] ?? product.imageUrls[0],
        price: prices[index] + (size === 'XL' ? 20000 : 0),
        onHand: soldOut ? 0 : lowStock ? 2 : 12,
        reserved: 0,
        active: product.active,
      }
    }),
  )
})

export const sizeCharts: SizeChart[] = products.map((product) => {
  const isPants = product.categoryId === 'CAT3'
  const isOuterwear = product.categoryId === 'CAT4'
  const sizes = [...new Set(variants.filter((variant) => variant.productId === product.id).map((variant) => variant.size))]
  return {
    id: product.sizeChartId,
    name: `Bảng chọn size · ${product.name}`,
    categoryIds: [product.categoryId],
    items: sizes.map((sizeLabel, index) => ({
      sizeLabel,
      chestCm: isPants ? 0 : 88 + index * 6 + (isOuterwear ? 4 : 0),
      waistCm: (isPants ? 70 : 72) + index * 6,
      hipCm: (isPants ? 88 : 90) + index * 6,
      lengthCm: (isPants ? 96 : isOuterwear ? 68 : 65) + index * 2,
      heightMinCm: 155 + index * 5,
      heightMaxCm: 165 + index * 5,
      weightMinKg: 45 + index * 8,
      weightMaxKg: 55 + index * 8,
      notes: 'Số đo cơ thể tham khảo',
    })),
  }
})

const address1: Address = {
  id: 'A1',
  userId: 'customer1',
  recipientName: 'Nguyễn Minh Tiến',
  recipientPhone: '0903456718',
  addressLine: '12 Nguyễn Huệ',
  ward: 'Bến Nghé',
  district: 'Quận 1',
  province: 'Hồ Chí Minh',
  postalCode: '',
  isDefault: true,
}
const address2: Address = {
  id: 'A2',
  userId: 'customer1',
  recipientName: 'Nguyễn Minh Tiến',
  recipientPhone: '0903456718',
  addressLine: '45 Điện Biên Phủ',
  ward: 'Phường 11',
  district: 'Bình Thạnh',
  province: 'Hồ Chí Minh',
  postalCode: '',
  isDefault: false,
}
const address3: Address = {
  id: 'A3',
  userId: 'customer2',
  recipientName: 'Trần Thị Bình',
  recipientPhone: '0938271645',
  addressLine: '25 Kim Mã',
  ward: 'Kim Mã',
  district: 'Ba Đình',
  province: 'Hà Nội',
  postalCode: '',
  isDefault: true,
}

function at(daysBefore: number): string {
  return new Date(Date.parse(DEMO_NOW) - daysBefore * 86400000).toISOString()
}

function sampleOrder(
  number: number,
  status: OrderStatus,
  daysBefore: number,
  productIds: string[],
  userId = 'customer1',
  quantities: Record<string, number> = {},
): Order {
  const items = productIds.map((productId, index) => {
    const product = products.find((p) => p.id === productId)!
    const variant = variants.find((v) => v.productId === productId && v.size === 'M')!
    const quantity = quantities[productId] ?? 1
    return {
      id: `OI-${number}-${index + 1}`,
      productId,
      variantId: variant.id,
      productName: product.name,
      imageUrl: variant.imageUrl,
      sku: variant.sku,
      size: variant.size,
      color: variant.color,
      quantity,
      unitPrice: variant.price,
      discountAmount: 0,
      lineTotal: variant.price * quantity,
    }
  })
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
  const shippingFee = shippingFeeFor(subtotal)
  const address = userId === 'customer1' ? address1 : address3
  const { id: _id, userId: _userId, isDefault: _isDefault, ...snapshot } = address
  void _id
  void _userId
  void _isDefault
  return {
    id: `O-${number}`,
    orderCode: `THM-${number}`,
    userId,
    status,
    paymentMethod: number === 1005 || number === 1011 ? 'bank_transfer' : 'cod',
    paymentStatus:
      number === 1005 || number === 1011 ? 'paid' : status === 'delivered' ? 'paid' : 'unpaid',
    address: snapshot,
    items,
    subtotal,
    discountAmount: 0,
    shippingFee,
    totalAmount: subtotal + shippingFee,
    couponCode: '',
    customerNote: '',
    cancelReason: status === 'cancelled' ? 'Đổi nhu cầu mua sắm' : '',
    placedAt: at(daysBefore),
    deliveredAt: status === 'delivered' ? at(daysBefore - 2) : undefined,
    events: [
      { status: 'pending', note: 'Đã tạo đơn hàng', at: at(daysBefore) },
      ...(status !== 'pending'
        ? [
            {
              status,
              note:
                status === 'delivery_failed'
                  ? 'Không liên lạc được người nhận'
                  : status === 'returned_to_seller'
                    ? 'Khách từ chối nhận, hàng đã về shop'
                    : status === 'confirmed'
                      ? 'Đơn hàng đã được xác nhận'
                      : status === 'packing'
                        ? 'Đơn hàng đang được chuẩn bị'
                        : status === 'shipping'
                          ? 'Đơn hàng đang được giao'
                          : status === 'delivered'
                            ? 'Đơn hàng đã giao thành công'
                            : 'Trạng thái đơn hàng đã được cập nhật',
              at: at(daysBefore - 1),
            },
          ]
        : []),
    ],
    deliveryAttempts:
      status === 'delivery_failed'
        ? [
            {
              number: 1,
              reason: 'Không liên lạc được',
              note: 'Shipper gọi không thành công',
              at: at(daysBefore - 1),
            },
          ]
        : status === 'returned_to_seller'
          ? [
              {
                number: 1,
                reason: 'Khách từ chối nhận',
                note: 'Hàng hoàn về shop',
                at: at(daysBefore - 1),
              },
            ]
          : [],
  }
}

export const additionalReturnOrders: Order[] = [
  sampleOrder(1012, 'delivered', 3, ['P01', 'P05'], 'customer1', { P01: 3 }),
  sampleOrder(1013, 'delivered', 4, ['P03', 'P11'], 'customer1', { P11: 2 }),
  sampleOrder(1014, 'delivered', 5, ['P07', 'P14']),
  sampleOrder(1015, 'delivered', 3, ['P01', 'P12'], 'customer2', { P01: 2 }),
]

const sampleOrders: Order[] = [
  sampleOrder(1001, 'pending', 1, ['P02']),
  sampleOrder(1002, 'confirmed', 2, ['P03']),
  sampleOrder(1003, 'packing', 3, ['P04']),
  sampleOrder(1004, 'shipping', 4, ['P06']),
  sampleOrder(1005, 'delivered', 5, ['P01', 'P09']),
  sampleOrder(1006, 'delivered', 20, ['P10']),
  sampleOrder(1007, 'cancelled', 8, ['P07']),
  sampleOrder(1008, 'delivery_failed', 6, ['P08']),
  sampleOrder(1009, 'returned_to_seller', 9, ['P11']),
  sampleOrder(1010, 'delivered', 6, ['P12']),
  sampleOrder(1011, 'delivered', 7, ['P14'], 'customer2'),
  ...additionalReturnOrders,
]

function sampleReturn(
  number: number,
  orderNumber: number,
  itemIndex: number,
  status: ReturnStatus,
): ReturnRequest {
  const order = sampleOrders.find((o) => o.orderCode === `THM-${orderNumber}`)!
  const item = order.items[itemIndex]
  return {
    id: `R-${number}`,
    returnCode: `RET-${number}`,
    orderId: order.id,
    userId: order.userId,
    status,
    reason: 'Sai kích thước',
    description: 'Sản phẩm chưa sử dụng, còn nguyên nhãn mác.',
    items: [{ orderItemId: item.id, quantity: 1, itemRefund: item.lineTotal }],
    estimatedRefund: item.lineTotal,
    approvedRefund: status === 'refunded' ? item.lineTotal : undefined,
    rejectionReason: status === 'rejected' ? 'Không đáp ứng điều kiện đổi trả.' : undefined,
    requestedAt: at(1),
    events: [
      { status: 'requested', note: 'Khách đã gửi yêu cầu', at: at(1) },
      ...(status !== 'requested'
        ? [
            {
              status,
              note: status === 'rejected' ? 'Yêu cầu không được chấp nhận' : 'Đã cập nhật xử lý',
              at: at(0),
            },
          ]
        : []),
    ],
  }
}

const coupons: Coupon[] = [
  {
    code: 'WELCOME10',
    type: 'percent',
    value: 10,
    minSubtotal: 300000,
    maxDiscount: 100000,
    expiresAt: '2027-12-31T00:00:00.000Z',
    usageLimit: 100,
    usageCount: 2,
    active: true,
  },
  {
    code: 'CUOINAM25',
    type: 'percent',
    value: 20,
    minSubtotal: 0,
    expiresAt: '2026-01-01T00:00:00.000Z',
    usageLimit: 10,
    usageCount: 0,
    active: true,
  },
  {
    code: 'GIAM50K',
    type: 'fixed',
    value: 50000,
    minSubtotal: 500000,
    expiresAt: '2027-12-31T00:00:00.000Z',
    usageLimit: 100,
    usageCount: 0,
    active: true,
  },
]

export function createSeed(): DemoState {
  return {
    users: [
      {
        id: 'customer1',
        fullName: 'Nguyễn Minh Tiến',
        phone: '0903456718',
        password: '123456',
        consentRecommendations: true,
        createdAt: at(60),
      },
      {
        id: 'customer2',
        fullName: 'Trần Thị Bình',
        phone: '0938271645',
        password: '123456',
        consentRecommendations: false,
        createdAt: at(45),
      },
    ],
    addresses: [address1, address2, address3],
    carts: [],
    orders: sampleOrders,
    returns: [
      sampleReturn(2001, 1005, 0, 'requested'),
      sampleReturn(2002, 1010, 0, 'refund_pending'),
      sampleReturn(2003, 1011, 0, 'refunded'),
      sampleReturn(2004, 1005, 1, 'rejected'),
    ],
    reviews: [
      {
        id: 'RV1',
        productId: 'P01',
        userId: 'customer1',
        orderItemId: 'OI-1005-1',
        rating: 5,
        comment: 'Chất vải mềm và dễ mặc hằng ngày.',
        status: 'published',
        createdAt: at(1),
      },
      {
        id: 'RV2',
        productId: 'P14',
        userId: 'customer2',
        orderItemId: 'OI-1011-1',
        rating: 4,
        comment: 'Áo khoác nhẹ, đường may gọn.',
        status: 'published',
        createdAt: at(1),
      },
    ],
    coupons,
    events: [],
    session: { userId: null },
    counter: 3000,
  }
}

export const returnDeadline = (order: Order) =>
  order.deliveredAt
    ? new Date(Date.parse(order.deliveredAt) + demoPolicy.returnWindowDays * 86400000).toISOString()
    : undefined
