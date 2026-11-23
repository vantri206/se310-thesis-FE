import { useEffect, useState } from 'react'
import { httpApi, type SearchProduct } from '../../api'
import { ProductCard } from '../../components/ProductCard'
import { Empty, Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'

export function ApiHomeProducts({ query, category }: { query: string; category?: string }) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ products: SearchProduct[] } | { error: string }>()
  useEffect(() => {
    const controller = new AbortController()
    httpApi
      .search(query, category ?? '', controller.signal)
      .then((products) => {
        if (!controller.signal.aborted) setResult({ products: products.slice(0, 4) })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ error: errorText(error) })
      })
    return () => controller.abort()
  }, [query, category, attempt])
  if (!result) return <p role="status">Đang tải sản phẩm…</p>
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
  if (!result.products.length) return <Empty title="Chưa có sản phẩm trong bộ sưu tập này" />
  return (
    <div className="product-grid">
      {result.products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
