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
| Nguyễn Minh Tiến | 0903456718 | 123456 |
| Trần Thị Bình | 0938271645 | 123456 |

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
2. Thêm giỏ → đăng nhập nếu Guest → checkout với địa chỉ, coupon `WELCOME10` hoặc `GIAM50K`, chọn COD/chuyển khoản → đặt đơn → xem chi tiết.
3. Mở đơn seed `THM-1001` để hủy; `THM-1008` để xem giao thất bại; `THM-1009` để xem khách từ chối nhận/hàng hoàn về.
4. Mở đơn đã giao `THM-1005` để xem trả một phần; trang Trả hàng có các trạng thái chờ duyệt/chờ hoàn/đã hoàn/từ chối. Trang Đánh giá có item đủ điều kiện và review đang duyệt.
5. Tắt/bật consent trong Hồ sơ rồi xem khối gợi ý ở Trang chủ.

Ngày seed cố định 18/10/2026 để hạn trả và coupon ổn định khi trình chiếu. Quy tắc tập trung ở `src/domain.ts`; seed ở `src/seed.ts`. Ảnh sử dụng đều tải trực tiếp từ website thời trang, lưu cục bộ để hiển thị ổn định. Manifest URL nguồn: `public/images/products/sources.json` (Kenta, YODY) và `public/images/editorial-sources.json` (YODY, Coolmate). Không dùng ảnh tạo bằng AI.

## Chạy với API .NET và MongoDB

BE main đã nhận các endpoint từ nhánh vantri/feat-voucher-admin-dashboard tại commit a47e35d. Bộ container demo se310-integration được build từ repo BE main. FE dùng cùng các endpoint voucher, thông báo, địa giới và quản trị nghiệp vụ đã tích hợp.

### Môi trường local đã chuẩn bị

- FE tại http://127.0.0.1:5173.
- API tích hợp tại http://localhost:8082.
- MongoDB tích hợp tại localhost:27018, Mongo Express tại http://localhost:8083.
- Mailpit xem email tại http://localhost:8025, email local được gửi vào đây.
- Docker Compose project **se310-integration**, dùng volume riêng với project BE main.
- Source BE chạy demo tại C:/Users/vmt22/source/repos/se310-thesis-BE (main).
- Program.cs trong BE main đã bổ sung GET /api/auth/me để kiểm tra lại phiên customer/admin, gồm email.

Khởi động lại bộ container tích hợp đã chuẩn bị bằng PowerShell:

```powershell
cd C:/Users/vmt22/source/repos/se310-thesis-BE
$env:API_PORT='8082'
$env:MONGO_PORT='27018'
$env:MONGO_EXPRESS_PORT='8083'
docker compose --env-file C:/Users/vmt22/source/repos/se310-thesis-BE/.env -p se310-integration up --build -d
docker compose --env-file C:/Users/vmt22/source/repos/se310-thesis-BE/.env -p se310-integration ps
```

FE có .env.local (được Git bỏ qua):

```dotenv
VITE_DATA_SOURCE=api
VITE_API_BASE_URL=/api
VITE_API_PROXY_TARGET=http://localhost:8082
```

```powershell
cd C:/Users/vmt22/source/repos/se310-thesis-FE
npm install
npm run dev
```

Nếu team chạy nhánh BE mới tại cổng 8080, đổi VITE_API_PROXY_TARGET thành http://localhost:8080 rồi khởi động lại Vite. VITE_API_BASE_URL chứa tiền tố /api một lần. Khi dùng API khác origin ở production, đặt VITE_API_BASE_URL ở lúc build và cấu hình CORS theo origin FE thực tế.

Đổi VITE_DATA_SOURCE=mock để dùng dữ liệu demo trong trình duyệt. Phiên API có phạm vi theo cấu hình backend, cần đăng nhập lại sau khi đổi môi trường.

Tài khoản demo chỉ dành cho MongoDB tích hợp mới được seed từ nhánh BE:

| Vai trò | Số điện thoại | Mật khẩu |
|---|---|---|
| Admin | 0900000001 | Demo@12345 |
| Khách | 0900000011 đến 0900000017 | Demo@12345 |
| Khách bị khóa | 0900000018 | Đăng nhập bị từ chối |

