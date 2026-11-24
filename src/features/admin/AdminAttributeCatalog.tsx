import { useState } from 'react'
import { useApiResource } from '../../useApiResource'
import { adminSend } from '../../adminApi'
import { AdminForm, AdminModal, DataTable, ResourceState } from './shared'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'
import { label, options } from '../../lib/labels'
type Attribute = {
  id: number
  name: string
  slug: string
  description: string
  displayOrder: number
  status: string
  productCount: number
}
export function AdminAttributeCatalog({ kind }: { kind: 'materials' | 'occasions' }) {
  const resource = useApiResource<Attribute[]>('/admin/' + kind, true)
  const [editing, setEditing] = useState<Attribute | null | undefined>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <>
      <div className="section-head">
        <h1>{kind === 'materials' ? 'Chất liệu' : 'Công dụng'}</h1>
        <button className="button primary" onClick={() => setEditing(null)}>
          Thêm mới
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
          rowKey={(row) => row.id}
          columns={[
            { label: 'Tên', render: (row) => row.name },
            { label: 'Slug', render: (row) => row.slug },
            { label: 'Sản phẩm', render: (row) => row.productCount },
            { label: 'Trạng thái', render: (row) => label(row.status) },
            {
              label: 'Thao tác',
              render: (row) => (
                <div className="button-row">
                  <button onClick={() => setEditing(row)}>Sửa</button>
                  <button
                    disabled={busy || row.productCount > 0}
                    onClick={async () => {
                      if (!confirm('Xóa ' + row.name + '?')) return
                      setBusy(true)
                      try {
                        await adminSend('DELETE', '/' + kind + '/' + row.id)
                        resource.reload()
                      } catch (e) {
                        setError(errorText(e))
                      } finally {
                        setBusy(false)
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
        <AdminModal title={editing ? 'Sửa' : 'Thêm mới'} onDismiss={() => setEditing(undefined)}>
          <AdminForm
            fields={[
              { name: 'name', label: 'Tên', required: true, min: 2, max: 100 },
              { name: 'slug', label: 'Slug' },
              { name: 'description', label: 'Mô tả', type: 'textarea', max: 500 },
              { name: 'displayOrder', label: 'Thứ tự', type: 'number', min: 0, max: 10000 },
              { name: 'status', label: 'Trạng thái', options: options(['active', 'hidden']) },
            ]}
            initial={{
              name: editing?.name ?? '',
              slug: editing?.slug ?? '',
              description: editing?.description ?? '',
              displayOrder: String(editing?.displayOrder ?? 0),
              status: editing?.status ?? 'active',
            }}
            onSave={async (values) => {
              await adminSend(
                editing ? 'PATCH' : 'POST',
                '/' + kind + (editing ? '/' + editing.id : ''),
                { ...values, displayOrder: Number(values.displayOrder) },
              )
              setEditing(undefined)
              resource.reload()
            }}
          />
        </AdminModal>
      )}
    </>
  )
}
