import { useState } from 'react'
import { dateTime } from '../../domain'
import { products } from '../../seed'
import * as svc from '../../services'
import { Modal } from '../../components/Modal'
import { Empty } from '../../components/feedback'
import { AccountFrame } from '../../layouts/AccountFrame'
import { ProductSnapshot, CustomerStatus } from '../../components/CustomerUI'
import { RatingStars } from '../../components/RatingStars'
import { ReviewComposer } from './ReviewComposer'

export function Reviews() {
  svc.useDemoState()
  const eligible = svc.reviewableItems(),
    sent = svc.myReviews()
  const [tab, setTab] = useState<'eligible' | 'sent'>('eligible'),
    [target, setTarget] = useState<string | null>(null),
    [notice, setNotice] = useState('')
  const selected = eligible.find(({ item }) => item.id === target)
  return (
    <AccountFrame title="Đánh giá của tôi">
      <p className="customer-page-description">
        Chia sẻ trải nghiệm về những sản phẩm đã nhận, từ chất vải đến phom dáng và kích thước.
      </p>
      <div className="customer-tabs" role="group" aria-label="Danh sách đánh giá">
        <button aria-pressed={tab === 'eligible'} onClick={() => setTab('eligible')}>
          Chưa đánh giá <span>{eligible.length}</span>
        </button>
        <button aria-pressed={tab === 'sent'} onClick={() => setTab('sent')}>
          Đã đánh giá <span>{sent.length}</span>
        </button>
      </div>
      {notice && (
        <p className="customer-success" role="status">
          {notice}
        </p>
      )}
      {tab === 'eligible' ? (
        eligible.length ? (
          eligible.map(({ order, item }) => (
            <article className="customer-surface review-eligible-card" key={item.id}>
              <header>
                <strong>Đơn {order.orderCode}</strong>
                <small>{dateTime(order.deliveredAt)}</small>
              </header>
              <ProductSnapshot item={{ ...item, productName: item.productName }} />
              <footer>
                <span className="muted">Bạn chưa đánh giá sản phẩm này</span>
                <button className="button primary" onClick={() => setTarget(item.id)}>
                  Viết đánh giá
                </button>
              </footer>
            </article>
          ))
        ) : (
          <Empty title="Không có sản phẩm cần đánh giá" to="/account/orders" cta="Xem đơn hàng" />
        )
      ) : sent.length ? (
        sent.map((review) => (
          <article className="customer-surface my-review-card" key={review.id}>
            <header>
              <CustomerStatus value={review.status} />
              <small>{dateTime(review.createdAt)}</small>
            </header>
            <ProductSnapshot
              item={{
                productId: review.productId,
                productName: products.find((p) => p.id === review.productId)?.name,
                imageUrl: products.find((p) => p.id === review.productId)?.imageUrls[0],
              }}
            />
            <div className="my-review-content">
              <RatingStars value={review.rating} />
              <p>{review.comment}</p>
            </div>
          </article>
        ))
      ) : (
        <Empty title="Chưa có đánh giá" />
      )}
      {selected && (
        <Modal
          title="Đánh giá sản phẩm"
          className="customer-review-modal"
          onDismiss={() => setTarget(null)}
        >
          <ProductSnapshot item={selected.item} />
          <ReviewComposer
            displayName={svc.currentUser()?.fullName ?? ''}
            onCancel={() => setTarget(null)}
            onSave={(rating, comment) => {
              svc.submitReview(selected.item.id, rating, comment)
              setTarget(null)
              setTab('sent')
              setNotice('Đã gửi đánh giá, đang chờ duyệt.')
            }}
          />
        </Modal>
      )}
    </AccountFrame>
  )
}
