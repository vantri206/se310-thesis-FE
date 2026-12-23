# Flow kiểm thử thủ công toàn bộ UI mock

Áp dụng mã hiện tại ngày 20/10/2026. Đây là hướng dẫn test và kết quả mong đợi, không phải khẳng định tất cả case đã pass. Tick [x] sau khi tự chạy. Khi sai, ghi bước, dữ liệu, kết quả thực tế và ảnh; không bỏ qua chỉ vì luồng chính chạy được.

## 0. Khởi động và reset một lần

```powershell
cd C:\Users\vmt22\source\repos\se310-thesis-FE
npm run dev
```

Mở URL terminal in ra. Phiên kiểm tra trước dùng http://127.0.0.1:5174/ vì 5173 bận. Trong toàn bộ flow, dùng cùng host và port; localhost và 127.0.0.1 có localStorage riêng.

Trước flow: F12 -> Application -> Local Storage -> chọn đúng origin -> xóa riêng key `themis-store:v5` -> reload. Hoặc chạy trong Console của đúng trang:

```javascript
localStorage.removeItem('themis-store:v5')
location.reload()
```

Reset xóa tài khoản/giỏ/đơn/return/review tự tạo trong mock. Không reset giữa các bước liên quan. Nếu cần thử lại, reset rồi bắt đầu lại nhóm phù hợp.

Ngày nghiệp vụ mock cố định 18/10/2026, không dùng ngày máy tính để kết luận coupon hay return hết hạn. Không cần BE/DB cho các test này. Dùng dữ liệu thử, không dùng mật khẩu/thông tin thật.

| Account | Phone | Password |
|---|---|---|
| Nguyễn Minh Tiến | 0903456718 | 123456 |
| Trần Thị Bình | 0938271645 | 123456 |
| Tự đăng ký thêm | 0987654321 | Demo123456 |

Các đường dẫn dưới đây là phần sau host: ví dụ `/products/P01` tương ứng `http://127.0.0.1:5174/products/P01` nếu dùng cổng 5174.

## 1. Guest: home, điều hướng và bảo vệ route

- [ ] Mở `/`: kiểm logo/hero/danh mục/sản phẩm mới/khối quan tâm/footer; ảnh không vỡ, không lộ nhãn kỹ thuật mock/API.
- [ ] Click logo, danh mục, Khám phá bộ sưu tập, card sản phẩm, Xem tất cả: đến đúng trang, không link chết.
- [ ] Mở `/cart`: giỏ rỗng có thông báo và đường mua tiếp.
- [ ] Chưa login, mở `/account/profile`, `/account/addresses`, `/account/orders`, `/account/returns`, `/account/reviews`: không lộ dữ liệu account, được yêu cầu login.
- [ ] Mở `/duong-dan-khong-ton-tai`: có 404 và nút về trang chủ.
- [ ] Mở `/policies/returns`: có hạn 7 ngày, điều kiện, cách gửi yêu cầu, cách tính hoàn/không hoàn phí ship, link đơn.

## 2. Catalog: tìm/lọc/sort/phân trang

- [ ] Mở `/products`: seed sạch có 16 sản phẩm active, 2 trang. Trang 2 không trùng trang 1. P16 bị ẩn không xuất hiện; mở `/products/P16` cũng không mua được.
- [ ] Search header `Body`: 1 kết quả Áo thun Body Cotton; ô tìm trong filter phải là Body. Bấm Apply vẫn giữ q=Body.
- [ ] Search `khong-co-san-pham-xyz`: 0 kết quả và thông báo rỗng; Xóa lọc khôi phục 16 sản phẩm.
- [ ] Chọn lần lượt 4 danh mục; kiểm tên/loại sản phẩm đúng. Có thể dùng Quần + Denim: 4 sản phẩm.
- [ ] Chọn/bỏ S/M/L/XL, Cotton/Denim/Vải tổng hợp, các mục Phù hợp cho, Chỉ còn hàng; kết quả và URL cập nhật đúng. Kết hợp điều kiện mâu thuẫn có thể ra 0, không crash.
- [ ] Giá từ 500000, đến 200000 -> Apply: báo khoảng giá sai. Sửa 200000-500000: chỉ kết quả thỏa khoảng giá.
- [ ] Sort Quần giá tăng: 349k -> 549k -> 599k -> 649k. Giá giảm phải ngược lại; test Tên A-Z/Mới nhất riêng.
- [ ] Khi đang q=Body, nhập giá từ 100000 nhưng chưa Apply, đổi sort: draft giá không mất; Apply giữ cả q/sort/giá.
- [ ] Back/Forward sau đổi filter/giá: input và kết quả khớp URL; reload giữ bộ lọc đã áp. Xóa lọc xóa từ khóa/giá/facet/lỗi cũ.

