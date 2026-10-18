import type {
  Address,
  Category,
  Coupon,
  Order,
  Product,
  ReturnRequest,
  Review,
  SizeChart,
  User,
  Variant,
} from './domain'
import type { AddressInput, Page, ProductFilters } from './services'
import { HttpClient } from './services'

export type ProductDetailDto = Product & { variants: Variant[] }
export type CheckoutQuoteDto = {
  subtotal: number
  discountAmount: number
  shippingFee: number
  totalAmount: number
  coupon?: Coupon
}
export type CheckoutItemInput = { variantId: string; quantity: number }
export type CheckoutInput = {
  items: CheckoutItemInput[]
  address: Omit<Address, 'id' | 'userId' | 'isDefault'>
  paymentMethod: 'cod' | 'bank_transfer'
  couponCode?: string
  customerNote?: string
}
export type AuthInput = { phone: string; password: string }
export type RegisterInput = AuthInput & { fullName: string }
export type ApiSession = { user: Omit<User, 'password'> | null }
export type RecommendationDto = { productId: string; reasonCode: string; score: number }
export type StorefrontPolicyDto = {
  returnWindowDays: number
  maxDeliveryAttempts: number
  shippingFee: number
  freeShippingThreshold: number
  currency: 'VND'
}

export interface CommerceApi {
  categories(): Promise<Category[]>
  products(filters: ProductFilters): Promise<Page<Product>>
  product(id: string): Promise<ProductDetailDto>
  sizeChart(id: string): Promise<SizeChart>
  productReviews(id: string): Promise<Page<Review>>
  login(input: AuthInput): Promise<ApiSession>
  register(input: RegisterInput): Promise<ApiSession>
  logout(): Promise<void>
  session(): Promise<ApiSession>
  profile(): Promise<Omit<User, 'password'>>
  updateProfile(input: Pick<User, 'fullName' | 'phone'>): Promise<Omit<User, 'password'>>
  addresses(): Promise<Address[]>
  createAddress(input: AddressInput): Promise<Address>
  updateAddress(id: string, input: AddressInput): Promise<Address>
  deleteAddress(id: string): Promise<void>
  setDefaultAddress(id: string): Promise<Address>
  cart(): Promise<{ items: CheckoutItemInput[] }>
  setCartItem(variantId: string, quantity: number): Promise<void>
  deleteCartItem(variantId: string): Promise<void>
  quote(input: CheckoutInput): Promise<CheckoutQuoteDto>
  placeOrder(input: CheckoutInput, idempotencyKey: string): Promise<Order>
  orders(page: number): Promise<Page<Order>>
  order(code: string): Promise<Order>
  cancelOrder(code: string, reason: string): Promise<Order>
  returns(page: number): Promise<Page<ReturnRequest>>
  createReturn(input: {
    orderCode: string
    items: { orderItemId: string; quantity: number }[]
    reason: string
    description: string
    evidenceIds?: string[]
  }): Promise<ReturnRequest>
  returnDetail(id: string): Promise<ReturnRequest>
  myReviews(): Promise<Page<Review>>
  reviewableItems(): Promise<
    { orderItemId: string; productId: string; productName: string; imageUrl: string }[]
  >
  submitReview(input: { orderItemId: string; rating: number; comment: string }): Promise<Review>
  recommendations(): Promise<RecommendationDto[]>
  recordEvent(input: { type: string; productId?: string; query?: string }): Promise<void>
  setRecommendationConsent(enabled: boolean): Promise<void>
  policies(): Promise<StorefrontPolicyDto>
}

const client = new HttpClient()
const json = (body: unknown) => JSON.stringify(body)
const qs = (filters: ProductFilters) => {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.category) params.set('category', filters.category)
  filters.sizes?.forEach((value) => params.append('size', value))
  filters.materials?.forEach((value) => params.append('material', value))
  filters.suitableFor?.forEach((value) => params.append('suitableFor', value))
  if (filters.minPrice !== undefined) params.set('minPrice', String(filters.minPrice))
  if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice))
  if (filters.inStock) params.set('inStock', 'true')
  if (filters.sort) params.set('sort', filters.sort)
  params.set('page', String(filters.page ?? 1))
  params.set('pageSize', '10')
  return params.toString()
}

export const httpApi: CommerceApi = {
  categories: () => client.request('/categories'),
  products: (filters) => client.request(`/products?${qs(filters)}`),
  product: (id) => client.request(`/products/${encodeURIComponent(id)}`),
  sizeChart: (id) => client.request(`/size-charts/${encodeURIComponent(id)}`),
  productReviews: (id) => client.request(`/products/${encodeURIComponent(id)}/reviews`),
  login: (input) => client.request('/auth/login', { method: 'POST', body: json(input) }),
  register: (input) => client.request('/auth/register', { method: 'POST', body: json(input) }),
  logout: () => client.request('/auth/logout', { method: 'POST' }),
  session: () => client.request('/auth/session'),
  profile: () => client.request('/me'),
  updateProfile: (input) => client.request('/me', { method: 'PATCH', body: json(input) }),
  addresses: () => client.request('/me/addresses'),
  createAddress: (input) => client.request('/me/addresses', { method: 'POST', body: json(input) }),
  updateAddress: (id, input) =>
    client.request(`/me/addresses/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: json(input),
    }),
  deleteAddress: (id) =>
    client.request(`/me/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  setDefaultAddress: (id) =>
    client.request(`/me/addresses/${encodeURIComponent(id)}/default`, { method: 'PUT' }),
  cart: () => client.request('/cart'),
  setCartItem: (variantId, quantity) =>
    client.request(`/cart/items/${encodeURIComponent(variantId)}`, {
      method: 'PUT',
      body: json({ quantity }),
    }),
  deleteCartItem: (variantId) =>
    client.request(`/cart/items/${encodeURIComponent(variantId)}`, { method: 'DELETE' }),
  quote: (input) => client.request('/checkout/quote', { method: 'POST', body: json(input) }),
  placeOrder: (input, idempotencyKey) =>
    client.request('/orders', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: json(input),
    }),
  orders: (page) => client.request(`/me/orders?page=${page}&pageSize=10`),
  order: (code) => client.request(`/me/orders/${encodeURIComponent(code)}`),
  cancelOrder: (code, reason) =>
    client.request(`/me/orders/${encodeURIComponent(code)}/cancel`, {
      method: 'POST',
      body: json({ reason }),
    }),
  returns: (page) => client.request(`/me/returns?page=${page}&pageSize=10`),
  createReturn: (input) => client.request('/me/returns', { method: 'POST', body: json(input) }),
  returnDetail: (id) => client.request(`/me/returns/${encodeURIComponent(id)}`),
  myReviews: () => client.request('/me/reviews'),
  reviewableItems: () => client.request('/me/reviewable-items'),
  submitReview: (input) => client.request('/reviews', { method: 'POST', body: json(input) }),
  recommendations: () => client.request('/recommendations'),
  recordEvent: (input) => client.request('/customer-events', { method: 'POST', body: json(input) }),
  setRecommendationConsent: (enabled) =>
    client.request('/me/recommendation-consent', { method: 'PUT', body: json({ enabled }) }),
  policies: () => client.request('/storefront/policies'),
}
