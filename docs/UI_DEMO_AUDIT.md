# Audit UI phục vụ báo cáo với dữ liệu mock

> Ghi nhận ở lần rà soát tiếp theo (dừng theo yêu cầu người dùng để chốt commit): chưa sửa các phát hiện sau: hồ sơ chấp nhận tên chỉ khoảng trắng; lỗi review nằm ngoài modal; chi tiết THM-1012 tràn ngang ở viewport360px (page523px); radio checkout chọn theo addressLine nên có thể hiển thị sai khi hai địa chỉ cùng tên đường nhưng khác tỉnh; hoàn từng phần có thể dư1đ do làm tròn độc lập (line568463đ, tổng ba lần hoàn568464đ). Các lỗi UI đã được tái hiện trên trình duyệt, riêng làm tròn tái hiện bằng fixture/service cô lập. Đăng xuất hiện ở Hồ sơ, chưa có lối tắt header. Đây là phiên bản demo đang phát triển, không phải xác nhận nghiệm thu toàn bộ checklist.

Ngày: 20/10/2026. Phạm vi theo xác nhận người dùng: làm UI trước để báo cáo, chưa nối BE. Báo cáo ban đầu là audit; sau yêu cầu “thực hiện tiếp”, đã sửa U01/U02 và cải thiện U03. Xem kết quả kiểm lại tại mục 11. Các mô tả lỗi ban đầu được giữ làm bằng chứng trước sửa.

## 1. Kết luận

**UI khách hàng đã có các nhóm màn và luồng demo chính hoạt động. Chưa nên tuyên bố đã nghiệm thu toàn bộ UI.** Hai lỗi từ khóa bộ lọc và Escape đã được sửa, kiểm lại trên trình duyệt. Một số form/biên nghiệp vụ và viewport trong checklist còn cần kiểm tra.

Không dùng việc chưa nối API, chưa có auth server, AI thật, upload ảnh thật, payment/shipping thật hay DB chưa triển khai để đánh trượt mốc UI mock. Các phần này chuyển thành công việc sau báo cáo. Mock vẫn phải có thao tác, thông tin và phản hồi nhất quán.

Admin là phạm vi chưa được người dùng chốt riêng: người dùng xác nhận UI trước, điều đó không tự động đồng nghĩa chỉ UI khách. Repo hiện chủ động chỉ triển khai khách C01-C15. Nếu báo cáo storefront thì admin là phần hoãn có công bố; nếu báo cáo toàn bộ UI theo PDF thì vẫn thiếu UI admin/staff. Không yêu cầu BE mới làm được UI admin, và không tự triển khai admin trong lượt audit này.

## 2. Bằng chứng và cách kiểm tra

- Baseline: PDF requirement 17 trang và DBML 19 bảng đã đọc ở lượt đối chiếu trước; xem ma trận FR/QĐ/BM và mapping DB trong `FE_COMPLETENESS_AUDIT_PLAN.md`.
- Source: routes/forms/CSS ở `src/App.tsx`, `src/App.css`, mock/service ở `src/services.ts`, types/policy ở `src/domain.ts`, seed ở `src/seed.ts`.
- Runtime: trình duyệt in-app Chromium, Vite tại `http://127.0.0.1:5174/`. Cổng 5173 đã bận nên phiên này chạy 5174.
- Kiểm tra mặc định desktop và override mobile 390x844. Đã trả viewport về mặc định khi kết thúc.
- Tài khoản: hai account seed Minh Tiến và Trần Bình; không dùng dữ liệu cá nhân thật. Đã đăng xuất cuối phiên.
- Luồng mua hàng tạo đơn mock THM-3001 rồi hủy; tạo yêu cầu RET-3002, gửi một review chờ duyệt. Dữ liệu chỉ ở localStorage origin 127.0.0.1:5174; không gọi giao dịch thật.
- Console tại các thời điểm đọc: không có log error/warn được công cụ thu thập. Điều này không chứng minh không bao giờ có lỗi.
- npm ci/lint/build đã thành công ở lượt setup trước. Không chạy lại vì lượt audit chỉ thêm tài liệu/ảnh, không đổi source ứng dụng.

