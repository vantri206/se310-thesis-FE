import type { InputHTMLAttributes } from 'react'
import { ImagePlus, LoaderCircle } from 'lucide-react'
import './upload.css'

/**
 * Drop-or-click image picker. The real file input covers the whole card with zero opacity,
 * so clicking, dropping files and keyboard focus all keep their native behaviour.
 */
export function UploadZone({
  title,
  hint,
  busy = false,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { title: string; hint: string; busy?: boolean }) {
  return (
    <label className={'upload-zone' + (input.disabled || busy ? ' disabled' : '')}>
      <span className="upload-zone-icon" aria-hidden="true">
        {busy ? <LoaderCircle className="spin" /> : <ImagePlus />}
      </span>
      <strong>{busy ? 'Đang tải ảnh…' : title}</strong>
      <small>{hint}</small>
      <span className="upload-zone-action" aria-hidden="true">
        Chọn ảnh từ máy
      </span>
      <input {...input} type="file" aria-label={title} />
    </label>
  )
}
