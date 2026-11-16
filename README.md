# SE310 Thesis FE — Themis Fashion Studio

Storefront thời trang React + TypeScript + Vite của **Themis Fashion Studio**. Phạm vi hiện tại gồm **15 màn khách C01–C15**: catalog, chi tiết/size chart, giỏ, checkout, tài khoản/địa chỉ, đơn, trả hàng và đánh giá. Chế độ demo dùng dữ liệu trong trình duyệt. Chế độ API dùng backend .NET cho tài khoản, địa chỉ và tìm kiếm.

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

### Test nhanh trả hàng trong chế độ mock

Tải lại trang để nhận các đơn mẫu mới (không cần xóa dữ liệu đang test). Vào **Tài khoản → Trả hàng → Tạo yêu cầu trả hàng**, tìm theo tên/SKU/mã đơn rồi bấm **Chọn trả**. Form tự chọn 1 sản phẩm; có thể chỉnh số lượng hoặc chọn thêm sản phẩm trong cùng đơn trước khi gửi.

| Tài khoản | Đơn mẫu mới | Sản phẩm có thể trả khi chưa tạo yêu cầu |
|---|---|---|
| Minh Tiến | THM-1012 | P01-M-0 × 3, P05-M-0 × 1 |
| Minh Tiến | THM-1013 | P03-M-0 × 1, P11-M-0 × 2 |
| Minh Tiến | THM-1014 | P07-M-0 × 1, P14-M-0 × 1 |
| Trần Bình | THM-1015 | P01-M-0 × 2, P12-M-0 × 1 |

Danh sách chọn nhanh chỉ có đơn của khách đang đăng nhập, đã giao, còn hạn và còn số lượng được trả. Yêu cầu bị từ chối không giữ số lượng; yêu cầu đang xử lý/đã hoàn tiền được trừ khỏi số lượng còn lại. Tải lại không bổ sung lại số lượng đã gửi trả; muốn test lại từ đầu thì reset seed theo hướng dẫn trên.

## Luồng trình diễn trong chế độ mock

1. Trang chủ → Danh sách sản phẩm → tìm/lọc/sắp xếp → chi tiết → xem chất liệu/cách bảo quản, chọn màu/size và xem gợi ý chiều cao, cân nặng trong bảng size của sản phẩm.
2. Thêm giỏ → đăng nhập nếu Guest → checkout với địa chỉ, coupon `WELCOME10` hoặc `SAVE50`, chọn COD/chuyển khoản → đặt đơn → xem chi tiết.
3. Mở đơn seed `THM-1001` để hủy; `THM-1008` để xem giao thất bại; `THM-1009` để xem khách từ chối nhận/hàng hoàn về.
4. Mở đơn đã giao `THM-1005` để xem trả một phần; trang Trả hàng có các trạng thái chờ duyệt/chờ hoàn/đã hoàn/từ chối. Trang Đánh giá có item đủ điều kiện và review đang duyệt.
5. Tắt/bật consent trong Hồ sơ rồi xem khối gợi ý ở Trang chủ.

Ngày seed cố định 18/10/2026 để hạn trả và coupon ổn định khi trình chiếu. Quy tắc tập trung ở `src/domain.ts`; seed ở `src/seed.ts`. Ảnh sử dụng đều tải trực tiếp từ website thời trang, lưu cục bộ để hiển thị ổn định. Manifest URL nguồn: `public/images/products/sources.json` (Kenta, YODY) và `public/images/editorial-sources.json` (YODY, Coolmate). Không dùng ảnh tạo bằng AI.

## Chạy với API .NET và MongoDB

1. Trong repo backend, giữ nguyên `.env` hiện có. Nếu chưa có, sao chép `.env.example` và đặt thông tin local cho MongoDB, Mongo Express và `JWT_SIGNING_KEY` (ít nhất 32 byte UTF-8). Giữ `API_PORT=8080` để dùng proxy Vite mặc định.

   ```powershell
   Copy-Item .env.example .env   # Chỉ chạy khi chưa có .env
   docker compose up --build -d
   docker compose ps
   ```

   Giữ volume MongoDB khi dừng bằng `docker compose down`. Nếu volume đã tồn tại nhưng thiếu dữ liệu catalog, xem hướng dẫn seed của repo backend.

