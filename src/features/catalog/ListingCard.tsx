import { Link } from 'react-router-dom'
import { money } from '../../domain'
export type ListingProduct = {
  productId: number
  slug: string | null
  name: string
  categoryName: string | null
  priceMin: number | null
  priceMax: number | null
  inStock: boolean
  image: {
    imageUrl: string | null
    altText: string | null
    focalX?: number
    focalY?: number
    srcset?: { w400?: string; w800?: string; w1200?: string } | null
  } | null
  hoverImage: ListingProduct['image']
  colors: { colorId: number; name: string; hexCode: string }[]
}
export function ListingCard({ product }: { product: ListingProduct }) {
  const image = product.image
  const srcSet = image?.srcset
    ? Object.entries(image.srcset)
        .map(([key, url]) => url + ' ' + key.slice(1) + 'w')
        .join(', ')
    : undefined
  return (
    <Link className="product-card" to={'/products/' + product.productId}>
      <div className="product-photo">
        {image?.imageUrl && (
          <img
            src={image.imageUrl}
            srcSet={srcSet}
            sizes="(max-width:600px) 50vw, (max-width:1100px) 33vw, 25vw"
            alt={image.altText ?? product.name}
            style={{
              objectPosition: `${(image.focalX ?? 0.5) * 100}% ${(image.focalY ?? 0.5) * 100}%`,
            }}
            loading="lazy"
          />
        )}
        {!product.inStock && <span className="photo-badge">Hết hàng</span>}
      </div>
      <small>{product.categoryName}</small>
      <h3>{product.name}</h3>
      {product.priceMin !== null && (
        <p>
          {product.priceMax !== product.priceMin ? 'Từ ' : ''}
          {money(product.priceMin)}
        </p>
      )}
      <div className="swatches">
        {product.colors.map((color) => (
          <i key={color.colorId} title={color.name} style={{ background: color.hexCode }} />
        ))}
      </div>
    </Link>
  )
}
