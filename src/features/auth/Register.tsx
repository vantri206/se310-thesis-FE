import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as svc from '../../services'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'

export function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [agree, setAgree] = useState(false)
  const [notice, setNotice] = useState('')
  return (
    <div className="container page auth-page">
      <div className="auth-card">
        <p className="eyebrow">TẠO TÀI KHOẢN</p>
        <h1>Đăng ký</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (form.password.length < 6 || form.password !== form.confirmPassword) {
              setNotice('Mật khẩu cần ít nhất 6 ký tự và phải khớp.')
              return
            }
            if (!agree) {
              setNotice('Vui lòng đồng ý điều khoản mua hàng.')
              return
            }
            try {
              svc.register({
                fullName: form.fullName.trim(),
                phone: form.phone.trim(),
                password: form.password,
              })
              navigate('/account/profile')
            } catch (error) {
              setNotice(errorText(error))
            }
          }}
        >
          <label>
            Họ và tên *
            <input
              required
              minLength={2}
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
              pattern="0[0-9]{9}"
              maxLength={10}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          <label>
            Mật khẩu *
            <input
              required
              type="password"
              minLength={6}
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
          <button className="button primary full">Tạo tài khoản</button>
        </form>
        <p className="auth-foot">
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </p>
      </div>
    </div>
  )
}