## 3. PDP: thông tin, size, giá, hết hàng và giới hạn tồn

- [ ] `/products/P01`: xem gallery/thumbnails, chất liệu/phù hợp/bảo quản/review/related; click thumbnail đổi ảnh.
- [ ] Chưa chọn hoặc mới chọn màu/size một phía: không thêm được giỏ. Chọn Đen + M: 199.000đ và SKU/tồn rõ.
- [ ] Đổi màu: màu/ảnh tương ứng (nếu có ảnh thứ hai), size reset và qty về 1; chọn lại size.
- [ ] Bảng kích thước: đúng tên P01, có cm/chiều cao/cân nặng; X, Escape, bấm ngoài đóng được. Tab/Shift+Tab ở trong modal, đóng trả focus về nút mở. Nội dung vẫn đọc/scroll được trên mobile.
- [ ] `/products/P04`: chọn Sọc navy + M giá 329.000đ; đổi XL giá 349.000đ.
- [ ] `/products/P02`: chọn Xanh dương -> M bị khóa vì hết hàng; chọn size khác hoặc màu Đỏ + M vẫn mua được. `/products/P11`: Xanh denim + L cũng hết hàng.
- [ ] `/products/P07`: Đỏ + S chỉ còn 2; qty tối đa 2, dấu cộng bị khóa ở 2; thêm 2 vào giỏ rồi thử thêm tiếp -> báo thiếu tồn, không vượt tổng qty 2.

Chạy test kho ít trước, sau đó vào giỏ xóa món thử P07 để không ảnh hưởng flow mua chính.

## 4. Giỏ guest và chuyển qua login

- [ ] P01 Đen/M thêm 1, thêm lại 1 -> cùng 1 dòng qty=2, tổng 398.000đ.
- [ ] Thêm P01 Trắng/M -> dòng riêng, không gộp nhầm màu.
- [ ] Trong giỏ tăng/giảm qty; không giảm dưới 1; bỏ chọn một dòng làm tổng đã chọn thay đổi; chọn lại khôi phục.
- [ ] Bỏ chọn tất cả: không tạo được đơn; chọn lại. Xóa dòng Trắng/M và món thử khác để chỉ còn Đen/M qty=2.
- [ ] Refresh: giỏ giữ nguyên. Checkout khi guest -> login; nhập password sai -> lỗi rõ, giỏ chưa mất.
- [ ] Login Minh Tiến đúng -> trở lại checkout, còn Đen/M qty=2. Không phải tự thêm lại hàng.

## 5. Checkout và coupon: test trước khi đặt đơn

