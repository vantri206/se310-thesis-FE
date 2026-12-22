import { MoneyInput } from '../../components/MoneyInput'
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AdminFeedbackContext, PendingContext } from './adminContext'
import { Modal } from '../../components/Modal'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'
import { label, options } from '../../lib/labels'
import type { ApiPage } from '../../customerTypes'

export function AdminModal({ children, onDismiss, ...props }: Parameters<typeof Modal>[0]) {
  const [pending, setPending] = useState(false)
  return (
    <PendingContext.Provider value={setPending}>
      <Modal
        {...props}
        onDismiss={() => {
          if (!pending) onDismiss()
        }}
      >
        {children}
        {pending && (
          <p role="status" className="admin-form-help">
            Đang xử lý, vui lòng chờ trước khi đóng.
          </p>
        )}
      </Modal>
    </PendingContext.Provider>
  )
}

export function ResourceState({
  error,
  loading,
  reload,
}: {
  error?: string
  loading: boolean
  reload: () => void
}) {
  return (
    <>
      {loading && (
        <div className="admin-loading" role="status">
          <span className="admin-spinner" aria-hidden="true" />
          Đang tải dữ liệu…
          <div className="admin-skeleton" aria-hidden="true" />
        </div>
      )}
      {error && (
        <>
          <Notice text={error} />
          <button className="button outline" onClick={reload}>
            Thử lại
          </button>
        </>
      )}
    </>
  )
}
export type Field = {
  name: string
  label: string
  type?: 'text' | 'number' | 'email' | 'password' | 'date' | 'datetime-local' | 'textarea'
  required?: boolean
  min?: number
  max?: number
  step?: string
  options?: { value: string | number; label: string; hexCode?: string }[]
  disabled?: boolean
  placeholder?: string
  helper?: string
}
export function Fields({
  fields,
  values,
  onChange,
}: {
  fields: Field[]
  values: Record<string, string>
  onChange: (name: string, value: string) => void
}) {
  return (
    <div className="form-grid">
      {fields.map((field) => (
        <label
          key={field.name}
          className={field.type === 'textarea' ? 'admin-field-wide' : undefined}
        >
          {field.label}
          {field.required ? ' *' : ''}
          {field.options ? (
            <select
              name={field.name}
              disabled={field.disabled}
              required={field.required}
              value={values[field.name] ?? ''}
              onChange={(e) => onChange(field.name, e.target.value)}
            >
              {field.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : field.type === 'number' &&
            (/price|cost|amount|spent/i.test(field.name) ||
              (field.name === 'discountValue' && values.discountType === 'fixed')) ? (
            <MoneyInput
              name={field.name}
              min={field.min}
              max={field.max}
              value={values[field.name] ?? ''}
              required={field.required}
              disabled={field.disabled}
              placeholder={field.placeholder}
              onChange={(value) => onChange(field.name, value)}
            />
          ) : field.type === 'textarea' ? (
            <textarea
              placeholder={field.placeholder}
              name={field.name}
              disabled={field.disabled}
              required={field.required}
              minLength={field.min}
              maxLength={field.max}
              value={values[field.name] ?? ''}
              onChange={(e) => onChange(field.name, e.target.value)}
            />
          ) : (
            <input
              placeholder={field.placeholder}
              name={field.name}
              disabled={field.disabled}
              type={field.type ?? 'text'}
              required={field.required}
              min={field.type === 'number' ? field.min : undefined}
              max={field.type === 'number' ? field.max : undefined}
              minLength={field.type !== 'number' ? field.min : undefined}
              maxLength={field.type !== 'number' ? field.max : undefined}
              step={field.step}
              onInput={
                field.type === 'datetime-local' || field.type === 'date'
                  ? (e) => onChange(field.name, e.currentTarget.value)
                  : undefined
              }
              value={values[field.name] ?? ''}
              onChange={(e) => onChange(field.name, e.target.value)}
            />
          )}
          {field.options?.some((option) => option.hexCode) && (
            <span className="admin-color-options">
              {field.options
                .filter((option) => option.hexCode)
                .map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-label={option.label}
                    aria-pressed={values[field.name] === String(option.value)}
                    disabled={field.disabled}
                    title={option.label}
                    style={{ background: option.hexCode }}
                    onClick={() => onChange(field.name, String(option.value))}
                  />
                ))}
            </span>
          )}
          {field.name === 'hexCode' && (
            <input
              type="color"
              aria-label="Chọn màu trực quan"
              value={
                /^#[0-9a-f]{6}$/i.test(values[field.name] ?? '') ? values[field.name] : '#000000'
              }
              onChange={(event) => onChange(field.name, event.target.value)}
            />
          )}
          {field.helper && <small>{field.helper}</small>}
        </label>
      ))}
    </div>
  )
}

