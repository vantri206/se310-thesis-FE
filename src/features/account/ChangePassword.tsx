import { useState } from 'react'
import { httpApi } from '../../api'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'
import { AccountFrame } from '../../layouts/AccountFrame'
export function ChangePassword({ admin = false }: { admin?: boolean }) {
  const [pending, setPending] = useState(false),
    [notice, setNotice] = useState('')
  const content = (
    <section className="panel">
      <h2>Đổi mật khẩu</h2>
      <Notice text={notice} />
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (pending) return
          const element = e.currentTarget,
            f = new FormData(element),
            next = String(f.get('newPassword'))
          if (next !== f.get('confirm')) {
            setNotice('Mật khẩu xác nhận không khớp.')
            return
          }
          setPending(true)
          setNotice('')
          try {
            await httpApi.changePassword(admin, String(f.get('currentPassword')), next)
            element.reset()
            setNotice('Đã đổi mật khẩu.')
          } catch (e) {
            setNotice(errorText(e))
          } finally {
            setPending(false)
          }
        }}
      >
        <label>
          Mật khẩu hiện tại
          <input type="password" name="currentPassword" autoComplete="current-password" required />
        </label>
        <label>
          Mật khẩu mới
          <input
            type="password"
            name="newPassword"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <label>
          Xác nhận mật khẩu mới
          <input
            type="password"
            name="confirm"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <button className="button primary" disabled={pending}>
          Đổi mật khẩu
        </button>
      </form>
    </section>
  )
  return admin ? content : <AccountFrame title="Đổi mật khẩu">{content}</AccountFrame>
}
