import { useEffect, useState } from 'react'
import { dataSource, httpApi } from '../../api'
import type { Address } from '../../domain'
import type { AddressInput } from '../../services'
import * as svc from '../../services'
import { Modal } from '../../components/Modal'
import { Notice, Empty } from '../../components/feedback'
import { AddressFields } from '../../components/AddressFields'
import { AccountFrame } from '../../layouts/AccountFrame'
import { errorText } from '../../lib/errorText'
import { blankAddress } from './addressDefaults'

export function Addresses() {
  svc.useDemoState()
  const api = dataSource === 'api'
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(api)
  const [loadError, setLoadError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!api) return
    const controller = new AbortController()
    httpApi
      .addresses(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setAddresses(result)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadError(errorText(error))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [api, revision])
  const reload = () => {
    setLoading(true)
    setLoadError('')
    setRevision((value) => value + 1)
  }
  const list = api ? addresses : svc.myAddresses()
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState<AddressInput>(blankAddress)
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)
  const [formError, setFormError] = useState('')
  const edit = (a?: AddressInput & { id?: string }) => {
    setEditing(a?.id || null)
    setForm(a || blankAddress)
    setFormError('')
    setOpen(true)
  }
  return (
    <AccountFrame title="Địa chỉ nhận hàng">
      <div className="section-head">
        <h2>Địa chỉ đã lưu</h2>
        <button className="button primary" onClick={() => edit()}>
          + Thêm địa chỉ
        </button>
      </div>
      <Notice text={notice} />
      {loading ? (
        <p role="status">Đang tải địa chỉ…</p>
      ) : loadError ? (
        <>
          <Notice text={loadError} />
          <button className="button outline" onClick={reload}>
            Thử lại
          </button>
        </>
      ) : list.length ? (
        <div className="stack">
          {list.map((a) => (
            <div className="panel address-card" key={a.id}>
              <div>
                <strong>{a.recipientName}</strong>{' '}
                {a.isDefault && <span className="mini-badge">Mặc định</span>}
                <p>{a.recipientPhone}</p>
                <p>
                  {a.addressLine}, {a.ward}, {a.district}, {a.province}
                </p>
              </div>
              {
                <div className="button-row">
                  <button className="text-link" onClick={() => edit(a)}>
                    Sửa
                  </button>
                  {!a.isDefault && (
                    <button
                      className="text-link"
                      disabled={pending}
                      onClick={async () => {
                        setPending(true)
                        try {
                          if (api) {
                            await httpApi.updateAddress(a.id, { ...a, isDefault: true })
                            reload()
                          } else svc.saveAddress({ ...a, isDefault: true }, a.id)
                        } catch (e) {
                          setNotice(errorText(e))
                        } finally {
                          setPending(false)
                        }
                      }}
                    >
                      Đặt mặc định
                    </button>
                  )}
                  <button
                    className="text-link danger-text"
                    disabled={pending}
                    onClick={async () => {
                      if (!confirm('Xóa địa chỉ?')) return
                      setPending(true)
                      try {
                        if (api) {
                          await httpApi.deleteAddress(a.id)
                          reload()
                        } else svc.deleteAddress(a.id)
                      } catch (e) {
                        setNotice(errorText(e))
                      } finally {
                        setPending(false)
                      }
                    }}
                  >
                    Xóa
                  </button>
                </div>
              }
            </div>
          ))}
        </div>
      ) : (
        <Empty title="Chưa có địa chỉ" />
      )}

      {open && (
        <Modal
          title={`${editing ? 'Sửa' : 'Thêm'} địa chỉ`}
          onDismiss={() => {
            if (!pending) setOpen(false)
          }}
          className="address-modal"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (pending) return
              setPending(true)
              setFormError('')
              try {
                if (api) {
                  if (editing) await httpApi.updateAddress(editing, form)
                  else await httpApi.createAddress(form)
                  reload()
                } else svc.saveAddress(form, editing || undefined)
                setOpen(false)
                setNotice('Đã lưu địa chỉ.')
              } catch (error) {
                setFormError(errorText(error))
              } finally {
                setPending(false)
              }
            }}
          >
            <AddressFields api={api} value={form} onChange={setForm} />
            <label className="inline-check">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              />{' '}
              Đặt làm mặc định
            </label>
            <Notice text={formError} />
            <button className="button primary" disabled={pending}>
              {pending ? 'Đang lưu…' : 'Lưu địa chỉ'}
            </button>
          </form>
        </Modal>
      )}
    </AccountFrame>
  )
}
