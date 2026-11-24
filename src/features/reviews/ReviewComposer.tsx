import { useState } from 'react'
import { StarPicker } from '../../components/RatingStars'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'

export function ReviewComposer({
  displayName,
  onSave,
  onCancel,
  onBusy,
}: {
  displayName: string
  onSave: (rating: number, comment: string) => Promise<void> | void
  onCancel: () => void
  onBusy?: (busy: boolean) => void
}) {
  const [rating, setRating] = useState(5),
    [comment, setComment] = useState(''),
    [pending, setPending] = useState(false),
    [error, setError] = useState('')
  return (
    <form
      className="review-composer"
      onSubmit={async (event) => {
        event.preventDefault()
        if (pending) return
        if (comment.trim().length < 10) {
          setError('Vui lòng viết ít nhất 10 ký tự để chia sẻ trải nghiệm của bạn.')
          return
        }
        setPending(true)
        onBusy?.(true)
        setError('')
        try {
          await onSave(rating, comment.trim())
        } catch (e) {
          setError(errorText(e))
        } finally {
          setPending(false)
          onBusy?.(false)
        }
      }}
    >
      <h3>Viết đánh giá</h3>
      <StarPicker value={rating} onChange={setRating} disabled={pending} />
      <label className="review-comment-label">
        Nội dung đánh giá *
        <textarea
          name="comment"
          placeholder="Chia sẻ cảm nhận về chất vải, phom dáng và trải nghiệm sử dụng…"
          required
          minLength={10}
          maxLength={500}
          value={comment}
          disabled={pending}
          onChange={(event) => setComment(event.target.value)}
        />
      </label>
      <div className="review-comment-help">
        <span>Từ 10 đến 500 ký tự</span>
        <span>{comment.length}/500</span>
      </div>
      <label className="review-name-label">
        Tên hiển thị
        <input value={displayName} readOnly />
      </label>
      <p className="review-privacy-note">
        Tên trong hồ sơ và nội dung đánh giá của bạn sẽ được hiển thị công khai. Vui lòng không chia
        sẻ số điện thoại, địa chỉ hoặc thông tin riêng tư trong nhận xét.
      </p>
      <Notice text={error} />
      <div className="review-form-actions">
        <button type="button" className="button outline" disabled={pending} onClick={onCancel}>
          Hủy đánh giá
        </button>
        <button className="button primary" disabled={pending}>
          {pending ? 'Đang gửi…' : 'Gửi đánh giá'}
        </button>
      </div>
    </form>
  )
}
