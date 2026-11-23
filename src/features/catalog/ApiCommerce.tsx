import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  httpApi,
  type ProductDetail,
  type ApiCart,
  type ApiReview,
  type ReviewPage,
} from '../../api'
import { useApiSession } from '../../useApiSession'
import { useApiResource } from '../../useApiResource'
import { Empty, Notice } from '../../components/feedback'
import { money, dateTime } from '../../domain'
import { errorText } from '../../lib/errorText'

export function ApiProductDetail() {
  const { productId = '' } = useParams()
  const resource = useApiResource<ProductDetail>('/products/' + encodeURIComponent(productId))
  const session = useApiSession()
  const [variant, setVariant] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  if (resource.error)
    return (
      <div className="container page">
        <Notice text={resource.error} />
        <button onClick={resource.reload}>Thử lại</button>
      </div>
    )
  if (!resource.data)
    return (
      <p className="container page" role="status">
        Đang tải sản phẩm…
      </p>
    )
  const product = resource.data
  const selected = product.variants.find((item) => String(item.variantId) === variant)
  const available = Math.max(0, (selected?.quantityOnHand ?? 0) - (selected?.quantityReserved ?? 0))
  return (
    <div className="container page">
      <Link to="/products">Quay về tìm kiếm</Link>
      <div className="form-grid">
        <div>
          {product.images.map(
            (image, index) =>
              image.imageUrl && (
                <img
                  key={index}
                  src={image.imageUrl}
                  alt={image.altText ?? product.name}
                  style={{ width: '100%', maxWidth: 520 }}
                />
              ),
          )}
        </div>
        <section className="panel">
          <h1>{product.name}</h1>
          <p>{product.description}</p>
          <p>{product.material}</p>
          <label>
            Màu và kích thước
            <select value={variant} onChange={(e) => setVariant(e.target.value)}>
              <option value="">Chọn biến thể</option>
              {product.variants.map((item) => (
                <option key={item.variantId} value={item.variantId}>
                  {item.color} / {item.size}
                </option>
              ))}
            </select>
          </label>
          {selected && (
            <>
              <h2>{money(selected.price ?? product.basePrice ?? 0)}</h2>
              <p>Còn {available} sản phẩm</p>
            </>
          )}
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (pending || !selected) return
              setPending(true)
              setNotice('')
              try {
                await httpApi.addCart(selected.variantId, quantity)
                setNotice('Đã thêm vào giỏ hàng.')
              } catch (error) {
                setNotice(errorText(error))
              } finally {
                setPending(false)
              }
            }}
          >
            <label>
              Số lượng
              <input
                type="number"
                min={1}
                max={Math.min(99, available)}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                required
              />
            </label>
            {session.user?.role === 'customer' ? (
              <button className="button primary" disabled={pending || !selected || available < 1}>
                {pending ? 'Đang thêm…' : 'Thêm vào giỏ'}
              </button>
            ) : (
              <Link
                className="button primary"
                to={'/login?returnTo=' + encodeURIComponent('/products/' + productId)}
              >
                Đăng nhập để mua hàng
              </Link>
            )}
          </form>
          <Notice text={notice} />
        </section>
      </div>
      {product.sizeChart && (
        <section className="panel admin-table-wrap">
          <h2>{product.sizeChart.name}</h2>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Size</th>
                <th>Ngực</th>
                <th>Eo</th>
                <th>Hông</th>
                <th>Dài</th>
              </tr>
            </thead>
            <tbody>
              {product.sizeChart.items.map((item, index) => (
                <tr key={index}>
                  <td>{item.sizeLabel}</td>
                  <td>{item.chestCm}</td>
                  <td>{item.waistCm}</td>
                  <td>{item.hipCm}</td>
                  <td>{item.lengthCm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <ProductReviews key={productId} id={productId} />
    </div>
  )
}

function ProductReviews({ id }: { id: string }) {
  const [page, setPage] = useState(1)
  const resource = useApiResource<ReviewPage>(
    '/products/' + encodeURIComponent(id) + '/reviews?page=' + page + '&pageSize=10',
  )
  const session = useApiSession()
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  return (
    <section className="panel">
      <h2>Đánh giá sản phẩm</h2>
      <Notice text={resource.error ?? ''} />
      {resource.error && <button onClick={resource.reload}>Thử lại</button>}
      {!resource.data && !resource.error && <p role="status">Đang tải đánh giá…</p>}
      {resource.data && (
        <>
          <p>
            {resource.data.totalCount} đánh giá · {resource.data.averageRating}/5
          </p>
          {resource.data.items.map((item) => (
            <article key={item.reviewId}>
              <strong>
                {item.reviewerName ?? 'Khách hàng'} · {item.rating}/5
              </strong>
              <p>{item.comment}</p>
              <small>{dateTime(item.createdAt)}</small>
              {session.user?.role === 'admin' && (
                <button
                  disabled={pending}
                  className="text-link danger-text"
                  onClick={async () => {
                    if (!confirm('Xóa đánh giá này?')) return
                    setPending(true)
                    try {
                      await httpApi.request(
                        '/admin/reviews/' + item.reviewId,
                        { method: 'DELETE' },
                        true,
                      )
                      resource.reload()
                    } catch (e) {
                      setNotice(errorText(e))
                    } finally {
                      setPending(false)
                    }
                  }}
                >
                  Xóa đánh giá
                </button>
              )}
            </article>
          ))}
          <div className="button-row">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Trang trước
            </button>
            <span>Trang {page}</span>
            <button
              disabled={page * 10 >= resource.data.totalCount}
              onClick={() => setPage(page + 1)}
            >
              Trang sau
            </button>
          </div>
        </>
      )}
      {session.user?.role === 'customer' && (
        <form
          onSubmit={async (event) => {
            event.preventDefault()
            if (pending) return
            const form = event.currentTarget
            const values = new FormData(form)
            setPending(true)
            setNotice('')
            try {
              await httpApi.request(
                '/products/' + encodeURIComponent(id) + '/reviews',
                {
                  method: 'POST',
                  body: JSON.stringify({
                    rating: Number(values.get('rating')),
                    comment: values.get('comment'),
                  }),
                },
                true,
              )
              form.reset()
              resource.reload()
              setNotice('Đã gửi đánh giá.')
            } catch (e) {
              setNotice(errorText(e))
            } finally {
              setPending(false)
            }
          }}
        >
          <label>
            Số sao
            <select name="rating">
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Nội dung
            <textarea name="comment" required minLength={10} maxLength={500} />
          </label>
          <button className="button primary" disabled={pending}>
            Gửi đánh giá
          </button>
        </form>
      )}
      <Notice text={notice} />
    </section>
  )
}

export function ApiCartPage() {
  const session = useApiSession()
  const resource = useApiResource<ApiCart>('/cart', true)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  if (!session.user)
    return (
      <div className="container page">
        <h1>Giỏ hàng</h1>
        <Link className="button primary" to="/login?returnTo=%2Fcart">
          Đăng nhập để xem giỏ hàng
        </Link>
      </div>
    )
  return (
    <div className="container page">
      <h1>Giỏ hàng</h1>
      <Notice text={resource.error ?? notice} />
      {resource.error ? (
        <button onClick={resource.reload}>Thử lại</button>
      ) : !resource.data ? (
        <p role="status">Đang tải giỏ hàng…</p>
      ) : (
        <>
          {!resource.data.items.length && <Empty title="Giỏ hàng trống" to="/products" />}
          {resource.data.items.map((item) => (
            <article key={item.variantId} className="panel address-card">
              <div>
                <Link to={'/products/' + item.productId}>{item.productName}</Link>
                <p>
                  {item.size} · {item.color} · Số lượng {item.quantity}
                </p>
                <p>{money(item.lineTotal)}</p>
                {!item.isPurchasable && (
                  <p role="alert">Sản phẩm không khả dụng hoặc vượt tồn kho.</p>
                )}
              </div>
              <button
                className="button outline"
                disabled={pending}
                onClick={async () => {
                  setPending(true)
                  setNotice('')
                  try {
                    await httpApi.removeCart(item.variantId)
                    resource.reload()
                  } catch (e) {
                    setNotice(errorText(e))
                  } finally {
                    setPending(false)
                  }
                }}
              >
                Xóa
              </button>
            </article>
          ))}
          <h2>Tạm tính {money(resource.data.subtotal)}</h2>
          <Link className="button primary" to="/checkout">
            Chọn ưu đãi
          </Link>
        </>
      )}
    </div>
  )
}

export function ApiMyReviews() {
  const resource = useApiResource<ApiReview[]>('/customers/me/reviews', true)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  return (
    <div className="container page">
      <h1>Đánh giá của tôi</h1>
      <Notice text={resource.error ?? notice} />
      {resource.error ? (
        <button onClick={resource.reload}>Thử lại</button>
      ) : !resource.data ? (
        <p role="status">Đang tải đánh giá…</p>
      ) : (
        <>
          {!resource.data.length && <Empty title="Chưa có đánh giá" />}
          {resource.data.map((item) => (
            <article className="panel" key={item.reviewId}>
              <Link to={'/products/' + item.productId}>{item.productName ?? 'Xem sản phẩm'}</Link>
              <p>
                {item.rating}/5 · {item.comment}
              </p>
              <small>{dateTime(item.createdAt)}</small>
              <button
                className="button outline"
                disabled={pending}
                onClick={async () => {
                  if (!confirm('Xóa đánh giá này?')) return
                  setPending(true)
                  try {
                    await httpApi.request(
                      '/customers/me/reviews/' + item.reviewId,
                      { method: 'DELETE' },
                      true,
                    )
                    resource.reload()
                  } catch (e) {
                    setNotice(errorText(e))
                  } finally {
                    setPending(false)
                  }
                }}
              >
                Xóa đánh giá
              </button>
            </article>
          ))}
        </>
      )}
    </div>
  )
}
