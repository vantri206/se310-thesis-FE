import { Link, Navigate, useParams } from 'react-router-dom'
import { dateTime, returnLabels } from '../../domain'
import * as svc from '../../services'
import { Notice, Status } from '../../components/feedback'
import { Price } from '../../components/Price'
import { AccountFrame } from '../../layouts/AccountFrame'
import { NotFound } from '../../pages/NotFound'

export function ReturnDetail() {
  const { returnId = '' } = useParams()
  svc.useDemoState()
  if (!svc.currentUser()) return <Navigate to="/login" />
  const request = svc.myReturn(returnId)
  if (!request) return <NotFound />
  const order = svc.myOrders().find((o) => o.id === request.orderId)!
  return (
    <AccountFrame title={`Yêu cầu ${request.returnCode}`}>
      <div className="detail-actions">
        <Link to="/account/returns">← Tất cả yêu cầu</Link>
        <Status value={request.status} label={returnLabels[request.status]} />
      </div>
      <div className="two-column">
        <div className="stack">
          <section className="panel">
            <h2>Sản phẩm trả</h2>
            {request.items.map((ri) => {
              const item = order.items.find((i) => i.id === ri.orderItemId)!
              return (
                <div className="return-item-choice" key={item.id}>
                  <img src={item.imageUrl} alt={item.productName} />
                  <div>
                    <strong>{item.productName}</strong>
                    <small>
                      {item.sku} · {item.size} / {item.color} · SL {ri.quantity}
                    </small>
                  </div>
                  <Price value={ri.itemRefund} />
                </div>
              )
            })}
            <div className="summary-line total">
              <span>{request.status === 'refunded' ? 'Đã hoàn' : 'Dự kiến hoàn'}</span>
              <Price value={request.approvedRefund ?? request.estimatedRefund} />
            </div>
          </section>
          <section className="panel">
            <h2>Quá trình xử lý</h2>
            <div className="timeline">
              {request.events.map((e, i) => (
                <div key={i}>
                  <i />
                  <strong>{returnLabels[e.status as keyof typeof returnLabels] || e.status}</strong>
                  <small>{dateTime(e.at)}</small>
                  <p>{e.note}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
        <aside className="stack">
          <section className="panel">
            <h2>Thông tin yêu cầu</h2>
            <p>
              <strong>Lý do:</strong> {request.reason}
            </p>
            <p>{request.description}</p>
            {!!request.evidenceNames?.length && <p>Ảnh đã chọn: {request.evidenceNames.join(', ')}</p>}
            <p>Ngày gửi: {dateTime(request.requestedAt)}</p>
            {request.rejectionReason && (
              <Notice text={`Lý do từ chối: ${request.rejectionReason}`} />
            )}
          </section>
          {request.status === 'awaiting_return' && (
            <section className="panel">
              <h2>Gửi hàng về shop</h2>
              <p>Liên hệ bộ phận hỗ trợ để nhận hướng dẫn gửi hàng.</p>
            </section>
          )}
          <Link className="button outline full" to={`/account/orders/${order.orderCode}`}>
            Xem đơn gốc
          </Link>
        </aside>
      </div>
    </AccountFrame>
  )
}
