import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { dataSource, httpApi } from '../../api'
import * as svc from '../../services'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'

export function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    email: '',
    fullName: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [agree, setAgree] = useState(false)
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)
  const api = dataSource === 'api'
  return (
    <div className="container page auth-page">
      <div className="auth-card">
        <p className="eyebrow">TẠO TÀI KHOẢN</p>
        <h1>Đăng ký</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if ((!api && form.password.length < 6) || form.password !== form.confirmPassword) {
              setNotice(
                api ? 'Mật khẩu xác nhận phải khớp.' : 'Mật khẩu cần ít nhất 6 ký tự và phải khớp.',
              )
              return
            }
            if (!agree) {
              setNotice('Vui lòng đồng ý điều khoản mua hàng.')
              return
            }
            if (pending) return
            setPending(true)
            setNotice('')
            try {
              const input = {
                email: api ? form.email.trim() || undefined : undefined,
                fullName: form.fullName.trim(),
                phone: form.phone.trim(),
                password: form.password,
              }
              if (api) await httpApi.register(input)
              else svc.register(input)
              navigate('/account/profile')
            } catch (error) {
              setNotice(errorText(error))
            } finally {
              setPending(false)
            }
          }}
        >
          <label>
            Họ và tên *
            <input
              required
              minLength={api ? undefined : 2}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </label>
          <label>
            Số điện thoại *
            <input
              required
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              pattern={api ? undefined : '0[0-9]{9}'}
              maxLength={api ? undefined : 10}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          {api && (
            <label>
              Email (tùy chọn)
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>
          )}
          <label>
            Mật khẩu *
            <input
              required
              type="password"
              minLength={api ? undefined : 6}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
          <label>
            Xác nhận mật khẩu *
            <input
              required
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            />
          </label>
          <label className="inline-check">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />{' '}
            Tôi đồng ý với điều khoản mua hàng.
          </label>
          <Notice text={notice} />
          {pending && <p role="status">Đang gửi…</p>}
          <button className="button primary full" disabled={pending}>
            Tạo tài khoản
          </button>
        </form>
        <p className="auth-foot">
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </p>
      </div>
    </div>
  )
}
