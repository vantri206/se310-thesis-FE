import { useSyncExternalStore } from 'react'
import type {
  Address,
  Cart,
  CartItem,
  DemoState,
  MaterialGroup,
  Order,
  OrderItem,
  PaymentMethod,
  Product,
  ReturnRequest,
  Review,
  SuitableFor,
  User,
  Variant,
} from './domain'
import { available, shippingFeeFor } from './domain'
import { additionalReturnOrders, createSeed, DEMO_NOW, products, returnDeadline, variants } from './seed'

export class ServiceError extends Error {
  code: string
  field?: string
  constructor(code: string, message: string, field?: string) {
    super(message)
    this.code = code
    this.field = field
  }
}
const KEY = 'themis-store:v4'
const GUEST = 'guest'
const DEMO_TIME = Date.parse(DEMO_NOW)
const now = () => DEMO_NOW
function readState(): DemoState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const value = JSON.parse(raw) as DemoState
      if (Array.isArray(value.orders) && Array.isArray(value.users) && Array.isArray(value.returns)) {
        // Add new fixtures once without resetting the customer's existing demo work.
        const missing = additionalReturnOrders.filter((order) => !value.orders.some((o) => o.id === order.id))
        if (missing.length) {
          value.orders.push(...structuredClone(missing))
          try { localStorage.setItem(KEY, JSON.stringify(value)) } catch { /* Keep the hydrated data in memory. */ }
        }
        return value
      }
    }
  } catch {
    /* Invalid demo data is replaced with the seed. */
  }
  return createSeed()
}
let state = readState()
const listeners = new Set<() => void>()
const snapshot = () => state
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export function useDemoState() {
  return useSyncExternalStore(subscribe, snapshot)
}
function commit(next: DemoState) {
  state = next
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach((fn) => fn())
}
function update(change: (draft: DemoState) => void) {
  const draft = structuredClone(state)
  change(draft)
  commit(draft)
}
function requireUser(): User {
  const user = state.users.find((u) => u.id === state.session.userId)
  if (!user) throw new ServiceError('AUTH_REQUIRED', 'Vui lòng đăng nhập.')
  return user
}
function currentOwner() {
  return state.session.userId ?? GUEST
}
function cartFor(draft: DemoState, owner = currentOwner()): Cart {
  let cart = draft.carts.find((c) => c.ownerId === owner)
  if (!cart) {
    cart = { ownerId: owner, items: [] }
    draft.carts.push(cart)
  }
  return cart
}
function getVariant(id: string): Variant {
  const variant = variants.find((v) => v.id === id)
  if (!variant) throw new ServiceError('NOT_FOUND', 'Không tìm thấy biến thể.')
  return variant
}
function activeVariant(id: string) {
  const variant = getVariant(id)
  if (!variant.active || !products.find((p) => p.id === variant.productId)?.active)
    throw new ServiceError('PRODUCT_INACTIVE', 'Sản phẩm không còn bán.')
  return variant
}

export type ProductFilters = {
  q?: string
  category?: string
  sizes?: string[]
  materials?: MaterialGroup[]
  suitableFor?: SuitableFor[]
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
  sort?: string
  page?: number
}
export type Page<T> = { items: T[]; page: number; pageSize: number; total: number }
export function listProducts(filters: ProductFilters = {}): Page<Product> {
  let items = products.filter((p) => p.active)
  if (filters.q)
    items = items.filter((p) =>
      `${p.name} ${p.description}`
        .toLocaleLowerCase('vi')
        .includes(filters.q!.toLocaleLowerCase('vi')),
    )
  if (filters.category) items = items.filter((p) => p.categoryId === filters.category)
  if (filters.materials?.length)
    items = items.filter((p) => filters.materials!.includes(p.materialGroup))
  if (filters.suitableFor?.length)
    items = items.filter((p) => p.suitableFor.some((use) => filters.suitableFor!.includes(use)))
  items = items.filter((p) =>
    variants.some(
      (v) =>
        v.productId === p.id &&
        v.active &&
        (!filters.sizes?.length || filters.sizes.includes(v.size)) &&
        (filters.minPrice === undefined || v.price >= filters.minPrice) &&
        (filters.maxPrice === undefined || v.price <= filters.maxPrice) &&
        (!filters.inStock || stockAvailable(v) > 0),
    ),
  )
  const price = (p: Product) =>
    Math.min(...variants.filter((v) => v.productId === p.id).map((v) => v.price))
  if (filters.sort === 'price_asc') items.sort((a, b) => price(a) - price(b))
  else if (filters.sort === 'price_desc') items.sort((a, b) => price(b) - price(a))
  else if (filters.sort === 'name_asc') items.sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  else items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const page = Math.max(1, filters.page ?? 1)
  return { items: items.slice((page - 1) * 10, page * 10), page, pageSize: 10, total: items.length }
}

