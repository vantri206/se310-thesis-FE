import { Link } from 'react-router-dom'
import { demoPolicy, money } from '../../domain'
import { useApiResource } from '../../useApiResource'
import type { CatalogCategory } from '../../customerTypes'
import { Empty, Notice } from '../../components/feedback'
import { ProductSkeleton } from '../../components/ProductSkeleton'
import { PublicCoupons } from '../customer/Benefits'
import { HeroCarousel, type HeroSlide } from './HeroCarousel'
import { ListingCard } from './ListingCard'
import { inStockFirst, onSale, useStoreProducts, type StoreProduct } from './useStoreProducts'

const styles = [
  {
    slug: 'work',
    title: 'Đi làm',
    text: 'Gọn gàng từ bàn họp tới quán cà phê.',
    preferred: /sơ mi/i,
  },
  { slug: 'casual', title: 'Đi chơi', text: 'Thoải mái cho cuối tuần.' },
  { slug: 'sport', title: 'Thể thao', text: 'Nhẹ và thoáng khi vận động.' },
]
const suits = (product: StoreProduct, occasion: string) =>
  (product.occasions ?? []).some((item) => item.slug === occasion)

/** Two products from different categories, so a banner shows a pairing rather than the same item twice. */
function pair(products: StoreProduct[], preferred: RegExp[] = []) {
  const usable = products.filter((item) => item.inStock && item.image?.imageUrl && item.priceMin)
  const picked: StoreProduct[] = []
  const add = (item?: StoreProduct) => {
    if (item && picked.length < 2 && !picked.some((old) => old.categoryId === item.categoryId))
      picked.push(item)
  }
  preferred.forEach((pattern) => add(usable.find((item) => pattern.test(item.categoryName ?? ''))))
  usable.forEach(add)
  return picked
}

function slidesFrom(products: StoreProduct[]) {
  const sale = onSale(products)
  const slides: HeroSlide[] = [
    {
      key: 'new',
      tone: 'blush',
      title: 'Mặc đẹp theo cách của bạn',
      text: 'Những mẫu mới nhất vừa lên kệ tại Themis.',
      cta: 'Xem hàng mới',
      to: '/products?sort=newest',
      products: pair(products),
    },
    {
      key: 'sale',
      tone: 'coral',
      title: `Giảm đến ${Math.max(...sale.map((item) => item.discountPercent ?? 0))}%`,
      text: `${sale.length} sản phẩm đang bán thấp hơn giá gốc.`,
      cta: 'Xem đồ giảm giá',
      to: '/sale',
      products: pair(sale),
    },
    {
      key: 'work',
      tone: 'cocoa',
      title: 'Đi làm, chọn sẵn một bộ',
      text: 'Sơ mi, quần dài và những món mặc được cả tuần.',
      cta: 'Xem đồ đi làm',
      to: '/products?suitableFor=work',
      products: pair(
        products.filter((item) => suits(item, 'work')),
        [/sơ mi/i, /quần/i],
      ),
    },
  ]
  return slides.filter((slide) => slide.products.length === 2)
}

