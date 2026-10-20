# SE310 Thesis FE — Themis Fashion Studio

Storefront thời trang React + TypeScript + Vite của **Themis Fashion Studio**. Phạm vi hiện tại gồm **15 màn khách C01–C15**: catalog, chi tiết/size chart, giỏ, checkout, tài khoản/địa chỉ, đơn, trả hàng và đánh giá. Giao diện được xây như một cửa hàng sử dụng được; phần dữ liệu hiện chạy trong trình duyệt để nhóm trình bày và kiểm thử luồng.

## Chạy local

Trong VS Code, mở terminal tại thư mục repo, cài dependency lần đầu rồi chạy Vite:

```bash
npm install
npm run dev
```

Mở URL Vite in ra terminal (mặc định http://localhost:5173). Giữ terminal mở trong lúc test/trình bày; khi muốn dừng, nhấn `Ctrl+C`.

Kiểm tra source và bản build local khi cần:

```bash
npm run lint
npm run build
```

`npm run dev` phục vụ UI để thao tác; `npm run build` chỉ kiểm tra TypeScript và tạo thư mục `dist`, không mở website. Dữ liệu mua sắm được lưu trong trình duyệt để thao tác vẫn còn sau khi refresh. Tài khoản thử nghiệm:

| Tài khoản | Số điện thoại | Mật khẩu |
|---|---|---|
| Minh Tiến | 0123456789 | 123456 |
| Trần Bình | 0912345678 | 123456 |

Đăng xuất trong Hồ sơ rồi đăng nhập tài khoản khác để kiểm tra dữ liệu riêng của từng khách. Nếu cần khôi phục dữ liệu ban đầu, xóa localStorage key `themis-store:v4` bằng DevTools rồi tải lại trang.

### Test nhanh trả hàng

Tải lại trang để nhận các đơn mẫu mới (không cần xóa dữ liệu đang test). Vào **Tài khoản → Trả hàng → Tạo yêu cầu trả hàng**, tìm theo tên/SKU/mã đơn rồi bấm **Chọn trả**. Form tự chọn 1 sản phẩm; có thể chỉnh số lượng hoặc chọn thêm sản phẩm trong cùng đơn trước khi gửi.

| Tài khoản | Đơn mẫu mới | Sản phẩm có thể trả khi chưa tạo yêu cầu |
|---|---|---|
| Minh Tiến | THM-1012 | P01-M-0 × 3, P05-M-0 × 1 |
| Minh Tiến | THM-1013 | P03-M-0 × 1, P11-M-0 × 2 |
| Minh Tiến | THM-1014 | P07-M-0 × 1, P14-M-0 × 1 |
| Trần Bình | THM-1015 | P01-M-0 × 2, P12-M-0 × 1 |

Danh sách chọn nhanh chỉ có đơn của khách đang đăng nhập, đã giao, còn hạn và còn số lượng được trả. Yêu cầu bị từ chối không giữ số lượng; yêu cầu đang xử lý/đã hoàn tiền được trừ khỏi số lượng còn lại. Tải lại không bổ sung lại số lượng đã gửi trả; muốn test lại từ đầu thì reset seed theo hướng dẫn trên.

## Luồng báo cáo

1. Trang chủ → Danh sách sản phẩm → tìm/lọc/sắp xếp → chi tiết → xem chất liệu/cách bảo quản, chọn màu/size và xem gợi ý chiều cao, cân nặng trong bảng size của sản phẩm.
2. Thêm giỏ → đăng nhập nếu Guest → checkout với địa chỉ, coupon `WELCOME10` hoặc `SAVE50`, chọn COD/chuyển khoản → đặt đơn → xem chi tiết.
3. Mở đơn seed `THM-1001` để hủy; `THM-1008` để xem giao thất bại; `THM-1009` để xem khách từ chối nhận/hàng hoàn về.
4. Mở đơn đã giao `THM-1005` để xem trả một phần; trang Trả hàng có các trạng thái chờ duyệt/chờ hoàn/đã hoàn/từ chối. Trang Đánh giá có item đủ điều kiện và review đang duyệt.
5. Tắt/bật consent trong Hồ sơ rồi xem khối gợi ý ở Trang chủ.

Ngày seed cố định 18/10/2026 để hạn trả và coupon ổn định khi trình chiếu. Quy tắc tập trung ở `src/domain.ts`; seed ở `src/seed.ts`. Ảnh sử dụng đều tải trực tiếp từ website thời trang, lưu cục bộ để hiển thị ổn định. Manifest URL nguồn: `public/images/products/sources.json` (Kenta, YODY) và `public/images/editorial-sources.json` (YODY, Coolmate). Không dùng ảnh tạo bằng AI.

## Chuẩn bị kết nối .NET/MongoDB

`src/api.ts` khai REST contract typed dưới prefix `/api/v1`. `src/services.ts` chứa mock store/service và HTTP client. UI hiện gọi mock service đồng bộ; **chưa có composition root để đổi sang API bằng env**. Khi tích hợp, chuyển màn sang service interface async dùng chung, hoàn tất HTTP adapter và kiểm tra lại toàn bộ luồng với .NET API. BE cần bổ sung return/refund/delivery event vào thiết kế MongoDB. Hợp đồng endpoint, DTO và khoảng trống MongoDB ở [FE_UI_Planning.md](FE_UI_Planning.md).

Các biến môi trường dự kiến ở `.env.example`; không commit secret. Vercel build `npm run build`, output `dist`, rewrite route SPA về `index.html`.

## Phạm vi

Thanh toán, giao vận, hoàn tiền và gợi ý hiện dùng dữ liệu nội bộ trình duyệt. Màn admin A01–A14 được giữ trong planning làm backlog, không có route admin ở bản này. Chưa deploy Vercel từ repo trong phiên làm việc này.
