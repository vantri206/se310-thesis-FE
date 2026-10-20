import { useEffect, useState } from 'react'
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { ArrowRight, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import type { AddressInput, ProductFilters } from './services'
import type { Order, PaymentMethod, Product } from './domain'
import { dateTime, demoPolicy, materialOptions, money, orderLabels, paymentLabels, returnLabels, suitableForOptions } from './domain'
import { categories, DEMO_NOW, products, returnDeadline, sizeCharts, variants } from './seed'
import * as svc from './services'
import { Modal } from './components/Modal'
import './App.css'

const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Đã có lỗi. Vui lòng thử lại.')
const locations: Record<string, Record<string, string[]>> = {
  'Hồ Chí Minh': { 'Quận 1': ['Bến Nghé', 'Đa Kao'], 'Bình Thạnh': ['Phường 11', 'Phường 25'] },
  'Hà Nội': { 'Ba Đình': ['Điện Biên', 'Kim Mã'] },
  'Đà Nẵng': { 'Hải Châu': ['Hải Châu 1', 'Thanh Bình'] },
}
const blankAddress: AddressInput = {
  recipientName: '',
  recipientPhone: '',
  addressLine: '',
  ward: '',
  district: '',
  province: '',
  postalCode: '',
  isDefault: false,
}
const Notice = ({ text }: { text: string }) =>
  text ? (
    <div className="notice" role="alert">
      {text}
    </div>
  ) : null
const Empty = ({ title, to, cta }: { title: string; to?: string; cta?: string }) => (
  <div className="empty">
    <ShoppingBag />
    <h2>{title}</h2>
    {to && (
      <Link className="button primary" to={to}>
        {cta || 'Khám phá sản phẩm'}
      </Link>
    )}
  </div>
)
const Status = ({ value, label }: { value: string; label: string }) => (
  <span className={`status status-${value}`}>{label}</span>
)
const Breadcrumb = ({ title }: { title: string }) => (
  <nav className="breadcrumb">
    <Link to="/">Trang chủ</Link>
    <span>/</span>
    {title}
  </nav>
)
const Price = ({ value }: { value: number }) => <strong className="price">{money(value)}</strong>

function ProductCard({ product }: { product: Product }) {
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

function Layout({ children }: { children: React.ReactNode }) {
  svc.useDemoState()
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState('')
  const [mobileSearch, setMobileSearch] = useState(false)
  const user = svc.currentUser()
  const cartCount = svc.getCart().items.reduce((n, x) => n + x.quantity, 0)
  return (
    <>
      <div className="announcement-bar">
        <span>Miễn phí vận chuyển cho đơn từ {money(demoPolicy.freeShippingThreshold)}</span>
        <span>Đổi trả trong {demoPolicy.returnWindowDays} ngày</span>
      </div>
      <header className="header">
        <div className="container header-inner">
          <Link className="brand" to="/">
            THEMIS
            <small>FASHION STUDIO</small>
          </Link>
          <form
            className={mobileSearch ? 'header-search mobile-open' : 'header-search'}
            onSubmit={(e) => {
              e.preventDefault()
              navigate(`/products?q=${encodeURIComponent(search)}`)
              setMobileSearch(false)
            }}
          >
            <input
              aria-label="Tìm sản phẩm"
              placeholder="Bạn đang tìm gì?"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button aria-label="Tìm kiếm">
              <Search size={19} />
            </button>
          </form>
          <div className="header-actions">
            <button className="mobile-search-toggle" aria-label="Mở tìm kiếm" onClick={() => setMobileSearch(!mobileSearch)}>
              <Search />
            </button>
            <Link aria-label="Tài khoản" title={user ? user.fullName : 'Đăng nhập'} to={user ? '/account/profile' : '/login'}>
              <UserRound />
              <span>{user ? user.fullName : 'Tài khoản'}</span>
            </Link>
            <Link aria-label="Giỏ hàng" className="cart-link" to="/cart">
              <ShoppingBag />
              <span>Giỏ hàng</span>
              <b>{cartCount}</b>
            </Link>
            <button className="menu-toggle" aria-label="Mở menu" onClick={() => setMenu(!menu)}>
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        <nav className={menu ? 'nav open' : 'nav'} aria-label="Danh mục sản phẩm">
          <Link to="/products" onClick={() => setMenu(false)}>TẤT CẢ</Link>
          {categories.map((c) => (
            <Link key={c.id} to={`/products?category=${c.id}`} onClick={() => setMenu(false)}>
              {c.name.toLocaleUpperCase('vi')}
            </Link>
          ))}
        </nav>
      </header>
      <main>{children}</main>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <strong>Themis Fashion Studio</strong>
            <p>Những thiết kế dễ mặc, tinh gọn và phù hợp với nhịp sống mỗi ngày.</p>
          </div>
          <div>
            <h4>Khám phá</h4>
            <Link to="/products">Tất cả sản phẩm</Link>
            <Link to="/account/orders">Đơn hàng của tôi</Link>
          </div>
          <div>
            <h4>Hỗ trợ khách hàng</h4>
            <p>
              Miễn phí vận chuyển từ {money(demoPolicy.freeShippingThreshold)}.<br />
              Yêu cầu đổi trả trong {demoPolicy.returnWindowDays} ngày sau khi nhận hàng.
            </p>
            <Link to="/policies/returns">Chính sách đổi trả</Link>
          </div>
        </div>
      </footer>
    </>
  )
}

function Home() {
  svc.useDemoState()
  return (
    <>
      <section className="hero">
        <img className="hero-art" src="/images/products/P17-1.webp" alt="Người mẫu mặc áo thun trắng" />
        <div className="container hero-content">
          <p className="eyebrow">THEMIS / EVERYDAY EDITION</p>
          <h1>
            <span className="hero-line">Mặc đẹp</span>{' '}
            <em>
              <span className="hero-line">theo cách</span>{' '}
              <span className="hero-line">của bạn.</span>
            </em>
          </h1>
          <p>Những món đồ tinh gọn, dễ phối cho mọi chuyển động thường ngày.</p>
          <Link className="button primary hero-cta" to="/products">
            KHÁM PHÁ BỘ SƯU TẬP <ArrowRight size={17} />
          </Link>
        </div>
      </section>
      <div className="store-perks">
        <div className="container perks-inner">
          <span>Chọn đúng phong cách</span>
          <span>Miễn phí vận chuyển từ {money(demoPolicy.freeShippingThreshold)}</span>
          <span>Hỗ trợ đổi trả trong {demoPolicy.returnWindowDays} ngày</span>
        </div>
      </div>
      <section className="container section">
        <div className="section-head">
          <div>
            <p className="eyebrow">DANH MỤC</p>
            <h2>Khám phá Themis</h2>
          </div>
        </div>
        <div className="category-grid">
          {categories.map((c, i) => (
            <Link key={c.id} className="category-card" to={`/products?category=${c.id}`}>
              <img src={`/images/products/P${String(i * 4 + 1).padStart(2, '0')}-1.jpg`} alt="" />
              <span>
                {c.name} <ArrowRight size={17} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="container section">
        <div className="section-head">
          <div>
            <p className="eyebrow">NEW ARRIVALS</p>
            <h2>Thiết kế mới</h2>
          </div>
          <Link to="/products">Xem tất cả →</Link>
        </div>
        <div className="product-grid">
          {['P17', 'P03', 'P05', 'P14']
            .map((id) => products.find((product) => product.id === id)!)
            .map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
        </div>
      </section>
      <section className="container editorial">
        <img src="/images/editorial-coolmate-polo.jpg" alt="Người mẫu mặc áo polo xanh" loading="lazy" />
        <div className="editorial-copy">
          <p className="eyebrow">THEMIS FASHION STUDIO</p>
          <h2>Ít hơn, <em>chất hơn.</em></h2>
          <p>Từ chiếc áo thun quen thuộc đến những lớp phối mới, tìm thiết kế có thể đi cùng bạn qua nhiều khoảnh khắc.</p>
          <Link className="button outline" to="/products?category=CAT1">KHÁM PHÁ ÁO THUN <ArrowRight size={17} /></Link>
        </div>
      </section>
      <section className="container section">
        <div className="section-head">
          <div>
            <p className="eyebrow">THEMIS EDIT</p>
            <h2>{svc.currentUser()?.consentRecommendations ? 'Gợi ý cho bạn' : 'Được quan tâm'}</h2>
          </div>
        </div>
        <div className="product-grid">
          {svc.recommendations().map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </>
  )
}

function useUrlDraft(value: string) {
  const [draft, setDraft] = useState({ source: value, value })
  if (draft.source !== value) setDraft({ source: value, value })
  return [
    draft.source === value ? draft.value : value,
    (next: string) => setDraft({ source: value, value: next }),
  ] as const
}

function Catalog() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useUrlDraft(params.get('q') || '')
  const [min, setMin] = useUrlDraft(params.get('minPrice') || '')
  const [max, setMax] = useUrlDraft(params.get('maxPrice') || '')
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const filters: ProductFilters = {
    q: params.get('q') || undefined,
    category: params.get('category') || undefined,
    sizes: params.getAll('size'),
    materials: materialOptions.map((option) => option.value).filter((value) => params.getAll('material').includes(value)),
    suitableFor: suitableForOptions.map((option) => option.value).filter((value) => params.getAll('suitableFor').includes(value)),
    minPrice: params.has('minPrice') ? Number(params.get('minPrice')) : undefined,
    maxPrice: params.has('maxPrice') ? Number(params.get('maxPrice')) : undefined,
    inStock: params.get('inStock') === '1',
    sort: params.get('sort') || 'newest',
    page: Number(params.get('page') || 1),
  }
  const page = svc.listProducts(filters)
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
    if (q) svc.recordEvent('search')
  }
  return (
    <div className="container page">
      <Breadcrumb title="Sản phẩm" />
      <div className="page-heading">
        <div>
          <p className="eyebrow">THEMIS COLLECTION</p>
          <h1>Tất cả sản phẩm</h1>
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
            <label>
              Danh mục
              <select
                value={filters.category || ''}
                onChange={(e) => change('category', e.target.value)}
              >
                <option value="">Tất cả</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>Kích thước</legend>
              <div className="chip-row">
                {['S', 'M', 'L', 'XL'].map((s) => (
                  <label key={s} className="check-chip">
                    <input
                      type="checkbox"
                      checked={filters.sizes?.includes(s)}
                      onChange={() => change('size', s, true)}
                    />
                    {s}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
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
            <fieldset>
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
                <input
                  aria-label="Giá từ"
                  type="number"
                  min="0"
                  placeholder="Từ"
                  value={min}
                  onChange={(e) => setMin(e.target.value)}
                />
                <input
                  aria-label="Giá đến"
                  type="number"
                  min="0"
                  placeholder="Đến"
                  value={max}
                  onChange={(e) => setMax(e.target.value)}
                />
              </div>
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
          <div className="catalog-toolbar">
            <span>{page.total} sản phẩm</span>
            <label>
              Sắp xếp{' '}
              <select value={filters.sort} onChange={(e) => change('sort', e.target.value)}>
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
                <option value="name_asc">Tên A–Z</option>
              </select>
            </label>
          </div>
          {page.total ? (
            <div className="product-grid">
              {page.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <Empty title="Không tìm thấy sản phẩm" />
          )}
          <div className="pagination">
            {Array.from({ length: Math.ceil(page.total / 10) }, (_, i) => (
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

function ProductDetail() {
  const { productId = '' } = useParams()
  svc.useDemoState()
  const product = svc.getProduct(productId)
  const [color, setColor] = useState('')
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [image, setImage] = useState(0)
  const [chart, setChart] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (productId && svc.getProduct(productId)) svc.recordEvent('view', productId)
  }, [productId])
  if (!product) return <NotFound />
  const list = svc.productVariants(product.id)
  const chosen = list.find((v) => v.size === size && v.color === color)
  const colors = [...new Map(list.map((v) => [v.color, v.hex])).entries()]
  const reviews = svc.productReviews(product.id)
  const selectedSizeInfo = sizeCharts.find((c) => c.id === product.sizeChartId)?.items.find((x) => x.sizeLabel === size)
  return (
    <div className="container page">
      <Breadcrumb title={product.name} />
      <div className="product-detail">
        <div className="gallery">
          <div className="gallery-main">
            <img src={product.imageUrls[image] || product.imageUrls[0]} alt={product.name} />
          </div>
          <div className="gallery-thumbs">
            {product.imageUrls.map((url, i) => (
              <button key={url} className={i === image ? 'active' : ''} onClick={() => setImage(i)}>
                <img src={url} alt={`${product.name} góc ${i + 1}`} />
              </button>
            ))}
          </div>
        </div>
        <div className="buy-panel">
          <p className="eyebrow">{categories.find((c) => c.id === product.categoryId)?.name}</p>
          <h1>{product.name}</h1>
          <p className="muted">
            ★{' '}
            {reviews.length
              ? (reviews.reduce((n, r) => n + r.rating, 0) / reviews.length).toFixed(1)
              : 'Chưa có đánh giá'}{' '}
            · {reviews.length} nhận xét
          </p>
          <div className="detail-price">
            <Price value={chosen?.price ?? svc.productPrice(product.id)} />
          </div>
          <p className="product-material">Chất liệu: {product.material}</p>
          <div className="choice">
            <strong>Màu sắc {color && `— ${color}`}</strong>
            <div className="color-options">
              {colors.map(([name, hex]) => (
                <button
                  key={name}
                  className={color === name ? 'active' : ''}
                  title={name}
                  aria-label={name}
                  onClick={() => {
                    setColor(name)
                    setImage(Math.max(0, colors.findIndex(([colorName]) => colorName === name)))
                    setSize('')
                    setQty(1)
                  }}
                >
                  <i style={{ background: hex }} />
                </button>
              ))}
            </div>
          </div>
          <div className="choice">
            <div className="section-head">
              <strong>Kích thước {size && `— ${size}`}</strong>
              <button className="text-link" onClick={() => setChart(true)}>
                Bảng kích thước
              </button>
            </div>
            <div className="size-options">
              {[...new Set(list.map((v) => v.size))].map((s) => {
                const v = list.find((x) => x.color === color && x.size === s)
                return (
                  <button
                    key={s}
                    className={size === s ? 'active' : ''}
                    disabled={!!color && (!v || svc.stockAvailable(v) === 0)}
                    onClick={() => {
                      setSize(s)
                      setQty(1)
                    }}
                  >
                    {s}
                  </button>
                )
              })}
            </div>
            {selectedSizeInfo && (
              <p className="size-fit-note">
                Size {size}: cao {selectedSizeInfo.heightMinCm}–{selectedSizeInfo.heightMaxCm} cm · nặng {selectedSizeInfo.weightMinKg}–{selectedSizeInfo.weightMaxKg} kg
              </p>
            )}
          </div>
          <p className="muted">
            {chosen
              ? svc.stockAvailable(chosen) > 0
                ? `Còn ${svc.stockAvailable(chosen)} sản phẩm · SKU ${chosen.sku}`
                : 'Hết hàng'
              : 'Vui lòng chọn màu và kích thước'}
          </p>
          <div className="purchase-row">
            <div className="stepper">
              <button disabled={qty <= 1} onClick={() => setQty(qty - 1)}>
                −
              </button>
              <span>{qty}</span>
              <button
                disabled={!chosen || qty >= svc.stockAvailable(chosen)}
                onClick={() => setQty(qty + 1)}
              >
                +
              </button>
            </div>
            <button
              className="button primary"
              disabled={!chosen || svc.stockAvailable(chosen) === 0}
              onClick={() => {
                try {
                  svc.addCartItem(chosen!.id, qty)
                  setNotice('Đã thêm vào giỏ hàng.')
                } catch (e) {
                  setNotice(errorText(e))
                }
              }}
            >
              Thêm vào giỏ <ShoppingBag size={17} />
            </button>
          </div>
          <Notice text={notice} />
          {notice.includes('Đã thêm') && (
            <Link className="text-link" to="/cart">
              Xem giỏ hàng →
            </Link>
          )}
          <div className="benefits">
            <p>✓ Chọn kích thước và màu sắc phù hợp với bạn</p>
            <p>✓ <Link to="/policies/returns">Đổi trả trong {demoPolicy.returnWindowDays} ngày</Link></p>
          </div>
        </div>
      </div>
      <section className="section">
        <div className="product-story">
          <div>
            <p className="eyebrow">CHI TIẾT SẢN PHẨM</p>
            <h2>Thông tin sản phẩm</h2>
            <p>{product.description}</p>
            <dl className="product-facts">
              <div><dt>Chất liệu vải</dt><dd>{product.material}</dd></div>
              <div><dt>Phù hợp</dt><dd>{suitableForOptions.filter((option) => product.suitableFor.includes(option.value)).map((option) => option.label).join(', ')}</dd></div>
              <div><dt>Bảo quản</dt><dd>{product.careInstructions}</dd></div>
            </dl>
          </div>
          <img src={product.imageUrls[1] || product.imageUrls[0]} alt={`${product.name} - chi tiết trang phục`} loading="lazy" />
        </div>
      </section>
      <section className="section">
        <h2>Đánh giá</h2>
        {reviews.length ? (
          reviews.map((r) => (
            <div className="panel" key={r.id}>
              <strong className="stars">{'★'.repeat(r.rating)}</strong>
              <p>{r.comment}</p>
              <small>{dateTime(r.createdAt)}</small>
            </div>
          ))
        ) : (
          <p className="muted">Chưa có đánh giá được hiển thị.</p>
        )}
      </section>
      <section className="section">
        <div className="section-head">
          <h2>Có thể bạn thích</h2>
          <Link to="/products">Xem thêm →</Link>
        </div>
        <div className="product-grid">
          {products
            .filter((p) => p.active && p.categoryId === product.categoryId && p.id !== product.id)
            .slice(0, 4)
            .map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
        </div>
      </section>
      {chart && (
        <Modal title={sizeCharts.find((c) => c.id === product.sizeChartId)?.name || 'Bảng kích thước'} onDismiss={() => setChart(false)} className="size-chart-modal">
          <p>Chọn theo chiều cao, cân nặng và số đo cơ thể. Nếu ở giữa hai size, hãy cân nhắc phom dáng bạn thích.</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Chiều cao</th>
                  <th>Cân nặng</th>
                  <th>Ngực</th>
                  <th>Eo</th>
                  <th>Hông</th>
                  <th>Dài</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {sizeCharts.find((c) => c.id === product.sizeChartId)?.items.map((item) => (
                  <tr key={item.sizeLabel}>
                    <td>{item.sizeLabel}</td>
                    <td>{item.heightMinCm}–{item.heightMaxCm} cm</td>
                    <td>{item.weightMinKg}–{item.weightMaxKg} kg</td>
                    <td>{item.chestCm || '—'}</td>
                    <td>{item.waistCm}</td>
                    <td>{item.hipCm}</td>
                    <td>{item.lengthCm}</td>
                    <td>{item.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  )
}

function CartPage() {
  svc.useDemoState()
  const rows = svc.cartDetails()
  const subtotal = rows
    .filter((x) => x.item.selected)
    .reduce((n, x) => n + x.variant.price * x.item.quantity, 0)
  const [notice, setNotice] = useState('')
  const run = (action: () => void) => {
    try {
      action()
      setNotice('Giỏ hàng đã cập nhật.')
    } catch (e) {
      setNotice(errorText(e))
    }
  }
  return (
    <div className="container page">
      <Breadcrumb title="Giỏ hàng" />
      <div className="page-heading">
        <h1>Giỏ hàng</h1>
      </div>
      {rows.length ? (
        <div className="two-column">
          <div className="stack">
            {rows.map(({ item, variant, product }) => (
              <article className="cart-row panel" key={variant.id}>
                <input
                  aria-label={`Chọn ${product.name}`}
                  type="checkbox"
                  checked={item.selected}
                  onChange={(e) => svc.selectCartItem(variant.id, e.target.checked)}
                />
                <Link to={`/products/${product.id}`}>
                  <img src={variant.imageUrl} alt={`${product.name} màu ${variant.color}`} />
                </Link>
                <div>
                  <Link to={`/products/${product.id}`}>
                    <strong>{product.name}</strong>
                  </Link>
                  <p>
                    {variant.color} / {variant.size} · {variant.sku}
                  </p>
                  <Price value={variant.price} />
                  {variant.price !== item.priceAtAdd && (
                    <small className="warning">Giá đã thay đổi.</small>
                  )}
                  {item.quantity > svc.stockAvailable(variant) && (
                    <small className="warning">
                      Chỉ còn {svc.stockAvailable(variant)} sản phẩm.
                    </small>
                  )}
                  <div className="button-row">
                    <div className="stepper">
                      <button
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          run(() => svc.setCartQuantity(variant.id, item.quantity - 1))
                        }
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        disabled={item.quantity >= svc.stockAvailable(variant)}
                        onClick={() =>
                          run(() => svc.setCartQuantity(variant.id, item.quantity + 1))
                        }
                      >
                        +
                      </button>
                    </div>
                    <button
                      className="text-link"
                      onClick={() => {
                        if (confirm('Xóa sản phẩm khỏi giỏ?'))
                          run(() => svc.removeCartItem(variant.id))
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                </div>
                <b>{money(variant.price * item.quantity)}</b>
              </article>
            ))}
          </div>
          <aside className="summary-card">
            <h2>Tóm tắt đơn hàng</h2>
            <div className="summary-line">
              <span>Sản phẩm được chọn</span>
              <Price value={subtotal} />
            </div>
            <p className="muted">Phí vận chuyển và mã giảm giá tính tại checkout.</p>
            <Notice text={notice} />
            {subtotal > 0 ? (
              <Link className="button primary full" to="/checkout">
                Tiến hành đặt hàng <ArrowRight size={17} />
              </Link>
            ) : (
              <button className="button primary full" disabled>
                Chọn sản phẩm để mua
              </button>
            )}
            <Link to="/products" className="text-link">
              Tiếp tục mua sắm
            </Link>
          </aside>
        </div>
      ) : (
        <Empty title="Giỏ hàng đang trống" to="/products" />
      )}
    </div>
  )
}

function AddressFields({
  value,
  onChange,
}: {
  value: AddressInput
  onChange: (v: AddressInput) => void
}) {
  const set = (key: keyof AddressInput, val: string) => onChange({ ...value, [key]: val })
  return (
    <div className="form-grid">
      <label>
        Người nhận *
        <input
          required
          minLength={2}
          maxLength={150}
          value={value.recipientName}
          onChange={(e) => set('recipientName', e.target.value)}
        />
      </label>
      <label>
        Số điện thoại *
        <input
          required
          type="tel"
          pattern="0[0-9]{9}"
          value={value.recipientPhone}
          onChange={(e) => set('recipientPhone', e.target.value)}
        />
      </label>
      <label>
        Tỉnh/Thành *
        <select
          required
          value={value.province}
          onChange={(e) => onChange({ ...value, province: e.target.value, district: '', ward: '' })}
        >
          <option value="">Chọn tỉnh/thành</option>
          {Object.keys(locations).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Quận/Huyện *
        <select
          required
          value={value.district}
          onChange={(e) => onChange({ ...value, district: e.target.value, ward: '' })}
        >
          <option value="">Chọn quận/huyện</option>
          {Object.keys(locations[value.province] || {}).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Phường/Xã *
        <select required value={value.ward} onChange={(e) => set('ward', e.target.value)}>
          <option value="">Chọn phường/xã</option>
          {(locations[value.province]?.[value.district] || []).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Mã bưu chính
        <input
          maxLength={20}
          value={value.postalCode}
          onChange={(e) => set('postalCode', e.target.value)}
        />
      </label>
      <label className="span-2">
        Địa chỉ cụ thể *
        <input
          required
          minLength={5}
          maxLength={255}
          value={value.addressLine}
          onChange={(e) => set('addressLine', e.target.value)}
        />
      </label>
    </div>
  )
}

function Checkout() {
  svc.useDemoState()
  const navigate = useNavigate()
  const user = svc.currentUser()
  const items = svc.selectedCartItems()
  const addresses = user ? svc.myAddresses() : []
  const [address, setAddress] = useState<AddressInput>(
    addresses.find((a) => a.isDefault) || addresses[0] || blankAddress,
  )
  const [saveAddress, setSaveAddress] = useState(false)
  const [payment, setPayment] = useState<PaymentMethod>('cod')
  const [coupon, setCoupon] = useState('')
  const [applied, setApplied] = useState('')
  const [note, setNote] = useState('')
  const [agree, setAgree] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  if (!user) return <Navigate to="/login?returnTo=%2Fcheckout" replace />
  if (!items.length && !busy) return <Navigate to="/cart" replace />
  let totals: ReturnType<typeof svc.quote> | undefined
  try {
    totals = svc.quote(items, applied)
  } catch {
    totals = undefined
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!agree) {
      setNotice('Vui lòng xác nhận chính sách đổi trả.')
      return
    }
    setBusy(true)
    try {
      const { isDefault: _default, ...snapshot } = address
      void _default
      const order = svc.placeOrder({
        address: snapshot,
        paymentMethod: payment,
        couponCode: applied,
        customerNote: note,
        idempotencyKey: crypto.randomUUID(),
      })
      if (saveAddress) svc.saveAddress(address)
      navigate(`/checkout/success/${order.orderCode}`)
    } catch (error) {
      setNotice(errorText(error))
      setBusy(false)
    }
  }
  return (
    <div className="container page">
      <Breadcrumb title="Thanh toán" />
      <div className="page-heading">
        <h1>Thanh toán</h1>
      </div>
      <form className="two-column" onSubmit={submit}>
        <div className="stack">
          <section className="panel">
            <h2>Thông tin nhận hàng</h2>
            {addresses.map((a) => (
              <label className="radio-card" key={a.id}>
                <input
                  type="radio"
                  name="saved-address"
                  checked={address.addressLine === a.addressLine}
                  onChange={() => setAddress(a)}
                />
                <span>
                  <strong>{a.recipientName}</strong> · {a.recipientPhone}
                  <small>
                    {a.addressLine}, {a.ward}, {a.district}, {a.province}
                  </small>
                </span>
              </label>
            ))}
            <AddressFields value={address} onChange={setAddress} />
            <label className="inline-check">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
              />{' '}
              Lưu địa chỉ này
            </label>
          </section>
          <section className="panel">
            <h2>Phương thức thanh toán</h2>
            <label className="radio-card">
              <input
                type="radio"
                name="payment"
                checked={payment === 'cod'}
                onChange={() => setPayment('cod')}
              />
              <span>
                <strong>Thanh toán khi nhận hàng (COD)</strong>
                <small>Chưa thu tiền ở bước đặt hàng.</small>
              </span>
            </label>
            <label className="radio-card">
              <input
                type="radio"
                name="payment"
                checked={payment === 'bank_transfer'}
                onChange={() => setPayment('bank_transfer')}
              />
              <span>
                <strong>Chuyển khoản ngân hàng</strong>
                <small>Đơn hàng sẽ chờ xác nhận thanh toán.</small>
              </span>
            </label>
          </section>
          <section className="panel">
            <label>
              Ghi chú cho đơn
              <textarea maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
          </section>
        </div>
        <aside className="summary-card">
          <h2>Đơn hàng của bạn</h2>
          {items.map((item) => {
            const v = variants.find((x) => x.id === item.variantId)!
            const p = products.find((x) => x.id === v.productId)!
            return (
              <div className="checkout-item" key={v.id}>
                <img src={v.imageUrl} alt={`${p.name} màu ${v.color}`} />
                <span>
                  <strong>{p.name}</strong>
                  <small>
                    {v.color} / {v.size} · SL {item.quantity}
                  </small>
                </span>
                <b>{money(v.price * item.quantity)}</b>
              </div>
            )
          })}
          <div className="coupon-row">
            <input
              aria-label="Mã giảm giá"
              placeholder="Mã giảm giá"
              value={coupon}
              onChange={(e) => setCoupon(e.target.value.toUpperCase())}
            />
            <button
              type="button"
              className="button outline"
              onClick={() => {
                try {
                  svc.couponDiscount(coupon, svc.quote(items, '').subtotal)
                  setApplied(coupon.trim())
                  setNotice('Đã áp dụng mã.')
                } catch (error) {
                  setNotice(errorText(error))
                }
              }}
            >
              Áp dụng
            </button>
          </div>
          {applied && (
            <button
              type="button"
              className="text-link"
              onClick={() => {
                setApplied('')
                setCoupon('')
              }}
            >
              Bỏ mã {applied}
            </button>
          )}
          <div className="summary-line">
            <span>Tạm tính</span>
            <span>{money(totals?.subtotal || 0)}</span>
          </div>
          <div className="summary-line">
            <span>Giảm giá</span>
            <span>−{money(totals?.discountAmount || 0)}</span>
          </div>
          <div className="summary-line">
            <span>Vận chuyển</span>
            <span>{money(totals?.shippingFee || 0)}</span>
          </div>
          <div className="summary-line total">
            <span>Tổng cộng</span>
            <Price value={totals?.totalAmount || 0} />
          </div>
          <p className="muted">
            Miễn phí ship từ {money(demoPolicy.freeShippingThreshold)} sau giảm.
          </p>
          <div className="policy-accept">
            <label className="inline-check">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />{' '}
              Tôi đã đọc và đồng ý
            </label>
            <Link to="/policies/returns" target="_blank" rel="noopener noreferrer">chính sách đổi trả</Link>.
          </div>
          <Notice text={notice} />
          <button className="button primary full" disabled={busy || !totals}>
            {busy ? 'Đang đặt...' : 'Đặt hàng'}
          </button>
        </aside>
      </form>
    </div>
  )
}

function Success() {
  const { orderCode = '' } = useParams()
  svc.useDemoState()
  if (!svc.currentUser()) return <Navigate to="/login" />
  const order = svc.myOrder(orderCode)
  if (!order) return <NotFound />
  return (
    <div className="container page narrow">
      <div className="success-card">
        <div className="success-icon">✓</div>
        <p className="eyebrow">CẢM ƠN BẠN</p>
        <h1>Đặt hàng thành công</h1>
        <p>
          Đơn <strong>{order.orderCode}</strong> đã được ghi nhận.
        </p>
        <div className="summary-line">
          <span>Ngày đặt</span>
          <span>{dateTime(order.placedAt)}</span>
        </div>
        <div className="summary-line">
          <span>Tổng tiền</span>
          <Price value={order.totalAmount} />
        </div>
        <div className="summary-line">
          <span>Thanh toán</span>
          <Status value={order.paymentStatus} label={paymentLabels[order.paymentStatus]} />
        </div>
        <div className="button-row">
          <Link className="button primary" to={`/account/orders/${order.orderCode}`}>
            Xem chi tiết đơn
          </Link>
          <Link className="button outline" to="/products">
            Tiếp tục mua
          </Link>
        </div>
      </div>
    </div>
  )
}

function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  return (
    <div className="container page auth-page">
      <div className="auth-card">
        <p className="eyebrow">CHÀO MỪNG TRỞ LẠI</p>
        <h1>Đăng nhập</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            try {
              svc.login(phone, password)
              const target = params.get('returnTo')
              navigate(
                target?.startsWith('/') && !target.startsWith('//') ? target : '/account/profile',
              )
            } catch (error) {
              setNotice(errorText(error))
            }
          }}
        >
          <label>
            Số điện thoại *
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              pattern="0[0-9]{9}"
              maxLength={10}
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <label>
            Mật khẩu *
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <Notice text={notice} />
          <button className="button primary full">Đăng nhập</button>
        </form>
        <p className="auth-foot">
          Chưa có tài khoản? <Link to="/register">Đăng ký</Link>
        </p>
      </div>
    </div>
  )
}
function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [agree, setAgree] = useState(false)
  const [notice, setNotice] = useState('')
  return (
    <div className="container page auth-page">
      <div className="auth-card">
        <p className="eyebrow">TẠO TÀI KHOẢN</p>
        <h1>Đăng ký</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (form.password.length < 6 || form.password !== form.confirmPassword) {
              setNotice('Mật khẩu cần ít nhất 6 ký tự và phải khớp.')
              return
            }
            if (!agree) {
              setNotice('Vui lòng đồng ý điều khoản mua hàng.')
              return
            }
            try {
              svc.register({
                fullName: form.fullName.trim(),
                phone: form.phone.trim(),
                password: form.password,
              })
              navigate('/account/profile')
            } catch (error) {
              setNotice(errorText(error))
            }
          }}
        >
          <label>
            Họ và tên *
            <input
              required
              minLength={2}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </label>
          <label>
            Số điện thoại *
            <input
              required
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              pattern="0[0-9]{9}"
              maxLength={10}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          <label>
            Mật khẩu *
            <input
              required
              type="password"
              minLength={6}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
          <label>
            Xác nhận mật khẩu *
            <input
              required
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            />
          </label>
          <label className="inline-check">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />{' '}
            Tôi đồng ý với điều khoản mua hàng.
          </label>
          <Notice text={notice} />
          <button className="button primary full">Tạo tài khoản</button>
        </form>
        <p className="auth-foot">
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </p>
      </div>
    </div>
  )
}

function AccountFrame({ title, children }: { title: string; children: React.ReactNode }) {
  svc.useDemoState()
  if (!svc.currentUser()) return <Navigate to="/login" replace />
  return (
    <div className="container page">
      <Breadcrumb title={title} />
      <div className="page-heading">
        <div>
          <p className="eyebrow">TÀI KHOẢN CỦA TÔI</p>
          <h1>{title}</h1>
        </div>
      </div>
      <div className="account-layout">
        <nav className="account-nav">
          <NavLink to="/account/profile">Hồ sơ</NavLink>
          <NavLink to="/account/addresses">Địa chỉ</NavLink>
          <NavLink to="/account/orders">Đơn hàng</NavLink>
          <NavLink to="/account/returns">Trả hàng</NavLink>
          <NavLink to="/account/reviews">Đánh giá</NavLink>
        </nav>
        <div className="account-content">{children}</div>
      </div>
    </div>
  )
}
function Profile() {
  svc.useDemoState()
  const navigate = useNavigate()
  const user = svc.currentUser()!
  const [name, setName] = useState(user.fullName)
  const [phone, setPhone] = useState(user.phone)
  const [notice, setNotice] = useState('')
  return (
    <AccountFrame title="Hồ sơ cá nhân">
      <section className="panel">
        <h2>Thông tin cá nhân</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!/^0\d{9}$/.test(phone)) {
              setNotice('Số điện thoại phải có 10 số.')
              return
            }
            try {
              svc.updateProfile({ fullName: name.trim(), phone })
              setNotice('Đã lưu thông tin.')
            } catch (error) {
              setNotice(errorText(error))
            }
          }}
        >
          <div className="form-grid">
            <label>
              Họ và tên *
              <input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Số điện thoại *
              <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </label>
            <label>
              Ngày tham gia
              <input readOnly value={dateTime(user.createdAt)} />
            </label>
          </div>
          <Notice text={notice} />
          <button
            className="button primary"
            disabled={name === user.fullName && phone === user.phone}
          >
            Lưu thay đổi
          </button>
        </form>
      </section>
      <section className="panel">
        <h2>Gợi ý sản phẩm</h2>
        <p>Cho phép sử dụng hoạt động mua sắm để cá nhân hóa gợi ý sản phẩm.</p>
        <label className="inline-check">
          <input
            type="checkbox"
            checked={user.consentRecommendations}
            onChange={(e) => svc.setConsent(e.target.checked)}
          />{' '}
          Cho phép dùng hoạt động mua sắm để gợi ý
        </label>
      </section>
      <button className="button outline" onClick={() => { svc.logout(); navigate('/') }}>
        Đăng xuất
      </button>
    </AccountFrame>
  )
}
function Addresses() {
  svc.useDemoState()
  const list = svc.myAddresses()
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState<AddressInput>(blankAddress)
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const edit = (a?: AddressInput & { id?: string }) => {
    setEditing(a?.id || null)
    setForm(a || blankAddress)
    setOpen(true)
  }
  return (
    <AccountFrame title="Địa chỉ nhận hàng">
      <div className="section-head">
        <h2>Địa chỉ đã lưu</h2>
        <button className="button primary" onClick={() => edit()}>
          + Thêm địa chỉ
        </button>
      </div>
      <Notice text={notice} />
      {list.length ? (
        <div className="stack">
          {list.map((a) => (
            <div className="panel address-card" key={a.id}>
              <div>
                <strong>{a.recipientName}</strong>{' '}
                {a.isDefault && <span className="mini-badge">Mặc định</span>}
                <p>{a.recipientPhone}</p>
                <p>
                  {a.addressLine}, {a.ward}, {a.district}, {a.province}
                </p>
              </div>
              <div className="button-row">
                <button className="text-link" onClick={() => edit(a)}>
                  Sửa
                </button>
                {!a.isDefault && (
                  <button
                    className="text-link"
                    onClick={() => svc.saveAddress({ ...a, isDefault: true }, a.id)}
                  >
                    Đặt mặc định
                  </button>
                )}
                <button
                  className="text-link danger-text"
                  onClick={() => {
                    if (confirm('Xóa địa chỉ?')) svc.deleteAddress(a.id)
                  }}
                >
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty title="Chưa có địa chỉ" />
      )}
      {open && (
        <Modal title={`${editing ? 'Sửa' : 'Thêm'} địa chỉ`} onDismiss={() => setOpen(false)} className="address-modal">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              try {
                svc.saveAddress(form, editing || undefined)
                setOpen(false)
                setNotice('Đã lưu địa chỉ.')
              } catch (error) {
                setNotice(errorText(error))
              }
            }}
          >
            <AddressFields value={form} onChange={setForm} />
            <label className="inline-check">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              />{' '}
              Đặt làm mặc định
            </label>
            <button className="button primary">Lưu địa chỉ</button>
          </form>
        </Modal>
      )}
    </AccountFrame>
  )
}

function Orders() {
  svc.useDemoState()
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const list = svc
    .myOrders()
    .filter(
      (o) =>
        (status === 'all' ||
          o.status === status ||
          (status === 'active' && ['pending', 'confirmed', 'packing'].includes(o.status))) &&
        o.orderCode.toLowerCase().includes(query.toLowerCase()) &&
        (!fromDate || o.placedAt.slice(0, 10) >= fromDate) &&
        (!toDate || o.placedAt.slice(0, 10) <= toDate),
    )
  return (
    <AccountFrame title="Đơn hàng của tôi">
      <div className="toolbar">
        <div className="tabs">
          {[
            ['all', 'Tất cả'],
            ['active', 'Chờ xử lý'],
            ['shipping', 'Đang giao'],
            ['delivered', 'Đã giao'],
            ['cancelled', 'Đã hủy'],
            ['delivery_failed', 'Giao thất bại'],
          ].map(([v, l]) => (
            <button
              className={status === v ? 'active' : ''}
              key={v}
              onClick={() => {
                setStatus(v)
                setPage(1)
              }}
            >
              {l}
            </button>
          ))}
        </div>
        <input
          aria-label="Tìm mã đơn"
          placeholder="Tìm mã đơn"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(1)
          }}
        />
      </div>
      <div className="date-filter">
        <label>Từ ngày <input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1) }} /></label>
        <label>Đến ngày <input type="date" value={toDate} min={fromDate || undefined} onChange={(e) => { setToDate(e.target.value); setPage(1) }} /></label>
        {(fromDate || toDate) && <button className="text-link" onClick={() => { setFromDate(''); setToDate('') }}>Xóa ngày</button>}
      </div>
      {list.length ? (
        <div className="stack">
          {list.slice((page - 1) * 10, page * 10).map((o) => (
            <article className="order-card panel" key={o.id}>
              <div className="section-head">
                <div>
                  <strong>{o.orderCode}</strong>
                  <small>{dateTime(o.placedAt)}</small>
                </div>
                <Status value={o.status} label={orderLabels[o.status]} />
              </div>
              <div className="order-preview">
                {o.items.slice(0, 2).map((item) => (
                  <div key={item.id}>
                    <img src={item.imageUrl} alt={item.productName} />
                    <span>
                      {item.productName}
                      <small>
                        {item.size} / {item.color}
                      </small>
                    </span>
                  </div>
                ))}
              </div>
              <div className="order-foot">
                <span>{paymentLabels[o.paymentStatus]}</span>
                <Price value={o.totalAmount} />
                <Link className="button outline" to={`/account/orders/${o.orderCode}`}>
                  Xem chi tiết
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty title="Không có đơn phù hợp" to="/products" />
      )}
      {list.length > 10 && (
        <div className="pagination">
          {Array.from({ length: Math.ceil(list.length / 10) }, (_, i) => (
            <button
              key={i}
              className={page === i + 1 ? 'active' : ''}
              onClick={() => setPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </AccountFrame>
  )
}
function OrderDetail() {
  const { orderCode = '' } = useParams()
  svc.useDemoState()
  if (!svc.currentUser()) return <Navigate to="/login" />
  const order = svc.myOrder(orderCode)
  if (!order) return <NotFound />
  return (
    <AccountFrame title={`Đơn hàng ${order.orderCode}`}>
      <div className="detail-actions">
        <Link to="/account/orders">← Tất cả đơn</Link>
        <Status value={order.status} label={orderLabels[order.status]} />
      </div>
      <div className="two-column">
        <div className="stack">
          <section className="panel">
            <h2>Sản phẩm đã đặt</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Biến thể</th>
                    <th>SL</th>
                    <th>Đơn giá</th>
                    <th>Giảm</th>
                    <th>Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="table-product">
                          <img src={item.imageUrl} alt={item.productName} />
                          <span>
                            {item.productName}
                            <small>{item.sku}</small>
                          </span>
                        </div>
                      </td>
                      <td>
                        {item.size} / {item.color}
                      </td>
                      <td>{item.quantity}</td>
                      <td>{money(item.unitPrice)}</td>
                      <td>{money(item.discountAmount)}</td>
                      <td>{money(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="totals">
              <div>
                <span>Tạm tính</span>
                <span>{money(order.subtotal)}</span>
              </div>
              <div>
                <span>Giảm giá {order.couponCode}</span>
                <span>−{money(order.discountAmount)}</span>
              </div>
              <div>
                <span>Phí ship</span>
                <span>{money(order.shippingFee)}</span>
              </div>
              <div className="total">
                <strong>Tổng cộng</strong>
                <Price value={order.totalAmount} />
              </div>
            </div>
          </section>
          <section className="panel">
            <h2>Lịch sử đơn</h2>
            <div className="timeline">
              {order.events.map((e, i) => (
                <div key={i}>
                  <i />
                  <strong>{orderLabels[e.status as keyof typeof orderLabels] || e.status}</strong>
                  <small>{dateTime(e.at)}</small>
                  <p>{e.note}</p>
                </div>
              ))}
              {order.deliveryAttempts.map((a, i) => (
                <div key={i}>
                  <i />
                  <strong>
                    Lần giao {a.number}: {a.reason}
                  </strong>
                  <small>{dateTime(a.at)}</small>
                  <p>{a.note}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
        <aside className="stack">
          <section className="panel">
            <h2>Thông tin giao hàng</h2>
            <strong>{order.address.recipientName}</strong>
            <p>{order.address.recipientPhone}</p>
            <p>
              {order.address.addressLine}, {order.address.ward}, {order.address.district},{' '}
              {order.address.province}
            </p>
          </section>
          <section className="panel">
            <h2>Thanh toán</h2>
            <p>{order.paymentMethod === 'cod' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản ngân hàng'}</p>
            <Status value={order.paymentStatus} label={paymentLabels[order.paymentStatus]} />
          </section>
          <OrderActions order={order} />
        </aside>
      </div>
    </AccountFrame>
  )
}
function OrderActions({ order }: { order: Order }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [notice, setNotice] = useState('')
  const canReturn =
    order.status === 'delivered' &&
    returnDeadline(order) &&
    Date.parse(returnDeadline(order)!) >= Date.parse(DEMO_NOW) &&
    svc.returnableItems(order).some((x) => x.availableQty > 0)
  return (
    <section className="panel">
      <h2>Thao tác</h2>
      {['pending', 'confirmed'].includes(order.status) && (
        <button className="button outline full" onClick={() => setOpen(true)}>
          Hủy đơn hàng
        </button>
      )}
      {canReturn && (
        <Link className="button primary full" to={`/account/returns/new?order=${order.orderCode}`}>
          Yêu cầu trả hàng
        </Link>
      )}
      {order.status === 'delivered' && (
        <Link className="button outline full" to="/account/reviews">
          Viết đánh giá
        </Link>
      )}
      {!['pending', 'confirmed', 'delivered'].includes(order.status) && (
        <p className="muted">Theo dõi diễn biến ở lịch sử đơn.</p>
      )}
      <Notice text={notice} />
      {open && (
        <Modal title={`Hủy ${order.orderCode}?`} onDismiss={() => setOpen(false)}>
          <label>
            Lý do hủy *
            <textarea
              minLength={10}
              maxLength={300}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="button-row">
            <button className="button outline" onClick={() => setOpen(false)}>
              Quay lại
            </button>
            <button
              className="button danger"
              onClick={() => {
                try {
                  svc.cancelOrder(order.orderCode, reason)
                  setNotice('Đã hủy đơn.')
                  setOpen(false)
                } catch (error) {
                  setNotice(errorText(error))
                  setOpen(false)
                }
              }}
            >
              Xác nhận hủy
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}

function Returns() {
  svc.useDemoState()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [productQuery, setProductQuery] = useState('')
  const eligibleOrders = svc.myReturnableOrders().map(({ order, items }) => ({
    order,
    items: items.filter(({ item }) =>
      `${order.orderCode} ${item.productName} ${item.sku}`.toLocaleLowerCase('vi').includes(productQuery.trim().toLocaleLowerCase('vi')),
    ),
  })).filter(({ items }) => items.length > 0)
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const list = svc
    .myReturns()
    .filter(
      (r) =>
        (status === 'all' ||
          r.status === status ||
          (status === 'processing' &&
            ['awaiting_return', 'received', 'refund_pending'].includes(r.status))) &&
        r.returnCode.toLowerCase().includes(query.toLowerCase()),
    )
  return (
    <AccountFrame title="Yêu cầu trả hàng">
      <div className="section-head return-create-heading">
        <p className="muted">Theo dõi yêu cầu hoặc chọn sản phẩm đã nhận để trả hàng.</p>
        <button className="button primary" onClick={() => { setProductQuery(''); setPickerOpen(true) }}>
          Tạo yêu cầu trả hàng
        </button>
      </div>
      {pickerOpen && (
        <Modal title="Chọn sản phẩm muốn trả" onDismiss={() => setPickerOpen(false)} className="return-picker-modal">
          <p className="muted">Chỉ hiển thị sản phẩm đã giao, còn hạn và còn số lượng được trả. Bạn có thể chọn thêm sản phẩm cùng đơn ở bước tiếp theo.</p>
          <label className="return-picker-search">
            Tìm sản phẩm hoặc mã đơn
            <input value={productQuery} onChange={(event) => setProductQuery(event.target.value)} placeholder="Tên sản phẩm, SKU hoặc mã đơn" />
          </label>
          <div className="stack">
            {eligibleOrders.length ? eligibleOrders.map(({ order, items }) => (
              <section className="return-picker-order" key={order.id}>
                <h3>{order.orderCode}</h3>
                <p className="muted">Hạn trả: {dateTime(returnDeadline(order))}</p>
                {items.map(({ item, availableQty }) => (
                  <div className="return-picker-item" key={item.id}>
                    <img src={item.imageUrl} alt={item.productName} />
                    <div>
                      <strong>{item.productName}</strong>
                      <small>{item.sku} · {item.size} / {item.color}</small>
                      <small>Có thể trả {availableQty} / {item.quantity} sản phẩm</small>
                    </div>
                    <Link
                      className="button outline"
                      aria-label={`Trả ${item.productName} · ${order.orderCode}`}
                      to={`/account/returns/new?order=${encodeURIComponent(order.orderCode)}&item=${encodeURIComponent(item.id)}`}
                    >
                      Chọn trả
                    </Link>
                  </div>
                ))}
              </section>
            )) : (
              <Empty
                title={productQuery.trim() ? 'Không tìm thấy sản phẩm phù hợp' : 'Chưa có sản phẩm đủ điều kiện trả hàng'}
                to={productQuery.trim() ? undefined : '/account/orders'}
                cta="Xem đơn hàng"
              />
            )}
          </div>
        </Modal>
      )}
      <div className="toolbar">
        <div className="tabs">
          {[
            ['all', 'Tất cả'],
            ['requested', 'Chờ duyệt'],
            ['processing', 'Đang xử lý'],
            ['refunded', 'Đã hoàn'],
            ['rejected', 'Từ chối'],
          ].map(([v, l]) => (
            <button key={v} className={status === v ? 'active' : ''} onClick={() => setStatus(v)}>
              {l}
            </button>
          ))}
        </div>
        <input
          aria-label="Tìm yêu cầu"
          placeholder="Tìm mã yêu cầu"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {list.length ? (
        <div className="stack">
          {list.map((r) => (
            <Link className="return-row panel" key={r.id} to={`/account/returns/${r.id}`}>
              <div>
                <strong>{r.returnCode}</strong>
                <small>{dateTime(r.requestedAt)}</small>
              </div>
              <span>{r.items.length} sản phẩm</span>
              <Price value={r.approvedRefund ?? r.estimatedRefund} />
              <Status value={r.status} label={returnLabels[r.status]} />
              <ArrowRight size={17} />
            </Link>
          ))}
        </div>
      ) : (
        <Empty title="Chưa có yêu cầu phù hợp" to="/account/orders" cta="Xem đơn hàng" />
      )}
    </AccountFrame>
  )
}
function NewReturn() {
  const [params] = useSearchParams()
  const orderCode = params.get('order') || ''
  svc.useDemoState()
  const order = svc.myOrder(orderCode)
  const navigate = useNavigate()
  const [qtys, setQtys] = useState<Record<string, number>>(() => {
    const selectedItem = params.get('item')
    if (!order || Date.parse(returnDeadline(order) || '') < Date.parse(DEMO_NOW)) return {}
    const eligible = svc.returnableItems(order).find(({ item, availableQty }) => item.id === selectedItem && availableQty > 0)
    return eligible ? { [eligible.item.id]: 1 } : {}
  })
  const [reason, setReason] = useState('Sai kích thước')
  const [description, setDescription] = useState('')
  const [evidenceNames, setEvidenceNames] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  if (!order || order.status !== 'delivered') return <NotFound />
  const choices = svc.returnableItems(order)
  const existingReturns = svc.myReturns().filter(
    (request) => request.orderId === order.id && request.status !== 'rejected',
  )
  const estimate = choices.reduce(
    (n, x) => n + Math.round((x.item.lineTotal * (qtys[x.item.id] || 0)) / x.item.quantity),
    0,
  )
  return (
    <AccountFrame title="Tạo yêu cầu trả hàng">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          try {
            const items = Object.entries(qtys)
              .filter(([, qty]) => qty > 0)
              .map(([orderItemId, quantity]) => ({ orderItemId, quantity }))
            const result = svc.createReturn(order.orderCode, items, reason, description, evidenceNames)
            navigate(`/account/returns/${result.id}`)
          } catch (error) {
            setNotice(errorText(error))
          }
        }}
      >
        <section className="panel">
          <p>
            Đơn gốc: <Link to={`/account/orders/${order.orderCode}`}>{order.orderCode}</Link>
          </p>
          <p className="muted">Hạn yêu cầu trả hàng: {dateTime(returnDeadline(order))}</p>
          <h2>Chọn sản phẩm</h2>
          {choices.map(({ item, availableQty }) => {
            const relatedReturns = existingReturns.filter((request) =>
              request.items.some((returnedItem) => returnedItem.orderItemId === item.id),
            )
            const unavailable = availableQty <= 0
            const reasonId = `return-reason-${item.id}`
            return (
              <div className="return-item-choice" key={item.id}>
                <img src={item.imageUrl} alt={item.productName} />
                <div>
                  <strong>{item.productName}</strong>
                  <small>
                    {item.size} / {item.color} · Có thể trả {availableQty}
                  </small>
                  {unavailable && relatedReturns.length > 0 && (
                    <div className="return-eligibility" id={reasonId}>
                      <p>
                        {relatedReturns.some((request) => request.status !== 'refunded')
                          ? 'Sản phẩm đã có yêu cầu trả hàng đang xử lý.'
                          : 'Sản phẩm đã được hoàn tiền, không còn số lượng có thể trả thêm.'}
                      </p>
                      {relatedReturns.map((request) => (
                        <Link key={request.id} to={`/account/returns/${request.id}`}>
                          Xem {request.returnCode} · {returnLabels[request.status]}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <select
                  aria-label={`Số lượng trả ${item.productName}`}
                  aria-describedby={unavailable && relatedReturns.length > 0 ? reasonId : undefined}
                  disabled={unavailable}
                  value={qtys[item.id] || 0}
                  onChange={(e) => setQtys({ ...qtys, [item.id]: Number(e.target.value) })}
                >
                  {Array.from({ length: availableQty + 1 }, (_, i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              </div>
            )
          })}
        </section>
        <section className="panel">
          <label>
            Lý do *
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {['Sai kích thước', 'Giao sai hàng', 'Lỗi sản phẩm', 'Đổi ý', 'Khác'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Mô tả *
            <textarea
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label>
            Ảnh bằng chứng (tùy chọn)
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setEvidenceNames(Array.from(e.target.files || []).map((file) => file.name))}
            />
          </label>
          <p className="muted">
            {evidenceNames.length ? evidenceNames.join(', ') : 'Có thể chọn ảnh thể hiện tình trạng sản phẩm.'}
          </p>
          <div className="summary-line total">
            <span>Tiền hoàn dự kiến</span>
            <Price value={estimate} />
          </div>
          <p className="muted">Phí ship gốc không được hoàn.</p>
          <Notice text={notice} />
          <button className="button primary">Gửi yêu cầu</button>
        </section>
      </form>
    </AccountFrame>
  )
}
function ReturnDetail() {
  const { returnId = '' } = useParams()
  svc.useDemoState()
  if (!svc.currentUser()) return <Navigate to="/login" />
  const request = svc.myReturn(returnId)
  if (!request) return <NotFound />
  const order = svc.myOrders().find((o) => o.id === request.orderId)!
  return (
    <AccountFrame title={`Yêu cầu ${request.returnCode}`}>
      <div className="detail-actions">
        <Link to="/account/returns">← Tất cả yêu cầu</Link>
        <Status value={request.status} label={returnLabels[request.status]} />
      </div>
      <div className="two-column">
        <div className="stack">
          <section className="panel">
            <h2>Sản phẩm trả</h2>
            {request.items.map((ri) => {
              const item = order.items.find((i) => i.id === ri.orderItemId)!
              return (
                <div className="return-item-choice" key={item.id}>
                  <img src={item.imageUrl} alt={item.productName} />
                  <div>
                    <strong>{item.productName}</strong>
                    <small>
                      {item.sku} · {item.size} / {item.color} · SL {ri.quantity}
                    </small>
                  </div>
                  <Price value={ri.itemRefund} />
                </div>
              )
            })}
            <div className="summary-line total">
              <span>{request.status === 'refunded' ? 'Đã hoàn' : 'Dự kiến hoàn'}</span>
              <Price value={request.approvedRefund ?? request.estimatedRefund} />
            </div>
          </section>
          <section className="panel">
            <h2>Quá trình xử lý</h2>
            <div className="timeline">
              {request.events.map((e, i) => (
                <div key={i}>
                  <i />
                  <strong>{returnLabels[e.status as keyof typeof returnLabels] || e.status}</strong>
                  <small>{dateTime(e.at)}</small>
                  <p>{e.note}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
        <aside className="stack">
          <section className="panel">
            <h2>Thông tin yêu cầu</h2>
            <p>
              <strong>Lý do:</strong> {request.reason}
            </p>
            <p>{request.description}</p>
            {!!request.evidenceNames?.length && <p>Ảnh đã chọn: {request.evidenceNames.join(', ')}</p>}
            <p>Ngày gửi: {dateTime(request.requestedAt)}</p>
            {request.rejectionReason && (
              <Notice text={`Lý do từ chối: ${request.rejectionReason}`} />
            )}
          </section>
          {request.status === 'awaiting_return' && (
            <section className="panel">
              <h2>Gửi hàng về shop</h2>
              <p>Liên hệ bộ phận hỗ trợ để nhận hướng dẫn gửi hàng.</p>
            </section>
          )}
          <Link className="button outline full" to={`/account/orders/${order.orderCode}`}>
            Xem đơn gốc
          </Link>
        </aside>
      </div>
    </AccountFrame>
  )
}
function Reviews() {
  svc.useDemoState()
  const eligible = svc.reviewableItems()
  const sent = svc.myReviews()
  const [tab, setTab] = useState<'eligible' | 'sent'>('eligible')
  const [target, setTarget] = useState<string | null>(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [notice, setNotice] = useState('')
  return (
    <AccountFrame title="Đánh giá sản phẩm">
      <div className="tabs">
        <button className={tab === 'eligible' ? 'active' : ''} onClick={() => setTab('eligible')}>
          Chưa đánh giá ({eligible.length})
        </button>
        <button className={tab === 'sent' ? 'active' : ''} onClick={() => setTab('sent')}>
          Đã gửi ({sent.length})
        </button>
      </div>
      {tab === 'eligible' ? (
        eligible.length ? (
          <div className="stack">
            {eligible.map(({ order, item }) => (
              <div className="panel review-eligible" key={item.id}>
                <img src={item.imageUrl} alt={item.productName} />
                <div>
                  <strong>{item.productName}</strong>
                  <small>
                    Đơn {order.orderCode} · {dateTime(order.deliveredAt)}
                  </small>
                </div>
                <button
                  className="button outline"
                  onClick={() => {
                    setTarget(item.id)
                    setRating(5)
                    setComment('')
                  }}
                >
                  Đánh giá
                </button>
              </div>
            ))}
          </div>
        ) : (
          <Empty title="Không có sản phẩm cần đánh giá" to="/account/orders" cta="Xem đơn hàng" />
        )
      ) : sent.length ? (
        <div className="stack">
          {sent.map((r) => (
            <div className="panel" key={r.id}>
              <div className="section-head">
                <strong>{products.find((p) => p.id === r.productId)?.name}</strong>
                <Status
                  value={r.status}
                  label={r.status === 'published' ? 'Đã hiển thị' : 'Chờ duyệt'}
                />
              </div>
              <strong className="stars">{'★'.repeat(r.rating)}</strong>
              <p>{r.comment}</p>
              <small>{dateTime(r.createdAt)}</small>
            </div>
          ))}
        </div>
      ) : (
        <Empty title="Chưa có đánh giá" />
      )}
      {target && (
        <Modal title="Viết đánh giá" onDismiss={() => setTarget(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              try {
                svc.submitReview(target, rating, comment)
                setTarget(null)
                setTab('sent')
                setNotice('Đã gửi đánh giá, đang chờ duyệt.')
              } catch (error) {
                setNotice(errorText(error))
              }
            }}
          >
            <label>
              Số sao *
              <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} sao
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nhận xét *
              <textarea
                required
                minLength={10}
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
            <button className="button primary">Gửi đánh giá</button>
          </form>
        </Modal>
      )}
      <Notice text={notice} />
    </AccountFrame>
  )
}
function NotFound() {
  return (
    <div className="container page">
      <div className="empty">
        <h1>Không tìm thấy trang</h1>
        <p>Đường dẫn không tồn tại hoặc dữ liệu này không thuộc tài khoản của bạn.</p>
        <Link className="button primary" to="/">
          Về trang chủ
        </Link>
      </div>
    </div>
  )
}
function CustomerOnly() {
  svc.useDemoState()
  const location = useLocation()
  const returnTo = `${location.pathname}${location.search}`
  return svc.currentUser() ? <Outlet /> : <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />
}
function ReturnPolicyPage() {
  return (
    <div className="container page policy-page">
      <Breadcrumb title="Chính sách đổi trả" />
      <h1>Chính sách đổi trả</h1>
      <p>Chúng tôi tiếp nhận yêu cầu trả hàng trong vòng {demoPolicy.returnWindowDays} ngày kể từ khi đơn được giao thành công.</p>
      <div className="policy-sections">
        <section>
          <h2>Điều kiện trả hàng</h2>
          <p>Sản phẩm chưa sử dụng, còn nhãn và thuộc đơn đã giao. Bạn có thể yêu cầu trả một phần hoặc toàn bộ sản phẩm đủ điều kiện trong đơn.</p>
        </section>
        <section>
          <h2>Gửi yêu cầu</h2>
          <p>Vào Đơn hàng của tôi, chọn đơn đã giao, sau đó chọn “Yêu cầu trả hàng”. Chọn sản phẩm, số lượng, lý do và mô tả tình trạng. Bạn có thể đính kèm ảnh để hỗ trợ xử lý.</p>
        </section>
        <section>
          <h2>Tiền hoàn</h2>
          <p>Tiền hoàn dự kiến dựa trên số lượng sản phẩm trả và giá trị sau giảm giá của từng dòng hàng. Phí vận chuyển ban đầu không nằm trong số tiền hoàn. Trạng thái xử lý và số tiền được hiển thị trong mục Trả hàng.</p>
        </section>
      </div>
      <Link className="button primary" to="/account/orders">Xem đơn hàng của tôi</Link>
    </div>
  )
}
function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Catalog />} />
          <Route path="/products/:productId" element={<ProductDetail />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/checkout/success/:orderCode" element={<Success />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/policies/returns" element={<ReturnPolicyPage />} />
          <Route element={<CustomerOnly />}>
            <Route path="/account/profile" element={<Profile />} />
            <Route path="/account/addresses" element={<Addresses />} />
            <Route path="/account/orders" element={<Orders />} />
            <Route path="/account/orders/:orderCode" element={<OrderDetail />} />
            <Route path="/account/returns" element={<Returns />} />
            <Route path="/account/returns/new" element={<NewReturn />} />
            <Route path="/account/returns/:returnId" element={<ReturnDetail />} />
            <Route path="/account/reviews" element={<Reviews />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
export default App