Không chạy lại 04-seed-demo-data.js trên dữ liệu đang sử dụng để tùy chỉnh tồn kho. Script này đặt lại dữ liệu demo và tồn kho. Bộ container tích hợp hiện có dữ liệu kiểm thử đã tạo trong quá trình xác minh.

### Các màn hình đã nối và xác minh

| Màn hình / thao tác | Endpoint chính | Mức xác minh |
|---|---|---|
| Đăng ký/đăng nhập, email | POST /api/auth/register, /api/auth/login | Đăng nhập admin/customer và chuẩn hóa SĐT qua UI/API. Form đăng ký bổ sung email tùy chọn. |
| Phiên và hồ sơ tên/email | GET /api/auth/me; GET/PATCH /api/customers/me | API và adapter FE qua Vite proxy. |
| Địa chỉ và 3 dropdown | /api/locations/provinces, /provinces/{code}/districts, /districts/{code}/wards; /api/customers/me/addresses | UI chọn tỉnh/quận/phường và thêm thành công. GET/POST/PUT/DELETE qua API. |
| Thông báo | /api/customers/me/notifications, /unread-count, /{id}/read, /read-all | API. Chuông cập nhật định kỳ 30 giây. |
| Ví voucher, mã công khai | /api/customers/me/vouchers?status=…; /api/coupons | Ví đã tải qua UI/API. Có ba tab trạng thái. |
| Chọn và áp mã | POST /api/coupons/applicable, /validate | UI/API. Phân biệt code công khai và userCouponId trong ví, tổng sau giảm đã hiển thị. |
| Tìm kiếm, chi tiết, giỏ, đánh giá | /api/products/search, /products/{id}, /cart, /products/{id}/reviews | Giữ các luồng API thật đã nối, đã kiểm tra thêm giỏ trong lượt này. |
| Khách trả hàng | /api/customers/me/orders/{code}/returnable-items; /api/customers/me/returns | UI kiểm tra đơn, chọn số lượng, tạo và mở chi tiết RTN-9. |
| Dashboard/báo cáo/CSV | /api/admin/dashboard, /reports, /reports/export | Dashboard và báo cáo hiển thị UI. CSV qua HTTP và adapter Blob có Bearer token. |
| Sản phẩm/ảnh/biến thể | /api/admin/products, /products/{id}/images, /products/{id}/variants, /variants/{id}, /uploads/images | UI tạo sản phẩm nháp và biến thể. HTTP tạo/sửa/đăng bán/upload ảnh qua. |
| Danh mục/size/màu/bảng size | /api/admin/categories, /sizes, /colors, /size-charts | UI danh sách và tạo danh mục. Các thao tác ghi tương ứng qua HTTP. |
| Tồn kho | /api/admin/inventory, /{id}/adjustments, /{id}/movements | UI danh sách. HTTP điều chỉnh/ngưỡng/lịch sử qua. |
| Đơn hàng | /api/admin/orders, /counts, /{code}/transitions, /{code}/payment | UI danh sách. HTTP chuyển trạng thái và xác nhận thanh toán qua. Dựng nút từ allowedTransitions và quyền xác nhận thanh toán. |
| Admin trả hàng | /api/admin/returns, /counts, /{code}/transitions | UI danh sách. HTTP duyệt → nhận → kiểm đạt → hoàn tiền qua. |
| Khách hàng | /api/admin/customers?q=…; /{id}; /{id}/lock, /unlock | UI danh sách. HTTP tìm/chi tiết/khóa/mở qua, phiên bị khóa nhận 401. |
| Kiểm duyệt đánh giá | /api/admin/reviews; PATCH /{id}/status | UI danh sách. HTTP ẩn/hiện qua. |
| Chiến dịch | /api/admin/campaigns; /{id}/stats, /recipients, /usages, pause/resume/end/duplicate/issue | UI tạo nháp và chi tiết. HTTP sửa/tạm dừng/chạy lại/phát mã/thống kê/nhân bản/kết thúc qua. |

### Kết quả kiểm tra

- Trang chủ API được hiển thị tại / với bố cục storefront, ưu đãi và sản phẩm từ API. Logo, breadcrumb Trang chủ và tải lại trang đã kiểm tra qua UI.

