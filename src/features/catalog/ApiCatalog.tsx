import { MoneyInput } from '../../components/MoneyInput'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ProductFilters } from '../../services'
import { useApiResource } from '../../useApiResource'
import type { ApiPage } from '../../customerTypes'
import { ListingCard, type ListingProduct } from './ListingCard'

import { Notice, Empty } from '../../components/feedback'
import { Breadcrumb } from '../../components/Breadcrumb'

function useUrlDraft(value: string) {
  const [draft, setDraft] = useState({ source: value, value })
  if (draft.source !== value) setDraft({ source: value, value })
  return [
    draft.source === value ? draft.value : value,
    (next: string) => setDraft({ source: value, value: next }),
  ] as const
}

export function ApiCatalog() {
  const categoryResource =
    useApiResource<{ categoryId: number; name: string; slug: string }[]>('/categories')
  const materialResource =
    useApiResource<{ id: number; name: string; slug: string }[]>('/materials')
  const occasionResource =
    useApiResource<{ id: number; name: string; slug: string }[]>('/occasions')
  const categories = (categoryResource.data ?? []).map((item) => ({
    id: String(item.categoryId),
    name: item.name,
  }))
  const materialOptions = (materialResource.data ?? []).map((item) => ({
    value: item.slug,
    label: item.name,
  }))
  const suitableForOptions = (occasionResource.data ?? []).map((item) => ({
    value: item.slug,
    label: item.name,
  }))

  const [params, setParams] = useSearchParams()
  const [q, setQ] = useUrlDraft(params.get('q') || '')
  const [min, setMin] = useUrlDraft(params.get('minPrice') || '')
  const [max, setMax] = useUrlDraft(params.get('maxPrice') || '')
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const filters: Omit<ProductFilters, 'materials' | 'suitableFor'> & {
    materials?: string[]
    suitableFor?: string[]
  } = {
    q: params.get('q') || undefined,
    category: params.get('category') || undefined,
    sizes: params.getAll('size'),
    materials: materialOptions
      .map((option) => option.value)
      .filter((value) => params.getAll('material').includes(value)),
    suitableFor: suitableForOptions
      .map((option) => option.value)
      .filter((value) => params.getAll('suitableFor').includes(value)),
    minPrice: params.has('minPrice') ? Number(params.get('minPrice')) : undefined,
    maxPrice: params.has('maxPrice') ? Number(params.get('maxPrice')) : undefined,
    inStock: params.get('inStock') === '1',
    sort: params.get('sort') || 'newest',
    page: Number(params.get('page') || 1),
  }
  const query = new URLSearchParams(params)
  query.delete('suitableFor')
  params.getAll('suitableFor').forEach((value) => query.append('occasion', value))
  query.set('pageSize', '12')
  if (query.get('inStock') === '1') query.set('inStock', 'true')
  const resource = useApiResource<ApiPage<ListingProduct>>('/products?' + query)
  const page = {
    items: resource.data?.items ?? [],
    total: resource.data?.totalCount ?? 0,
    page: resource.data?.page ?? 1,
  }

  const change = (key: string, value: string, multi = false) => {
    const next = new URLSearchParams(params)
    if (multi) {
      const old = next.getAll(key)
      next.delete(key)
      ;(old.includes(value) ? old.filter((x) => x !== value) : [...old, value]).forEach((x) =>
        next.append(key, x),
      )
    } else {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    next.delete('page')
    setParams(next)
  }
  const apply = (e: React.FormEvent) => {
    e.preventDefault()
    if (min && max && Number(min) > Number(max)) {
      setError('Giá từ phải nhỏ hơn giá đến.')
      return
    }
    const next = new URLSearchParams(params)
    ;[
      ['q', q.trim()],
      ['minPrice', min],
      ['maxPrice', max],
    ].forEach(([key, val]) => (val ? next.set(key, val) : next.delete(key)))
    next.delete('page')
    setParams(next)
    setError('')
    setOpen(false)
  }
  return (
    <div className="container page">
      <Breadcrumb title="Sản phẩm" />
      <div className="page-heading">
        <div>
          <p className="eyebrow">THEMIS COLLECTION</p>
          <h1>Tất cả sản phẩm</h1>
          <p>Chọn kiểu dáng, chất liệu và size phù hợp với bạn.</p>
        </div>
        <button className="button outline mobile-filter" onClick={() => setOpen(!open)}>
          Bộ lọc
        </button>
      </div>
      <div className="catalog-layout">
        <aside className={open ? 'filters open' : 'filters'}>
          <form onSubmit={apply}>
            <div className="section-head">
              <h3>Bộ lọc</h3>
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setParams({})
                  setQ('')
                  setMin('')
                  setMax('')
                  setError('')
                }}
              >
                Xóa lọc
              </button>
            </div>
            <label>
              Tìm kiếm
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên sản phẩm" />
            </label>
            <label>
              Danh mục
              <select
                value={filters.category || ''}
                onChange={(e) => change('category', e.target.value)}
              >
                <option value="">Tất cả</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>Kích thước</legend>
              <div className="chip-row">
                {['S', 'M', 'L', 'XL'].map((s) => (
                  <label key={s} className="check-chip">
                    <input
                      type="checkbox"
                      checked={filters.sizes?.includes(s)}
                      onChange={() => change('size', s, true)}
                    />
                    {s}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Chất liệu</legend>
              <div className="facet-options">
                {materialOptions.map((option) => (
                  <label key={option.value}>
                    <input
                      type="checkbox"
                      checked={filters.materials?.includes(option.value)}
                      onChange={() => change('material', option.value, true)}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Phù hợp cho</legend>
              <div className="facet-options">
                {suitableForOptions.map((option) => (
                  <label key={option.value}>
                    <input
                      type="checkbox"
                      checked={filters.suitableFor?.includes(option.value)}
                      onChange={() => change('suitableFor', option.value, true)}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Khoảng giá</legend>
              <div className="price-filter">
                <MoneyInput name="minPrice" value={min} onChange={setMin} placeholder="Từ" />
                <MoneyInput name="maxPrice" value={max} onChange={setMax} placeholder="Đến" />
              </div>
            </fieldset>
            <label className="inline-check">
              <input
                type="checkbox"
                checked={filters.inStock}
                onChange={(e) => change('inStock', e.target.checked ? '1' : '')}
              />{' '}
              Chỉ còn hàng
            </label>
            <Notice text={error} />
            <button className="button primary full">Áp dụng</button>
          </form>
        </aside>
        <section>
          <div className="catalog-toolbar">
            <span>{page.total} sản phẩm</span>
            <label>
              Sắp xếp{' '}
              <select value={filters.sort} onChange={(e) => change('sort', e.target.value)}>
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
                <option value="name_asc">Tên A–Z</option>
              </select>
            </label>
          </div>
          <Notice
            text={
              resource.error ??
              categoryResource.error ??
              materialResource.error ??
              occasionResource.error ??
              ''
            }
          />
          {resource.error && (
            <button className="button outline" onClick={resource.reload}>
              Thử lại
            </button>
          )}
          {!resource.data && !resource.error ? (
            <p role="status">Đang tải sản phẩm…</p>
          ) : resource.error ? null : page.total ? (
            <div className="product-grid">
              {page.items.map((p) => (
                <ListingCard key={p.productId} product={p} />
              ))}
            </div>
          ) : (
            <Empty title="Không tìm thấy sản phẩm" />
          )}
          <div className="pagination">
            {Array.from({ length: Math.ceil(page.total / 12) }, (_, i) => (
              <button
                key={i}
                className={page.page === i + 1 ? 'active' : ''}
                onClick={() => {
                  const next = new URLSearchParams(params)
                  next.set('page', String(i + 1))
                  setParams(next)
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
