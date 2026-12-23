import { NotificationBell } from '../features/customer/Benefits'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { demoPolicy, money } from '../domain'
import { categories as demoCategories } from '../seed'
import { useApiResource } from '../useApiResource'
import { dataSource, isBackofficeRole, type ApiCart } from '../api'
import { useApiSession } from '../useApiSession'
import * as svc from '../services'
import { useGuestCart } from '../guestCart'
import { ChatWidget } from '../features/chat/ChatWidget'
import type { CatalogCategory } from '../customerTypes'

type MenuCategory = {
  id: string
  name: string
  group: 'clothing' | 'accessory'
  gender: 'male' | 'female' | 'unisex'
  imageUrl?: string | null
}
type MenuTab = 'clothing' | 'accessory'

const menuTabs: {
  key: MenuTab
  label: string
  fallbackHref: string
  matches: (c: MenuCategory) => boolean
}[] = [
  {
    key: 'clothing',
    label: 'Áo & Quần',
    fallbackHref: '/products',
    matches: (c) => c.group === 'clothing',
  },
  {
    key: 'accessory',
    label: 'Phụ kiện',
    fallbackHref: '/products?q=phụ+kiện',
    matches: (c) => c.group === 'accessory',
  },
]

export function Layout({ children }: { children: React.ReactNode }) {
  svc.useDemoState()
  const apiSession = useApiSession()
  const api = dataSource === 'api'
  const [menu, setMenu] = useState(false)
  const guest = useGuestCart()
  const policies = useApiResource<
    typeof demoPolicy & { store?: { address?: string | null; phone?: string | null } }
  >('/storefront/policies', false, api)
  const policy = policies.data ?? demoPolicy
  const contact = policies.data?.store
  const cart = useApiResource<ApiCart>('/cart', true, api && apiSession.user?.role === 'customer')
  const categoryResource = useApiResource<CatalogCategory[]>('/categories', false, api)
  const categories: MenuCategory[] = api
    ? (categoryResource.data ?? [])
        .filter((item) => item.productCount > 0)
        .map((item) => ({
          id: String(item.categoryId),
          name: item.name,
          group: item.group ?? 'clothing',
          gender: item.gender ?? 'unisex',
          imageUrl: item.imageUrl,
        }))
    : demoCategories.map((item, index) => ({
        ...item,
        group: 'clothing' as const,
        gender: 'male' as const,
        imageUrl: `/images/products/P${String(index * 4 + 1).padStart(2, '0')}-1.jpg`,
      }))
  const [openGroup, setOpenGroup] = useState<MenuTab | null>(null)
  const closeMenus = () => {
    setOpenGroup(null)
    setMenu(false)
  }
  const navigate = useNavigate()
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
        <span>Ưu đãi cuối năm đến 70% · Miễn phí vận chuyển đơn từ 500.000đ · Đổi trả trong 7 ngày</span>
      </div>
      <header
        className="header"
        onPointerLeave={(e) => e.pointerType === 'mouse' && setOpenGroup(null)}
      >
        <div className="container header-inner">
          <Link className="brand" to="/" onClick={closeMenus}>
            THEMIS
            <small>FASHION STUDIO</small>
          </Link>
          <nav
            className={menu ? 'nav open' : 'nav'}
            aria-label="Danh mục sản phẩm"
            onKeyDown={(e) => {
              if (e.key !== 'Escape' || !openGroup) return
              const trigger = document.getElementById('menu-trigger-' + openGroup)
              setOpenGroup(null)
              trigger?.focus()
            }}
          >
            <Link to="/products" onClick={closeMenus}>
              Tất cả
            </Link>
            {menuTabs.map((group) => {
              const items = categories.filter(group.matches)
              if (items.length === 0) {
                return (
                  <Link key={group.key} to={group.fallbackHref} onClick={closeMenus}>
                    {group.label}
                  </Link>
                )
              }
              const open = openGroup === group.key
              return (
                <div
                  key={group.key}
                  className={open ? 'mega open' : 'mega'}
                  // Hover opens the panel for mouse users only; touch relies on the button tap.
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setOpenGroup(group.key)}
                >
                  <button
                    id={'menu-trigger-' + group.key}
                    type="button"
                    aria-expanded={open}
                    aria-controls={'menu-panel-' + group.key}
                    onClick={(e) =>
                      // A mouse click lands after hover already opened the panel: keep it open.
                      setOpenGroup(
                        (e.nativeEvent as PointerEvent).pointerType === 'mouse' || !open
                          ? group.key
                          : null,
                      )
                    }
                  >
                    {group.label}
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                  <div className="mega-panel" id={'menu-panel-' + group.key} hidden={!open}>
                    <ul className="mega-grid">
                      {items.map((c) => (
                        <li key={c.id}>
                          <Link to={`/products?category=${c.id}`} onClick={closeMenus}>
                            <span className="mega-photo">
                              {c.imageUrl && <img src={c.imageUrl} alt="" loading="lazy" />}
                            </span>
                            {c.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )
            })}
            <Link to="/products?sort=newest" onClick={closeMenus}>
              Hàng mới
            </Link>
            <Link className="nav-sale" to={api ? '/sale' : '/products'} onClick={closeMenus}>
              Sale cuối năm
            </Link>
          </nav>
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
              placeholder="Tìm áo phao, blazer, quần..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button aria-label="Tìm kiếm">
              <Search size={17} />
            </button>
          </form>
          <div className="header-actions">
            <NotificationBell />
            <button
              className="mobile-search-toggle"
              aria-label="Mở tìm kiếm"
              onClick={() => setMobileSearch(!mobileSearch)}
            >
              <Search size={20} />
            </button>
            <Link
              aria-label="Tài khoản"
              title={user ? user.fullName : 'Đăng nhập'}
              to={user ? '/account/profile' : '/login'}
            >
              <UserRound size={20} />
              <span>{user ? user.fullName : 'Tài khoản'}</span>
            </Link>
            <Link aria-label="Giỏ hàng" className="cart-link" to="/cart">
              <ShoppingBag size={20} />
              <span>Giỏ hàng</span>
              <b>{cartCount}</b>
            </Link>
            <button className="menu-toggle" aria-label="Mở menu" onClick={() => setMenu(!menu)}>
              {menu ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>
      {api && isBackofficeRole(apiSession.user?.role) && (
        <div className="container">
          <Link to={apiSession.user?.role === 'admin' ? '/admin' : '/admin/orders'}>
            {apiSession.user?.role === 'admin' ? 'Trang quản trị' : 'Trang vận hành'}
          </Link>
        </div>
      )}
      <main>{children}</main>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <strong>Themis Fashion Studio</strong>
            <p>Những thiết kế dễ mặc, tinh gọn và phù hợp với nhịp sống mỗi ngày.</p>
            {contact?.address && <p>{contact.address}</p>}
            {contact?.phone && (
              <a href={'tel:' + contact.phone.replace(/[^\d+]/g, '')}>{contact.phone}</a>
            )}
          </div>
          <div>
            <h4>Khám phá</h4>
            <Link to="/products">Tất cả sản phẩm</Link>
            <Link to="/account/orders">Đơn hàng của tôi</Link>
          </div>
          <div>
            <h4>Hỗ trợ khách hàng</h4>
            <p>
              Miễn phí vận chuyển từ {money(policy.freeShippingThreshold)}.<br />
              Yêu cầu đổi trả trong {policy.returnWindowDays} ngày sau khi nhận hàng.
            </p>
            <Link to="/policies/returns">Chính sách đổi trả</Link>
          </div>
        </div>
      </footer>
      {api && <ChatWidget />}
    </>
  )
}
