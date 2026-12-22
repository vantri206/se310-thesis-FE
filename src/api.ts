import { ServiceError, type AddressInput } from './services'
import type { Address, User, Variant } from './domain'
import { readGuestCart, writeGuestCart } from './guestCart'

type CustomerDto = {
  userId: number
  fullName: string
  phone: string
  createdAt?: string
  role: string
  email?: string | null
}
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
  images: {
    imageUrl: string | null
    altText: string | null
    colorId?: number
    focalX?: number
    focalY?: number
    srcset?: Record<string, string>
  }[]
  variants: {
    variantId: number
    colorId?: number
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
const sessionScope = baseUrl + '|' + (import.meta.env.VITE_API_PROXY_TARGET || '')
const tokenKey = 'se310:' + sessionScope + ':access-token'
const expiryKey = tokenKey + ':expiry'
let token = dataSource === 'api' ? sessionStorage.getItem(tokenKey) : null
export type UserRole = 'customer' | 'staff' | 'admin'
export const isBackofficeRole = (role?: string | null): role is 'admin' | 'staff' =>
  role === 'admin' || role === 'staff'

export type ApiUser = Omit<User, 'password'> & { role: string; email?: string | null }
type Session = { user: ApiUser | null; loading: boolean; error: string }
let session: Session = { user: null, loading: !!token, error: '' }
const listeners = new Set<() => void>()
export const getSession = () => session
export function subscribeSession(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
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
  message: 'Tin nhắn cần từ 1 đến 500 ký tự.',
  currentPassword: 'Mật khẩu hiện tại chưa đúng.',
  newPassword: 'Mật khẩu mới cần ít nhất 8 ký tự, tối đa 72 byte UTF-8 và khác mật khẩu cũ.',
  materialId: 'Chọn chất liệu hợp lệ.',
  occasionIds: 'Chọn ít nhất một công dụng hợp lệ.',
  reasonCode: 'Chọn lý do giảm kho.',
  mediaId: 'Chọn ảnh đã tải lên hợp lệ.',
  evidenceMediaIds: 'Tối đa 5 ảnh minh chứng hợp lệ.',
  resetCode: 'Mã xác nhận gồm 6 chữ số không đúng hoặc đã hết hạn.',
  fullName: 'Họ và tên là bắt buộc và tối đa 100 ký tự.',
  phone: 'Nhập số di động Việt Nam, đầu số 03, 05, 07, 08 hoặc 09.',
  email: 'Email không hợp lệ.',
  password: 'Kiểm tra mật khẩu. Khi đăng ký, mật khẩu cần ít nhất 8 ký tự và tối đa 72 byte UTF-8.',
  recipientName: 'Tên người nhận là bắt buộc và tối đa 100 ký tự.',
  recipientPhone: 'Nhập số di động Việt Nam của người nhận (03, 05, 07, 08 hoặc 09).',
  addressLine: 'Địa chỉ cụ thể là bắt buộc và tối đa 255 ký tự.',
  name: 'Tên là bắt buộc và tối đa 150 ký tự.',
  couponCode: 'Mã khuyến mãi không áp dụng được.',
  items: 'Kiểm tra giỏ hàng và sản phẩm còn khả dụng.',
  reason: 'Lý do phải từ 10 đến 300 ký tự.',
  code: 'Mã gồm 4–30 ký tự chữ, số, dấu gạch ngang hoặc gạch dưới.',
  description: 'Kiểm tra độ dài mô tả.',
  basePrice: 'Giá phải lớn hơn 0.',
  price: 'Giá phải lớn hơn 0.',
  province: 'Chọn tỉnh/thành phố.',
  district: 'Chọn quận/huyện thuộc tỉnh đã chọn.',
  ward: 'Chọn phường/xã thuộc quận đã chọn.',
  file: 'Chọn ảnh JPEG, PNG hoặc WebP, tối đa 5 MB.',
  slug: 'Slug chỉ gồm chữ thường, số, dấu gạch ngang và phải duy nhất.',
  categoryId: 'Chọn danh mục hợp lệ.',
  material: 'Chất liệu tối đa 150 ký tự.',
  sizeChartId: 'Chọn bảng size hợp lệ.',
  images: 'Kiểm tra URL, mô tả và thứ tự các ảnh.',
  variants: 'Kiểm tra SKU, size, màu, giá và tồn kho của biến thể.',
  sku: 'SKU phải duy nhất, chỉ dùng chữ, số, dấu chấm, gạch ngang hoặc gạch dưới.',
  sizeId: 'Chọn kích thước hợp lệ.',
  colorId: 'Chọn màu hợp lệ.',
  hexCode: 'Mã màu có dạng #1A2B3C.',
  group: 'Chọn nhóm Quần áo hoặc Phụ kiện.',
  gender: 'Chọn Nam, Nữ hoặc Unisex.',
  sizeGroup: 'Chọn nhóm size hợp lệ.',
  compareAtPrice:
    'Giá gốc phải lớn hơn giá bán và không quá 100.000.000đ (để trống nếu không giảm).',
  status: 'Trạng thái không hợp lệ.',
  type: 'Chọn loại điều chỉnh hợp lệ.',
  quantity: 'Nhập số lượng nguyên hợp lệ.',
  lowStockThreshold: 'Ngưỡng cảnh báo phải là số nguyên không âm.',
  rating: 'Số sao phải từ 1 đến 5.',
  comment: 'Đánh giá cần từ 10 đến 500 ký tự.',
  note: 'Kiểm tra độ dài ghi chú, khi giao thất bại cần ít nhất 10 ký tự.',
  failureReason: 'Chọn lý do giao thất bại.',
  inspection: 'Chọn kết quả kiểm hàng.',
  reference: 'Mã giao dịch tối đa 100 ký tự.',
  refundReference: 'Nhập mã giao dịch hoàn tiền.',
  orderCode: 'Không tìm thấy đơn hàng của bạn.',
  startsAt: 'Chọn thời gian bắt đầu hợp lệ.',
  endsAt: 'Kết thúc phải sau thời gian bắt đầu.',
  distribution: 'Chọn cách phân phối mã.',
  trigger: 'Chọn cách phát mã phù hợp với hình thức phân phối.',
  triggerMinSpent: 'Nhập mức chi tiêu tối thiểu lớn hơn 0.',
  segment: 'Chọn đối tượng nhận mã.',
  minSpent: 'Mức chi tiêu phải lớn hơn 0.',
  discountType: 'Chọn kiểu giảm giá.',
  discountValue: 'Mức giảm không hợp lệ.',
  maxDiscountAmount: 'Kiểm tra mức giảm tối đa.',
  minimumOrderAmount: 'Giá trị đơn tối thiểu không hợp lệ.',
  appliesTo: 'Chọn phạm vi áp dụng.',
  categoryIds: 'Chọn danh mục áp dụng hợp lệ.',
  usageLimit: 'Giới hạn lượt dùng không hợp lệ.',
  perUserLimit: 'Lượt dùng mỗi khách phải lớn hơn 0.',
  validDaysAfterIssue: 'Số ngày hiệu lực phải lớn hơn 0.',
  range: 'Chọn khoảng ngày hợp lệ.',
  page: 'Trang hoặc số lượng mỗi trang không hợp lệ.',
  action: 'Thao tác không phù hợp với trạng thái hiện tại.',
}

// Duplicate-name / duplicate-hex errors reuse the field keys `name` and `hexCode`, so they are
// told apart by the server message rather than by the key.
function fieldMessage(field: string, serverMessage?: string) {
  if (serverMessage && /already exists/i.test(serverMessage))
    return 'Tên này đã tồn tại (không phân biệt hoa/thường, dấu và khoảng trắng).'
  if (serverMessage && /already uses this hex/i.test(serverMessage))
    return 'Mã màu này đã được dùng cho màu khác.'
  return fieldMessages[field] ?? 'Vui lòng kiểm tra ' + field + '.'
}

const blobNames = new WeakMap<Blob, string>()
async function request<T>(
  path: string,
  options: RequestInit = {},
  authenticated = false,
  responseType: 'json' | 'blob' = 'json',
): Promise<T> {
  const sentToken = authenticated ? token : null
  if (authenticated && !sentToken) throw new ServiceError('HTTP_401', 'Vui lòng đăng nhập.')
  const headers = new Headers(options.headers)
  if (options.body && !(options.body instanceof FormData))
    headers.set('Content-Type', 'application/json')
  if (sentToken) headers.set('Authorization', 'Bearer ' + sentToken)

  let response: Response
  try {
    response = await fetch(baseUrl + path, { ...options, headers, credentials: 'omit' })
  } catch (error) {
    if (options.signal?.aborted) throw error
    throw new ServiceError('NETWORK', 'Không thể kết nối máy chủ. Vui lòng thử lại.')
  }
  if (response.ok && responseType === 'blob') {
    const blob = await response.blob()
    const header = response.headers.get('Content-Disposition') ?? ''
    const encoded = header.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
    const plain = header.match(/filename="?([^";]+)"?/i)?.[1]
    if (encoded || plain) {
      try {
        blobNames.set(blob, decodeURIComponent(encoded ?? plain!))
      } catch {
        blobNames.set(blob, plain ?? 'themis-report.csv')
      }
    }
    return blob as T
  }
  if (response.ok) {
    if (
      options.method &&
      options.method !== 'GET' &&
      (/^\/cart(\/|$)/.test(path) || path === '/orders')
    )
      window.dispatchEvent(new Event('se310:cart-updated'))
    return response.status === 204 ? (undefined as T) : (response.json() as Promise<T>)
  }
  const problem = await response.json().catch(() => ({}))
  const fields = Object.keys(problem.errors ?? {})
  let message = fields
    .map((field) =>
      field === 'couponCode'
        ? couponMessage(problem.errors[field]?.[0])
        : fieldMessage(field, problem.errors[field]?.[0]),
    )
    .join('\n')
  const itemErrors = fields
    .filter((field) => /^(items|images|variants)(\[|\.|$)/.test(field))
    .flatMap((field) => problem.errors[field] ?? [])
  if (itemErrors.length) message += '\n' + itemErrors.join('\n')
  if (response.status === 401) {
    if (sentToken && token === sentToken) logout()
    message =
      path === '/auth/login'
        ? 'Số điện thoại hoặc mật khẩu không đúng.'
        : problem.message || 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'
  } else if (response.status === 403) {
    message = 'Tài khoản không có quyền truy cập.'
  } else if (
    response.status === 409 &&
    (path === '/auth/register' ||
      path === '/admin/staff' ||
      path === '/admin/admins')
  ) {
    message = 'Số điện thoại đã được sử dụng.'
  } else if (response.status === 429) {
    message =
      'Bạn thao tác quá nhanh, thử lại sau ' +
      (response.headers.get('Retry-After') ?? '60') +
      ' giây.'
  }
  throw new ApiError(
    problem,
    problem.code ?? 'HTTP_' + response.status,
    (problem.code === 'REVIEW_NOT_PURCHASED'
      ? 'Bạn chỉ đánh giá được sản phẩm đã mua và đã nhận.'
      : problem.availableQuantity != null
        ? 'Chỉ còn ' + problem.availableQuantity + ' sản phẩm.'
        : message) ||
      problem.message ||
      (response.status >= 500
        ? 'Không thể kết nối máy chủ. Vui lòng thử lại.'
        : 'Yêu cầu không thành công.'),
    fields[0],
  )
}

const json = (method: string, input: unknown): RequestInit => ({
  method,
  body: JSON.stringify(input),
})
const toUser = (dto: CustomerDto): ApiUser => ({
  role: dto.role,
  email: dto.email ?? null,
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
  provinceCode: dto.provinceCode,
  districtCode: dto.districtCode,
  wardCode: dto.wardCode,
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
  const pending = request<CustomerDto>('/auth/me', {}, true)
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

async function authenticate(
  path: string,
  input: { phone: string; password: string; fullName?: string; email?: string },
) {
  const result = await request<AuthDto>(path, json('POST', { ...input, phone: input.phone.trim() }))
  setToken(result.accessToken, result.expiresAt)
  publish({ user: toUser(result.user), loading: true, error: '' })
  await restoreSession()
  if (session.user?.role === 'customer') {
    const guest = readGuestCart()
    if (guest.length) {
      try {
        const merged = await request<{ results: { status: string }[] }>(
          '/cart/merge',
          json('POST', {
            items: guest.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          }),
          true,
        )
        writeGuestCart([])
        sessionStorage.setItem(
          'se310:cart-merge-notice',
          merged.results?.some((i) => i.status !== 'added')
            ? 'Đã gộp giỏ hàng. Một số sản phẩm được giảm số lượng theo tồn kho hoặc không còn khả dụng.'
            : 'Đã gộp giỏ hàng vào tài khoản.',
        )
      } catch {
        sessionStorage.setItem(
          'se310:cart-merge-notice',
          'Chưa gộp được giỏ hàng khách. Giỏ tạm vẫn được giữ trên trình duyệt; hãy đăng nhập lại để thử lại.',
        )
      }
    }
  }
}

export const httpApi = {
  async changePassword(admin: boolean, currentPassword: string, newPassword: string) {
    const result = await request<AuthDto>(
      admin ? '/admin/me/password' : '/customers/me/password',
      json('POST', { currentPassword, newPassword }),
      true,
    )
    setToken(result.accessToken, result.expiresAt)
    publish({ user: toUser(result.user), loading: false, error: '' })
  },
  login: (phone: string, password: string) => authenticate('/auth/login', { phone, password }),
  register: (input: { fullName: string; phone: string; password: string; email?: string }) =>
    authenticate('/auth/register', input),
  forgotPassword: (phone: string) =>
    request<{ message: string }>('/auth/forgot-password', json('POST', { phone: phone.trim() })),
  resetPassword: (input: { phone: string; resetCode: string; newPassword: string }) =>
    request<{ message: string }>(
      '/auth/reset-password',
      json('POST', {
        phone: input.phone.trim(),
        resetCode: input.resetCode.trim(),
        newPassword: input.newPassword,
      }),
    ),
  uploadReturnEvidence: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return request<{ mediaId: number; url: string; width: number; height: number }>(
      '/customers/me/uploads/images',
      { method: 'POST', body: formData },
      true,
    )
  },
  logout,
  request,
  customers: (page: number, signal?: AbortSignal) =>
    request<CustomerPage>('/admin/customers?page=' + page + '&pageSize=20', { signal }, true),
  createAdmin: (input: { fullName: string; phone: string; password: string }) =>
    request<CustomerDto>('/admin/admins', json('POST', input), true),
  product: (id: string, signal?: AbortSignal) =>
    request<ProductDetail>('/products/' + encodeURIComponent(id), { signal }),
  cart: (signal?: AbortSignal) => request<ApiCart>('/cart', { signal }, true),
  addCart: (variantId: number, quantity: number) =>
    request<ApiCart>('/cart/items', json('POST', { variantId, quantity }), true),
  removeCart: (id: number) => request<ApiCart>('/cart/items/' + id, { method: 'DELETE' }, true),
  updateAddress: (id: string, input: AddressInput) =>
    request('/customers/me/addresses/' + encodeURIComponent(id), json('PUT', input), true),
  deleteAddress: (id: string) =>
    request('/customers/me/addresses/' + encodeURIComponent(id), { method: 'DELETE' }, true),
  async updateProfile(fullName: string, email?: string) {
    const updating = token
    const profile = await request<CustomerDto>(
      '/customers/me',
      json('PATCH', { fullName, email }),
      true,
    )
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
      provinceCode: input.provinceCode,
      districtCode: input.districtCode,
      wardCode: input.wardCode,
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
    return products
      .filter((product) => product.status === 'active')
      .map((product) => {
        const id = String(product.productId)
        const imageUrls = product.images.flatMap(({ imageUrl }) => (imageUrl ? [imageUrl] : []))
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
            return [
              {
                id: String(variant.variantId),
                productId: id,
                sku: variant.sku ?? '',
                size: variant.size ?? '',
                color: variant.color ?? '',
                hex: variant.hexCode ?? '',
                imageUrl: imageUrls[0] ?? '',
                price,
                onHand: variant.quantityOnHand ?? 0,
                reserved: variant.quantityReserved ?? 0,
                active: true,
              },
            ]
          }),
        }
      })
  },
}

