import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { dataSource, httpApi, isBackofficeRole, restoreSession } from '../../api'
import { useApiSession } from '../../useApiSession'
import { Notice } from '../../components/feedback'
import './admin.css'
import { useEffect, useState } from 'react'
import { AdminFeedbackContext } from './adminContext'
import {
  PanelLeftClose,
  PanelLeftOpen,
  LayoutDashboard,
  Package,
  FolderTree,
  Palette,
  Ruler,
  Warehouse,
  ShoppingBag,
  RotateCcw,
  Users,
  MessageSquare,
  Megaphone,
  ChartColumn,
  ShieldPlus,
  Store,
  LogOut,
  Layers,
  Tags,
  Truck,
  ClipboardList,
  KeyRound,
  type LucideIcon,
} from 'lucide-react'
import { Modal } from '../../components/Modal'

const links = [
  ['', 'Tổng quan'],
  ['products', 'Sản phẩm'],
  ['categories', 'Danh mục'],
  ['attributes', 'Size và màu'],
  ['materials', 'Chất liệu'],
  ['occasions', 'Công dụng'],
  ['size-charts', 'Bảng size'],
  ['inventory', 'Tồn kho'],
  ['suppliers', 'Nhà cung cấp'],
  ['goods-receipts', 'Phiếu nhập kho'],
  ['orders', 'Đơn hàng'],
  ['returns', 'Trả hàng'],
  ['customers', 'Khách hàng'],
  ['reviews', 'Đánh giá'],
  ['campaigns', 'Voucher'],
  ['reports', 'Báo cáo'],
  ['admins', 'Nhân sự & quản trị'],
  ['password', 'Đổi mật khẩu'],
]
const staffPaths = new Set(['orders', 'returns', 'reviews', 'customers', 'inventory', 'password'])

export function AdminOnly({
  children,
  redirectIndex = false,
}: {
  children: React.ReactNode
  redirectIndex?: boolean
}) {
  const session = useApiSession()
  if (session.user?.role === 'admin') return <>{children}</>
  if (redirectIndex && session.user?.role === 'staff') {
    return <Navigate to="/admin/orders" replace />
  }
  return (
    <section className="panel">
      <h1>Không có quyền truy cập</h1>
      <p>Không có quyền truy cập (chỉ dành cho Quản trị viên).</p>
      <Link className="button outline" to="/admin/orders">
        Về đơn hàng
      </Link>
    </section>
  )
}
export function AdminDashboard() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 8000)
    return () => clearTimeout(timer)
  }, [notice])
  const session = useApiSession()
  const location = useLocation()
  if (dataSource !== 'api')
    return (
      <div className="container page">
        <h1>Quản trị</h1>
        <p>Bật chế độ API để dùng trang quản trị.</p>
      </div>
    )
  if (session.loading)
    return (
      <p className="container page" role="status">
        Đang kiểm tra phiên…
      </p>
    )
  if (session.error)
    return (
      <div className="container page">
        <Notice text={session.error} />
        <button onClick={() => void restoreSession()}>Thử lại</button>
        <button onClick={httpApi.logout}>Đăng xuất</button>
      </div>
    )
  if (!session.user)
    return (
      <Navigate
        to={'/login?returnTo=' + encodeURIComponent(location.pathname + location.search)}
        replace
      />
    )
  if (!isBackofficeRole(session.user.role))
    return (
      <div className="container page">
        <h1>Không có quyền truy cập</h1>
        <Link to="/account/profile">Về tài khoản</Link>
      </div>
    )
  const isAdmin = session.user.role === 'admin'
  const visibleLinks = isAdmin ? links : links.filter(([path]) => staffPaths.has(path))
  const current =
    visibleLinks.find(([path]) => path && location.pathname.split('/')[2] === path)?.[1] ??
    (isAdmin ? 'Tổng quan' : 'Đơn hàng')
  const icons: Record<string, LucideIcon> = {
    '': LayoutDashboard,
    products: Package,
    categories: FolderTree,
    attributes: Palette,
    materials: Layers,
    occasions: Tags,
    'size-charts': Ruler,
    inventory: Warehouse,
    suppliers: Truck,
    'goods-receipts': ClipboardList,
    orders: ShoppingBag,
    returns: RotateCcw,
    customers: Users,
    reviews: MessageSquare,
    campaigns: Megaphone,
    reports: ChartColumn,
    admins: ShieldPlus,
    password: KeyRound,
  }
  const navigation = (
    <>
      <Link className="brand" to={isAdmin ? '/admin' : '/admin/orders'}>
        THEMIS<small>{isAdmin ? 'QUẢN TRỊ' : 'VẬN HÀNH'}</small>
      </Link>
      <nav aria-label="Quản trị">
        {visibleLinks.map(([path, title]) => {
          const Icon = icons[path]
          return (
            <NavLink
              key={path}
              end={!path}
              title={title}
              onClick={() => setMobileOpen(false)}
              to={'/admin' + (path ? '/' + path : '')}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{title}</span>
            </NavLink>
          )
        })}
      </nav>
      <div className="admin-sidebar-footer">
        <span className="admin-user">
          {session.user.fullName}
          <small>{isAdmin ? 'Quản trị viên' : 'Nhân viên vận hành'}</small>
        </span>
        <Link to="/products" title="Xem cửa hàng">
          <Store size={18} />
          <span>Xem cửa hàng</span>
        </Link>
        <button onClick={httpApi.logout} title="Đăng xuất">
          <LogOut size={18} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </>
  )
  return (
    <AdminFeedbackContext.Provider value={(message) => setNotice(message)}>
      <div className={'admin-shell' + (collapsed ? ' is-collapsed' : '')}>
        <a className="admin-skip" href="#admin-main">
          Đến nội dung chính
        </a>
        <aside className="admin-sidebar">{navigation}</aside>
        <div className="admin-workspace">
          <header className="admin-header">
            <button
              className="admin-desktop-toggle"
              aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            </button>
            <button
              className="admin-mobile-toggle"
              aria-label="Mở menu quản trị"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <PanelLeftOpen size={20} />
            </button>
            <nav aria-label="Đường dẫn" className="admin-breadcrumb">
              <Link to={isAdmin ? '/admin' : '/admin/orders'}>
                {isAdmin ? 'Quản trị' : 'Vận hành'}
              </Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{current}</span>
            </nav>
            <span className="admin-header-user">{session.user.fullName}</span>
          </header>
          <main id="admin-main" className="admin-content" key={location.pathname} tabIndex={-1}>
            <Outlet />
          </main>
          {notice && (
            <div className="admin-toast" role="status">
              {notice}
              <button aria-label="Đóng thông báo" onClick={() => setNotice('')}>
                ×
              </button>
            </div>
          )}
        </div>
        {mobileOpen && (
          <Modal
            title="Điều hướng quản trị"
            className="admin-navigation-modal"
            onDismiss={() => setMobileOpen(false)}
          >
            <div className="admin-mobile-nav">{navigation}</div>
          </Modal>
        )}
      </div>
    </AdminFeedbackContext.Provider>
  )
}
