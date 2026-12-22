import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Plus, Star, X } from 'lucide-react'
import { dataSource, type ProductDetail } from '../../api'
import { money } from '../../domain'
import { errorText } from '../../lib/errorText'
import { useApiSession } from '../../useApiSession'
import { addVariantToCart, fetchProductDetail, isVariantInStock } from './quickAddCart'

type ListingImage = {
  imageUrl: string | null
  altText: string | null
  colorId?: number | null
  focalX?: number
  focalY?: number
  srcset?: { w400?: string; w800?: string; w1200?: string } | null
}
export type ListingProduct = {
  productId: number
  slug: string | null
  name: string
  categoryName: string | null
  priceMin: number | null
  priceMax: number | null
  inStock: boolean
  image: ListingImage | null
  hoverImage: ListingImage | null
  colors: {
    colorId: number
    name: string
    hexCode: string
    slug?: string
    imageUrl?: string | null
  }[]
  compareAtPrice?: number | null
  discountPercent?: number | null
  ratingAverage?: number | null
  ratingCount?: number
}

const VISIBLE_SWATCHES = 5

function srcSetOf(image: ListingImage | null) {
  return image?.srcset
    ? Object.entries(image.srcset)
        .map(([key, url]) => url + ' ' + key.slice(1) + 'w')
        .join(', ')
    : undefined
}

