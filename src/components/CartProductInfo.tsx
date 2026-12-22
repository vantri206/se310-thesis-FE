import '../features/checkout/cart.css'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, Trash2 } from 'lucide-react'
import { money } from '../domain'

function CartImage({ src, name }: { src?: string | null; name: string }) {
  const [failed, setFailed] = useState(false)
  return src && !failed ? (
    <img src={src} alt={name} loading="lazy" onError={() => setFailed(true)} />
  ) : (
    <span className="cart-product-placeholder">
      <ShoppingBag aria-hidden="true" />
      <small>Chưa có ảnh</small>
    </span>
  )
}

export function CartHeading() {
  return (
    <div className="cart-page-heading">
      <h1>Giỏ hàng của bạn</h1>
      <Link to="/products">Tiếp tục mua sắm</Link>
    </div>
  )
}

export function CartColumns() {
  return (
    <div className="cart-list-columns" aria-hidden="true">
      <span>Sản phẩm</span>
      <span>Số lượng</span>
      <span>Tổng</span>
    </div>
  )
}

type CartProduct = {
  productId: string | number
  name: string
  imageUrl?: string | null
  color: string
  size: string
  unitPrice: number | null
  extra?: { label: string; value?: string | null }[]
}

export function CartProductInfo({
  productId,
  name,
  imageUrl,
  color,
  size,
  unitPrice,
  extra,
}: CartProduct) {
  const to = '/products/' + encodeURIComponent(productId)
  return (
    <div className="cart-product-details">
      <Link to={to} className="cart-product-image" aria-label={'Xem ' + name}>
        <CartImage key={imageUrl} src={imageUrl} name={name + (color ? ' · ' + color : '')} />
      </Link>
      <div className="cart-product-content">
        <Link to={to} className="cart-product-title">
          {name}
        </Link>
        <p className="cart-product-unit-price">
          <span className="sr-only">Đơn giá: </span>
          {unitPrice === null ? 'Chưa có giá' : money(unitPrice)}
        </p>
        <dl className="cart-product-specs">
          <div>
            <dt>Size:</dt>
            <dd>{size || 'Chưa có thông tin'}</dd>
          </div>
          <div>
            <dt>Màu:</dt>
            <dd>{color || 'Chưa có thông tin'}</dd>
          </div>
          {extra
            ?.filter((detail) => detail.value)
            .map((detail) => (
              <div key={detail.label}>
                <dt>{detail.label}:</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
        </dl>
      </div>
    </div>
  )
}

export function CartLine({
  quantity,
  total,
  pending = false,
  increaseDisabled = false,
  selected,
  onSelect,
  onDecrease,
  onIncrease,
  onRemove,
  selectionLabel = 'Chọn thanh toán',
  children,
  ...product
}: CartProduct & {
  quantity: number
  total: number
  pending?: boolean
  increaseDisabled?: boolean
  selected?: boolean
  onSelect?: (selected: boolean) => void
  onDecrease: () => void
  onIncrease: () => void
  onRemove?: () => void
  selectionLabel?: string
  children?: ReactNode
}) {
  return (
    <article className="cart-list-row" aria-label={product.name}>
      <div className="cart-list-product">
        <CartProductInfo {...product} />
        {onSelect && (
          <label className="cart-select-item">
            <input
              type="checkbox"
              checked={selected}
              disabled={pending}
              onChange={(event) => onSelect(event.target.checked)}
              aria-label={selectionLabel + ' ' + product.name}
            />
            {selectionLabel}
          </label>
        )}
        {children && <div className="cart-line-notices">{children}</div>}
      </div>
      <div className="cart-line-actions">
        <div className="cart-quantity" role="group" aria-label={'Số lượng ' + product.name}>
          <button
            type="button"
            disabled={pending || quantity <= 1}
            onClick={onDecrease}
            aria-label={'Giảm số lượng ' + product.name}
          >
            −
          </button>
          <span aria-live="polite" aria-atomic="true">
            {quantity}
          </span>
          <button
            type="button"
            disabled={pending || increaseDisabled}
            onClick={onIncrease}
            aria-label={'Tăng số lượng ' + product.name}
          >
            +
          </button>
        </div>
        {onRemove && (
          <button
            type="button"
            className="cart-remove"
            disabled={pending}
            onClick={onRemove}
            aria-label={'Xóa ' + product.name + ' khỏi giỏ'}
            title="Xóa sản phẩm"
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="cart-line-total">
        <span className="cart-total-label">Tổng </span>
        {money(total)}
      </p>
    </article>
  )
}
