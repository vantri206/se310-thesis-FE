import { ProductReviews } from '../reviews/ProductReviews'
export { ApiMyReviews } from '../reviews/ApiMyReviews'
import { CartColumns, CartHeading, CartLine } from '../../components/CartProductInfo'
import { Breadcrumb } from '../../components/Breadcrumb'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { httpApi, type ProductDetail, type ApiCart } from '../../api'
import { useApiSession } from '../../useApiSession'
import { useApiResource } from '../../useApiResource'
import { Empty, Notice } from '../../components/feedback'
import { money } from '../../domain'
import { usePageTitle } from '../../lib/pageTitle'
import { AddedToCart, type AddedItem } from './AddedToCart'
import { errorText } from '../../lib/errorText'
import { addGuestItem, readGuestCart, useGuestCart, writeGuestCart } from '../../guestCart'

export function ApiProductDetail() {
  const { productId } = useParams()
  return <ApiProductDetailContent key={productId} />
}
function ApiProductDetailContent() {
  const { productId = '' } = useParams()
  const resource = useApiResource<ProductDetail>(
    (/^\d+$/.test(productId) ? '/products/' : '/products/slug/') + encodeURIComponent(productId),
  )
  const session = useApiSession()
  const [searchParams] = useSearchParams()
  const sizeGuide = useRef<HTMLDialogElement>(null)
  const [variant, setVariant] = useState('')
  const [color, setColor] = useState('')
  const [image, setImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const [added, setAdded] = useState<AddedItem>()
  const policies = useApiResource<{ freeShippingThreshold: number }>('/storefront/policies')
  const buyButton = useRef<HTMLButtonElement>(null)
  const sizes = useRef<HTMLDivElement>(null)
  const [buyVisible, setBuyVisible] = useState(true)
  const loaded = !!resource.data
  usePageTitle(resource.data?.name)
  useEffect(() => {
    if (!buyButton.current) return
    const observer = new IntersectionObserver(([entry]) => setBuyVisible(entry.isIntersecting))
    observer.observe(buyButton.current)
    return () => observer.disconnect()
  }, [loaded])
  if (resource.error)
    return (
      <div className="container page">
        <Notice text={resource.error} />
        <button onClick={resource.reload}>Thử lại</button>
      </div>
    )
  if (!resource.data)
    return (
      <p className="container page" role="status">
        Đang tải sản phẩm…
      </p>
    )
  const product = resource.data
  const selected = product.variants.find((item) => String(item.variantId) === variant)
  const available = Math.max(0, (selected?.quantityOnHand ?? 0) - (selected?.quantityReserved ?? 0))
  const inStock = (item: ProductDetail['variants'][number]) =>
    (item.quantityOnHand ?? 0) - (item.quantityReserved ?? 0) > 0
  const colors = [
    ...new Map(
      product.variants.map((item) => [
        item.color ?? '',
        { name: item.color ?? '', hex: item.hexCode, colorId: item.colorId },
      ]),
    ).values(),
  ]
  // Open on the colour picked on the listing card (?color=id), else the first colour in stock.
  const linkedColor = colors.find((c) => String(c.colorId) === searchParams.get('color'))
  const activeColor =
    color || linkedColor?.name || product.variants.find(inStock)?.color || colors[0]?.name || ''
  const activeColorId = colors.find((c) => c.name === activeColor)?.colorId
  // Photos of the active colour first, then photos shared by every colour.
  const colorImages = product.images.filter(
    (item) => activeColorId != null && item.colorId === activeColorId,
  )
  const gallery = colorImages.length
    ? [...colorImages, ...product.images.filter((item) => item.colorId == null)]
    : product.images
  const shown = gallery[image] ?? gallery[0]
  const price = selected?.price ?? product.basePrice ?? 0
  const compareAt =
    product.compareAtPrice && product.compareAtPrice > price ? product.compareAtPrice : null
  return (
    <div className="container page">
      <Breadcrumb title={product.name} />
      <div className="product-detail">
        <div className="gallery">
          <div className="gallery-main">
            {shown?.imageUrl ? (
              <img
                src={shown.imageUrl}
                srcSet={
                  shown.srcset
                    ? Object.entries(shown.srcset)
                        .map(([key, url]) => url + ' ' + key.slice(1) + 'w')
                        .join(', ')
                    : undefined
                }
                sizes="(max-width: 760px) 100vw, 55vw"
                style={{
                  objectPosition: `${(shown.focalX ?? 0.5) * 100}% ${(shown.focalY ?? 0.5) * 100}%`,
                }}
                alt={shown.altText ?? product.name}
              />
            ) : (
              <div className="empty">Chưa có ảnh sản phẩm</div>
            )}
          </div>
          <div className="gallery-thumbs">
            {gallery.map((item, index) => (
              <button
                key={item.imageUrl ?? index}
                type="button"
                className={shown === item ? 'active' : ''}
                aria-label={'Xem ảnh ' + (index + 1)}
                onClick={() => setImage(index)}
              >
                {item.imageUrl && <img src={item.imageUrl} alt={item.altText ?? product.name} />}
              </button>
            ))}
          </div>
        </div>
        <section className="buy-panel">
          <h1>{product.name}</h1>

          <div className="detail-price">
            <h2>{money(price)}</h2>
            {compareAt && (
              <>
                <s>{money(compareAt)}</s>
                <span className="sale-badge">-{Math.round((1 - price / compareAt) * 100)}%</span>
              </>
            )}
          </div>
          <p className="product-material">
            Chất liệu: {product.material || product.materialGroup?.name || 'Đang cập nhật'}
          </p>
          <div className="choice">
            <strong>
              Màu sắc: <span className="choice-value">{activeColor}</span>
            </strong>
            <div className="color-options">
              {colors.map(({ name, hex }) => (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  title={name}
                  aria-pressed={activeColor === name}
                  className={activeColor === name ? 'active' : ''}
                  onClick={() => {
                    setColor(name)
                    setVariant('')
                    setQuantity(1)
                    setImage(0)
                  }}
                >
                  <i style={{ background: hex ?? '#ddd' }} />
                </button>
              ))}
            </div>
          </div>
          <div className="choice">
            <div className="choice-head">
              <strong>Kích thước</strong>
              {product.sizeChart && (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => sizeGuide.current?.showModal()}
                >
                  Hướng dẫn chọn size
                </button>
              )}
            </div>
            <div className="size-options" ref={sizes}>
              {[...new Set(product.variants.map((item) => item.size))].map((size) => {
                const item = product.variants.find(
                  (item) => item.size === size && item.color === activeColor,
                )
                const unavailable = !item || !inStock(item)
                return (
                  <button
                    type="button"
                    key={size}
                    className={selected?.size === size ? 'active' : ''}
                    disabled={!!activeColor && unavailable}
                    onClick={() => {
                      if (item) setVariant(String(item.variantId))
                      setQuantity(1)
                    }}
                  >
                    {size}
                  </button>
                )
              })}
            </div>
          </div>
          <SizeSuggestion
            productId={String(product.productId)}
            onSuggested={(size) => {
              const option = product.variants.find(
                (v) =>
                  v.size === size &&
                  (!color || v.color === color) &&
                  (v.quantityOnHand ?? 0) - (v.quantityReserved ?? 0) > 0,
              )
              if (option) {
                setColor(option.color ?? '')
                setVariant(String(option.variantId))
                setQuantity(1)
              }
            }}
          />
          {selected && (
            <>
              <p>Còn {available} sản phẩm</p>
            </>
          )}
          <form
            id="buy-form"
            onSubmit={async (e) => {
              e.preventDefault()
              if (pending || !selected) return
              setPending(true)
              setNotice('')
              try {
                let subtotal: number
                if (session.user?.role === 'customer')
                  subtotal = (await httpApi.addCart(selected.variantId, quantity)).selectedSubtotal
                else {
                  addGuestItem({
                    variantId: selected.variantId,
                    quantity,
                    productId: product.productId,
                    productName: product.name,
                    size: selected.size ?? '',
                    color: selected.color ?? '',
                    price: selected.price ?? product.basePrice ?? 0,
                    imageUrl: gallery[0]?.imageUrl ?? null,
                  })
                  subtotal = readGuestCart().reduce((sum, i) => sum + i.price * i.quantity, 0)
                }
                setAdded({
                  name: product.name,
                  imageUrl: gallery[0]?.imageUrl ?? null,
                  size: selected.size ?? '',
                  color: selected.color ?? '',
                  quantity,
                  price,
                  subtotal,
                })
              } catch (error) {
                setNotice(errorText(error))
              } finally {
                setPending(false)
              }
            }}
          >
            <label>
              Số lượng
              <input
                type="number"
                min={1}
                max={Math.min(99, available)}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                required
              />
            </label>
            {session.user?.role !== 'admin' ? (
              <button
                ref={buyButton}
                className="button primary"
                disabled={pending || !selected || available < 1}
              >
                {pending ? 'Đang thêm…' : 'Thêm vào giỏ'}
              </button>
            ) : (
              <Link
                className="button primary"
                to={'/login?returnTo=' + encodeURIComponent('/products/' + productId)}
              >
                Đăng nhập để mua hàng
              </Link>
            )}
          </form>
          <Notice text={notice} />
        </section>
      </div>
      <section className="section product-info">
        <h2>Chi tiết sản phẩm</h2>
        <details open>
          <summary>Mô tả</summary>
          <p>{product.description}</p>
        </details>
        {(product.materialGroup || product.material) && (
          <details open>
            <summary>Chất liệu</summary>
            <p>
              {product.materialGroup?.name}
              {product.materialGroup && product.material ? ' · ' : ''}
              {product.material}
            </p>
          </details>
        )}
        {product.careInstructions && (
          <details>
            <summary>Hướng dẫn bảo quản</summary>
            <p>{product.careInstructions}</p>
          </details>
        )}
      </section>
      {product.sizeChart && (
        <section className="panel admin-table-wrap product-size-chart" id="size-chart">
          <h2>{product.sizeChart.name}</h2>
          <SizeChartTable chart={product.sizeChart} />
        </section>
      )}
      {product.sizeChart && (
        <dialog
          ref={sizeGuide}
          className="size-guide"
          aria-labelledby="size-guide-title"
          onClick={(e) => e.target === e.currentTarget && sizeGuide.current?.close()}
        >
          <div className="size-guide-body">
            <div className="section-head">
              <h2 id="size-guide-title">Hướng dẫn chọn size</h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Đóng"
                onClick={() => sizeGuide.current?.close()}
              >
                ×
              </button>
            </div>
            <p>
              Chọn size theo chiều cao và cân nặng; nếu nằm giữa hai size, chọn size lớn hơn để mặc
              thoải mái. Số đo cơ thể tính bằng cm.
            </p>
            <div className="admin-table-wrap">
              <SizeChartTable chart={product.sizeChart} />
            </div>
          </div>
        </dialog>
      )}
      <ProductReviews key={productId} id={String(product.productId)} />
      {!buyVisible && session.user?.role !== 'admin' && product.variants.some(inStock) && (
        <div className="mobile-buy">
          <div>
            <strong>{money(price)}</strong>
            <small>{selected ? activeColor + ', size ' + selected.size : 'Chưa chọn size'}</small>
          </div>
          {selected ? (
            <button
              type="submit"
              form="buy-form"
              className="button primary"
              disabled={pending || available < 1}
            >
              {pending ? 'Đang thêm…' : 'Thêm vào giỏ'}
            </button>
          ) : (
            <button
              type="button"
              className="button primary"
              onClick={() => {
                sizes.current?.scrollIntoView({ block: 'center' })
                sizes.current
                  ?.querySelector<HTMLButtonElement>('button:not(:disabled)')
                  ?.focus({ preventScroll: true })
              }}
            >
              Chọn size
            </button>
          )}
        </div>
      )}
      {added && (
        <AddedToCart
          item={added}
          freeShippingThreshold={policies.data?.freeShippingThreshold}
          onDismiss={() => setAdded(undefined)}
        />
      )}
    </div>
  )
}