export function ListingCard({ product }: { product: ListingProduct }) {
  const [colorId, setColorId] = useState<number | null>(null)
  const [detail, setDetail] = useState<ProductDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const [addingSize, setAddingSize] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [feedbackError, setFeedbackError] = useState(false)
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const session = useApiSession()
  const navigate = useNavigate()

  useEffect(() => () => clearTimeout(feedbackTimer.current), [])

  const picked = product.colors.find((color) => color.colorId === colorId)
  // A picked swatch shows that colour's photo; otherwise the card keeps its own photo pair.
  const image: ListingImage | null = picked?.imageUrl
    ? { imageUrl: picked.imageUrl, altText: product.name + ' - ' + picked.name }
    : product.image
  const hover = picked ? null : product.hoverImage
  const href = '/products/' + product.productId + (picked ? '?color=' + picked.colorId : '')
  const extra = product.colors.length - VISIBLE_SWATCHES
  const canQuickAdd = dataSource === 'api' && product.inStock

  const ensureDetail = () => {
    if (!canQuickAdd || detail || loadingDetail) return
    setLoadingDetail(true)
    fetchProductDetail(product.productId)
      .then((loaded) => setDetail(loaded))
      .catch(() => {})
      .finally(() => setLoadingDetail(false))
  }

  const variants = detail?.variants ?? []
  const activeColorName =
    picked?.name ??
    variants.find(isVariantInStock)?.color ??
    product.colors[0]?.name ??
    variants[0]?.color ??
    ''
  const uniqueSizes = [...new Set(variants.map((v) => v.size).filter((s): s is string => !!s))]

  const showTimedFeedback = (message: string, isError = false) => {
    clearTimeout(feedbackTimer.current)
    setFeedback(message)
    setFeedbackError(isError)
    feedbackTimer.current = setTimeout(() => {
      setFeedback('')
      setFeedbackError(false)
    }, 2200)
  }

  const handleQuickAdd = async (size: string) => {
    if (!detail || addingSize) return
    const variant = variants.find(
      (v) =>
        v.size === size &&
        (!activeColorName ||
          v.color === activeColorName ||
          (picked && v.colorId === picked.colorId)),
    )
    if (!variant || !isVariantInStock(variant)) return
    setAddingSize(size)
    try {
      const result = await addVariantToCart({
        product,
        detail,
        variant,
        userRole: session.user?.role,
        quantity: 1,
      })
      if (result === 'login_required') {
        navigate('/login?returnTo=' + encodeURIComponent('/products/' + product.productId))
        return
      }
      showTimedFeedback('Đã thêm ✓')
    } catch (error) {
      showTimedFeedback(errorText(error), true)
    } finally {
      setAddingSize(null)
    }
  }

  return (
    <article className="product-card">
      <div
        className={'product-photo' + (quickOpen ? ' quick-open' : '')}
        onPointerEnter={() => ensureDetail()}
        onFocus={() => ensureDetail()}
      >
        <Link className="product-photo-link" to={href} aria-label={product.name}>
          {image?.imageUrl && (
            <img
              src={image.imageUrl}
              srcSet={srcSetOf(image)}
              sizes="(max-width:600px) 50vw, (max-width:1100px) 33vw, 25vw"
              alt={image.altText ?? product.name}
              style={{
                objectPosition: `${(image.focalX ?? 0.5) * 100}% ${(image.focalY ?? 0.5) * 100}%`,
              }}
              loading="lazy"
            />
          )}
          {hover?.imageUrl && (
            <img
              className="hover-photo"
              src={hover.imageUrl}
              srcSet={srcSetOf(hover)}
              sizes="(max-width:600px) 50vw, (max-width:1100px) 33vw, 25vw"
              alt=""
              aria-hidden="true"
              loading="lazy"
            />
          )}
          {!product.inStock ? (
            <span className="photo-badge">Hết hàng</span>
          ) : product.discountPercent ? (
            <span className="photo-badge sale">-{product.discountPercent}%</span>
          ) : null}
        </Link>

        {canQuickAdd && (
          <>
            <button
              type="button"
              className="quick-add-trigger"
              aria-label={quickOpen ? 'Đóng chọn size nhanh' : 'Thêm nhanh vào giỏ'}
              aria-expanded={quickOpen}
              onClick={() => {
                ensureDetail()
                setQuickOpen((prev) => !prev)
              }}
            >
              {quickOpen ? <X size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
            </button>

            <div className="quick-add-bar" aria-label="Thêm nhanh theo kích thước">
              <div className="quick-add-head">
                <span>{feedback ? feedback : 'Thêm nhanh'}</span>
                {activeColorName && !feedback && <small>{activeColorName}</small>}
              </div>
              {feedback && !feedbackError ? (
                <div className="quick-add-done">
                  <Check size={14} aria-hidden="true" /> Đã thêm vào giỏ hàng
                </div>
              ) : feedback && feedbackError ? (
                <div className="quick-add-error">{feedback}</div>
              ) : loadingDetail && !detail ? (
                <div className="quick-add-loading">Đang tải size…</div>
              ) : uniqueSizes.length > 0 ? (
                <div className="quick-add-sizes">
                  {uniqueSizes.map((size) => {
                    const matched = variants.find(
                      (v) =>
                        v.size === size &&
                        (!activeColorName ||
                          v.color === activeColorName ||
                          (picked && v.colorId === picked.colorId)),
                    )
                    const available = matched ? isVariantInStock(matched) : false
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={!available || addingSize !== null}
                        aria-label={`Thêm size ${size}`}
                        onClick={() => void handleQuickAdd(size)}
                      >
                        {addingSize === size ? '…' : size}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="quick-add-loading">Chọn màu để xem size</div>
              )}
            </div>
          </>
        )}
      </div>

      {product.colors.length > 0 && (
        <div className="swatches" role="group" aria-label={'Màu của ' + product.name}>
          {product.colors.slice(0, VISIBLE_SWATCHES).map((color) => (
            <button
              key={color.colorId}
              type="button"
              title={color.name}
              aria-label={color.name}
              aria-pressed={color.colorId === colorId}
              className={color.colorId === colorId ? 'active' : ''}
              onClick={() => setColorId(color.colorId === colorId ? null : color.colorId)}
            >
              <i style={{ background: color.hexCode }} />
            </button>
          ))}
          {extra > 0 && <span className="swatch-more">+{extra} màu</span>}
        </div>
      )}
      <small>{product.categoryName}</small>
      <h3>
        <Link to={href}>{product.name}</Link>
      </h3>
      {product.priceMin !== null && (
        <p className="card-price">
          <strong>
            {product.priceMax !== product.priceMin ? 'Từ ' : ''}
            {money(product.priceMin)}
          </strong>
          {product.compareAtPrice ? <s>{money(product.compareAtPrice)}</s> : null}
        </p>
      )}
      {product.ratingCount ? (
        <p className="card-rating" aria-label={`Đánh giá ${product.ratingAverage} trên 5`}>
          <Star size={13} aria-hidden="true" />
          {product.ratingAverage?.toLocaleString('vi')} <span>({product.ratingCount})</span>
        </p>
      ) : null}
    </article>
  )
}
