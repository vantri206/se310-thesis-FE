import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { dateTime, returnLabels } from '../../domain'
import { returnDeadline } from '../../seed'
import * as svc from '../../services'
import { Modal } from '../../components/Modal'
import { Empty, Status } from '../../components/feedback'
import { Price } from '../../components/Price'
import { AccountFrame } from '../../layouts/AccountFrame'

export function Returns() {
  svc.useDemoState()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [productQuery, setProductQuery] = useState('')
  const eligibleOrders = svc.myReturnableOrders().map(({ order, items }) => ({
    order,
    items: items.filter(({ item }) =>
      `${order.orderCode} ${item.productName} ${item.sku}`.toLocaleLowerCase('vi').includes(productQuery.trim().toLocaleLowerCase('vi')),
    ),
  })).filter(({ items }) => items.length > 0)
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const list = svc
    .myReturns()
    .filter(
      (r) =>
        (status === 'all' ||
          r.status === status ||
          (status === 'processing' &&
            ['awaiting_return', 'received', 'refund_pending'].includes(r.status))) &&
        r.returnCode.toLowerCase().includes(query.toLowerCase()),
    )
  return (
    <AccountFrame title="Yêu cầu trả hàng">
      <div className="section-head return-create-heading">
        <p className="muted">Theo dõi yêu cầu hoặc chọn sản phẩm đã nhận để trả hàng.</p>
        <button className="button primary" onClick={() => { setProductQuery(''); setPickerOpen(true) }}>
          Tạo yêu cầu trả hàng
        </button>
      </div>
      {pickerOpen && (
        <Modal title="Chọn sản phẩm muốn trả" onDismiss={() => setPickerOpen(false)} className="return-picker-modal">
          <p className="muted">Chỉ hiển thị sản phẩm đã giao, còn hạn và còn số lượng được trả. Bạn có thể chọn thêm sản phẩm cùng đơn ở bước tiếp theo.</p>
          <label className="return-picker-search">
            Tìm sản phẩm hoặc mã đơn
            <input value={productQuery} onChange={(event) => setProductQuery(event.target.value)} placeholder="Tên sản phẩm, SKU hoặc mã đơn" />
          </label>
          <div className="stack">
            {eligibleOrders.length ? eligibleOrders.map(({ order, items }) => (
              <section className="return-picker-order" key={order.id}>
                <h3>{order.orderCode}</h3>
                <p className="muted">Hạn trả: {dateTime(returnDeadline(order))}</p>
                {items.map(({ item, availableQty }) => (
                  <div className="return-picker-item" key={item.id}>
                    <img src={item.imageUrl} alt={item.productName} />
                    <div>
                      <strong>{item.productName}</strong>
                      <small>{item.sku} · {item.size} / {item.color}</small>
                      <small>Có thể trả {availableQty} / {item.quantity} sản phẩm</small>
                    </div>
                    <Link
                      className="button outline"
                      aria-label={`Trả ${item.productName} · ${order.orderCode}`}
                      to={`/account/returns/new?order=${encodeURIComponent(order.orderCode)}&item=${encodeURIComponent(item.id)}`}
                    >
                      Chọn trả
                    </Link>
                  </div>
                ))}
              </section>
            )) : (
              <Empty
                title={productQuery.trim() ? 'Không tìm thấy sản phẩm phù hợp' : 'Chưa có sản phẩm đủ điều kiện trả hàng'}
                to={productQuery.trim() ? undefined : '/account/orders'}
                cta="Xem đơn hàng"
              />
            )}
          </div>
        </Modal>
      )}
      <div className="toolbar">
        <div className="tabs">
          {[
            ['all', 'Tất cả'],
            ['requested', 'Chờ duyệt'],
            ['processing', 'Đang xử lý'],
            ['refunded', 'Đã hoàn'],
            ['rejected', 'Từ chối'],
          ].map(([v, l]) => (
            <button key={v} className={status === v ? 'active' : ''} onClick={() => setStatus(v)}>
              {l}
            </button>
          ))}
        </div>
        <input
          aria-label="Tìm yêu cầu"
          placeholder="Tìm mã yêu cầu"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {list.length ? (
        <div className="stack">
          {list.map((r) => (
            <Link className="return-row panel" key={r.id} to={`/account/returns/${r.id}`}>
              <div>
                <strong>{r.returnCode}</strong>
                <small>{dateTime(r.requestedAt)}</small>
              </div>
              <span>{r.items.length} sản phẩm</span>
              <Price value={r.approvedRefund ?? r.estimatedRefund} />
              <Status value={r.status} label={returnLabels[r.status]} />
              <ArrowRight size={17} />
            </Link>
          ))}
        </div>
      ) : (
        <Empty title="Chưa có yêu cầu phù hợp" to="/account/orders" cta="Xem đơn hàng" />
      )}
    </AccountFrame>
  )
}
