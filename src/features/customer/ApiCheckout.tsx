import { ProductSnapshot } from '../../components/CustomerUI'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Address } from '../../domain'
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
  if (!cart.data.items.some((item) => item.selected))
    return (
      <div className="container page">
        <Empty title="Giỏ hàng trống" to="/products" />
      </div>
    )
  if (cart.data.items.some((item) => item.selected && !item.isPurchasable))
    return (
      <div className="container page">
        <Notice text="Giỏ hàng có sản phẩm không còn khả dụng. Vui lòng kiểm tra lại." />
        <Link to="/cart">Về giỏ hàng</Link>
      </div>
    )
  return <CheckoutCoupons key={JSON.stringify(cart.data.items)} cart={cart.data} />
}
function CheckoutCoupons({ cart }: { cart: ApiCart }) {
  const policies = useApiResource<{
    shippingFee: number
    freeShippingThreshold: number
    bankTransfer: { accountNumber: string } | null
  }>('/storefront/policies')
  const shipping = policies.data
    ? cart.selectedSubtotal >= policies.data.freeShippingThreshold
      ? 0
      : policies.data.shippingFee
    : undefined
  const navigate = useNavigate()
  const addresses = useApiResource<(Address & { addressId: number })[]>(
    '/customers/me/addresses',
    true,
  )
  const [selection, setSelection] = useState<{ code?: string; userCouponId?: number }>({})
  const [purchaseKey] = useState(() => crypto.randomUUID())
  const [options, setOptions] = useState<CouponOption[]>()
  const [quote, setQuote] = useState<CouponQuote>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [revision, setRevision] = useState(0)
  const [code, setCode] = useState('')
  const items = cart.items
    .filter((item) => item.selected)
    .map((item) => ({ variantId: item.variantId, quantity: item.quantity }))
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
    setSelection({})
    try {
      setQuote(
        await httpApi.request<CouponQuote>(
          '/coupons/validate',
          { method: 'POST', body: JSON.stringify({ ...selection, items }) },
          true,
        ),
      )
      setSelection(selection)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setPending(false)
    }
  }
  return (
    <div className="container page checkout-page">
      <h1>Thanh toán</h1>
      <div className="form-grid checkout-grid">
        <section>
          {cart.items
            .filter((item) => item.selected)
            .map((item) => (
              <article className="panel checkout-product" key={item.variantId}>
                <ProductSnapshot item={item} />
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
            <div className="checkout-vouchers">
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
            </div>
          </section>
        </section>
        <aside className="panel">
          <h2>Tóm tắt</h2>
          <p>Tạm tính {money(cart.selectedSubtotal)}</p>
          {!quote && shipping !== undefined && (
            <>
              <p>Phí vận chuyển dự kiến {money(shipping)}</p>
              <h2>Tổng dự kiến {money(cart.selectedSubtotal + shipping)}</h2>
            </>
          )}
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
                  setSelection({})
                  setCode('')
                }}
              >
                Bỏ mã
              </button>
            </>
          )}
          <Notice text={addresses.error ?? ''} />
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (pending) return
              const form = new FormData(e.currentTarget)
              setPending(true)
              setError('')
              try {
                const result = await httpApi.request<{ orderCode: string }>(
                  '/orders',
                  {
                    method: 'POST',
                    headers: { 'Idempotency-Key': purchaseKey },
                    body: JSON.stringify({
                      ...selection,
                      addressId: Number(form.get('addressId')),
                      paymentMethod: String(form.get('paymentMethod')),
                      customerNote: String(form.get('customerNote')),
                    }),
                  },
                  true,
                )
                navigate('/account/orders/' + encodeURIComponent(result.orderCode))
              } catch (e) {
                setError(errorText(e))
              } finally {
                setPending(false)
              }
            }}
          >
            <label>
              Địa chỉ nhận hàng
              <select
                key={addresses.data ? 'ready' : 'loading'}
                name="addressId"
                required
                defaultValue={
                  (addresses.data?.find((a) => a.isDefault) ?? addresses.data?.[0])?.addressId ?? ''
                }
              >
                <option value="">Chọn địa chỉ</option>
                {addresses.data?.map((a) => (
                  <option key={a.addressId} value={a.addressId}>
                    {a.recipientName} · {a.recipientPhone} · {a.addressLine}, {a.ward}, {a.district}
                    , {a.province}
                  </option>
                ))}
              </select>
            </label>
            <Link to="/account/addresses">Thêm/sửa địa chỉ</Link>
            <label>
              Thanh toán
              <select name="paymentMethod">
                <option value="cod">Khi nhận hàng (COD)</option>
                <option value="bank_transfer" disabled={!policies.data?.bankTransfer}>
                  Chuyển khoản ngân hàng
                </option>
              </select>
            </label>
            {policies.data && !policies.data.bankTransfer && (
              <p>Chuyển khoản chưa khả dụng. Vui lòng chọn thanh toán khi nhận hàng.</p>
            )}
            <label>
              Ghi chú
              <textarea name="customerNote" maxLength={500} />
            </label>
            {!quote && <p>Phí vận chuyển và tổng tiền được xác nhận khi tạo đơn.</p>}
            <button className="button primary" disabled={pending || !addresses.data?.length}>
              Đặt hàng
            </button>
          </form>
          <Link to="/cart">Về giỏ hàng</Link>
        </aside>
      </div>
    </div>
  )
}
