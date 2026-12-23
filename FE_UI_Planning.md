# Themis Fashion Studio — đặc tả FE thương mại điện tử thời trang

Trạng thái: **đặc tả và nhật ký triển khai FE phía khách hàng**, cập nhật 19/10/2026. C01–C15 có route trong React/Vite/TypeScript; A01–A14 là backlog quản trị. Cửa hàng hiển thị với tên **Themis Fashion Studio** và chỉ có một chế độ mua sắm. Dữ liệu hiện lưu trong trình duyệt; thông tin kỹ thuật nằm ở README, không xuất hiện trong giao diện khách. File này không tự sửa PTYC hay DB đã báo cáo.

## 1. Nguồn và phạm vi

- PTYC: [Báo cáo phân tích yêu cầu và Business Analysis](https://docs.google.com/document/d/1Em27nbGtUA5pnxycNpFuXqX-wOml-ljrIH8b34GadJ4/edit?tab=t.0), gồm FR01–FR22, QĐ01–QĐ11 và BM01–BM11.
- DB báo cáo lần 2: `D:\Downloads\db.txt` và ảnh ERD do nhóm cung cấp. Ảnh và file txt thể hiện cùng bộ bảng; dùng file txt để đối chiếu tên trường.
- Stack mục tiêu: React FE, .NET API, MongoDB. Phase demo UI dùng dữ liệu giả lập, chạy local/Vercel, nhưng định nghĩa dữ liệu FE phải dễ chuyển sang API sau này.
- Phạm vi demo báo cáo: storefront, tài khoản khách, chọn sản phẩm, giỏ, checkout, đơn, hủy, đánh giá, yêu cầu trả/hoàn và trạng thái giao thất bại nhìn từ phía khách. **Không dựng trang quản trị/dashboard trong phase này.** Không làm thanh toán, hoàn tiền hay vận chuyển thật.

### Ranh giới giữa nguồn yêu cầu và đề xuất

PTYC là nguồn yêu cầu đã báo cáo. Ý kiến giảng viên về trả/hoàn và khách không nhận hàng là **yêu cầu bổ sung**. Các chính sách demo tại §8 là quyết định triển khai FE để không chặn việc code, nhưng chưa phải chính sách chính thức của hệ thống .NET/MongoDB. FR13–FR18 và FR20 thuộc nghiệp vụ quản trị nên được ghi nhận/truy vết nhưng hoãn giao diện đến sau báo cáo UI; FR19 chỉ cần phần khách áp coupon trong phase này.

## 2. Phase 0 — Khảo sát 5 website

| Website | Quan sát có ích cho demo | Mảnh thiết kế chọn dùng |
|---|---|---|
| [UNIQLO](https://www.uniqlo.com/vn/vi/men/t-shirts-sweat-and-fleece/t-shirts) | Danh sách có lọc size, màu, giá, còn hàng và sắp xếp; [chi tiết](https://www.uniqlo.com/vn/vi/products/E434163-000/00) cho chọn biến thể trước khi thêm giỏ. | Bố cục catalog thoáng, filter/sort rõ, trạng thái hết hàng ngay tại size-màu. |
| [Kenta](https://kenta.vn/products/ao-thun-polo-soc-ngang-cotton-atp0051) | Trang sản phẩm có SKU, giá, chọn kích thước/màu, hướng dẫn size, giỏ và sản phẩm liên quan. | Header gọn và trang chi tiết tập trung vào ảnh + khối mua, ít chi tiết trang trí. |
| [CANIFA](https://canifa.com/ao-phong?page=1&sizeguide=nam) | Danh mục rộng và lọc màu trên danh sách sản phẩm. | Card ảnh sản phẩm và cách chia nhóm filter rõ ràng; Themis không đưa màu vào sidebar vì số màu tăng theo biến thể. |
| [YODY](https://yody.vn/product/ao-thun-nam-co-tron-cotton-phien-ban-premium) | Chi tiết có ảnh theo biến thể, chọn màu/size, hướng dẫn size và thông tin đổi trả. | Gallery và thông tin chọn size/đổi trả gần quyết định mua. |
| [Coolmate](https://www.coolmate.me/product/ao-thun-nam-cotton-compact-chong-nhan?color=den) | Hướng dẫn size và chính sách đổi trả nằm ngay trong trang sản phẩm. | Nội dung hỗ trợ mua và đường dẫn/chính sách đổi trả dễ tìm; có màn khách tự tạo yêu cầu trả. |

**Nguyên tắc ghép nối:** lấy cấu trúc catalog của UNIQLO/CANIFA, trang chi tiết gọn của Kenta/YODY, cách đặt thông tin hỗ trợ của Coolmate; tái tạo các mẫu bố cục bằng component của Themis. Header, button, typography và khoảng cách dùng cùng một hệ thiết kế trắng + navy. Ảnh thời trang được tải trực tiếp từ trang sản phẩm của Kenta, YODY và Coolmate, lưu cục bộ cùng URL nguồn trong manifest; không dùng công cụ tạo ảnh, logo thương hiệu khác, source code hay chính sách của các website. Mỗi site tham khảo có neutral đen/trắng và màu nhận diện riêng; Themis dùng **trắng + xanh navy làm hai màu chủ đạo**, chữ gần đen và màu trạng thái chỉ để truyền nghĩa; token cụ thể ở §9.

### 2.1 Ma trận khảo sát theo loại màn (kiểm tra 18/10/2026)

Ký hiệu **Q**: đã quan sát trang công khai; **C**: có liên kết hoặc nội dung công khai nhưng chưa kiểm tra tương tác đăng nhập/đặt hàng; **—**: không xác minh được từ nguồn công khai, không suy diễn giao diện của thương hiệu. Ma trận này là bằng chứng tham khảo bố cục; đặc tả cần code vẫn là C01–C15 ở §10.

| Loại màn | UNIQLO | Kenta | CANIFA | YODY | Coolmate | Áp dụng cho đồ án |
|---|---|---|---|---|---|---|
| Trang chủ/danh mục | C: điều hướng danh mục trên [listing](https://www.uniqlo.com/vn/vi/men/t-shirts-sweat-and-fleece/t-shirts) | C: menu danh mục trên [PDP](https://kenta.vn/products/ao-thun-polo-soc-ngang-cotton-atp0051) | Q: thẻ sản phẩm trên [listing](https://canifa.com/nam/ao-polo-phoi-mau) | C: menu trên [PDP](https://yody.vn/product/ao-thun-nam-co-tron-cotton-phien-ban-premium) | C: menu trên [PDP](https://www.coolmate.me/product/ao-thun-nam-cotton-compact-chong-nhan?color=den) | C01: hero riêng, 4 danh mục, dải sản phẩm; không sao chép logo/banner. |
| Danh sách, tìm/lọc/sort | Q: filter/sort và card sản phẩm trên [listing](https://www.uniqlo.com/vn/vi/men/t-shirts-sweat-and-fleece/t-shirts) | C: card từ [danh mục áo thun](https://kenta.vn/collections/ao-thun) | Q: card ảnh/giá từ [listing](https://canifa.com/nam/ao-polo-phoi-mau) | — | — | C02: sidebar filter desktop, drawer mobile, URL giữ bộ lọc. |
| Chi tiết, biến thể, size | Q: [PDP](https://www.uniqlo.com/vn/vi/products/E434163-000/00) | Q: gallery/SKU/size trên [PDP](https://kenta.vn/products/ao-thun-polo-soc-ngang-cotton-atp0051) | — | Q: chọn size và hỗ trợ trên [PDP](https://yody.vn/product/ao-thun-nam-co-tron-cotton-phien-ban-premium) | Q: chọn size/đổi trả trên [PDP](https://www.coolmate.me/product/ao-thun-nam-cotton-compact-chong-nhan?color=den) | C03: gallery, SKU, swatch, size chart cạnh size, giá/tồn theo variant. |
| Giỏ hàng | — | C: có CTA giỏ từ PDP | — | — | — | C04 theo PTYC BM04 và UX chung; không nhận là bản sao site nào. |
| Checkout/thanh toán | — | — | — | — | — | C05–C06 theo PTYC BM05–06, policy demo §8. |
| Tài khoản/địa chỉ | — | — | — | — | — | C07–C10 theo FR07–08 và DB users/addresses. |
| Lịch sử/chi tiết đơn | — | C: có link kiểm tra đơn trên PDP/footer | — | — | — | C11–C12 theo FR11–12, snapshot đơn và status history. |
| Trả hàng/hoàn tiền | — | C: có [chính sách đổi hàng](https://kenta.vn/pages/chinh-sach-doi-hang) | — | C: thông tin đổi trả trên PDP | C: thông tin đổi trả trên PDP | C13–C14 là yêu cầu bổ sung của giảng viên; chính sách 7 ngày là giả định demo, không sao chép thương hiệu. |

Ảnh demo lấy từ trang sản phẩm thời trang, lưu cục bộ cùng manifest nguồn. Tên seed được viết lại ngắn gọn theo kiểu dáng để người xem phân biệt, không dùng logo hay chép mô tả bán hàng. Khi chuyển sang BE, URL ảnh do catalog API cung cấp; ảnh demo chỉ là fallback cho chế độ mock.

## 3. Đối chiếu PTYC và DB: điểm thiếu cần xử lý

| Mức | Phát hiện | Tác động đến UI / dữ liệu | Đề xuất cho BE/DB sau báo cáo |
|---|---|---|---|
| Bắt buộc trước khi đặc tả luồng | Chưa có return request, return item, hoàn tiền, quyết định kiểm hàng. | Không thể giải thích đơn nào được trả, trả từng phần hay toàn bộ, số tiền hoàn. | Bổ sung `return_requests`, `return_items`, `refunds` hoặc cấu trúc MongoDB tương đương; liên kết `order_id`, `order_item_id`, số lượng, lý do, bằng chứng, quyết định, số tiền và mốc thời gian. |
| Bắt buộc trước khi đặc tả luồng | `orders.status` và `order_status_history` chưa thể hiện các lần giao, giao thất bại, khách từ chối nhận, hàng quay về kho. | Admin thiếu luồng xử lý “bom hàng”, khách không có trạng thái theo dõi phù hợp. | Có `shipments` / `delivery_attempts` hoặc sự kiện giao hàng: lý do, bằng chứng, người cập nhật, lần giao, trạng thái hoàn về, phí phát sinh. Không gộp từ chối nhận với khách chủ động hủy trước giao. |
| Cao | FR21–FR22 và BM11 có trong PTYC nhưng DB chưa có tương tác khách hàng hay kết quả gợi ý. | UI gợi ý AI có thể demo bằng mock, song chưa có đường dữ liệu để implement. | Bổ sung `customer_events` (view/search/add-to-cart/purchase với time, product, user/session và consent), `recommendation_results` nếu cần lưu/cached; xác định quy tắc quyền riêng tư. |
| Cao | ERD dùng khóa `int`, `Ref` kiểu quan hệ, trong khi BE nêu MongoDB. | FE dễ bị khóa vào dạng ID/quan hệ không khớp document API. | Xem ERD là logical model; thiết kế document/collection, `_id`, unique index, embed/reference, snapshot và transaction trước khi chốt API. FE dùng ID dạng string. |
| Cao | `carts.user_id` nullable nhưng thiếu định danh phiên; BM04 nói khách/phiên. | Demo giỏ khách vãng lai và chuyển giỏ lúc đăng nhập chưa rõ. | Chốt guest cart bằng session ID/local storage, quy tắc merge và thời gian hết hạn. |
| Cao | `order_status_history` lưu trạng thái đơn nhưng thiếu lịch sử payment/refund và biến động kho. | Khó giải thích hoàn tiền, giữ/nhả tồn khi hủy, giao thất bại hoặc trả. | Bổ sung payment transaction và inventory movement / audit; chốt lúc reserve, trừ và nhập lại tồn. |
| Trung bình | `product_images` chỉ gắn sản phẩm, thiếu thứ tự/ảnh đại diện và mapping màu. | Đổi màu khó đổi đúng gallery. | Thêm `sort_order`, `is_primary`, `variant_id` hoặc `color_id` khi ảnh theo màu. |
| Trung bình | `products` thiếu slug; category có slug. | URL chi tiết khó thân thiện, khó chia sẻ. | Thêm slug ổn định và unique; hoặc dùng ID trong URL. |
| Trung bình | Coupon có tổng lượt dùng nhưng chưa rõ giới hạn mỗi người, dùng lại sau hủy/hoàn. | Màn áp mã dễ hiển thị điều kiện sai. | Chốt giới hạn mỗi user, điều kiện sản phẩm/danh mục, thời điểm ghi nhận/release lượt dùng và snapshot giảm giá. |
| Trung bình | Review liên kết order item nhưng chưa có duy nhất một review/mục, quyền review sau giao, ảnh review. | Có thể review sai đơn hoặc nhiều lần nếu không ràng buộc. | Chốt điều kiện review, uniqueness, moderation; ảnh review là mở rộng. |
| Trung bình | `users.role` là text; báo cáo nêu Admin và nhân viên. | Màn admin cần quyền khác nhau nhưng chưa có ma trận quyền. | Chốt role/permission tối thiểu: admin, staff xử lý đơn, customer. |
| Trung bình | Dashboard doanh thu không định nghĩa đơn nào được tính, hoàn tiền trừ ra sao. | Mock số liệu dễ không nhất quán với bảng đơn. | Định nghĩa KPI: gross, paid, refund, net, thời gian và trạng thái được tính. |
| Trung bình | FR01 nói nội dung do admin cấu hình nhưng DB không có banner/section content. | Hero trang chủ phải mock hoặc hardcode. | Chốt có cần quản trị banner/featured collection hay chỉ cấu hình tĩnh FE. |

### Ràng buộc dữ liệu tối thiểu nên có

- Số điện thoại đăng nhập, category slug, product slug (nếu dùng), SKU, coupon code, order code phải unique; tổ hợp `(productId, sizeId, colorId)` phải unique. Email có trong ERD logic nhưng chưa thuộc FE hiện tại.
- Giá, số lượng, rating, hạn coupon phải được validate ở BE; số lượng khả dụng = `quantity_on_hand - quantity_reserved` và không âm.
- `order_items` đã có snapshot tên/SKU/size/màu/giá: giữ nguyên sau khi sản phẩm đổi. Nên có snapshot ảnh để lịch sử đơn vẫn hiển thị được.
- Không dùng tên trạng thái tự do ở FE. Cần một danh mục trạng thái thống nhất cho order, payment, shipment, return và refund.
- MongoDB: index các truy vấn danh mục, trạng thái sản phẩm, SKU, số điện thoại, order code, `(userId, placedAt)`, `(orderId, changedAt)`; quyết định embed/reference dựa trên luồng đọc/ghi và giới hạn document.

## 4. Phạm vi màn hình của báo cáo UI

### 4.1 Vai trò và cấu trúc

- **Khách vãng lai:** xem/tìm/lọc sản phẩm, xem chi tiết, dùng giỏ tạm; checkout yêu cầu đăng nhập theo quy tắc demo §8.
- **Khách hàng:** tài khoản, địa chỉ, checkout, lịch sử đơn, hủy theo trạng thái, đánh giá, tạo và theo dõi yêu cầu trả/hoàn.
- **Admin/nhân viên:** chưa có giao diện ở báo cáo UI. Vận hành catalog, tồn kho, đơn, giao thất bại, trả/hoàn, coupon, khách hàng và báo cáo là scope sau báo cáo.
- Phase UI chỉ dựng storefront và account layout. Khách chuyển tài khoản bằng đăng xuất/đăng nhập; không có nút chuyển chế độ hoặc chuyển sang admin.

### 4.2 Danh mục màn hình và route đề xuất

Mỗi route dưới đây có thể chứa modal/drawer; không cần tạo route cho mỗi thao tác. Ký hiệu `M` là màn chính cho báo cáo, `S` là màn hỗ trợ. **Chỉ C01–C15 là danh sách phải code trong phase báo cáo.** A01–A14 bên dưới là backlog tham khảo để giữ liên hệ PTYC/DB; không code route, menu, guard hay trang trống cho chúng ở phase này.

| ID | Route | Mức | Nội dung chính, điều khiển và dữ liệu | FR/BM / nguồn DB |
|---|---|---|---|---|
| C01 | `/` | M | Hero, danh mục, mới/nổi bật, gợi ý sản phẩm, header search/cart/account. Card có ảnh, tên, giá, màu, tình trạng. | FR01, FR21; products, categories, variants |
| C02 | `/products` | M | Grid, từ khóa, lọc danh mục/size/chất liệu/phù hợp cho/giá/còn hàng, sort, số kết quả, pagination, clear filter. URL giữ filter; màu chỉ ở card và C03. | FR02–04 với điều chỉnh bộ lọc màu theo yêu cầu nhóm; products, categories, variants, inventory; cần thêm facet sản phẩm vào DB |
| C03 | `/products/:productId` | M | Gallery, tên, giá theo biến thể, màu, size, tồn, số lượng, thêm giỏ, size chart gồm chiều cao/cân nặng và số đo, bảng chất liệu/phù hợp/bảo quản, đánh giá, sản phẩm liên quan. Nút disabled khi chưa chọn hoặc hết hàng. | FR05–06, FR21; BM02–03; products, variants, images, inventory, size_charts, reviews; trường mô tả và gợi ý size cần bổ sung DB |
| C04 | `/cart` | M | Dòng hàng theo biến thể, sửa số lượng, xóa, tạm tính, lỗi tồn/giá thay đổi, checkout. Có empty state. | FR09; BM04, BM08; carts, cart_items, inventory |
| C05 | `/checkout` | M | Chọn/thêm địa chỉ, người nhận, phương thức thanh toán mock, coupon, tạm tính/ship/giảm/tổng, ghi chú, xác nhận. | FR10, FR19; BM05–06, BM09; addresses, orders, order_items, coupons |
| C06 | `/checkout/success/:orderCode` | M | Mã đơn, tổng, trạng thái thanh toán/đơn, CTA xem đơn/tiếp tục mua. | FR10–11; orders |
| C07 | `/login` | S | Số điện thoại, mật khẩu, lỗi đăng nhập; link đăng ký. Khôi phục mật khẩu qua SMS thuộc BE phase sau. | FR07; users |
| C08 | `/register` | S | Họ tên, số điện thoại, mật khẩu, xác nhận, validation. | FR07; BM01; users |
| C09 | `/account/profile` | S | Thông tin tài khoản, chỉnh sửa, trạng thái. | FR08; BM01; users |
| C10 | `/account/addresses` | S | Danh sách, thêm/sửa/xóa/đặt mặc định; form tỉnh/quận/phường. | FR08; BM01; addresses |
| C11 | `/account/orders` | M | Tab/bộ lọc trạng thái, danh sách đơn với mã/ngày/tổng/trạng thái, mở chi tiết. | FR11; BM05; orders |
| C12 | `/account/orders/:orderCode` | M | Timeline trạng thái, item snapshot, giá, địa chỉ snapshot, payment, nút hủy khi hợp lệ, đánh giá sau hoàn tất, tạo yêu cầu trả khi đủ điều kiện. | FR11–12; BM05–06; orders, order_items, status_history |
| C13 | `/account/returns` | M | Danh sách yêu cầu trả/hoàn, trạng thái, số tiền dự kiến/đã hoàn, link chi tiết. | Yêu cầu bổ sung; DB chưa có |
| C14 | `/account/returns/:returnId` | M | Item trả, số lượng, lý do, mô tả, ảnh bằng chứng mock, timeline duyệt/nhận/kiểm/hoàn; chỉ dẫn gửi hàng. Form tạo có thể là drawer từ C12. | Yêu cầu bổ sung; DB chưa có |
| C15 | `/account/reviews` | S | Đơn đủ điều kiện đánh giá, rating/comment, trạng thái duyệt; form có thể mở từ C12. | FR05 / product_reviews; đề xuất bổ sung FR riêng |
| A01 | `/admin` | Hoãn | KPI số đơn, doanh thu, đơn cần xử lý, hàng sắp hết, yêu cầu trả; bảng hoạt động gần đây, bộ lọc thời gian. | FR20; BM10; orders, order_items, inventory |
| A02 | `/admin/products` | Hoãn | Bảng ảnh/tên/danh mục/giá/status, tìm/lọc, thêm/sửa/ẩn. | FR14; BM02; products |
| A03 | `/admin/products/new` và `/admin/products/:id/edit` | Hoãn | Form thông tin, ảnh, chất liệu, size chart, bảng biến thể SKU/size/màu/giá/trạng thái/tồn; validation trùng tổ hợp. | FR14–16; BM02–03; products, images, variants, inventory |
| A04 | `/admin/categories` | Hoãn | Bảng danh mục, thứ tự, status, form thêm/sửa, xác nhận ẩn. | FR13; BM07; categories |
| A05 | `/admin/size-charts` | Hoãn | Bảng chart theo danh mục, edit các dòng số đo. | FR06, FR14; size_charts, size_chart_items |
| A06 | `/admin/inventory` | Hoãn | Bảng SKU, biến thể, on hand, reserved, available, threshold, cảnh báo; form điều chỉnh. | FR16; BM08; inventory |
| A07 | `/admin/orders` | Hoãn | Bảng mã/ngày/khách/tổng/payment/status, search/filter, badge việc cần làm. | FR17; BM05; orders |
| A08 | `/admin/orders/:orderCode` | Hoãn | Snapshot đơn, item, thanh toán, địa chỉ, timeline, đổi trạng thái hợp lệ, ghi chú. Hành động giao thất bại/từ chối nhận mở modal có lý do và kết quả xử lý. | FR17 + yêu cầu bổ sung; orders, order_items, status_history; shipment gap |
| A09 | `/admin/returns` | Hoãn | Bảng yêu cầu trả/hoàn, lọc trạng thái, số ngày chờ, người xử lý. | Yêu cầu bổ sung; DB chưa có |
| A10 | `/admin/returns/:returnId` | Hoãn | Item, lý do/bằng chứng, duyệt/từ chối, xác nhận nhận hàng/kiểm hàng, số tiền hoàn, timeline, điều chỉnh tồn. | Yêu cầu bổ sung; DB chưa có |
| A11 | `/admin/coupons` | Hoãn | Bảng mã, loại/giá trị/đơn tối thiểu/thời gian/lượt/status; form tạo/sửa. | FR19; BM09; coupons |
| A12 | `/admin/customers` | Hoãn | Bảng tên/số điện thoại/trạng thái/số đơn; chi tiết drawer, không hiển thị password hash. | FR18; BM01; users |
| A13 | `/admin/reviews` | Hoãn | Bảng đánh giá và duyệt/ẩn, lọc rating/status. | product_reviews; đề xuất quản trị |
| A14 | `/admin/reports` | Hoãn | Filter ngày/status; KPI, biểu đồ đơn/doanh thu, top sản phẩm, bảng tồn thấp, ghi chú cách tính. | FR20; BM10; orders, order_items, inventory |

Tổng báo cáo UI: **15 nhóm màn khách C01–C15**. 14 nhóm màn admin A01–A14 được giữ như backlog sau báo cáo (A03 có hai URL new/edit). Không tính form/modal dùng chung là màn riêng. Chi tiết màn khách ở §10.1; §10.2 chỉ để dành cho phase quản trị sau này.

### 4.3 Các luồng click cần demo

1. **Mua hàng:** C01 → C02 (lọc) → C03 (màu/size/size chart) → C04 → C05 → C06 → C12.
2. **Tài khoản:** C07/C08 → C09 → C10 → C05; từ C11 → C12.
3. **Hủy:** C12 → modal lý do → trạng thái/historical event cập nhật trong mock; nút chỉ hiện khi trạng thái cho phép.
4. **Trả/hoàn:** C12 (đơn đã giao) → form chọn item/số lượng/lý do → C14 trạng thái `requested`; C13/C14 cũng có các case seed chờ nhận/chờ hoàn/đã hoàn để trình bày vòng đời mà không cần trang admin.
5. **Khách không nhận:** từ C11 mở đơn seed `delivery_failed`/`returned_to_seller` ở C12, xem lý do, số lần giao, lịch sử hoàn về và trạng thái thanh toán/hoàn tiền. Không có thao tác admin trong phase này.
6. **Catalog:** C01 → C02 lọc/search → C03 xem ảnh, màu/size, stock và size chart; dữ liệu catalog dùng seed cố định.
7. **Khuyến mãi:** C05 nhập mã mock hợp lệ/không hợp lệ → tổng tiền đổi và C12 lưu snapshot; chưa có màn tạo coupon.
8. **Gợi ý:** tương tác C02/C03/C04 → C01/C03 hiển thị khối “Gợi ý cho bạn” mock, có nhãn demo; chỉ hiển thị sản phẩm đang bán/còn khả dụng.

### 4.4 Trạng thái và hành vi UI tối thiểu

- Mỗi list/form có loading mock ngắn, empty state, lỗi hợp lệ và success feedback. Tránh nút bấm không phản hồi; nút chưa triển khai phải được ẩn hoặc ghi rõ “demo”.
- Sản phẩm hết hàng: size/màu disabled, không cho thêm giỏ. Giỏ vượt tồn: hiển thị cảnh báo và yêu cầu sửa trước checkout.
- Giá/stock trong C05 được kiểm tra lại bằng mock service trước đặt hàng. Đơn thành công tạo mã đơn và snapshot để có thể mở ở C11/C12.
- Các thao tác của khách (giỏ, địa chỉ, đặt hàng, hủy, tạo yêu cầu trả, đánh giá) phải cập nhật dữ liệu xuyên màn, không chỉ bật toast. Trạng thái vận hành khác được minh họa bằng seed.
- Responsive: toàn bộ storefront/account trên desktop và mobile; bảng đơn/return thu gọn thành card hoặc scroll ngang có chủ đích.
- Deep link/reload các route hoạt động khi deploy Vercel; có 404 rõ ràng.

## 5. Nghiệp vụ bổ sung và ranh giới với PTYC/DB

### 5.1 Vòng đời đơn/giao hàng áp dụng cho demo

`pending → confirmed → packing → shipping → delivered` là đường thành công. Nhánh `pending/confirmed → cancelled` theo quyền và thời điểm. Khi giao: `shipping → delivery_failed` (có reason và attempt), sau đó `shipping` để giao lại hoặc `returning_to_seller → returned_to_seller`. Trạng thái `customer_refused` là **lý do của lần giao thất bại**, không nên thay toàn bộ lịch sử đơn bằng một nhãn “bom hàng”. Khi hàng về, kiểm đếm rồi mới nhập lại tồn. Thanh toán COD chưa thu; đơn trả trước cần nhánh refund riêng.

### 5.2 Trả/hoàn áp dụng cho demo

Tạo yêu cầu sau `delivered`, chọn từng `order_item` và số lượng ≤ phần chưa trả; lưu lý do, mô tả và ảnh nếu có. Vòng đời hiện hành là `requested → awaiting_return → received → refund_pending → refunded`, hoặc `requested/received → rejected`, theo §11. Sự kiện duyệt và kiểm hàng nằm trong timeline, không là trạng thái trung gian. Quy tắc thời hạn, số tiền và điều kiện được chốt cho demo ở §8; khi nhóm cập nhật PTYC/DB chính thức thì điều chỉnh bản này tương ứng.

### 5.3 Các quyết định có thể thay đổi sau demo

Để code không bị chặn, §8 quyết định tạm thời toàn bộ các điểm trên. Khi nhóm/giảng viên chốt chính sách khác, sửa §8, ma trận trạng thái §11 và dữ liệu mock §12 trước khi đổi code. Không tự suy diễn chính sách của thương hiệu tham khảo thành chính sách đồ án.

## 6. Mock data và cấu trúc FE để nối BE

### 6.1 Hợp đồng dữ liệu FE đề xuất

Định nghĩa type/domain model: `Category`, `Product`, `ProductVariant`, `Inventory`, `SizeChart`, `Cart`, `Address`, `Order`, `OrderItemSnapshot`, `OrderStatusEvent`, `Coupon`, `Review`, `ReturnRequest`, `ReturnItem`, `ShipmentEvent`, `Recommendation`. ID là string; tiền VND là số nguyên ở FE/API, format khi hiển thị. Date dùng ISO 8601. Trạng thái là enum/union thống nhất, không lấy nhãn tiếng Việt làm giá trị lưu.

Trang/component chỉ gọi service interface (`catalogService`, `cartService`, `orderService`, `returnService`...). Phase UI dùng mock adapter và seed data; phase BE thay adapter bằng HTTP client, giữ domain model và view. Chỉ chuyển đổi `_id` MongoDB và DTO .NET ở adapter. Không cho component import trực tiếp dữ liệu mock hoặc phụ thuộc cấu trúc collection MongoDB.

### 6.2 Bộ dữ liệu demo cần chuẩn bị cho màn khách

- 4 danh mục, 17 sản phẩm theo §12.4, mỗi sản phẩm 1–2 màu và 3–4 size; có biến thể hết hàng/sắp hết, một sản phẩm ẩn, bảng size gắn riêng từng sản phẩm.
- 2 khách; 2–3 địa chỉ; 3 coupon (hợp lệ, hết hạn/không đủ điều kiện). Có thể giữ admin/staff trong seed để dùng sau nhưng không hiển thị hoặc cho chọn trong thanh demo phase này.
- 11 đơn theo §12.4 phủ các trạng thái chính; một đơn có nhiều item để demo trả một phần.
- 4 yêu cầu trả seed ở `requested`, `refund_pending`, `refunded`, `rejected` để trình bày từ phía khách mà không cần thao tác admin.
- Đánh giá có rating và trạng thái duyệt seed để C03/C15 hiển thị. Dashboard/report chưa dựng trong phase này.
- Mock event gợi ý không chứa thông tin cá nhân thật và khối gợi ý lọc sản phẩm không còn bán.

### 6.3 Kiến trúc, Git và deployment đề xuất cho phase 2

- React + TypeScript + Vite + React Router; CSS Modules và token CSS ở §9, không bắt buộc UI library. Form dùng HTML semantic, validation ở tầng form/service. Có thể dùng thư viện icon nhỏ nhưng không dùng nhiều bộ component pha trộn.
- Dùng **workspace hiện tại làm Git repo FE**, đặt `package.json`, `src/`, `public/` ở root cạnh file kế hoạch này. Repo đã có commit b5e7127 và remote origin tại https://github.com/vantri206/se310-thesis-FE.git; React + TypeScript + Vite đã được khởi tạo. Phase code làm việc trên checkout này, không khởi tạo Git lại. Repo có `README`, script `dev/build/preview`, `.env.example`, hướng dẫn demo và quy ước branch/PR.
- Hai thành viên chia theo luồng khách: (A) khám phá sản phẩm + giỏ/checkout C01–C06, (B) tài khoản + đơn/trả/đánh giá C07–C15. Thống nhất route, type, layout và mock service trước khi làm đồng thời; tránh cùng sửa một file token/seed mà chưa phối hợp.
- Vercel deploy SPA cần fallback route về `index.html`; biến môi trường API base URL để trống/mock trong phase UI. Không đưa credential hay dữ liệu thật lên repo/deploy.
- Definition of done cho báo cáo: C01–C15 truy cập được; 8 luồng khách ở §4.3 chạy được hoặc có scenario seed rõ ràng; có state lỗi/empty/success; reload deep link hoạt động; desktop/mobile storefront dùng được; README ghi rõ UI mock và phần admin/BE chưa làm.

## 7. Kế hoạch thực hiện theo phase

| Phase | Kết quả cần bàn giao | Điều kiện chuyển phase |
|---|---|---|
| 0 — khảo sát | Bảng 5 website ở §2 và các lựa chọn UI có lý do. | Nhóm đồng ý mức độ tham khảo, không sao chép asset/chính sách. |
| 1 — khóa thiết kế | Chính file này: 15 màn khách, layout, field/action, trạng thái, FR/BM/DB, mock scenario và chính sách demo trả/giao thất bại. Admin giữ ở backlog. | Agent có thể code C01–C15 mà không cần thiết kế lại; nhóm chỉ review giả định §8 nếu muốn đổi chính sách. |
| 2 — FE Git/demo | Repo React chạy local/Vercel; C01–C15 và luồng click khách theo thiết kế; mock service sẵn thay bằng API adapter. | Demo end-to-end checklist khách §13.4 đạt; sau báo cáo mới làm admin và nối .NET/MongoDB. |

### Việc tiếp theo sát nhất

1. Nhóm review các giả định demo §8; nếu chưa phản hồi, agent vẫn dùng các giá trị đã nêu trong file.
2. Khi người dùng yêu cầu **implement**, khởi tạo FE repo và chia phần việc theo §13. Không cần thiết kế lại màn/field/flow.

## 8. Quy tắc demo cố định để agent code không phải hỏi lại

Các giá trị ở đây là **cấu hình nghiệp vụ tạm thời cho FE** và cần BE xác nhận trước khi vận hành. Giao diện mua sắm trình bày chúng như chính sách của Themis; phần nguồn gốc/cách reset nằm trong README. Các trường `status` lưu bằng mã tiếng Anh, label UI bằng tiếng Việt.

| Chủ đề | Quyết định cho demo |
|---|---|
| Thị trường | Tiếng Việt, VND, địa chỉ Việt Nam; format tiền `vi-VN`, ngày `dd/MM/yyyy HH:mm`. Múi giờ hiển thị `Asia/Ho_Chi_Minh`; dữ liệu lưu ISO UTC. |
| Đăng nhập | Khách vãng lai xem catalog và thêm giỏ. Checkout yêu cầu đăng nhập; sau login quay lại checkout. Giỏ khách lưu `localStorage`, merge theo `variantId` khi login, cộng số lượng rồi chặn ở mức tồn khả dụng; nếu trùng biến thể báo số lượng được giữ. |
| Tài khoản thử nghiệm | Đăng xuất trong Hồ sơ rồi đăng nhập Guest/Minh Tiến/Trần Bình; không có Staff/Admin. Mỗi customer chỉ thấy đơn/địa chỉ/review/return của mình. Dữ liệu đăng nhập nội bộ chỉ dành cho giai đoạn FE trước khi có BE. |
| Thanh toán | Hai lựa chọn `COD` và `Chuyển khoản ngân hàng`; chưa tích hợp ngân hàng. Đơn mới COD là `unpaid`; chuyển khoản là `pending`. Các đơn seed có thể mang trạng thái `paid/refund_pending/refunded` để trình bày lịch sử, còn khách không có nút xác nhận thanh toán. Quy trình admin sẽ được nối sau báo cáo. |
| Phí vận chuyển | 30.000đ cho đơn dưới 500.000đ; miễn phí từ 500.000đ sau giảm giá. Đây là rule mock riêng; tóm tắt checkout luôn hiện cách tính. |
| Coupon | Một mã mỗi đơn; tính trên subtotal sản phẩm trước phí ship. Loại `percent` có `maxDiscountAmount` mock hoặc `fixed`; giảm không vượt subtotal. Kiểm tra hiệu lực, đơn tối thiểu, lượt còn lại, một lần/khách. Coupon chỉ tăng usage khi đặt hàng thành công; hủy đơn trước giao thì trả lượt, trả hàng sau giao không trả lượt. |
| Hủy đơn | Customer chỉ hủy `pending` hoặc `confirmed`, bắt buộc lý do. Hủy nhả phần tồn đã reserve, hoàn lượt coupon trước giao và giữ snapshot đơn. Các hành động hủy của admin sau báo cáo. |
| Tồn kho | Khi khách đặt hàng: `quantity_reserved += qty`; khi khách hủy trước giao: giảm reserved. Các thay đổi khi shipping/hàng quay về được phản ánh trong đơn seed, chưa có thao tác admin để sinh chúng. Không cho số âm. Transaction thực do BE quyết định. |
| Giao thất bại | Đơn seed ghi từng lần giao với reason: không liên lạc được / sai địa chỉ / khách hẹn lại / khách từ chối / khác. Tối đa **2 lần** thử là giả định nghiệp vụ. C12 hiển thị số lần, lý do, `delivery_failed`, `returning_to_seller` hoặc `returned_to_seller` và trạng thái hoàn tiền nếu có. Khách không thao tác để chuyển trạng thái; không tự khóa tài khoản khách. |
| Trả hàng | Đơn `delivered`, trong **7 ngày** kể từ mốc giao; được chọn một hoặc nhiều dòng và số lượng từng dòng. Lý do: sai size, sai hàng, lỗi sản phẩm, đổi ý, khác. Mô tả tối thiểu 10 ký tự; ảnh bằng chứng là tùy chọn trong mock (chỉ preview/local, không upload thật). Tổng số lượng trả trên mọi yêu cầu không vượt số đã mua. Sản phẩm cần chưa sử dụng, còn nhãn; đây là text demo. |
| Tiền hoàn | `estimatedRefund` tính `unitPrice*qty - allocatedItemDiscount` theo snapshot dòng hàng; phí ship gốc không hoàn. Return mới tạo giữ `requested`, không hoàn tiền tự động. Seed có các case `refund_pending/refunded` để hiển thị; không nhập số tài khoản thật trong UI báo cáo. |
| Trả không đạt | Seed có case `rejected` với lý do; khách thấy lý do và hướng liên hệ shop giả lập. Không có nút admin duyệt/từ chối trong phase này. |
| Đánh giá | Chỉ item thuộc đơn `delivered`, tối đa một review cho mỗi `orderItemId`; rating 1–5 và comment 10–500 ký tự. Review mới `pending`; review published có sẵn trong seed để hiển thị trên C03. |
| Gợi ý sản phẩm | Khối “Gợi ý cho bạn” xếp theo category đã xem/thêm giỏ, loại sản phẩm ẩn/hết hàng; fallback sản phẩm được quan tâm. Chỉ ghi event mock khi customer bật công tắc “Cho phép dùng hoạt động mua sắm để gợi ý” trong profile; Guest chỉ có gợi ý phổ biến. Chưa tích hợp mô hình AI. |
| Báo cáo admin | Chưa có màn KPI/biểu đồ/CSV ở phase này. Công thức doanh thu và hoàn tiền sẽ chốt khi triển khai dashboard sau báo cáo, không phải việc của agent code C01–C15. |

## 9. Thiết kế giao diện dùng chung

### 9.1 Hướng thị giác và token

Phong cách cửa hàng thời trang phổ thông: sạch, nhiều khoảng trắng, ảnh sản phẩm là trọng tâm, dễ đọc khi trình chiếu. **Hai màu chủ đạo là trắng và xanh navy đậm**; chữ gần đen và xám là màu trung tính. Màu xanh dùng cho CTA, link, focus và footer; không trộn thêm đỏ/cam làm màu thương hiệu thứ hai. Đỏ/xanh lá/vàng chỉ dùng có tiết chế cho trạng thái lỗi/thành công/cảnh báo. Không dùng gradient sặc sỡ hay animation phức tạp.

| Token | Giá trị | Cách dùng |
|---|---|---|
| `--color-primary` | `#17324D` | CTA chính, link, focus, footer |
| `--color-primary-hover` | `#244B70` | Hover/focus CTA |
| `--color-bg` | `#F7F7F5` | Nền phụ cho section/card, vẫn giữ tổng thể trắng |
| `--color-surface` | `#FFFFFF` | Card, form, bảng, modal |
| `--color-text` | `#1B1D20` | Chữ chính và giá sản phẩm |
| `--color-muted` | `#66717D` | Phụ đề, placeholder |
| `--color-border` | `#DDE2E6` | Border/đường chia |
| `--color-success` | `#217A55` | Thành công/đã giao/đã hoàn |
| `--color-warning` | `#A36510` | Chờ xử lý, tồn thấp |
| `--color-danger` | `#B43F3F` | Lỗi, hủy/từ chối |
| `--color-info` | `#2765A0` | Đang giao/đang xử lý |

Font: system stack `"Segoe UI", Arial, sans-serif` cho toàn bộ giao diện và heading tiếng Việt; không phụ thuộc CDN hoặc serif fallback thiếu dấu. Base 16px, line-height 1.5; H1 32/40 desktop và 26/34 mobile, H2 24/32, H3 20/28, body 16/24, chú thích 14/20. Font weight 400/500/600/700. Spacing theo bội 4: 4/8/12/16/24/32/48/64px. Radius 8px cho input/button, 12px card/modal. Shadow rất nhẹ cho card nổi.

Container storefront max 1280px, padding ngang 32px desktop và 16px mobile. Header trắng gồm logo trái, tìm kiếm giữa, tài khoản/giỏ bên phải trên hàng 79px và danh mục ở hàng 46px; mobile có icon mở tìm kiếm và menu. Grid sản phẩm 4 cột desktop, 2 cột tablet/mobile. Bảng đơn/return chuyển card hoặc scroll ngang ở <900px. Breakpoint chính: 600, 900, 1200px.

### 9.2 Mẫu bố cục

```text
Storefront desktop: [logo | tìm kiếm | tài khoản | giỏ] / [danh mục]
                    [breadcrumb] [title + lead]
                    [content max 1280] [footer: trợ giúp/chính sách demo]
Storefront mobile:  [logo | tìm kiếm | tài khoản | giỏ | menu]
                    [search mở toàn chiều rộng] [content] [footer]
```

Danh sách dùng filter toolbar phía trên và sidebar trên desktop nếu có >3 nhóm lọc; trên mobile mở filter trong drawer. Form checkout 2 cột 8/4 desktop, 1 cột mobile. Chi tiết sản phẩm: gallery 55%, khối mua 45% desktop; mobile gallery trên, khối mua dưới. Mỗi màn có breadcrumb, H1, mô tả ngắn nếu cần, một CTA chính rõ ràng.

### 9.3 Component và hành vi chuẩn

| Component | Đặc tả |
|---|---|
| Button | Cao 44px, padding ngang 16–20px; `primary`, `secondary`, `outline`, `danger`, `text`. Một CTA chính/section. Disabled có lý do gần nút, không chỉ giảm opacity. |
| Textbox/Textarea | Label nằm trên, dấu `*` cho required, hint và lỗi dưới field; cao 44px, textarea min 100px. Dùng `type=tel/number` phù hợp; email chưa triển khai. Trim dữ liệu text khi submit. |
| Select/Combobox | Native select dùng cho trạng thái, size, tỉnh/quận/phường mock; nếu searchable thì keyboard hoạt động. Placeholder “Chọn …”, không là giá trị hợp lệ. |
| Checkbox/Radio/Switch | Click cả label; nhóm payment dùng radio card; consent dùng switch có mô tả. |
| Table | Header nền `#F1F3F5`, row min 56px, border đáy; sort chỉ ở cột có sort thật; pagination 10 dòng/trang; cột action phải có text/aria-label. |
| Badge trạng thái | Màu theo nhóm success/warning/danger/info; luôn có text, không chỉ màu. |
| Modal/Drawer | Modal xác nhận tối đa 560px, form dài dùng drawer 480–600px hoặc route; ESC/close, focus trap, không đóng khi đang submit. |
| Toast | Thành công/lỗi ngắn tối đa 5 giây; lỗi quan trọng ở inline alert và giữ dữ liệu form. |
| Product card | Ảnh ratio 3:4, tên tối đa 2 dòng, giá, giá gạch nếu sale, swatch màu, badge mới/hết hàng. Click ảnh/tên mở C03. |
| Money/date | VND không thập phân, giá trị 0 hiện `0₫`; `Intl.NumberFormat('vi-VN')`. Date thiếu hiện `—`, không hiện `Invalid Date`. |

Màu focus outline 2px primary, contrast đạt mức đọc được, mọi input có `label`, ảnh có alt, biểu tượng đơn lẻ có aria-label. Nút submit khóa khi đang xử lý để tránh double click. Loading skeleton giữ kích thước gần nội dung thật; mọi màn có lỗi lấy dữ liệu với nút “Thử lại”, empty state có CTA phù hợp. Footer và mô tả pháp lý là nội dung demo, tránh tạo cảm giác đây là cửa hàng bán thật.

### 9.4 Ghép nối tham khảo thành một UI thống nhất

| Thành phần đồ án | Nguồn học cách bố trí | Thiết kế cụ thể của đồ án |
|---|---|---|
| Header + điều hướng | Kenta: điều hướng gọn; UNIQLO: phân cấp danh mục dễ thấy | Header trắng, logo text navy bên trái, search ở giữa, account/cart bên phải; danh mục ở hàng dưới. Mobile thu vào menu + search overlay. Không lấy logo/nhãn gốc. |
| Home | CANIFA/YODY: ảnh thời trang và danh mục trực quan | Hero 2 cột dùng ảnh YODY đã tải, 4 category card, dải sản phẩm và editorial dùng ảnh Coolmate đã tải; CTA navy. |
| Listing | UNIQLO: bộ lọc/sort; CANIFA: màu sản phẩm trên card | Sidebar filter 240px theo danh mục/size/chất liệu/phù hợp cho/giá/tồn, grid ảnh 3:4, sort trên grid, swatch nhỏ dưới tên/giá. |
| Product detail | Kenta: khối mua đơn giản; YODY: gallery/size; Coolmate: thông tin hỗ trợ gần nút mua | Gallery trái, khối mua phải, size chart link ngay cạnh size, box đổi trả dưới CTA; review và sản phẩm liên quan ở dưới. |
| Cart/checkout | Tổng hợp pattern e-commerce thông thường, ưu tiên rõ biến thể và tổng tiền theo PTYC | Dòng hàng ảnh + size/màu + qty; summary sticky desktop; checkout 2 cột với form trái và summary phải. |
| Account/order/return | Chủ yếu bám PTYC, ý kiến giảng viên và dữ liệu DB; không clone một brand | Sidebar tài khoản nhất quán; timeline trạng thái đơn; form trả theo từng item; thông tin giao thất bại/hoàn tiền đọc từ lịch sử seed. |

```text
C02 desktop: [breadcrumb + H1]
             [lọc 240px] | [số kết quả ------ sort]
             [danh mục]  | [card][card][card][card]
             [size/chất liệu/phù hợp] | [card][card][card][card]
             [giá/tồn]   | [pagination]

C03 desktop: [breadcrumb]
             [ảnh lớn + thumbnail 55%] | [tên/rating/giá 45%]
             [                         ] | [màu → size → size chart]
             [                         ] | [số lượng → thêm giỏ]
             [mô tả / review / sản phẩm liên quan toàn chiều rộng]

C05 desktop: [địa chỉ + người nhận 8 cột] | [item/giảm/ship/tổng 4 cột]
             [phương thức thanh toán]     | [đặt hàng]
             [ghi chú + xác nhận]
```

Mức sử dụng màu: nền và card trắng chiếm phần lớn diện tích; navy dùng cho một CTA chính, link/focus và footer; xám/đen dùng để đọc; màu trạng thái chỉ xuất hiện ở badge/alert. Không dùng đỏ của UNIQLO, xanh của Coolmate và đen của Kenta như ba màu thương hiệu cùng lúc vì làm giao diện mất nhất quán. Các thành phần tham khảo được vẽ lại bằng token §9.1.

## 10. Đặc tả từng màn để implement

Quy ước bảng dưới: **Input** ghi rõ loại và required (`*`); **Hiển thị** bao gồm cột bảng/card; **Hành động** nêu kết quả dữ liệu và route. Tất cả bảng có search/filter nêu rõ, 10 dòng/trang; nếu dữ liệu demo ít vẫn hiển thị pager khi >10. Tham số `:productId`, `:orderCode`, `:returnId` phải đọc từ URL và trả 404 nếu không tìm thấy.

### 10.1 Storefront và tài khoản khách

**C01 — Trang chủ `/`.** Header cố định theo §9. Hero trái: tiêu đề “Mặc đẹp theo cách của bạn.”, mô tả ngắn, nút “Khám phá bộ sưu tập” → C02; phải: ảnh thời trang YODY đã tải. Bốn card danh mục ảnh/tên → C02 với `category`. Hai section “Thiết kế mới” và “Gợi ý cho bạn” mỗi section 4 card C03; khi Guest section thứ hai là “Được quan tâm”. Một khối editorial có ảnh Coolmate đã tải và CTA áo thun. Footer: liên kết catalog/đơn và thông tin hỗ trợ khách. Search header nhập keyword rồi Enter/nút kính lúp → `/products?q=...`; cart badge là tổng quantity. Dữ liệu: categories active, products active/available, recommendation IDs; không hiển thị sản phẩm hidden.

**C02 — Danh sách/tìm kiếm `/products`.** Breadcrumb Home > Sản phẩm hoặc danh mục. Desktop: filter sidebar 240px, phải là title, số kết quả, sort và grid. Input `q` textbox tìm kiếm; `category` single select; `size` multi checkbox; `material` multi checkbox với mã ổn định `cotton|denim|synthetic`; `suitableFor` multi checkbox với mã `daily|work|casual|outdoor`; giá `minPrice`/`maxPrice` number không âm; `inStock` checkbox. Sort select `newest|price_asc|price_desc|name_asc`; nút “Áp dụng” và “Xóa lọc”. Nhiều lựa chọn trong cùng nhóm là OR, các nhóm khác nhau là AND. URL query là source of truth, back/forward giữ filter, page mặc định 1 và reset 1 khi đổi filter. Grid card có giá thấp nhất của variant bán được, ảnh, tên, category, swatch, badge hết hàng; click → C03. Không kết quả: “Không tìm thấy sản phẩm”. Validation `minPrice <= maxPrice`, không cho số âm. Không có filter màu ở C02; màu vẫn chọn theo biến thể tại C03.

**C03 — Chi tiết `/products/:productId`.** Breadcrumb danh mục > tên. Trái gallery ảnh lớn 3:4 và thumbnail; đổi màu đổi ảnh phù hợp nếu có, fallback ảnh chính. Phải: tên, SKU của variant đã chọn (hoặc dấu `—`), rating trung bình/đếm review, giá, chất liệu, màu swatch có text, size chips, link “Bảng kích thước” mở modal chứa `sizeLabel, heightMinCm, heightMaxCm, weightMinKg, weightMaxKg, chestCm, waistCm, hipCm, lengthCm, notes`, tồn khả dụng, quantity stepper min 1/max available, nút “Thêm vào giỏ”, thông tin giao/đổi trả. Khi chọn size, hiển thị ngay khoảng chiều cao/cân nặng tương ứng. Dưới: bảng mô tả ngắn gồm `material`, `suitableFor`, `careInstructions`, ảnh sản phẩm, review list và sản phẩm liên quan. Chọn màu làm mới tập size hợp lệ; variant hết hàng disabled. Không chọn đủ size+màu thì nút thêm giỏ disabled và hint; thêm thành công cập nhật cart badge và có link đến C04. URL có thể nhận `?color=...&size=...` nhưng không bắt buộc. Bảng size seed gắn từng `productId`, chỉ có những size sản phẩm bán; các khoảng đo hiện là tham khảo và cần đo lại cho từng mẫu trước khi bán thật.

**C04 — Giỏ hàng `/cart`.** Desktop 8/4: danh sách dòng hàng và summary; mobile xếp dọc. Mỗi row: checkbox chọn mua (mặc định true), ảnh → C03, tên, size/màu/SKU, đơn giá hiện tại, stepper quantity, line total, nút Xóa; thông báo khi giá/stock khác snapshot lúc thêm. Summary `subtotal` chỉ hàng được chọn, số mặt hàng, phí ship dự kiến, coupon sẽ áp ở checkout, nút “Tiến hành đặt hàng” → C05. Xóa mở confirm nhỏ; sửa quantity cập nhật service/persistence. Quantity 1..available; nếu available 0 hoặc variant inactive, row cảnh báo và không checkout được cho đến khi bỏ/xóa. Empty: CTA C02. Giỏ Guest tồn tại sau refresh.

**C05 — Checkout `/checkout`.** Nếu Guest → C07 với `returnTo=/checkout`; nếu không có item được chọn → C04. Trái section địa chỉ: radio card địa chỉ đã lưu, “Thêm địa chỉ” mở drawer dùng form C10, hoặc chọn một địa chỉ; input `recipientName*` text 2–150, `recipientPhone*` tel 10 số, `province*`, `district*`, `ward*` select mock phụ thuộc, `addressLine*` text 5–255, `postalCode` text ≤20. Khi chọn địa chỉ, prefill nhưng cho chỉnh; thông tin này tạo shipping snapshot, không sửa address book trừ khi bật checkbox “Lưu địa chỉ”. Section thanh toán: radio COD / Chuyển khoản mô phỏng, text giải thích. Section ghi chú: `customerNote` textarea ≤500. Phải summary item snapshot (ảnh/tên/size/màu/qty/unit price), `couponCode` textbox + “Áp dụng”/“Bỏ mã”, subtotal, discount, shipping fee, total, checkbox xác nhận đã xem chính sách demo, nút “Đặt hàng”. Submit kiểm tra lại variant active và available, coupon và địa chỉ; lỗi inline giữ form. Thành công tạo order/status history, reserve tồn, giảm usage coupon, xóa item đã mua trong cart, → C06. Double submit không sinh hai đơn.

**C06 — Đặt hàng thành công `/checkout/success/:orderCode`.** Card giữa trang icon success, mã đơn, ngày đặt, tổng, payment method/status, order status, 3 bước tiếp theo giả lập; nút “Xem chi tiết đơn” → C12, “Tiếp tục mua” → C02. Chỉ mở được order của customer hiện tại; direct URL sai/khác người → 404 hoặc access denied. Refresh vẫn có dữ liệu từ mock persistence.

**C07 — Đăng nhập `/login`.** Card giữa trang, input `phone*` 10 chữ số bắt đầu bằng 0 và `password*`, “Đăng nhập”, link C08. Chưa hiển thị khôi phục mật khẩu cho đến khi có luồng SMS phía BE. Sai credential hiện alert chung, không tiết lộ số điện thoại có tồn tại. Thành công merge guest cart và chuyển `returnTo` nếu là route nội bộ hợp lệ, mặc định C09. Tài khoản báo cáo: Minh Tiến, `0123456789` / `123456`.

**C08 — Đăng ký `/register`.** Card/form: `fullName*` text 2–150, `phone*` tel 10 số, `password*` password min 6, `confirmPassword*` password; checkbox đồng ý điều khoản. Lỗi trùng số điện thoại, mật khẩu không khớp/không đủ dài, phone sai; submit tạo customer mock, auto-login và → C09. Link C07. Email chưa triển khai; không tạo trường role/status cho người dùng tự chọn.

**C09 — Hồ sơ `/account/profile`.** Account sidebar `Hồ sơ / Địa chỉ / Đơn hàng / Trả hàng / Đánh giá`. Card thông tin: `fullName*`, `phone*`; số điện thoại là định danh đăng nhập nên phải unique khi cập nhật. Switch consent gợi ý kèm mô tả dữ liệu event; tắt thì xóa event cá nhân mock và chuyển khối gợi ý về phổ biến. Hiển thị ngày tham gia/status. Chỉ customer của session được mở.

**C10 — Địa chỉ `/account/addresses`.** Danh sách address card với tên/số điện thoại/địa chỉ/default; nút “Thêm địa chỉ”, “Sửa”, “Xóa”, “Đặt mặc định”. Form drawer có `recipientName*`, `recipientPhone*`, `province*`, `district*`, `ward*`, `addressLine*`, `postalCode`, `isDefault` checkbox, theo rule C05. Khi đổi province reset district/ward; đổi district reset ward. Không xóa địa chỉ duy nhất nếu đang được dùng ở checkout hiện tại; đơn cũ giữ snapshot. Xóa có confirm, default duy nhất. Empty có CTA thêm.

**C11 — Đơn của tôi `/account/orders`.** Tabs `Tất cả / Chờ xử lý / Đang giao / Đã giao / Đã hủy / Giao thất bại`, search mã đơn, date range, sort mới nhất. Card mỗi order: mã, placedAt, status badge, 1–2 item thumbnail/tên (+n), tổng, payment status; nút “Xem chi tiết” C12. Chỉ đơn của user. Empty theo filter có nút “Xóa bộ lọc”. Pagination 10.

**C12 — Chi tiết đơn `/account/orders/:orderCode`.** Header mã/ngày/status/payment badge. Timeline order events với ngày, actor label, note; delivery attempts có reason dễ hiểu. Card giao hàng hiển thị snapshot tên/số/địa chỉ; card items bảng `ảnh, tên snapshot, SKU, size, màu, qty, unitPrice, discountAmount, lineTotal`; summary subtotal/discount/ship/total. Nút `Hủy đơn` chỉ ở pending/confirmed, modal textarea `cancelReason*` 10–300 và confirm; cập nhật status/history/reserved/coupon. Nút “Viết đánh giá” trên item đủ điều kiện mở modal C15; “Yêu cầu trả hàng” khi trong 7 ngày → drawer chọn item/qty/reason/description/ảnh mock, submit → C14. Nếu đơn giao thất bại/hoàn về, hiển thị timeline và trạng thái refund nhưng không hiển thị nút khách tự hủy.

**C13 — Yêu cầu trả hàng `/account/returns`.** Tabs `Tất cả / Chờ duyệt / Đang xử lý / Đã hoàn / Từ chối`, search mã yêu cầu/mã đơn, card hoặc bảng `returnCode, orderCode, requestedAt, số item, estimatedRefund, status`; click C14. Empty CTA C11. Chỉ của customer hiện tại.

**C14 — Chi tiết trả hàng `/account/returns/:returnId`.** Header mã yêu cầu và status; timeline request/approve/receive/inspect/refund; bảng item `ảnh/tên snapshot, SKU, size/màu, quantityRequested, itemRefund`; lý do, mô tả, ảnh preview mock; card hướng dẫn gửi hàng khi `awaiting_return`; thông tin duyệt/từ chối và số tiền hoàn thực tế. Không cho khách sửa sau submit. Nút “Xem đơn gốc” → C12. Nếu `rejected`, hiện lý do rõ ràng, không hiện số tiền đã hoàn.

**C15 — Đánh giá `/account/reviews`.** Tabs `Chưa đánh giá / Đã gửi`, danh sách order item đã giao với ảnh/tên/ngày/mã đơn; nút “Đánh giá” mở modal `rating*` radio 1–5 sao, `comment*` textarea 10–500; submit tạo review pending, card chuyển tab Đã gửi. Review đã gửi hiển thị rating/comment/status; không cho gửi lại. Link sản phẩm → C03. Review published có sẵn trong seed; màn duyệt admin A13 làm sau báo cáo.

### 10.2 Backlog quản trị sau báo cáo UI — không code ở phase 2 hiện tại

Phần dưới giữ ý tưởng màn admin để không mất truy vết PTYC. Nó **không là yêu cầu triển khai** cho agent FE báo cáo UI, không tạo menu, route hoặc trang placeholder. Nhóm sẽ rà soát lại nghiệp vụ và DB trước khi dùng làm đặc tả cho đợt admin.

**A01 — Dashboard `/admin`.** Sidebar theo §9, topbar role. Toolbar `fromDate`, `toDate`, nút “Áp dụng”; mặc định 30 ngày gần nhất. 5 KPI card: số đơn, gross, refund, net, SKU tồn thấp. Dưới: biểu đồ cột đơn/doanh thu theo ngày (mock data tính từ orders), bảng 5 đơn mới `code, customer, placedAt, total, status` → A08, bảng 5 SKU tồn thấp → A06, card yêu cầu trả chờ duyệt → A09. Không hardcode KPI độc lập seed.

**A02 — Sản phẩm `/admin/products`.** Toolbar search tên/SKU, filter category/status, sort newest/name/price, nút “Thêm sản phẩm” → A03 new. Bảng `ảnh, tên, category, số variant, giá từ–đến, status, updatedAt, action Sửa/Ẩn/Hiện`; click row → A03 edit. Ẩn có confirm, không xóa cứng sản phẩm từng nằm trong đơn. Pagination 10; empty CTA thêm.

**A03 — Tạo/sửa sản phẩm `/admin/products/new`, `/admin/products/:id/edit`.** Form chia card: (1) `name*` text 2–200, `slug*` text unique 2–180 tạo gợi ý từ tên nhưng sửa được, `categoryId*` select, `description*` textarea 20–3000, `material` text ≤150, `basePrice*` number >0 VND, `sizeChartId` select, `status*` draft/active/hidden. (2) Ảnh: list thumbnail `imageUrl*` text URL/local asset path, `altText*` text ≤255, `colorId` optional, `sortOrder` number, radio ảnh đại diện; nút thêm/xóa ảnh; ít nhất 1 ảnh nếu active. (3) Bảng variant edit inline `sku*` text unique ≤100, `sizeId*`, `colorId*`, `price*` number >0, `status*`, `initialOnHand` number ≥0 chỉ ở variant mới; nút “Thêm biến thể” và “Xóa dòng” nếu chưa dùng trong order, variant đã bán chỉ được ẩn. Chặn trùng size+màu, thiếu SKU, giá sai, active không có variant active/ảnh. Nút “Lưu nháp”/“Lưu và hiển thị”, “Hủy” → A02; lưu xong → A03 edit. Tồn variant hiện có chỉnh ở A06, không sửa trực tiếp để tránh lịch sử mơ hồ.

**A04 — Danh mục `/admin/categories`.** Bảng `displayOrder, name, slug, số sản phẩm, status, updatedAt, action`; search name/slug, filter status. Drawer create/edit: `name*` 2–150, `slug*` unique ≤180, `description` ≤1000, `displayOrder*` int ≥0, `status*` active/hidden. Nút “Thêm danh mục”, “Lưu”, “Ẩn/Hiện”; không xóa cứng nếu đang được tham chiếu. Đổi thứ tự tác động C01/C02 mock.

**A05 — Bảng size `/admin/size-charts`.** List chart card/table `name, category, số dòng, updatedAt, action`; create/edit drawer rộng: `name*` 2–150, `description` ≤1000, `categoryId` select; grid dòng `sizeLabel*`, `chestCm`, `waistCm`, `hipCm`, `lengthCm` number >0 nếu có, `notes` ≤300, `displayOrder` int ≥0; ít nhất 1 dòng và không trùng sizeLabel trong một chart. Nút thêm/xóa dòng, lưu. C03 dùng chart gắn product, fallback theo category nếu `sizeChartId` rỗng.

**A06 — Tồn kho `/admin/inventory`.** Bảng `SKU, sản phẩm, size, màu, onHand, reserved, available, lowStockThreshold, updatedAt`; search SKU/name, filter low stock/status. Nút “Điều chỉnh” mở modal `adjustmentType*` increase/decrease, `quantity*` int >0, `reason*` 10–300; không làm onHand < reserved. Threshold sửa bằng number ≥0, lưu riêng. Lịch sử điều chỉnh mock drawer `date, actor, delta, reason` để giải thích nguồn số liệu; không sửa trực tiếp onHand bằng textbox trong bảng. Badge cảnh báo nếu available ≤ threshold.

**A07 — Đơn hàng `/admin/orders`.** Toolbar search orderCode/phone, filter order status/payment status/payment method, range date, sort newest; bảng `orderCode, placedAt, customer, số item, total, paymentMethod, paymentStatus, orderStatus, action Xem`; row → A08. Tabs nhanh `Mới / Cần đóng gói / Đang giao / Giao thất bại / Hoàn về`. Có số lượng badge cần xử lý.

**A08 — Chi tiết đơn `/admin/orders/:orderCode`.** Header code/status/payment; card customer/contact và shipping snapshot; bảng item như C12; summary; timeline order + delivery attempts; `customerNote`, `cancelReason` nếu có. Panel action chỉ hiển thị transition hợp lệ: pending → “Xác nhận”, confirmed → “Bắt đầu đóng gói”, packing → “Bàn giao vận chuyển” (yêu cầu COD hoặc payment paid), shipping → “Đánh dấu đã giao” hoặc “Giao thất bại”. `Giao thất bại` modal `reason*` select, `note*` textarea 10–300, `attemptedAt*` datetime, `attemptNumber` auto; sau đó action `Giao lại` nếu còn lượt và không refused, hoặc `Hoàn về shop`. `Xác nhận đã về shop` modal kiểm hàng `passed/failed` + ghi chú; passed mới tăng tồn. Có nút hủy ở trạng thái cho phép, lý do bắt buộc. Chuyển khoản mô phỏng có “Xác nhận đã thanh toán” khi pending; sau hoàn về có “Xác nhận đã hoàn tiền” khi refund pending. Mỗi action ghi event và cập nhật C12/A07 ngay.

**A09 — Yêu cầu trả `/admin/returns`.** Tabs `Chờ duyệt / Chờ nhận / Chờ kiểm / Chờ hoàn / Hoàn tất / Từ chối`; search returnCode/orderCode/customer, filter request date. Bảng `returnCode, orderCode, customer, requestedAt, itemCount, estimatedRefund, status, assignee, action Xem` → A10. Highlight yêu cầu cần xử lý, không tự tính SLA cam kết nếu chưa có chính sách; “số ngày chờ” là ngày từ requestedAt.

**A10 — Chi tiết yêu cầu trả `/admin/returns/:returnId`.** Header status, link A08; card khách/đơn gốc, reason/description/ảnh mock; bảng `orderItem, purchasedQty, alreadyReturnedQty, requestedQty, unitPrice, allocatedDiscount, estimatedRefund`; timeline. `requested`: nút “Duyệt” (modal xác nhận số tiền, phương thức hoàn; COD yêu cầu `refundBankName`, `refundAccountLast4` chỉ mock) hoặc “Từ chối” (textarea reason* 10–300). `approved/awaiting_return`: “Xác nhận đã nhận hàng” với ngày/ghi chú. `received`: “Kiểm hàng đạt” hoặc “Không đạt” kèm reason; đạt → `refund_pending` và nhập lại tồn số lượng đạt. `refund_pending`: “Xác nhận đã hoàn” với `refundReference` text mock, ngày, số tiền; → refunded. Chỉ action theo state, không cho vượt bước; customer C14 xem được event.

**A11 — Mã giảm giá `/admin/coupons`.** Bảng `code, type, value, minimumOrderAmount, startsAt, expiresAt, usageCount/usageLimit, status`; search code/filter status. Drawer form `code*` uppercase unique ≤100, `discountType*` fixed/percent, `discountValue*` >0 (percent ≤100), `maxDiscountAmount` number ≥0 khi percent, `minimumOrderAmount*` ≥0, `startsAt*` datetime, `expiresAt*` datetime > start, `usageLimit*` int >0, `perUserLimit` int mặc định 1, `status*`; CTA Tạo/Lưu/Ẩn. Không xóa coupon đã dùng; checkout cập nhật ngay.

**A12 — Khách hàng `/admin/customers`.** Bảng `fullName, phone, role, status, createdAt, orderCount, totalSpent`; search name/phone, filter status. Click mở drawer thông tin cơ bản và 5 đơn gần nhất link A08; admin có nút `Khóa/Mở` với confirm và reason, staff chỉ xem. Không hiển thị `passwordHash`, địa chỉ mặc định chỉ khi cần xử lý đơn; không có nút “xem dữ liệu hành vi” trong demo.

**A13 — Đánh giá `/admin/reviews`.** Bảng `product, customer, orderCode, rating, comment preview, createdAt, status`; search product/customer, filter status/rating. Click mở drawer full comment; action `Duyệt`, `Ẩn` và reason optional; cập nhật C03/C15. Không sửa rating/comment của khách.

**A14 — Báo cáo `/admin/reports`.** Toolbar `fromDate*`, `toDate*`, `orderStatus` select (mặc định delivered cho doanh thu), nút “Áp dụng”; date from ≤ to, giới hạn 1 năm cho mock. KPI `orderCount, deliveredCount, grossRevenue, refundAmount, netRevenue, unitsSold`. Chart cột theo ngày/tuần tùy khoảng; bảng top 10 `product, sku, units, gross`, bảng tồn thấp `sku, available, threshold`; nút “Xuất CSV” tạo file từ cùng dữ liệu hiển thị (không export giả). Chú thích định nghĩa KPI §8 ngay dưới bảng. Nếu không có dữ liệu, chart/table empty nhưng KPI là 0.

### 10.3 Màn và overlay dùng chung

- **404:** đường dẫn sai hoặc dữ liệu không thuộc tài khoản, nút về trang chủ. Guest vào account/customer route được chuyển về đăng nhập và giữ `returnTo`; Customer 1 không xem dữ liệu Customer 2. Không tạo route admin ở phase này. Guard FE không thay thế kiểm tra quyền ở BE.
- **Confirm hủy/xóa/ẩn:** nêu đối tượng và tác động, nút chính có động từ cụ thể, nút “Quay lại”. Nếu cần lý do, field bắt buộc nằm trong modal.
- **Loading/error:** một component skeleton/card/table và một error panel có “Thử lại”; các trang không được render trắng.
- **Chính sách đổi trả:** link từ footer/C03/C05 mở route tĩnh `/policies/returns`, nêu quy tắc §8 về 7 ngày, điều kiện và cách tính tiền.

## 11. Mô hình trạng thái và tính toán bắt buộc

Ở phase báo cáo UI, agent chỉ cần implement các mutation do khách thực hiện: đặt hàng (`pending`), hủy đơn hợp lệ, tạo return (`requested`), viết review (`pending`). Các transition do vận hành/nhân viên thực hiện bên dưới là **mô hình nghiệp vụ để hiển thị dữ liệu seed và chuẩn bị BE/admin về sau**, không phải nút hoặc service cần code trong phase này.

### 11.1 Trạng thái và chuyển trạng thái

| Domain | Mã lưu | Label UI | Chuyển tiếp được phép / điều kiện |
|---|---|---|---|
| Order | `pending` | Chờ xác nhận | `confirmed`, `cancelled` |
| Order | `confirmed` | Đã xác nhận | `packing`, `cancelled` |
| Order | `packing` | Đang đóng gói | `shipping` nếu COD hoặc payment paid; `cancelled` bởi admin |
| Order | `shipping` | Đang giao | `delivered`, `delivery_failed` |
| Order | `delivery_failed` | Giao thất bại | `shipping` nếu attempt <2 và reason không phải customer_refused; hoặc `returning_to_seller` |
| Order | `returning_to_seller` | Đang hoàn về shop | `returned_to_seller` sau xác nhận nhận hàng |
| Order | `returned_to_seller` | Đã hoàn về shop | Terminal; payment/refund theo nhánh riêng |
| Order | `delivered` | Đã giao | Terminal ở cấp đơn; trả từng item theo return request |
| Order | `cancelled` | Đã hủy | Terminal |
| Payment | `unpaid` | Chưa thanh toán | COD → `paid` khi delivered; hủy/hoàn về giữ unpaid |
| Payment | `pending` | Chờ xác nhận | Chuyển khoản mock → `paid` do admin xác nhận |
| Payment | `paid` | Đã thanh toán | `refund_pending` khi đơn trả trước hoàn về hoặc yêu cầu trả đạt kiểm hàng; partial refund vẫn cần lưu refund riêng |
| Payment | `refund_pending` | Chờ hoàn tiền | `refunded` khi hoàn toàn bộ; nếu hoàn một phần, order payment giữ `paid` và refund request có state riêng |
| Payment | `refunded` | Đã hoàn tiền | Terminal cho hoàn toàn bộ |
| Return | `requested` | Chờ duyệt | `awaiting_return` khi admin duyệt, `rejected` khi từ chối |
| Return | `awaiting_return` | Chờ khách gửi hàng | `received` khi admin nhận |
| Return | `received` | Đã nhận hàng | `refund_pending` nếu kiểm đạt, `rejected` nếu không đạt |
| Return | `refund_pending` | Chờ hoàn tiền | `refunded` khi admin xác nhận |
| Return | `refunded` | Đã hoàn tiền | Terminal |
| Return | `rejected` | Đã từ chối | Terminal, bắt buộc lý do |

Mọi transition tạo event `{from, to, actorId, note, at}`. `delivery_failed` tạo thêm `deliveryAttempt` với reason; chỉ tăng `attemptNumber` một lần mỗi lần submit. Duyệt return ghi event “approved” nhưng trạng thái hiện tại là `awaiting_return` để tránh trạng thái trung gian không có màn xử lý. `refund_pending` của return không tự đổi trạng thái đơn `delivered`. Một đơn có thể có nhiều return một phần; số tiền hoàn tổng phải cộng từ các return `refunded`. Dữ liệu giả lập không cho transition tắt qua nhiều bước.

### 11.2 Công thức đồng nhất trên mọi màn

```text
available(variant) = max(0, onHand - reserved)
itemGross = unitPriceSnapshot * quantity
itemNet = itemGross - itemDiscountSnapshot
subtotal = sum(itemGross)
discountAmount = sum(itemDiscountSnapshot)
shippingBase = subtotal - discountAmount
shippingFee = shippingBase >= 500000 ? 0 : 30000
totalAmount = subtotal - discountAmount + shippingFee
returnableQty = purchasedQty - sum(qty của return đang xử lý hoặc đã hoàn)
estimatedItemRefund = round((itemNet / purchasedQty) * requestedQty)
estimatedRefund = sum(estimatedItemRefund), giới hạn không vượt phần itemNet chưa hoàn
```

`unitPriceSnapshot` lấy từ giá variant tại checkout; `basePrice` chỉ là fallback/giá hiển thị khi chưa chọn variant. Coupon phân bổ `discountAmount` vào order items theo tỷ trọng `itemGross/subtotal`, làm tròn VND và cộng phần dư vào dòng cuối để tổng luôn khớp. `lineTotal = itemGross - itemDiscountSnapshot`. Nếu chưa có item hợp lệ hoặc subtotal=0, không cho checkout. Số tiền hoàn dự kiến của mỗi item dùng snapshot đã phân bổ; phí ship gốc không hoàn. `quantity_reserved` và `onHand` thay đổi theo §8. Dashboard/report sau báo cáo có thể dùng lại các calculator/domain selector này.

### 11.3 Chặn lỗi trạng thái

- Không cho add-to-cart khi product/variant hidden, thiếu size/màu hoặc `available=0`; không cho checkout khi quantity > available.
- Không cho dùng coupon hết hạn, hết lượt, không đủ min order; hiển thị lý do cụ thể ngay dưới ô mã.
- Không cho hủy sau shipping; không cho giao lại khi reason `customer_refused` hoặc attempt đã 2.
- Không cho trả quá 7 ngày, trả vượt số mua, trả cùng quantity ở hai request đang mở, hoặc tạo request từ đơn không delivered.
- Không cho đánh dấu refund khi chưa kiểm đạt; không cho đánh dấu hàng về shop rồi tự nhập tồn khi kiểm không đạt.
- Mọi trạng thái vẫn kiểm tra ở mock service, không chỉ disable nút UI. Khi nối BE, BE phải validate lại độc lập.

## 12. Dữ liệu mock, contract FE và mapping DB

### 12.1 Shape dữ liệu FE (đặt tên camelCase)

| Type | Field tối thiểu cần có | Nguồn logical DB / ghi chú |
|---|---|---|
| `User` FE hiện tại | `id, fullName, phone, createdAt, consentRecommendations` | `users`; email chưa triển khai, `consentRecommendations` bổ sung |
| `Address` | `id, userId, recipientName, recipientPhone, addressLine, ward, district, province, postalCode, isDefault, createdAt` | `addresses` |
| `Category` | `id, name, slug, description, displayOrder, status` | `categories` |
| `Size`, `Color` | `id, name, displayOrder/status`; color có `hexCode` | `sizes`, `colors` |
| `SizeChart` | `id, name, description, categoryId, items[]` với `sizeLabel, chestCm, waistCm, hipCm, lengthCm, notes, displayOrder` | `size_charts`, `size_chart_items` |
| `Product` | `id, slug, categoryId, sizeChartId, name, description, material, materialGroup, suitableFor[], careInstructions, basePrice, status, createdAt, updatedAt, images[], variantIds[]` | `products`, `product_images`; `materialGroup`/`suitableFor[]` là facet mới; slug bổ sung |
| `ProductImage` | `id, productId, url, altText, colorId?, sortOrder, isPrimary` | `product_images`; mapping màu/thứ tự bổ sung |
| `Variant` | `id, productId, sizeId, colorId, sku, price, status` | `product_variants` |
| `Inventory` | `variantId, onHand, reserved, lowStockThreshold, updatedAt, movements[]` | `inventory`; movements bổ sung |
| `CartItem` | `id, variantId, quantity, addedAt, selected, priceAtAdd` | `cart_items`; selected/priceAtAdd chỉ mock UI |
| `Cart` | `id, ownerUserId?, guestSessionId?, items[], updatedAt` | `carts`; guestSessionId bổ sung |
| `Coupon` | `id, code, discountType, discountValue, maxDiscountAmount?, minimumOrderAmount, startsAt, expiresAt, usageLimit, usageCount, perUserLimit, status` | `coupons`; max/perUser bổ sung |
| `Order` | `id, orderCode, userId, couponId?, status, paymentMethod, paymentStatus, shippingSnapshot, items[], subtotal, discountAmount, shippingFee, totalAmount, customerNote?, cancelReason?, placedAt, updatedAt, events[], deliveryAttempts[]` | `orders`, `order_items`, `order_status_history`; attempts bổ sung |
| `OrderItemSnapshot` | `id, orderId, variantId?, productId, productName, sku, size, color, imageUrl, quantity, unitPrice, discountAmount, lineTotal` | `order_items`; imageUrl/productId snapshot bổ sung |
| `DeliveryAttempt` | `id, orderId, attemptNumber, reason, note, attemptedAt, actorId` | Chưa có DB |
| `ReturnRequest` | `id, returnCode, orderId, userId, status, reason, description, evidenceUrls[], items[], estimatedRefund, approvedRefund?, refundMethod?, rejectionReason?, requestedAt, updatedAt, events[]` | Chưa có DB |
| `ReturnItem` | `orderItemId, quantity, itemRefund, inspectionResult?` | Chưa có DB |
| `Review` | `id, productId, userId, orderItemId, rating, comment, status, createdAt` | `product_reviews` |
| `CustomerEvent` | `id, userId, productId?, type, query?, occurredAt` | BM11; chưa có DB |
| `Recommendation` | `productId, reasonCode, score` | FR21; derived mock, chưa có DB |

Trong FE, ID là string. Adapter chuyển `_id` MongoDB/DTO .NET thành `id`. Không truyền `passwordHash` đến view/store/persistence mock; account demo credential được giữ trong module mock riêng, không nhập vào seed dữ liệu người dùng xuất hiện ở UI. `shippingSnapshot` có `recipientName, recipientPhone, addressLine, ward, district, province, postalCode`. Không cập nhật snapshot sau khi order được tạo.

### 12.2 Seed cụ thể, lặp lại được

| Nhóm | Seed bắt buộc |
|---|---|
| Danh mục | `Áo thun`, `Áo sơ mi`, `Quần`, `Áo khoác`; slug không dấu, order 1–4. |
| Sản phẩm | 17 sản phẩm tên tiếng Việt, giá 199.000–899.000đ; P01–P16 có ảnh Kenta, P17 có ảnh YODY; 1–2 màu theo ảnh, 3 size S/M/L (một số XL). Có 1 hidden product, 2 variant hết hàng, 2 low stock. |
| Size chart | Ít nhất 2 chart (`Áo`, `Quần`) với cột số đo đủ để C03 hiển thị; gán đúng category/product. |
| Tài khoản | `customer1` là Nguyễn Minh Tiến (`0903456718` / `123456`), `customer2` là Trần Thị Bình (`0938271645` / `123456`); chuyển bằng đăng xuất/đăng nhập. Customer1 có 2 địa chỉ, customer2 có 1. |
| Coupon | `WELCOME10` 10%, min 300.000đ, max 100.000đ, còn lượt; `CUOINAM25` hết hạn; `GIAM50K` giảm 50.000đ min 500.000đ. |
| Đơn | 11 order của customer1/2: pending, confirmed, packing, shipping, delivered trong 7 ngày, delivered >7 ngày, cancelled, delivery_failed (attempt 1), returned_to_seller (customer_refused) và hai delivered làm nguồn return. Một delivered có 2 item để tạo return một phần. Chuyển khoản mock có 1 paid và 1 pending. |
| Return | 4 request thuộc delivered orders: requested, refund_pending, refunded, rejected để khách xem đủ trạng thái. Không seed return từ đơn chưa delivered. |
| Review | 1 pending, 2 published; chỉ nối với delivered order item và đúng customer. |
| Vận hành admin | Chưa cần seed dashboard/KPI riêng; những trạng thái order/return sau khi xử lý được chuẩn bị dưới dạng dữ liệu lịch sử đọc được ở màn khách. |

Seed gốc là immutable. Khi mở app lần đầu, clone vào store mock và lưu vào `localStorage` theo key có version, ví dụ `fashion-demo:v1`; dữ liệu thay đổi xuyên màn và sống qua refresh. Nút “Đặt lại dữ liệu” xóa key version và nạp lại seed, có confirm. Không lưu file evidence upload dưới dạng base64 lớn trong localStorage: ảnh chọn chỉ preview trong phiên, evidence mock dùng URL placeholder/metadata. Mock service trả Promise với delay 150–350ms để loading thật sự xuất hiện; không delay bằng từng component riêng. Nếu dữ liệu localStorage sai schema/version thì reset có thông báo, không crash.

### 12.3 Service contract FE bắt buộc cho C01–C15

Các chữ ký dưới là contract chức năng, agent có thể đổi tên hàm theo convention nhất quán nhưng không bỏ behavior. View chỉ gọi service/use-case, không tự mutate seed.

| Service | Phương thức |
|---|---|
| `authService` | `getSession`, `login(phone,password)`, `register(input)`, `logout`, `switchDemoCustomer(guest|customer1|customer2)` |
| `catalogService` | `listProducts(filters,page)`, `getProduct(idOrSlug)`, `listCategories`, `getSizeChart(id)` |
| `cartService` | `getCart`, `addItem(variantId,qty)`, `updateQuantity`, `removeItem`, `setSelected`, `mergeGuestCart` |
| `checkoutService` | `validateCheckout(cart, address, coupon)`, `placeOrder(input)`; thao tác đặt hàng idempotent trong phiên submit |
| `orderService` | `listMyOrders`, `getMyOrder`, `cancelMyOrder` |
| `returnService` | `listMyReturns`, `getMyReturn`, `createReturn` |
| `promotionService` | `validateCoupon` |
| `reviewService` | `listProductReviews`, `listMyReviewableItems`, `submitReview` |
| `recommendationService` | `recordEvent`, `getRecommendations(userId?)`, `setConsent` |

**Kiến trúc đích:** service trả domain model đã chuẩn hóa hoặc lỗi typed có `code, message, field?`; UI map lỗi field vào form, lỗi nghiệp vụ vào alert. `VITE_DATA_SOURCE=mock|api` và `VITE_API_BASE_URL` được đọc tại composition root. **Trạng thái code hiện tại:** `src/api.ts` đã có REST contract và HTTP client, nhưng C01–C15 vẫn gọi mock service đồng bộ trong `src/services.ts`; chưa có composition root/adapter bất đồng bộ dùng chung. Không được bật API mode hoặc tuyên bố thay env là nối BE ngay. Bước tích hợp tiếp theo là chuyển component sang cùng interface async, hoàn tất adapter mock/HTTP, rồi kiểm thử contract với .NET API. FE đề xuất REST contract `/api/v1` ở §14.

Các phương thức tạo/sửa catalog, cập nhật tồn, xử lý delivery attempt, duyệt return, hoàn tiền, quản trị review và báo cáo **chưa cần hiện thực** trong phase báo cáo UI. Domain type có thể giữ trường để hiển thị dữ liệu seed; không cần tạo admin service hoặc route rỗng.

### 12.4 Danh mục seed và địa chỉ mẫu đủ để code ngay

Tên, giá và SKU bên dưới là dữ liệu catalog của Themis. Ảnh chụp mẫu được tải từ những website ghi trong manifest để phục vụ giao diện. Mỗi sản phẩm có size S/M/L; P04, P08, P12, P16 có thêm XL. Seed tạo tổ hợp size×màu, SKU `Pxx-SIZE-INDEX`; giá XL cộng 20.000đ. `onHand` mặc định 12, `reserved` mặc định 0; P02-M-màu đầu và P11-L-màu đầu hết hàng, P07-S-màu đầu và P15-M-màu đầu còn 2. P16 ẩn khỏi catalog. Màu/ảnh được ghép theo sản phẩm thực tế trong `src/seed.ts`; mỗi variant giữ `imageUrl` riêng để giỏ, đơn và checkout hiển thị đúng màu.

| ID | Danh mục | Tên tự tạo | Giá VND | Màu |
|---|---|---|---:|---|
| P01 | Áo thun | Áo thun Body Cotton | 199000 | Đen, Trắng |
| P02 | Áo thun | Áo thun Boxy Cotton | 259000 | Xanh dương, Đỏ |
| P03 | Áo thun | Áo thun Cotton Oversize | 289000 | Xanh nhạt, Xanh lá |
| P04 | Áo thun | Áo thun dệt kim sọc ngang | 329000 | Sọc navy |
| P05 | Áo sơ mi | Sơ mi caro Cotton | 449000 | Caro đỏ, Caro đen |
| P06 | Áo sơ mi | Sơ mi caro dáng rộng | 499000 | Caro đỏ |
| P07 | Áo sơ mi | Sơ mi Cotton tay dài | 529000 | Đỏ |
| P08 | Áo sơ mi | Sơ mi họa tiết tay ngắn | 559000 | Vàng họa tiết |
| P09 | Quần | Quần jean đen rách | 599000 | Đen |
| P10 | Quần | Quần jean đen Slimfit | 549000 | Đen |
| P11 | Quần | Quần jean Classic | 349000 | Xanh denim |
| P12 | Quần | Quần jean Slimfit co giãn | 649000 | Đen, Xanh denim |
| P13 | Áo khoác | Áo blazer Premium | 699000 | Be |
| P14 | Áo khoác | Áo khoác dù hai lớp | 799000 | Đen, Xanh navy |
| P15 | Áo khoác | Áo khoác dù AirFlex | 899000 | Đen, Trắng |
| P16 | Áo khoác | Áo khoác dù không nón | 749000 | Xám than, Xanh navy |
| P17 | Áo thun | Áo thun Cotton Premium | 299000 | Trắng |

Ảnh P01–P16 là JPG tải từ Kenta; P17 có bốn góc chụp WebP tải từ YODY. Ảnh editorial trang chủ lấy từ YODY và Coolmate. File nguồn: `public/images/products/sources.json` và `public/images/editorial-sources.json`; không có ảnh AI trong repo. Khi nối .NET API, `imageUrl` trong DTO thay đường dẫn mock. Tên sản phẩm và giá ở bảng là dữ liệu của Themis, chưa phải giá/tên từ website nguồn ảnh.

Địa chỉ dropdown mock: `Hồ Chí Minh` → `Quận 1` → `Bến Nghé`, `Đa Kao`; `Hồ Chí Minh` → `Bình Thạnh` → `Phường 11`, `Phường 25`; `Hà Nội` → `Ba Đình` → `Điện Biên`, `Kim Mã`; `Đà Nẵng` → `Hải Châu` → `Hải Châu 1`, `Thanh Bình`. Đây là dữ liệu demo để form chọn được, không tuyên bố danh mục hành chính cập nhật. `recipientPhone` dùng regex demo `^0\d{9}$`.

Các đơn seed có mã `THM-1001`…`THM-1011`; order 1001 pending, 1002 confirmed, 1003 packing, 1004 shipping COD, 1005 delivered gần đây gồm P01 + P09 để trả một phần, 1006 delivered cũ >7 ngày, 1007 cancelled, 1008 delivery_failed lần 1, 1009 returned_to_seller do customer_refused. Return seed `RET-2001` requested từ 1005/P01, `RET-2002` refund_pending, `RET-2003` refunded, `RET-2004` rejected từ 1005/P09. Tổng seed **11 order, 4 return**. Logic mock dùng ngày cố định `2026-10-18T10:00:00+07:00`. Khi khách tạo đơn mới, mã dùng tiền tố `THM-` và không trùng seed.

## 13. Hướng dẫn giao việc cho agent code và nghiệm thu

### 13.1 Cấu trúc FE đề xuất

```text
src/
  app/           router, storefront/account layout, customer guards, providers
  domain/        types, status labels, rules, money/date, validation
  services/      customer-facing interfaces, mock adapters, future HTTP adapters
  mock/          seed, localStorage repository, demo clock, demo customer session
  features/
    catalog/     C01-C03
    cart/        C04-C06
    account/     C07-C10
    orders/      C11-C12
    returns/     C13-C14
    reviews/     C15
  components/    Button, FormField, Table, Badge, Modal, ProductCard, EmptyState
  styles/        tokens.css, global.css, CSS Modules cạnh component
public/images/products/   ảnh demo có quyền sử dụng hoặc placeholder
```

Không cần đúng từng tên thư mục nếu agent giữ ranh giới trên. `domain` không import React; `features` không import `mock/seed` trực tiếp. Một file token màu và một map status label dùng chung. Route loader hoặc hook data gọi service; mutation invalidate/refresh selector theo dữ liệu store. Mock store là source of truth duy nhất; không duplicate order data ở từng page. Khi đổi mock → API, view và validation hiển thị giữ nguyên, chỉ thay adapter và mapping DTO.

### 13.2 Chia việc hai thành viên, tránh đụng file

| Gói | Người phụ trách | File/feature chính | Bàn giao tích hợp |
|---|---|---|---|
| Nền tảng | Một người làm trước, cả hai review | Vite/TS/router, layout, token, component chung, domain types, service interfaces, local store/seed | Commit/PR nền tảng được merge trước khi tách 2 nhánh feature. |
| Khám phá và mua hàng | Thành viên A | C01–C06: home, listing, product, cart, checkout, success | Dùng chung domain/interface, không tự tạo dữ liệu order riêng. |
| Tài khoản và sau mua | Thành viên B | C07–C15: auth, profile, address, orders, returns, reviews | Dùng cùng order/return mock; không dựng admin để đẩy trạng thái. |
| Tích hợp | Cả hai | Nối C03→C04→C05→C06→C12, C12→C14, consent/recommendation; responsive, accessibility, deploy | Chạy checklist §13.4, sửa lỗi xuyên màn trước báo cáo. |

Branch đề xuất `codex/foundation`, `codex/shop-flow`, `codex/customer-account`; PR nhỏ, một feature hoặc nhóm màn liên quan. Không commit secret, `.env` thật, ảnh không có quyền sử dụng hay build output. README phải có `npm install`, `npm run dev`, `npm run build`, cách chọn customer/reset seed, luồng demo, trạng thái mock/API và ghi rõ **admin chưa triển khai**. Repository có `.gitignore` cho `node_modules`, `dist`, `.env.local`. Vercel dùng **root directory của repo**: build command `npm run build`, output `dist`, rewrite mọi path SPA về `/index.html` nhưng để asset tĩnh được phục vụ trực tiếp. Khi lập remote, giữ file kế hoạch này trong repo để cả hai agent dùng chung.

### 13.3 Ma trận truy vết PTYC → màn → dữ liệu

| FR | Màn báo cáo UI / backlog | Dữ liệu |
|---|---|---|
| FR01 Trang chủ | C01 | categories/products; banner tĩnh mock |
| FR02 Danh mục | C02 | categories/products |
| FR03 Tìm kiếm | C01/C02 | products.name/description |
| FR04 Lọc | C02 | category, variant size/price, inventory, product materialGroup/suitableFor; bỏ filter màu theo thay đổi của nhóm |
| FR05 Chi tiết | C03 | product/images/variants/reviews |
| FR06 Size chart | C03; A05 sau báo cáo | size_charts/items |
| FR07 Đăng ký/đăng nhập | C07/C08 | users mock |
| FR08 Tài khoản/địa chỉ | C09/C10 | users/addresses |
| FR09 Giỏ hàng | C03/C04 | carts/cart_items/variants/inventory |
| FR10 Đặt hàng | C05/C06 | orders/order_items/addresses/inventory |
| FR11 Lịch sử đơn | C11/C12 | orders/order_status_history |
| FR12 Hủy đơn | C12; A08 sau báo cáo | orders.cancelReason/status history |
| FR13 Danh mục admin | Hoãn A04 | categories |
| FR14 Sản phẩm admin | Hoãn A02/A03 | products/product_images |
| FR15 Biến thể admin | Hoãn A03 | variants/sizes/colors |
| FR16 Tồn kho admin | Hoãn A03/A06 | inventory/variants |
| FR17 Đơn admin | Hoãn A07/A08 | orders/items/history; deliveryAttempt bổ sung |
| FR18 Khách hàng admin | Hoãn A12 | users/orders |
| FR19 Khuyến mãi | C05 áp mã; hoãn A11 tạo mã | coupons/coupon_usages/orders |
| FR20 Báo cáo admin | Hoãn A01/A14 | orders/items/inventory/returns bổ sung |
| FR21 Gợi ý AI | C01/C03 | recommendation mock, chỉ sản phẩm khả dụng |
| FR22 Thu thập hành vi | C09/C01–C04 | consent + CustomerEvent mock; chưa có collection DB |

Trong phase báo cáo: BM01 → C08–C10; BM02–03 → C03; BM04 → C04; BM05–06 → C05–C06/C11–C12; BM08 chỉ đọc tồn trên C03/C04; BM09 → C05; BM11 → C09/recommendation service. BM07, BM10 và phần admin của các BM khác hoãn theo A01–A14. **Trả hàng và giao thất bại chưa có FR/BM chính thức**, nên sau khi demo được chấp nhận, nhóm cần bổ sung chúng vào PTYC và thiết kế MongoDB nếu muốn báo cáo nhất quán.

### 13.4 Checklist nghiệm thu bắt buộc trước báo cáo UI

1. Mở được **C01–C15**; reload trực tiếp C03, C12, C14 trên local và Vercel không 404 giả. Không có menu/route admin.
2. Từ C01 tìm/lọc → C03 chọn màu/size → giỏ → login nếu Guest → checkout → success → C12; tổng tiền và item snapshot khớp.
3. C03 chặn biến thể hết hàng; C04/C05 báo lỗi khi tăng quá tồn; không tạo order hoặc coupon usage sai.
4. Hủy pending ở C12 cập nhật C11, timeline, reserved và lượt coupon; nút hủy biến mất đúng trạng thái.
5. C11/C12 trình bày đầy đủ case seed giao thất bại, khách từ chối, hoàn về shop và payment/refund status; lý do và số lần giao có trong timeline.
6. C12 tạo trả một phần → C14/C13 thấy `requested`; các case seed `refund_pending/refunded/rejected` xem được. Không cho trả quá qty hoặc quá 7 ngày; tiền dự kiến không vượt itemNet.
7. C05 áp được coupon hợp lệ và báo đúng lỗi mã hết hạn/không đủ điều kiện; đơn C12 giữ snapshot giảm giá.
8. C15 không cho review trùng order item; C03 chỉ hiển thị review `published` seed.
9. C09 tắt consent thì event cá nhân không ghi thêm, gợi ý về phổ biến; sản phẩm hidden/hết hàng không được đề xuất.
10. Mỗi form có label, lỗi inline, disabled/loading/success; keyboard dùng được cho modal/drawer; toàn bộ 15 màn dùng được trên mobile.
11. Đăng xuất/đăng nhập chuyển khách; refresh giữ mutation, Customer 1 không xem đơn/return/địa chỉ của Customer 2. Giao diện mua sắm không hiện nhãn kỹ thuật. Cách khôi phục seed chỉ ghi trong README.
12. README và phần trình bày nêu rõ FR13–FR18/FR20 và màn admin sẽ làm sau báo cáo; không diễn giải các trạng thái seed như tác vụ admin đã được implement.

Phase UI được coi là hoàn thành khi các mục trên chạy được bằng thao tác thật, không chỉ là ảnh tĩnh hoặc nút chuyển route. Kiểm thử build/preview của React được thực hiện ở phase code; tài liệu hiện tại chỉ là thiết kế và chưa xác nhận FE compile hay deploy thành công.

### 13.5 Quyền truy cập trong demo khách hàng

| Chức năng | Guest | Customer 1 / Customer 2 |
|---|---|---|
| Home, catalog, product, review published, giỏ tạm | Có | Có |
| Checkout | Chuyển login rồi quay lại | Có |
| Profile/address | Chuyển login | Chỉ dữ liệu của chính mình |
| Lịch sử đơn, hủy, tạo/xem return, viết review | Chuyển login | Chỉ order/item/return của chính mình và chỉ khi đủ điều kiện |
| Trạng thái giao thất bại/hoàn tiền | Không xem order riêng | Chỉ xem timeline seed của đơn mình; không có nút vận hành |

Guard chỉ mô phỏng ở FE. Khi nối BE, quyền truy cập phải được kiểm tra lại tại API; frontend không phải lớp bảo mật cuối cùng.

### 13.6 Thứ tự code để giảm phụ thuộc và tiêu chí bàn giao cho agent

1. Khởi tạo FE Git/Vite/TS; dựng token, layout, router, 404 và các component chuẩn. Commit nền tảng.
2. Tạo domain type, status map, validation, calculator tiền/tồn/return, seed cố định, mock repository và service. Kiểm tra bằng kịch bản tính tiền/transition quan trọng trước khi dựng trang để tránh UI chứa logic nghiệp vụ rời rạc.
3. Dựng C01–C06 để có catalog/cart/checkout; dựng C07–C10 để có session/profile/address; sau đó C11–C12 cho đơn.
4. Dựng C13–C15, gợi ý/consent; nối dữ liệu xuyên màn khách. Không dựng A01–A14 ở bước này.
5. Chạy checklist §13.4, sửa responsive/accessibility và deep link, cập nhật README, deploy Vercel. Chỉ nối API sau báo cáo UI và khi BE contract được chốt.

Agent triển khai phải giữ đủ **15 nhóm màn C01–C15**, mọi field/action trong §10.1, trạng thái khách ở §11 và seed §12. A01–A14 ở §10.2 cùng các service admin là backlog, không nằm trong PR phase báo cáo UI. Nếu phải thay đổi scope hoặc quy tắc do bất khả thi kỹ thuật, cập nhật file này trong cùng PR và chỉ rõ màn/flow bị ảnh hưởng; không tự thay yêu cầu bằng nút giả không có hành vi. Không cần hỏi lại về màu, route, field, vai trò khách, chính sách demo hay cấu trúc mock vì chúng đã được chốt tại đây.

## 14. Hợp đồng FE → .NET API đề xuất

Đây là **consumer contract do FE đề xuất**, chưa tuyên bố DBML hiện tại đã đủ triển khai. Prefix /api/v1; request/response JSON camelCase, ID string, tiền VND là integer, thời gian ISO 8601 UTC. Danh sách phân trang trả {items,page,pageSize,total}. Lỗi nghiệp vụ trả {code,message,fieldErrors?:Record<string,string[]>} với HTTP status tương ứng; FE hiển thị lỗi field và giữ giá trị form. API chỉ trả dữ liệu user đăng nhập, không nhận userId do client tự gửi để quyết định quyền.

| Cụm màn | Endpoint/động từ | Request/response chính |
|---|---|---|
| C01–C03 | GET /categories, GET /products, GET /products/{productId}, GET /size-charts/{id}, GET /products/{productId}/reviews | Products nhận q,category,size,material,suitableFor,minPrice,maxPrice,inStock,sort,page,pageSize; `material` và `suitableFor` có thể lặp lại. Trả product + image + variant/available stock. |
| C07–C09 | POST /auth/login, POST /auth/register, POST /auth/logout, GET /auth/session, GET/PATCH /me | Login body `{phone,password}`; register body `{fullName,phone,password}`; số điện thoại unique. Khi có BE, session dùng cookie HttpOnly cùng origin `/api`; FE không lưu password/token trong store. Mock hiện tại lưu credential cục bộ chỉ để trình bày. |
| C10 | GET/POST /me/addresses, PATCH/DELETE /me/addresses/{id}, PUT /me/addresses/{id}/default | Address input gồm người nhận, phone, tỉnh/quận/phường, dòng địa chỉ, postalCode. |
| C04–C06 | GET /cart, PUT /cart/items/{variantId}, DELETE /cart/items/{variantId}, POST /checkout/quote, POST /orders | Quote nhận variant/quantity đã chọn, địa chỉ, coupon; server tính lại giá/tồn/phí. POST /orders có header Idempotency-Key; trả orderCode và snapshot. |
| C11–C12 | GET /me/orders, GET /me/orders/{orderCode}, POST /me/orders/{orderCode}/cancel | Cancel body {reason}; BE kiểm tra transition; order giữ address/item/discount snapshot và status events. |
| C13–C14 | GET/POST /me/returns, GET /me/returns/{returnId} | Create body {orderCode,items:[{orderItemId,quantity}],reason,description,evidenceIds?}; server kiểm tra hạn/số lượng chưa trả và tính tiền hoàn. |
| C15 | GET /me/reviews, GET /me/reviewable-items, POST /reviews | Create body {orderItemId,rating,comment}; BE chặn trùng orderItem. |
| FR21–22 | GET /recommendations, POST /customer-events, PUT /me/recommendation-consent | Event chỉ ghi khi đã được phép; recommendation loại product/variant không khả dụng. |
| Policy demo → BE | GET /storefront/policies | Trả returnWindowDays,maxDeliveryAttempts,shippingFee,freeShippingThreshold,currency; FE dùng để hiển thị, BE vẫn là nguồn quyết định khi thao tác. |

### 14.1 Nguồn dữ liệu và khoảng trống DB

| Nhóm | Trạng thái trong DBML hiện tại | Việc BE/MongoDB cần làm |
|---|---|---|
| Users, addresses, categories, sizes, colors, charts, products, images, variants, inventory, carts, orders, items, coupons, reviews | **Đã có logical table** | Chọn embed/reference, index và DTO; không chuyển nguyên bảng int FK thành Mongo document một cách máy móc. |
| Return/refund | **Chưa có** | returnRequests gồm item/số lượng/lý do/timeline/kiểm hàng/tiền hoàn; refund transaction riêng để hoàn một phần. |
| Giao thất bại/khách từ chối | **Chưa đủ** | Delivery attempt có reason/attempt/time/actor; order events cho giao lại, hoàn về, kiểm hàng; không coi “bom hàng” là một nhãn thay mọi trạng thái. |
| Payment và kho | **Chưa đủ lịch sử** | Payment transaction và inventory movement/audit; đặt/hủy/hoàn phối hợp order, coupon usage, reservation trong transaction hoặc cơ chế nhất quán tương đương. |
| Gợi ý/consent/policy | **Chưa có** | Customer events, consent và commerce policy/config trong MongoDB; quản lý thời hạn lưu event. |
| Guest cart, ảnh theo màu, product slug | **Chưa có/không bắt buộc ngay** | Guest cart do FE localStorage và merge khi login; ảnh mapping màu là mở rộng; route product dùng ID nên không cần slug. |
| Thông tin mặc, facet lọc và gợi ý size | **Thiếu trong DBML** | `products` cần thêm `materialGroup` mã kiểm soát, `suitableFor[]` mã mục đích sử dụng, `careInstructions`; `material` vẫn giữ mô tả chất liệu cụ thể. Mỗi `size_chart_item` cần `heightMinCm`, `heightMaxCm`, `weightMinKg`, `weightMaxKg` hoặc fit guide riêng gắn product/size. BE index `materialGroup` và `suitableFor` để lọc; đo size theo từng kiểu dáng trước khi bán thật. |

Unique index tối thiểu: phone, SKU, orderCode, coupon code, category slug, tổ hợp (productId,sizeId,colorId), và một review mỗi orderItemId. Email có trong ERD nhưng chưa triển khai trong FE/contract auth này. Index tra cứu: product category/status, order (userId,placedAt), return (userId,requestedAt). BE không trả passwordHash hoặc Mongo _id raw vào view; mapper DTO đổi sang id string.

### 14.2 Cấu hình demo và ranh giới tích hợp

Trong chế độ dữ liệu nội bộ, `src/domain.ts` giữ `demoPolicy` để không rải chính sách ở component; `src/seed.ts` dùng clock 18/10/2026. Khi có BE, policy lấy từ `GET /storefront/policies`, ngày/stock/giá/khuyến mãi do server quyết định. `VITE_DATA_SOURCE=mock` và `VITE_API_BASE_URL=/api/v1` trong `.env.example` là cấu hình dự kiến; API mode chưa được nối vào màn hình. Chỉ có một giao diện mua sắm.

### 14.3 Ma trận màn → dữ liệu → API

| Màn | FR/BM | Logical DB hoặc bổ sung | API |
|---|---|---|---|
| C01–C03 | FR01–06, FR21; BM02–03 | categories/products/variants/images/inventory/size charts/reviews | catalog + recommendations |
| C04–C06 | FR09–10, FR19; BM04–06, BM09 | carts/orders/items/coupons/addresses | cart + quote + orders |
| C07–C10 | FR07–08; BM01 | users/addresses + consent | auth + me + addresses |
| C11–C12 | FR11–12; BM05–06 | orders/items/status history + delivery attempts/refund | me/orders |
| C13–C14 | Yêu cầu giảng viên | returnRequests/refunds mới | me/returns |
| C15 | Review gắn FR05 | product_reviews | reviews |

### 14.4 Rà soát màn FE ngày 19/10/2026

Đối chiếu [PTYC](https://docs.google.com/document/d/1Em27nbGtUA5pnxycNpFuXqX-wOml-ljrIH8b34GadJ4/edit), §4/§10 của file này và `db.txt`: **15/15 nhóm màn khách có route và tương tác chính**. Nhóm admin A01–A14 không nằm trong phạm vi UI khách đã chốt. PTYC gốc có FR01–FR12, FR21–FR22 cho khách; yêu cầu trả hàng/giao thất bại được bổ sung sau PTYC. BM01 vẫn quy định email duy nhất, còn quyết định FE hiện là đăng nhập số điện thoại. FR04 cũ nêu lọc màu; theo yêu cầu nhóm ngày 19/10/2026, C02 thay bằng chất liệu/phù hợp cho vì tập màu biến thể quá lớn. Cần cập nhật PTYC và thiết kế MongoDB cho cả hai quyết định trước khi làm BE.

| Màn | Kết quả rà soát UI | Dữ liệu/giới hạn cần xử lý tiếp |
|---|---|---|
| C01–C02 | Trang chủ, danh mục, tìm/lọc/sort/phân trang có route và thao tác; C02 lọc bằng chất liệu/phù hợp cho thay cho màu. | Nội dung chủ đạo và ảnh hiện là dữ liệu nội bộ; cần CMS/catalog API và facet có cấu trúc khi tích hợp. |
| C03 | Chi tiết, màu/size/tồn, gallery, đánh giá, liên quan, bảng size riêng theo sản phẩm gồm số đo và chiều cao/cân nặng; bảng chất liệu/phù hợp/bảo quản. | Khoảng đo seed cần xác thực cho từng mẫu. Hai trường mô tả và bốn trường khoảng size chưa có ở DBML. |
| C04–C06 | Giỏ, checkout, coupon, địa chỉ, chọn phương thức, tạo đơn và xác nhận có thao tác; checkout mở được chính sách đổi trả. | Thanh toán và vận chuyển chưa có nhà cung cấp thật; HTTP adapter chưa được nối vào màn. |
| C07–C10 | Đăng nhập/đăng ký bằng số điện thoại, hồ sơ, consent, đăng xuất, CRUD địa chỉ và guard route. | Chưa có SMS khôi phục mật khẩu; mật khẩu ở localStorage chỉ phù hợp dữ liệu thử, BE phải hash và quản lý phiên. |
| C11–C12 | Danh sách/chi tiết đơn, snapshot, timeline, hủy đơn, case giao thất bại/từ chối nhận. | Các sự kiện vận chuyển hiện là seed; BE cần bổ sung attempt và payment/refund ledger. |
| C13–C14 | Danh sách, tạo trả một phần, chi tiết trạng thái/tiền hoàn, giới hạn hạn trả và số lượng. | File bằng chứng hiện chỉ lưu tên file, chưa upload; return/refund chưa có trong DBML. |
| C15 | Danh sách item đủ điều kiện, gửi và xem đánh giá, ngăn đánh giá trùng. | Duyệt review phải do BE/admin xử lý. |

Rà soát tĩnh và `npm run lint`/`npm run build` đã đạt sau thay đổi. Chưa xác nhận toàn bộ checklist §13.4 bằng thao tác trình duyệt hay Vercel; các mục đó vẫn cần chạy trước khi gọi UI hoàn tất. Giao diện chỉ có một chế độ mua sắm, không có toolbar hoặc route đổi chế độ.
