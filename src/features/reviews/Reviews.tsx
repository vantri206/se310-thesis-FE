import { useState } from 'react'
import { dateTime } from '../../domain'
import { products } from '../../seed'
import * as svc from '../../services'
import { Modal } from '../../components/Modal'
import { Notice, Empty, Status } from '../../components/feedback'
import { AccountFrame } from '../../layouts/AccountFrame'
import { errorText } from '../../lib/errorText'

export function Reviews() {
  svc.useDemoState()
  const eligible = svc.reviewableItems()
  const sent = svc.myReviews()
  const [tab, setTab] = useState<'eligible' | 'sent'>('eligible')
  const [target, setTarget] = useState<string | null>(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [notice, setNotice] = useState('')
  return (
    <AccountFrame title="Đánh giá sản phẩm">
      <div className="tabs">
        <button className={tab === 'eligible' ? 'active' : ''} onClick={() => setTab('eligible')}>
          Chưa đánh giá ({eligible.length})
        </button>
        <button className={tab === 'sent' ? 'active' : ''} onClick={() => setTab('sent')}>
          Đã gửi ({sent.length})
        </button>
      </div>
      {tab === 'eligible' ? (
        eligible.length ? (
          <div className="stack">
            {eligible.map(({ order, item }) => (
              <div className="panel review-eligible" key={item.id}>
                <img src={item.imageUrl} alt={item.productName} />
                <div>
                  <strong>{item.productName}</strong>
                  <small>
                    Đơn {order.orderCode} · {dateTime(order.deliveredAt)}
                  </small>
                </div>
                <button
                  className="button outline"
                  onClick={() => {
                    setTarget(item.id)
                    setRating(5)
                    setComment('')
                  }}
                >
                  Đánh giá
                </button>
              </div>
            ))}
          </div>
        ) : (
          <Empty title="Không có sản phẩm cần đánh giá" to="/account/orders" cta="Xem đơn hàng" />
        )
      ) : sent.length ? (
        <div className="stack">
          {sent.map((r) => (
            <div className="panel" key={r.id}>
              <div className="section-head">
                <strong>{products.find((p) => p.id === r.productId)?.name}</strong>
                <Status
                  value={r.status}
                  label={r.status === 'published' ? 'Đã hiển thị' : 'Chờ duyệt'}
                />
              </div>
              <strong className="stars">{'★'.repeat(r.rating)}</strong>
              <p>{r.comment}</p>
              <small>{dateTime(r.createdAt)}</small>
            </div>
          ))}
        </div>
      ) : (
        <Empty title="Chưa có đánh giá" />
      )}
      {target && (
        <Modal title="Viết đánh giá" onDismiss={() => setTarget(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              try {
                svc.submitReview(target, rating, comment)
                setTarget(null)
                setTab('sent')
                setNotice('Đã gửi đánh giá, đang chờ duyệt.')
              } catch (error) {
                setNotice(errorText(error))
              }
            }}
          >
            <label>
              Số sao *
              <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} sao
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nhận xét *
              <textarea
                required
                minLength={10}
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
            <button className="button primary">Gửi đánh giá</button>
          </form>
        </Modal>
      )}
      <Notice text={notice} />
    </AccountFrame>
  )
}
