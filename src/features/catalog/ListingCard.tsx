import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { money } from '../../domain'

type ListingImage = {
  imageUrl: string | null
  altText: string | null
  colorId?: number | null
  focalX?: number
  focalY?: number
  srcset?: { w400?: string; w800?: string; w1200?: string } | null
}
export type ListingProduct = {
  productId: number
  slug: string | null
  name: string
  categoryName: string | null
  priceMin: number | null
  priceMax: number | null
  inStock: boolean
  image: ListingImage | null
  hoverImage: ListingImage | null
  colors: {
    colorId: number
    name: string
    hexCode: string
    slug?: string
    imageUrl?: string | null
  }[]
  compareAtPrice?: number | null
  discountPercent?: number | null
  ratingAverage?: number | null
  ratingCount?: number
}

const VISIBLE_SWATCHES = 5

function srcSetOf(image: ListingImage | null) {
  return image?.srcset
    ? Object.entries(image.srcset)
        .map(([key, url]) => url + ' ' + key.slice(1) + 'w')
        .join(', ')
    : undefined
}

export function ListingCard({ product }: { product: ListingProduct }) {
  const [colorId, setColorId] = useState<number | null>(null)
  const picked = product.colors.find((color) => color.colorId === colorId)
  // A picked swatch shows that colour's photo; otherwise the card keeps its own photo pair.
  const image: ListingImage | null = picked?.imageUrl
    ? { imageUrl: picked.imageUrl, altText: product.name + ' - ' + picked.name }
    : product.image
  const hover = picked ? null : product.hoverImage
  const href = '/products/' + product.productId + (picked ? '?color=' + picked.colorId : '')
  const extra = product.colors.length - VISIBLE_SWATCHES
  return (
    <article className="product-card">
      <Link className="product-photo" to={href} aria-label={product.name}>
        {image?.imageUrl && (
          <img
            src={image.imageUrl}
            srcSet={srcSetOf(image)}
            sizes="(max-width:600px) 50vw, (max-width:1100px) 33vw, 25vw"
            alt={image.altText ?? product.name}
            style={{
              objectPosition: `${(image.focalX ?? 0.5) * 100}% ${(image.focalY ?? 0.5) * 100}%`,
            }}
            loading="lazy"
          />
        )}
        {hover?.imageUrl && (
          <img
            className="hover-photo"
            src={hover.imageUrl}
            srcSet={srcSetOf(hover)}
            sizes="(max-width:600px) 50vw, (max-width:1100px) 33vw, 25vw"
            alt=""
            aria-hidden="true"
            loading="lazy"
          />
        )}
        {!product.inStock ? (
          <span className="photo-badge">Hết hàng</span>
        ) : product.discountPercent ? (
          <span className="photo-badge sale">-{product.discountPercent}%</span>
        ) : null}
      </Link>
      {product.colors.length > 0 && (
        <div className="swatches" role="group" aria-label={'Màu của ' + product.name}>
          {product.colors.slice(0, VISIBLE_SWATCHES).map((color) => (
            <button
              key={color.colorId}
              type="button"
              title={color.name}
              aria-label={color.name}
              aria-pressed={color.colorId === colorId}
              className={color.colorId === colorId ? 'active' : ''}
              onClick={() => setColorId(color.colorId === colorId ? null : color.colorId)}
            >
              <i style={{ background: color.hexCode }} />
            </button>
          ))}
          {extra > 0 && <span className="swatch-more">+{extra} màu</span>}
        </div>
      )}
      <small>{product.categoryName}</small>
      <h3>
        <Link to={href}>{product.name}</Link>
      </h3>
      {product.priceMin !== null && (
        <p className="card-price">
          <strong>
            {product.priceMax !== product.priceMin ? 'Từ ' : ''}
            {money(product.priceMin)}
          </strong>
          {product.compareAtPrice ? <s>{money(product.compareAtPrice)}</s> : null}
        </p>
      )}
      {product.ratingCount ? (
        <p className="card-rating" aria-label={`Đánh giá ${product.ratingAverage} trên 5`}>
          <Star size={13} aria-hidden="true" />
          {product.ratingAverage?.toLocaleString('vi')} <span>({product.ratingCount})</span>
        </p>
      ) : null}
    </article>
  )
}
