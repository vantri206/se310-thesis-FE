import { Empty, Notice } from '../../components/feedback'
import { Breadcrumb } from '../../components/Breadcrumb'
import { ProductSkeleton } from '../../components/ProductSkeleton'
import { ListingCard } from './ListingCard'
import { onSale, useStoreProducts } from './useStoreProducts'

export function SalePage() {
  const store = useStoreProducts()
  const sale = store.products && onSale(store.products)
  return (
    <div className="container page">
      <Breadcrumb title="Đang giảm giá" />
      <div className="page-heading">
        <div>
          <h1>Đang giảm giá</h1>
          <p>{sale ? sale.length + ' sản phẩm, giảm nhiều nhất xếp trước.' : ' '}</p>
        </div>
      </div>
      {store.error ? (
        <>
          <Notice text={store.error} />
          <button className="button outline" onClick={store.reload}>
            Thử lại
          </button>
        </>
      ) : !sale ? (
        <ProductSkeleton count={8} />
      ) : sale.length ? (
        <div className="product-grid">
          {sale.map((product) => (
            <ListingCard key={product.productId} product={product} />
          ))}
        </div>
      ) : (
        <Empty title="Hiện chưa có sản phẩm giảm giá" to="/products" cta="Xem tất cả sản phẩm" />
      )}
    </div>
  )
}
