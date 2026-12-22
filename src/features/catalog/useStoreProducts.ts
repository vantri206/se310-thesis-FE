import { useApiResource } from '../../useApiResource'
import type { ApiPage } from '../../customerTypes'
import type { ListingProduct } from './ListingCard'

export type StoreProduct = ListingProduct & {
  categoryId: number
  occasions?: { id: number; name: string; slug: string }[]
}
const size = 48
const path = (page: number) => `/products?sort=newest&pageSize=${size}&page=${page}`

/**
 * The newest products of the shop (up to three pages), newest first. The listing API cannot filter
 * by discount or return best picks yet, so the home and sale pages choose from this list.
 */
export function useStoreProducts() {
  const first = useApiResource<ApiPage<StoreProduct>>(path(1))
  const total = first.data?.totalCount ?? 0
  const second = useApiResource<ApiPage<StoreProduct>>(path(2), false, total > size)
  const third = useApiResource<ApiPage<StoreProduct>>(path(3), false, total > size * 2)
  const pages = [first, second, third].slice(0, Math.min(3, Math.max(1, Math.ceil(total / size))))
  const error = pages.find((page) => page.error)?.error
  const ready = pages.every((page) => page.data)
  return {
    products: ready ? pages.flatMap((page) => page.data!.items) : undefined,
    error,
    reload: () => pages.forEach((page) => page.reload()),
  }
}

/** Same order, with sold-out products moved to the end. */
export const inStockFirst = (products: StoreProduct[]) => [
  ...products.filter((product) => product.inStock),
  ...products.filter((product) => !product.inStock),
]

/** Products that really cost less than before, biggest saving first and sold out last. */
export const onSale = (products: StoreProduct[]) =>
  inStockFirst(
    products
      .filter((product) => (product.discountPercent ?? 0) > 0)
      .sort((a, b) => b.discountPercent! - a.discountPercent!),
  )