export type CustomerPage = {
  items: { userId: number; fullName: string; phone: string; status: string; createdAt: string }[]
  page: number
  pageSize: number
  totalCount: number
}
export type ProductDetail = ProductDto & {
  compareAtPrice?: number | null
  discountPercent?: number | null
  materialGroup?: { id: number; name: string; slug: string } | null
  careInstructions?: string
  description: string | null
  material: string | null
  totalAvailableQuantity: number
  sizeChart: {
    name: string
    items: {
      sizeLabel: string
      heightMinCm?: number | null
      heightMaxCm?: number | null
      weightMinKg?: number | null
      weightMaxKg?: number | null
      chestCm: number
      waistCm: number
      hipCm: number
      lengthCm: number
      notes: string
    }[]
  } | null
}
export type ApiCart = {
  selectedSubtotal: number
  selectedQuantity: number
  items: {
    variantId: number
    selected: boolean
    priceChanged: boolean
    productId: number
    productName: string
    imageUrl: string | null
    size: string
    color: string
    unitPrice: number | null
    quantity: number
    availableQuantity: number
    lineTotal: number
    isPurchasable: boolean
  }[]
  totalQuantity: number
  subtotal: number
}
export type ApiReview = {
  reviewId: number
  productId: number
  reviewerName?: string
  imageUrl?: string | null
  productName?: string
  rating: number
  comment: string
  createdAt: string
  status?: string
}
export type ReviewPage = {
  items: ApiReview[]
  page: number
  pageSize: number
  totalCount: number
  averageRating: number
  reviewCount?: number
  ratingCounts?: Record<number, number>
  withCommentCount?: number
}

