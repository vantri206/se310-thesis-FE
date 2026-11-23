import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { dateTime } from '../../domain'
import { dataSource, httpApi } from '../../api'
import { useApiSession } from '../../useApiSession'
import * as svc from '../../services'
import { Notice } from '../../components/feedback'
import { AccountFrame } from '../../layouts/AccountFrame'
import { errorText } from '../../lib/errorText'

export function Profile() {
  svc.useDemoState()
  const navigate = useNavigate()
  const apiSession = useApiSession()
  const api = dataSource === 'api'
  const user = (api ? apiSession.user : svc.currentUser())!
  const [name, setName] = useState(user.fullName)
  const [email, setEmail] = useState(apiSession.user?.email ?? '')
  const [phone, setPhone] = useState(user.phone)
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)
  return (
    <AccountFrame title="Hồ sơ cá nhân">
      <section className="panel">
        <h2>Thông tin cá nhân</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (!api && !/^0\d{9}$/.test(phone)) {
              setNotice('Số điện thoại phải có 10 số.')
              return
            }
            if (pending) return
            setPending(true)
            setNotice('')
            try {
              if (api) await httpApi.updateProfile(name.trim(), email.trim())
              else svc.updateProfile({ fullName: name.trim(), phone })
              setNotice('Đã lưu thông tin.')
            } catch (error) {
              setNotice(errorText(error))
            } finally {
              setPending(false)
            }
          }}
        >
          <div className="form-grid">
            <label>
              Họ và tên *
              <input
                required
                minLength={api ? undefined : 2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Số điện thoại *
              <input
                required
                type="tel"
                readOnly={api}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            {api && (
              <label>
                Email
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
            )}
            <label>
              Ngày tham gia
              <input readOnly value={dateTime(user.createdAt)} />
            </label>
          </div>
          <Notice text={notice} />
          <button
            className="button primary"
            disabled={
              pending ||
              (name.trim() === user.fullName &&
                phone === user.phone &&
                (!api || email === (apiSession.user?.email ?? '')))
            }
          >
            {pending ? 'Đang lưu…' : 'Lưu thay đổi'}
          </button>
        </form>
      </section>
      {!api && (
        <section className="panel">
          <h2>Gợi ý sản phẩm</h2>
          <p>Cho phép sử dụng hoạt động mua sắm để cá nhân hóa gợi ý sản phẩm.</p>
          <label className="inline-check">
            <input
              type="checkbox"
              checked={user.consentRecommendations}
              onChange={(e) => svc.setConsent(e.target.checked)}
            />{' '}
            Cho phép dùng hoạt động mua sắm để gợi ý
          </label>
        </section>
      )}
      <button
        className="button outline"
        onClick={() => {
          if (api) httpApi.logout()
          else svc.logout()
          navigate('/')
        }}
      >
        Đăng xuất
      </button>
    </AccountFrame>
  )
}
