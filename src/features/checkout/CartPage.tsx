import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { money } from '../../domain'
import * as svc from '../../services'
import { Notice, Empty } from '../../components/feedback'
import { Breadcrumb } from '../../components/Breadcrumb'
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
    <div className="container page">
      <Breadcrumb title="Giỏ hàng" />
      <div className="page-heading">
        <h1>Giỏ hàng</h1>
      </div>
      {rows.length ? (
        <div className="two-column">
          <div className="stack">
            {rows.map(({ item, variant, product }) => (
              <article className="cart-row panel" key={variant.id}>
                <input
                  aria-label={`Chọn ${product.name}`}
                  type="checkbox"
                  checked={item.selected}
                  onChange={(e) => svc.selectCartItem(variant.id, e.target.checked)}
                />
                <Link to={`/products/${product.id}`}>
                  <img src={variant.imageUrl} alt={`${product.name} màu ${variant.color}`} />
                </Link>
                <div>
                  <Link to={`/products/${product.id}`}>
                    <strong>{product.name}</strong>
                  </Link>
                  <p>
                    {variant.color} / {variant.size} · {variant.sku}
                  </p>
                  <Price value={variant.price} />
                  {variant.price !== item.priceAtAdd && (
                    <small className="warning">Giá đã thay đổi.</small>
                  )}
                  {item.quantity > svc.stockAvailable(variant) && (
                    <small className="warning">
                      Chỉ còn {svc.stockAvailable(variant)} sản phẩm.
                    </small>
                  )}
                  <div className="button-row">
                    <div className="stepper">
                      <button
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          run(() => svc.setCartQuantity(variant.id, item.quantity - 1))
                        }
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        disabled={item.quantity >= svc.stockAvailable(variant)}
                        onClick={() =>
                          run(() => svc.setCartQuantity(variant.id, item.quantity + 1))
                        }
                      >
                        +
                      </button>
                    </div>
                    <button
                      className="text-link"
                      onClick={() => {
                        if (confirm('Xóa sản phẩm khỏi giỏ?'))
                          run(() => svc.removeCartItem(variant.id))
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                </div>
                <b>{money(variant.price * item.quantity)}</b>
              </article>
            ))}
          </div>
          <aside className="summary-card">
            <h2>Tóm tắt đơn hàng</h2>
            <div className="summary-line">
              <span>Sản phẩm được chọn</span>
              <Price value={subtotal} />
            </div>
            <p className="muted">Phí vận chuyển và mã giảm giá tính tại checkout.</p>
            <Notice text={notice} />
            {subtotal > 0 ? (
              <Link className="button primary full" to="/checkout">
                Tiến hành đặt hàng <ArrowRight size={17} />
              </Link>
            ) : (
              <button className="button primary full" disabled>
                Chọn sản phẩm để mua
              </button>
            )}
            <Link to="/products" className="text-link">
              Tiếp tục mua sắm
            </Link>
          </aside>
        </div>
      ) : (
        <Empty title="Giỏ hàng đang trống" to="/products" />
      )}
    </div>
  )
}