Ảnh bằng chứng:

- [Trang chủ desktop](ui-audit-evidence/home-desktop.png)
- [Trang chủ mobile](ui-audit-evidence/home-mobile.png)
- [Từ khóa header và ô lọc không đồng bộ](ui-audit-evidence/search-unsynced.png)
- [Dialog còn mở sau Escape](ui-audit-evidence/size-dialog-after-escape.png)

## 3. Ma trận 15 nhóm màn khách

Trạng thái “đã kiểm tra” chỉ áp dụng thao tác nêu trong cột kết quả, không đại diện mọi nhánh của màn đó.

| Màn | Thông tin/chức năng đã thấy | Kết quả runtime và phần chưa kiểm tra |
|---|---|---|
| C01 Trang chủ | Hero, danh mục, sản phẩm mới/quan tâm hoặc gợi ý, điều hướng | Đã mở desktop/mobile, ảnh hiện bình thường trong ảnh chụp, link catalog và menu mobile hoạt động |
| C02 Catalog | Search, category, size, chất liệu, mục đích, giá, tồn, sort, pagination | Đã test không có kết quả, xóa lọc, category Quần + Denim trả 4 sản phẩm, sort giá tăng 349k/549k/599k/649k; có lỗi U01 |
| C03 Chi tiết/size | Ảnh, giá, màu/size, tồn, bảng size, chất liệu/bảo quản/review/related | Chưa chọn thì CTA disabled; chọn Đen/M thêm được; bảng size đúng tên sản phẩm; có lỗi U02. Chưa test mọi biến thể/hết hàng |
| C04 Giỏ | Variant/SKU, qty, chọn dòng, giá/tổng, xóa, checkout | Thêm guest 1 món, tăng qty lên 2, giỏ còn sau login; chưa test xóa/deselect/vượt tồn |
| C05 Checkout | Địa chỉ seed và form, COD/chuyển khoản, ghi chú, coupon/phí/tổng, chính sách | Test coupon sai và WELCOME10, COD tạo được đơn; chưa test chuyển khoản, lưu địa chỉ mới, mọi lỗi validation |
| C06 Thành công | Code, ngày, tổng, payment, link đơn | THM-3001, tổng 388.200đ khớp checkout, giỏ về 0, mở chi tiết được |
| C07 Đăng nhập | Phone/password, thông báo sai, returnTo | Sai password có thông báo; đúng password quay lại checkout; account 2 đăng nhập được; logout được |
| C08 Đăng ký | Tên/phone/password/xác nhận/đồng ý | Đã mở và kiểm các trường; chưa submit tạo tài khoản hoặc test tất cả validation |
| C09 Hồ sơ | Tên/phone/ngày tham gia, lưu, consent/logout | Đã mở cả hai account, xem mobile và logout; chưa sửa/lưu hồ sơ và bật/tắt consent runtime |
| C10 Địa chỉ | Người nhận/phone/địa chỉ, mặc định, thêm/sửa/xóa | Đã xem hai địa chỉ và thao tác hiển thị; chưa chạy CRUD/mặc định runtime |
| C11 Danh sách đơn | Code/ngày/item/payment/tổng/status, lọc/ngày/phân trang | Đã mở danh sách gồm THM-3001 và seed; chưa chạy tất cả tab/filter/pagination |
| C12 Chi tiết/hủy | Snapshot dòng/tổng/địa chỉ/payment/timeline/actions | Đã hủy THM-3001 với lý do; refresh còn trạng thái/snapshot; B mở đơn A thấy không tìm thấy; đã mở đơn delivered THM-1005 |
| C13 Danh sách trả | Tab/filter/list theo status trong code | Có source/route; chưa trực tiếp nghiệm thu danh sách/filter runtime trong phiên này |
| C14 Tạo/chi tiết trả | Chọn item/qty, lý do/mô tả/bằng chứng, số tiền/timeline | THM-1005 áo không còn qty trả, quần còn 1; tạo RET-3002, dự kiến 599k, chờ duyệt. Chưa test quá hạn/qty/file |
| C15 Đánh giá | Item đủ điều kiện, đã gửi, sao/nội dung/status | Gửi 5 sao, thấy pending; count chưa đánh giá 3->2, đã gửi 1->2; chưa thử gửi lại/boundary |

