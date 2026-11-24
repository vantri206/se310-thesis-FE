import { useId } from 'react'
export function MoneyInput({
  name,
  value,
  onChange,
  required,
  disabled,
  placeholder,
  min,
  max,
  ariaLabel,
}: {
  name: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  disabled?: boolean
  placeholder?: string
  min?: number
  max?: number
  ariaLabel?: string
}) {
  const id = useId()
  const digits = value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '')
  const amount = Number(digits)
  const error =
    digits &&
    (!Number.isSafeInteger(amount) ||
      (min !== undefined && amount < min) ||
      (max !== undefined && amount > max))
      ? !Number.isSafeInteger(amount)
        ? 'Số tiền vượt giới hạn cho phép.'
        : min !== undefined && amount < min
          ? 'Số tiền tối thiểu là ' + min.toLocaleString('vi-VN') + ' ₫.'
          : 'Số tiền tối đa là ' + max!.toLocaleString('vi-VN') + ' ₫.'
      : ''
  return (
    <span className="money-input">
      <input
        id={id}
        ref={(input) => input?.setCustomValidity(error)}
        aria-label={ariaLabel}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? id + '-error' : undefined}
        type="text"
        inputMode="numeric"
        value={digits ? new Intl.NumberFormat('vi-VN').format(Number(digits)) : ''}
        onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, ''))}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
      />
      <span aria-hidden="true">₫</span>
      <input type="hidden" name={name} value={digits} disabled={disabled} />
      {error && (
        <small id={id + '-error'} className="money-input-error">
          {error}
        </small>
      )}
    </span>
  )
}