export function ApiCartPage() {
  const guest = useGuestCart()
  const session = useApiSession()
  const resource = useApiResource<ApiCart>('/cart', true)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const update = async (variantId: number, body: { selected?: boolean; quantity?: number }) => {
    if (pending) return
    setPending(true)
    setNotice('')
    try {
      await httpApi.request(
        '/cart/items/' + variantId,
        { method: 'PATCH', body: JSON.stringify(body) },
        true,
      )
      resource.reload()
    } catch (e) {
      setNotice(errorText(e))
    } finally {
      setPending(false)
    }
  }
  if (!session.user)
    return (
      <div className="container page cart-page">
        <CartHeading />
        {guest.length === 0 ? (
          <Empty title="Giỏ hàng đang trống" to="/products" />
        ) : (
          <>
            <CartColumns />
            {guest.map((item) => (
              <CartLine
                key={item.variantId}
                productId={item.productId}
                name={item.productName}
                imageUrl={item.imageUrl}
                color={item.color}
                size={item.size}
                unitPrice={item.price}
                quantity={item.quantity}
                total={item.price * item.quantity}
                increaseDisabled={item.quantity >= 99}
                onDecrease={() =>
                  writeGuestCart(
                    guest.map((i) =>
                      i.variantId === item.variantId ? { ...i, quantity: i.quantity - 1 } : i,
                    ),
                  )
                }
                onIncrease={() =>
                  writeGuestCart(
                    guest.map((i) =>
                      i.variantId === item.variantId ? { ...i, quantity: i.quantity + 1 } : i,
                    ),
                  )
                }
                onRemove={() => writeGuestCart(guest.filter((i) => i.variantId !== item.variantId))}
              />
            ))}
            <div className="cart-checkout-summary">
              <p className="muted">Giá và tồn kho sẽ được kiểm tra lại khi đăng nhập.</p>
              <Link className="button primary" to="/login?returnTo=%2Fcart">
                Đăng nhập để xem giỏ hàng
              </Link>
            </div>
          </>
        )}
      </div>
    )
  return (
    <div className="container page cart-page">
      <CartHeading />
      <Notice text={sessionStorage.getItem('se310:cart-merge-notice') ?? ''} />
      <Notice text={resource.error ?? notice} />
      {resource.error ? (
        <button className="button outline" onClick={resource.reload}>
          Thử lại
        </button>
      ) : !resource.data ? (
        <p role="status">Đang tải giỏ hàng…</p>
      ) : !resource.data.items.length ? (
        <Empty title="Giỏ hàng trống" to="/products" />
      ) : (
        <>
          <CartColumns />
          {resource.data.items.map((item) => (
            <CartLine
              key={item.variantId}
              productId={item.productId}
              name={item.productName}
              imageUrl={item.imageUrl}
              color={item.color}
              size={item.size}
              unitPrice={item.unitPrice}
              quantity={item.quantity}
              total={item.lineTotal}
              pending={pending}
              selected={item.selected}
              increaseDisabled={item.quantity >= item.availableQuantity}
              onSelect={(selected) => void update(item.variantId, { selected })}
              onDecrease={() => void update(item.variantId, { quantity: item.quantity - 1 })}
              onIncrease={() => void update(item.variantId, { quantity: item.quantity + 1 })}
              onRemove={async () => {
                if (pending) return
                setPending(true)
                setNotice('')
                try {
                  await httpApi.removeCart(item.variantId)
                  resource.reload()
                } catch (e) {
                  setNotice(errorText(e))
                } finally {
                  setPending(false)
                }
              }}
            >
              {item.priceChanged && <p role="status">Giá đã thay đổi kể từ lúc thêm vào giỏ.</p>}
              {!item.isPurchasable && (
                <p role="alert">Sản phẩm không khả dụng hoặc vượt tồn kho.</p>
              )}
            </CartLine>
          ))}
          <div className="cart-checkout-summary">
            <p>Đã chọn {resource.data.selectedQuantity} sản phẩm</p>
            <p className="cart-checkout-total">
              Tổng thanh toán <strong>{money(resource.data.selectedSubtotal)}</strong>
            </p>
            <Link className="button primary" to="/checkout">
              Thanh toán
            </Link>
          </div>
        </>
      )}
    </div>
  )
}

