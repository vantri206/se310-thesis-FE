import { Link, Navigate, useParams } from 'react-router-dom'
import { dateTime, paymentLabels } from '../../domain'
import * as svc from '../../services'
import { Status } from '../../components/feedback'
import { Price } from '../../components/Price'
import { NotFound } from '../../pages/NotFound'

export function Success() {
  const { orderCode = '' } = useParams()
  svc.useDemoState()
  if (!svc.currentUser()) return <Navigate to="/login" />
  const order = svc.myOrder(orderCode)
  if (!order) return <NotFound />
  return (
    <div className="container page narrow">
      <div className="success-card">
        <div className="success-icon">✓</div>
        <p className="eyebrow">CẢM ƠN BẠN</p>
        <h1>Đặt hàng thành công</h1>
        <p>
          Đơn <strong>{order.orderCode}</strong> đã được ghi nhận.
        </p>
        <div className="summary-line">
          <span>Ngày đặt</span>
          <span>{dateTime(order.placedAt)}</span>
        </div>
        <div className="summary-line">
          <span>Tổng tiền</span>
          <Price value={order.totalAmount} />
        </div>
        <div className="summary-line">
          <span>Thanh toán</span>
          <Status value={order.paymentStatus} label={paymentLabels[order.paymentStatus]} />
        </div>
        <div className="button-row">
          <Link className="button primary" to={`/account/orders/${order.orderCode}`}>
            Xem chi tiết đơn
          </Link>
          <Link className="button outline" to="/products">
            Tiếp tục mua
          </Link>
        </div>
      </div>
    </div>
  )
}
