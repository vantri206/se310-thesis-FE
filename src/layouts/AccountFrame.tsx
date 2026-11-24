import '../components/customer.css'
import { NavLink, Navigate } from 'react-router-dom'
import { dataSource } from '../api'
import { useApiSession } from '../useApiSession'
import * as svc from '../services'
import { Breadcrumb } from '../components/Breadcrumb'

export function AccountFrame({ title, children }: { title: string; children: React.ReactNode }) {
  svc.useDemoState()
  const apiSession = useApiSession()
  const api = dataSource === 'api'
  if (!(api ? apiSession.user : svc.currentUser())) return <Navigate to="/login" replace />
  return (
    <div className="container page customer-account">
      <Breadcrumb title={title} />
      <div className="page-heading">
        <div>
          <p className="eyebrow">TÀI KHOẢN CỦA TÔI</p>
          <h1>{title}</h1>
        </div>
      </div>
      <div className="account-layout">
        <nav className="account-nav" aria-label="Tài khoản của tôi">
          <div className="account-user-heading">
            <span aria-hidden="true">
              {(api ? apiSession.user : svc.currentUser())?.fullName?.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <small>Xin chào,</small>
              <strong>{(api ? apiSession.user : svc.currentUser())?.fullName}</strong>
            </div>
          </div>
          <NavLink to="/account/profile">Hồ sơ</NavLink>
          <NavLink to="/account/addresses">Địa chỉ</NavLink>
          <NavLink to="/account/orders">Đơn hàng</NavLink>
          <NavLink to="/account/returns">Trả hàng</NavLink>
          <NavLink to="/account/reviews">Đánh giá</NavLink>
          {api && (
            <>
              <NavLink to="/account/vouchers">Ví voucher</NavLink>
              <NavLink to="/account/notifications">Thông báo</NavLink>
              <NavLink to="/account/actions">Hủy / Trả hàng</NavLink>
              <NavLink to="/account/password">Đổi mật khẩu</NavLink>
            </>
          )}
        </nav>
        <div className="account-content">{children}</div>
      </div>
    </div>
  )
}