function SizeSuggestion({
  productId,
  onSuggested,
}: {
  productId: string
  onSuggested: (size: string) => void
}) {
  const [result, setResult] = useState<{
      suggestedSize: string | null
      matchType: string
      inStock: boolean
    }>(),
    [pending, setPending] = useState(false),
    [error, setError] = useState('')
  return (
    <details className="panel">
      <summary>Gợi ý kích thước theo chiều cao/cân nặng</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (pending) return
          const f = new FormData(e.currentTarget)
          setPending(true)
          setError('')
          setResult(undefined)
          try {
            const suggestion = await httpApi.request<{
              suggestedSize: string | null
              matchType: string
              inStock: boolean
            }>(
              '/products/' +
                encodeURIComponent(productId) +
                '/size-suggestion?' +
                new URLSearchParams({
                  heightCm: String(f.get('heightCm')),
                  weightKg: String(f.get('weightKg')),
                }),
            )
            setResult(suggestion)
            if (suggestion.suggestedSize && suggestion.inStock)
              onSuggested(suggestion.suggestedSize)
          } catch (e) {
            setError(errorText(e))
          } finally {
            setPending(false)
          }
        }}
      >
        <label>
          Chiều cao (cm)
          <input type="number" name="heightCm" min={80} max={250} required />
        </label>
        <label>
          Cân nặng (kg)
          <input type="number" name="weightKg" min={20} max={300} required />
        </label>
        <button className="button outline" disabled={pending}>
          Gợi ý size
        </button>
      </form>
      <Notice text={error} />
      {result &&
        (result.suggestedSize ? (
          <p>
            Size tham khảo: <strong>{result.suggestedSize}</strong> ·{' '}
            {result.matchType === 'exact' ? 'Phù hợp số đo' : 'Gần nhất với số đo'} ·{' '}
            {result.inStock ? 'Còn hàng' : 'Hết hàng'}
          </p>
        ) : (
          <p>Chưa có dữ liệu gợi ý. Vui lòng xem bảng số đo bên dưới.</p>
        ))}
    </details>
  )
}