export function AdminForm({
  fields,
  initial = {},
  onSave,
  submit = 'Lưu',
  children,
  onDirtyChange,
  onPendingChange,
}: {
  fields: Field[] | ((values: Record<string, string>) => Field[])
  initial?: Record<string, string>
  onSave: (values: Record<string, string>) => Promise<void>
  submit?: string
  onDirtyChange?: (dirty: boolean) => void
  onPendingChange?: (pending: boolean) => void
  children?: ReactNode | ((values: Record<string, string>) => ReactNode)
}) {
  const [values, setValues] = useState(initial)
  const [pending, setPending] = useState(false)
  const saving = useRef(false)
  const [success, setSuccess] = useState('')
  const setModalPending = useContext(PendingContext)
  const notify = useContext(AdminFeedbackContext)
  const visibleFields = typeof fields === 'function' ? fields(values) : fields
  const [error, setError] = useState('')
  return (
    <form
      className="panel admin-edit-form"
      onInputCapture={(event) => {
        const input = event.target
        if (input instanceof HTMLInputElement && input.type === 'number') {
          const normalized = input.value.replace(/^(-?)0+(?=\d)/, '$1')
          if (normalized !== input.value) {
            // Use the native setter so React still receives the changed value.
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
              input,
              normalized,
            )
          }
        }
      }}
      onChangeCapture={() => onDirtyChange?.(true)}
      onSubmit={async (e) => {
        e.preventDefault()
        if (saving.current) return
        saving.current = true
        setModalPending(true)
        onPendingChange?.(true)
        setSuccess('')
        setPending(true)
        setError('')
        try {
          await onSave({
            ...values,
            ...Object.fromEntries(new FormData(e.currentTarget).entries()),
          } as Record<string, string>)
          setSuccess('Đã lưu thay đổi.')
          notify('Đã lưu thay đổi thành công.')
        } catch (error) {
          setError(errorText(error))
        } finally {
          saving.current = false
          setModalPending(false)
          onPendingChange?.(false)
          setPending(false)
        }
      }}
    >
      {visibleFields.some((field) => field.required) && (
        <p className="admin-form-help">Các trường có dấu * là bắt buộc.</p>
      )}
      <fieldset disabled={pending} className="admin-fieldset">
        <Fields
          fields={visibleFields}
          values={values}
          onChange={(name, value) => setValues({ ...values, [name]: value })}
        />
        {typeof children === 'function' ? children(values) : children}
      </fieldset>
      <Notice text={error} />
      {success && (
        <p className="admin-success" role="status">
          {success}
        </p>
      )}
      <button className="button primary" disabled={pending}>
        {pending ? 'Đang lưu…' : submit}
      </button>
    </form>
  )
}
const numericColumn = (name: string) =>
  /^(Giá|Tổng|Đã chi|Doanh thu|Hoàn tiền|Số lượng|Đơn giá|Thành tiền|Khả dụng|Ngưỡng|Có trong kho|Đã giữ|Số size|Ngày chờ|Dự kiến hoàn|Đã giao$|Thay đổi|Tồn sau)/.test(
    name,
  )

