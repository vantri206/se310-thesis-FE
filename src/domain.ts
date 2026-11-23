export const demoPolicy = {
  returnWindowDays: 7,
  maxDeliveryAttempts: 2,
  shippingFee: 30000,
  freeShippingThreshold: 500000,
  currency: 'VND',
} as const

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packing'
  | 'shipping'
  | 'delivery_failed'
  | 'returning_to_seller'
  | 'returned_to_seller'
  | 'delivered'
  | 'cancelled'
export type ReturnStatus =
  'requested' | 'awaiting_return' | 'received' | 'refund_pending' | 'refunded' | 'rejected'
export type PaymentStatus = 'unpaid' | 'pending' | 'paid' | 'refund_pending' | 'refunded'
export type PaymentMethod = 'cod' | 'bank_transfer'
export type Session = { userId: string | null }
export type User = {
  id: string
  fullName: string
  phone: string
  password: string
  consentRecommendations: boolean
  createdAt: string
}
export type Address = {
  id: string
  userId: string
  recipientName: string
  recipientPhone: string
  addressLine: string
  ward: string
  district: string
  province: string
  provinceCode?: number | null
  districtCode?: number | null
  wardCode?: number | null
  postalCode: string
  isDefault: boolean
}
export type Category = { id: string; name: string; slug: string }
export const materialOptions = [
  { value: 'cotton', label: 'Cotton' },
  { value: 'denim', label: 'Denim' },
  { value: 'synthetic', label: 'Vải tổng hợp' },
] as const
export type MaterialGroup = (typeof materialOptions)[number]['value']
export const suitableForOptions = [
  { value: 'daily', label: 'Mặc hằng ngày' },
  { value: 'work', label: 'Đi làm' },
  { value: 'casual', label: 'Đi chơi' },
  { value: 'outdoor', label: 'Khoác ngoài' },
] as const
export type SuitableFor = (typeof suitableForOptions)[number]['value']
export type SizeChart = {
  id: string
  name: string
  categoryIds: string[]
  items: {
    sizeLabel: string
    chestCm: number
    waistCm: number
    hipCm: number
    lengthCm: number
    heightMinCm: number
    heightMaxCm: number
    weightMinKg: number
    weightMaxKg: number
    notes: string
  }[]
}
export type Variant = {
  id: string
  productId: string
  sku: string
  size: string
  color: string
  hex: string
  imageUrl: string
  price: number
  onHand: number
  reserved: number
  active: boolean
}
export type Product = {
  id: string
  categoryId: string
  sizeChartId: string
  name: string
  description: string
  material: string
  materialGroup: MaterialGroup
  suitableFor: SuitableFor[]
  careInstructions: string
  imageUrls: string[]
  active: boolean
  createdAt: string
}
export type CartItem = {
  variantId: string
  quantity: number
  selected: boolean
  priceAtAdd: number
}
export type Cart = { ownerId: string; items: CartItem[] }
export type OrderItem = {
  id: string
  productId: string
  variantId: string
  productName: string
  imageUrl: string
  sku: string
  size: string
  color: string
  quantity: number
  unitPrice: number
  discountAmount: number
  lineTotal: number
}
export type StatusEvent = { status: string; note: string; at: string }
export type DeliveryAttempt = { number: number; reason: string; note: string; at: string }
export type Order = {
  id: string
  orderCode: string
  userId: string
  status: OrderStatus
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  address: Omit<Address, 'id' | 'userId' | 'isDefault'>
  items: OrderItem[]
  subtotal: number
  discountAmount: number
  shippingFee: number
  totalAmount: number
  couponCode: string
  customerNote: string
  cancelReason: string
  placedAt: string
  deliveredAt?: string
  events: StatusEvent[]
  deliveryAttempts: DeliveryAttempt[]
}
export type ReturnItem = { orderItemId: string; quantity: number; itemRefund: number }
export type ReturnRequest = {
  id: string
  returnCode: string
  orderId: string
  userId: string
  status: ReturnStatus
  reason: string
  description: string
  evidenceNames?: string[]
  items: ReturnItem[]
  estimatedRefund: number
  approvedRefund?: number
  rejectionReason?: string
  requestedAt: string
  events: StatusEvent[]
}
export type Review = {
  id: string
  productId: string
  userId: string
  orderItemId: string
  rating: number
  comment: string
  status: 'pending' | 'published'
  createdAt: string
}
export type Coupon = {
  code: string
  type: 'percent' | 'fixed'
  value: number
  minSubtotal: number
  maxDiscount?: number
  expiresAt: string
  usageLimit: number
  usageCount: number
  active: boolean
}
export type CustomerEvent = {
  userId: string
  productId?: string
  type: 'view' | 'search' | 'cart' | 'purchase'
  at: string
}
export type DemoState = {
  users: User[]
  addresses: Address[]
  carts: Cart[]
  orders: Order[]
  returns: ReturnRequest[]
  reviews: Review[]
  coupons: Coupon[]
  events: CustomerEvent[]
  session: Session
  counter: number
}

export const orderLabels: Record<OrderStatus, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  packing: 'Đang đóng gói',
  shipping: 'Đang giao',
  delivery_failed: 'Giao thất bại',
  returning_to_seller: 'Đang hoàn về shop',
  returned_to_seller: 'Đã hoàn về shop',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
}
export const returnLabels: Record<ReturnStatus, string> = {
  requested: 'Chờ duyệt',
  awaiting_return: 'Chờ gửi hàng',
  received: 'Đã nhận hàng',
  refund_pending: 'Chờ hoàn tiền',
  refunded: 'Đã hoàn tiền',
  rejected: 'Đã từ chối',
}
export const paymentLabels: Record<PaymentStatus, string> = {
  unpaid: 'Chưa thanh toán',
  pending: 'Chờ xác nhận',
  paid: 'Đã thanh toán',
  refund_pending: 'Chờ hoàn tiền',
  refunded: 'Đã hoàn tiền',
}
export const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}₫`
export const dateTime = (iso?: string) =>
  iso
    ? new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: 'Asia/Ho_Chi_Minh',
      }).format(new Date(iso))
    : '—'
export const available = (variant: Variant) => Math.max(0, variant.onHand - variant.reserved)
export const shippingFeeFor = (net: number) =>
  net >= demoPolicy.freeShippingThreshold ? 0 : demoPolicy.shippingFee
