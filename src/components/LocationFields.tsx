import { useEffect, useState } from 'react'
import type { AddressInput } from '../services'
import { httpApi } from '../api'
import { Notice } from './feedback'
import { errorText } from '../lib/errorText'

type Location = { code: number; name: string }
const cache = new Map<string, Location[]>()
function useLocations(path: string | null) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{
    path: string | null
    items: Location[]
    error: string
    loading: boolean
  }>({ path: null, items: [], error: '', loading: false })
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const found = cache.get(path)
    const task = found
      ? Promise.resolve(found)
      : httpApi.request<Location[]>(path, { signal: controller.signal })
    task
      .then((items) => {
        if (controller.signal.aborted) return
        cache.set(path, items)
        setState({ path, items, error: '', loading: false })
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setState({ path, items: [], error: errorText(e), loading: false })
      })
    return () => controller.abort()
  }, [path, attempt])
  return {
    items: state.path === path ? state.items : [],
    error: state.path === path ? state.error : '',
    loading: !!path && state.path !== path,
    retry: () => {
      setState({ path: null, items: [], error: '', loading: false })
      setAttempt((value) => value + 1)
    },
  }
}

export function LocationFields({
  value,
  onChange,
}: {
  value: AddressInput
  onChange: (value: AddressInput) => void
}) {
  const provinces = useLocations('/locations/provinces')
  const districts = useLocations(
    value.provinceCode ? '/locations/provinces/' + value.provinceCode + '/districts' : null,
  )
  const wards = useLocations(
    value.districtCode ? '/locations/districts/' + value.districtCode + '/wards' : null,
  )
  return (
    <>
      <label>
        Tỉnh/Thành *
        <select
          required
          value={value.provinceCode ?? ''}
          onChange={(e) => {
            const code = Number(e.target.value) || undefined
            onChange({
              ...value,
              provinceCode: code,
              province: provinces.items.find((item) => item.code === code)?.name ?? '',
              districtCode: undefined,
              district: '',
              wardCode: undefined,
              ward: '',
            })
          }}
        >
          <option value="">{provinces.loading ? 'Đang tải…' : 'Chọn tỉnh/thành'}</option>
          {provinces.items.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Quận/Huyện *
        <select
          required
          disabled={!value.provinceCode}
          value={value.districtCode ?? ''}
          onChange={(e) => {
            const code = Number(e.target.value) || undefined
            onChange({
              ...value,
              districtCode: code,
              district: districts.items.find((item) => item.code === code)?.name ?? '',
              wardCode: undefined,
              ward: '',
            })
          }}
        >
          <option value="">{districts.loading ? 'Đang tải…' : 'Chọn quận/huyện'}</option>
          {districts.items.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Phường/Xã *
        <select
          required
          disabled={!value.districtCode}
          value={value.wardCode ?? ''}
          onChange={(e) => {
            const code = Number(e.target.value) || undefined
            onChange({
              ...value,
              wardCode: code,
              ward: wards.items.find((item) => item.code === code)?.name ?? '',
            })
          }}
        >
          <option value="">{wards.loading ? 'Đang tải…' : 'Chọn phường/xã'}</option>
          {wards.items.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      {[provinces, districts, wards].map(
        (list, index) =>
          list.error && (
            <div key={index}>
              <Notice text={list.error} />
              <button type="button" onClick={list.retry}>
                Tải lại địa giới
              </button>
            </div>
          ),
      )}
    </>
  )
}
