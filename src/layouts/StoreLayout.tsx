import { NotificationBell } from '../features/customer/Benefits'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { demoPolicy, money } from '../domain'
import { categories as demoCategories } from '../seed'
import { useApiResource } from '../useApiResource'
import { dataSource, type ApiCart } from '../api'
import { useApiSession } from '../useApiSession'
import * as svc from '../services'
import { useGuestCart } from '../guestCart'

export function Layout({ children }: { children: React.ReactNode }) {
  svc.useDemoState()
  const apiSession = useApiSession()
  const api = dataSource === 'api'
  const guest = useGuestCart()
  const policies = useApiResource<typeof demoPolicy>('/storefront/policies', false, api)
  const policy = policies.data ?? demoPolicy
  const cart = useApiResource<ApiCart>('/cart', true, api && apiSession.user?.role === 'customer')
  const categoryResource = useApiResource<{ categoryId: number; name: string; slug: string }[]>(
    '/categories',
    false,
    api,
  )
  const categories = api
    ? (categoryResource.data ?? []).map((item) => ({
        id: String(item.categoryId),
        name: item.name,
      }))
    : demoCategories
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState('')
  const [mobileSearch, setMobileSearch] = useState(false)
  const user = api ? apiSession.user : svc.currentUser()
  const cartCount = api
    ? apiSession.user
      ? (cart.data?.totalQuantity ?? 0)
      : guest.reduce((sum, i) => sum + i.quantity, 0)
    : svc.getCart().items.reduce((n, x) => n + x.quantity, 0)
  return (
    <>
      <div className="announcement-bar">
        <span>Miễn phí vận chuyển cho đơn từ {money(policy.freeShippingThreshold)}</span>
        <span>Đổi trả trong {policy.returnWindowDays} ngày</span>
      </div>
      <header className="header">
        <div className="container header-inner">
          <Link className="brand" to="/">
            THEMIS
            <small>FASHION STUDIO</small>
          </Link>
          <form
            className={mobileSearch ? 'header-search mobile-open' : 'header-search'}
            onSubmit={(e) => {
              e.preventDefault()
              navigate(`/products?q=${encodeURIComponent(search)}`)
              setMobileSearch(false)
            }}
          >
            <input
              aria-label="Tìm sản phẩm"
              placeholder="Bạn đang tìm gì?"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button aria-label="Tìm kiếm">
              <Search size={19} />
            </button>
          </form>
          <div className="header-actions">
            <NotificationBell />
            <button
              className="mobile-search-toggle"
              aria-label="Mở tìm kiếm"
              onClick={() => setMobileSearch(!mobileSearch)}
            >
              <Search />
            </button>
            <Link
              aria-label="Tài khoản"
              title={user ? user.fullName : 'Đăng nhập'}
              to={user ? '/account/profile' : '/login'}
            >
              <UserRound />
              <span>{user ? user.fullName : 'Tài khoản'}</span>
            </Link>
            <Link aria-label="Giỏ hàng" className="cart-link" to="/cart">
              <ShoppingBag />
              <span>Giỏ hàng</span>
              <b>{cartCount}</b>
            </Link>
            <button className="menu-toggle" aria-label="Mở menu" onClick={() => setMenu(!menu)}>
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        <nav className={menu ? 'nav open' : 'nav'} aria-label="Danh mục sản phẩm">
          <Link to="/products" onClick={() => setMenu(false)}>
            TẤT CẢ
          </Link>
          {categories.map((c) => (
            <Link key={c.id} to={`/products?category=${c.id}`} onClick={() => setMenu(false)}>
              {c.name.toLocaleUpperCase('vi')}
            </Link>
          ))}
        </nav>
      </header>
      {api && apiSession.user?.role === 'admin' && (
        <div className="container">
          <Link to="/admin">Trang quản trị</Link>
        </div>
      )}
      <main>{children}</main>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <strong>Themis Fashion Studio</strong>
            <p>Những thiết kế dễ mặc, tinh gọn và phù hợp với nhịp sống mỗi ngày.</p>
          </div>
          <div>
            <h4>Khám phá</h4>
            <Link to="/products">Tất cả sản phẩm</Link>
            <Link to="/account/orders">Đơn hàng của tôi</Link>
          </div>
          <div>
            <h4>Hỗ trợ khách hàng</h4>
            <p>
              Miễn phí vận chuyển từ {money(demoPolicy.freeShippingThreshold)}.<br />
              Yêu cầu đổi trả trong {demoPolicy.returnWindowDays} ngày sau khi nhận hàng.
            </p>
            <Link to="/policies/returns">Chính sách đổi trả</Link>
          </div>
        </div>
      </footer>
    </>
  )
}
