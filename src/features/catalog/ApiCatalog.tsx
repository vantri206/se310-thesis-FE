import { PublicCoupons } from '../customer/Benefits'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { httpApi, type SearchProduct } from '../../api'
import { Breadcrumb } from '../../components/Breadcrumb'
import { Empty, Notice } from '../../components/feedback'
import { ProductCard } from '../../components/ProductCard'
import { errorText } from '../../lib/errorText'
import { categories } from '../../seed'

export function ApiCatalog() {
  const [params, setParams] = useSearchParams()
  const name = params.get('q')?.trim() ?? ''
  const category = params.get('category') ?? ''

  return (
    <div className="container page">
      <Breadcrumb title="Sản phẩm" />
      <div className="page-heading">
        <h1>Tìm sản phẩm</h1>
      </div>
      <PublicCoupons />
      <div className="catalog-layout">
        <aside className="filters open">
          <form
            key={name + '|' + category}
            onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              const query = String(form.get('name')).trim()
              const categoryId = String(form.get('category'))
              const next = new URLSearchParams()
              if (query) next.set('q', query)
              if (categoryId) next.set('category', categoryId)
              setParams(next)
            }}
          >
            <label>
              Tìm kiếm
              <input name="name" defaultValue={name} maxLength={100} placeholder="Tên sản phẩm" />
            </label>
            <label>
              Danh mục
              <select name="category" defaultValue={category}>
                <option value="">Tất cả</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.id.slice(3)}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="button primary full">Tìm kiếm</button>
          </form>
        </aside>
        <section>
          {name ? (
            <SearchResults key={name + '|' + category} name={name} category={category} />
          ) : (
            <Empty title="Nhập tên sản phẩm để tìm kiếm" />
          )}
        </section>
      </div>
    </div>
  )
}

function SearchResults({ name, category }: { name: string; category: string }) {
  const [result, setResult] = useState<{ products: SearchProduct[] } | { error: string }>()
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    httpApi
      .search(name, category, controller.signal)
      .then((products) => {
        if (!controller.signal.aborted) setResult({ products })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setResult({ error: errorText(error) })
      })
    return () => controller.abort()
  }, [name, category, attempt])

  if (!result) return <p role="status">Đang tìm sản phẩm…</p>
  if ('error' in result)
    return (
      <>
        <Notice text={result.error} />
        <button
          className="button outline"
          onClick={() => {
            setResult(undefined)
            setAttempt((value) => value + 1)
          }}
        >
          Thử lại
        </button>
      </>
    )
  if (!result.products.length) return <Empty title="Không tìm thấy sản phẩm" />
  return (
    <>
      <div className="catalog-toolbar">{result.products.length} sản phẩm</div>
      <div className="product-grid">
        {result.products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </>
  )
}
