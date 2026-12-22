import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { dataSource, httpApi, getSession } from '../../api'
import * as svc from '../../services'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'

export function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)
  const api = dataSource === 'api'
  return (
    <div className="container page auth-page">
      <div className="auth-card">
        <p className="eyebrow">CHÀO MỪNG TRỞ LẠI</p>
        <h1>Đăng nhập</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (pending) return
            setPending(true)
            setNotice('')
            try {
              if (api) await httpApi.login(phone, password)
              else svc.login(phone, password)
              const target = params.get('returnTo')
              const role = getSession().user?.role
              navigate(
                target?.startsWith('/') && !target.startsWith('//')
                  ? target
                  : api && role === 'admin'
                    ? '/admin'
                    : api && role === 'staff'
                      ? '/admin/orders'
                      : '/account/profile',
              )
            } catch (error) {
              setNotice(errorText(error))
            } finally {
              setPending(false)
            }
          }}
        >
          <label>
            Số điện thoại *
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              pattern={api ? undefined : '0[0-9]{9}'}
              maxLength={api ? undefined : 10}
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <label>
            Mật khẩu *
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <Notice text={notice} />
          {pending && <p role="status">Đang gửi…</p>}
          <button className="button primary full" disabled={pending}>
            Đăng nhập
          </button>
        </form>
        <p className="auth-foot">
          <Link to="/forgot-password">Quên mật khẩu?</Link>
        </p>
        <p className="auth-foot">
          Chưa có tài khoản? <Link to="/register">Đăng ký</Link>
        </p>
      </div>
    </div>
  )
}