- [ ] Chọn địa chỉ seed thứ 1 rồi thứ 2: form người nhận/phone/tỉnh-quận-phường/địa chỉ theo đúng lựa chọn.
- [ ] Đổi tỉnh: quận/phường cũ không còn giữ sai. Điền lại địa chỉ hợp lệ trước submit.
- [ ] Bỏ trống tên/phone/địa chỉ; thử phone sai và địa chỉ quá ngắn: không tạo đơn, có phản hồi.
- [ ] Chưa đồng ý chính sách -> Đặt hàng không tạo đơn; đọc link chính sách, quay lại và kiểm form còn hợp lý.
- [ ] `SAIMA`: báo mã không hợp lệ. `CUOINAM25`: báo hết hạn.
- [ ] Với P01 qty=1 (199k), WELCOME10 báo chưa đạt đơn tối thiểu 300k; GIAM50K cần 500k. Thử trước flow qty=2 hoặc quay giỏ đổi qty rồi trở lại.
- [ ] Với qty=2 (398k), WELCOME10 giảm 39.800đ; ship 30.000đ; tổng 388.200đ. Bỏ mã -> 428.000đ.
- [ ] Nếu muốn kiểm miễn ship/coupon thứ 2 trước khi đặt: qty=3 (597k), WELCOME10 giảm 59.700đ -> tổng 537.300đ, ship=0. GIAM50K giảm 50.000đ -> tổng 547.000đ, ship=0. Bỏ mã rồi chọn mã muốn đặt.
- [ ] Kiểm ranh giới phí ship sau giảm: P06 M giá 499k + P01 M giá 199k -> 698k đủ miễn ship; với riêng P06 chọn màu sẵn có không đủ 500k nên có ship. Không suy luận miễn ship từ tổng đã cộng ship.

Kết thúc nhóm này đưa giỏ về P01 Đen/M qty=2 để đối chiếu đơn COD 388.200đ ở bước 6. Nếu đổi qty hoặc thêm dòng thì tính expected theo giỏ thực tế.

## 6. Tạo đơn COD, chống bấm lặp và hủy

- [ ] Địa chỉ hợp lệ + WELCOME10 + COD + ghi chú `Test UI COD` + đồng ý chính sách -> Đặt hàng.
- [ ] Trang success có code (seed sạch thường THM-3001), tổng 388.200đ, Chưa thanh toán; giỏ bỏ các dòng đã chọn. Ghi lại code thực tế.
- [ ] Bấm nhanh nút đặt 2 lần: kiểm danh sách chỉ có một đơn cho thao tác này; nếu trùng ghi bug. Không coi mock là bảo đảm chống trùng mạng/server.
- [ ] Mở chi tiết: đúng tên/SKU/màu/size/qty/giảm/ship/tổng/địa chỉ/payment/ghi chú; timeline có tạo đơn. Refresh không mất.
- [ ] Vào Hồ sơ -> Địa chỉ sửa địa chỉ đã dùng, quay đơn: snapshot địa chỉ trong đơn phải giữ nguyên. Khôi phục địa chỉ nếu cần.
- [ ] Hủy đơn: mở modal, Quay lại/X/Escape không đổi trạng thái. Lý do dưới 10 ký tự không được hủy; nhập `Đổi nhu cầu mua hàng thử nghiệm` -> xác nhận.
- [ ] Đơn thành Đã hủy, có lý do/timeline; không còn nút hủy. Refresh và danh sách đơn cùng trạng thái.

Mỗi khách chỉ dùng mỗi coupon trên đơn chưa hủy một lần theo mock hiện tại. Hủy đơn mới hoặc reset trước khi lặp kịch bản coupon; đừng gọi “mã lỗi” khi account đã dùng.

## 7. Chuyển khoản và đơn nhiều biến thể

- [ ] Thêm P01 Đen/M và P01 Trắng/L (mỗi món 1), vào checkout, chọn Chuyển khoản ngân hàng, không coupon -> subtotal 398k + ship30k = 428k.
- [ ] Đặt đơn: payment là Chờ xác nhận; order là Chờ xác nhận. Chi tiết có hai dòng variant khác nhau, tổng khớp.
- [ ] Dòng không chọn trong giỏ (nếu tạo thêm) vẫn còn sau đặt hàng. Không nhầm xác nhận tạo đơn với đã thanh toán.
- [ ] Không chờ nút thanh toán thật/chứng từ/ngân hàng tự xử lý: chưa tích hợp BE.

## 8. Lịch sử đơn và các trạng thái seed

Minh Tiến có seed sau (có thể phải sang trang 2 khi đã tạo thêm nhiều đơn):

