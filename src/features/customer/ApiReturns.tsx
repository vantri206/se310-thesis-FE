import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { httpApi } from '../../api'
import { useApiResource } from '../../useApiResource'
import { AccountFrame } from '../../layouts/AccountFrame'
import { Empty, Notice } from '../../components/feedback'
import { dateTime, money } from '../../domain'
import { label } from '../../lib/labels'
import { errorText } from '../../lib/errorText'
import { CustomerStatus, CustomerResource } from '../../components/CustomerUI'
import type { ReturnRow, ReturnDetail, ReturnableOrder } from '../../customerTypes'

export function ApiReturns() {
  const resource = useApiResource<ReturnRow[]>('/customers/me/returns', true)
  return (
    <AccountFrame title="Trả hàng">
      <Link className="button primary" to="/account/returns/new">
        Tạo yêu cầu trả hàng
      </Link>
      <p className="customer-page-description">
        Theo dõi tiến trình duyệt, nhận hàng và hoàn tiền cho từng yêu cầu.
      </p>
      <CustomerResource
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      {resource.data?.length === 0 && <Empty title="Chưa có yêu cầu trả hàng" />}
      {resource.data?.map((item) => (
        <article className="customer-surface customer-return-card" key={item.returnId}>
          <header>
            <Link to={'/account/returns/' + encodeURIComponent(item.returnCode)}>
              {item.returnCode}
            </Link>
            <CustomerStatus value={item.status} />
          </header>
          <p>
            Thuộc đơn{' '}
            <Link
              className="customer-inline-action"
              to={'/account/orders/' + encodeURIComponent(item.orderCode)}
            >
              {item.orderCode}
            </Link>
          </p>
          <p>
            {item.itemCount} sản phẩm · Ngày gửi: {dateTime(item.requestedAt)}
          </p>
          <div className="customer-order-total">
            Dự kiến hoàn <strong>{money(item.estimatedRefund)}</strong>
          </div>
          <div className="customer-order-actions">
            <Link
              className="button outline"
              to={'/account/returns/' + encodeURIComponent(item.returnCode)}
            >
              Theo dõi yêu cầu
            </Link>
          </div>
        </article>
      ))}
    </AccountFrame>
  )
}

export function ReturnContents({ detail }: { detail: ReturnDetail }) {
  return (
    <>
      <p>
        Đơn {detail.orderCode} · {label(detail.status)}
      </p>
      <p>Lý do {label(detail.reason)}</p>
      <p>{detail.description}</p>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>Biến thể</th>
              <th>Số lượng</th>
              <th>Dự kiến hoàn</th>
            </tr>
          </thead>
          <tbody>
            {detail.items.map((item) => (
              <tr key={item.orderItemId}>
                <td>{item.productName}</td>
                <td>
                  {item.sku} · {item.size} · {item.color}
                </td>
                <td>{item.quantity}</td>
                <td>{money(item.estimatedRefund)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>Tổng dự kiến hoàn {money(detail.estimatedRefund)}</p>
      {detail.refundAmount !== null && <p>Đã hoàn {money(detail.refundAmount)}</p>}
      {detail.rejectReason && <Notice text={detail.rejectReason} />}
      <h2>Lịch sử xử lý</h2>
      {detail.events.map((event, index) => (
        <p key={index}>
          {dateTime(event.at)} · {label(event.status)} · {event.note}
        </p>
      ))}
    </>
  )
}
export function ApiReturnDetail() {
  const { returnId = '' } = useParams()
  const resource = useApiResource<ReturnDetail>(
    '/customers/me/returns/' + encodeURIComponent(returnId),
    true,
  )
  return (
    <AccountFrame title={'Yêu cầu ' + returnId}>
      <Notice text={resource.error ?? ''} />
      {resource.error ? (
        <button onClick={resource.reload}>Thử lại</button>
      ) : !resource.data ? (
        <p role="status">Đang tải…</p>
      ) : (
        <section className="customer-surface">
          <ReturnContents detail={resource.data} />
        </section>
      )}
    </AccountFrame>
  )
}
export function ApiNewReturn() {
  const [params, setParams] = useSearchParams()
  const [code, setCode] = useState(params.get('orderCode') ?? '')
  const selected = params.get('orderCode')
  return (
    <AccountFrame title="Tạo yêu cầu trả hàng">
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault()
          setParams({ orderCode: code.trim() })
        }}
      >
        <label>
          Mã đơn hàng
          <input value={code} required onChange={(e) => setCode(e.target.value)} />
        </label>
        <button className="button outline">Kiểm tra đơn hàng</button>
      </form>
      {selected && <ReturnForm key={selected} code={selected} />}
    </AccountFrame>
  )
}
function ReturnForm({ code }: { code: string }) {
  const resource = useApiResource<ReturnableOrder>(
    '/customers/me/orders/' + encodeURIComponent(code) + '/returnable-items',
    true,
  )
  const [quantities, setQuantities] = useState<Record<number, number>>({})
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  if (resource.error)
    return (
      <>
        <Notice text={resource.error} />
        <button onClick={resource.reload}>Thử lại</button>
      </>
    )
  if (!resource.data) return <p role="status">Đang kiểm tra điều kiện trả…</p>
  const order = resource.data
  if (!order.eligible)
    return (
      <Notice
        text={
          order.ineligibleReason?.includes('window')
            ? 'Đã quá thời hạn trả hàng 7 ngày.'
            : 'Chỉ có thể trả hàng sau khi đơn đã giao.'
        }
      />
    )
  return (
    <form
      className="panel"
      onSubmit={async (e) => {
        e.preventDefault()
        if (pending) return
        const values = new FormData(e.currentTarget)
        const items = order.items
          .filter((item) => (quantities[item.orderItemId] ?? 0) > 0)
          .map((item) => ({
            orderItemId: item.orderItemId,
            quantity: quantities[item.orderItemId],
          }))
        if (!items.length) {
          setError('Chọn ít nhất một sản phẩm cần trả.')
          return
        }
        setPending(true)
        setError('')
        try {
          const created = await httpApi.request<ReturnDetail>(
            '/customers/me/returns',
            {
              method: 'POST',
              body: JSON.stringify({
                orderCode: code,
                reason: values.get('reason'),
                description: values.get('description'),
                items,
              }),
            },
            true,
          )
          navigate('/account/returns/' + encodeURIComponent(created.returnCode))
        } catch (error) {
          setError(errorText(error))
        } finally {
          setPending(false)
        }
      }}
    >
      <h2>Sản phẩm đủ điều kiện</h2>
      <p>Hạn trả {dateTime(order.returnDeadline)}</p>
      {order.items.map((item) => (
        <label key={item.orderItemId}>
          {item.productName} · {item.size} · {item.color} (còn trả được {item.remainingQuantity})
          <input
            type="number"
            min={0}
            max={item.remainingQuantity}
            value={quantities[item.orderItemId] ?? 0}
            onChange={(e) =>
              setQuantities({ ...quantities, [item.orderItemId]: Number(e.target.value) })
            }
          />
        </label>
      ))}
      <label>
        Lý do
        <select name="reason">
          {['wrong_size', 'wrong_item', 'defective', 'changed_mind', 'other'].map((value) => (
            <option key={value} value={value}>
              {label(value)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Mô tả
        <textarea name="description" required minLength={10} maxLength={1000} />
      </label>
      <Notice text={error} />
      <button className="button primary" disabled={pending}>
        {pending ? 'Đang gửi…' : 'Gửi yêu cầu'}
      </button>
    </form>
  )
}
