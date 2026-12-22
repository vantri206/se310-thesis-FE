import { httpApi, isBackofficeRole, type ProductDetail } from '../../api'
import { addGuestItem } from '../../guestCart'
import type { StoreProduct } from './useStoreProducts'

type Variant = ProductDetail['variants'][number]

const detailCache = new Map<number, Promise<ProductDetail>>()

// Fetch and cache ProductDetail per productId so hover quick-add and outfit bundles share results.
export function fetchProductDetail(productId: number): Promise<ProductDetail> {
  const existing = detailCache.get(productId)
  if (existing) return existing
  const pending = httpApi.product(String(productId)).catch((error) => {
    detailCache.delete(productId)
    throw error
  })
  detailCache.set(productId, pending)
  return pending
}

export function isVariantInStock(variant: Variant): boolean {
  const active = !variant.status || variant.status === 'active'
  return active && (variant.quantityOnHand ?? 0) - (variant.quantityReserved ?? 0) > 0
}

// Pick the first active in-stock variant (preferring a matching color when provided).
export function pickAvailableVariant(detail: ProductDetail, preferredColor?: string): Variant | undefined {
  if (preferredColor) {
    const byColor = detail.variants.find(
      (variant) => variant.color === preferredColor && isVariantInStock(variant),
    )
    if (byColor) return byColor
  }
  return detail.variants.find(isVariantInStock)
}

export function resolveVariantImage(
  detail: ProductDetail,
  variant: Variant,
  fallbackUrl: string | null,
): string | null {
  const colorMatch =
    variant.colorId != null
      ? detail.images.find((image) => image.colorId === variant.colorId && image.imageUrl)
      : undefined
  return colorMatch?.imageUrl ?? detail.images[0]?.imageUrl ?? fallbackUrl
}

export type QuickAddResult = 'added' | 'login_required'

export async function addVariantToCart(params: {
  product: Pick<StoreProduct, 'productId' | 'name' | 'image'>
  detail: ProductDetail
  variant: Variant
  userRole?: string | null
  quantity?: number
}): Promise<QuickAddResult> {
  const { product, detail, variant, userRole, quantity = 1 } = params
  if (isBackofficeRole(userRole)) return 'login_required'

  if (userRole === 'customer') {
    await httpApi.addCart(variant.variantId, quantity)
    return 'added'
  }

  addGuestItem({
    variantId: variant.variantId,
    quantity,
    productId: product.productId,
    productName: product.name,
    size: variant.size ?? '',
    color: variant.color ?? '',
    price: variant.price ?? detail.basePrice ?? 0,
    imageUrl: resolveVariantImage(detail, variant, product.image?.imageUrl ?? null),
  })
  return 'added'
}