export function getProduct(id: string) {
  return products.find((p) => p.id === id && p.active)
}
export function productVariants(productId: string) {
  return variants.filter((v) => v.productId === productId && v.active)
}
export function stockAvailable(variant: Variant) {
  const newOrderReserved = state.orders
    .filter(
      (o) =>
        Number(o.id.replace('O-', '')) >= 3000 &&
        !['cancelled', 'delivered', 'returned_to_seller'].includes(o.status),
    )
    .flatMap((o) => o.items)
    .filter((i) => i.variantId === variant.id)
    .reduce((sum, i) => sum + i.quantity, 0)
  return Math.max(0, available(variant) - newOrderReserved)
}
export function productPrice(productId: string) {
  return Math.min(...productVariants(productId).map((v) => v.price))
}
export function currentUser() {
  return state.users.find((u) => u.id === state.session.userId)
}
export function getCart(): Cart {
  return (
    state.carts.find((c) => c.ownerId === currentOwner()) ?? { ownerId: currentOwner(), items: [] }
  )
}
export function cartDetails() {
  return getCart().items.map((item) => ({
    item,
    variant: getVariant(item.variantId),
    product: products.find((p) => p.id === getVariant(item.variantId).productId)!,
  }))
}
export function addCartItem(variantId: string, quantity: number) {
  const variant = activeVariant(variantId)
  if (quantity < 1) throw new ServiceError('INVALID_QUANTITY', 'Số lượng không hợp lệ.')
  update((draft) => {
    const cart = cartFor(draft)
    const old = cart.items.find((i) => i.variantId === variantId)
    const next = (old?.quantity ?? 0) + quantity
    if (next > stockAvailable(variant))
      throw new ServiceError('OUT_OF_STOCK', `Chỉ còn ${stockAvailable(variant)} sản phẩm.`)
    if (old) old.quantity = next
    else cart.items.push({ variantId, quantity, selected: true, priceAtAdd: variant.price })
  })
  recordEvent('cart', variant.productId)
}
export function setCartQuantity(variantId: string, quantity: number) {
  const variant = activeVariant(variantId)
  if (quantity < 1 || quantity > stockAvailable(variant))
    throw new ServiceError('OUT_OF_STOCK', `Số lượng khả dụng: ${stockAvailable(variant)}.`)
  update((draft) => {
    const item = cartFor(draft).items.find((i) => i.variantId === variantId)
    if (item) item.quantity = quantity
  })
}
export function removeCartItem(variantId: string) {
  update((draft) => {
    const cart = cartFor(draft)
    cart.items = cart.items.filter((i) => i.variantId !== variantId)
  })
}
export function selectCartItem(variantId: string, selected: boolean) {
  update((draft) => {
    const item = cartFor(draft).items.find((i) => i.variantId === variantId)
    if (item) item.selected = selected
  })
}
export function selectedCartItems(): CartItem[] {
  return getCart().items.filter((i) => i.selected)
}
export function mergeGuestCart() {
  update((draft) => {
    const guest = cartFor(draft, GUEST)
    const own = cartFor(draft, draft.session.userId!)
    for (const item of guest.items) {
      const current = own.items.find((i) => i.variantId === item.variantId)
      const max = stockAvailable(getVariant(item.variantId))
      if (current) current.quantity = Math.min(max, current.quantity + item.quantity)
      else if (max > 0) own.items.push({ ...item, quantity: Math.min(max, item.quantity) })
    }
    guest.items = []
  })
}
function setSessionUser(userId: string | null) {
  update((draft) => {
    draft.session.userId = userId
  })
}
export function login(phone: string, password: string) {
  const user = state.users.find(
    (u) => u.phone === phone.trim() && u.password === password,
  )
  if (!user) throw new ServiceError('INVALID_CREDENTIALS', 'Số điện thoại hoặc mật khẩu không đúng.')
  setSessionUser(user.id)
  mergeGuestCart()
}
export function logout() {
  setSessionUser(null)
}
export function register(input: Pick<User, 'fullName' | 'phone' | 'password'>) {
  if (!/^0\d{9}$/.test(input.phone.trim()))
    throw new ServiceError('INVALID_PHONE', 'Số điện thoại phải có 10 số.', 'phone')
  if (state.users.some((u) => u.phone === input.phone.trim()))
    throw new ServiceError('PHONE_EXISTS', 'Số điện thoại đã được sử dụng.', 'phone')
  const id = `customer-${Date.now()}`
  update((draft) => {
    draft.users.push({ ...input, phone: input.phone.trim(), id, consentRecommendations: false, createdAt: now() })
    draft.session.userId = id
  })
  mergeGuestCart()
}
export function updateProfile(input: Pick<User, 'fullName' | 'phone'>) {
  const user = requireUser()
  if (!/^0\d{9}$/.test(input.phone.trim()))
    throw new ServiceError('INVALID_PHONE', 'Số điện thoại phải có 10 số.', 'phone')
  if (state.users.some((u) => u.id !== user.id && u.phone === input.phone.trim()))
    throw new ServiceError('PHONE_EXISTS', 'Số điện thoại đã được sử dụng.', 'phone')
  update((draft) => {
    Object.assign(
      draft.users.find((u) => u.id === user.id)!,
      { ...input, phone: input.phone.trim() },
    )
  })
}
export function setConsent(enabled: boolean) {
  const user = requireUser()
  update((draft) => {
    draft.users.find((u) => u.id === user.id)!.consentRecommendations = enabled
    if (!enabled) draft.events = draft.events.filter((e) => e.userId !== user.id)
  })
}
export function recordEvent(type: 'view' | 'search' | 'cart' | 'purchase', productId?: string) {
  const user = currentUser()
  if (user?.consentRecommendations)
    update((draft) => {
      draft.events.push({ userId: user.id, type, productId, at: now() })
    })
}
export function recommendations() {
  const user = currentUser()
  const recent = user?.consentRecommendations
    ? [...state.events].reverse().find((e) => e.userId === user.id && e.productId)
    : undefined
  const categoryId = products.find((p) => p.id === recent?.productId)?.categoryId
  const candidates = products
    .filter(
      (p) =>
        p.active &&
        (!categoryId || p.categoryId === categoryId) &&
        productVariants(p.id).some((v) => stockAvailable(v) > 0),
    )
  if (categoryId) return candidates.slice(0, 4)
  return ['P01', 'P06', 'P11', 'P15']
    .map((id) => candidates.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product))
}

