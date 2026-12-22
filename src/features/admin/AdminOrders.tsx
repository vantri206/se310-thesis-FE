import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { adminSend, queryString } from '../../adminApi'
import { useApiResource } from '../../useApiResource'
import type { ApiPage, ReturnDetail, ReturnRow } from '../../customerTypes'
import type { AdminOrder, OrderRow, OrderTransition } from '../../adminTypes'
import { AdminModal as Modal } from './shared'
import { dateTime, money } from '../../domain'
import { label, options } from '../../lib/labels'
import { ReturnContents } from '../customer/ApiReturns'
import {
  AdminForm,
  DataTable,
  Filters,
  Pager,
  ResourceState,
  StatusSelect,
  type Field,
} from './shared'

const orderStatuses = [
  'pending',
  'confirmed',
  'packing',
  'shipping',
  'delivery_failed',
  'delivered',
  'returning_to_seller',
  'returned_to_seller',
  'cancelled',
]
const returnStatuses = [
  'requested',
  'awaiting_return',
  'received',
  'refund_pending',
  'refunded',
  'rejected',
]
export function AdminOrders() {
  const [page, setPage] = useState(1),
    [query, setQuery] = useState('')
  const resource = useApiResource<ApiPage<OrderRow>>(
    '/admin/orders?' + query + '&page=' + page,
    true,
  )
  const counts = useApiResource<{ byStatus: Record<string, number> }>('/admin/orders/counts', true)
  return (
    <>
      <h1>Đơn hàng</h1>
      <div className="button-row">
        {['pending', 'packing', 'shipping', 'delivery_failed', 'returning_to_seller'].map(
          (status) => (
            <button
              className="button outline"
              aria-pressed={new URLSearchParams(query).get('status') === status}
              key={status}
              onClick={() => {
                setPage(1)
                setQuery('status=' + status)
              }}
            >
              {label(status)} {counts.data ? (counts.data.byStatus[status] ?? 0) : '—'}
            </button>
          ),
        )}
      </div>
      <ResourceState
        error={counts.error}
        loading={!counts.data && !counts.error}
        reload={counts.reload}
      />
      <Filters
        query={query}
        onSearch={(form) => {
          setPage(1)
          setQuery(
            queryString(
              Object.fromEntries([...form.entries()].map(([key, value]) => [key, String(value)])),
            ),
          )
        }}
      >
        <label>
          Tìm mã đơn/khách
          <input name="q" />
        </label>
        <StatusSelect values={orderStatuses} />
        <StatusSelect
          name="paymentStatus"
          title="Thanh toán"
          values={['unpaid', 'pending', 'paid', 'refund_pending', 'refunded']}
        />
        <label>
          Từ ngày
          <input type="date" name="from" />
        </label>
        <label>
          Đến ngày
          <input type="date" name="to" />
        </label>
      </Filters>
      <ResourceState
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      {resource.data && (
        <>
          <DataTable
            rows={resource.data.items}
            rowKey={(row) => row.orderId}
            columns={[
              {
                label: 'Đơn',
                render: (row) => (
                  <Link to={'/admin/orders/' + encodeURIComponent(row.orderCode)}>
                    {row.orderCode}
                  </Link>
                ),
              },
              { label: 'Khách', render: (row) => row.customer.fullName },
              { label: 'Ngày', render: (row) => dateTime(row.placedAt) },
              { label: 'Tổng', render: (row) => money(row.totalAmount) },
              { label: 'Thanh toán', render: (row) => label(row.paymentStatus) },
              { label: 'Trạng thái', render: (row) => label(row.status) },
            ]}
          />
          <Pager data={resource.data} page={page} onChange={setPage} />
        </>
      )}
    </>
  )
}
export function AdminOrderDetail() {
  const { orderCode = '' } = useParams()
  const resource = useApiResource<AdminOrder>(
    '/admin/orders/' + encodeURIComponent(orderCode),
    true,
  )
  const [transition, setTransition] = useState<OrderTransition>()
  const [payment, setPayment] = useState<string>()
  const order = resource.data
  return (
    <>
      <Link to="/admin/orders">Về đơn hàng</Link>
      <h1>{orderCode}</h1>
      <ResourceState
        error={resource.error}
        loading={!order && !resource.error}
        reload={resource.reload}
      />
      {order && (
        <>
          <section className="panel">
            <h2>{label(order.status)}</h2>
            <div className="admin-order-meta">
              <div>
                <h3>Khách hàng</h3>
                <p>
                  {order.customer.fullName} · {order.customer.phone}
                </p>
                <p>
                  {label(order.paymentMethod)} · {label(order.paymentStatus)}
                </p>
              </div>
              <div>
                <h3>Giao hàng</h3>
                <p>
                  Người nhận {order.recipientName} · {order.recipientPhone}
                </p>
                <p>
                  {[
                    order.shippingAddressLine,
                    order.shippingWard,
                    order.shippingDistrict,
                    order.shippingProvince,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                <p>
                  {[order.carrier, order.trackingCode].filter(Boolean).join(' · ') ||
                    'Chưa có thông tin vận chuyển'}
                </p>
              </div>
            </div>
            {order.customerNote && (
              <p>
                <strong>Ghi chú của khách:</strong> {order.customerNote}
              </p>
            )}
            {order.cancelReason && (
              <p>
                <strong>Lý do hủy:</strong> {order.cancelReason}
              </p>
            )}
            <DataTable
              rows={order.items}
              rowKey={(row) => row.orderItemId}
              columns={[
                { label: 'Sản phẩm', render: (row) => row.productName },
                {
                  label: 'Biến thể',
                  render: (row) => row.sku + ' · ' + row.size + ' · ' + row.color,
                },
                { label: 'Số lượng', render: (row) => row.quantity },
                { label: 'Đơn giá', render: (row) => money(row.unitPrice) },
                {
                  label: 'Thành tiền',
                  render: (row) => (
                    <>
                      {money(row.lineTotal)}
                      {(row.discountAmount ?? 0) > 0 && (
                        <small>Đã giảm -{money(row.discountAmount!)}</small>
                      )}
                    </>
                  ),
                },
              ]}
            />
            <p>
              Tạm tính {money(order.subtotal)} · Giảm giá {money(order.discountAmount)} · Phí giao{' '}
              {money(order.shippingFee)}
              {(order.shippingDiscount ?? 0) > 0 &&
                ` · Miễn phí vận chuyển (voucher) -${money(order.shippingDiscount!)}`}
            </p>
            <h2>Tổng {money(order.totalAmount)}</h2>
            <div className="button-row">
              {order.allowedTransitions.map((action) => (
                <button
                  className="button outline"
                  key={action.toStatus}
                  onClick={() => setTransition(action)}
                >
                  Chuyển sang {label(action.toStatus).toLowerCase()}
                </button>
              ))}
              {order.canConfirmPaid && (
                <button className="button primary" onClick={() => setPayment('confirm_paid')}>
                  Xác nhận đã thanh toán
                </button>
              )}
              {order.canConfirmRefunded && (
                <button className="button outline" onClick={() => setPayment('confirm_refunded')}>
                  Xác nhận đã hoàn tiền
                </button>
              )}
            </div>
          </section>
          <section className="panel">
            <h2>Lịch sử</h2>
            {!order.history.length && <p className="muted">Chưa có lịch sử cập nhật.</p>}
            {order.history.map((event, index) => (
              <p key={index}>
                {[dateTime(event.changedAt), label(event.newStatus), event.changedBy, event.note]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            ))}
            <h2>Lần giao hàng</h2>
            {!order.deliveryAttempts.length && (
              <p className="muted">Chưa ghi nhận lần giao hàng nào.</p>
            )}
            {order.deliveryAttempts.map((attempt, index) => (
              <p key={index}>
                Lần {attempt.attemptNumber} · {dateTime(attempt.attemptedAt)} · {attempt.reason} ·{' '}
                {attempt.note}
              </p>
            ))}
          </section>
        </>
      )}
      {transition && (
        <Modal
          title={'Chuyển sang ' + label(transition.toStatus)}
          onDismiss={() => setTransition(undefined)}
        >
          <TransitionForm
            transition={transition}
            save={async (values) => {
              await adminSend('POST', '/orders/' + encodeURIComponent(orderCode) + '/transitions', {
                ...values,
                toStatus: transition.toStatus,
                attemptedAt: values.attemptedAt
                  ? new Date(values.attemptedAt).toISOString()
                  : undefined,
              })
              setTransition(undefined)
              resource.reload()
            }}
          />
        </Modal>
      )}
      {payment && (
        <Modal title="Xác nhận thanh toán" onDismiss={() => setPayment(undefined)}>
          <p>
            {payment === 'confirm_refunded'
              ? 'Xác nhận đã hoàn tiền'
              : 'Xác nhận đã nhận thanh toán'}{' '}
            cho đơn {orderCode}. Chỉ xác nhận sau khi đã đối soát giao dịch thực tế.
          </p>
          <AdminForm
            fields={[{ name: 'reference', label: 'Mã giao dịch / đối soát', max: 100 }]}
            submit="Xác nhận"
            onSave={async (values) => {
              await adminSend('POST', '/orders/' + encodeURIComponent(orderCode) + '/payment', {
                ...values,
                action: payment,
              })
              setPayment(undefined)
              resource.reload()
            }}
          />
        </Modal>
      )}
    </>
  )
}
function TransitionForm({
  transition,
  save,
}: {
  transition: OrderTransition
  save: (values: Record<string, string>) => Promise<void>
}) {
  const fields: Field[] = [
    {
      name: 'note',
      label: 'Ghi chú',
      type: 'textarea',
      required: transition.requiresFailureInfo,
      min: transition.requiresFailureInfo ? 10 : undefined,
      max: 300,
    },
    ...(transition.requiresReason
      ? [
          {
            name: 'reason',
            label: 'Lý do',
            type: 'textarea' as const,
            required: true,
            min: 10,
            max: 300,
          },
        ]
      : []),
    ...(transition.requiresFailureInfo
      ? [
          {
            name: 'failureReason',
            label: 'Lý do giao thất bại',
            options: options([
              'unreachable',
              'wrong_address',
              'reschedule',
              'customer_refused',
              'other',
            ]),
          },
          { name: 'attemptedAt', label: 'Thời điểm giao', type: 'datetime-local' as const },
        ]
      : []),
    ...(transition.requiresInspection
      ? [
          {
            name: 'inspection',
            label: 'Kết quả kiểm hàng',
            options: [
              { value: 'passed', label: 'Đạt' },
              { value: 'failed', label: 'Không đạt' },
            ],
          },
        ]
      : []),
    ...(transition.toStatus === 'shipping'
      ? [
          { name: 'carrier', label: 'Đơn vị vận chuyển', max: 100 },
          { name: 'trackingCode', label: 'Mã vận đơn', max: 100 },
        ]
      : []),
  ]
  return (
    <AdminForm
      fields={fields}
      initial={{ failureReason: 'unreachable', inspection: 'passed' }}
      submit="Xác nhận chuyển trạng thái"
      onSave={save}
    />
  )
}
export function AdminReturns() {
  const [page, setPage] = useState(1),
    [query, setQuery] = useState('')
  const resource = useApiResource<ApiPage<ReturnRow>>(
    '/admin/returns?' + query + '&page=' + page,
    true,
  )
  const counts = useApiResource<{ byStatus: Record<string, number> }>('/admin/returns/counts', true)
  return (
    <>
      <h1>Trả hàng</h1>
      <div className="button-row">
        {returnStatuses.map((status) => (
          <button
            className="button outline"
            aria-pressed={new URLSearchParams(query).get('status') === status}
            key={status}
            onClick={() => {
              setPage(1)
              setQuery('status=' + status)
            }}
          >
            {label(status)} {counts.data ? (counts.data.byStatus[status] ?? 0) : '—'}
          </button>
        ))}
      </div>
      <ResourceState
        error={counts.error}
        loading={!counts.data && !counts.error}
        reload={counts.reload}
      />
      <Filters
        query={query}
        onSearch={(form) => {
          setPage(1)
          setQuery(
            queryString(
              Object.fromEntries([...form.entries()].map(([key, value]) => [key, String(value)])),
            ),
          )
        }}
      >
        <label>
          Mã yêu cầu/đơn/khách
          <input name="q" />
        </label>
        <StatusSelect values={returnStatuses} />
        <label>
          Từ ngày
          <input type="date" name="from" />
        </label>
        <label>
          Đến ngày
          <input type="date" name="to" />
        </label>
      </Filters>
      <ResourceState
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      {resource.data && (
        <>
          <DataTable
            rows={resource.data.items}
            rowKey={(row) => row.returnId}
            columns={[
              {
                label: 'Yêu cầu',
                render: (row) => (
                  <Link to={'/admin/returns/' + encodeURIComponent(row.returnCode)}>
                    {row.returnCode}
                  </Link>
                ),
              },
              { label: 'Đơn', render: (row) => row.orderCode },
              { label: 'Khách', render: (row) => row.customer?.fullName },
              { label: 'Trạng thái', render: (row) => label(row.status) },
              { label: 'Dự kiến hoàn', render: (row) => money(row.estimatedRefund) },
              { label: 'Ngày chờ', render: (row) => row.waitingDays },
            ]}
          />
          <Pager data={resource.data} page={page} onChange={setPage} />
        </>
      )}
    </>
  )
}
export function AdminReturnDetail() {
  const { returnCode = '' } = useParams()
  const resource = useApiResource<ReturnDetail>(
    '/admin/returns/' + encodeURIComponent(returnCode),
    true,
  )
  const [action, setAction] = useState<ReturnDetail['allowedActions'][number]>()
  return (
    <>
      <Link to="/admin/returns">Về trả hàng</Link>
      <h1>{returnCode}</h1>
      <ResourceState
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      {resource.data && (
        <section className="panel">
          <ReturnContents detail={resource.data} />
          <div className="button-row">
            {resource.data.allowedActions.map((option) => (
              <button
                className="button outline"
                key={option.action}
                onClick={() => setAction(option)}
              >
                {label(option.action)}
              </button>
            ))}
          </div>
        </section>
      )}
      {action && (
        <Modal title={label(action.action)} onDismiss={() => setAction(undefined)}>
          <AdminForm
            fields={[
              ...(action.requiresReason
                ? [
                    {
                      name: 'reason',
                      label: 'Lý do',
                      type: 'textarea' as const,
                      required: true,
                      min: 10,
                      max: 300,
                    },
                  ]
                : []),
              { name: 'note', label: 'Ghi chú', type: 'textarea', max: 300 },
              ...(action.requiresRefundReference
                ? [
                    {
                      name: 'refundReference',
                      label: 'Mã giao dịch hoàn tiền',
                      required: true,
                      max: 100,
                    },
                  ]
                : []),
            ]}
            submit="Xác nhận"
            onSave={async (values) => {
              await adminSend(
                'POST',
                '/returns/' + encodeURIComponent(returnCode) + '/transitions',
                { ...values, action: action.action },
              )
              setAction(undefined)
              resource.reload()
            }}
          />
        </Modal>
      )}
    </>
  )
}
