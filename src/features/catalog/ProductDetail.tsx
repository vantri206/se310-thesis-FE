import { RatingStars } from '../../components/RatingStars'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { dateTime, demoPolicy, suitableForOptions } from '../../domain'
import { categories, products, sizeCharts } from '../../seed'
import * as svc from '../../services'
import { Modal } from '../../components/Modal'
import { Notice } from '../../components/feedback'
import { Breadcrumb } from '../../components/Breadcrumb'
import { Price } from '../../components/Price'
import { ProductCard } from '../../components/ProductCard'
import { errorText } from '../../lib/errorText'
import { NotFound } from '../../pages/NotFound'

export function ProductDetail() {
  const { productId = '' } = useParams()
  svc.useDemoState()
  const product = svc.getProduct(productId)
  const [color, setColor] = useState('')
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [image, setImage] = useState(0)
  const [chart, setChart] = useState(false)
  const [notice, setNotice] = useState('')
  const [reviewRating, setReviewRating] = useState(0)
  useEffect(() => {
    if (productId && svc.getProduct(productId)) svc.recordEvent('view', productId)
  }, [productId])
  if (!product) return <NotFound />
  const list = svc.productVariants(product.id)
  const chosen = list.find((v) => v.size === size && v.color === color)
  const colors = [...new Map(list.map((v) => [v.color, v.hex])).entries()]
  const reviews = svc.productReviews(product.id)
  const selectedSizeInfo = sizeCharts
    .find((c) => c.id === product.sizeChartId)
    ?.items.find((x) => x.sizeLabel === size)
  return (
    <div className="container page">
      <Breadcrumb title={product.name} />
      <div className="product-detail">
        <div className="gallery">
          <div className="gallery-main">
            <img src={product.imageUrls[image] || product.imageUrls[0]} alt={product.name} />
          </div>
          <div className="gallery-thumbs">
            {product.imageUrls.map((url, i) => (
              <button key={url} className={i === image ? 'active' : ''} onClick={() => setImage(i)}>
                <img src={url} alt={`${product.name} góc ${i + 1}`} />
              </button>
            ))}
          </div>
        </div>
        <div className="buy-panel">
          <p className="eyebrow">{categories.find((c) => c.id === product.categoryId)?.name}</p>
          <h1>{product.name}</h1>
          <p className="muted">
            ★{' '}
            {reviews.length
              ? (reviews.reduce((n, r) => n + r.rating, 0) / reviews.length).toFixed(1)
              : 'Chưa có đánh giá'}{' '}
            · {reviews.length} nhận xét
          </p>
          <div className="detail-price">
            <Price value={chosen?.price ?? svc.productPrice(product.id)} />
          </div>
          <p className="product-material">Chất liệu: {product.material}</p>
          <div className="choice">
            <strong>Màu sắc {color && `— ${color}`}</strong>
            <div className="color-options">
              {colors.map(([name, hex]) => (
                <button
                  key={name}
                  className={color === name ? 'active' : ''}
                  title={name}
                  aria-label={name}
                  onClick={() => {
                    setColor(name)
                    setImage(
                      Math.max(
                        0,
                        colors.findIndex(([colorName]) => colorName === name),
                      ),
                    )
                    setSize('')
                    setQty(1)
                  }}
                >
                  <i style={{ background: hex }} />
                </button>
              ))}
            </div>
          </div>
          <div className="choice">
            <div className="section-head">
              <strong>Kích thước {size && `— ${size}`}</strong>
              <button className="text-link" onClick={() => setChart(true)}>
                Bảng kích thước
              </button>
            </div>
            <div className="size-options">
              {[...new Set(list.map((v) => v.size))].map((s) => {
                const v = list.find((x) => x.color === color && x.size === s)
                return (
                  <button
                    key={s}
                    className={size === s ? 'active' : ''}
                    disabled={!!color && (!v || svc.stockAvailable(v) === 0)}
                    onClick={() => {
                      setSize(s)
                      setQty(1)
                    }}
                  >
                    {s}
                  </button>
                )
              })}
            </div>
            {selectedSizeInfo && (
              <p className="size-fit-note">
                Size {size}: cao {selectedSizeInfo.heightMinCm}–{selectedSizeInfo.heightMaxCm} cm ·
                nặng {selectedSizeInfo.weightMinKg}–{selectedSizeInfo.weightMaxKg} kg
              </p>
            )}
          </div>
          <p className="muted">
            {chosen
              ? svc.stockAvailable(chosen) > 0
                ? `Còn ${svc.stockAvailable(chosen)} sản phẩm · SKU ${chosen.sku}`
                : 'Hết hàng'
              : 'Vui lòng chọn màu và kích thước'}
          </p>
          <div className="purchase-row">
            <div className="stepper">
              <button disabled={qty <= 1} onClick={() => setQty(qty - 1)}>
                −
              </button>
              <span>{qty}</span>
              <button
                disabled={!chosen || qty >= svc.stockAvailable(chosen)}
                onClick={() => setQty(qty + 1)}
              >
                +
              </button>
            </div>
            <button
              className="button primary"
              disabled={!chosen || svc.stockAvailable(chosen) === 0}
              onClick={() => {
                try {
                  svc.addCartItem(chosen!.id, qty)
                  setNotice('Đã thêm vào giỏ hàng.')
                } catch (e) {
                  setNotice(errorText(e))
                }
              }}
            >
              Thêm vào giỏ <ShoppingBag size={17} />
            </button>
          </div>
          <Notice text={notice} />
          {notice.includes('Đã thêm') && (
            <Link className="text-link" to="/cart">
              Xem giỏ hàng →
            </Link>
          )}
          <div className="benefits">
            <p>✓ Chọn kích thước và màu sắc phù hợp với bạn</p>
            <p>
              ✓ <Link to="/policies/returns">Đổi trả trong {demoPolicy.returnWindowDays} ngày</Link>
            </p>
          </div>
        </div>
      </div>
      <section className="section">
        <div className="product-story">
          <div>
            <p className="eyebrow">CHI TIẾT SẢN PHẨM</p>
            <h2>Thông tin sản phẩm</h2>
            <p>{product.description}</p>
            <dl className="product-facts">
              <div>
                <dt>Chất liệu vải</dt>
                <dd>{product.material}</dd>
              </div>
              <div>
                <dt>Phù hợp</dt>
                <dd>
                  {suitableForOptions
                    .filter((option) => product.suitableFor.includes(option.value))
                    .map((option) => option.label)
                    .join(', ')}
                </dd>
              </div>
              <div>
                <dt>Bảo quản</dt>
                <dd>{product.careInstructions}</dd>
              </div>
            </dl>
          </div>
          <img
            src={product.imageUrls[1] || product.imageUrls[0]}
            alt={`${product.name} - chi tiết trang phục`}
            loading="lazy"
          />
        </div>
      </section>
      <section className="product-reviews" id="reviews">
        <div className="product-reviews-heading">
          <h2>Đánh giá sản phẩm</h2>
          <Link className="button outline" to="/account/reviews">
            Đánh giá của tôi
          </Link>
        </div>
        <div className="rating-overview">
          <div className="rating-score">
            <div>
              <strong>
                {reviews.length
                  ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toLocaleString(
                      'vi-VN',
                      { maximumFractionDigits: 1 },
                    )
                  : '—'}
              </strong>
              <span> / 5</span>
            </div>
            <RatingStars
              large
              value={
                reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0
              }
            />
            <small>{reviews.length} đánh giá</small>
          </div>
          <div className="rating-filter-list" role="group" aria-label="Lọc đánh giá">
            <button aria-pressed={reviewRating === 0} onClick={() => setReviewRating(0)}>
              Tất cả ({reviews.length})
            </button>
            {[5, 4, 3, 2, 1].map((star) => (
              <button
                key={star}
                aria-pressed={reviewRating === star}
                onClick={() => setReviewRating(star)}
              >
                {star} sao ({reviews.filter((r) => r.rating === star).length})
              </button>
            ))}
          </div>
        </div>
        {reviews
          .filter((r) => !reviewRating || r.rating === reviewRating)
          .map((review) => (
            <article className="public-review" key={review.id}>
              <div className="review-avatar" aria-hidden="true">
                K
              </div>
              <div className="public-review-content">
                <strong>Khách hàng</strong>
                <RatingStars value={review.rating} />
                <time>{dateTime(review.createdAt)}</time>
                <p>{review.comment}</p>
              </div>
            </article>
          ))}
        {!reviews.some((r) => !reviewRating || r.rating === reviewRating) && (
          <div className="customer-empty-note">
            <h3>
              {reviews.length
                ? 'Chưa có đánh giá phù hợp với bộ lọc'
                : 'Hãy là người đầu tiên chia sẻ trải nghiệm'}
            </h3>
            <p>Đánh giá của bạn giúp khách hàng khác chọn mua phù hợp.</p>
          </div>
        )}
      </section>
      <section className="section">
        <div className="section-head">
          <h2>Có thể bạn thích</h2>
          <Link to="/products">Xem thêm →</Link>
        </div>
        <div className="product-grid">
          {products
            .filter((p) => p.active && p.categoryId === product.categoryId && p.id !== product.id)
            .slice(0, 4)
            .map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
        </div>
      </section>
      {chart && (
        <Modal
          title={sizeCharts.find((c) => c.id === product.sizeChartId)?.name || 'Bảng kích thước'}
          onDismiss={() => setChart(false)}
          className="size-chart-modal"
        >
          <p>
            Chọn theo chiều cao, cân nặng và số đo cơ thể. Nếu ở giữa hai size, hãy cân nhắc phom
            dáng bạn thích.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Chiều cao</th>
                  <th>Cân nặng</th>
                  <th>Ngực</th>
                  <th>Eo</th>
                  <th>Hông</th>
                  <th>Dài</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {sizeCharts
                  .find((c) => c.id === product.sizeChartId)
                  ?.items.map((item) => (
                    <tr key={item.sizeLabel}>
                      <td>{item.sizeLabel}</td>
                      <td>
                        {item.heightMinCm}–{item.heightMaxCm} cm
                      </td>
                      <td>
                        {item.weightMinKg}–{item.weightMaxKg} kg
                      </td>
                      <td>{item.chestCm || '—'}</td>
                      <td>{item.waistCm}</td>
                      <td>{item.hipCm}</td>
                      <td>{item.lengthCm}</td>
                      <td>{item.notes}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  )
}