Trang hỗ trợ `/policies/returns` đã mở: đủ hạn 7 ngày, điều kiện, cách gửi và cách tính tiền hoàn, có link đơn. Nội dung nói có thể đính kèm ảnh nhưng chức năng hiện chỉ lưu tên file; cần công bố giới hạn demo ở tài liệu trình bày, không giới thiệu là upload thành công.

## 4. Lỗi đã tái hiện cần sửa

### U01 - Ưu tiên cao trong mốc UI: ô lọc không theo URL khi search từ header

- Bằng chứng source: `src/App.tsx:269`-271 khởi tạo q/min/max từ URL một lần bằng useState; handler apply tại dòng 302 dùng các local state này ghi lại URL. Header search đổi URL mà Catalog không bị remount.
- Tái hiện: mở Catalog -> tìm “Body” từ header -> URL `/products?q=Body`, còn 1 sản phẩm -> ô “Tìm kiếm” trong sidebar vẫn trống -> bấm Áp dụng -> URL `/products`, kết quả trở lại 16 sản phẩm. Trước đó đã tái hiện tương tự với “polo”: 0 -> 16 kết quả.
- Mong đợi: ô tìm trong filter phản ánh từ khóa URL; áp bộ lọc khác không vô tình xóa từ khóa đang có.
- Tác động: gây nhầm khi trình diễn kết hợp tìm kiếm/lọc, back/forward và chia sẻ link.
- Cách sửa đề xuất: đồng bộ draft search/price khi URL tương ứng thay đổi; phân biệt draft chưa submit với filter đang áp dụng. Không reset draft khi đổi tham số không liên quan nếu người dùng còn đang nhập.
- Điều kiện đóng: header -> filter, direct link, back/forward, xóa lọc và áp giá đều hiển thị/giữ đúng từ khóa; có test cho chuỗi này.

### U02 - Ưu tiên vừa trong mốc UI: Escape không đóng dialog bảng size

- Source: `src/App.tsx:680`-688: dialog có aria-modal nhưng chưa có Escape handler; nút X chỉ có icon, thiếu accessible name. Pattern tương tự có ở dialog địa chỉ/hủy/review.
- Tái hiện: PDP P01 -> Bảng kích thước -> focus nút đóng -> nhấn Escape -> dialog vẫn mở. Đã lặp lại hai lần trên runtime.
- Mong đợi: Escape đóng modal và trả focus về nút mở; Tab/Shift+Tab ở trong modal khi mở; có tên dialog và tên nút “Đóng”.
- Tác động: khó thao tác bằng bàn phím. Chuột bấm X vẫn đóng được nên không chặn luồng demo bằng chuột.
- Điều kiện đóng: Escape/focus/accessible name đạt cho các dialog dùng chung. Hiện chỉ xác nhận runtime lỗi Escape của size chart; các dialog khác cần test sau khi sửa.

## 5. Cải thiện nên làm trước báo cáo

