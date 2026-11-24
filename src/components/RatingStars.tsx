import { useState } from 'react'
import { Star } from 'lucide-react'
import './reviews.css'

export function RatingStars({ value, large = false }: { value: number; large?: boolean }) {
  return (
    <span
      className={'rating-stars' + (large ? ' large' : '')}
      role="img"
      aria-label={value.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' trên 5 sao'}
    >
      <span aria-hidden="true">☆☆☆☆☆</span>
      <span
        className="rating-stars-fill"
        style={{ width: (Math.max(0, Math.min(5, value)) / 5) * 100 + '%' }}
        aria-hidden="true"
      >
        ★★★★★
      </span>
    </span>
  )
}
export function StarPicker({
  value,
  onChange,
  disabled,
}: {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
}) {
  const [hover, setHover] = useState(0)
  return (
    <fieldset className="review-star-picker" disabled={disabled}>
      <legend>
        Đánh giá của bạn <span aria-hidden="true">*</span>
      </legend>
      <div onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <label key={star} onMouseEnter={() => setHover(star)}>
            <input
              type="radio"
              name="rating"
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              required
              aria-label={star + ' sao'}
            />
            <Star
              size={30}
              strokeWidth={1.6}
              fill={star <= (hover || value) ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </label>
        ))}
      </div>
      <small>
        {
          ['', 'Rất không hài lòng', 'Chưa hài lòng', 'Bình thường', 'Hài lòng', 'Rất hài lòng'][
            hover || value
          ]
        }
      </small>
    </fieldset>
  )
}
