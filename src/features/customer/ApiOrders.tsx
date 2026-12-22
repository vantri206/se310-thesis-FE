import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Package, Truck, MapPin, CreditCard, CalendarDays, ChevronRight } from 'lucide-react'
import { useApiResource } from '../../useApiResource'
import { httpApi } from '../../api'
import { AccountFrame } from '../../layouts/AccountFrame'
import { Empty, Notice } from '../../components/feedback'
import { Modal } from '../../components/Modal'
import {
  CustomerPager,
  CustomerResource,
  CustomerStatus,
  ProductSnapshot,
  type ProductSnapshotData,
} from '../../components/CustomerUI'
import { dateTime, money } from '../../domain'
import { errorText } from '../../lib/errorText'
import { label } from '../../lib/labels'
import type { ApiPage } from '../../customerTypes'

type OrderItem = ProductSnapshotData & {
  orderItemId: number
  reviewable: boolean
  discountAmount: number
}
type Order = {
  orderCode: string
  status: string
  placedAt: string
  totalAmount: number
  itemCount: number
  canCancel: boolean
  canReturn?: boolean
  returnDeadline?: string | null
  deliveredAt?: string | null
  recipientName: string
  recipientPhone: string
  addressLine: string
  ward: string
  district: string
  province: string
  paymentMethod: string
  paymentStatus: string
  subtotal: number
  discountAmount: number
  shippingFee: number
  items: OrderItem[]
  preview: ProductSnapshotData[]
  timeline: { status: string; note: string; at: string }[]
  carrier?: string
  trackingCode?: string
  customerNote?: string
  cancelReason?: string
  couponCode?: string
  bankTransfer?: {
    bankName: string
    accountNumber: string
    accountName: string
    transferContent: string
    amount: number
  }
}
const orderTabs = [
  ['all', 'Tất cả'],
  ['active', 'Đang xử lý'],
  ['shipping', 'Đang giao'],
  ['delivered', 'Đã giao'],
  ['cancelled', 'Đã hủy'],
  ['delivery_failed', 'Giao thất bại'],
]
function OrderCard({ order, actionable = false }: { order: Order; actionable?: boolean }) {
  const to = '/account/orders/' + encodeURIComponent(order.orderCode)
  return (
    <article className="customer-order-card">
      <header>
        <div className="customer-order-code">
          <Package size={18} />
          <Link to={to}>{order.orderCode}</Link>
          <small>{dateTime(order.placedAt)}</small>
        </div>
        <CustomerStatus value={order.status} />
      </header>
      <div className="customer-order-products">
        {order.preview?.slice(0, 1).map((item, index) => (
          <ProductSnapshot key={index} item={item} />
        ))}
        {order.preview?.length > 1 && (
          <Link className="customer-inline-action" to={to}>
            Xem thêm {order.preview.length - 1} mặt hàng
          </Link>
        )}
      </div>
      <footer>
        <div className="customer-order-payment">
          {order.paymentMethod && (
            <span>
              <CreditCard size={14} />
              {label(order.paymentMethod)}
            </span>
          )}
          {order.paymentStatus && <span>{label(order.paymentStatus)}</span>}
        </div>
        <p className="customer-order-total">
          Thành tiền <strong>{money(order.totalAmount)}</strong>
        </p>
        <div className="customer-order-actions">
          <Link className="button outline" to={to}>
            Xem chi tiết
            <ChevronRight size={15} />
          </Link>
          {order.status === 'delivered' && !actionable && (
            <Link className="button primary" to="/account/reviews">
              Đánh giá sản phẩm
            </Link>
          )}
          {order.canCancel && (
            <Link className="button outline" to={to + '?action=cancel'}>
              Hủy đơn hàng
            </Link>
          )}
          {order.canReturn && (
            <Link
              className="button primary"
              to={'/account/returns/new?orderCode=' + encodeURIComponent(order.orderCode)}
            >
              Yêu cầu trả hàng
            </Link>
          )}
        </div>
        {order.returnDeadline && (
          <small className="customer-order-deadline">
            Hạn gửi trả: {dateTime(order.returnDeadline)}
          </small>
        )}
      </footer>
    </article>
  )
}
export function ApiOrders() {
  const [status, setStatus] = useState('all'),
    [query, setQuery] = useState(''),
    [page, setPage] = useState(1),
    [error, setError] = useState('')
  const r = useApiResource<ApiPage<Order>>(
    '/customers/me/orders?status=' + status + '&' + query + '&page=' + page,
    true,
  )
  const counts = useApiResource<Record<string, number>>('/customers/me/orders/counts', true)
  return (
    <AccountFrame title="Đơn hàng của tôi">
      <p className="customer-page-description">
        Theo dõi sản phẩm, thanh toán và tiến trình giao hàng trong từng đơn của bạn.
      </p>
      <div
        className="customer-tabs order-status-tabs"
        role="group"
        aria-label="Lọc trạng thái đơn hàng"
      >
        {orderTabs.map(([value, title]) => (
          <button
            key={value}
            aria-pressed={status === value}
            onClick={() => {
              setStatus(value)
              setPage(1)
            }}
          >
            {title}
            {counts.data && (
              <span>{counts.data[value === 'delivery_failed' ? 'deliveryFailed' : value]}</span>
            )}
          </button>
        ))}
      </div>
      <form
        className="customer-filter-form"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          if (
            String(data.get('from')) &&
            String(data.get('to')) &&
            String(data.get('from')) > String(data.get('to'))
          ) {
            setError('Ngày kết thúc phải từ ngày bắt đầu trở đi.')
            return
          }
          setError('')
          setPage(1)
          setQuery(
            new URLSearchParams(
              [...data.entries()].map(([key, value]) => [key, String(value)]),
            ).toString(),
          )
        }}
      >
        <label>
          Tìm mã đơn
          <input name="q" placeholder="Ví dụ: THM-1041" />
        </label>
        <label>
          Từ ngày
          <input type="date" name="from" />
        </label>
        <label>
          Đến ngày
          <input type="date" name="to" />
        </label>
        <div>
          <button className="button primary">Tìm kiếm</button>
          <button
            className="button outline"
            type="button"
            onClick={(event) => {
              event.currentTarget.form?.reset()
              setQuery('')
              setPage(1)
              setError('')
            }}
          >
            Đặt lại
          </button>
        </div>
      </form>
      <Notice text={error} />
      <CustomerResource loading={!r.data && !r.error} error={r.error} reload={r.reload} />
      {r.data?.items.length === 0 && (
        <Empty title="Chưa có đơn hàng phù hợp" to="/products" cta="Khám phá sản phẩm" />
      )}
      {r.data?.items.map((order) => (
        <OrderCard key={order.orderCode} order={order} />
      ))}
      {r.data && (
        <CustomerPager
          page={page}
          total={r.data.totalCount}
          pageSize={r.data.pageSize}
          onChange={setPage}
        />
      )}
    </AccountFrame>
  )
}
export function ApiOrderDetail() {
  const { orderCode = '' } = useParams()
  const [params] = useSearchParams()
  const r = useApiResource<Order>('/customers/me/orders/' + encodeURIComponent(orderCode), true)
  const [error, setError] = useState(''),
    [pending, setPending] = useState(false),
    [cancelOpen, setCancelOpen] = useState(params.get('action') === 'cancel')
  const o = r.data
  return (
    <AccountFrame title={'Đơn hàng ' + orderCode}>
      <Link className="customer-back-link" to="/account/orders">
        ← Tất cả đơn hàng
      </Link>
      <CustomerResource error={r.error} loading={!o && !r.error} reload={r.reload} />
      {o && (
        <>
          <section className="customer-surface order-detail-summary">
            <div>
              <CustomerStatus value={o.status} />
              <p>
                <CalendarDays size={15} />
                Đặt lúc {dateTime(o.placedAt)}
              </p>
              {o.deliveredAt && (
                <p>
                  <Truck size={15} />
                  Đã nhận {dateTime(o.deliveredAt)}
                </p>
              )}
            </div>
            <div className="customer-order-actions">
              {o.canCancel && (
                <button className="button outline" onClick={() => setCancelOpen(true)}>
                  Hủy đơn hàng
                </button>
              )}
              {o.canReturn && (
                <Link
                  className="button primary"
                  to={'/account/returns/new?orderCode=' + encodeURIComponent(o.orderCode)}
                >
                  Yêu cầu trả hàng
                </Link>
              )}
            </div>
            {o.returnDeadline && o.canReturn && (
              <p>Hạn gửi yêu cầu trả hàng: {dateTime(o.returnDeadline)}</p>
            )}
          </section>
          <div className="customer-detail-grid">
            <section className="customer-surface">
              <h2>
                <MapPin size={20} />
                Địa chỉ nhận hàng
              </h2>
              <strong>{o.recipientName}</strong>
              <p>{o.recipientPhone}</p>
              <p>{[o.addressLine, o.ward, o.district, o.province].filter(Boolean).join(', ')}</p>
              {o.customerNote && (
                <p>
                  <strong>Ghi chú:</strong> {o.customerNote}
                </p>
              )}
            </section>
            <section className="customer-surface">
              <h2>
                <CreditCard size={20} />
                Thanh toán & vận chuyển
              </h2>
              <p>{label(o.paymentMethod)}</p>
              <CustomerStatus value={o.paymentStatus} />
              {o.carrier && (
                <p>
                  Đơn vị vận chuyển: <strong>{o.carrier}</strong>
                </p>
              )}
              {o.trackingCode && (
                <p>
                  Mã vận đơn: <strong>{o.trackingCode}</strong>
                </p>
              )}
              {!o.carrier && !o.trackingCode && (
                <p className="muted">Chưa có thông tin vận chuyển.</p>
              )}
            </section>
          </div>
          {o.bankTransfer && (
            <section className="customer-surface bank-transfer-details">
              <h2>Thông tin chuyển khoản</h2>
              <dl className="customer-facts">
                <div>
                  <dt>Ngân hàng</dt>
                  <dd>{o.bankTransfer.bankName}</dd>
                </div>
                <div>
                  <dt>Số tài khoản</dt>
                  <dd>{o.bankTransfer.accountNumber}</dd>
                </div>
                <div>
                  <dt>Chủ tài khoản</dt>
                  <dd>{o.bankTransfer.accountName}</dd>
                </div>
                <div>
                  <dt>Nội dung</dt>
                  <dd>{o.bankTransfer.transferContent}</dd>
                </div>
                <div>
                  <dt>Số tiền</dt>
                  <dd>{money(o.bankTransfer.amount)}</dd>
                </div>
              </dl>
            </section>
          )}
          {o.paymentMethod === 'bank_transfer' &&
            o.paymentStatus === 'pending' &&
            !o.bankTransfer && (
              <p className="notice" role="status">
                Cửa hàng chưa cung cấp thông tin chuyển khoản cho đơn này. Vui lòng liên hệ cửa hàng
                trước khi thanh toán.
              </p>
            )}
          <section className="customer-surface">
            <h2>Sản phẩm trong đơn</h2>
            {o.items.map((item) => (
              <ProductSnapshot key={item.orderItemId} item={item}>
                {item.reviewable && (
                  <Link
                    className="customer-inline-action"
                    to={'/account/reviews?productId=' + item.productId}
                  >
                    Viết đánh giá
                  </Link>
                )}
              </ProductSnapshot>
            ))}
            <dl className="customer-order-totals">
              <div>
                <dt>Tạm tính</dt>
                <dd>{money(o.subtotal)}</dd>
              </div>
              <div>
                <dt>Giảm giá{o.couponCode ? ' · ' + o.couponCode : ''}</dt>
                <dd>−{money(o.discountAmount)}</dd>
              </div>
              <div>
                <dt>Vận chuyển</dt>
                <dd>{money(o.shippingFee)}</dd>
              </div>
              <div className="grand-total">
                <dt>Thành tiền</dt>
                <dd>{money(o.totalAmount)}</dd>
              </div>
            </dl>
          </section>
          <section className="customer-surface">
            <h2>Lịch sử đơn hàng</h2>
            <ol className="customer-timeline">
              {o.timeline.map((event, index) => (
                <li key={index}>
                  <span className="timeline-dot" />
                  <div>
                    <strong>{label(event.status)}</strong>
                    <time dateTime={event.at}>{dateTime(event.at)}</time>
                    {event.note && <p>{event.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
            {o.timeline.length === 0 && <p className="muted">Chưa có cập nhật trạng thái.</p>}
            {o.cancelReason && <p className="notice">Lý do hủy: {o.cancelReason}</p>}
          </section>
        </>
      )}
      {cancelOpen && o?.canCancel && (
        <Modal
          title={'Hủy đơn ' + o.orderCode}
          onDismiss={() => {
            if (!pending) setCancelOpen(false)
          }}
        >
          <p>Đơn hàng sẽ dừng xử lý sau khi hủy. Hãy kiểm tra mã đơn và cho cửa hàng biết lý do.</p>
          <form
            className="customer-cancel-form"
            onSubmit={async (event) => {
              event.preventDefault()
              if (pending) return
              const reason = String(new FormData(event.currentTarget).get('reason')).trim()
              if (reason.length < 10) {
                setError('Lý do cần ít nhất 10 ký tự.')
                return
              }
              setPending(true)
              setError('')
              try {
                await httpApi.request(
                  '/customers/me/orders/' + encodeURIComponent(o.orderCode) + '/cancel',
                  { method: 'POST', body: JSON.stringify({ reason }) },
                  true,
                )
                setCancelOpen(false)
                r.reload()
              } catch (e) {
                setError(errorText(e))
              } finally {
                setPending(false)
              }
            }}
          >
            <label>
              Lý do hủy *
              <textarea
                name="reason"
                placeholder="Nhập lý do hủy đơn…"
                required
                minLength={10}
                maxLength={300}
                disabled={pending}
              />
            </label>
            <Notice text={error} />
            <div className="customer-order-actions">
              <button
                type="button"
                className="button outline"
                disabled={pending}
                onClick={() => setCancelOpen(false)}
              >
                Giữ đơn hàng
              </button>
              <button className="button primary" disabled={pending}>
                {pending ? 'Đang hủy…' : 'Xác nhận hủy đơn'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </AccountFrame>
  )
}
export function ApiActionableOrders() {
  const r = useApiResource<{ items: Order[]; cancellableCount: number; returnableCount: number }>(
    '/customers/me/orders/actionable?action=all',
    true,
  )
  return (
    <AccountFrame title="Hủy / Trả hàng">
      <p className="customer-page-description">
        Chọn đơn còn đủ điều kiện hủy hoặc trả hàng. Điều kiện được cập nhật theo trạng thái xử lý
        thực tế.
      </p>
      <CustomerResource error={r.error} loading={!r.data && !r.error} reload={r.reload} />
      {r.data && (
        <div className="customer-summary-strip">
          <div>
            <strong>{r.data.cancellableCount}</strong>
            <span>Đơn có thể hủy</span>
          </div>
          <div>
            <strong>{r.data.returnableCount}</strong>
            <span>Đơn có thể trả</span>
          </div>
        </div>
      )}
      {r.data?.items.length === 0 && (
        <Empty
          title="Chưa có đơn đủ điều kiện hủy hoặc trả hàng"
          to="/account/orders"
          cta="Xem tất cả đơn hàng"
        />
      )}
      {r.data?.items.map((order) => (
        <OrderCard key={order.orderCode} order={order} actionable />
      ))}
    </AccountFrame>
  )
}