| Đơn | Trạng thái | Cần kiểm |
|---|---|---|
| THM-1001 | Chờ xác nhận | Có hủy; có thể giữ nguyên để trình diễn |
| THM-1002 | Đã xác nhận | Có hủy theo policy mock |
| THM-1003 | Đang đóng gói | Không có hủy |
| THM-1004 | Đang giao | Không có hủy |
| THM-1005 | Đã giao gần đây | Có review/trả item còn đủ điều kiện |
| THM-1006 | Đã giao từ lâu | Không có tạo trả qua nút vì quá hạn |
| THM-1007 | Đã hủy | Có lý do, không hủy lại |
| THM-1008 | Giao thất bại | Lý do không liên lạc được, lần giao/timeline |
| THM-1009 | Đã hoàn về shop | Khách từ chối nhận, lý do/lần giao/timeline |
| THM-1010 | Đã giao, có return chờ hoàn | Không trả vượt item đã có request |

- [ ] Test các tab Tất cả/Chờ xử lý/Đang giao/Đã giao/Đã hủy/Giao thất bại; Chờ xử lý gồm pending/confirmed/packing.
- [ ] Tìm THM-1005; tìm mã không tồn tại -> empty state. Xóa từ khóa trước test khác.
- [ ] Lọc ngày 13/10/2026 đến 13/10/2026 -> THM-1005; Xóa ngày phục hồi. Nếu tạo nhiều đơn, kiểm phân trang không mất item/trùng item.
- [ ] Mở chi tiết mỗi case, kiểm status/payment/timeline/CTA đúng. Trạng thái seed không tự chuyển vì hiện không có admin cập nhật.

## 9. Trả hàng, hoàn tiền và file demo

Luồng chọn nhanh mới: **Trả hàng → Tạo yêu cầu trả hàng → tìm tên/SKU/mã đơn → Chọn trả**. Form mở đúng đơn và chọn sẵn 1 sản phẩm. Kiểm tìm kiếm rỗng, Escape/Tab, mobile, đổi qty và gửi; mở picker lại phải trừ đúng qty đã yêu cầu. Không hiển thị đơn người khác, đơn quá hạn hoặc item đã hết quyền trả.

Dữ liệu bổ sung tự nhận sau reload và không xóa mutation cũ: Minh Tiến có THM-1012 (P01 × 3, P05 × 1), THM-1013 (P03 × 1, P11 × 2), THM-1014 (P07 × 1, P14 × 1); Trần Bình có THM-1015 (P01 × 2, P12 × 1). Dùng THM-1012 để thử trả P01 một phần: gửi qty1 -> còn2 -> không được gửi vượt2. Cùng SKU ở đơn khác vẫn có quyền trả riêng.

Thực hiện với Minh Tiến, nên chạy trước khi tự tạo các return làm thay đổi qty.

- [ ] Mở Trả hàng: RET-2001 Chờ duyệt (THM-1005 áo P01); RET-2002 Chờ hoàn tiền (THM-1010); RET-2004 Từ chối (THM-1005 quần P09).
- [ ] Test tab/search/không có kết quả; chi tiết hiện đúng sản phẩm/qty/tiền/lý do/mô tả/timeline, RET-2004 có lý do từ chối.
- [ ] THM-1005 -> Yêu cầu trả hàng: áo P01 có thể trả 0 vì RET-2001 đang tồn tại; quần P09 còn 1 vì request cũ bị từ chối không chiếm qty.
- [ ] Chưa chọn item, mô tả ngắn -> không gửi thành công. Chọn quần qty1, lý do Lỗi sản phẩm, mô tả `Sản phẩm thử có lỗi đường may` -> dự kiến 599.000đ.
- [ ] Chọn ảnh thử: hiện tên file; đổi/chọn nhiều file kiểm tên hiển thị. Chỉ lưu tên file, không có upload/preview ảnh thật; không coi đó là lỗi integration.
- [ ] Gửi -> request mới Chờ duyệt, đúng qty/599k/lý do/timeline, có link về đơn. Refresh giữ được; danh sách có request mới.
- [ ] Quay form trả THM-1005: không được gửi thêm quần đã giữ qty trong request mới.
- [ ] THM-1006: nút trả không xuất hiện. Để test guard trực tiếp, mở `/account/returns/new?order=THM-1006`, thử chọn item/mô tả gửi: phải bị từ chối quá hạn, không tạo request.
- [ ] Logout Minh Tiến -> login Trần Bình -> Trả hàng: RET-2003 Đã hoàn; mở xem tiền được duyệt/trạng thái/timeline. Không thấy request của Minh Tiến.

