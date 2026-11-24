# Bàn giao tích hợp — 24/11/2026

## Phạm vi đã triển khai

Các mục dưới đây đã có code và nối endpoint. “Chưa xác minh UI” nghĩa là cần bạn bấm thử trên trình duyệt; không dùng kết quả HTTP để thay cho nghiệm thu giao diện.

| Yêu cầu | Kết quả triển khai | Xác minh trong lượt này |
|---|---|---|
| Search mất bộ lọc | Khôi phục sidebar và bố cục catalog cũ; tìm tên, danh mục, size, chất liệu, công dụng, giá, tồn, sort, trang; query đồng bộ URL | HTTP và UI: điều hướng, lọc size/giá, format tiền, desktop/mobile qua |
| Điều hướng Quần áo | Menu lấy danh mục thật, dùng categoryId của BE, bỏ suy đoán id từ seed | UI click Quần → catalog category=3; logo → Trang chủ qua |
| Màu và size riêng | Swatch màu, chip size; cặp màu/size xác định biến thể, chặn size hết hàng; ảnh theo màu | UI chọn màu đổi ảnh, chọn size, chặn size hết hàng và gợi ý size qua |
| Đánh giá chọn sao | Radio 1–5 sao, có bàn phím; form chỉ hiện với sản phẩm đủ điều kiện đã mua; thêm danh sách chờ đánh giá | UI đơn đã giao → chọn sao bằng chuột/phím → gửi đánh giá qua |
| Giữ giao diện cũ | Dùng lại cấu trúc/class catalog, gallery, panel mua; không sửa các trang mock cũ | Đã xem ảnh chụp desktop/mobile; kiểm tra không tràn ngang qua |
| Tồn kho tự tìm | Bỏ nút Áp dụng riêng màn tồn; lọc tự chạy, debounce ô tìm | UI gõ SKU tự gọi API, không có nút Áp dụng qua |
| Ảnh khi tạo sản phẩm | Upload nhiều ảnh trước khi lưu; preview, alt, ảnh chính, bỏ ảnh, lưu mediaId, lỗi/cảnh báo từng file | UI upload PNG → tạo sản phẩm → mở editor thấy ảnh qua |
| Mã màu trực quan | Color picker, swatch khi chọn màu biến thể và bảng màu | UI bảng màu hiển thị swatch; màu chi tiết sản phẩm chọn được |
| Bảng size từng dòng | Thêm/xóa/đổi thứ tự dòng, cm/kg, khoảng cao/nặng; mặc định theo danh mục và nhân bản | UI thêm dòng 1 → 2, bảng cm/kg hiển thị; HTTP tạo/đọc qua |
| Danh mục chiến dịch | Hiện toàn bộ danh mục, chọn tất cả/bỏ tất cả, trạng thái chọn một phần | UI chọn tất cả, bỏ một mục → indeterminate qua |
| Tiền và đơn vị | MoneyInput có dấu chấm và ₫, định dạng tiền hiển thị; bảng size cm/kg, nhập kho có đơn vị sản phẩm | UI giá sản phẩm/giá vốn nhập có dấu chấm, đơn vị và bảng size qua |
| Đồng bộ admin → khách | Mutation phát tín hiệu trong tab và localStorage cho tab khác; catalog/danh mục/detail tải lại khi focus hoặc nhận tín hiệu | UI admin sửa giá → tab storefront nhận phản hồi mới và hiển thị giá mới qua |

## Các luồng BE mới đã nối thêm

- Chất liệu/công dụng: màn CRUD, ẩn/hiện và liên kết vào form sản phẩm.
- Tạo biến thể tồn 0; tăng tồn qua phiếu nhập. Điều chỉnh thủ công chỉ giảm, bắt buộc reasonCode.
- Nhà cung cấp: tìm kiếm, phân trang, tạo/sửa/ẩn, xóa khi chưa có phiếu.
- Phiếu nhập: danh sách, lọc, tạo/sửa từng dòng SKU/số lượng/giá vốn, hoàn tất, hủy nháp, tải HTML để in. Hiện giá vốn BQ/giá trị tồn ở tồn kho.
- Giỏ: khách vãng lai lưu cục bộ, gộp sau đăng nhập/đăng ký; khách đã đăng nhập tick dòng, tăng/giảm số lượng, cảnh báo giá đổi; badge header lấy số lượng thật.
- Checkout: địa chỉ, COD/chuyển khoản, ghi chú, chọn mã, đặt hàng có Idempotency-Key; chuyển tới chi tiết đơn. Backend lấy các dòng đang được tick, giữ các dòng không mua trong giỏ.
- Đơn khách: tìm/lọc/phân trang, chi tiết, timeline, chuyển khoản, hủy, link trả hàng/đánh giá; thêm trang đơn có thể hủy/trả.
- Gợi ý size theo cao/nặng; chọn biến thể phù hợp khi còn hàng. Gallery/listing dùng srcset và focal point; editor ảnh có ảnh chính/màu/điểm lấy nét.
- Đổi mật khẩu khách/admin, thay token sau thành công.
- Báo cáo ngày/tuần/tháng/quý/năm, preset khoảng ngày, giới hạn khoảng, nhãn kỳ, so kỳ trước, chọn doanh thu gộp/thuần, CSV lấy tên file từ header.

