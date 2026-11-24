import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApiResource } from '../../useApiResource'
import { adminSend, queryString } from '../../adminApi'
import { httpApi } from '../../api'
import { dateTime, money } from '../../domain'
import { errorText } from '../../lib/errorText'
import { Notice } from '../../components/feedback'
import { MoneyInput } from '../../components/MoneyInput'
import { AdminForm, AdminModal, DataTable, Filters, Pager, ResourceState } from './shared'
import type { ApiPage } from '../../customerTypes'
type Supplier = {
  supplierId: number
  name: string
  phone: string
  email: string
  address: string
  taxCode: string
  note: string
  status: string
  receiptCount: number
}
type Receipt = {
  receiptCode: string
  status: string
  supplierId: number
  supplierName: string
  supplier?: Supplier
  supplierInvoiceNo: string
  receivedAt: string
  note: string
  totalQuantity: number
  totalAmount: number
  canEdit: boolean
  canComplete: boolean
  canCancel: boolean
  items: {
    variantId: number
    productName: string
    sku: string
    quantity: number
    unitCost: number
    lineTotal: number
  }[]
}
export function AdminSuppliers() {
  const [query, setQuery] = useState(''),
    [page, setPage] = useState(1),
    [editing, setEditing] = useState<Supplier | null | undefined>()
  const r = useApiResource<ApiPage<Supplier>>('/admin/suppliers?' + query + '&page=' + page, true)
  return (
    <>
      <h1>Nhà cung cấp</h1>
      <button className="button primary" onClick={() => setEditing(null)}>
        Thêm nhà cung cấp
      </button>
      <Filters
        query={query}
        onSearch={(f) => {
          setQuery(queryString({ q: String(f.get('q')) }))
          setPage(1)
        }}
      >
        <label>
          Tìm nhà cung cấp
          <input name="q" />
        </label>
      </Filters>
      <ResourceState error={r.error} loading={!r.data && !r.error} reload={r.reload} />
      {r.data && (
        <>
          <DataTable
            rows={r.data.items}
            rowKey={(s) => s.supplierId}
            columns={[
              { label: 'Nhà cung cấp', render: (s) => s.name },
              {
                label: 'Liên hệ',
                render: (s) => (
                  <>
                    {s.phone}
                    <small>{s.email}</small>
                  </>
                ),
              },
              { label: 'Trạng thái', render: (s) => (s.status === 'active' ? 'Hoạt động' : 'Ẩn') },
              { label: 'Phiếu nhập', render: (s) => s.receiptCount },
              {
                label: 'Thao tác',
                render: (s) => <button onClick={() => setEditing(s)}>Chỉnh sửa</button>,
              },
            ]}
          />
          <Pager data={r.data} page={page} onChange={setPage} />
        </>
      )}
      {editing !== undefined && (
        <AdminModal
          title={editing ? 'Sửa nhà cung cấp' : 'Thêm nhà cung cấp'}
          onDismiss={() => setEditing(undefined)}
        >
          <AdminForm
            fields={[
              { name: 'name', label: 'Tên', required: true },
              { name: 'phone', label: 'Điện thoại' },
              { name: 'email', label: 'Email', type: 'email' },
              { name: 'address', label: 'Địa chỉ' },
              { name: 'taxCode', label: 'Mã số thuế' },
              { name: 'note', label: 'Ghi chú', type: 'textarea' },
              {
                name: 'status',
                label: 'Trạng thái',
                options: [
                  { value: 'active', label: 'Hoạt động' },
                  { value: 'hidden', label: 'Ẩn' },
                ],
              },
            ]}
            initial={
              editing
                ? Object.fromEntries(Object.entries(editing).map(([k, v]) => [k, String(v ?? '')]))
                : { status: 'active' }
            }
            onSave={async (v) => {
              await adminSend(
                editing ? 'PATCH' : 'POST',
                '/suppliers' + (editing ? '/' + editing.supplierId : ''),
                v,
              )
              setEditing(undefined)
              r.reload()
            }}
          />
          {editing && editing.receiptCount === 0 && (
            <AdminForm
              fields={[]}
              submit="Xóa nhà cung cấp"
              onSave={async () => {
                await adminSend('DELETE', '/suppliers/' + editing.supplierId)
                setEditing(undefined)
                r.reload()
              }}
            />
          )}
        </AdminModal>
      )}
    </>
  )
}
export function AdminReceipts() {
  const [query, setQuery] = useState(''),
    [page, setPage] = useState(1)
  const r = useApiResource<ApiPage<Receipt>>(
    '/admin/goods-receipts?' + query + '&page=' + page,
    true,
  )
  return (
    <>
      <h1>Phiếu nhập kho</h1>
      <Link className="button primary" to="/admin/goods-receipts/new">
        Tạo phiếu nhập
      </Link>
      <Filters
        query={query}
        onSearch={(f) => {
          setQuery(
            queryString({
              q: String(f.get('q')),
              status: String(f.get('status')),
              from: String(f.get('from')),
              to: String(f.get('to')),
            }),
          )
          setPage(1)
        }}
      >
        <label>
          Tìm phiếu
          <input name="q" />
        </label>
        <label>
          Trạng thái
          <select name="status">
            <option value="">Tất cả</option>
            <option value="draft">Nháp</option>
            <option value="completed">Đã nhập kho</option>
            <option value="cancelled">Đã hủy</option>
          </select>
        </label>
        <label>
          Từ ngày
          <input type="date" name="from" />
        </label>
        <label>
          Đến ngày
          <input type="date" name="to" />
        </label>
      </Filters>
      <ResourceState error={r.error} loading={!r.data && !r.error} reload={r.reload} />
      {r.data && (
        <>
          <DataTable
            rows={r.data.items}
            rowKey={(x) => x.receiptCode}
            columns={[
              {
                label: 'Phiếu nhập',
                render: (x) => (
                  <Link to={'/admin/goods-receipts/' + x.receiptCode}>{x.receiptCode}</Link>
                ),
              },
              { label: 'Nhà cung cấp', render: (x) => x.supplierName },
              { label: 'Ngày nhận', render: (x) => dateTime(x.receivedAt) },
              { label: 'Số lượng', render: (x) => x.totalQuantity + ' sản phẩm' },
              { label: 'Tổng tiền', render: (x) => money(x.totalAmount) },
              {
                label: 'Trạng thái',
                render: (x) =>
                  x.status === 'draft'
                    ? 'Nháp'
                    : x.status === 'completed'
                      ? 'Đã nhập kho'
                      : 'Đã hủy',
              },
            ]}
          />
          <Pager data={r.data} page={page} onChange={setPage} />
        </>
      )}
    </>
  )
}
export function AdminReceiptEditor() {
  const { code } = useParams()
  const r = useApiResource<Receipt>(
    '/admin/goods-receipts/' + encodeURIComponent(code ?? ''),
    true,
    !!code,
  )
  if (code && !r.data) return <ResourceState error={r.error} loading={!r.error} reload={r.reload} />
  return <ReceiptForm key={code + '-' + r.data?.status} receipt={r.data} reload={r.reload} />
}
function ReceiptForm({ receipt, reload }: { receipt?: Receipt; reload: () => void }) {
  const navigate = useNavigate()
  const [today] = useState(() => new Date().toLocaleDateString('en-CA'))
  const suppliers = useApiResource<ApiPage<Supplier>>(
    '/admin/suppliers?pageSize=100&status=active',
    true,
  )
  const [search, setSearch] = useState('')
  const variants = useApiResource<
    ApiPage<{ variantId: number; sku: string; productName: string; size: string; color: string }>
  >('/admin/inventory?pageSize=100&q=' + encodeURIComponent(search), true)
  const [items, setItems] = useState(
    receipt?.items.map((i) => ({
      variantId: i.variantId,
      quantity: i.quantity,
      unitCost: i.unitCost,
    })) ?? [{ variantId: 0, quantity: 1, unitCost: 0 }],
  )
  const [error, setError] = useState(''),
    [pending, setPending] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmComplete, setConfirmComplete] = useState(false)
  const editable = !receipt || receipt.canEdit
  const action = async (type: string, reason?: string) => {
    if (pending || saving || (type === 'complete' && dirty)) return
    setPending(true)
    setError('')
    try {
      await adminSend(
        'POST',
        '/goods-receipts/' + receipt!.receiptCode + '/' + type,
        reason ? { reason } : undefined,
      )
      setConfirmComplete(false)
      reload()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setPending(false)
    }
  }
  return (
    <>
      <h1>{receipt?.receiptCode ?? 'Tạo phiếu nhập kho'}</h1>
      <Link to="/admin/goods-receipts">Danh sách phiếu nhập</Link>
      <Notice text={error || suppliers.error || variants.error || ''} />
      {editable ? (
        <>
          <label>
            Tìm sản phẩm/SKU
            <input value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <fieldset className="admin-fieldset" disabled={pending}>
            <AdminForm
              onDirtyChange={setDirty}
              onPendingChange={setSaving}
              fields={[
                {
                  name: 'supplierId',
                  label: 'Nhà cung cấp',
                  required: true,
                  options: [
                    { value: '', label: 'Chọn nhà cung cấp' },
                    ...(receipt?.supplier
                      ? [{ value: receipt.supplier.supplierId, label: receipt.supplier.name }]
                      : []),
                    ...(suppliers.data?.items
                      .filter((s) => s.supplierId !== receipt?.supplier?.supplierId)
                      .map((s) => ({ value: s.supplierId, label: s.name })) ?? []),
                  ],
                },
                { name: 'supplierInvoiceNo', label: 'Số hóa đơn nhà cung cấp' },
                { name: 'receivedAt', label: 'Ngày nhận', type: 'date', required: true },
                { name: 'note', label: 'Ghi chú', type: 'textarea' },
              ]}
              initial={{
                supplierId: String(receipt?.supplierId ?? receipt?.supplier?.supplierId ?? ''),
                supplierInvoiceNo: receipt?.supplierInvoiceNo ?? '',
                receivedAt: receipt?.receivedAt.slice(0, 10) ?? today,
                note: receipt?.note ?? '',
              }}
              onSave={async (v) => {
                if (items.some((i) => !i.variantId || i.quantity < 1 || i.unitCost < 0))
                  throw new Error('Chọn SKU, số lượng và giá nhập hợp lệ cho từng dòng.')
                if (new Set(items.map((i) => i.variantId)).size !== items.length)
                  throw new Error('Mỗi SKU chỉ được xuất hiện một dòng.')
                const result = await adminSend<Receipt>(
                  receipt ? 'PUT' : 'POST',
                  '/goods-receipts' + (receipt ? '/' + receipt.receiptCode : ''),
                  {
                    ...v,
                    supplierId: Number(v.supplierId),
                    receivedAt: v.receivedAt + 'T00:00:00+07:00',
                    items,
                  },
                )
                if (receipt) reload()
                else navigate('/admin/goods-receipts/' + result.receiptCode)
              }}
            >
              <div
                className="admin-table-wrap admin-receipt-lines"
                role="region"
                aria-label="Sản phẩm nhập kho, cuộn ngang để xem thêm"
                tabIndex={0}
              >
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Số lượng (sản phẩm)</th>
                      <th>Đơn giá nhập (₫)</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((i, n) => (
                      <tr key={n}>
                        <td>
                          <select
                            aria-label={'SKU dòng ' + (n + 1)}
                            required
                            value={i.variantId || ''}
                            onChange={(e) =>
                              setItems(
                                items.map((x, k) =>
                                  k === n ? { ...x, variantId: Number(e.target.value) } : x,
                                ),
                              )
                            }
                          >
                            <option value="">Chọn SKU</option>
                            {!!i.variantId &&
                              !variants.data?.items.some((v) => v.variantId === i.variantId) && (
                                <option value={i.variantId}>
                                  {receipt?.items.find((x) => x.variantId === i.variantId)?.sku ??
                                    'SKU #' + i.variantId}
                                </option>
                              )}
                            {variants.data?.items.map((v) => (
                              <option key={v.variantId} value={v.variantId}>
                                {v.sku} · {v.productName} · {v.size} · {v.color}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            aria-label={'Số lượng dòng ' + (n + 1)}
                            type="number"
                            min={1}
                            max={100000}
                            required
                            value={i.quantity}
                            onChange={(e) =>
                              setItems(
                                items.map((x, k) =>
                                  k === n ? { ...x, quantity: Number(e.target.value) } : x,
                                ),
                              )
                            }
                          />
                        </td>
                        <td>
                          <MoneyInput
                            ariaLabel={'Đơn giá nhập dòng ' + (n + 1)}
                            required
                            min={0}
                            max={100000000}
                            name="unitCost"
                            value={String(i.unitCost)}
                            onChange={(v) =>
                              setItems(
                                items.map((x, k) => (k === n ? { ...x, unitCost: Number(v) } : x)),
                              )
                            }
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            disabled={items.length === 1}
                            onClick={() => {
                              setDirty(true)
                              setItems(items.filter((_, k) => k !== n))
                            }}
                          >
                            Xóa dòng
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDirty(true)
                  setItems([...items, { variantId: 0, quantity: 1, unitCost: 0 }])
                }}
              >
                Thêm dòng
              </button>
              <p>Tổng: {money(items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0))}</p>
            </AdminForm>
          </fieldset>
        </>
      ) : (
        <section className="panel">
          <p>
            {receipt?.supplier?.name} · {dateTime(receipt?.receivedAt ?? '')}
          </p>
          {receipt?.items.map((i) => (
            <p key={i.variantId}>
              {i.sku} · {i.productName} × {i.quantity} · {money(i.lineTotal)}
            </p>
          ))}
          <h2>{money(receipt?.totalAmount ?? 0)}</h2>
        </section>
      )}
      {receipt && (
        <div className="panel">
          <p>Chỉ hoàn tất phiếu khi đã kiểm tra hàng thực nhận. Phiếu hoàn tất sẽ tăng tồn kho.</p>
          {dirty && (
            <p className="notice" role="status">
              Có thay đổi chưa lưu. Hãy lưu phiếu trước khi hoàn tất nhập kho.
            </p>
          )}
          {receipt.canComplete && (
            <button
              className="button primary"
              disabled={pending || saving || dirty}
              onClick={() => setConfirmComplete(true)}
            >
              Hoàn tất nhập kho
            </button>
          )}
          {receipt.canCancel && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void action('cancel', String(new FormData(e.currentTarget).get('reason')))
              }}
            >
              <label>
                Lý do hủy
                <textarea name="reason" required minLength={10} maxLength={300} />
              </label>
              <button className="button outline" disabled={pending || saving}>
                Hủy phiếu
              </button>
            </form>
          )}
          <button
            disabled={pending}
            onClick={async () => {
              setPending(true)
              try {
                const blob = await httpApi.request<Blob>(
                  '/admin/goods-receipts/' + receipt.receiptCode + '/print',
                  {},
                  true,
                  'blob',
                )
                const url = URL.createObjectURL(blob),
                  a = document.createElement('a')
                a.href = url
                a.download = receipt.receiptCode + '.html'
                a.click()
                setTimeout(() => URL.revokeObjectURL(url), 1000)
              } catch (e) {
                setError(errorText(e))
              } finally {
                setPending(false)
              }
            }}
          >
            Tải bản in
          </button>
        </div>
      )}
      {confirmComplete && receipt && (
        <AdminModal
          title="Xác nhận hoàn tất nhập kho"
          onDismiss={() => {
            if (!pending) setConfirmComplete(false)
          }}
        >
          <p>
            Hoàn tất phiếu {receipt.receiptCode} sẽ tăng tồn kho theo dữ liệu đã lưu. Phiếu hoàn tất
            không thể chỉnh sửa.
          </p>
          <p>
            {receipt.totalQuantity} sản phẩm · {money(receipt.totalAmount)}
          </p>
          <div className="button-row">
            <button
              className="button outline"
              disabled={pending}
              onClick={() => setConfirmComplete(false)}
            >
              Quay lại
            </button>
            <button
              className="button primary"
              disabled={pending || saving || dirty}
              onClick={() => void action('complete')}
            >
              {pending ? 'Đang hoàn tất…' : 'Xác nhận nhập kho'}
            </button>
          </div>
          <Notice text={error} />
        </AdminModal>
      )}
    </>
  )
}