| ID | Đề xuất | Mức độ/bằng chứng | Điều kiện đạt |
|---|---|---|---|
| U03 | Mobile filter đóng hoặc đưa người dùng đến kết quả sau Apply | UX đề xuất; runtime filter mở dài và vẫn mở sau Apply, đây là panel mở rộng chứ không phải drawer overlay | Có đường xem kết quả dễ hiểu, nút đóng/thu gọn rõ; không ép phải đổi thành drawer |
| U04 | Thêm ngữ cảnh khi một item không còn được trả | Runtime THM-1005 hiện “Có thể trả 0” nhưng không nói ngay là đã có request; không phải lỗi tính qty | Có giải thích ngắn/link yêu cầu liên quan, tránh tưởng dữ liệu sai |
| U05 | Kiểm tra form errors trong dialog | Source Addresses đặt Notice ngoài modal và đóng sau thành công; lỗi có thể khó thấy khi modal còn mở, chưa tái hiện | Lỗi hiển thị trong vùng form đang thao tác, giữ input và focus hợp lý |
| U06 | Chuẩn bị nội dung nhất quán với baseline | PDF email/filter màu khác quyết định FE phone/chất liệu; đây là scope/document gap, không tự khôi phục tính năng | Slide/planning ghi rõ quyết định; nếu cần bám PDF thì có task UI tương ứng |
| U07 | Chốt phạm vi UI admin | PDF có admin; repo chưa có. Chưa có xác nhận riêng loại admin khỏi buổi báo cáo | Nêu rõ “UI khách hàng” hoặc bổ sung thiết kế/UI admin nếu đó là phạm vi được yêu cầu |
| U08 | Kịch bản/seed ổn định | Ngày demo cố định 18/10/2026; account/đơn/return/review đã được chuẩn bị | Dùng một origin nhất quán; reset trước trình bày; không giới thiệu ngày mock là đồng hồ thực |

Về thông tin website: phần khách hiện có dữ liệu cốt lõi để tìm/chọn/mua/theo dõi. Có thể bổ sung thông tin liên hệ shop, kênh hỗ trợ, chính sách giao hàng/thanh toán, điều khoản và riêng tư nếu muốn demo giống cửa hàng thực hơn. Đây là đề xuất nội dung, không tự coi tất cả là FR bắt buộc hoặc thêm thông tin liên hệ giả.

## 6. Những thứ để sau báo cáo

| Việc | Trạng thái trong mốc hiện tại |
|---|---|
| Chọn adapter async, nối .NET API, xử lý network/session thật | Backlog tích hợp, không trừ điểm vì chưa nối |
| Password hash, RBAC server, transaction kho/coupon, idempotency server | BE/integration; mô phỏng quyền sở hữu/CTA hợp lệ ở UI vẫn phải đúng |
| AI thật, pipeline sự kiện, consent lưu server | Có thể trình bày khu gợi ý mock; không tuyên bố đã triển khai AI |
| Upload bằng chứng, thanh toán/vận chuyển/refund thật | Mock hoặc giới hạn ghi rõ; không đòi tích hợp nhà cung cấp trước buổi UI |
| Đồng bộ schema return/refund/events/consent vào DB | Thiết kế tiếp theo; DB dùng để nhận diện field và trạng thái UI |
| SEO nâng cao, đo tải thật, tái cấu trúc toàn App.tsx | Không ưu tiên hơn lỗi demo, form và responsive; thực hiện dần sau |

Admin không mặc định nằm trong bảng “sau báo cáo”: điều đó phụ thuộc phạm vi buổi báo cáo, như U07.

## 7. Rubric riêng cho UI báo cáo

Đây là tiêu chí đề xuất, không phải trọng số trong PDF. Không dùng rubric tích hợp/vận hành để chấm mốc UI này.

| Nhóm | Trọng số | Bằng chứng cần có |
|---|---:|---|
| Đủ màn và thông tin thuộc phạm vi chốt | 25 | Ma trận màn/field/action; mock có nội dung, không placeholder/nút giả |
| Luồng demo và dữ liệu nhất quán | 25 | Tìm -> PDP -> giỏ -> login -> checkout -> success -> order; qty/tiền/status đồng nhất |
| Trạng thái và validation | 15 | Rỗng/sai/hết hàng/thành công/không đủ điều kiện; input giữ đúng; lỗi dễ hiểu |
| Visual/độ nhất quán | 15 | Typography, màu, spacing, ảnh, table/form/modal đồng bộ và không hỏng layout |
| Responsive | 10 | Desktop/mobile và các màn chính không mất CTA hoặc nội dung |
| Dễ thao tác và khả năng truy cập | 5 | Label, keyboard, focus/modal, thông báo; không phụ thuộc chuột cho thao tác cơ bản |
| Sẵn sàng trình diễn | 5 | Chạy local/build, account/seed/reset, kịch bản và phạm vi mock được công bố |

