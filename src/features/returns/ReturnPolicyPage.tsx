import { Link } from 'react-router-dom'
import { demoPolicy } from '../../domain'
import { Breadcrumb } from '../../components/Breadcrumb'

export function ReturnPolicyPage() {
  return (
    <div className="container page policy-page">
      <Breadcrumb title="Chính sách đổi trả" />
      <h1>Chính sách đổi trả</h1>
      <p>Chúng tôi tiếp nhận yêu cầu trả hàng trong vòng {demoPolicy.returnWindowDays} ngày kể từ khi đơn được giao thành công.</p>
      <div className="policy-sections">
        <section>
          <h2>Điều kiện trả hàng</h2>
          <p>Sản phẩm chưa sử dụng, còn nhãn và thuộc đơn đã giao. Bạn có thể yêu cầu trả một phần hoặc toàn bộ sản phẩm đủ điều kiện trong đơn.</p>
        </section>
        <section>
          <h2>Gửi yêu cầu</h2>
          <p>Vào Đơn hàng của tôi, chọn đơn đã giao, sau đó chọn “Yêu cầu trả hàng”. Chọn sản phẩm, số lượng, lý do và mô tả tình trạng. Bạn có thể đính kèm ảnh để hỗ trợ xử lý.</p>
        </section>
        <section>
          <h2>Tiền hoàn</h2>
          <p>Tiền hoàn dự kiến dựa trên số lượng sản phẩm trả và giá trị sau giảm giá của từng dòng hàng. Phí vận chuyển ban đầu không nằm trong số tiền hoàn. Trạng thái xử lý và số tiền được hiển thị trong mục Trả hàng.</p>
        </section>
      </div>
      <Link className="button primary" to="/account/orders">Xem đơn hàng của tôi</Link>
    </div>
  )
}
