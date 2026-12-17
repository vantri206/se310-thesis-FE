import { NewProductMedia } from './NewProductMedia'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { adminSend, adminUpload, queryString } from '../../adminApi'
import { useApiResource } from '../../useApiResource'
import { AdminModal as Modal } from './shared'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'
import { label, options } from '../../lib/labels'
import { money } from '../../domain'
import type { ApiPage } from '../../customerTypes'
import type {
  AdminProduct,
  AdminVariant,
  Category,
  Chart,
  Color,
  ProductImage,
  ProductRow,
  Size,
} from '../../adminTypes'
import {
  AdminForm,
  DataTable,
  Filters,
  Pager,
  ResourceState,
  StatusSelect,
  type Field,
} from './shared'

export function AdminProducts() {
  const [page, setPage] = useState(1),
    [query, setQuery] = useState('')
  const resource = useApiResource<ApiPage<ProductRow>>(
    '/admin/products?' + query + '&page=' + page,
    true,
  )
  return (
    <>
      <div className="admin-toolbar">
        <h1>Sản phẩm</h1>
        <Link className="button primary" to="/admin/products/new">
          Tạo sản phẩm
        </Link>
      </div>
      <Filters
        query={query}
        onSearch={(form) => {
          setPage(1)
          setQuery(queryString({ q: String(form.get('q')), status: String(form.get('status')) }))
        }}
      >
        <label>
          Tìm tên hoặc SKU
          <input name="q" />
        </label>
        <StatusSelect values={['draft', 'active', 'hidden']} />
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
            rowKey={(row) => row.productId}
            columns={[
              {
                label: 'Sản phẩm',
                render: (row) => (
                  <Link to={'/admin/products/' + row.productId + '/edit'}>{row.name}</Link>
                ),
              },
              { label: 'Danh mục', render: (row) => row.categoryName },
              {
                label: 'Giá từ',
                render: (row) => (row.priceMin === null ? '—' : money(row.priceMin)),
              },
              { label: 'Biến thể', render: (row) => row.variantCount },
              { label: 'Khả dụng', render: (row) => row.totalAvailable },
              { label: 'Trạng thái', render: (row) => label(row.status) },
            ]}
          />
          <Pager data={resource.data} page={page} onChange={setPage} />
        </>
      )}
    </>
  )
}
export function AdminProductEditor() {
  const { id } = useParams()
  const [newImages, setNewImages] = useState<ProductImage[]>([])
  const [uploading, setUploading] = useState(false)
  const [occasionSelection, setOccasionSelection] = useState<{
    productId?: number
    ids: number[]
  }>()
  const materials = useApiResource<{ id: number; name: string }[]>('/admin/materials', true)
  const occasions = useApiResource<{ id: number; name: string }[]>('/admin/occasions', true)
  const resource = useApiResource<AdminProduct>('/admin/products/' + (id ?? '0'), true, !!id)
  const categories = useApiResource<Category[]>('/admin/categories', true)
  const charts = useApiResource<Chart[]>('/admin/size-charts', true)
  const navigate = useNavigate()
  const occasionIds =
    occasionSelection && occasionSelection.productId === resource.data?.productId
      ? occasionSelection.ids
      : (resource.data?.occasions?.map((item) => item.id) ?? [])
  const setOccasionIds = (ids: number[]) =>
    setOccasionSelection({ productId: resource.data?.productId, ids })
  if (id && !resource.data)
    return (
      <ResourceState error={resource.error} loading={!resource.error} reload={resource.reload} />
    )
  if (!categories.data || !charts.data)
    return (
      <ResourceState
        error={categories.error ?? charts.error}
        loading={!categories.error && !charts.error}
        reload={() => {
          categories.reload()
          charts.reload()
        }}
      />
    )
  const product = id ? resource.data : undefined
  const fields: Field[] = [
    { name: 'name', label: 'Tên sản phẩm', required: true, max: 150 },
    { name: 'slug', label: 'Slug' },
    {
      name: 'categoryId',
      label: 'Danh mục',
      required: true,
      options: [
        { value: '', label: 'Chọn danh mục' },
        ...categories.data.map((row) => ({ value: row.categoryId, label: row.name })),
      ],
    },
    { name: 'description', label: 'Mô tả', type: 'textarea' },
    {
      name: 'materialId',
      label: 'Chất liệu',
      options: [
        { value: '', label: 'Chọn chất liệu' },
        ...(materials.data ?? []).map((item) => ({ value: item.id, label: item.name })),
      ],
    },
    { name: 'materialDetail', label: 'Chi tiết chất liệu', max: 150 },
    { name: 'careInstructions', label: 'Hướng dẫn bảo quản', type: 'textarea', max: 1000 },
    { name: 'basePrice', label: 'Giá cơ bản', type: 'number', required: true, min: 1 },
    {
      name: 'compareAtPrice',
      label: 'Giá gốc (gạch ngang)',
      type: 'number',
      min: 0,
      helper: 'Để trống nếu không giảm giá; phải lớn hơn giá cơ bản.',
    },
    {
      name: 'sizeChartId',
      label: 'Bảng size',
      options: [
        { value: '0', label: 'Không dùng' },
        ...charts.data.map((row) => ({ value: row.sizeChartId, label: row.name })),
      ],
    },
  ]
  return (
    <>
      <Link to="/admin/products">Về danh sách</Link>
      <h1>{product ? 'Sửa sản phẩm' : 'Tạo sản phẩm'}</h1>
      <Notice text={materials.error ?? occasions.error ?? ''} />
      <AdminForm
        key={product?.productId ?? 'new'}
        fields={fields}
        initial={{
          name: product?.name ?? '',
          slug: product?.slug ?? '',
          categoryId: String(product?.categoryId ?? ''),
          description: product?.description ?? '',
          materialId: String(product?.materialId ?? ''),
          materialDetail: product?.materialDetail ?? product?.material ?? '',
          careInstructions: product?.careInstructions ?? '',
          basePrice: String(product?.basePrice ?? ''),
          compareAtPrice: product?.compareAtPrice ? String(product.compareAtPrice) : '',
          sizeChartId: String(product?.sizeChartId ?? 0),
        }}
        onSave={async (values) => {
          if (uploading) throw Error('Vui lòng đợi upload ảnh hoàn tất.')
          const payload = {
            ...values,
            materialId: values.materialId ? Number(values.materialId) : null,
            occasionIds,
            categoryId: Number(values.categoryId),
            basePrice: Number(values.basePrice),
            // Empty clears the compare-at price (the API treats 0 as unset).
            compareAtPrice: Number(values.compareAtPrice) || 0,
            sizeChartId: Number(values.sizeChartId),
          }
          if (product) {
            await adminSend('PATCH', '/products/' + product.productId, payload)
            resource.reload()
          } else {
            const created = await adminSend<AdminProduct>('POST', '/products', {
              ...payload,
              sizeChartId: Number(values.sizeChartId) || null,
              status: 'draft',
              images: newImages,
              variants: [],
            })
            navigate('/admin/products/' + created.productId + '/edit')
          }
        }}
      >
        <fieldset className="admin-product-occasions">
          <legend>Công dụng</legend>
          <p className="admin-form-help">Chọn các nhu cầu sử dụng phù hợp với sản phẩm.</p>
          {occasions.data?.map((item) => (
            <label key={item.id} className="inline-check">
              <input
                type="checkbox"
                checked={occasionIds.includes(item.id)}
                onChange={(e) =>
                  setOccasionIds(
                    e.target.checked
                      ? [...occasionIds, item.id]
                      : occasionIds.filter((id) => id !== item.id),
                  )
                }
              />
              {item.name}
            </label>
          ))}
        </fieldset>
        {!product && (
          <NewProductMedia images={newImages} onChange={setNewImages} onBusy={setUploading} />
        )}
      </AdminForm>
      {product && (
        <>
          <ProductStatus product={product} reload={resource.reload} />
          <Variants
            key={'variants' + product.productId}
            product={product}
            reload={resource.reload}
          />
          <ImageEditor
            key={'images' + product.productId}
            product={product}
            reload={resource.reload}
          />
        </>
      )}
    </>
  )
}
function ProductStatus({ product, reload }: { product: AdminProduct; reload: () => void }) {
  return (
    <AdminForm
      fields={[
        { name: 'status', label: 'Trạng thái', options: options(['draft', 'active', 'hidden']) },
      ]}
      initial={{ status: product.status }}
      submit="Đổi trạng thái"
      onSave={async (values) => {
        await adminSend('PATCH', '/products/' + product.productId + '/status', values)
        reload()
      }}
    />
  )
}
function ImageEditor({ product, reload }: { product: AdminProduct; reload: () => void }) {
  const colors = useApiResource<Color[]>('/admin/colors', true)
  const [images, setImages] = useState<ProductImage[]>(product.images)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])
  const save = async () => {
    if (pending) return
    setPending(true)
    setError('')
    try {
      await adminSend('PUT', '/products/' + product.productId + '/images', {
        images: images.map((image, sortOrder) => ({ ...image, sortOrder })),
      })
      reload()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setPending(false)
    }
  }
  return (
    <section className="panel admin-product-media">
      <h2>Ảnh sản phẩm</h2>
      <p className="admin-form-help">
        Chọn ảnh chính, màu tương ứng và lưu danh sách sau khi chỉnh sửa.
      </p>
      <Notice text={error} />
      {warnings.map((w, i) => (
        <p key={i}>{w}</p>
      ))}
      <div className="admin-editor-images">
        {images.map((image, index) => (
          <div key={index}>
            {image.url && <img src={image.url} alt={image.altText} />}
            <label>
              URL ảnh
              <input
                disabled={pending}
                value={image.url}
                onChange={(e) =>
                  setImages(
                    images.map((row, i) => (i === index ? { ...row, url: e.target.value } : row)),
                  )
                }
              />
            </label>
            <label>
              Màu sắc
              <select
                disabled={pending}
                value={image.colorId ?? ''}
                onChange={(e) =>
                  setImages(
                    images.map((row, i) =>
                      i === index
                        ? { ...row, colorId: e.target.value ? Number(e.target.value) : null }
                        : row,
                    ),
                  )
                }
              >
                <option value="">Tất cả màu</option>
                {colors.data?.map((c) => (
                  <option key={c.colorId} value={c.colorId}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="radio"
                name="primaryImage"
                checked={image.isPrimary ?? index === 0}
                disabled={pending}
                onChange={() =>
                  setImages(images.map((row, i) => ({ ...row, isPrimary: i === index })))
                }
              />
              Ảnh chính
            </label>
            {(['focalX', 'focalY'] as const).map((axis) => (
              <label key={axis}>
                {axis === 'focalX' ? 'Điểm lấy nét ngang' : 'Điểm lấy nét dọc'}
                <input
                  type="range"
                  min={0}
                  max={1}
                  step="0.01"
                  disabled={pending}
                  value={image[axis] ?? 0.5}
                  onChange={(e) =>
                    setImages(
                      images.map((row, i) =>
                        i === index ? { ...row, [axis]: Number(e.target.value) } : row,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <label>
              Mô tả ảnh
              <input
                disabled={pending}
                value={image.altText ?? ''}
                onChange={(e) =>
                  setImages(
                    images.map((row, i) =>
                      i === index ? { ...row, altText: e.target.value } : row,
                    ),
                  )
                }
              />
            </label>
            <button
              disabled={pending || index === 0}
              onClick={() => {
                const next = [...images]
                ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
                setImages(next)
              }}
            >
              Lên trước
            </button>
            <button
              disabled={pending}
              onClick={() => setImages(images.filter((_, i) => i !== index))}
            >
              Bỏ ảnh
            </button>
          </div>
        ))}
      </div>
      <label className="admin-upload-zone">
        <strong>Thêm ảnh sản phẩm</strong>
        <span>Chọn nhiều ảnh JPEG, PNG hoặc WebP, tối đa 20 MB mỗi ảnh.</span>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          disabled={pending}
          onChange={async (e) => {
            const input = e.currentTarget
            const files = Array.from(input.files ?? [])
            if (!files.length) return
            setPending(true)
            setError('')
            const errors: string[] = []
            const notes: string[] = []
            for (const file of files) {
              try {
                if (file.size > 20 * 1024 * 1024) throw Error('Ảnh vượt 20 MB.')
                const uploaded = await adminUpload(file)
                notes.push(...(uploaded.warnings ?? []))
                setImages((rows) => [
                  ...rows,
                  {
                    isPrimary: rows.length === 0,
                    url: uploaded.url,
                    mediaId: uploaded.mediaId,
                    altText: product.name,
                    colorId: null,
                    sortOrder: rows.length,
                  },
                ])
              } catch (e) {
                errors.push(file.name + ': ' + errorText(e))
              }
            }
            setError(errors.join('\n'))
            setWarnings(notes)
            input.value = ''
            setPending(false)
          }}
        />
      </label>
      <div className="button-row">
        <button
          className="button outline"
          disabled={pending}
          onClick={() =>
            setImages([
              ...images,
              { url: '', altText: '', colorId: null, sortOrder: images.length },
            ])
          }
        >
          Thêm URL ảnh
        </button>
        <button className="button primary" disabled={pending} onClick={() => void save()}>
          {pending ? 'Đang xử lý ảnh…' : 'Lưu danh sách ảnh'}
        </button>
      </div>
    </section>
  )
}
function Variants({ product, reload }: { product: AdminProduct; reload: () => void }) {
  const sizes = useApiResource<Size[]>('/admin/sizes', true),
    colors = useApiResource<Color[]>('/admin/colors', true)
  const [editing, setEditing] = useState<AdminVariant | null | undefined>()
  const [pending, setPending] = useState(false),
    [error, setError] = useState('')
  const fields: Field[] = [
    { name: 'sku', label: 'SKU', required: true },
    ...(!editing
      ? [
          {
            name: 'sizeId',
            label: 'Size',
            required: true,
            options: [
              { value: '', label: 'Chọn size' },
              ...(sizes.data ?? []).map((row) => ({ value: row.sizeId, label: row.name })),
            ],
          },
          {
            name: 'colorId',
            label: 'Màu',
            required: true,
            options: [
              { value: '', label: 'Chọn màu' },
              ...(colors.data ?? []).map((row) => ({
                value: row.colorId,
                label: row.name,
                hexCode: row.hexCode,
              })),
            ],
          },

          { name: 'lowStockThreshold', label: 'Ngưỡng cảnh báo', type: 'number' as const, min: 0 },
        ]
      : []),
    { name: 'price', label: 'Giá', type: 'number', min: 1, required: true },
    { name: 'status', label: 'Trạng thái', options: options(['active', 'hidden']) },
  ]
  return (
    <section className="panel">
      <div className="section-head">
        <h2>Biến thể</h2>
        <button
          className="button outline"
          disabled={!sizes.data || !colors.data}
          onClick={() => setEditing(null)}
        >
          Thêm biến thể
        </button>
      </div>
      <Notice text={error} />
      <ResourceState
        error={sizes.error ?? colors.error}
        loading={(!sizes.data || !colors.data) && !sizes.error && !colors.error}
        reload={() => {
          sizes.reload()
          colors.reload()
        }}
      />
      <DataTable
        rows={product.variants}
        rowKey={(row) => row.variantId}
        columns={[
          { label: 'SKU', render: (row) => row.sku },
          { label: 'Size / Màu', render: (row) => row.size + ' / ' + row.color },
          { label: 'Giá', render: (row) => money(row.price ?? product.basePrice) },
          { label: 'Khả dụng', render: (row) => row.available },
          { label: 'Trạng thái', render: (row) => label(row.status) },
          {
            label: 'Thao tác',
            render: (row) => (
              <div className="admin-row-actions">
                <button onClick={() => setEditing(row)}>Sửa</button>
                <button
                  disabled={pending || row.hasOrders}
                  title={row.hasOrders ? 'Biến thể đã có đơn hàng' : undefined}
                  onClick={async () => {
                    if (!confirm('Xóa biến thể ' + row.sku + '?')) return
                    setPending(true)
                    try {
                      await adminSend('DELETE', '/variants/' + row.variantId)
                      reload()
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
      {editing !== undefined && (
        <Modal
          title={editing ? 'Sửa biến thể' : 'Thêm biến thể'}
          onDismiss={() => setEditing(undefined)}
        >
          <AdminForm
            fields={fields}
            initial={{
              sku: editing?.sku ?? '',
              sizeId: '',
              colorId: '',
              price: String(editing?.price ?? product.basePrice),
              initialOnHand: '0',
              lowStockThreshold: '2',
              status: editing?.status ?? 'active',
            }}
            onSave={async (values) => {
              await adminSend(
                editing ? 'PATCH' : 'POST',
                editing
                  ? '/variants/' + editing.variantId
                  : '/products/' + product.productId + '/variants',
                editing
                  ? { sku: values.sku, price: Number(values.price), status: values.status }
                  : {
                      ...values,
                      price: Number(values.price),
                      sizeId: Number(values.sizeId),
                      colorId: Number(values.colorId),
                      initialOnHand: 0,
                      lowStockThreshold: Number(values.lowStockThreshold),
                    },
              )
              setEditing(undefined)
              reload()
            }}
          />
        </Modal>
      )}
    </section>
  )
}