- FE lint và production build thành công.
- Docker build BE tích hợp thành công, MongoDB healthy.
- 78 kiểm tra HTTP thật qua trên bộ container tích hợp riêng, cùng kiểm thử UI ghi trong bảng.
- Adapter FE qua Vite proxy đã qua kiểm tra phiên admin, CSV Blob, email, mã địa giới, 403, chọn voucher và lỗi coupon tiếng Việt.
- Mock đã kiểm tra catalog, đăng nhập, đăng xuất. Chế độ API hiển thị lỗi khi request thất bại.
- Các thao tác chưa đánh dấu UI trong bảng mới xác minh bằng HTTP/adapter. Chưa bao phủ mọi tổ hợp validation, chuyển trạng thái hoặc cạnh tranh đồng thời.

### Cập nhật tích hợp ngày 24/11/2026

BE main đã có catalog công khai, danh mục động, PATCH giỏ hàng, gộp giỏ, đơn hàng khách, đặt hàng, reviewable-items, đổi mật khẩu, chất liệu/công dụng, nhà cung cấp và phiếu nhập. Các ghi chú thiếu API trước đây không còn áp dụng cho những endpoint này.

FE đã khôi phục bố cục bộ lọc catalog, tách màu/size, chọn sao, bổ sung ảnh khi tạo sản phẩm, bảng size từng dòng, chọn tất cả danh mục chiến dịch, format tiền và làm mới catalog sau thao tác admin. Đã bổ sung các màn đặt hàng/đơn khách, đổi mật khẩu, chất liệu/công dụng và nhập hàng theo hợp đồng BE mới.

- Demo đang mở ở http://127.0.0.1:5175 (cổng 5173 bị chiếm nhưng không phản hồi khi kiểm tra). Khi tự chạy lại: `npm run dev -- --host 127.0.0.1 --port 5175 --strictPort`.
- Kết quả mới: lint/build qua; 58 bước smoke HTTP qua; 6 nhóm kiểm thử adapter qua Vite proxy qua.
- Hướng dẫn nghiệm thu và phần chưa xác minh: [INTEGRATION_CHECKLIST.md](INTEGRATION_CHECKLIST.md).
- Chạy lại smoke API: `node scripts/integration-smoke.mjs`; đổi môi trường bằng `API_BASE_URL` (mặc định http://localhost:8082/api).
- Chạy adapter: `node scripts/adapter-smoke.mjs` (tự mở Vite tại 5174 rồi đóng). Cần cấu hình proxy đúng trong .env.local.
- Script tạo dữ liệu QA riêng; sản phẩm/danh mục/NCC QA được ẩn sau test. Phiếu nhập đã hoàn tất, đơn QA đã hủy và lịch sử vẫn được giữ để đối chiếu. Adapter tạo tài khoản QA, không đổi mật khẩu tài khoản demo.
- BE còn thay đổi local Program.cs cho GET /api/auth/me; cần đưa thay đổi này cùng FE khi chia sẻ cho team. Chưa tự commit.

### Xác minh UI tiếp ngày 24/11/2026

Đã bổ sung Playwright (Edge headless), chạy 9/9 tests qua: catalog/mobile, màu-size/ảnh, giỏ-checkout-đơn-giao hàng-review-trả hàng-hoàn tiền, admin ảnh/two-tab sync, chiến dịch, CSV/PDF, đổi mật khẩu admin QA, nhập kho đồng thời và srcset mobile. Xem checklist để biết phạm vi chi tiết và giới hạn thiết bị thật.

Chạy `npm run test:e2e` với BE tích hợp :8082; test tự mở FE :5180 và dùng dữ liệu QA riêng. Báo cáo `playwright-report/index.html`, ảnh/PDF trong `test-results` (được Git bỏ qua). Chuyển khoản checkout chỉ bật khi BE có cấu hình ngân hàng; hiện dùng COD để demo. BE đã build lại với bản in responsive.

### Lượt rà soát UI toàn bộ tiếp theo

Đã chạy lại 14/14 tests qua, gồm 64 lượt mở trang desktop/mobile (11 đường dẫn khách và 21 admin), cùng các luồng nghiệp vụ. Mở rộng test tại tests/e2e/screens.spec.ts cho hồ sơ, địa chỉ, thông báo/voucher, đăng ký/gộp giỏ, phân quyền, khóa/mở khách và CRUD chất liệu. Đã sửa thiếu menu tài khoản ở Đánh giá của tôi và Đổi mật khẩu khách. Báo cáo mới: scripts/ui-verification-results.json và INTEGRATION_CHECKLIST.md.
