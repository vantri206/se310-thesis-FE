import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { CartColumns, CartHeading, CartLine } from '../../components/CartProductInfo'
import * as svc from '../../services'
import { Notice, Empty } from '../../components/feedback'
import { Price } from '../../components/Price'
import { errorText } from '../../lib/errorText'

export function CartPage() {
  svc.useDemoState()
  const rows = svc.cartDetails()
  const subtotal = rows
    .filter((x) => x.item.selected)
    .reduce((n, x) => n + x.variant.price * x.item.quantity, 0)
  const [notice, setNotice] = useState('')
  const run = (action: () => void) => {
    try {
      action()
      setNotice('Giỏ hàng đã cập nhật.')
    } catch (e) {
      setNotice(errorText(e))
    }
  }
  return (
    <div className="container page cart-page">
      <CartHeading />
      {rows.length ? (
        <>
          <CartColumns />
          {rows.map(({ item, variant, product }) => (
            <CartLine
              key={variant.id}
              productId={product.id}
              name={product.name}
              imageUrl={variant.imageUrl}
              color={variant.color}
              size={variant.size}
              unitPrice={variant.price}
              quantity={item.quantity}
              total={variant.price * item.quantity}
              selected={item.selected}
              extra={[
                { label: 'SKU', value: variant.sku },
                { label: 'Chất liệu', value: product.material },
              ]}
              onSelect={(selected) => svc.selectCartItem(variant.id, selected)}
              increaseDisabled={item.quantity >= svc.stockAvailable(variant)}
              onDecrease={() => run(() => svc.setCartQuantity(variant.id, item.quantity - 1))}
              onIncrease={() => run(() => svc.setCartQuantity(variant.id, item.quantity + 1))}
              onRemove={() => {
                if (confirm('Xóa sản phẩm khỏi giỏ?')) run(() => svc.removeCartItem(variant.id))
              }}
            >
              {variant.price !== item.priceAtAdd && (
                <small className="warning">Giá đã thay đổi.</small>
              )}
              {item.quantity > svc.stockAvailable(variant) && (
                <small className="warning">Chỉ còn {svc.stockAvailable(variant)} sản phẩm.</small>
              )}
            </CartLine>
          ))}
          <aside className="cart-checkout-summary" aria-label="Tóm tắt đơn hàng">
            <p className="cart-checkout-total">
              Sản phẩm được chọn <Price value={subtotal} />
            </p>
            <p className="muted">Phí vận chuyển và mã giảm giá tính tại checkout.</p>
            <Notice text={notice} />
            {subtotal > 0 ? (
              <Link className="button primary" to="/checkout">
                Tiến hành đặt hàng <ArrowRight size={17} />
              </Link>
            ) : (
              <button className="button primary" disabled>
                Chọn sản phẩm để mua
              </button>
            )}
          </aside>
        </>
      ) : (
        <Empty title="Giỏ hàng đang trống" to="/products" />
      )}
    </div>
  )
}
