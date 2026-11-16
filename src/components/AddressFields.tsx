import type { AddressInput } from '../services'

const locations: Record<string, Record<string, string[]>> = {
  'Hồ Chí Minh': { 'Quận 1': ['Bến Nghé', 'Đa Kao'], 'Bình Thạnh': ['Phường 11', 'Phường 25'] },
  'Hà Nội': { 'Ba Đình': ['Điện Biên', 'Kim Mã'] },
  'Đà Nẵng': { 'Hải Châu': ['Hải Châu 1', 'Thanh Bình'] },
}

export function AddressFields({
  value,
  onChange,
  api = false,
}: {
  api?: boolean
  value: AddressInput
  onChange: (v: AddressInput) => void
}) {
  const set = (key: keyof AddressInput, val: string) => onChange({ ...value, [key]: val })
  return (
    <div className="form-grid">
      <label>
        Người nhận *
        <input
          required
          minLength={api ? undefined : 2}
          maxLength={api ? 100 : 150}
          value={value.recipientName}
          onChange={(e) => set('recipientName', e.target.value)}
        />
      </label>
      <label>
        Số điện thoại *
        <input
          required
          type="tel"
          pattern={api ? undefined : '0[0-9]{9}'}
          value={value.recipientPhone}
          onChange={(e) => set('recipientPhone', e.target.value)}
        />
      </label>
      {api ? ([
        ['province', 'Tỉnh/Thành'],
        ['district', 'Quận/Huyện'],
        ['ward', 'Phường/Xã'],
      ] as const).map(([key, label]) => (
        <label key={key}>
          {label} *
          <input required maxLength={100} value={value[key]} onChange={(e) => set(key, e.target.value)} />
        </label>
      )) : (
        <>
          <label>
            Tỉnh/Thành *
            <select
              required
              value={value.province}
              onChange={(e) => onChange({ ...value, province: e.target.value, district: '', ward: '' })}
            >
              <option value="">Chọn tỉnh/thành</option>
              {Object.keys(locations).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Quận/Huyện *
            <select
              required
              value={value.district}
              onChange={(e) => onChange({ ...value, district: e.target.value, ward: '' })}
            >
              <option value="">Chọn quận/huyện</option>
              {Object.keys(locations[value.province] || {}).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Phường/Xã *
            <select required value={value.ward} onChange={(e) => set('ward', e.target.value)}>
              <option value="">Chọn phường/xã</option>
              {(locations[value.province]?.[value.district] || []).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </>
      )}
      {!api && (
        <label>
          Mã bưu chính
          <input maxLength={20} value={value.postalCode} onChange={(e) => set('postalCode', e.target.value)} />
        </label>
      )}
      <label className="span-2">
        Địa chỉ cụ thể *
        <input
          required
          minLength={api ? undefined : 5}
          maxLength={255}
          value={value.addressLine}
          onChange={(e) => set('addressLine', e.target.value)}
        />
      </label>
    </div>
  )
}
