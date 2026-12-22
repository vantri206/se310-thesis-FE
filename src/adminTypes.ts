export type Category = {
  categoryId: number
  name: string
  slug: string
  description: string
  displayOrder: number
  status: string
  productCount: number
  group?: CategoryGroup
  gender?: 'male' | 'female' | 'unisex'
}
export type CategoryGroup = 'clothing' | 'accessory'
export type SizeGroup = 'clothing' | 'one_size' | 'belt' | 'socks'
export type Size = {
  sizeId: number
  name: string
  status: string
  variantCount: number
  displayOrder?: number
  sizeGroup?: SizeGroup
}
export type Color = {
  colorId: number
  name: string
  hexCode: string
  status: string
  variantCount: number
  slug?: string
}
export type ChartItem = {
  sizeLabel: string
  chestCm: number | null
  waistCm: number | null
  hipCm: number | null
  lengthCm: number | null
  heightMinCm?: number | null
  heightMaxCm?: number | null
  weightMinKg?: number | null
  weightMaxKg?: number | null
  displayOrder?: number
  notes: string
}
export type Chart = {
  isDefault?: boolean
  sizeChartId: number
  name: string
  description: string
  categoryId: number | null
  categoryName: string
  itemCount: number
  productCount: number
  items: ChartItem[] | null
}
export type ProductRow = {
  productId: number
  name: string
  slug: string
  categoryId: number
  categoryName: string
  status: string
  thumbnailUrl: string
  variantCount: number
  priceMin: number | null
  priceMax: number | null
  totalAvailable: number
}
export type ProductImage = {
  mediaId?: number
  isPrimary?: boolean
  focalX?: number
  focalY?: number
  imageId?: number
  url: string
  altText: string
  colorId: number | null
  sortOrder: number
}
export type AdminVariant = {
  variantId: number
  sku: string
  sizeId: number
  size: string
  colorId: number
  color: string
  price: number
  status: string
  onHand: number
  reserved: number
  available: number
  lowStockThreshold: number
  hasOrders: boolean
}
export type AdminProduct = ProductRow & {
  materialId?: number | null
  materialDetail?: string | null
  occasions?: { id: number; name: string }[]
  careInstructions?: string | null
  description: string
  material: string
  basePrice: number
  compareAtPrice?: number | null
  sizeChartId: number | null
  images: ProductImage[]
  variants: AdminVariant[]
}
export type InventoryRow = {
  averageCost: number
  stockValue: number
  variantId: number
  sku: string
  productId: number
  productName: string
  size: string
  color: string
  variantStatus: string
  onHand: number
  reserved: number
  available: number
  lowStockThreshold: number
  isLow: boolean
}
export type Movement = {
  movementId: number
  type: string
  deltaOnHand: number
  deltaReserved: number
  onHandAfter: number
  reservedAfter: number
  reason: string
  actor: string
  createdAt: string
}
export type CustomerRow = {
  userId: number
  fullName: string
  phone: string
  email: string | null
  status: string
  createdAt: string
  orderCount: number
  totalSpent: number
}
export type CustomerDetail = CustomerRow & {
  statusReason: string | null
  addresses: {
    addressId: number
    recipientName: string
    addressLine: string
    ward: string
    district: string
    province: string
  }[]
  stats: { orderCount: number; deliveredCount: number; totalSpent: number }
  recentOrders: { orderCode: string; placedAt: string; totalAmount: number; status: string }[]
  vouchers: { available: number; used: number; expired: number }
  reviewCount: number
}
export type AdminReview = {
  reviewId: number
  productId: number
  productName: string
  customerName: string
  customerPhone: string
  rating: number
  comment: string
  status: string
  moderationReason: string
  createdAt: string
}
export type OrderRow = {
  orderId: number
  orderCode: string
  placedAt: string
  customer: { userId: number; fullName: string; phone: string }
  itemCount: number
  totalAmount: number
  paymentMethod: string
  paymentStatus: string
  status: string
}
export type OrderTransition = {
  toStatus: string
  requiresReason: boolean
  requiresFailureInfo: boolean
  requiresInspection: boolean
}
export type AdminOrder = OrderRow & {
  recipientName: string
  recipientPhone: string
  shippingAddressLine: string
  shippingWard: string
  shippingDistrict: string
  shippingProvince: string
  subtotal: number
  discountAmount: number
  shippingFee: number
  shippingDiscount?: number
  customerNote: string
  cancelReason: string
  carrier: string
  trackingCode: string
  items: {
    orderItemId: number
    productName: string
    sku: string
    size: string
    color: string
    quantity: number
    unitPrice: number
    discountAmount?: number
    lineTotal: number
  }[]
  deliveryAttempts: { attemptNumber: number; attemptedAt: string; reason: string; note: string }[]
  history: { newStatus: string; changedBy: string; note: string; changedAt: string }[]
  allowedTransitions: OrderTransition[]
  canConfirmPaid: boolean
  canConfirmRefunded: boolean
}
export type Kpis = {
  merchandiseRevenue: number
  shippingRevenue: number
  discountAmount: number
  averageOrderValue: number
  cancelledCount: number
  orderCount: number
  deliveredCount: number
  grossRevenue: number
  refundAmount: number
  netRevenue: number
  unitsSold: number
}
export type ReportPoint = Kpis & { period: string; label?: string; start?: string; end?: string }
export type LowStock = {
  variantId: number
  sku: string
  productName: string
  size: string
  color: string
  available: number
  threshold: number
}
export type Report = {
  comparison?: {
    previousRange: { from: string; to: string }
    changePercent: Record<string, number | null>
  }
  range: { from: string; to: string; days: number }
  kpis: Kpis
  series: ReportPoint[]
  lowStock: LowStock[]
  definitions: Record<string, string>
  topProducts: {
    productId: number
    productName: string
    sku: string
    units: number
    revenue: number
  }[]
}
export type Dashboard = Report & {
  counters: {
    ordersNeedingAction: number
    pendingOrders: number
    pendingReturns: number
    lowStockCount: number
  }
  recentOrders: {
    orderCode: string
    customerName: string
    placedAt: string
    totalAmount: number
    status: string
  }[]
}
export type CampaignCoupon = {
  couponId: number
  code: string
  discountType: string
  discountValue: number
  maxDiscountAmount: number | null
  minimumOrderAmount: number
  appliesTo: string
  categoryIds: number[]
  usageLimit: number | null
  usageCount: number
  perUserLimit: number
  validDaysAfterIssue: number | null
}
export type CampaignStats = {
  issued: number
  available: number
  used: number
  expired: number
  revoked: number
  usageCount: number
  usageLimit: number | null
  totalDiscount: number
  redemptionRate: number | null
}
export type Campaign = {
  campaignId: number
  name: string
  description: string
  trigger: string
  triggerMinSpent: number | null
  distribution: string
  status: string
  startsAt: string
  endsAt: string
  coupon: CampaignCoupon
  stats: CampaignStats
}
export type CampaignRecipient = {
  userCouponId: number
  userId: number
  fullName: string
  phone: string
  status: string
  issuedAt: string
  expiresAt: string
  usedAt: string | null
}
export type CampaignUsage = {
  couponUsageId: number
  userId: number
  fullName: string
  orderId: number
  discountAmount: number
  usedAt: string
  status: string
}
export type StaffAccount = {
  userId: number
  fullName: string
  phone: string
  email?: string | null
  role: 'staff' | 'admin'
  status: string
  createdAt: string
}