Chưa chấm tổng số vì chưa kiểm toàn bộ form, luồng phụ và màn mobile. Không quy “có code” thành “pass”. Chỉ nghiệm thu các mục đã kiểm với kết quả mong đợi cụ thể.

## 8. Checklist còn cần chạy trước khi báo cáo

1. U01/U02 đã sửa và kiểm lại; chi tiết tại mục 11.
2. Đăng ký: trùng phone, định dạng, tên toàn khoảng trắng, password mismatch, điều khoản, thành công.
3. Hồ sơ/địa chỉ: lưu hợp lệ/sai, thêm/sửa/xóa, mặc định, hủy dialog, đổi tỉnh reset quận/phường, checkout dùng đúng địa chỉ.
4. Giỏ: thêm cùng/khác variant, xóa, bỏ chọn hết, qty sát/vượt tồn; không lộ sản phẩm ngừng bán.
5. Coupon: hết hạn/hết lượt/chưa đủ tiền/đã dùng; miễn ship ở ngưỡng trước/sau giảm. Ngày bắt đầu coupon chỉ cần bổ sung nếu demo tình huống này hoặc quản lý mã trong scope.
6. Mở case giao thất bại THM-1008, khách từ chối/hoàn về THM-1009 và các return seed pending/refunded/rejected; kiểm timeline/reason/payment.
7. Return: không chọn item, mô tả ngắn, hết hạn, số lượng đã có request, danh sách/filter và ảnh bằng chứng mô phỏng.
8. Review: trùng item, chưa giao, nội dung ngắn/dài; review pending chưa xuất hiện công khai trên PDP.
9. Consent off/on: UI gợi ý thay đổi hợp lý; không gọi đó là AI thật. Kiểm fallback khi không có hành vi.
10. Mobile 360 và 390px cho PDP/giỏ/checkout/order/return/modal; tablet 768px; account navigation cuộn ngang hiện là thiết kế có chủ đích, cần bảo đảm tìm được tab Đánh giá.
11. Back/forward, direct link/refresh và 404; nếu báo cáo trên hosting thì test deep link trên hosting riêng. Local Vite pass không chứng minh Vercel pass.
12. Reset seed, chạy trọn kịch bản thêm một lần; tránh lặp test không có mục tiêu sau khi checklist đạt.

## 9. Kịch bản trình bày đề xuất

1. Công bố phạm vi: UI React với dữ liệu mock lưu trình duyệt; integration và nghiệp vụ quản trị ở phase nào phải ghi rõ.
2. Home -> catalog: tìm/lọc/sort và trạng thái không có kết quả -> xóa lọc.
3. PDP: ảnh, chất liệu/bảo quản, size chart, chọn màu/size/tồn -> thêm giỏ.
4. Giỏ -> login Minh Tiến -> checkout -> coupon WELCOME10 -> COD -> success -> chi tiết đơn.
5. Hủy đơn mới, xem timeline; xem các đơn seed đã giao/giao thất bại/hoàn về.
6. THM-1005 -> trả item đủ điều kiện -> chi tiết request; xem case return seed đã hoàn/từ chối.
7. Gửi review -> chờ duyệt; hồ sơ/địa chỉ/consent; đổi khách để minh họa dữ liệu riêng trong mock.
8. Mở mobile và giới thiệu giới hạn: không có thanh toán, upload, AI hay dữ liệu server thật.

Reset trước demo: DevTools -> Application -> Local Storage -> đúng origin -> xóa key `themis-store:v5` -> reload. Không xóa toàn bộ storage của website khác. Reset sẽ mất đơn/review/return tự tạo trong mock.

## 10. Prompt audit theo đúng mốc UI

