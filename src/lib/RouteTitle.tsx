import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const shop = 'Themis Fashion Studio'
/** The first matching rule wins, so longer paths come before their parents. */
const titles: [RegExp, string][] = [
  [/^\/admin/, 'Quản trị'],
  [/^\/products/, 'Sản phẩm'],
  [/^\/sale/, 'Đang giảm giá'],
  [/^\/cart/, 'Giỏ hàng'],
  [/^\/checkout/, 'Thanh toán'],
  [/^\/login/, 'Đăng nhập'],
  [/^\/register/, 'Tạo tài khoản'],
  [/^\/policies\/returns/, 'Chính sách đổi trả'],
  [/^\/account\/profile/, 'Hồ sơ'],
  [/^\/account\/addresses/, 'Địa chỉ'],
  [/^\/account\/(orders\/)?actions/, 'Hủy / Trả hàng'],
  [/^\/account\/orders\/[^/]+/, 'Chi tiết đơn hàng'],
  [/^\/account\/orders/, 'Đơn hàng của tôi'],
  [/^\/account\/returns/, 'Trả hàng'],
  [/^\/account\/reviews/, 'Đánh giá của tôi'],
  [/^\/account\/notifications/, 'Thông báo'],
  [/^\/account\/vouchers/, 'Ví voucher'],
  [/^\/account\/password/, 'Đổi mật khẩu'],
]

/**
 * Gives every page its own tab title. Product and category pages replace it with their name.
 * Rendered before the routes, so its effect runs first when both change together.
 */
export function RouteTitle() {
  const { pathname, search } = useLocation()
  // Leaving a category for all products keeps the path, so the category is part of the key.
  const category = pathname === '/products' ? new URLSearchParams(search).get('category') : null
  useEffect(() => {
    const title = titles.find(([pattern]) => pattern.test(pathname))?.[1]
    document.title = title ? `${title} | ${shop}` : shop
  }, [pathname, category])
  return null
}
