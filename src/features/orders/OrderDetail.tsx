import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import type { Order } from '../../domain'
import { dateTime, money, orderLabels, paymentLabels } from '../../domain'
import { DEMO_NOW, returnDeadline } from '../../seed'
import * as svc from '../../services'
import { Modal } from '../../components/Modal'
import { Notice, Status } from '../../components/feedback'
import { Price } from '../../components/Price'
import { AccountFrame } from '../../layouts/AccountFrame'
import { errorText } from '../../lib/errorText'
import { NotFound } from '../../pages/NotFound'

export function OrderDetail() {
  const { orderCode = '' } = useParams()
  svc.useDemoState()
  if (!svc.currentUser()) return <Navigate to="/login" />
  const order = svc.myOrder(orderCode)
  if (!order) return <NotFound />
  return (
    <AccountFrame title={`Đơn hàng ${order.orderCode}`}>
      <div className="detail-actions">
        <Link to="/account/orders">← Tất cả đơn</Link>
        <Status value={order.status} label={orderLabels[order.status]} />
      </div>
      <div className="two-column">
        <div className="stack">
          <section className="panel">
            <h2>Sản phẩm đã đặt</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Biến thể</th>
                    <th>SL</th>
                    <th>Đơn giá</th>
                    <th>Giảm</th>
                    <th>Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="table-product">
                          <img src={item.imageUrl} alt={item.productName} />
                          <span>
                            {item.productName}
                            <small>{item.sku}</small>
                          </span>
                        </div>
                      </td>
                      <td>
                        {item.size} / {item.color}
                      </td>
                      <td>{item.quantity}</td>
                      <td>{money(item.unitPrice)}</td>
                      <td>{money(item.discountAmount)}</td>
                      <td>{money(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="totals">
              <div>
                <span>Tạm tính</span>
                <span>{money(order.subtotal)}</span>
              </div>
              <div>
                <span>Giảm giá {order.couponCode}</span>
                <span>−{money(order.discountAmount)}</span>
              </div>
              <div>
                <span>Phí ship</span>
                <span>{money(order.shippingFee)}</span>
              </div>
              <div className="total">
                <strong>Tổng cộng</strong>
                <Price value={order.totalAmount} />
              </div>
            </div>
          </section>
          <section className="panel">
            <h2>Lịch sử đơn</h2>
            <div className="timeline">
              {order.events.map((e, i) => (
                <div key={i}>
                  <i />
                  <strong>{orderLabels[e.status as keyof typeof orderLabels] || e.status}</strong>
                  <small>{dateTime(e.at)}</small>
                  <p>{e.note}</p>
                </div>
              ))}
              {order.deliveryAttempts.map((a, i) => (
                <div key={i}>
                  <i />
                  <strong>
                    Lần giao {a.number}: {a.reason}
                  </strong>
                  <small>{dateTime(a.at)}</small>
                  <p>{a.note}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
        <aside className="stack">
          <section className="panel">
            <h2>Thông tin giao hàng</h2>
            <strong>{order.address.recipientName}</strong>
            <p>{order.address.recipientPhone}</p>
            <p>
              {order.address.addressLine}, {order.address.ward}, {order.address.district},{' '}
              {order.address.province}
            </p>
          </section>
          <section className="panel">
            <h2>Thanh toán</h2>
            <p>{order.paymentMethod === 'cod' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản ngân hàng'}</p>
            <Status value={order.paymentStatus} label={paymentLabels[order.paymentStatus]} />
          </section>
          <OrderActions order={order} />
        </aside>
      </div>
    </AccountFrame>
  )
}

function OrderActions({ order }: { order: Order }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [notice, setNotice] = useState('')
  const canReturn =
    order.status === 'delivered' &&
    returnDeadline(order) &&
    Date.parse(returnDeadline(order)!) >= Date.parse(DEMO_NOW) &&
    svc.returnableItems(order).some((x) => x.availableQty > 0)
  return (
    <section className="panel">
      <h2>Thao tác</h2>
      {['pending', 'confirmed'].includes(order.status) && (
        <button className="button outline full" onClick={() => setOpen(true)}>
          Hủy đơn hàng
        </button>
      )}
      {canReturn && (
        <Link className="button primary full" to={`/account/returns/new?order=${order.orderCode}`}>
          Yêu cầu trả hàng
        </Link>
      )}
      {order.status === 'delivered' && (
        <Link className="button outline full" to="/account/reviews">
          Viết đánh giá
        </Link>
      )}
      {!['pending', 'confirmed', 'delivered'].includes(order.status) && (
        <p className="muted">Theo dõi diễn biến ở lịch sử đơn.</p>
      )}
      <Notice text={notice} />
      {open && (
        <Modal title={`Hủy ${order.orderCode}?`} onDismiss={() => setOpen(false)}>
          <label>
            Lý do hủy *
            <textarea
              minLength={10}
              maxLength={300}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="button-row">
            <button className="button outline" onClick={() => setOpen(false)}>
              Quay lại
            </button>
            <button
              className="button danger"
              onClick={() => {
                try {
                  svc.cancelOrder(order.orderCode, reason)
                  setNotice('Đã hủy đơn.')
                  setOpen(false)
                } catch (error) {
                  setNotice(errorText(error))
                  setOpen(false)
                }
              }}
            >
              Xác nhận hủy
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
