import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MessageSquare, PencilLine, Trash2 } from 'lucide-react'
import { httpApi, type ApiReview } from '../../api'
import { useApiResource } from '../../useApiResource'
import { useApiSession } from '../../useApiSession'
import { AccountFrame } from '../../layouts/AccountFrame'
import { Modal } from '../../components/Modal'
import { Empty, Notice } from '../../components/feedback'
import { CustomerResource, CustomerStatus, ProductSnapshot } from '../../components/CustomerUI'
import { RatingStars } from '../../components/RatingStars'
import { ReviewComposer } from './ReviewComposer'
import { dateTime } from '../../domain'
import { errorText } from '../../lib/errorText'

type ReviewableItem = {
  productId: number
  productName: string
  orderCode: string
  orderItemId: number
  imageUrl: string | null
  size: string
  color: string
  sku: string
  deliveredAt: string | null
}
export function ApiMyReviews() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'eligible' | 'sent'>('eligible')
  const [selected, setSelected] = useState(params.get('productId') ?? '')
  const [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState(false),
    [notice, setNotice] = useState(''),
    [error, setError] = useState('')
  const eligible = useApiResource<ReviewableItem[]>('/customers/me/reviewable-items', true)
  const sent = useApiResource<ApiReview[]>('/customers/me/reviews', true)
  const session = useApiSession()
  const target = eligible.data?.find((item) => String(item.productId) === selected)
  return (
    <AccountFrame title="Đánh giá của tôi">
      <div className="customer-section-intro">
        <MessageSquare size={24} />
        <div>
          <h2>Chia sẻ trải nghiệm của bạn</h2>
          <p>Đánh giá những sản phẩm đã nhận để giúp khách hàng khác chọn mua phù hợp.</p>
        </div>
      </div>
      <div className="customer-tabs" role="group" aria-label="Danh sách đánh giá">
        <button aria-pressed={tab === 'eligible'} onClick={() => setTab('eligible')}>
          Chưa đánh giá {eligible.data && <span>{eligible.data.length}</span>}
        </button>
        <button aria-pressed={tab === 'sent'} onClick={() => setTab('sent')}>
          Đã đánh giá {sent.data && <span>{sent.data.length}</span>}
        </button>
      </div>
      <Notice text={error} />
      {notice && (
        <p className="customer-success" role="status">
          {notice}
        </p>
      )}
      {tab === 'eligible' ? (
        <>
          <CustomerResource
            error={eligible.error}
            loading={!eligible.data && !eligible.error}
            reload={eligible.reload}
          />
          {eligible.data?.length === 0 && (
            <Empty title="Chưa có sản phẩm cần đánh giá" to="/account/orders" cta="Xem đơn hàng" />
          )}
          {eligible.data?.map((item) => (
            <article className="customer-surface review-eligible-card" key={item.productId}>
              <header>
                <Link to={'/account/orders/' + encodeURIComponent(item.orderCode)}>
                  Đơn {item.orderCode}
                </Link>
                {item.deliveredAt && <small>Đã nhận {dateTime(item.deliveredAt)}</small>}
              </header>
              <ProductSnapshot item={item} />
              <footer>
                <span className="muted">Bạn chưa đánh giá sản phẩm này</span>
                <button
                  className="button primary"
                  onClick={() => setSelected(String(item.productId))}
                >
                  <PencilLine size={16} />
                  Viết đánh giá
                </button>
              </footer>
            </article>
          ))}
        </>
      ) : (
        <>
          <CustomerResource
            error={sent.error}
            loading={!sent.data && !sent.error}
            reload={sent.reload}
          />
          {sent.data?.length === 0 && <Empty title="Chưa có đánh giá đã gửi" />}
          {sent.data?.map((item) => (
            <article className="customer-surface my-review-card" key={item.reviewId}>
              <header>
                <CustomerStatus value={item.status ?? 'published'} />
                <small>{dateTime(item.createdAt)}</small>
              </header>
              <ProductSnapshot
                item={{
                  productId: item.productId,
                  productName: item.productName,
                  imageUrl: item.imageUrl,
                }}
              />
              <div className="my-review-content">
                <RatingStars value={item.rating} />
                <p>{item.comment}</p>
              </div>
              <footer>
                <Link to={'/products/' + item.productId + '#reviews'}>
                  Xem đánh giá trên sản phẩm
                </Link>
                <button
                  className="customer-delete"
                  disabled={deleting}
                  onClick={async () => {
                    if (!confirm('Xóa đánh giá của bạn cho sản phẩm này?')) return
                    setDeleting(true)
                    setError('')
                    setNotice('')
                    try {
                      await httpApi.request(
                        '/customers/me/reviews/' + item.reviewId,
                        { method: 'DELETE' },
                        true,
                      )
                      sent.reload()
                      eligible.reload()
                      setNotice('Đã xóa đánh giá.')
                    } catch (e) {
                      setError(errorText(e))
                    } finally {
                      setDeleting(false)
                    }
                  }}
                >
                  <Trash2 size={15} />
                  {deleting ? 'Đang xử lý…' : 'Xóa đánh giá'}
                </button>
              </footer>
            </article>
          ))}
        </>
      )}
      {target && (
        <Modal
          title="Đánh giá sản phẩm"
          className="customer-review-modal"
          onDismiss={() => {
            if (!busy) setSelected('')
          }}
        >
          <ProductSnapshot item={target} />
          <ReviewComposer
            displayName={session.user?.fullName ?? ''}
            onBusy={setBusy}
            onCancel={() => setSelected('')}
            onSave={async (rating, comment) => {
              await httpApi.request(
                '/products/' + target.productId + '/reviews',
                { method: 'POST', body: JSON.stringify({ rating, comment }) },
                true,
              )
              setSelected('')
              setTab('sent')
              eligible.reload()
              sent.reload()
              setNotice('Cảm ơn bạn! Đánh giá đã được gửi thành công.')
            }}
          />
        </Modal>
      )}
    </AccountFrame>
  )
}
