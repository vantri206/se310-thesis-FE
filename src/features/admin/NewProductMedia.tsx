import { useState } from 'react'
import { adminUpload } from '../../adminApi'
import type { ProductImage } from '../../adminTypes'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'
export function NewProductMedia({
  images,
  onChange,
  onBusy,
}: {
  images: ProductImage[]
  onChange: (images: ProductImage[]) => void
  onBusy: (busy: boolean) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])
  return (
    <section className="panel admin-product-media">
      <h2>Ảnh sản phẩm</h2>
      <p>JPEG, PNG hoặc WebP, tối đa 20 MB, tối thiểu 900 × 1200 px.</p>
      <label className="admin-upload-zone">
        <strong>{busy ? 'Đang tải ảnh…' : 'Chọn ảnh sản phẩm'}</strong>
        <span>Chọn nhiều ảnh cùng lúc. Ảnh đầu tiên sẽ là ảnh chính.</span>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={async (event) => {
            const input = event.currentTarget,
              files = Array.from(input.files ?? [])
            if (!files.length) return
            setBusy(true)
            onBusy(true)
            setError('')
            const next = [...images],
              notes: string[] = [],
              errors: string[] = []
            for (const file of files) {
              try {
                if (file.size > 20 * 1024 * 1024) throw Error('Ảnh vượt 20 MB.')
                const upload = await adminUpload(file)
                next.push({
                  url: upload.url,
                  mediaId: upload.mediaId,
                  altText: file.name,
                  colorId: null,
                  sortOrder: next.length,
                  isPrimary: next.length === 0,
                })
                notes.push(...(upload.warnings ?? []))
              } catch (e) {
                errors.push(file.name + ': ' + errorText(e))
              }
            }
            onChange(next)
            setWarnings(notes)
            setError(errors.join('\n'))
            input.value = ''
            setBusy(false)
            onBusy(false)
          }}
        />
      </label>
      <Notice text={error} />
      {busy && <p role="status">Đang tải ảnh…</p>}
      {warnings.map((warning, index) => (
        <p key={index}>{warning}</p>
      ))}
      <div className="admin-editor-images">
        {images.map((image, index) => (
          <div key={image.url}>
            <img src={image.url} alt={image.altText} />
            <label>
              Mô tả ảnh
              <input
                disabled={busy}
                value={image.altText}
                onChange={(e) =>
                  onChange(
                    images.map((row, i) =>
                      i === index ? { ...row, altText: e.target.value } : row,
                    ),
                  )
                }
              />
            </label>
            <div className="button-row">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onChange(images.map((row, i) => ({ ...row, isPrimary: i === index })))
                }
              >
                {image.isPrimary ? 'Ảnh chính' : 'Đặt ảnh chính'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const remaining = images.filter((_, i) => i !== index)
                  onChange(
                    remaining.some((row) => row.isPrimary)
                      ? remaining
                      : remaining.map((row, i) => ({ ...row, isPrimary: i === 0 })),
                  )
                }}
              >
                Bỏ ảnh
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