Chờ gửi hàng/Đã nhận hàng là trạng thái có trong model nhưng seed không có; không thể test thay đổi vận hành qua UI khách. Đánh dấu “chưa có dữ liệu mẫu”, không tự kết luận pass/fail và không sửa storage để giả làm thao tác admin.

## 10. Đánh giá

- [ ] Login Minh Tiến -> Đánh giá: seed sạch sau bổ sung có 9 item Chưa đánh giá, 1 Đã gửi. Nếu đã test trước thì counts có thể khác.
- [ ] Tab đã gửi có áo P01 published; mở PDP P01 thấy review đó.
- [ ] Item chưa đánh giá -> mở modal; thử nội dung dưới 10 ký tự: không gửi; chọn 4 sao và nhập `Đánh giá thử nghiệm cho báo cáo giao diện` -> gửi.
- [ ] Item chuyển sang Đã gửi, Chờ duyệt; count phù hợp, không còn nút viết lần 2 cho cùng order item.
- [ ] Mở PDP của món vừa đánh giá: review pending chưa công khai. Không có thao tác duyệt vì chưa làm admin.
- [ ] Dialog X/Escape/Tab/Shift+Tab, hủy không tạo review. Giới hạn comment hiện 10-500 ký tự, rating 1-5 bằng select.
- [ ] Đơn chưa giao không sinh item reviewable; review P01 đã có không được lặp.

## 11. Hồ sơ, địa chỉ và gợi ý

Login Minh Tiến; giữ phone gốc để các bước sau không nhầm account.

- [ ] Hồ sơ: nút Lưu disabled khi chưa thay đổi; đổi tên `Minh Tiến Test UI`, lưu, header/refresh cập nhật; sau đó đổi lại tên gốc.
- [ ] Phone sai 10 chữ số/đầu không 0, phone trùng 0938271645 -> báo lỗi, không cập nhật. Nếu đổi phone hợp lệ để thử, ghi lại và đổi trả trước logout.
- [ ] Địa chỉ -> Thêm: tên `Khách Test UI`, phone 0987654321, Hồ Chí Minh/Quận 1/Bến Nghé, `99 Đường Test`, postalCode có thể bỏ trống. Lưu -> có card mới.
- [ ] Trước lưu thử để trống required/phone sai/tên ngắn; có lỗi, không lưu dữ liệu hỏng. Đổi tỉnh -> reset quận/phường. X/Escape đóng không lưu.
- [ ] Sửa card mới -> lưu -> card cập nhật; Đặt mặc định -> chỉ một mặc định, checkout ưu tiên đúng địa chỉ.
- [ ] Xóa card thử: hủy confirm giữ nguyên, đồng ý xóa thì mất card; nếu xóa mặc định, địa chỉ khác trở thành mặc định theo mock.
- [ ] Hồ sơ tắt consent -> về home: khối Được quan tâm/fallback; bật consent, mở sản phẩm quần rồi về home: Gợi ý cho bạn ưu tiên cùng danh mục. Không gọi đây là AI thật.
- [ ] Muốn xem event kỹ thuật: Application -> key themis-store:v5 -> events; khi consent bật tương tác có event; tắt consent xóa events cá nhân và không ghi tiếp. Đây là kiểm mock, không phải an toàn server.

## 12. Đăng ký và cách ly dữ liệu

