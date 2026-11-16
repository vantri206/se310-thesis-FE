import { Link } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'

export const Notice = ({ text }: { text: string }) =>
  text ? (
    <div className="notice" role="alert">
      {text}
    </div>
  ) : null

export const Empty = ({ title, to, cta }: { title: string; to?: string; cta?: string }) => (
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

export const Status = ({ value, label }: { value: string; label: string }) => (
  <span className={`status status-${value}`}>{label}</span>
)
