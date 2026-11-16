import { ServiceError, type AddressInput } from './services'
import type { Address, User, Variant } from './domain'

type CustomerDto = { userId: number; fullName: string; phone: string; createdAt?: string }
type AuthDto = { user: CustomerDto; accessToken: string; expiresAt: string }
type AddressDto = { addressId: number } & {
  [K in keyof Omit<AddressInput, 'postalCode'>]: AddressInput[K] | null
}
type ProductDto = {
  productId: number
  categoryId: number
  categoryName: string | null
  name: string
  basePrice: number | null
  status: string | null
  images: { imageUrl: string | null; altText: string | null }[]
  variants: {
    variantId: number
    sku: string | null
    size: string | null
    color: string | null
    hexCode: string | null
    price: number | null
    status: string | null
    quantityOnHand: number | null
    quantityReserved: number | null
  }[]
}

export type SearchProduct = {
  id: string
  name: string
  categoryId: string
  categoryName: string
  imageUrls: string[]
  basePrice: number | null
  variants: Variant[]
}

export const dataSource = import.meta.env.VITE_DATA_SOURCE === 'api' ? 'api' : 'mock'
const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')
let expiryTimer: ReturnType<typeof setTimeout> | undefined
const tokenKey = 'se310:access-token'
const expiryKey = 'se310:access-token-expiry'
let token = dataSource === 'api' ? sessionStorage.getItem(tokenKey) : null
type Session = { user: Omit<User, 'password'> | null; loading: boolean; error: string }
let session: Session = { user: null, loading: !!token, error: '' }
const listeners = new Set<() => void>()
export const getSession = () => session
export function subscribeSession(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
function publish(next: Session) {
  session = next
  listeners.forEach((listener) => listener())
}

function scheduleExpiry(value: string | null, expiresAt?: string) {
  clearTimeout(expiryTimer)
  const remaining = expiresAt ? Date.parse(expiresAt) - Date.now() : NaN
  if (value && Number.isFinite(remaining)) expiryTimer = setTimeout(logout, Math.max(0, remaining))
}

function setToken(value: string | null, expiresAt?: string) {
  token = value
  scheduleExpiry(value, expiresAt)
  if (value) sessionStorage.setItem(tokenKey, value)
  else sessionStorage.removeItem(tokenKey)
  if (expiresAt) sessionStorage.setItem(expiryKey, expiresAt)
  else sessionStorage.removeItem(expiryKey)
}

function logout() {
  setToken(null)
  publish({ user: null, loading: false, error: '' })
}

const fieldMessages: Record<string, string> = {
  fullName: 'Họ và tên là bắt buộc và tối đa 100 ký tự.',
  phone: 'Số điện thoại phải có đúng 10 chữ số.',
  password: 'Kiểm tra mật khẩu. Khi đăng ký, mật khẩu cần ít nhất 8 ký tự và tối đa 72 byte UTF-8.',
  recipientName: 'Tên người nhận là bắt buộc và tối đa 100 ký tự.',
  recipientPhone: 'Số điện thoại người nhận phải có đúng 10 chữ số.',
  addressLine: 'Địa chỉ cụ thể là bắt buộc và tối đa 255 ký tự.',
  ward: 'Phường/xã là bắt buộc và tối đa 100 ký tự.',
  district: 'Quận/huyện là bắt buộc và tối đa 100 ký tự.',
  province: 'Tỉnh/thành là bắt buộc và tối đa 100 ký tự.',
  name: 'Từ khóa là bắt buộc và tối đa 100 ký tự.',
}

async function request<T>(path: string, options: RequestInit = {}, authenticated = false): Promise<T> {
  const sentToken = authenticated ? token : null
  if (authenticated && !sentToken) throw new ServiceError('HTTP_401', 'Vui lòng đăng nhập.')
  const headers = new Headers(options.headers)
  if (options.body) headers.set('Content-Type', 'application/json')
  if (sentToken) headers.set('Authorization', 'Bearer ' + sentToken)

  let response: Response
  try {
    response = await fetch(baseUrl + path, { ...options, headers, credentials: 'omit' })
  } catch (error) {
    if (options.signal?.aborted) throw error
    throw new ServiceError('NETWORK', 'Không thể kết nối máy chủ. Vui lòng thử lại.')
  }
  if (response.ok) return response.json() as Promise<T>
  const problem = await response.json().catch(() => ({}))
  const fields = Object.keys(problem.errors ?? {})
  let message = fields.map((field) => fieldMessages[field] ?? problem.errors[field].join(' ')).join(' ')
  if (response.status === 401) {
    if (sentToken && token === sentToken) logout()
    message = authenticated ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : 'Số điện thoại hoặc mật khẩu không đúng.'
  } else if (response.status === 403) {
    message = 'Tài khoản không có quyền truy cập.'
  } else if (response.status === 409 && path === '/auth/register') {
    message = 'Số điện thoại đã được sử dụng.'
  }
  throw new ServiceError(
    'HTTP_' + response.status,
    message || problem.message || (response.status >= 500 ? 'Không thể kết nối máy chủ. Vui lòng thử lại.' : 'Yêu cầu không thành công.'),
    fields[0],
  )
}

const json = (method: string, input: unknown): RequestInit => ({ method, body: JSON.stringify(input) })
const toUser = (dto: CustomerDto): Omit<User, 'password'> => ({
  id: String(dto.userId),
  fullName: dto.fullName,
  phone: dto.phone,
  createdAt: dto.createdAt ?? '',
  consentRecommendations: false,
})
const toAddress = (dto: AddressDto, userId: string): Address => ({
  id: String(dto.addressId),
  userId,
  recipientName: dto.recipientName ?? '',
  recipientPhone: dto.recipientPhone ?? '',
  addressLine: dto.addressLine ?? '',
  ward: dto.ward ?? '',
  district: dto.district ?? '',
  province: dto.province ?? '',
  postalCode: '',
  isDefault: dto.isDefault ?? false,
})

let pendingProfile: { token: string; request: Promise<void> } | undefined
export function restoreSession() {
  if (!token) return
  if (pendingProfile?.token === token) return pendingProfile.request
  const restoring = token
  scheduleExpiry(restoring, sessionStorage.getItem(expiryKey) ?? undefined)
  publish({ ...session, loading: true, error: '' })
  const pending = request<CustomerDto>('/customers/me', {}, true)
    .then((profile) => {
      if (token === restoring) publish({ user: toUser(profile), loading: false, error: '' })
    })
    .catch((error: Error) => {
      if (token === restoring) publish({ ...session, loading: false, error: error.message })
    })
    .finally(() => {
      if (pendingProfile?.request === pending) pendingProfile = undefined
    })
  pendingProfile = { token: restoring, request: pending }
  return pending
}

async function authenticate(path: string, input: { phone: string; password: string; fullName?: string }) {
  const result = await request<AuthDto>(path, json('POST', { ...input, phone: input.phone.trim() }))
  setToken(result.accessToken, result.expiresAt)
  publish({ user: toUser(result.user), loading: true, error: '' })
  await restoreSession()
}

export const httpApi = {
  login: (phone: string, password: string) => authenticate('/auth/login', { phone, password }),
  register: (input: { fullName: string; phone: string; password: string }) => authenticate('/auth/register', input),
  logout,
  async updateProfile(fullName: string) {
    const updating = token
    const profile = await request<CustomerDto>('/customers/me', json('PATCH', { fullName }), true)
    if (token === updating) publish({ user: toUser(profile), loading: false, error: '' })
  },
  async addresses(signal?: AbortSignal) {
    const userId = session.user?.id ?? ''
    const results = await request<AddressDto[]>('/customers/me/addresses', { signal }, true)
    return results.map((item) => toAddress(item, userId))
  },
  async createAddress(input: AddressInput) {
    const payload = {
      recipientName: input.recipientName.trim(),
      recipientPhone: input.recipientPhone.trim(),
      addressLine: input.addressLine.trim(),
      ward: input.ward.trim(),
      district: input.district.trim(),
      province: input.province.trim(),
      isDefault: input.isDefault,
    }
    await request<AddressDto>('/customers/me/addresses', json('POST', payload), true)
  },
  async search(name: string, categoryId: string, signal?: AbortSignal): Promise<SearchProduct[]> {
    const query = new URLSearchParams({ name: name.trim() })
    if (categoryId) query.set('categoryId', categoryId)
    const products = await request<ProductDto[]>('/products/search?' + query, { signal })
    return products.filter((product) => product.status === 'active').map((product) => {
      const id = String(product.productId)
      const imageUrls = product.images.flatMap(({ imageUrl }) => imageUrl ? [imageUrl] : [])
      return {
        id,
        name: product.name,
        categoryId: String(product.categoryId),
        categoryName: product.categoryName ?? '',
        imageUrls,
        basePrice: product.basePrice,
        variants: product.variants.flatMap((variant) => {
          const price = variant.price ?? product.basePrice
          if (variant.status !== 'active' || price === null) return []
          return [{
            id: String(variant.variantId), productId: id, sku: variant.sku ?? '',
            size: variant.size ?? '', color: variant.color ?? '', hex: variant.hexCode ?? '',
            imageUrl: imageUrls[0] ?? '', price,
            onHand: variant.quantityOnHand ?? 0, reserved: variant.quantityReserved ?? 0,
            active: true,
          }]
        }),
      }
    })
  },
}