function Categories({ products }: { products: StoreProduct[] }) {
  const resource = useApiResource<CatalogCategory[]>('/categories')
  const items = (resource.data ?? [])
    .map((item) => ({
      ...item,
      photo:
        item.imageUrl ??
        products.find((product) => product.categoryId === item.categoryId)?.image?.imageUrl,
    }))
    .filter((item) => item.productCount > 0 && item.photo)
  if (!items.length) return null
  return (
    <section className="container section">
      <div className="section-head">
        <h2>Bạn đang tìm gì?</h2>
      </div>
      <ul className="shelf category-shelf" tabIndex={0} aria-label="Danh mục sản phẩm">
        {items.map((item) => (
          <li key={item.categoryId}>
            <Link to={'/products?category=' + item.categoryId}>
              <span>
                <img src={item.photo!} alt="" loading="lazy" />
              </span>
              {item.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Styles({ products }: { products: StoreProduct[] }) {
  const used = new Set<number>()
  const tiles = styles.flatMap((style) => {
    const options = products.filter(
      (item) => suits(item, style.slug) && item.image?.imageUrl && !used.has(item.categoryId),
    )
    const product =
      options.find((item) => style.preferred?.test(item.categoryName ?? '')) ?? options[0]
    if (!product) return []
    used.add(product.categoryId)
    return [{ ...style, photo: product.image!.imageUrl! }]
  })
  if (tiles.length < 2) return null
  return (
    <section className="container section">
      <div className="section-head">
        <h2>Mua theo dịp</h2>
      </div>
      <div className="style-tiles">
        {tiles.map((tile) => (
          <Link key={tile.slug} to={'/products?suitableFor=' + tile.slug}>
            <img src={tile.photo} alt="" loading="lazy" />
            <span>
              <strong>{tile.title}</strong>
              {tile.text}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function ApiHome() {
  const store = useStoreProducts()
  const policies = useApiResource<typeof demoPolicy>('/storefront/policies')
  const policy = policies.data ?? demoPolicy
  const products = store.products ?? []
  const slides = slidesFrom(products)
  const sale = onSale(products)
  const polo = products.find((item) => /polo/i.test(item.categoryName ?? ''))
  return (
    <>
      <h1 className="sr-only">Themis Fashion Studio</h1>
      {slides.length > 0 ? (
        <HeroCarousel slides={slides} />
      ) : (
        <section className="hero-carousel">
          <div className="hero-slide blush current">
            <div className="hero-slide-copy">
              <h2>Mặc đẹp theo cách của bạn</h2>
              <p>Những món đồ tinh gọn, dễ phối cho mọi chuyển động thường ngày.</p>
              <Link className="button hero-slide-cta" to="/products">
                Xem tất cả sản phẩm
              </Link>
            </div>
            <div className="hero-slide-photos" aria-hidden="true">
              <i />
              <i />
            </div>
          </div>
        </section>
      )}
      <ul className="container home-promises">
        <li>Miễn phí vận chuyển từ {money(policy.freeShippingThreshold)}</li>
        <li>Đổi trả trong {policy.returnWindowDays} ngày</li>
        <li>Thanh toán khi nhận hàng</li>
      </ul>
      {store.error && (
        <div className="container">
          <Notice text={store.error} />
          <button className="button outline" onClick={store.reload}>
            Thử lại
          </button>
        </div>
      )}
      {!store.products && !store.error && (
        <div className="container section">
          <ProductSkeleton count={8} />
        </div>
      )}
      {store.products?.length === 0 && (
        <div className="container section">
          <Empty title="Cửa hàng chưa có sản phẩm" />
        </div>
      )}
      <Categories products={products} />
      {sale.length > 0 && (
        <section className="container section">
          <div className="section-head">
            <h2>Đang giảm giá</h2>
            <Link to="/sale">Xem {sale.length} sản phẩm</Link>
          </div>
          <ul className="shelf product-shelf" tabIndex={0} aria-label="Sản phẩm đang giảm giá">
            {sale.slice(0, 10).map((product) => (
              <li key={product.productId}>
                <ListingCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="container">
        <PublicCoupons />
      </div>
      {products.length > 0 && (
        <section className="container section">
          <div className="section-head">
            <h2>Hàng mới</h2>
            <Link to="/products?sort=newest">Xem tất cả</Link>
          </div>
          <div className="product-grid">
            {inStockFirst(products)
              .slice(0, 8)
              .map((product) => (
                <ListingCard key={product.productId} product={product} />
              ))}
          </div>
        </section>
      )}
      <Styles products={products} />
      {polo && (
        <section className="container editorial home-editorial">
          <img
            src="/images/editorial-coolmate-polo.jpg"
            alt="Người mẫu mặc áo polo xanh"
            loading="lazy"
          />
          <div className="editorial-copy">
            <h2>Áo polo, mặc đâu cũng hợp</h2>
            <p>Đủ lịch sự để đi làm, đủ thoải mái để đi chơi ngay sau đó.</p>
            <Link className="button outline" to={'/products?category=' + polo.categoryId}>
              Xem {polo.categoryName?.toLocaleLowerCase('vi')}
            </Link>
          </div>
        </section>
      )}
    </>
  )
}
