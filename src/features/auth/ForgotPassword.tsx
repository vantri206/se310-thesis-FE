import { useState } from 'react'
import { Link } from 'react-router-dom'
import { dataSource, httpApi } from '../../api'
import { Notice } from '../../components/feedback'
import { errorText } from '../../lib/errorText'

export function ForgotPassword() {
  const api = dataSource === 'api'
  const [step, setStep] = useState<'request' | 'reset'>('request')
  const [phone, setPhone] = useState('')
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [info, setInfo] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  return (
    <div className="container page auth-page">
      <div className="auth-card">
        <p className="eyebrow">KHÔI PHỤC TÀI KHOẢN</p>
        <h1>Quên mật khẩu</h1>
        {!api ? (
          <>
            <Notice text="Tính năng quên mật khẩu chỉ khả dụng khi bật chế độ API (npm run dev:api)." />
            <p className="auth-foot">
              <Link to="/login">Quay lại đăng nhập</Link>
            </p>
          </>
        ) : done ? (
          <>
            <div className="auth-success" role="status">
              {info}
            </div>
            <Link className="button primary full" to="/login">
              Đăng nhập ngay
            </Link>
          </>
        ) : step === 'request' ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (pending) return
              setPending(true)
              setError('')
              setInfo('')
              try {
                const res = await httpApi.forgotPassword(phone)
                setInfo(
                  res.message ||
                    'Nếu số điện thoại tồn tại và có email hợp lệ, mã xác nhận đã được gửi.',
                )
                setStep('reset')
              } catch (err) {
                setError(errorText(err))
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
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <Notice text={error} />
            {pending && <p role="status">Đang gửi…</p>}
            <button className="button primary full" disabled={pending}>
              Gửi mã xác nhận
            </button>
          </form>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (pending) return
              if (newPassword !== confirmPassword) {
                setError('Mật khẩu xác nhận không khớp.')
                return
              }
              setPending(true)
              setError('')
              try {
                const res = await httpApi.resetPassword({ phone, resetCode, newPassword })
                setInfo(res.message || 'Đặt lại mật khẩu thành công.')
                setDone(true)
              } catch (err) {
                setError(errorText(err))
              } finally {
                setPending(false)
              }
            }}
          >
            {info && (
              <div className="auth-success" role="status">
                {info} Hãy kiểm tra hộp thư email đã đăng ký để lấy mã xác nhận 6 chữ số.
              </div>
            )}
            <label>
              Số điện thoại *
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <label>
              Mã xác nhận (6 chữ số) *
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                minLength={6}
                maxLength={6}
                pattern="[0-9]{6}"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
              />
            </label>
            <label>
              Mật khẩu mới *
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>
            <label>
              Xác nhận mật khẩu mới *
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
            <Notice text={error} />
            {pending && <p role="status">Đang đặt lại mật khẩu…</p>}
            <button className="button primary full" disabled={pending}>
              Đặt lại mật khẩu
            </button>
            <p className="auth-foot">
              <button
                type="button"
                className="text-link"
                disabled={pending}
                onClick={() => {
                  setError('')
                  setResetCode('')
                  setStep('request')
                }}
              >
                Gửi lại mã / đổi số điện thoại
              </button>
            </p>
          </form>
        )}
        <p className="auth-foot">
          Nhớ mật khẩu? <Link to="/login">Đăng nhập</Link>
        </p>
      </div>
    </div>
  )
}
