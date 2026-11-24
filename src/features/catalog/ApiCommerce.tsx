import { ProductReviews } from '../reviews/ProductReviews'
export { ApiMyReviews } from '../reviews/ApiMyReviews'
import { CartColumns, CartHeading, CartLine } from '../../components/CartProductInfo'
import { Breadcrumb } from '../../components/Breadcrumb'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { httpApi, type ProductDetail, type ApiCart } from '../../api'
import { useApiSession } from '../../useApiSession'
import { useApiResource } from '../../useApiResource'
import { Empty, Notice } from '../../components/feedback'
import { money } from '../../domain'
import { errorText } from '../../lib/errorText'
import { addGuestItem, useGuestCart, writeGuestCart } from '../../guestCart'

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
  const [variant, setVariant] = useState('')
  const [color, setColor] = useState('')
  const [image, setImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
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
  return (
    <div className="container page">
      <Breadcrumb title={product.name} />
      <div className="product-detail">
        <div className="gallery">
          <div className="gallery-main">
            {product.images[image]?.imageUrl ? (
              <img
                src={product.images[image].imageUrl!}
                srcSet={
                  product.images[image].srcset
                    ? Object.entries(product.images[image].srcset!)
                        .map(([key, url]) => url + ' ' + key.slice(1) + 'w')
                        .join(', ')
                    : undefined
                }
                sizes="(max-width: 760px) 100vw, 55vw"
                style={{
                  objectPosition: `${(product.images[image].focalX ?? 0.5) * 100}% ${(product.images[image].focalY ?? 0.5) * 100}%`,
                }}
                alt={product.images[image].altText ?? product.name}
              />
            ) : (
              <div className="empty">Chưa có ảnh sản phẩm</div>
            )}
          </div>
          <div className="gallery-thumbs">
            {product.images.map((item, index) => (
              <button
                key={index}
                type="button"
                className={image === index ? 'active' : ''}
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
            <h2>{money(selected?.price ?? product.basePrice ?? 0)}</h2>
          </div>
          <p className="product-material">
            Chất liệu: {product.material || product.materialGroup?.name || 'Đang cập nhật'}
          </p>
          <div className="choice">
            <strong>Màu sắc {color}</strong>
            <div className="color-options">
              {[
                ...new Map(product.variants.map((item) => [item.color, item.hexCode])).entries(),
              ].map(([name, hex]) => (
                <button
                  key={name}
                  aria-label={name ?? ''}
                  title={name ?? ''}
                  className={color === name ? 'active' : ''}
                  onClick={() => {
                    setColor(name ?? '')
                    setVariant('')
                    setQuantity(1)
                    const colorId = product.variants.find((v) => v.color === name)?.colorId
                    const colorImage = product.images.findIndex(
                      (i) => colorId != null && i.colorId === colorId,
                    )
                    setImage(colorImage >= 0 ? colorImage : 0)
                  }}
                >
                  <i style={{ background: hex ?? '#ddd' }} />
                </button>
              ))}
            </div>
          </div>
          <div className="choice">
            <strong>Kích thước</strong>
            <div className="size-options">
              {[...new Set(product.variants.map((item) => item.size))].map((size) => {
                const item = product.variants.find(
                  (item) => item.size === size && item.color === color,
                )
                const unavailable =
                  !item || (item.quantityOnHand ?? 0) - (item.quantityReserved ?? 0) <= 0
                return (
                  <button
                    type="button"
                    key={size}
                    className={selected?.size === size ? 'active' : ''}
                    disabled={!!color && unavailable}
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
            onSubmit={async (e) => {
              e.preventDefault()
              if (pending || !selected) return
              setPending(true)
              setNotice('')
              try {
                if (session.user?.role === 'customer')
                  await httpApi.addCart(selected.variantId, quantity)
                else
                  addGuestItem({
                    variantId: selected.variantId,
                    quantity,
                    productId: product.productId,
                    productName: product.name,
                    size: selected.size ?? '',
                    color: selected.color ?? '',
                    price: selected.price ?? product.basePrice ?? 0,
                    imageUrl: product.images[0]?.imageUrl ?? null,
                  })
                setNotice('Đã thêm vào giỏ hàng.')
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
              <button className="button primary" disabled={pending || !selected || available < 1}>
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
      <section className="section">
        <h2>Chi tiết sản phẩm</h2>
        <p>{product.description}</p>
        {product.careInstructions && (
          <>
            <h3>Hướng dẫn bảo quản</h3>
            <p>{product.careInstructions}</p>
          </>
        )}
      </section>
      {product.sizeChart && (
        <section className="panel admin-table-wrap product-size-chart">
          <h2>{product.sizeChart.name}</h2>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Size</th>
                <th>Ngực (cm)</th>
                <th>Eo (cm)</th>
                <th>Hông (cm)</th>
                <th>Chiều cao (cm)</th>
                <th>Cân nặng (kg)</th>
                <th>Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {product.sizeChart.items.map((item, index) => (
                <tr key={index}>
                  <td>{item.sizeLabel}</td>
                  <td>{item.chestCm ?? '—'}</td>
                  <td>{item.waistCm ?? '—'}</td>
                  <td>{item.hipCm ?? '—'}</td>
                  <td>
                    {item.heightMinCm == null && item.heightMaxCm == null
                      ? '—'
                      : (item.heightMinCm ?? '…') + ' – ' + (item.heightMaxCm ?? '…')}
                  </td>
                  <td>
                    {item.weightMinKg == null && item.weightMaxKg == null
                      ? '—'
                      : (item.weightMinKg ?? '…') + ' – ' + (item.weightMaxKg ?? '…')}
                  </td>
                  <td>{item.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <ProductReviews key={productId} id={String(product.productId)} />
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