const filterLabel = (key: string, value: string) => {
  const titles: Record<string, string> = {
    q: 'Tìm',
    status: 'Trạng thái',
    paymentStatus: 'Thanh toán',
    from: 'Từ ngày',
    to: 'Đến ngày',
    rating: 'Số sao',
    trigger: 'Cách phát',
    groupBy: 'Nhóm theo',
    role: 'Vai trò',
  }
  if (key === 'lowStock') return 'Chỉ tồn thấp'
  return (
    (titles[key] ?? key) +
    ': ' +
    (value === 'day' ? 'Ngày' : value === 'week' ? 'Tuần' : label(value))
  )
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
}: {
  rows: T[]
  columns: { label: string; render: (row: T) => ReactNode }[]
  rowKey: (row: T) => string | number
}) {
  return (
    <div
      className="admin-table-wrap"
      role="region"
      aria-label="Bảng dữ liệu, cuộn ngang để xem thêm"
      tabIndex={0}
    >
      <table className="admin-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                scope="col"
                key={column.label}
                className={numericColumn(column.label) ? 'admin-number' : undefined}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((column) => (
                <td
                  key={column.label}
                  className={numericColumn(column.label) ? 'admin-number' : undefined}
                >
                  {['Trạng thái', 'Thanh toán'].includes(column.label) ? (
                    <span
                      className="admin-status"
                      data-status={String(
                        (row as Record<string, unknown>)[
                          column.label === 'Thanh toán' ? 'paymentStatus' : 'status'
                        ] ?? '',
                      )}
                    >
                      {column.render(row)}
                    </span>
                  ) : (
                    (column.render(row) ?? '—')
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <div className="admin-empty" role="status">
          <strong>Không có dữ liệu để hiển thị</strong>
          <p>Danh sách hiện trống. Nếu đang lọc, hãy thay đổi điều kiện hoặc đặt lại bộ lọc.</p>
        </div>
      )}
    </div>
  )
}
export function Pager({
  data,
  page,
  onChange,
}: {
  data: Pick<ApiPage<unknown>, 'totalCount' | 'pageSize'>
  page: number
  onChange: (page: number) => void
}) {
  return (
    <nav className="admin-pager" aria-label="Phân trang">
      <button className="button outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Trang trước
      </button>
      <span>
        Trang {page} / {Math.max(1, Math.ceil(data.totalCount / data.pageSize))} ·{' '}
        {data.totalCount.toLocaleString('vi-VN')} kết quả
      </span>
      <button
        className="button outline"
        disabled={page * data.pageSize >= data.totalCount}
        onClick={() => onChange(page + 1)}
      >
        Trang sau
      </button>
    </nav>
  )
}
export function Filters({
  live = true,
  children,
  onSearch,
  query,
}: {
  query?: string
  live?: boolean
  children: ReactNode
  onSearch: (form: FormData) => void
}) {
  const [applied, setApplied] = useState<string[]>([])
  const [error, setError] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(searchTimer.current), [])
  useEffect(() => {
    const form = formRef.current
    if (!form || query === undefined) return
    const params = new URLSearchParams(query)
    for (const control of Array.from(form.elements)) {
      if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
        if (control instanceof HTMLInputElement && control.type === 'checkbox')
          control.checked = params.get(control.name) === 'true'
        else
          control.value =
            params.get(control.name) ??
            (control instanceof HTMLSelectElement ? (control.options[0]?.value ?? '') : '')
      }
    }
  }, [query])
  return (
    <form
      ref={formRef}
      className="panel admin-filters"
      onChange={(event) => {
        if (!live) return
        clearTimeout(searchTimer.current)
        const form = event.currentTarget
        const delay =
          event.target instanceof HTMLInputElement && event.target.type === 'text' ? 350 : 0
        searchTimer.current = setTimeout(() => form.requestSubmit(), delay)
      }}
      onSubmit={(e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        const from = String(form.get('from') ?? '')
        const to = String(form.get('to') ?? '')
        if (from && to && from > to) {
          setError('Ngày kết thúc phải từ ngày bắt đầu trở đi.')
          return
        }
        setError('')
        setApplied(
          [...form.entries()]
            .filter(([, value]) => String(value).trim())
            .map(([key, value]) => filterLabel(key, String(value))),
        )
        onSearch(form)
      }}
    >
      {children}
      <div className="admin-filter-actions">
        {!live && <button className="button primary">Áp dụng</button>}
        <button
          type="button"
          className="button outline"
          onClick={(e) => {
            const form = e.currentTarget.form!
            form.reset()
            for (const control of Array.from(form.elements)) {
              if (control instanceof HTMLInputElement) {
                if (control.type === 'checkbox') control.checked = false
                else control.value = ''
              }
              if (control instanceof HTMLSelectElement) control.selectedIndex = 0
            }
            setApplied([])
            setError('')
            onSearch(new FormData(form))
          }}
        >
          Đặt lại
        </button>
      </div>
      {error && (
        <div className="admin-filter-summary">
          <Notice text={error} />
        </div>
      )}
      {(query || applied.length > 0) && (
        <p className="admin-filter-summary" role="status">
          Đang áp dụng:{' '}
          {query !== undefined
            ? [...new URLSearchParams(query).entries()]
                .map(([key, value]) => filterLabel(key, value))
                .join(' · ')
            : applied.join(' · ')}
        </p>
      )}
    </form>
  )
}
export function StatusSelect({
  values,
  name = 'status',
  title = 'Trạng thái',
}: {
  values: string[]
  name?: string
  title?: string
}) {
  return (
    <label>
      {title}
      <select name={name}>
        <option value="">Tất cả</option>
        {options(values).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
