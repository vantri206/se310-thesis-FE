import { MoneyInput } from '../../components/MoneyInput'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ProductFilters } from '../../services'
import { usePageTitle } from '../../lib/pageTitle'
import { useApiResource } from '../../useApiResource'
import type { ApiPage, CatalogCategory, CatalogFacets } from '../../customerTypes'
import { Link } from 'react-router-dom'
import { money } from '../../domain'
import { ListingCard, type ListingProduct } from './ListingCard'

import { Notice, Empty } from '../../components/feedback'
import { Breadcrumb } from '../../components/Breadcrumb'
import { ProductSkeleton } from '../../components/ProductSkeleton'

function useUrlDraft(value: string) {
  const [draft, setDraft] = useState({ source: value, value })
  if (draft.source !== value) setDraft({ source: value, value })
  return [
    draft.source === value ? draft.value : value,
    (next: string) => setDraft({ source: value, value: next }),
  ] as const
}

export function ApiCatalog() {
  const [params, setParams] = useSearchParams()
  const categoryResource = useApiResource<CatalogCategory[]>('/categories')
  const categoryParam = params.get('category') || ''
  const facetQuery = new URLSearchParams()
  if (categoryParam) facetQuery.set('category', categoryParam)
  if (params.get('q')) facetQuery.set('q', params.get('q')!)
  // Filter options follow the category and search text, so only values that some product sells are offered.
  const facetResource = useApiResource<CatalogFacets>('/catalog/facets?' + facetQuery)
  const facets = facetResource.data
  const allCategories = categoryResource.data ?? []
  const current = allCategories.find(
    (item) => String(item.categoryId) === categoryParam || item.slug === categoryParam,
  )
  const group = current?.group ?? 'clothing'
  const siblings = current
    ? allCategories.filter((item) => (item.group ?? 'clothing') === group)
    : allCategories
  const materialOptions = (facets?.materials ?? []).map((item) => ({
    value: item.slug,
    label: item.name,
  }))
  const suitableForOptions = (facets?.occasions ?? []).map((item) => ({
    value: item.slug,
    label: item.name,
  }))

  const [q, setQ] = useUrlDraft(params.get('q') || '')
  const [min, setMin] = useUrlDraft(params.get('minPrice') || '')
  const [max, setMax] = useUrlDraft(params.get('maxPrice') || '')
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const filters: Omit<ProductFilters, 'materials' | 'suitableFor'> & {
    colors?: string[]
    materials?: string[]
    suitableFor?: string[]
  } = {
    q: params.get('q') || undefined,
    category: params.get('category') || undefined,
    sizes: params.getAll('size'),
    colors: params.getAll('color'),
    materials: materialOptions
      .map((option) => option.value)
      .filter((value) => params.getAll('material').includes(value)),
    suitableFor: suitableForOptions
      .map((option) => option.value)
      .filter((value) => params.getAll('suitableFor').includes(value)),
    minPrice: params.has('minPrice') ? Number(params.get('minPrice')) : undefined,
    maxPrice: params.has('maxPrice') ? Number(params.get('maxPrice')) : undefined,
    inStock: params.get('inStock') === '1',
    // The API puts the best match first when a search has no explicit order.
    sort: params.get('sort') || (params.get('q') ? '' : 'newest'),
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
  usePageTitle(current?.name)
  return (
    <div className="container page">
      <Breadcrumb title={current?.name ?? 'Sản phẩm'} />
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            {current ? (group === 'accessory' ? 'PHỤ KIỆN' : 'QUẦN ÁO') : 'THEMIS COLLECTION'}
          </p>
          <h1>{current?.name ?? 'Tất cả sản phẩm'}</h1>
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
            {(facets?.sizes.length ?? 0) > 0 && (
              <fieldset>
                <legend>Kích thước</legend>
                <div className="chip-row">
                  {facets!.sizes.map((size) => (
                    <label key={size.sizeId} className="check-chip">
                      <input
                        type="checkbox"
                        checked={filters.sizes?.includes(size.name)}
                        onChange={() => change('size', size.name, true)}
                      />
                      {size.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {(facets?.colors.length ?? 0) > 0 && (
              <fieldset>
                <legend>Màu sắc</legend>
                <div className="color-filter">
                  {facets!.colors.map((color) => (
                    <label key={color.colorId} title={color.name}>
                      <input
                        type="checkbox"
                        aria-label={color.name}
                        checked={filters.colors?.includes(color.slug)}
                        onChange={() => change('color', color.slug, true)}
                      />
                      <i style={{ background: color.hexCode }} />
                      <span>{color.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset hidden={materialOptions.length === 0}>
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
            <fieldset hidden={suitableForOptions.length === 0}>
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
              {facets?.priceMin != null && facets.priceMax != null && (
                <small className="price-range-hint">
                  Giá trong mục này: {money(facets.priceMin)} – {money(facets.priceMax)}
                </small>
              )}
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
          {siblings.length > 1 && (
            <nav className="category-chips" aria-label="Danh mục cùng nhóm">
              <Link
                className={current ? '' : 'active'}
                to={
                  '/products' +
                  (params.get('q') ? '?q=' + encodeURIComponent(params.get('q')!) : '')
                }
              >
                Tất cả
              </Link>
              {siblings.map((item) => (
                <Link
                  key={item.categoryId}
                  className={item === current ? 'active' : ''}
                  aria-current={item === current ? 'page' : undefined}
                  to={'/products?category=' + item.categoryId}
                >
                  {item.name}
                </Link>
              ))}
            </nav>
          )}
          <div className="catalog-toolbar">
            <span>{page.total} sản phẩm</span>
            <label>
              Sắp xếp{' '}
              <select value={filters.sort} onChange={(e) => change('sort', e.target.value)}>
                {filters.q && <option value="">Phù hợp nhất</option>}
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
                <option value="name_asc">Tên A–Z</option>
              </select>
            </label>
          </div>
          <Notice text={resource.error ?? categoryResource.error ?? facetResource.error ?? ''} />
          {resource.error && (
            <button className="button outline" onClick={resource.reload}>
              Thử lại
            </button>
          )}
          {!resource.data && !resource.error ? (
            <ProductSkeleton count={6} />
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
