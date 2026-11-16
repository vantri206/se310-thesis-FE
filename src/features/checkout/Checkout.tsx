import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import type { AddressInput } from '../../services'
import type { PaymentMethod } from '../../domain'
import { demoPolicy, money } from '../../domain'
import { products, variants } from '../../seed'
import * as svc from '../../services'
import { Notice } from '../../components/feedback'
import { Breadcrumb } from '../../components/Breadcrumb'
import { Price } from '../../components/Price'
import { AddressFields } from '../../components/AddressFields'
import { errorText } from '../../lib/errorText'
import { blankAddress } from '../account/addressDefaults'

export function Checkout() {
  svc.useDemoState()
  const navigate = useNavigate()
  const user = svc.currentUser()
  const items = svc.selectedCartItems()
  const addresses = user ? svc.myAddresses() : []
  const [address, setAddress] = useState<AddressInput>(
    addresses.find((a) => a.isDefault) || addresses[0] || blankAddress,
  )
  const [saveAddress, setSaveAddress] = useState(false)
  const [payment, setPayment] = useState<PaymentMethod>('cod')
  const [coupon, setCoupon] = useState('')
  const [applied, setApplied] = useState('')
  const [note, setNote] = useState('')
  const [agree, setAgree] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  if (!user) return <Navigate to="/login?returnTo=%2Fcheckout" replace />
  if (!items.length && !busy) return <Navigate to="/cart" replace />
  let totals: ReturnType<typeof svc.quote> | undefined
  try {
    totals = svc.quote(items, applied)
  } catch {
    totals = undefined
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!agree) {
      setNotice('Vui lòng xác nhận chính sách đổi trả.')
      return
    }
    setBusy(true)
    try {
      const { isDefault: _default, ...snapshot } = address
      void _default
      const order = svc.placeOrder({
        address: snapshot,
        paymentMethod: payment,
        couponCode: applied,
        customerNote: note,
        idempotencyKey: crypto.randomUUID(),
      })
      if (saveAddress) svc.saveAddress(address)
      navigate(`/checkout/success/${order.orderCode}`)
    } catch (error) {
      setNotice(errorText(error))
      setBusy(false)
    }
  }
  return (
    <div className="container page">
      <Breadcrumb title="Thanh toán" />
      <div className="page-heading">
        <h1>Thanh toán</h1>
      </div>
      <form className="two-column" onSubmit={submit}>
        <div className="stack">
          <section className="panel">
            <h2>Thông tin nhận hàng</h2>
            {addresses.map((a) => (
              <label className="radio-card" key={a.id}>
                <input
                  type="radio"
                  name="saved-address"
                  checked={address.addressLine === a.addressLine}
                  onChange={() => setAddress(a)}
                />
                <span>
                  <strong>{a.recipientName}</strong> · {a.recipientPhone}
                  <small>
                    {a.addressLine}, {a.ward}, {a.district}, {a.province}
                  </small>
                </span>
              </label>
            ))}
            <AddressFields value={address} onChange={setAddress} />
            <label className="inline-check">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
              />{' '}
              Lưu địa chỉ này
            </label>
          </section>
          <section className="panel">
            <h2>Phương thức thanh toán</h2>
            <label className="radio-card">
              <input
                type="radio"
                name="payment"
                checked={payment === 'cod'}
                onChange={() => setPayment('cod')}
              />
              <span>
                <strong>Thanh toán khi nhận hàng (COD)</strong>
                <small>Chưa thu tiền ở bước đặt hàng.</small>
              </span>
            </label>
            <label className="radio-card">
              <input
                type="radio"
                name="payment"
                checked={payment === 'bank_transfer'}
                onChange={() => setPayment('bank_transfer')}
              />
              <span>
                <strong>Chuyển khoản ngân hàng</strong>
                <small>Đơn hàng sẽ chờ xác nhận thanh toán.</small>
              </span>
            </label>
          </section>
          <section className="panel">
            <label>
              Ghi chú cho đơn
              <textarea maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
          </section>
        </div>
        <aside className="summary-card">
          <h2>Đơn hàng của bạn</h2>
          {items.map((item) => {
            const v = variants.find((x) => x.id === item.variantId)!
            const p = products.find((x) => x.id === v.productId)!
            return (
              <div className="checkout-item" key={v.id}>
                <img src={v.imageUrl} alt={`${p.name} màu ${v.color}`} />
                <span>
                  <strong>{p.name}</strong>
                  <small>
                    {v.color} / {v.size} · SL {item.quantity}
                  </small>
                </span>
                <b>{money(v.price * item.quantity)}</b>
              </div>
            )
          })}
          <div className="coupon-row">
            <input
              aria-label="Mã giảm giá"
              placeholder="Mã giảm giá"
              value={coupon}
              onChange={(e) => setCoupon(e.target.value.toUpperCase())}
            />
            <button
              type="button"
              className="button outline"
              onClick={() => {
                try {
                  svc.couponDiscount(coupon, svc.quote(items, '').subtotal)
                  setApplied(coupon.trim())
                  setNotice('Đã áp dụng mã.')
                } catch (error) {
                  setNotice(errorText(error))
                }
              }}
            >
              Áp dụng
            </button>
          </div>
          {applied && (
            <button
              type="button"
              className="text-link"
              onClick={() => {
                setApplied('')
                setCoupon('')
              }}
            >
              Bỏ mã {applied}
            </button>
          )}
          <div className="summary-line">
            <span>Tạm tính</span>
            <span>{money(totals?.subtotal || 0)}</span>
          </div>
          <div className="summary-line">
            <span>Giảm giá</span>
            <span>−{money(totals?.discountAmount || 0)}</span>
          </div>
          <div className="summary-line">
            <span>Vận chuyển</span>
            <span>{money(totals?.shippingFee || 0)}</span>
          </div>
          <div className="summary-line total">
            <span>Tổng cộng</span>
            <Price value={totals?.totalAmount || 0} />
          </div>
          <p className="muted">
            Miễn phí ship từ {money(demoPolicy.freeShippingThreshold)} sau giảm.
          </p>
          <div className="policy-accept">
            <label className="inline-check">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />{' '}
              Tôi đã đọc và đồng ý
            </label>
            <Link to="/policies/returns" target="_blank" rel="noopener noreferrer">chính sách đổi trả</Link>.
          </div>
          <Notice text={notice} />
          <button className="button primary full" disabled={busy || !totals}>
            {busy ? 'Đang đặt...' : 'Đặt hàng'}
          </button>
        </aside>
      </form>
    </div>
  )
}
