import { useState } from 'react'
import { useApiResource } from '../../useApiResource'
import { adminSend } from '../../adminApi'
import { AdminModal as Modal } from './shared'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'
import { label, options } from '../../lib/labels'
import { AdminForm, DataTable, ResourceState, type Field } from './shared'
import type { Category, Size, Color, Chart, ChartItem } from '../../adminTypes'

export function AdminCategories() {
  const resource = useApiResource<Category[]>('/admin/categories', true)
  const [editing, setEditing] = useState<Category | null | undefined>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const fields: Field[] = [
    { name: 'name', label: 'Tên danh mục', required: true, max: 100 },
    { name: 'slug', label: 'Slug' },
    { name: 'description', label: 'Mô tả', type: 'textarea' },
    { name: 'group', label: 'Nhóm', options: options(['clothing', 'accessory']) },
    {
      name: 'gender',
      label: 'Dành cho',
      options: options(['male', 'female', 'unisex']),
      helper: 'Quyết định danh mục nằm ở tab Nam hay Nữ trên menu; Unisex hiện ở cả hai.',
    },
    { name: 'displayOrder', label: 'Thứ tự', type: 'number', min: 0 },
    { name: 'status', label: 'Trạng thái', options: options(['active', 'hidden']) },
  ]
  return (
    <>
      <div className="admin-toolbar">
        <h1>Danh mục</h1>
        <button className="button primary" onClick={() => setEditing(null)}>
          Thêm danh mục
        </button>
      </div>
      <ResourceState
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      <Notice text={error} />
      {resource.data && (
        <DataTable
          rows={resource.data}
          rowKey={(row) => row.categoryId}
          columns={[
            { label: 'Tên', render: (row) => row.name },
            { label: 'Slug', render: (row) => row.slug },
            { label: 'Nhóm', render: (row) => label(row.group ?? 'clothing') },
            { label: 'Dành cho', render: (row) => label(row.gender ?? 'unisex') },
            { label: 'Sản phẩm', render: (row) => row.productCount },
            { label: 'Trạng thái', render: (row) => label(row.status) },
            {
              label: 'Thao tác',
              render: (row) => (
                <div className="admin-row-actions">
                  <button onClick={() => setEditing(row)}>Sửa</button>
                  <button
                    disabled={pending || row.productCount > 0}
                    title={
                      row.productCount > 0
                        ? 'Không thể xóa danh mục đang có sản phẩm. Có thể đổi sang trạng thái ẩn.'
                        : undefined
                    }
                    onClick={async () => {
                      if (!confirm('Xóa danh mục ' + row.name + '?')) return
                      setPending(true)
                      try {
                        await adminSend('DELETE', '/categories/' + row.categoryId)
                        resource.reload()
                      } catch (e) {
                        setError(errorText(e))
                      } finally {
                        setPending(false)
                      }
                    }}
                  >
                    Xóa
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}
      {editing !== undefined && (
        <Modal
          title={editing ? 'Sửa danh mục' : 'Thêm danh mục'}
          onDismiss={() => setEditing(undefined)}
        >
          <AdminForm
            key={editing?.categoryId ?? 'new'}
            fields={fields}
            initial={{
              name: editing?.name ?? '',
              slug: editing?.slug ?? '',
              description: editing?.description ?? '',
              displayOrder: String(editing?.displayOrder ?? 0),
              status: editing?.status ?? 'active',
              group: editing?.group ?? 'clothing',
              gender: editing?.gender ?? 'unisex',
            }}
            onSave={async (values) => {
              await adminSend(
                editing ? 'PATCH' : 'POST',
                '/categories' + (editing ? '/' + editing.categoryId : ''),
                { ...values, displayOrder: Number(values.displayOrder) },
              )
              resource.reload()
              setEditing(undefined)
            }}
          />
        </Modal>
      )}
    </>
  )
}
export function AdminAttributes() {
  return (
    <>
      <h1>Size và màu</h1>
      <Attributes kind="sizes" />
      <Attributes kind="colors" />
    </>
  )
}
function Attributes({ kind }: { kind: 'sizes' | 'colors' }) {
  const resource = useApiResource<(Size & Color)[]>('/admin/' + kind, true)
  const [editing, setEditing] = useState<(Size & Color) | null | undefined>()
  const fields: Field[] = [
    { name: 'name', label: 'Tên', required: true },
    ...(kind === 'colors' ? [{ name: 'hexCode', label: 'Mã màu', required: true }] : []),
    ...(kind === 'sizes'
      ? [
          {
            name: 'sizeGroup',
            label: 'Nhóm size',
            options: options(['clothing', 'one_size', 'belt', 'socks']),
            helper:
              'Quần áo dùng S–3XL; phụ kiện dùng Free size; thắt lưng theo cm; tất theo cỡ chân.',
          },
          { name: 'displayOrder', label: 'Thứ tự', type: 'number' as const, min: 0 },
        ]
      : []),
    { name: 'status', label: 'Trạng thái', options: options(['active', 'hidden']) },
  ]
  return (
    <section className="panel">
      <div className="section-head">
        <h2>{kind === 'sizes' ? 'Kích thước' : 'Màu sắc'}</h2>
        <button className="button outline" onClick={() => setEditing(null)}>
          Thêm
        </button>
      </div>
      <ResourceState
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      {resource.data && (
        <DataTable
          rows={resource.data}
          rowKey={(row) => (kind === 'sizes' ? row.sizeId : row.colorId)}
          columns={[
            { label: 'Tên', render: (row) => row.name },
            {
              label: kind === 'sizes' ? 'Nhóm' : 'Mã màu',
              render: (row) =>
                kind === 'sizes' ? (
                  label(row.sizeGroup ?? 'clothing')
                ) : kind === 'colors' ? (
                  <span className="admin-color-options">
                    <i style={{ background: row.hexCode }} />
                    {row.hexCode}
                  </span>
                ) : (
                  '—'
                ),
            },
            { label: 'Biến thể', render: (row) => row.variantCount },
            { label: 'Trạng thái', render: (row) => label(row.status) },
            {
              label: 'Thao tác',
              render: (row) => <button onClick={() => setEditing(row)}>Sửa</button>,
            },
          ]}
        />
      )}
      {editing !== undefined && (
        <Modal title={editing ? 'Sửa' : 'Thêm'} onDismiss={() => setEditing(undefined)}>
          <AdminForm
            fields={fields}
            initial={{
              name: editing?.name ?? '',
              hexCode: editing?.hexCode ?? '#000000',
              status: editing?.status ?? 'active',
              displayOrder: String(editing?.displayOrder ?? 0),
              sizeGroup: editing?.sizeGroup ?? 'clothing',
            }}
            onSave={async (values) => {
              await adminSend(
                editing ? 'PATCH' : 'POST',
                '/' +
                  kind +
                  (editing ? '/' + (kind === 'sizes' ? editing.sizeId : editing.colorId) : ''),
                {
                  ...values,
                  ...(kind === 'sizes'
                    ? { displayOrder: Number(values.displayOrder) }
                    : { sizeGroup: undefined }),
                },
              )
              setEditing(undefined)
              resource.reload()
            }}
          />
          {editing && editing.variantCount === 0 && (
            <AdminForm
              fields={[]}
              submit="Xóa"
              onSave={async () => {
                await adminSend(
                  'DELETE',
                  '/' + kind + '/' + (kind === 'sizes' ? editing.sizeId : editing.colorId),
                )
                setEditing(undefined)
                resource.reload()
              }}
            />
          )}
        </Modal>
      )}
    </section>
  )
}
export function AdminSizeCharts() {
  const resource = useApiResource<Chart[]>('/admin/size-charts', true)
  const [editing, setEditing] = useState<number | null | undefined>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  return (
    <>
      <div className="admin-toolbar">
        <h1>Bảng size</h1>
        <button className="button primary" onClick={() => setEditing(null)}>
          Thêm bảng size
        </button>
      </div>
      <Notice text={error} />
      <ResourceState
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      {resource.data && (
        <DataTable
          rows={resource.data}
          rowKey={(row) => row.sizeChartId}
          columns={[
            {
              label: 'Tên',
              render: (row) => (
                <>
                  {row.name}
                  {row.isDefault && <span className="mini-badge">Mặc định</span>}
                </>
              ),
            },
            { label: 'Danh mục', render: (row) => row.categoryName },
            { label: 'Số size', render: (row) => row.itemCount },
            { label: 'Sản phẩm', render: (row) => row.productCount },
            {
              label: 'Thao tác',
              render: (row) => (
                <div className="admin-row-actions">
                  <button onClick={() => setEditing(row.sizeChartId)}>Sửa</button>
                  <button
                    disabled={pending}
                    onClick={async () => {
                      setPending(true)
                      try {
                        await adminSend('POST', '/size-charts/' + row.sizeChartId + '/duplicate')
                        resource.reload()
                      } catch (e) {
                        setError(errorText(e))
                      } finally {
                        setPending(false)
                      }
                    }}
                  >
                    Nhân bản
                  </button>
                  <button
                    disabled={pending || row.productCount > 0}
                    title={
                      row.productCount > 0
                        ? 'Không thể xóa bảng size đang được sản phẩm sử dụng.'
                        : undefined
                    }
                    onClick={async () => {
                      if (!confirm('Xóa bảng size này?')) return
                      setPending(true)
                      try {
                        await adminSend('DELETE', '/size-charts/' + row.sizeChartId)
                        resource.reload()
                      } catch (e) {
                        setError(errorText(e))
                      } finally {
                        setPending(false)
                      }
                    }}
                  >
                    Xóa
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}
      {editing !== undefined && (
        <Modal title="Bảng size" onDismiss={() => setEditing(undefined)}>
          <ChartEditor
            id={editing}
            done={() => {
              setEditing(undefined)
              resource.reload()
            }}
          />
        </Modal>
      )}
    </>
  )
}
function ChartEditor({ id, done }: { id: number | null; done: () => void }) {
  const resource = useApiResource<Chart>(
    id ? '/admin/size-charts/' + id : '/admin/size-charts/0',
    true,
    id !== null,
  )
  const categories = useApiResource<Category[]>('/admin/categories', true)
  if (!categories.data)
    return (
      <ResourceState
        error={categories.error}
        loading={!categories.error}
        reload={categories.reload}
      />
    )
  if (id && !resource.data)
    return (
      <ResourceState error={resource.error} loading={!resource.error} reload={resource.reload} />
    )
  return (
    <ChartForm
      initial={id ? resource.data : undefined}
      categories={categories.data ?? []}
      done={done}
    />
  )
}
const emptyItem: ChartItem = {
  sizeLabel: '',
  chestCm: null,
  waistCm: null,
  hipCm: null,
  lengthCm: null,
  notes: '',
}
function ChartForm({
  initial,
  categories,
  done,
}: {
  initial?: Chart
  categories: Category[]
  done: () => void
}) {
  const [items, setItems] = useState<ChartItem[]>(initial?.items ?? [{ ...emptyItem }])
  return (
    <AdminForm
      fields={[
        { name: 'name', label: 'Tên bảng', required: true },
        { name: 'description', label: 'Mô tả', type: 'textarea' },
        {
          name: 'isDefault',
          label: 'Bảng mặc định cho danh mục',
          options: [
            { value: 'false', label: 'Không' },
            { value: 'true', label: 'Có' },
          ],
        },
        {
          name: 'categoryId',
          label: 'Danh mục',
          options: [
            { value: '', label: 'Tất cả' },
            ...categories.map((row) => ({ value: row.categoryId, label: row.name })),
          ],
        },
      ]}
      initial={{
        name: initial?.name ?? '',
        description: initial?.description ?? '',
        categoryId: String(initial?.categoryId ?? ''),
        isDefault: String(initial?.isDefault ?? false),
      }}
      onSave={async (values) => {
        await adminSend(
          initial ? 'PUT' : 'POST',
          '/size-charts' + (initial ? '/' + initial.sizeChartId : ''),
          {
            ...values,
            isDefault: values.isDefault === 'true',
            categoryId: values.categoryId ? Number(values.categoryId) : null,
            items: items.map((row, displayOrder) => ({ ...row, displayOrder })),
          },
        )
        done()
      }}
    >
      <h3>Thông số theo size</h3>
      <div className="admin-table-wrap">
        <table className="admin-table size-chart-editor">
          <thead>
            <tr>
              {[
                'Size',
                'Ngực (cm)',
                'Eo (cm)',
                'Hông (cm)',
                'Cao từ (cm)',
                'Cao đến (cm)',
                'Nặng từ (kg)',
                'Nặng đến (kg)',
                'Ghi chú',
                'Thao tác',
              ].map((title) => (
                <th key={title}>{title}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index}>
                <td>
                  <input
                    aria-label={'Size dòng ' + (index + 1)}
                    required
                    value={item.sizeLabel}
                    onChange={(event) =>
                      setItems(
                        items.map((row, i) =>
                          i === index ? { ...row, sizeLabel: event.target.value } : row,
                        ),
                      )
                    }
                  />
                </td>
                {(
                  [
                    'chestCm',
                    'waistCm',
                    'hipCm',
                    'heightMinCm',
                    'heightMaxCm',
                    'weightMinKg',
                    'weightMaxKg',
                  ] as const
                ).map((key) => (
                  <td key={key}>
                    <input
                      aria-label={
                        {
                          chestCm: 'Ngực',
                          waistCm: 'Eo',
                          hipCm: 'Hông',
                          heightMinCm: 'Chiều cao từ',
                          heightMaxCm: 'Chiều cao đến',
                          weightMinKg: 'Cân nặng từ',
                          weightMaxKg: 'Cân nặng đến',
                        }[key] +
                        ' dòng ' +
                        (index + 1)
                      }
                      type="number"
                      min={0}
                      step="0.1"
                      value={item[key] ?? ''}
                      onChange={(event) =>
                        setItems(
                          items.map((row, i) =>
                            i === index
                              ? {
                                  ...row,
                                  [key]: event.target.value ? Number(event.target.value) : null,
                                }
                              : row,
                          ),
                        )
                      }
                    />
                  </td>
                ))}
                <td>
                  <input
                    aria-label={'Ghi chú dòng ' + (index + 1)}
                    value={item.notes ?? ''}
                    onChange={(event) =>
                      setItems(
                        items.map((row, i) =>
                          i === index ? { ...row, notes: event.target.value } : row,
                        ),
                      )
                    }
                  />
                </td>
                <td>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => {
                      const next = [...items]
                      ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
                      setItems(next)
                    }}
                  >
                    Lên
                  </button>
                  <button
                    type="button"
                    disabled={items.length === 1}
                    onClick={() => setItems(items.filter((_, i) => i !== index))}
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
        className="button outline"
        disabled={items.length >= 30}
        onClick={() => setItems([...items, { ...emptyItem }])}
      >
        Thêm dòng
      </button>
    </AdminForm>
  )
}
