import { Link } from 'react-router-dom'
import type { Product } from '../domain'
import { categories } from '../seed'
import * as svc from '../services'
import { Price } from './Price'

export function ProductCard({ product }: { product: Product }) {
  const stock = svc.productVariants(product.id).reduce((n, v) => n + svc.stockAvailable(v), 0)
  return (
    <Link className="product-card" to={`/products/${product.id}`}>
      <div className="product-photo">
        <img src={product.imageUrls[0]} alt={product.name} loading="lazy" />
        {stock === 0 && <span className="photo-badge">Hết hàng</span>}
      </div>
      <small>{categories.find((c) => c.id === product.categoryId)?.name}</small>
      <h3>{product.name}</h3>
      <Price value={svc.productPrice(product.id)} />
      <div className="swatches">
        {[...new Map(svc.productVariants(product.id).map((v) => [v.color, v.hex])).entries()].map(
          ([name, hex]) => (
            <i key={name} title={name} style={{ background: hex }} />
          ),
        )}
      </div>
    </Link>
  )
}
