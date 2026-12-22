import { useState } from 'react'
import { Link } from 'react-router-dom'
import { adminSend, queryString } from '../../adminApi'
import { useApiResource } from '../../useApiResource'
import { useApiSession } from '../../useApiSession'
import type { CustomerDetail, CustomerRow, AdminReview } from '../../adminTypes'
import type { ApiPage } from '../../customerTypes'
import { dateTime, money } from '../../domain'
import { label } from '../../lib/labels'
import { AdminModal as Modal } from './shared'
import { AdminForm, DataTable, Filters, Pager, ResourceState, StatusSelect } from './shared'

export function AdminCustomers() {
  const [page, setPage] = useState(1),
    [query, setQuery] = useState('')
  const [id, setId] = useState<number>()
  const resource = useApiResource<ApiPage<CustomerRow>>(
    '/admin/customers?' + query + '&page=' + page,
    true,
  )
  return (
    <>
      <h1>Khách hàng</h1>
      <Filters
        query={query}
        onSearch={(form) => {
          setPage(1)
          setQuery(queryString({ q: String(form.get('q')), status: String(form.get('status')) }))
        }}
      >
        <label>
          Tên, điện thoại hoặc email
          <input name="q" />
        </label>
        <StatusSelect values={['active', 'locked']} />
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
            rowKey={(row) => row.userId}
            columns={[
              {
                label: 'Khách',
                render: (row) => (
                  <button className="text-link" onClick={() => setId(row.userId)}>
                    {row.fullName}
                  </button>
                ),
              },
              { label: 'Điện thoại', render: (row) => row.phone },
              { label: 'Email', render: (row) => row.email ?? '—' },
              { label: 'Trạng thái', render: (row) => label(row.status) },
              { label: 'Đơn', render: (row) => row.orderCount },
              { label: 'Đã chi', render: (row) => money(row.totalSpent) },
            ]}
          />
          <Pager data={resource.data} page={page} onChange={setPage} />
        </>
      )}
      {id && (
        <Modal title="Chi tiết khách hàng" onDismiss={() => setId(undefined)}>
          <CustomerPanel id={id} changed={resource.reload} />
        </Modal>
      )}
    </>
  )
}
function CustomerPanel({ id, changed }: { id: number; changed: () => void }) {
  const isAdmin = useApiSession().user?.role === 'admin'
  const resource = useApiResource<CustomerDetail>('/admin/customers/' + id, true)
  const [confirming, setConfirming] = useState(false)
  const customer = resource.data
  return (
    <>
      <ResourceState
        error={resource.error}
        loading={!customer && !resource.error}
        reload={resource.reload}
      />
      {customer && (
        <>
          <h2>{customer.fullName}</h2>
          <p>
            {customer.phone} · {customer.email ?? 'Chưa có email'}
          </p>
          <p>
            {label(customer.status)} · {customer.statusReason}
          </p>
          <p>Ngày tham gia {dateTime(customer.createdAt)}</p>
          <p>
            {customer.stats.orderCount} đơn · {customer.stats.deliveredCount} đã giao ·{' '}
            {money(customer.stats.totalSpent)}
          </p>
          <p>
            Voucher còn dùng {customer.vouchers.available} · Đã dùng {customer.vouchers.used} · Hết
            hạn {customer.vouchers.expired}
          </p>
          <p>{customer.reviewCount} đánh giá</p>
          <h3>Địa chỉ</h3>
          {!customer.addresses.length && <p className="muted">Khách chưa lưu địa chỉ.</p>}
          {customer.addresses.map((address) => (
            <p key={address.addressId}>
              {address.recipientName} ·{' '}
              {[address.addressLine, address.ward, address.district, address.province].join(', ')}
            </p>
          ))}
          <h3>Đơn gần đây</h3>
          {!customer.recentOrders.length && <p className="muted">Khách chưa có đơn hàng.</p>}
          {customer.recentOrders.map((order) => (
            <p key={order.orderCode}>
              <Link to={'/admin/orders/' + order.orderCode}>{order.orderCode}</Link> ·{' '}
              {label(order.status)} · {money(order.totalAmount)}
            </p>
          ))}
          {isAdmin && (
            <>
              <button className="button outline" onClick={() => setConfirming(true)}>
                {customer.status === 'locked' ? 'Mở khóa' : 'Khóa tài khoản'}
              </button>
              {confirming && (
                <AdminForm
                  fields={
                    customer.status === 'locked'
                      ? []
                      : [
                          {
                            name: 'reason',
                            label: 'Lý do khóa',
                            type: 'textarea',
                            required: true,
                            min: 10,
                            max: 300,
                          },
                        ]
                  }
                  submit={customer.status === 'locked' ? 'Xác nhận mở khóa' : 'Xác nhận khóa'}
                  onSave={async (values) => {
                    await adminSend(
                      'POST',
                      '/customers/' + id + '/' + (customer.status === 'locked' ? 'unlock' : 'lock'),
                      customer.status === 'locked' ? undefined : values,
                    )
                    setConfirming(false)
                    resource.reload()
                    changed()
                  }}
                />
              )}
            </>
          )}
        </>
      )}
    </>
  )
}
export function AdminReviews() {
  const [page, setPage] = useState(1),
    [query, setQuery] = useState('')
  const [editing, setEditing] = useState<AdminReview>()
  const resource = useApiResource<ApiPage<AdminReview>>(
    '/admin/reviews?' + query + '&page=' + page,
    true,
  )
  return (
    <>
      <h1>Đánh giá</h1>
      <Filters
        query={query}
        onSearch={(form) => {
          setPage(1)
          setQuery(
            queryString({
              q: String(form.get('q')),
              status: String(form.get('status')),
              rating: String(form.get('rating')),
            }),
          )
        }}
      >
        <label>
          Tìm nội dung/khách/sản phẩm
          <input name="q" />
        </label>
        <StatusSelect values={['published', 'hidden']} />
        <label>
          Số sao
          <select name="rating">
            <option value="">Tất cả</option>
            {[1, 2, 3, 4, 5].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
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
            rowKey={(row) => row.reviewId}
            columns={[
              { label: 'Sản phẩm', render: (row) => row.productName },
              { label: 'Khách', render: (row) => row.customerName },
              { label: 'Sao', render: (row) => row.rating },
              { label: 'Nội dung', render: (row) => row.comment },
              { label: 'Trạng thái', render: (row) => label(row.status) },
              {
                label: 'Thao tác',
                render: (row) => (
                  <button onClick={() => setEditing(row)}>
                    {row.status === 'hidden' ? 'Hiện lại' : 'Ẩn'}
                  </button>
                ),
              },
            ]}
          />
          <Pager data={resource.data} page={page} onChange={setPage} />
        </>
      )}
      {editing && (
        <Modal
          title={editing.status === 'hidden' ? 'Hiện đánh giá' : 'Ẩn đánh giá'}
          onDismiss={() => setEditing(undefined)}
        >
          <AdminForm
            fields={[{ name: 'reason', label: 'Lý do kiểm duyệt', type: 'textarea', max: 300 }]}
            onSave={async (values) => {
              await adminSend('PATCH', '/reviews/' + editing.reviewId + '/status', {
                status: editing.status === 'hidden' ? 'published' : 'hidden',
                reason: values.reason || undefined,
              })
              setEditing(undefined)
              resource.reload()
            }}
          />
        </Modal>
      )}
    </>
  )
}
