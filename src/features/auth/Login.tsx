import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import * as svc from '../../services'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'

export function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  return (
    <div className="container page auth-page">
      <div className="auth-card">
        <p className="eyebrow">CHÀO MỪNG TRỞ LẠI</p>
        <h1>Đăng nhập</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            try {
              svc.login(phone, password)
              const target = params.get('returnTo')
              navigate(
                target?.startsWith('/') && !target.startsWith('//') ? target : '/account/profile',
              )
            } catch (error) {
              setNotice(errorText(error))
            }
          }}
        >
          <label>
            Số điện thoại *
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              pattern="0[0-9]{9}"
              maxLength={10}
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
          <button className="button primary full">Đăng nhập</button>
        </form>
        <p className="auth-foot">
          Chưa có tài khoản? <Link to="/register">Đăng ký</Link>
        </p>
      </div>
    </div>
  )
}