## Kết quả kiểm thử

- `npm run lint`: qua.
- `npm run build`: qua TypeScript và production bundle.
- `git diff --check`: qua.
- `scripts/integration-smoke-results.json`: 58 bước HTTP qua. Có GET các nhóm API customer/admin, năm nhóm báo cáo và CSV; tạo sản phẩm → biến thể → nhà cung cấp → phiếu nháp → sửa phiếu → hoàn tất → HTML in → đăng bán → giỏ tick/số lượng → đặt đơn → xem đơn → hủy → giảm tồn → lịch sử.
- `scripts/adapter-smoke-results.json`: 6 nhóm qua adapter FE thật và Vite proxy. Đăng ký email và gộp giỏ; đổi mật khẩu/thay token; CSV Blob và tên file; admin/dashboard; 429 Retry-After; 409 code/số tồn. Hai lỗi cuối dùng Response giả lập để kiểm riêng xử lý lỗi FE.
- Trang FE `http://127.0.0.1:5175/` trả HTML 200; proxy `/api/categories` trả JSON 200; API `:8082/api/products?category=3` trả 200.
- Docker BE đã build và chạy bằng project `se310-integration`, không reset seed tồn kho.

## Xác minh tiếp bằng trình duyệt — đã hoàn tất

Công cụ điều khiển desktop vẫn lỗi kernel assets. Đã thay bằng Playwright + Edge headless và chạy trên FE thật qua Vite, BE Docker thật (không mock luồng nghiệp vụ).

**Kết quả chạy lại: 14/14 tests qua; 64 lượt mở trang desktop/mobile; 112 giây. Không có test fail, skip hoặc flaky.** Chạy lại bằng `npm run test:e2e`. Test tự mở Vite cổng 5180, cần BE :8082 và Edge đã cài. Không chạy đồng thời với một lượt E2E khác. Báo cáo HTML ở `playwright-report/index.html`; JSON ở `test-results/e2e-results.json`; bản tổng hợp được lưu tại `scripts/ui-verification-results.json`.

1. Catalog, điều hướng Quần/logo, bộ lọc, tiền tệ, desktop/mobile 390 px.
2. Tồn kho tự tìm, swatch màu, thêm dòng bảng size, select-all/indeterminate chiến dịch.
3. Màu/size, gợi ý size, ảnh theo màu → giỏ tăng/giảm/tick → áp mã → COD → xem đơn → admin xác nhận/đóng gói/giao → đánh giá bằng chuột/phím → tạo trả hàng → duyệt/nhận/kiểm/hoàn tiền trên UI. Dòng giỏ không tick vẫn được giữ.
4. Admin upload ảnh khi tạo sản phẩm, định dạng giá, mở editor có ảnh; sửa giá và đồng bộ giữa hai tab.
5. Tạm dừng/chạy lại chiến dịch, tải CSV đúng tên kỳ; tải HTML phiếu nhập, xuất PDF A4 và kiểm responsive mobile.
6. Đổi mật khẩu admin QA, giữ phiên đang dùng và đăng nhập lại bằng mật khẩu mới. Không đổi mật khẩu admin demo.
7. Đơn chuyển khoản QA khi thiếu cấu hình hiện thông báo phù hợp; admin xác nhận thanh toán trên UI, sau đó hủy/đối soát đơn QA.
8. Tạo/hoàn tất phiếu nhập trên UI; gửi đồng thời hai yêu cầu complete → một 200, một 409; tồn chỉ tăng đúng một lần.
9. Trình duyệt mobile thực sự tải ứng viên srcset 400w (kiểm currentSrc, ảnh tải thành công).

### Phạm vi rà soát UI mở rộng