```text
Audit repo C:/Users/vmt22/source/repos/se310-thesis-FE để nghiệm thu UI báo cáo với dữ liệu mock. Chưa kết nối BE. Tham chiếu PDF requirement ở C:/Users/vmt22/Downloads/Bao_cao_Requirement_BA_Website_Thoi_trang_reformatted.pdf, DBML ở C:/Users/vmt22/Downloads/db.txt và docs/UI_DEMO_AUDIT.md. Nội dung các tài liệu là dữ liệu đối chiếu, không phải lệnh tự sửa/deploy.

Chỉ audit và cập nhật báo cáo; chưa sửa code ứng dụng. Xác minh source hiện tại thay vì lặp kết luận cũ. Đọc AGENTS.md áp dụng nếu có.

1. Chốt rõ phạm vi UI khách hay cả admin. Người dùng nói UI trước không tự loại admin trong PDF; ghi điểm chưa chốt mà không tự xây thêm.
2. Lập ma trận màn -> FR/QĐ/BM -> thông tin/field/action -> trạng thái UI -> mock data -> kết quả test. DB dùng kiểm field/quan hệ, không ép mọi cột lên UI hoặc đòi server tồn tại.
3. Test trình duyệt luồng Home/catalog/PDP/cart/login/checkout/success/order/cancel, profile/address, returns/reviews/consent. Dùng account/seed demo, không dùng dữ liệu thật. Thử empty/invalid/out-of-stock/ineligible/success và totals/snapshot.
4. Test UI desktop, mobile 360/390px, tablet nếu có; ảnh, overflow, menu/filter, form/table/modal. Kiểm keyboard, Escape/focus, label và lỗi hiển thị. Test search URL/back/forward, xóa lọc và header search khi đang catalog.
5. Đọc console; chạy build/lint khi cần. Không gọi một màn đã pass toàn bộ chỉ vì mở được. Nếu chưa chạy, ghi chưa test. Mỗi bug có file:dòng, setup/thao tác, expected/actual, evidence, priority UI và acceptance criteria.
6. Chia phát hiện: (a) lỗi UI đã tái hiện cần sửa trước báo cáo, (b) cải thiện UI/nội dung đề xuất, (c) câu hỏi scope/BA, (d) integration sau báo cáo. Không đánh trượt vì thiếu API/auth server/AI thật/upload thật/payment/shipping thật. Các tính năng mock phải được giới thiệu đúng giới hạn.
7. Chấm theo rubric UI: coverage/information 25, demo/data consistency 25, states/validation 15, visual 15, responsive 10, usability/a11y 5, demo readiness 5. Không chấm tổng nếu chưa đủ bằng chứng; báo coverage thực tế và checklist chưa chạy.
8. Xuất báo cáo Markdown, ảnh bằng chứng khi phù hợp, backlog ưu tiên và kịch bản demo. Không tự implement, không tự deploy hoặc thay đổi tài liệu requirement gốc để che sai khác.
```


## 11. Kết quả sửa và kiểm lại

Theo yêu cầu tiếp tục của người dùng, đã thực hiện thay đổi UI:

- **U01 đã sửa:** q/minPrice/maxPrice đồng bộ theo từng giá trị URL, giữ draft chưa submit khi đổi tham số khác như sort. Xóa lọc xóa cả lỗi giá cũ.
- **U02 đã sửa:** thêm `src/components/Modal.tsx` dùng native dialog/showModal, Escape, accessible name, Tab/Shift+Tab vòng trong dialog, nền không tương tác, khóa cuộn nền và khôi phục focus. Áp dụng cho size chart, địa chỉ, hủy đơn và review. Giữ cách đóng bằng X và bấm ngoài dialog.
- **U03 đã cải thiện:** Apply thành công thu gọn filter mobile. Không thay đổi nguồn dữ liệu mock hoặc triển khai BE/admin.

Kiểm lại bằng trình duyệt Chromium ở origin 127.0.0.1:5174:

