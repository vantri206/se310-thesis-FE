/** Grey placeholders with the size of real product cards, so the page does not jump when they load. */
export function ProductSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="product-grid" role="status">
      <span className="sr-only">Đang tải sản phẩm…</span>
      {Array.from({ length: count }, (_, index) => (
        <div className="skeleton-card" key={index} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      ))}
    </div>
  )
}
