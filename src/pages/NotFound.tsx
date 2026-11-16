import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <div className="container page">
      <div className="empty">
        <h1>Không tìm thấy trang</h1>
        <p>Đường dẫn không tồn tại hoặc dữ liệu này không thuộc tài khoản của bạn.</p>
        <Link className="button primary" to="/">
          Về trang chủ
        </Link>
      </div>
    </div>
  )
}
