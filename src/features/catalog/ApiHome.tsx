import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, ShoppingBag } from 'lucide-react'
import { demoPolicy, money } from '../../domain'
import { errorText } from '../../lib/errorText'
import { useApiResource } from '../../useApiResource'
import { useApiSession } from '../../useApiSession'
import type { CatalogCategory } from '../../customerTypes'
import { Empty, Notice } from '../../components/feedback'
import { ProductSkeleton } from '../../components/ProductSkeleton'
import { PublicCoupons } from '../customer/Benefits'
import { CampaignSection } from './CampaignSection'
import { campaignConfigs, heroSlideConfigs, resolveProductsBySlugs } from './campaigns'
import { HeroCarousel, type HeroSlide } from './HeroCarousel'
import { ListingCard } from './ListingCard'
import { addVariantToCart, fetchProductDetail, pickAvailableVariant } from './quickAddCart'
import { SeasonalBanners } from './SeasonalBanners'
import { lookFilterTabs, lookItems, looks, type LookTheme } from './lookbook'
import { inStockFirst, onSale, useStoreProducts, type StoreProduct } from './useStoreProducts'

type ShowcaseTab = 'sale' | 'newest' | 'featured'

function buildHeroSlides(products: StoreProduct[]): HeroSlide[] {
  return heroSlideConfigs.map((slide) => ({
    ...slide,
    previewProducts: slide.previewSlugs
      ? resolveProductsBySlugs(slide.previewSlugs, products)
      : undefined,
  }))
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
        <h2>Danh mục nổi bật</h2>
        <Link to="/products">Xem tất cả →</Link>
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

/** Unified interactive Lookbook with theme tabs and 1-click "Mua cả bộ" bundle add. */
function InteractiveLookbook({ products }: { products: StoreProduct[] }) {
  const [activeTab, setActiveTab] = useState<'all' | LookTheme>('all')
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [statusByLook, setStatusByLook] = useState<Record<string, { text: string; error?: boolean }>>(
    {},
  )
  const session = useApiSession()
  const navigate = useNavigate()

  const resolvedLooks = looks
    .map((look) => ({ ...look, items: lookItems(look, products) }))
    .filter((look) => look.items.length >= 2)

  if (!resolvedLooks.length) return null

  const filtered =
    activeTab === 'all' ? resolvedLooks : resolvedLooks.filter((look) => look.theme === activeTab)

  const handleBuyOutfit = async (lookKey: string, items: StoreProduct[]) => {
    if (pendingKey) return
    setPendingKey(lookKey)
    setStatusByLook((prev) => ({ ...prev, [lookKey]: { text: '' } }))
    try {
      const details = await Promise.all(items.map((item) => fetchProductDetail(item.productId)))
      const picks = items.map((item, idx) => {
        const detail = details[idx]
        const variant = pickAvailableVariant(detail)
        return { item, detail, variant }
      })
      const available = picks.filter(
        (entry): entry is { item: StoreProduct; detail: (typeof details)[number]; variant: NonNullable<typeof entry.variant> } =>
          Boolean(entry.variant),
      )
      if (available.length === 0) {
        setStatusByLook((prev) => ({
          ...prev,
          [lookKey]: { text: 'Set đồ hiện tạm hết size khả dụng.', error: true },
        }))
        return
      }
      for (const entry of available) {
        const result = await addVariantToCart({
          product: entry.item,
          detail: entry.detail,
          variant: entry.variant,
          userRole: session.user?.role,
          quantity: 1,
        })
        if (result === 'login_required') {
          navigate('/login?returnTo=' + encodeURIComponent('/'))
          return
        }
      }
      setStatusByLook((prev) => ({
        ...prev,
        [lookKey]: {
          text:
            available.length < items.length
              ? `Đã thêm ${available.length}/${items.length} món còn hàng ✓`
              : 'Đã thêm set vào giỏ ✓',
        },
      }))
    } catch (error) {
      setStatusByLook((prev) => ({
        ...prev,
        [lookKey]: { text: errorText(error), error: true },
      }))
    } finally {
      setPendingKey(null)
    }
  }

  return (
    <section className="section lookbook-section" aria-labelledby="lookbook-heading">
      <div className="container section-head lookbook-head">
        <div>
          <span className="section-kicker">LOOKBOOK 2026</span>
          <h2 id="lookbook-heading">Phối sẵn theo phong cách</h2>
        </div>
        <div className="lookbook-tabs" role="tablist" aria-label="Lọc lookbook theo chủ đề">
          {lookFilterTabs.map((tab) => {
            const count =
              tab.key === 'all'
                ? resolvedLooks.length
                : resolvedLooks.filter((look) => look.theme === tab.key).length
            if (tab.key !== 'all' && count === 0) return null
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                className={activeTab === tab.key ? 'active' : ''}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="container lookbook-grid">
        {filtered.map((look) => {
          const total = look.items.reduce((sum, item) => sum + (item.priceMin ?? 0), 0)
          const status = statusByLook[look.key]
          const isPending = pendingKey === look.key
          return (
            <article key={look.key} className="lookbook-card">
              <Link className="lookbook-photo" to={'/products?suitableFor=' + look.occasion}>
                <img src={look.photo} alt={'Bộ đồ ' + look.title} loading="lazy" />
                <span>
                  <strong>{look.title}</strong>
                  <small>{look.text}</small>
                </span>
              </Link>
              <ul className="lookbook-items">
                {look.items.map((item) => (
                  <li key={item.productId}>
                    <Link to={'/products/' + item.productId}>
                      <img src={item.image?.imageUrl ?? ''} alt="" loading="lazy" />
                      <span>{item.name}</span>
                      <strong>{money(item.priceMin!)}</strong>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="lookbook-foot">
                <div>
                  <small>Trọn bộ {look.items.length} món</small>
                  <strong>{money(total)}</strong>
                </div>
                <button
                  type="button"
                  className="button primary lookbook-buy-btn"
                  disabled={isPending}
                  onClick={() => void handleBuyOutfit(look.key, look.items)}
                >
                  {isPending ? (
                    'Đang thêm…'
                  ) : status?.text && !status.error ? (
                    <>
                      <Check size={15} aria-hidden="true" /> {status.text}
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={15} aria-hidden="true" /> Mua cả bộ
                    </>
                  )}
                </button>
              </div>
              {status?.error && status.text && (
                <p className="lookbook-error" role="status">
                  {status.text}
                </p>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}

function TabbedShowcase({ products }: { products: StoreProduct[] }) {
  const sale = onSale(products)
  const newest = inStockFirst(products)
  const featured = inStockFirst(
    [...products].sort((a, b) => (b.ratingCount ?? 0) - (a.ratingCount ?? 0)),
  )
  const [tab, setTab] = useState<ShowcaseTab | null>(null)
  const activeTab: ShowcaseTab = tab ?? (sale.length > 0 ? 'sale' : 'newest')

  if (products.length === 0) return null

  const itemsByTab: Record<ShowcaseTab, StoreProduct[]> = {
    sale: sale.slice(0, 8),
    newest: newest.slice(0, 8),
    featured: featured.slice(0, 8),
  }
  const linkByTab: Record<ShowcaseTab, { to: string; label: string }> = {
    sale: { to: '/sale', label: `Xem ${sale.length} sản phẩm giảm giá →` },
    newest: { to: '/products?sort=newest', label: 'Xem tất cả hàng mới →' },
    featured: { to: '/products', label: 'Xem toàn bộ cửa hàng →' },
  }

  const displayed = itemsByTab[activeTab]
  const more = linkByTab[activeTab]

  return (
    <section className="container section showcase-section" aria-labelledby="showcase-heading">
      <div className="section-head showcase-head">
        <div>
          <h2 id="showcase-heading">Khám phá thêm</h2>
          <div className="showcase-tabs" role="tablist" aria-label="Nhóm sản phẩm">
            {sale.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'sale'}
                className={activeTab === 'sale' ? 'active' : ''}
                onClick={() => setTab('sale')}
              >
                Giảm giá sốc
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'newest'}
              className={activeTab === 'newest' ? 'active' : ''}
              onClick={() => setTab('newest')}
            >
              Hàng mới về
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'featured'}
              className={activeTab === 'featured' ? 'active' : ''}
              onClick={() => setTab('featured')}
            >
              Tất cả nổi bật
            </button>
          </div>
        </div>
        <Link to={more.to}>{more.label}</Link>
      </div>
      <div className="product-grid">
        {displayed.map((product) => (
          <ListingCard key={product.productId} product={product} />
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
  const slides = buildHeroSlides(products)

  return (
    <>
      <h1 className="sr-only">Themis Fashion Studio</h1>
      <HeroCarousel slides={slides} />
      <div className="home-promises-bar">
        <ul className="container home-promises">
          <li>Miễn phí vận chuyển từ {money(policy.freeShippingThreshold)}</li>
          <li>Đổi trả trong {policy.returnWindowDays} ngày</li>
          <li>Thanh toán khi nhận hàng (COD)</li>
          <li>Chính hãng · Kiểm tra trước khi nhận</li>
        </ul>
      </div>

      {store.error && (
        <div className="container section">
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
      <SeasonalBanners />

      {campaignConfigs.map((campaign) => (
        <CampaignSection key={campaign.id} campaign={campaign} products={products} />
      ))}

      <InteractiveLookbook products={products} />

      <div className="container">
        <PublicCoupons />
      </div>

      <TabbedShowcase products={products} />
    </>
  )
}