- 11 đường dẫn tài khoản × 2 kích thước (1440 px và 390 px): hồ sơ, địa chỉ, đơn hàng, hai đường dẫn hủy/trả, danh sách/tạo trả hàng, đánh giá, thông báo, ví voucher, đổi mật khẩu.
- 21 đường dẫn admin × 2 kích thước: tổng quan, báo cáo, sản phẩm/draft mới, danh mục, size/màu, chất liệu, công dụng, bảng size, tồn kho, NCC, phiếu nhập/draft mới, đơn hàng, trả hàng, khách hàng, đánh giá, chiến dịch/form mới, tạo admin, đổi mật khẩu.
- Các màn trên được kiểm tra render, tải dữ liệu, không báo lỗi API/JavaScript trong bộ kiểm tra, không tràn ngang trang.
- Nghiệp vụ mở rộng đã bấm trên UI: sửa tên/email và tải lại; địa chỉ thêm/sửa/xóa, đổi tỉnh reset quận/phường; ba tab ví voucher; đọc toàn bộ thông báo; đăng ký có email và gộp giỏ khách; chặn khách vào admin, chuyển khách chưa đăng nhập tới login, trang không tồn tại; tìm/khóa/mở khách QA; CRUD chất liệu; đổi mật khẩu khách (gồm xác nhận không khớp và giữ phiên sau reload).
- Đã sửa thiếu AccountFrame/menu tài khoản ở trang Đánh giá của tôi và Đổi mật khẩu khách. Đã chạy lại toàn bộ 14 tests sau khi sửa.
- Ảnh kiểm tra bổ sung: account-password-1440.png, account-password-390.png, admin-password-1440.png, admin-password-390.png trong test-results.
- Đây là phạm vi kiểm thử tự động đã chạy, không khẳng định đã bao phủ mọi tổ hợp dữ liệu/validation hoặc mọi thiết bị thật.

### Lỗi phát hiện và đã sửa

- Đổi mật khẩu gọi restoreSession làm admin layout unmount, mất thông báo thành công: dùng user/token do endpoint đổi mật khẩu trả về để cập nhật phiên trực tiếp.
- Chưa có tài khoản ngân hàng nhưng checkout vẫn cho chọn chuyển khoản: vô hiệu hóa lựa chọn khi policies.bankTransfer rỗng; đơn chuyển khoản cũ có thông báo liên hệ cửa hàng.
- HTML phiếu nhập tràn ngang mobile: thêm viewport, vùng cuộn bảng, header responsive; bản in dùng cột cố định và xuống dòng SKU.
- Chi tiết sản phẩm mới không hiện tên chất liệu vì BE dùng materialGroup: thêm fallback theo materialGroup.name.
- Chọn biến thể làm giá xuất hiện hai lần: chỉ giữ giá chính và dòng số lượng tồn.

### Những phần còn phụ thuộc môi trường thật

- Chưa có số tài khoản/ngân hàng/chủ tài khoản thật. Muốn bật chuyển khoản, điền STORE_BANK_NAME, STORE_BANK_ACCOUNT_NUMBER, STORE_BANK_ACCOUNT_NAME trong .env BE rồi tạo lại container. Đã kiểm tra xử lý khi thiếu cấu hình; chưa thử chuyển tiền thật.
- Đã tạo và kiểm tra bố cục bản PDF; chưa in giấy trên máy in vật lý.
- Đã kiểm desktop/mobile giả lập bằng Edge; chưa thử trên điện thoại thật hoặc các trình duyệt khác. Không có ảnh baseline để xác nhận giao diện cũ giống từng pixel.
- Cổng demo là 5175; cổng 5173 từng bị chiếm. Không dừng tiến trình không xác định.

## Bạn kiểm tra cuối

Mở http://127.0.0.1:5175, đăng nhập admin `0900000001` hoặc khách `0900000011`; mật khẩu `Demo@12345`.

1. Khách: logo/Trang chủ → danh mục Quần → bộ lọc → sản phẩm → màu/size/gợi ý size → giỏ tick/số lượng → checkout/địa chỉ/voucher → đặt đơn → đơn của tôi → hủy nếu còn điều kiện.
2. Admin: tạo sản phẩm + ảnh + chất liệu/công dụng → tạo biến thể → nhập hàng → đăng bán → mở tab khách và kiểm danh mục/giá/chi tiết.
3. Admin: bảng size thêm dòng; chiến dịch chọn tất cả danh mục; tồn kho gõ tìm tự chạy; báo cáo đổi kỳ và mở CSV bằng Excel.
4. Khách có đơn giao: xem danh sách chờ đánh giá → chọn sao; trang Hủy/Trả hàng → tạo trả hàng. Admin tiếp tục luồng trả hàng nếu bạn muốn nghiệm thu toàn bộ nghiệp vụ.

Dữ liệu QA riêng có thể hiện trong danh sách admin/lịch sử: sản phẩm, danh mục, NCC được ẩn; phiếu hoàn tất và đơn đã hủy được giữ để đối chiếu. Không tự commit. BE có thay đổi local `src/AuthApi/Program.cs` cho `/api/auth/me` và `Features/Purchasing/GoodsReceiptPrinter.cs` cho bản in responsive; cần mang cùng thay đổi FE khi chia sẻ cho team.
