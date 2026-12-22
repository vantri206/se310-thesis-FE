import { UploadZone } from '../../components/UploadZone'
import { CartLine } from '../../components/CartProductInfo'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { httpApi } from '../../api'
import { useApiResource } from '../../useApiResource'
import { AccountFrame } from '../../layouts/AccountFrame'
import { Empty, Notice } from '../../components/feedback'
import { dateTime, money } from '../../domain'
import { label } from '../../lib/labels'
import { errorText } from '../../lib/errorText'
import {
  ProductSnapshot,
  CustomerStatus,
  CustomerResource,
  type ProductSnapshotData,
} from '../../components/CustomerUI'
import type { ReturnRow, ReturnDetail, ReturnableOrder } from '../../customerTypes'

export function ApiReturns() {
  const resource = useApiResource<ReturnRow[]>('/customers/me/returns', true)
  return (
    <AccountFrame title="Trả hàng">
      <ReturnableProducts onSubmitted={resource.reload} />
      <h2>Yêu cầu đã gửi</h2>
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

type ReturnCandidate = {
  orderCode: string
  canReturn: boolean
  returnDeadline: string
  preview: ProductSnapshotData[]
}
function ReturnableProducts({
  onSubmitted,
  compact = true,
}: {
  onSubmitted: () => void
  compact?: boolean
}) {
  const [params] = useSearchParams()
  const [success, setSuccess] = useState('')
  const resource = useApiResource<{ items: ReturnCandidate[] }>(
    '/customers/me/orders/actionable?action=return',
    true,
  )
  const [limit, setLimit] = useState(5)
  const candidates = resource.data?.items.filter(
    (order) =>
      order.canReturn &&
      (compact || !params.get('orderCode') || order.orderCode === params.get('orderCode')),
  )
  return (
    <section className="customer-returnable-products">
      <h2>Sản phẩm có thể trả</h2>
      {success && (
        <p className="customer-success" role="status">
          {success}
        </p>
      )}
      <p className="customer-page-description">
        Chọn sản phẩm để tạo yêu cầu. Số lượng còn được trả đã trừ các yêu cầu đang xử lý.
      </p>
      <CustomerResource
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      {candidates?.length === 0 && <Empty title="Chưa có sản phẩm đủ điều kiện trả" />}
      {candidates?.slice(0, limit).map((order) => (
        <ReturnableProductOrder
          key={order.orderCode}
          order={order}
          compact={compact}
          onSubmitted={() => {
            setSuccess('Đã gửi yêu cầu trả hàng cho đơn ' + order.orderCode + '.')
            resource.reload()
            onSubmitted()
          }}
        />
      ))}
      {candidates && candidates.length > limit && (
        <button className="button outline" onClick={() => setLimit(limit + 5)}>
          Xem thêm đơn đủ điều kiện
        </button>
      )}
    </section>
  )
}
const MAX_EVIDENCE_IMAGES = 5
const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024
const ALLOWED_EVIDENCE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

type EvidenceImage = { mediaId: number; url: string }
function ReturnEvidenceField({
  evidence,
  onChange,
  uploading,
  onUploading,
  pending,
  onError,
}: {
  evidence: EvidenceImage[]
  onChange: (next: EvidenceImage[]) => void
  uploading: boolean
  onUploading: (value: boolean) => void
  pending: boolean
  onError: (message: string) => void
}) {
  const handleEvidenceFiles = async (files: FileList | null) => {
    if (!files?.length || uploading) return
    const remaining = MAX_EVIDENCE_IMAGES - evidence.length
    if (remaining <= 0) {
      onError('Chỉ được tải lên tối đa 5 ảnh minh chứng.')
      return
    }
    const picked = Array.from(files).slice(0, remaining)
    for (const file of picked) {
      if (!ALLOWED_EVIDENCE_TYPES.has(file.type)) {
        onError('Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.')
        return
      }
      if (file.size > MAX_EVIDENCE_BYTES) {
        onError('Mỗi ảnh minh chứng tối đa 5 MB.')
        return
      }
    }
    onUploading(true)
    onError(files.length > remaining ? 'Chỉ lấy tối đa 5 ảnh minh chứng.' : '')
    try {
      const uploaded: { mediaId: number; url: string }[] = []
      for (const file of picked) {
        const res = await httpApi.uploadReturnEvidence(file)
        uploaded.push({ mediaId: res.mediaId, url: res.url })
      }
      onChange([...evidence, ...uploaded].slice(0, MAX_EVIDENCE_IMAGES))
    } catch (err) {
      onError(errorText(err))
    } finally {
      onUploading(false)
    }
  }
  return (
    <div className="return-evidence-upload">
      <UploadZone
        title="Ảnh minh chứng (tùy chọn)"
        hint={`JPEG, PNG, WebP, tối đa 5 MB mỗi ảnh. Đã tải ${evidence.length}/${MAX_EVIDENCE_IMAGES} ảnh.`}
        busy={uploading}
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={uploading || pending || evidence.length >= MAX_EVIDENCE_IMAGES}
        onChange={(e) => {
          const input = e.currentTarget
          void handleEvidenceFiles(input.files).finally(() => {
            input.value = ''
          })
        }}
      />
      {evidence.length > 0 && (
        <div className="return-evidence-grid">
          {evidence.map((img) => (
            <div key={img.mediaId} className="return-evidence-item">
              <a href={img.url} target="_blank" rel="noreferrer" className="return-evidence-thumb">
                <img src={img.url} alt={'Ảnh minh chứng ' + img.mediaId} />
              </a>
              <button
                type="button"
                className="button outline"
                disabled={uploading || pending}
                onClick={() => onChange(evidence.filter((item) => item.mediaId !== img.mediaId))}
              >
                Xóa
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
function ReturnableProductOrder({
  order,
  onSubmitted,
  compact,
}: {
  compact: boolean
  order: ReturnCandidate
  onSubmitted: () => void
}) {
  const resource = useApiResource<ReturnableOrder>(
    '/customers/me/orders/' + encodeURIComponent(order.orderCode) + '/returnable-items',
    true,
  )
  const [params] = useSearchParams()
  const [quantities, setQuantities] = useState<Record<number, number>>({})
  const [selected, setSelected] = useState<Record<number, boolean>>({})
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [evidence, setEvidence] = useState<EvidenceImage[]>([])
  const [uploading, setUploading] = useState(false)
  const data = resource.data
  const checked = (id: number) =>
    selected[id] ??
    (params.get('orderCode') === order.orderCode && Number(params.get('itemId')) === id)
  const quantity = (id: number) => quantities[id] ?? 1
  if (data && (!data.eligible || !data.items.some((item) => item.remainingQuantity > 0)))
    return null
  const items = data?.items.filter((item) => item.remainingQuantity > 0) ?? []
  if (compact)
    return (
      <article className="customer-surface customer-return-card">
        <header>
          <Link to={'/account/orders/' + encodeURIComponent(order.orderCode)}>
            Đơn {order.orderCode}
          </Link>
          <span>Hạn trả: {dateTime(data?.returnDeadline ?? order.returnDeadline)}</span>
        </header>
        <CustomerResource
          error={resource.error}
          loading={!data && !resource.error}
          reload={resource.reload}
        />
        {data?.eligible && (
          <>
            <ProductSnapshot
              item={{
                ...order.preview.find(
                  (row) =>
                    row.productName === items[0]?.productName &&
                    row.size === items[0]?.size &&
                    row.color === items[0]?.color,
                ),
                productName: items[0]?.productName,
                size: items[0]?.size,
                color: items[0]?.color,
                quantity: undefined,
                unitPrice: undefined,
                lineTotal: undefined,
              }}
            />
            <div className="customer-order-actions">
              <span>{items.length} mặt hàng còn được trả</span>
              <Link
                className="button outline"
                to={'/account/returns/new?orderCode=' + encodeURIComponent(order.orderCode)}
              >
                Gửi yêu cầu trả hàng
              </Link>
            </div>
          </>
        )}
      </article>
    )
  const chosen = items.filter((item) => checked(item.orderItemId))
  const total = chosen.reduce(
    (sum, item) => sum + quantity(item.orderItemId) * item.refundPerUnit,
    0,
  )
  return (
    <article className="customer-surface customer-return-card return-cart">
      <header>
        <Link to={'/account/orders/' + encodeURIComponent(order.orderCode)}>
          Đơn {order.orderCode}
        </Link>
        <span>Hạn trả: {dateTime(data?.returnDeadline ?? order.returnDeadline)}</span>
      </header>
      <CustomerResource
        error={resource.error}
        loading={!data && !resource.error}
        reload={resource.reload}
      />
      {data?.eligible && (
        <form
          onSubmit={async (event) => {
            event.preventDefault()
            if (pending || uploading) return
            if (!chosen.length) {
              setError('Chọn ít nhất một sản phẩm cần trả.')
              return
            }
            const form = new FormData(event.currentTarget)
            setPending(true)
            setError('')
            try {
              await httpApi.request<ReturnDetail>(
                '/customers/me/returns',
                {
                  method: 'POST',
                  body: JSON.stringify({
                    orderCode: order.orderCode,
                    reason: form.get('reason'),
                    description: String(form.get('description')).trim(),
                    items: chosen.map((item) => ({
                      orderItemId: item.orderItemId,
                      quantity: quantity(item.orderItemId),
                    })),
                    ...(evidence.length > 0
                      ? { evidenceMediaIds: evidence.map((img) => img.mediaId) }
                      : {}),
                  }),
                },
                true,
              )
              setEvidence([])
              setSelected({})
              setQuantities({})
              onSubmitted()
              resource.reload()
            } catch (error) {
              setError(errorText(error))
            } finally {
              setPending(false)
            }
          }}
        >
          <div className="cart-list-columns" aria-hidden="true">
            <span>Sản phẩm</span>
            <span>Số lượng trả</span>
            <span>Dự kiến hoàn</span>
          </div>
          {items.map((item) => {
            const preview = order.preview.find(
              (row) =>
                row.productName === item.productName &&
                row.size === item.size &&
                row.color === item.color,
            )
            return (
              <CartLine
                key={item.orderItemId}
                productId={preview?.productId ?? ''}
                name={item.productName}
                imageUrl={preview?.imageUrl}
                size={item.size}
                color={item.color}
                unitPrice={item.refundPerUnit}
                quantity={quantity(item.orderItemId)}
                total={
                  checked(item.orderItemId) ? quantity(item.orderItemId) * item.refundPerUnit : 0
                }
                selected={checked(item.orderItemId)}
                selectionLabel="Chọn trả"
                pending={pending}
                increaseDisabled={quantity(item.orderItemId) >= item.remainingQuantity}
                onSelect={(value) => setSelected({ ...selected, [item.orderItemId]: value })}
                onDecrease={() =>
                  setQuantities({
                    ...quantities,
                    [item.orderItemId]: Math.max(1, quantity(item.orderItemId) - 1),
                  })
                }
                onIncrease={() =>
                  setQuantities({
                    ...quantities,
                    [item.orderItemId]: Math.min(
                      item.remainingQuantity,
                      quantity(item.orderItemId) + 1,
                    ),
                  })
                }
              >
                <p>
                  Còn trả được {item.remainingQuantity} / {item.purchasedQuantity} sản phẩm
                </p>
              </CartLine>
            )
          })}
          <fieldset disabled={pending} className="return-cart-reason">
            <legend>Lý do trả hàng cho đơn {order.orderCode}</legend>
            <label>
              Lý do
              <select name="reason" required>
                {['wrong_size', 'wrong_item', 'defective', 'changed_mind', 'other'].map((value) => (
                  <option key={value} value={value}>
                    {label(value)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Mô tả lý do
              <textarea
                name="description"
                required
                minLength={10}
                maxLength={1000}
                placeholder="Mô tả tình trạng hoặc lý do trả các sản phẩm đã chọn…"
              />
            </label>
          </fieldset>
          <ReturnEvidenceField
            evidence={evidence}
            onChange={setEvidence}
            uploading={uploading}
            onUploading={setUploading}
            pending={pending}
            onError={setError}
          />
          <Notice text={error} />
          <div className="customer-order-actions">
            <span>
              Đã chọn {chosen.length} mặt hàng · Dự kiến hoàn <strong>{money(total)}</strong>
            </span>
            <button className="button primary" disabled={pending || uploading || !chosen.length}>
              {pending ? 'Đang gửi…' : 'Gửi yêu cầu trả hàng'}
            </button>
          </div>
        </form>
      )}
    </article>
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
      {(detail.evidenceImages?.length ?? 0) > 0 && (
        <div className="return-evidence-section">
          <h2>Ảnh minh chứng</h2>
          <div className="return-evidence-grid">
            {detail.evidenceImages!.map((img) => (
              <a
                key={img.mediaId}
                href={img.url}
                target="_blank"
                rel="noreferrer"
                className="return-evidence-thumb"
              >
                <img src={img.url} alt={'Ảnh minh chứng ' + img.mediaId} loading="lazy" />
              </a>
            ))}
          </div>
        </div>
      )}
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
  return (
    <AccountFrame title="Gửi yêu cầu trả hàng">
      <Link to="/account/returns">Về danh sách trả hàng</Link>
      <ReturnableProducts compact={false} onSubmitted={() => {}} />
    </AccountFrame>
  )
}