function SizeChartTable({ chart }: { chart: NonNullable<ProductDetail['sizeChart']> }) {
  // Tops are measured at the chest, bottoms at the waist and hip: only show columns with data.
  const measures = (
    [
      ['chestCm', 'Ngực (cm)'],
      ['waistCm', 'Eo (cm)'],
      ['hipCm', 'Hông (cm)'],
    ] as const
  ).filter(([key]) => chart.items.some((item) => item[key] != null))
  const range = (min?: number | null, max?: number | null) =>
    min == null && max == null ? '—' : (min ?? '…') + ' – ' + (max ?? '…')
  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th>Size</th>
          <th>Chiều cao (cm)</th>
          <th>Cân nặng (kg)</th>
          {measures.map(([key, label]) => (
            <th key={key}>{label}</th>
          ))}
          <th>Ghi chú</th>
        </tr>
      </thead>
      <tbody>
        {chart.items.map((item, index) => (
          <tr key={index}>
            <td>{item.sizeLabel}</td>
            <td>{range(item.heightMinCm, item.heightMaxCm)}</td>
            <td>{range(item.weightMinKg, item.weightMaxKg)}</td>
            {measures.map(([key]) => (
              <td key={key}>{item[key] ?? '—'}</td>
            ))}
            <td>{item.notes || '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