export class ApiError extends ServiceError {
  details: { lockedFields?: string[]; conflictingCampaignId?: number }
  constructor(
    details: { lockedFields?: string[]; conflictingCampaignId?: number },
    code: string,
    message: string,
    field?: string,
  ) {
    super(code, message, field)
    this.details = details
  }
}
const couponMessages: Record<string, string> = {
  COUPON_INVALID: 'Mã không hợp lệ hoặc không dành cho tài khoản này.',
  COUPON_NOT_STARTED: 'Mã chưa đến thời gian sử dụng.',
  COUPON_EXPIRED: 'Mã đã hết hạn.',
  COUPON_LIMIT: 'Mã đã hết lượt sử dụng.',
  COUPON_USED: 'Bạn đã dùng mã này.',
  COUPON_MIN: 'Đơn hàng chưa đạt giá trị tối thiểu.',
  COUPON_NOT_ELIGIBLE: 'Giỏ hàng không thuộc phạm vi áp dụng.',
  COUPON_FREE_SHIPPING: 'Đơn này đã được miễn phí vận chuyển, bạn nên giữ mã cho lần sau.',
}
export const couponMessage = (code?: string | null) => (code ? (couponMessages[code] ?? code) : '')
export async function downloadCsv(path: string) {
  const blob = await request<Blob>(path, {}, true, 'blob')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = blobNames.get(blob) ?? 'themis-report.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