export function myAddresses() {
  const user = requireUser()
  return state.addresses.filter((a) => a.userId === user.id)
}
export type AddressInput = Omit<Address, 'id' | 'userId'>
export function saveAddress(input: AddressInput, id?: string) {
  const user = requireUser()
  update((draft) => {
    if (input.isDefault)
      draft.addresses
        .filter((a) => a.userId === user.id)
        .forEach((a) => {
          a.isDefault = false
        })
    if (id) {
      const target = draft.addresses.find((a) => a.id === id && a.userId === user.id)
      if (!target) throw new ServiceError('NOT_FOUND', 'Không tìm thấy địa chỉ.')
      Object.assign(target, input)
    } else draft.addresses.push({ ...input, id: `A${++draft.counter}`, userId: user.id })
  })
}
export function deleteAddress(id: string) {
  const user = requireUser()
  update((draft) => {
    draft.addresses = draft.addresses.filter((a) => a.id !== id || a.userId !== user.id)
    const own = draft.addresses.filter((a) => a.userId === user.id)
    if (own.length && !own.some((a) => a.isDefault)) own[0].isDefault = true
  })
}

export function couponDiscount(code: string, subtotal: number) {
  if (!code.trim()) return 0
  const coupon = state.coupons.find((c) => c.code === code.trim().toUpperCase())
  if (!coupon || !coupon.active)
    throw new ServiceError('COUPON_INVALID', 'Mã giảm giá không hợp lệ.', 'couponCode')
  if (Date.parse(coupon.expiresAt) < DEMO_TIME)
    throw new ServiceError('COUPON_EXPIRED', 'Mã đã hết hạn.', 'couponCode')
  if (coupon.usageCount >= coupon.usageLimit)
    throw new ServiceError('COUPON_LIMIT', 'Mã đã hết lượt.', 'couponCode')
  if (subtotal < coupon.minSubtotal)
    throw new ServiceError(
      'COUPON_MIN',
      `Đơn cần đạt ${coupon.minSubtotal.toLocaleString('vi-VN')}₫.`,
      'couponCode',
    )
  const user = currentUser()
  if (user && state.orders.some((order) => order.userId === user.id && order.couponCode === coupon.code && order.status !== 'cancelled'))
    throw new ServiceError('COUPON_USED', 'Tài khoản đã sử dụng mã này.', 'couponCode')
  return Math.min(
    subtotal,
    coupon.type === 'fixed'
      ? coupon.value
      : Math.min(Math.round((subtotal * coupon.value) / 100), coupon.maxDiscount ?? Infinity),
  )
}
export function quote(cartItems: CartItem[], couponCode: string) {
  if (!cartItems.length) throw new ServiceError('CART_EMPTY', 'Vui lòng chọn sản phẩm.')
  let subtotal = 0
  for (const item of cartItems) {
    const v = activeVariant(item.variantId)
    if (item.quantity < 1 || item.quantity > stockAvailable(v))
      throw new ServiceError('OUT_OF_STOCK', `Biến thể ${v.sku} không đủ tồn.`)
    subtotal += v.price * item.quantity
  }
  const discountAmount = couponDiscount(couponCode, subtotal)
  const shippingFee = shippingFeeFor(subtotal - discountAmount)
  return {
    subtotal,
    discountAmount,
    shippingFee,
    totalAmount: subtotal - discountAmount + shippingFee,
  }
}
const placedKeys = new Map<string, string>()
export function placeOrder(input: {
  address: Omit<Address, 'id' | 'userId' | 'isDefault'>
  paymentMethod: PaymentMethod
  couponCode: string
  customerNote: string
  idempotencyKey: string
}): Order {
  const user = requireUser()
  if (!input.idempotencyKey.trim()) throw new ServiceError('INVALID_REQUEST', 'Thiếu mã chống đặt trùng.')
  if (!['cod', 'bank_transfer'].includes(input.paymentMethod)) throw new ServiceError('INVALID_PAYMENT', 'Phương thức thanh toán không hợp lệ.')
  if (input.address.recipientName.trim().length < 2 || !/^0\d{9}$/.test(input.address.recipientPhone) || input.address.addressLine.trim().length < 5 || !input.address.province || !input.address.district || !input.address.ward)
    throw new ServiceError('INVALID_ADDRESS', 'Thông tin nhận hàng chưa hợp lệ.', 'address')
  const prior = placedKeys.get(input.idempotencyKey)
  if (prior) return state.orders.find((o) => o.id === prior)!
  const cartItems = selectedCartItems()
  const totals = quote(cartItems, input.couponCode)
  let created!: Order
  update((draft) => {
    const number = ++draft.counter
    let remainingDiscount = totals.discountAmount
    const items: OrderItem[] = cartItems.map((item, index) => {
      const variant = getVariant(item.variantId)
      const product = products.find((p) => p.id === variant.productId)!
      const gross = variant.price * item.quantity
      const discountAmount =
        index === cartItems.length - 1
          ? remainingDiscount
          : Math.round((totals.discountAmount * gross) / totals.subtotal)
      remainingDiscount -= discountAmount
      return {
        id: `OI-${number}-${index + 1}`,
        productId: product.id,
        variantId: variant.id,
        productName: product.name,
        imageUrl: variant.imageUrl,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        quantity: item.quantity,
        unitPrice: variant.price,
        discountAmount,
        lineTotal: gross - discountAmount,
      }
    })
    created = {
      id: `O-${number}`,
      orderCode: `THM-${number}`,
      userId: user.id,
      status: 'pending',
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === 'cod' ? 'unpaid' : 'pending',
      address: input.address,
      items,
      ...totals,
      couponCode: input.couponCode.trim().toUpperCase(),
      customerNote: input.customerNote,
      cancelReason: '',
      placedAt: now(),
      events: [{ status: 'pending', note: 'Đã tạo đơn hàng', at: now() }],
      deliveryAttempts: [],
    }
    draft.orders.unshift(created)
    const cart = cartFor(draft, user.id)
    cart.items = cart.items.filter((i) => !i.selected)
    if (created.couponCode) draft.coupons.find((c) => c.code === created.couponCode)!.usageCount++
  })
  placedKeys.set(input.idempotencyKey, created.id)
  recordEvent('purchase', created.items[0]?.productId)
  return created
}
export function myOrders() {
  const user = requireUser()
  return state.orders
    .filter((o) => o.userId === user.id)
    .sort((a, b) => b.placedAt.localeCompare(a.placedAt))
}
export function myOrder(code: string) {
  return myOrders().find((o) => o.orderCode === code)
}
export function cancelOrder(code: string, reason: string) {
  const order = myOrder(code)
  if (!order) throw new ServiceError('NOT_FOUND', 'Không tìm thấy đơn.')
  if (!['pending', 'confirmed'].includes(order.status))
    throw new ServiceError('INVALID_STATUS', 'Đơn không thể hủy.')
  if (reason.trim().length < 10)
    throw new ServiceError('INVALID_REASON', 'Lý do cần ít nhất 10 ký tự.')
  update((draft) => {
    const target = draft.orders.find((o) => o.id === order.id)!
    target.status = 'cancelled'
    target.cancelReason = reason.trim()
    target.events.push({ status: 'cancelled', note: reason.trim(), at: now() })
    if (target.couponCode) draft.coupons.find((c) => c.code === target.couponCode)!.usageCount--
  })
}

