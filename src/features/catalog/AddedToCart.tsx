import { Link } from 'react-router-dom'
import { Modal } from '../../components/Modal'
import { money } from '../../domain'

export type AddedItem = {
  name: string
  imageUrl: string | null
  size: string
  color: string
  quantity: number
  price: number
  /** Value of the whole cart after adding, used for the free-shipping progress. */
  subtotal: number
}

export function AddedToCart({
  item,
  freeShippingThreshold,
  onDismiss,
}: {
  item: AddedItem
  freeShippingThreshold?: number
  onDismiss: () => void
}) {
  const missing = freeShippingThreshold ? Math.max(0, freeShippingThreshold - item.subtotal) : null
  return (
    <Modal title="Đã thêm vào giỏ" className="added-modal" onDismiss={onDismiss}>
      <div className="added-item">
        {item.imageUrl && <img src={item.imageUrl} alt="" />}
        <div>
          <strong>{item.name}</strong>
          <p>
            {[item.color, 'Size ' + item.size, 'SL ' + item.quantity].filter(Boolean).join(', ')}
          </p>
          <b>{money(item.price * item.quantity)}</b>
        </div>
      </div>
      {missing !== null && (
        <div className="ship-progress">
          <p>
            {missing > 0 ? (
              <>
                Mua thêm <strong>{money(missing)}</strong> để được miễn phí vận chuyển
              </>
            ) : (
              'Đơn này đã được miễn phí vận chuyển'
            )}
          </p>
          <progress
            max={freeShippingThreshold}
            value={Math.min(item.subtotal, freeShippingThreshold!)}
            aria-label="Tiến độ miễn phí vận chuyển"
          />
        </div>
      )}
      <div className="added-actions">
        <Link className="button primary" to="/cart">
          Xem giỏ hàng
        </Link>
        <button type="button" className="button outline" onClick={onDismiss}>
          Mua tiếp
        </button>
      </div>
    </Modal>
  )
}
