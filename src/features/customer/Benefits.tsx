import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { httpApi, dataSource } from '../../api'
import { useApiSession } from '../../useApiSession'
import { useApiResource } from '../../useApiResource'
import { AccountFrame } from '../../layouts/AccountFrame'
import { Notice, Empty } from '../../components/feedback'
import { dateTime } from '../../domain'
import { errorText } from '../../lib/errorText'
import { label } from '../../lib/labels'
import type { ApiPage, NotificationItem, PublicCoupon, Voucher } from '../../customerTypes'

export function NotificationBell() {
  const session = useApiSession()
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (dataSource !== 'api' || session.user?.role !== 'customer') return
    const controller = new AbortController()
    const refresh = () =>
      httpApi
        .request<{ unreadCount: number }>(
          '/customers/me/notifications/unread-count',
          { signal: controller.signal },
          true,
        )
        .then((value) => {
          if (!controller.signal.aborted) setCount(value.unreadCount)
        })
        .catch(() => {})
    void refresh()
    const timer = setInterval(() => void refresh(), 30000)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [session.user?.id, session.user?.role])
  return dataSource === 'api' && session.user?.role === 'customer' ? (
    <Link to="/account/notifications" aria-label="Thông báo">
      <Bell size={20} />
      {count > 0 && <b>{count}</b>}
    </Link>
  ) : null
}

export function Notifications() {
  const [page, setPage] = useState(1)
  const resource = useApiResource<ApiPage<NotificationItem>>(
    '/customers/me/notifications?page=' + page + '&pageSize=20',
    true,
  )
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const mark = async (id?: number) => {
    if (pending) return
    setPending(true)
    setError('')
    try {
      await httpApi.request(
        '/customers/me/notifications/' + (id ? id + '/read' : 'read-all'),
        { method: 'POST' },
        true,
      )
      resource.reload()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setPending(false)
    }
  }
  return (
    <AccountFrame title="Thông báo">
      <button className="button outline" disabled={pending} onClick={() => void mark()}>
        Đánh dấu tất cả đã đọc
      </button>
      <Notice text={resource.error ?? error} />
      {resource.error && <button onClick={resource.reload}>Thử lại</button>}
      {!resource.data && !resource.error && <p role="status">Đang tải thông báo…</p>}
      {resource.data?.items.length === 0 && <Empty title="Chưa có thông báo" />}
      {resource.data?.items.map((item) => (
        <article className="panel" key={item.notificationId}>
          <strong>{item.title}</strong>
          {!item.isRead && <span className="mini-badge">Mới</span>}
          <p>{item.body}</p>
          <small>{dateTime(item.createdAt)}</small>
          <div className="button-row">
            {!item.isRead && (
              <button
                className="text-link"
                disabled={pending}
                onClick={() => void mark(item.notificationId)}
              >
                Đánh dấu đã đọc
              </button>
            )}
            {item.type === 'voucher_issued' && <Link to="/account/vouchers">Xem ví voucher</Link>}
          </div>
        </article>
      ))}
      {resource.data && (
        <div className="button-row">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Trang trước
          </button>
          <span>Trang {page}</span>
          <button
            disabled={page * 20 >= resource.data.totalCount}
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </button>
        </div>
      )}
    </AccountFrame>
  )
}

export function VoucherWallet() {
  const [status, setStatus] = useState('available')
  const resource = useApiResource<Voucher[]>('/customers/me/vouchers?status=' + status, true)
  return (
    <AccountFrame title="Ví voucher">
      <div className="button-row">
        {['available', 'used', 'expired'].map((value) => (
          <button
            key={value}
            className={'button ' + (status === value ? 'primary' : 'outline')}
            onClick={() => setStatus(value)}
          >
            {label(value)}
          </button>
        ))}
      </div>
      <Notice text={resource.error ?? ''} />
      {resource.error && <button onClick={resource.reload}>Thử lại</button>}
      {!resource.data && !resource.error && <p role="status">Đang tải voucher…</p>}
      {resource.data?.length === 0 && <Empty title="Chưa có voucher" />}
      {resource.data?.map((item) => (
        <article className="panel" key={item.userCouponId}>
          <h2>{item.coupon.code}</h2>
          <p>{item.coupon.summary}</p>
          <p>Hạn dùng {dateTime(item.expiresAt)}</p>
          {status === 'available' && (
            <Link to="/checkout" className="button outline">
              Sử dụng
            </Link>
          )}
        </article>
      ))}
    </AccountFrame>
  )
}

export function PublicCoupons() {
  const resource = useApiResource<PublicCoupon[]>('/coupons')
  if (resource.error) return <Notice text={resource.error} />
  if (!resource.data?.length) return null
  return (
    <section className="panel">
      <h2>Ưu đãi đang có</h2>
      <div className="form-grid">
        {resource.data.map((item) => (
          <div key={item.coupon.couponId}>
            <strong>{item.coupon.code}</strong>
            <p>{item.coupon.summary}</p>
            <small>Hết hạn {dateTime(item.expiresAt)}</small>
          </div>
        ))}
      </div>
    </section>
  )
}
