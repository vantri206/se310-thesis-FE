export type ApiPage<T> = { items: T[]; page: number; pageSize: number; totalCount: number }
export type Coupon = {
  couponId: number
  code: string
  name: string
  summary: string
  discountType: string
  discountValue: number
  minimumOrderAmount: number
}
export type PublicCoupon = { coupon: Coupon; expiresAt: string; remainingUses: number | null }
export type Voucher = {
  userCouponId: number
  status: string
  expiresAt: string
  usedAt: string | null
  coupon: Coupon
}
export type CouponOption = {
  source: string
  userCouponId: number | null
  coupon: Coupon
  expiresAt: string
  eligible: boolean
  reason: string | null
  discountAmount: number
  shippingDiscount: number
}
export type CouponQuote = {
  subtotal: number
  discountAmount: number
  shippingFee: number
  shippingDiscount: number
  total: number
  coupon: Coupon
  userCouponId: number | null
}
export type NotificationItem = {
  notificationId: number
  type: string
  title: string
  body: string
  isRead: boolean
  createdAt: string
  data: Record<string, number> | null
}
export type ReturnRow = {
  returnId: number
  returnCode: string
  orderCode: string
  status: string
  itemCount: number
  estimatedRefund: number
  requestedAt: string
  waitingDays: number
  customer?: { fullName: string; phone: string }
}
export type ReturnItem = {
  orderItemId: number
  productName: string
  sku: string
  size: string
  color: string
  quantity: number
  unitPrice: number
  estimatedRefund: number
}
export type ReturnDetail = ReturnRow & {
  reason: string
  description: string
  items: ReturnItem[]
  evidenceImages?: { mediaId: number; url: string }[]
  refundAmount: number | null
  refundReference: string | null
  rejectReason: string | null
  events: { status: string; note: string; actor: string; at: string }[]
  allowedActions: { action: string; requiresReason: boolean; requiresRefundReference: boolean }[]
}
export type ReturnableOrder = {
  orderCode: string
  deliveredAt: string
  returnDeadline: string
  eligible: boolean
  ineligibleReason: string | null
  items: {
    orderItemId: number
    productName: string
    sku: string
    size: string
    color: string
    purchasedQuantity: number
    remainingQuantity: number
    refundPerUnit: number
  }[]
}
export type CatalogCategory = {
  categoryId: number
  name: string
  slug: string
  displayOrder: number
  productCount: number
  group?: 'clothing' | 'accessory'
  gender?: 'male' | 'female' | 'unisex'
  imageUrl?: string | null
}
export type CatalogFacets = {
  sizes: { sizeId: number; name: string; sizeGroup: string; productCount: number }[]
  colors: { colorId: number; name: string; slug: string; hexCode: string; productCount: number }[]
  materials: { id: number; name: string; slug: string; productCount: number }[]
  occasions: { id: number; name: string; slug: string; productCount: number }[]
  priceMin: number | null
  priceMax: number | null
  productCount: number
}
export type CustomerOrderItemSnapshot = {
  productId?: number | string | null
  productName?: string | null
  imageUrl?: string | null
  size?: string | null
  color?: string | null
  sku?: string | null
  quantity?: number
  unitPrice?: number | null
  lineTotal?: number | null
  discountAmount?: number | null
}
export type CustomerOrderItem = CustomerOrderItemSnapshot & {
  orderItemId: number
  reviewable: boolean
  discountAmount: number
}
export type CustomerOrderDetail = {
  orderCode: string
  status: string
  placedAt: string
  totalAmount: number
  itemCount: number
  canCancel: boolean
  canReturn?: boolean
  returnDeadline?: string | null
  deliveredAt?: string | null
  recipientName: string
  recipientPhone: string
  addressLine: string
  ward: string
  district: string
  province: string
  paymentMethod: string
  paymentStatus: string
  subtotal: number
  discountAmount: number
  shippingFee: number
  shippingDiscount?: number
  items: CustomerOrderItem[]
  preview: CustomerOrderItemSnapshot[]
  timeline: { status: string; note: string; at: string }[]
  carrier?: string
  trackingCode?: string
  customerNote?: string
  cancelReason?: string
  couponCode?: string
  bankTransfer?: {
    bankName: string
    accountNumber: string
    accountName: string
    transferContent: string
    amount: number
  }
}
