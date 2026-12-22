import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Package, RotateCcw } from 'lucide-react'
import { money } from '../domain'
import { label } from '../lib/labels'
import './customer.css'

export function ProductThumbnail({ src, name }: { src?: string | null; name: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="customer-product-image">
      {src && !failed ? (
        <img src={src} alt={name} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <Package aria-label="Chưa có ảnh sản phẩm" size={26} />
      )}
    </div>
  )
}
export type ProductSnapshotData = {
  productId?: number | string | null
  productName?: string | null
  imageUrl?: string | null
  size?: string | null
  color?: string | null
  sku?: string | null
  quantity?: number
  unitPrice?: number | null
  lineTotal?: number | null
  discountAmount?: number | null
}
export function ProductSnapshot({
  item,
  children,
}: {
  item: ProductSnapshotData
  children?: ReactNode
}) {
  const name = item.productName || 'Sản phẩm trong đơn'
  return (
    <div className="customer-product-row">
      <ProductThumbnail key={item.imageUrl} src={item.imageUrl} name={name} />
      <div className="customer-product-copy">
        {item.productId ? (
          <Link to={'/products/' + item.productId} className="customer-product-name">
            {name}
          </Link>
        ) : (
          <strong className="customer-product-name">{name}</strong>
        )}
        {(item.size || item.color) && (
          <p className="customer-product-variant">
            Phân loại: {[item.size && 'Size ' + item.size, item.color].filter(Boolean).join(' · ')}
          </p>
        )}
        {item.sku && <small>SKU: {item.sku}</small>}
        {item.quantity !== undefined && (
          <p className="customer-product-quantity">
            ×{item.quantity}
            {item.unitPrice != null && <span> · Đơn giá {money(item.unitPrice)}</span>}
          </p>
        )}
        {(item.discountAmount ?? 0) > 0 && (
          <small className="customer-product-discount">
            Đã giảm -{money(item.discountAmount!)}
          </small>
        )}
        {children}
      </div>
      {item.lineTotal != null && (
        <strong className="customer-product-amount">{money(item.lineTotal)}</strong>
      )}
    </div>
  )
}
export function CustomerStatus({ value }: { value: string }) {
  return (
    <span className="customer-status" data-status={value}>
      {label(value)}
    </span>
  )
}
export function CustomerResource({
  loading,
  error,
  reload,
}: {
  loading: boolean
  error?: string
  reload: () => void
}) {
  if (error)
    return (
      <div className="customer-load-error" role="alert">
        <strong>Chưa tải được dữ liệu</strong>
        <p>{error}</p>
        <button className="button outline" onClick={reload}>
          <RotateCcw size={15} />
          Thử lại
        </button>
      </div>
    )
  return loading ? (
    <div className="customer-loading" role="status">
      <span />
      Đang tải dữ liệu…
    </div>
  ) : null
}
export function CustomerPager({
  page,
  total,
  pageSize,
  onChange,
}: {
  page: number
  total: number
  pageSize: number
  onChange: (page: number) => void
}) {
  return (
    <nav className="customer-pager" aria-label="Phân trang">
      <span>
        {total.toLocaleString('vi-VN')} kết quả · Trang {page}/
        {Math.max(1, Math.ceil(total / pageSize))}
      </span>
      <div>
        <button className="button outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Trang trước
        </button>
        <button
          className="button outline"
          disabled={page * pageSize >= total}
          onClick={() => onChange(page + 1)}
        >
          Trang sau
        </button>
      </div>
    </nav>
  )
}
