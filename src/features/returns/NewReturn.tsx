import { UploadZone } from '../../components/UploadZone'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { dateTime, returnLabels } from '../../domain'
import { DEMO_NOW, returnDeadline } from '../../seed'
import * as svc from '../../services'
import { Notice } from '../../components/feedback'
import { Price } from '../../components/Price'
import { AccountFrame } from '../../layouts/AccountFrame'
import { errorText } from '../../lib/errorText'
import { NotFound } from '../../pages/NotFound'

export function NewReturn() {
  const [params] = useSearchParams()
  const orderCode = params.get('order') || ''
  svc.useDemoState()
  const order = svc.myOrder(orderCode)
  const navigate = useNavigate()
  const [qtys, setQtys] = useState<Record<string, number>>(() => {
    const selectedItem = params.get('item')
    if (!order || Date.parse(returnDeadline(order) || '') < Date.parse(DEMO_NOW)) return {}
    const eligible = svc.returnableItems(order).find(({ item, availableQty }) => item.id === selectedItem && availableQty > 0)
    return eligible ? { [eligible.item.id]: 1 } : {}
  })
  const [reason, setReason] = useState('Sai kích thước')
  const [description, setDescription] = useState('')
  const [evidenceNames, setEvidenceNames] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  if (!order || order.status !== 'delivered') return <NotFound />
  const choices = svc.returnableItems(order)
  const existingReturns = svc.myReturns().filter(
    (request) => request.orderId === order.id && request.status !== 'rejected',
  )
  const estimate = choices.reduce(
    (n, x) => n + Math.round((x.item.lineTotal * (qtys[x.item.id] || 0)) / x.item.quantity),
    0,
  )
  return (
    <AccountFrame title="Tạo yêu cầu trả hàng">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          try {
            const items = Object.entries(qtys)
              .filter(([, qty]) => qty > 0)
              .map(([orderItemId, quantity]) => ({ orderItemId, quantity }))
            const result = svc.createReturn(order.orderCode, items, reason, description, evidenceNames)
            navigate(`/account/returns/${result.id}`)
          } catch (error) {
            setNotice(errorText(error))
          }
        }}
      >
        <section className="panel">
          <p>
            Đơn gốc: <Link to={`/account/orders/${order.orderCode}`}>{order.orderCode}</Link>
          </p>
          <p className="muted">Hạn yêu cầu trả hàng: {dateTime(returnDeadline(order))}</p>
          <h2>Chọn sản phẩm</h2>
          {choices.map(({ item, availableQty }) => {
            const relatedReturns = existingReturns.filter((request) =>
              request.items.some((returnedItem) => returnedItem.orderItemId === item.id),
            )
            const unavailable = availableQty <= 0
            const reasonId = `return-reason-${item.id}`
            return (
              <div className="return-item-choice" key={item.id}>
                <img src={item.imageUrl} alt={item.productName} />
                <div>
                  <strong>{item.productName}</strong>
                  <small>
                    {item.size} / {item.color} · Có thể trả {availableQty}
                  </small>
                  {unavailable && relatedReturns.length > 0 && (
                    <div className="return-eligibility" id={reasonId}>
                      <p>
                        {relatedReturns.some((request) => request.status !== 'refunded')
                          ? 'Sản phẩm đã có yêu cầu trả hàng đang xử lý.'
                          : 'Sản phẩm đã được hoàn tiền, không còn số lượng có thể trả thêm.'}
                      </p>
                      {relatedReturns.map((request) => (
                        <Link key={request.id} to={`/account/returns/${request.id}`}>
                          Xem {request.returnCode} · {returnLabels[request.status]}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <select
                  aria-label={`Số lượng trả ${item.productName}`}
                  aria-describedby={unavailable && relatedReturns.length > 0 ? reasonId : undefined}
                  disabled={unavailable}
                  value={qtys[item.id] || 0}
                  onChange={(e) => setQtys({ ...qtys, [item.id]: Number(e.target.value) })}
                >
                  {Array.from({ length: availableQty + 1 }, (_, i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              </div>
            )
          })}
        </section>
        <section className="panel">
          <label>
            Lý do *
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {['Sai kích thước', 'Giao sai hàng', 'Lỗi sản phẩm', 'Đổi ý', 'Khác'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Mô tả *
            <textarea
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <UploadZone
              title="Ảnh bằng chứng (tùy chọn)"
              hint="Ảnh thể hiện tình trạng sản phẩm."
              accept="image/*"
              multiple
              onChange={(e) => setEvidenceNames(Array.from(e.target.files || []).map((file) => file.name))}
            />
          <p className="muted">
            {evidenceNames.length ? evidenceNames.join(', ') : 'Có thể chọn ảnh thể hiện tình trạng sản phẩm.'}
          </p>
          <div className="summary-line total">
            <span>Tiền hoàn dự kiến</span>
            <Price value={estimate} />
          </div>
          <p className="muted">Phí ship gốc không được hoàn.</p>
          <Notice text={notice} />
          <button className="button primary">Gửi yêu cầu</button>
        </section>
      </form>
    </AccountFrame>
  )
}