2. Trong repo frontend, tạo `.env.local` từ `.env.example` nếu chưa có. Chọn nguồn dữ liệu và khởi động lại Vite sau khi đổi cấu hình.

   ```dotenv
   VITE_DATA_SOURCE=api
   VITE_API_BASE_URL=/api
   ```

   ```powershell
   npm install
   npm run dev
   ```

   Đổi `VITE_DATA_SOURCE=mock` để chạy demo mà không cần backend. Dữ liệu demo lưu trong trình duyệt và dùng tài khoản mẫu ở trên. Trong chế độ API, đăng ký tài khoản thử nghiệm riêng và dùng mật khẩu từ 8 ký tự, tối đa 72 byte UTF-8.

3. Vite chuyển tiếp `/api/*` đến `http://localhost:8080` và giữ nguyên path. Khi deploy, ưu tiên reverse proxy cùng origin cho `/api/*`. Nếu gọi khác origin, đặt `VITE_API_BASE_URL=https://api.example.com/api` ở lúc build và cấu hình CORS phía API/gateway chỉ cho origin FE thật, các method GET/POST/PATCH và header Authorization/Content-Type. Cấu hình BE hiện tại dùng mô hình cùng origin qua proxy.

### Hành vi trong chế độ API

- Đăng ký và đăng nhập bằng số điện thoại. JWT lưu trong `sessionStorage` để giữ phiên khi tải lại tab. Khi mở lại trang, FE kiểm tra phiên qua hồ sơ. HTTP 401 từ route bảo vệ và thời điểm hết hạn của token kết thúc phiên. HTTP 403 báo thiếu quyền và giữ token. Đăng xuất xóa phiên ở FE.
- Hồ sơ hỗ trợ đổi họ tên. Số điện thoại chỉ đọc. Địa chỉ hỗ trợ xem và thêm, có cờ mặc định. Backend hiện lưu cờ trên từng bản ghi và có thể trả nhiều địa chỉ mặc định. DTO địa chỉ chưa có mã bưu chính.
- Trang chủ dẫn tới tìm kiếm trong chế độ API. Nhập từ khóa như **áo thun** và chọn danh mục nếu cần. Ô trống hiển thị hướng dẫn nhập tên. FE dùng bộ ID danh mục của seed backend (1–4) để gửi `categoryId`. Kết quả, giá và tồn kho lấy từ phản hồi API. Backend trả tối đa 50 sản phẩm mỗi lượt tìm.
- Các màn hình chi tiết sản phẩm, giỏ, checkout, đơn hàng, trả hàng và đánh giá hiển thị thông báo khi thiếu API. Chính sách trả hàng là trang tĩnh. Chế độ mock vẫn cung cấp các luồng demo tương ứng.

### API còn thiếu cho storefront

| Tính năng hiện có ở FE | Endpoint đề xuất |
|---|---|
| Danh mục, duyệt catalog, bộ lọc và phân trang | `GET /api/categories`, `GET /api/products` |
| Chi tiết sản phẩm và bảng size | `GET /api/products/{id}`, `GET /api/size-charts/{id}` |
| Đổi số điện thoại, thêm mã bưu chính, quản lý địa chỉ | Luồng xác minh đổi số, bổ sung `postalCode` vào DTO, `PATCH/DELETE /api/customers/me/addresses/{id}`, `PUT /api/customers/me/addresses/{id}/default` |
| Giỏ hàng lưu trong trình duyệt ở chế độ mock | `GET /api/cart`, `PUT/DELETE /api/cart/items/{variantId}` |
| Checkout, phí vận chuyển, coupon, thanh toán, tạo đơn | `POST /api/checkout/quote`, `POST /api/orders` |
| Lịch sử, chi tiết, trạng thái giao và hủy đơn | `GET /api/customers/me/orders`, `GET /api/customers/me/orders/{code}`, `POST /api/customers/me/orders/{code}/cancel` |
| Đánh giá sản phẩm và điều kiện gửi đánh giá | `GET /api/products/{id}/reviews`, `GET /api/customers/me/reviews`, `GET /api/customers/me/reviewable-items`, `POST /api/reviews` |
| Đổi trả, chứng cứ và hoàn tiền | `GET/POST /api/customers/me/returns`, `GET /api/customers/me/returns/{id}`, `POST /api/return-evidence` |
| Gợi ý và quản lý đồng ý cá nhân hóa | `GET /api/recommendations`, `POST /api/customer-events`, `PUT /api/customers/me/recommendation-consent` |