export function myReturns() {
  const user = requireUser()
  return state.returns
    .filter((r) => r.userId === user.id)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
}
export function myReturn(id: string) {
  return myReturns().find((r) => r.id === id || r.returnCode === id)
}
export function returnableItems(order: Order) {
  return order.items.map((item) => ({
    item,
    availableQty:
      item.quantity -
      state.returns
        .filter((r) => r.orderId === order.id && r.status !== 'rejected')
        .flatMap((r) => r.items)
        .filter((i) => i.orderItemId === item.id)
        .reduce((sum, i) => sum + i.quantity, 0),
  }))
}
export function myReturnableOrders() {
  return myOrders()
    .filter((order) => order.status === 'delivered' && Date.parse(returnDeadline(order) || '') >= DEMO_TIME)
    .map((order) => ({ order, items: returnableItems(order).filter(({ availableQty }) => availableQty > 0) }))
    .filter(({ items }) => items.length > 0)
}
export function createReturn(
  orderCode: string,
  items: { orderItemId: string; quantity: number }[],
  reason: string,
  description: string,
  evidenceNames: string[] = [],
): ReturnRequest {
  const order = myOrder(orderCode)
  if (!order || order.status !== 'delivered' || !order.deliveredAt)
    throw new ServiceError('RETURN_INELIGIBLE', 'Đơn không đủ điều kiện trả.')
  if (Date.parse(returnDeadline(order)!) < DEMO_TIME)
    throw new ServiceError('RETURN_EXPIRED', 'Đã quá thời hạn trả hàng.')
  if (!items.length || description.trim().length < 10)
    throw new ServiceError('INVALID_RETURN', 'Chọn sản phẩm và mô tả ít nhất 10 ký tự.')
  if (new Set(items.map((item) => item.orderItemId)).size !== items.length)
    throw new ServiceError('RETURN_DUPLICATE_ITEM', 'Mỗi sản phẩm chỉ chọn một lần.')
  const availableItems = returnableItems(order)
  let estimatedRefund = 0
  const returnItems = items.map(({ orderItemId, quantity }) => {
    const match = availableItems.find((i) => i.item.id === orderItemId)
    if (!match || quantity < 1 || quantity > match.availableQty)
      throw new ServiceError('RETURN_QUANTITY', 'Số lượng trả không hợp lệ.')
    const itemRefund = Math.round((match.item.lineTotal * quantity) / match.item.quantity)
    estimatedRefund += itemRefund
    return { orderItemId, quantity, itemRefund }
  })
  let created!: ReturnRequest
  update((draft) => {
    const number = ++draft.counter
    created = {
      id: `R-${number}`,
      returnCode: `RET-${number}`,
      orderId: order.id,
      userId: order.userId,
      status: 'requested',
      reason,
      description: description.trim(),
      evidenceNames,
      items: returnItems,
      estimatedRefund,
      requestedAt: now(),
      events: [{ status: 'requested', note: 'Khách đã gửi yêu cầu', at: now() }],
    }
    draft.returns.unshift(created)
  })
  return created
}
export function productReviews(productId: string) {
  return state.reviews.filter((r) => r.productId === productId && r.status === 'published')
}
export function myReviews() {
  const user = requireUser()
  return state.reviews.filter((r) => r.userId === user.id)
}
export function reviewableItems() {
  return myOrders()
    .filter((o) => o.status === 'delivered')
    .flatMap((o) => o.items.map((item) => ({ order: o, item })))
    .filter(({ item }) => !state.reviews.some((r) => r.orderItemId === item.id))
}
export function submitReview(orderItemId: string, rating: number, comment: string): Review {
  const match = reviewableItems().find((x) => x.item.id === orderItemId)
  if (!match || rating < 1 || rating > 5 || comment.trim().length < 10 || comment.trim().length > 500)
    throw new ServiceError('REVIEW_INVALID', 'Đánh giá cần 1–5 sao và ít nhất 10 ký tự.')
  let created!: Review
  update((draft) => {
    created = {
      id: `RV-${++draft.counter}`,
      productId: match.item.productId,
      userId: match.order.userId,
      orderItemId,
      rating,
      comment: comment.trim(),
      status: 'pending',
      createdAt: now(),
    }
    draft.reviews.push(created)
  })
  return created
}
// The API adapter is intentionally isolated from mock state. The .NET backend implements these routes.
export class HttpClient {
  private baseUrl: string
  constructor(baseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1') {
    this.baseUrl = baseUrl
  }
  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...options.headers },
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      const field = error.field || Object.keys(error.fieldErrors || {})[0]
      throw new ServiceError(
        error.code || `HTTP_${response.status}`,
        error.message || 'Không thể kết nối máy chủ.',
        field,
      )
    }
    return response.status === 204 ? (undefined as T) : (response.json() as Promise<T>)
  }
}
export const http = new HttpClient()
export const dataSource = import.meta.env.VITE_DATA_SOURCE === 'api' ? 'api' : 'mock'