- [ ] Logout -> Đăng ký: bỏ trống required, phone sai/trùng seed, password dưới 6 ký tự, confirm khác, chưa đồng ý -> bị chặn với phản hồi phù hợp.
- [ ] Đăng ký tên `Khách Test UI`, phone 0987654321, password/confirm Demo123456, đồng ý -> vào hồ sơ. Chỉ thực hiện trên demo local, không nhập dữ liệu thật.
- [ ] Account mới có lịch sử đơn/return/review/địa chỉ trống hợp lý; có link tiếp tục mua/thêm địa chỉ.
- [ ] Logout và login lại account mới -> tồn tại sau refresh.
- [ ] Login Trần Bình: có đơn seed THM-1011 và THM-1015 mới, return RET-2003, review P14; account này có thể có thêm mutation nếu bạn tự test trước.
- [ ] Với Trần Bình mở `/account/orders/THM-1005`, `/account/returns/R-2001`: không được đọc dữ liệu Minh Tiến.
- [ ] Logout rồi mở URL đơn/account: chuyển login, không lộ thông tin. Giới hạn: đây chỉ là kiểm guard/UI mock, chưa có bảo mật BE.

## 13. Mobile, keyboard và bàn giao

F12 -> Toggle device toolbar (Ctrl+Shift+M) -> Responsive, nhập 390x844, rồi 360x800, tablet 768x1024. Đây là kiểm mô phỏng trình duyệt, không thay test điện thoại thật.

- [ ] Home/catalog: menu hamburger mở/đóng, search mobile tìm được, filter mở -> Apply thu gọn, card 2 cột không cắt giá/tên.
- [ ] PDP: gallery, size chart, chọn màu/size, thêm giỏ; bảng rộng cuộn trong vùng, không đẩy toàn trang tràn ngang.
- [ ] Giỏ/checkout: các nút +/-/xóa, form/select, coupon, tổng tiền, CTA đặt hàng đều nhìn/thao tác được.
- [ ] Hồ sơ/địa chỉ/đơn/return/review: account tabs cuộn ngang để đến Đánh giá; table có vùng cuộn, nội dung dài không che nút.
- [ ] Modal: Tab/Shift+Tab không rơi nền, Escape đóng, focus trả đúng nút mở; có thể cuộn đọc hết trên màn nhỏ.
- [ ] Test bàn phím desktop chỉ Tab/Shift+Tab/Enter/Space; không cần chuột cho thao tác chính. Zoom 200% vẫn đọc và thao tác được.
- [ ] F12 Console không có lỗi đỏ trong lúc test; nếu có ghi lại URL/bước/error. Refresh direct link PDP/đơn/return trên local; nếu trình diễn hosting thì kiểm lại hosting riêng.

Cuối buổi test:

```powershell
npm run lint
npm run build
```

Nếu muốn xem bản build: `npm run preview`, mở URL terminal (thường cổng 4173). Port khác có storage riêng; đăng nhập và dữ liệu có thể trở về seed. Build không tự mở website.

## 14. Test nâng cao cần fixture riêng

Những case không có dữ liệu hoặc thao tác hỗ trợ ở UI hiện tại không thể được xác nhận chỉ bằng kịch bản trên: coupon hết lượt/ngày bắt đầu, transition admin, trạng thái return awaiting_return/received, giá/tồn catalog thay từ server, lỗi mạng/API, cạnh tranh nhiều khách, transaction/refund/AI thật. Đánh dấu N/A cho mốc UI hoặc “cần fixture mock bổ sung”; không gọi là pass và không đợi website tự chuyển trạng thái.

## 15. Mẫu ghi bug

```text
Mã test/nhóm:
Host/port, account, trạng thái seed (sạch hay đã thay đổi):
Viewport:
Các bước:
Dữ liệu nhập:
Mong đợi:
Thực tế:
Ảnh/Console:
Có tái hiện sau reload không:
```

Muốn chạy lại từ đầu: reset đúng origin, làm theo 0 -> 13. Nếu chỉ demo nhanh, dùng 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 8 -> 9 -> 10. Các bước tạo/xóa/hủy thay đổi dữ liệu mock; vì vậy kết quả count và mã mới phụ thuộc thứ tự chạy.
