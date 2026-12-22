import { useState } from 'react'
import { useApiResource } from '../../useApiResource'
import { useApiSession } from '../../useApiSession'
import { adminSend, queryString } from '../../adminApi'
import type { ApiPage } from '../../customerTypes'
import type { InventoryRow, Movement } from '../../adminTypes'
import { AdminModal as Modal } from './shared'
import { dateTime, money } from '../../domain'
import { Link } from 'react-router-dom'
import { label } from '../../lib/labels'
import { AdminForm, DataTable, Filters, Pager, ResourceState, StatusSelect } from './shared'

export function AdminInventory() {
  const isAdmin = useApiSession().user?.role === 'admin'
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const resource = useApiResource<ApiPage<InventoryRow>>(
    '/admin/inventory?' + query + '&page=' + page,
    true,
  )
  const [selected, setSelected] = useState<{ row: InventoryRow; tab: string }>()
  return (
    <>
      <h1>Tồn kho</h1>
      {isAdmin && (
        <Link className="button primary" to="/admin/goods-receipts/new">
          Nhập hàng tăng tồn kho
        </Link>
      )}
      <Filters
        live
        query={query}
        onSearch={(form) => {
          setPage(1)
          setQuery(
            queryString({
              q: String(form.get('q')),
              lowStock: form.get('lowStock') ? 'true' : undefined,
              status: String(form.get('status')),
            }),
          )
        }}
      >
        <label>
          Tìm sản phẩm/SKU
          <input name="q" />
        </label>
        <StatusSelect values={['active', 'hidden']} />
        <label>
          <input name="lowStock" type="checkbox" />
          Chỉ tồn thấp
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
            rowKey={(row) => row.variantId}
            columns={[
              {
                label: 'Sản phẩm',
                render: (row) => (
                  <>
                    {row.productName}
                    <small>
                      {row.sku} · {row.size} · {row.color}
                    </small>
                  </>
                ),
              },
              { label: 'Có trong kho', render: (row) => row.onHand },
              { label: 'Đã giữ', render: (row) => row.reserved },
              {
                label: 'Khả dụng',
                render: (row) => (
                  <>
                    {row.available}
                    {row.isLow && <span className="mini-badge">Tồn thấp</span>}
                  </>
                ),
              },
              { label: 'Ngưỡng', render: (row) => row.lowStockThreshold },
              { label: 'Giá vốn bình quân', render: (row) => money(row.averageCost ?? 0) },
              { label: 'Giá trị tồn', render: (row) => money(row.stockValue ?? 0) },
              {
                label: 'Thao tác',
                render: (row) => (
                  <div className="admin-row-actions">
                    {(isAdmin
                      ? [
                          ['adjust', 'Điều chỉnh'],
                          ['threshold', 'Ngưỡng'],
                          ['history', 'Lịch sử'],
                        ]
                      : [['history', 'Lịch sử']]
                    ).map(([tab, title]) => (
                      <button key={tab} onClick={() => setSelected({ row, tab })}>
                        {title}
                      </button>
                    ))}
                  </div>
                ),
              },
            ]}
          />
          <Pager data={resource.data} page={page} onChange={setPage} />
        </>
      )}
      {selected && (
        <Modal title={selected.row.sku} onDismiss={() => setSelected(undefined)}>
          {selected.tab === 'history' || !isAdmin ? (
            <MovementHistory id={selected.row.variantId} />
          ) : (
            <AdminForm
              key={selected.tab}
              fields={
                selected.tab === 'threshold'
                  ? [
                      {
                        name: 'lowStockThreshold',
                        label: 'Ngưỡng cảnh báo',
                        type: 'number',
                        required: true,
                        min: 0,
                      },
                    ]
                  : [
                      {
                        name: 'reasonCode',
                        label: 'Lý do giảm kho',
                        options: [
                          { value: 'damaged', label: 'Hư hỏng' },
                          { value: 'lost', label: 'Thất lạc' },
                          { value: 'stocktake', label: 'Kiểm kê' },
                          { value: 'other', label: 'Khác' },
                        ],
                      },
                      {
                        name: 'quantity',
                        label: 'Số lượng',
                        type: 'number',
                        required: true,
                        min: 1,
                      },
                      {
                        name: 'reason',
                        label: 'Lý do',
                        type: 'textarea',
                        required: true,
                        min: 10,
                        max: 300,
                      },
                    ]
              }
              initial={{
                lowStockThreshold: String(selected.row.lowStockThreshold),
                reasonCode: 'damaged',
              }}
              onSave={async (values) => {
                await adminSend(
                  selected.tab === 'threshold' ? 'PATCH' : 'POST',
                  '/inventory/' +
                    selected.row.variantId +
                    (selected.tab === 'threshold' ? '' : '/adjustments'),
                  selected.tab === 'threshold'
                    ? { lowStockThreshold: Number(values.lowStockThreshold) }
                    : {
                        type: 'decrease',
                        reasonCode: values.reasonCode,
                        quantity: Number(values.quantity),
                        reason: values.reason,
                      },
                )
                setSelected(undefined)
                resource.reload()
              }}
            />
          )}
        </Modal>
      )}
    </>
  )
}
function MovementHistory({ id }: { id: number }) {
  const [page, setPage] = useState(1)
  const resource = useApiResource<ApiPage<Movement>>(
    '/admin/inventory/' + id + '/movements?page=' + page,
    true,
  )
  return (
    <>
      <ResourceState
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      {resource.data && (
        <>
          <DataTable
            rows={resource.data.items}
            rowKey={(row) => row.movementId}
            columns={[
              { label: 'Ngày', render: (row) => dateTime(row.createdAt) },
              { label: 'Loại', render: (row) => label(row.type) },
              { label: 'Thay đổi', render: (row) => row.deltaOnHand },
              { label: 'Tồn sau', render: (row) => row.onHandAfter },
              { label: 'Lý do', render: (row) => row.reason },
              { label: 'Người thực hiện', render: (row) => row.actor },
            ]}
          />
          <Pager data={resource.data} page={page} onChange={setPage} />
        </>
      )}
    </>
  )
}
