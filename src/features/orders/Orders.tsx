import { ProductSnapshot } from '../../components/CustomerUI'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { dateTime, orderLabels, paymentLabels } from '../../domain'
import * as svc from '../../services'
import { Empty, Status } from '../../components/feedback'
import { Price } from '../../components/Price'
import { AccountFrame } from '../../layouts/AccountFrame'

export function Orders() {
  svc.useDemoState()
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const list = svc
    .myOrders()
    .filter(
      (o) =>
        (status === 'all' ||
          o.status === status ||
          (status === 'active' && ['pending', 'confirmed', 'packing'].includes(o.status))) &&
        o.orderCode.toLowerCase().includes(query.toLowerCase()) &&
        (!fromDate || o.placedAt.slice(0, 10) >= fromDate) &&
        (!toDate || o.placedAt.slice(0, 10) <= toDate),
    )
  return (
    <AccountFrame title="Đơn hàng của tôi">
      <div className="toolbar">
        <div className="tabs">
          {[
            ['all', 'Tất cả'],
            ['active', 'Chờ xử lý'],
            ['shipping', 'Đang giao'],
            ['delivered', 'Đã giao'],
            ['cancelled', 'Đã hủy'],
            ['delivery_failed', 'Giao thất bại'],
          ].map(([v, l]) => (
            <button
              className={status === v ? 'active' : ''}
              key={v}
              onClick={() => {
                setStatus(v)
                setPage(1)
              }}
            >
              {l}
            </button>
          ))}
        </div>
        <input
          aria-label="Tìm mã đơn"
          placeholder="Tìm mã đơn"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(1)
          }}
        />
      </div>
      <div className="date-filter">
        <label>
          Từ ngày{' '}
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value)
              setPage(1)
            }}
          />
        </label>
        <label>
          Đến ngày{' '}
          <input
            type="date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(e) => {
              setToDate(e.target.value)
              setPage(1)
            }}
          />
        </label>
        {(fromDate || toDate) && (
          <button
            className="text-link"
            onClick={() => {
              setFromDate('')
              setToDate('')
            }}
          >
            Xóa ngày
          </button>
        )}
      </div>
      {list.length ? (
        <div className="stack">
          {list.slice((page - 1) * 10, page * 10).map((o) => (
            <article className="order-card customer-order-card" key={o.id}>
              <div className="section-head">
                <div>
                  <strong>{o.orderCode}</strong>
                  <small>{dateTime(o.placedAt)}</small>
                </div>
                <Status value={o.status} label={orderLabels[o.status]} />
              </div>
              <div className="customer-order-products">
                {o.items.map((item) => (
                  <ProductSnapshot key={item.id} item={item} />
                ))}
              </div>
              <div className="order-foot">
                <span>{paymentLabels[o.paymentStatus]}</span>
                <Price value={o.totalAmount} />
                <Link className="button outline" to={`/account/orders/${o.orderCode}`}>
                  Xem chi tiết
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty title="Không có đơn phù hợp" to="/products" />
      )}
      {list.length > 10 && (
        <div className="pagination">
          {Array.from({ length: Math.ceil(list.length / 10) }, (_, i) => (
            <button
              key={i}
              className={page === i + 1 ? 'active' : ''}
              onClick={() => setPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </AccountFrame>
  )
}
