import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { httpApi, couponMessage, type ApiCart } from '../../api'
import { useApiResource } from '../../useApiResource'
import { Notice, Empty } from '../../components/feedback'
import { money } from '../../domain'
import { errorText } from '../../lib/errorText'
import type { CouponOption, CouponQuote } from '../../customerTypes'

export function ApiCheckout() {
  const cart = useApiResource<ApiCart>('/cart', true)
  if (cart.error)
    return (
      <div className="container page">
        <Notice text={cart.error} />
        <button onClick={cart.reload}>Thử lại</button>
      </div>
    )
  if (!cart.data)
    return (
      <p className="container page" role="status">
        Đang tải giỏ hàng…
      </p>
    )
  if (!cart.data.items.length)
    return (
      <div className="container page">
        <Empty title="Giỏ hàng trống" to="/products" />
      </div>
    )
  if (cart.data.items.some((item) => !item.isPurchasable))
    return (
      <div className="container page">
        <Notice text="Giỏ hàng có sản phẩm không còn khả dụng. Vui lòng kiểm tra lại." />
        <Link to="/cart">Về giỏ hàng</Link>
      </div>
    )
  return <CheckoutCoupons key={JSON.stringify(cart.data.items)} cart={cart.data} />
}
function CheckoutCoupons({ cart }: { cart: ApiCart }) {
  const [options, setOptions] = useState<CouponOption[]>()
  const [quote, setQuote] = useState<CouponQuote>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [revision, setRevision] = useState(0)
  const [code, setCode] = useState('')
  const items = cart.items.map((item) => ({ variantId: item.variantId, quantity: item.quantity }))
  const serialized = JSON.stringify(items)
  useEffect(() => {
    const controller = new AbortController()
    httpApi
      .request<CouponOption[]>(
        '/coupons/applicable',
        {
          method: 'POST',
          body: JSON.stringify({ items: JSON.parse(serialized) }),
          signal: controller.signal,
        },
        true,
      )
      .then((value) => {
        if (!controller.signal.aborted) setOptions(value)
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorText(e))
      })
    return () => controller.abort()
  }, [serialized, revision])
  const apply = async (selection: { code?: string; userCouponId?: number }) => {
    if (pending) return
    setPending(true)
    setError('')
    setQuote(undefined)
    try {
      setQuote(
        await httpApi.request<CouponQuote>(
          '/coupons/validate',
          { method: 'POST', body: JSON.stringify({ ...selection, items }) },
          true,
        ),
      )
    } catch (e) {
      setError(errorText(e))
    } finally {
      setPending(false)
    }
  }
  return (
    <div className="container page">
      <h1>Ưu đãi cho giỏ hàng</h1>
      <div className="form-grid">
        <section>
          {cart.items.map((item) => (
            <article className="panel" key={item.variantId}>
              <strong>{item.productName}</strong>
              <p>
                {item.size} · {item.color} × {item.quantity}
              </p>
              <p>{money(item.lineTotal)}</p>
            </article>
          ))}
          <section className="panel">
            <h2>Chọn voucher</h2>
            <form
              className="button-row"
              onSubmit={(e) => {
                e.preventDefault()
                void apply({ code: code.trim() })
              }}
            >
              <label>
                Mã khuyến mãi
                <input required value={code} onChange={(e) => setCode(e.target.value)} />
              </label>
              <button className="button outline" disabled={pending}>
                Áp mã
              </button>
            </form>
            <Notice text={error} />
            {error && !options && (
              <button
                onClick={() => {
                  setError('')
                  setRevision((value) => value + 1)
                }}
              >
                Thử lại
              </button>
            )}
            {!options && !error && <p role="status">Đang tìm ưu đãi…</p>}
            {options?.length === 0 && <p>Chưa có mã phù hợp.</p>}
            {options?.map((option) => (
              <article
                key={option.source + ':' + (option.userCouponId ?? option.coupon.couponId)}
                className="panel"
              >
                <strong>{option.coupon.code}</strong>
                <p>{option.coupon.summary}</p>
                {!option.eligible ? (
                  <p>{couponMessage(option.reason)}</p>
                ) : (
                  <p>Tiết kiệm {money(option.discountAmount + option.shippingDiscount)}</p>
                )}
                <button
                  className="button outline"
                  disabled={pending || !option.eligible}
                  onClick={() =>
                    void apply(
                      option.source === 'wallet'
                        ? { userCouponId: option.userCouponId! }
                        : { code: option.coupon.code },
                    )
                  }
                >
                  Chọn mã
                </button>
              </article>
            ))}
          </section>
        </section>
        <aside className="panel">
          <h2>Tóm tắt</h2>
          <p>Tạm tính {money(cart.subtotal)}</p>
          {quote && (
            <>
              <p>Mã áp dụng {quote.coupon.code}</p>
              <p>Giảm giá {money(quote.discountAmount)}</p>
              <p>Phí vận chuyển {money(quote.shippingFee)}</p>
              <p>Giảm phí vận chuyển {money(quote.shippingDiscount)}</p>
              <h2>Tổng {money(quote.total)}</h2>
              <button
                className="text-link"
                onClick={() => {
                  setQuote(undefined)
                  setCode('')
                }}
              >
                Bỏ mã
              </button>
            </>
          )}
          <p>
            Chức năng tạo đơn đang được hoàn thiện. Bạn có thể kiểm tra ưu đãi và tổng tiền tại đây.
          </p>
          <Link to="/cart">Về giỏ hàng</Link>
        </aside>
      </div>
    </div>
  )
}
