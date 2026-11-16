import { Link } from 'react-router-dom'
import type { SearchProduct } from '../api'
import { available } from '../domain'
import type { Product } from '../domain'
import { categories } from '../seed'
import * as svc from '../services'
import { Price } from './Price'

export function ProductCard({ product }: { product: Product | SearchProduct }) {
  const fromApi = 'variants' in product
  const variants = fromApi ? product.variants : svc.productVariants(product.id)
  const stock = variants.reduce((count, variant) => count + (fromApi ? available(variant) : svc.stockAvailable(variant)), 0)
  const price = variants.length ? Math.min(...variants.map((variant) => variant.price)) : fromApi ? product.basePrice : null
  const category = fromApi ? product.categoryName : categories.find((item) => item.id === product.categoryId)?.name
  return (
    <Link className="product-card" to={`/products/${product.id}`}>
      <div className="product-photo">
        {product.imageUrls[0] && <img src={product.imageUrls[0]} alt={product.name} loading="lazy" />}
        {stock === 0 && <span className="photo-badge">Hết hàng</span>}
      </div>
      <small>{category}</small>
      <h3>{product.name}</h3>
      {price !== null && <Price value={price} />}
      <div className="swatches">
        {[...new Map(variants.map((v) => [v.color, v.hex])).entries()].map(
          ([name, hex]) => (
            <i key={name} title={name} style={{ background: hex }} />
          ),
        )}
      </div>
    </Link>
  )
}
