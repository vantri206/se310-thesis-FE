import { useState } from 'react'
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
  const list = svc.myAddresses()
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState<AddressInput>(blankAddress)
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const edit = (a?: AddressInput & { id?: string }) => {
    setEditing(a?.id || null)
    setForm(a || blankAddress)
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
      {list.length ? (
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
              <div className="button-row">
                <button className="text-link" onClick={() => edit(a)}>
                  Sửa
                </button>
                {!a.isDefault && (
                  <button
                    className="text-link"
                    onClick={() => svc.saveAddress({ ...a, isDefault: true }, a.id)}
                  >
                    Đặt mặc định
                  </button>
                )}
                <button
                  className="text-link danger-text"
                  onClick={() => {
                    if (confirm('Xóa địa chỉ?')) svc.deleteAddress(a.id)
                  }}
                >
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty title="Chưa có địa chỉ" />
      )}
      {open && (
        <Modal title={`${editing ? 'Sửa' : 'Thêm'} địa chỉ`} onDismiss={() => setOpen(false)} className="address-modal">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              try {
                svc.saveAddress(form, editing || undefined)
                setOpen(false)
                setNotice('Đã lưu địa chỉ.')
              } catch (error) {
                setNotice(errorText(error))
              }
            }}
          >
            <AddressFields value={form} onChange={setForm} />
            <label className="inline-check">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              />{' '}
              Đặt làm mặc định
            </label>
            <button className="button primary">Lưu địa chỉ</button>
          </form>
        </Modal>
      )}
    </AccountFrame>
  )
}
