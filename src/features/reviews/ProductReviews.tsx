import { useState } from 'react'
import { Link } from 'react-router-dom'
import { httpApi, type ReviewPage } from '../../api'
import { useApiResource } from '../../useApiResource'
import { useApiSession } from '../../useApiSession'
import { CustomerPager, CustomerResource } from '../../components/CustomerUI'
import { RatingStars } from '../../components/RatingStars'
import { Notice } from '../../components/feedback'
import { dateTime } from '../../domain'
import { errorText } from '../../lib/errorText'

export function ProductReviews({ id }: { id: string }) {
  const [page, setPage] = useState(1),
    [rating, setRating] = useState(0),
    [comments, setComments] = useState(false)
  const [pending, setPending] = useState(false),
    [error, setError] = useState('')
  const session = useApiSession()
  const resource = useApiResource<ReviewPage>(
    '/products/' +
      encodeURIComponent(id) +
      '/reviews?page=' +
      page +
      '&pageSize=10' +
      (rating ? '&rating=' + rating : '') +
      (comments ? '&hasComment=true' : ''),
  )
  const eligible = useApiResource<{ productId: number }[]>(
    '/customers/me/reviewable-items',
    true,
    session.user?.role === 'customer',
  )
  const data = resource.data
  const count = data?.reviewCount ?? data?.totalCount ?? 0
  return (
    <section className="product-reviews" id="reviews">
      <div className="product-reviews-heading">
        <h2>Đánh giá sản phẩm</h2>
        {eligible.data?.some((item) => String(item.productId) === id) && (
          <Link
            className="button outline"
            to={'/account/reviews?productId=' + encodeURIComponent(id)}
          >
            Viết đánh giá
          </Link>
        )}
      </div>
      <CustomerResource
        error={resource.error}
        loading={!data && !resource.error}
        reload={resource.reload}
      />
      <Notice text={error} />
      {data && (
        <>
          <div className="rating-overview">
            <div className="rating-score">
              <div>
                {count > 0 ? (
                  <>
                    <strong>
                      {data.averageRating.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}
                    </strong>
                    <span> / 5</span>
                  </>
                ) : (
                  <strong className="rating-no-score">Chưa có đánh giá</strong>
                )}
              </div>
              <RatingStars value={count ? data.averageRating : 0} large />
              <small>{count} đánh giá từ khách hàng</small>
            </div>
            {data.ratingCounts && count > 0 && (
              <div
                className="rating-filter-list"
                role="group"
                aria-label="Lọc đánh giá theo số sao"
              >
                <button
                  aria-pressed={rating === 0 && !comments}
                  onClick={() => {
                    setRating(0)
                    setComments(false)
                    setPage(1)
                  }}
                >
                  Tất cả ({count})
                </button>
                {[5, 4, 3, 2, 1].map((star) => (
                  <button
                    key={star}
                    aria-pressed={rating === star}
                    onClick={() => {
                      setRating(star)
                      setComments(false)
                      setPage(1)
                    }}
                  >
                    {star} sao ({data.ratingCounts?.[star] ?? 0})
                  </button>
                ))}
                <button
                  aria-pressed={comments}
                  onClick={() => {
                    setComments(!comments)
                    setRating(0)
                    setPage(1)
                  }}
                >
                  Có nội dung ({data.withCommentCount ?? 0})
                </button>
              </div>
            )}
          </div>
          {data.items.length === 0 && (
            <div className="customer-empty-note">
              <h3>
                {count
                  ? 'Chưa có đánh giá phù hợp với bộ lọc'
                  : 'Hãy là người đầu tiên chia sẻ trải nghiệm'}
              </h3>
              <p>
                {count
                  ? 'Bạn có thể chọn số sao khác hoặc xem tất cả đánh giá.'
                  : 'Nhận xét của bạn giúp mọi người hiểu hơn về chất liệu, kích thước và phom dáng.'}
              </p>
            </div>
          )}
          {data.items.map((item) => (
            <article className="public-review" key={item.reviewId}>
              <div className="review-avatar" aria-hidden="true">
                {(item.reviewerName?.trim() || 'K').slice(0, 1).toUpperCase()}
              </div>
              <div className="public-review-content">
                <strong>{item.reviewerName || 'Khách hàng'}</strong>
                <RatingStars value={item.rating} />
                <time dateTime={item.createdAt}>{dateTime(item.createdAt)}</time>
                <p>{item.comment}</p>
                {session.user?.role === 'admin' && (
                  <button
                    className="customer-delete"
                    disabled={pending}
                    onClick={async () => {
                      if (!confirm('Xóa đánh giá này?')) return
                      setPending(true)
                      setError('')
                      try {
                        await httpApi.request(
                          '/admin/reviews/' + item.reviewId,
                          { method: 'DELETE' },
                          true,
                        )
                        resource.reload()
                      } catch (e) {
                        setError(errorText(e))
                      } finally {
                        setPending(false)
                      }
                    }}
                  >
                    Xóa đánh giá
                  </button>
                )}
              </div>
            </article>
          ))}
          {data.totalCount > 0 && (
            <CustomerPager
              page={page}
              total={data.totalCount}
              pageSize={data.pageSize}
              onChange={setPage}
            />
          )}
        </>
      )}
    </section>
  )
}