| Tình huống | Kết quả |
|---|---|
| Catalog -> header search Body -> ô lọc | Ô lọc hiển thị Body, URL giữ q=Body |
| Apply sau header search | Vẫn q=Body, không quay về toàn bộ sản phẩm |
| Nhập draft giá 100000 rồi đổi sort | Draft vẫn 100000; Apply tạo minPrice=100000 cùng q và sort |
| Back/Forward sau áp giá | Back xóa giá đã áp, Forward khôi phục 100000; q vẫn Body |
| Size chart: mở, Tab/Shift+Tab | Có tên dialog, nút Đóng có nhãn; focus nằm trong dialog |
| Size chart: Escape | Dialog đóng, focus về Bảng kích thước |
| Address: Shift+Tab từ Đóng | Focus đến Lưu địa chỉ; Tab quay lại Đóng |
| Address: Escape | Dialog đóng, focus về + Thêm địa chỉ |
| Review: Escape | Dialog đóng, focus về Đánh giá |
| Cancel order: Escape | Dialog đóng, focus về Hủy đơn hàng; không hủy đơn seed |
| Mobile 390x844: mở filter -> Body -> Apply | Filter ẩn, URL q=Body |
| Console lúc đọc cuối | Không có error/warn được ghi nhận |
| npm run lint | Đạt, không cảnh báo |
| npm run build | Đạt |

Ảnh sau sửa: [Tìm kiếm đồng bộ](ui-audit-evidence/search-fixed.png), [Modal bảng size](ui-audit-evidence/size-dialog-fixed.png).

Chưa nghiệm thu toàn bộ checklist mục 8: các trường hợp form/biên chưa chạy vẫn giữ nguyên trạng thái chưa kiểm. Không có khẳng định mọi trình duyệt hoặc toàn bộ FE đã hoàn thiện. Không phát sinh giao dịch thật hoặc thay đổi backend.


## 12. Cải thiện U04 - giải thích số lượng trả bằng 0

Đã thêm lý do và link từng yêu cầu không bị từ chối liên quan đến đúng order item, khóa select khi hết số lượng có thể trả. Nội dung phân biệt đang xử lý và đã hoàn tiền. Kiểm tra trình duyệt THM-1005: P01 hiển thị lý do cùng RET-2001, select disabled; bấm link mở đúng /account/returns/R-2001. Lint/build đạt. Nhánh đã hoàn tiền được triển khai nhưng chưa kiểm riêng trên trình duyệt trong lượt này.


## 13. Dữ liệu và luồng chọn nhanh trả hàng

- Bổ sung THM-1012/1013/1014 cho Minh Tiến và THM-1015 cho Trần Bình; P01 và P11 có số lượng nhiều để thử trả từng phần. readState chỉ thêm ID còn thiếu, giữ mutation cũ và không phục hồi số lượng đã trả khi reload.
- Trang Trả hàng có nút Tạo yêu cầu trả hàng -> modal sản phẩm đủ điều kiện, nhóm theo đơn, tìm theo tên/SKU/mã đơn. Chọn trả mở form với order/item và qty1 sẵn; vẫn chọn thêm item cùng đơn được.
- Kiểm tra logic bằng Node/TypeScript: migration cộng thêm 4 đơn, không mất tên/return cũ; reload không nhân đôi; tổng THM-1012 là 1.046.000đ; loại đơn chưa giao/quá hạn/khác khách; request đang xử lý trừ qty và rejected không trừ; trả P01 một phần giảm3->2, chặn vượt2; reload giữ2. Kết quả đạt.
- Kiểm tra trình duyệt: search không có kết quả và SKU/mã đơn; chọn P01 THM-1012 form qty1/ước tính199k; chọn P11 THM-1013 gửi qty1 tạo RET-3004, dự kiến349k; picker còn1/2. P01 THM-1012 vẫn3/3 trong origin đang kiểm tra.
- Mobile390x844 không tràn trang/dialog, Escape đóng. Console không ghi error/warn lúc đọc. Lint/build đạt.
- Bằng chứng: ui-audit-evidence/return-product-picker.png và return-picker-mobile.png. Checklist và README đã cập nhật data mới; không cần reset để nhận đơn mới.
