# Plan v3: làm đẹp thêm "Quái Xế Sài Gòn"

Status: APPROVED (2026-12-24). Người dùng cho phép trước, nguyên văn: "bạn làm xong đến phase 7 rồi review lại hết xem cần cải thiện đồ họa đẹp nhất thì cứ lên plan và thực hiện nhé".

## Vì sao cần làm

Xem lại toàn bộ ảnh của plan v2 (`docs/evidence/plan_v2/phase-7/`), các chỗ còn yếu, xếp theo mức dễ thấy:

| Chỗ yếu | Thấy ở |
|---|---|
| Tán cây là vài khối nhựa có góc cạnh, bản nhìn từ xa có gai trắng ở gốc | mọi chặng |
| Công viên là mảng xanh phẳng, không có cỏ hay bụi cây | `play-0-low-phone-down.jpg` |
| Kính nhà xỉn, không phản chiếu trời; tường cao trơn, chân trời là khối một màu | `sang-1.jpg`, `mua-1.jpg` |
| Trời đêm trống, mặt đường đêm và mưa không có ánh đèn hắt xuống | `dem-2.jpg` |
| Ô tô có trụ kính hở ra ngoài; vạch qua đường có vệt lạ; mặt đường trơn | `sang-2.jpg` |
| Tiệm xe chỉ có chữ, không thấy chiếc xe định mua | `dist-tiem-xe.jpg` |

## Phạm vi và quyết định

- Giữ phong cách, luật chơi, thư viện và hai mức đồ họa của v2. `src/sim/` và `src/data.ts` không đổi.
- Lá cây là miếng hình học có hướng sáng tỏa từ tâm tán, không dùng ảnh trong suốt. Lý do: không tốn thêm vật liệu và không bị nhấp nháy.
- Kính là vật liệu riêng, phản chiếu ảnh trời có sẵn. Ánh đèn trên đường là vệt sáng cộng màu, không dùng SSR.
- Cho phép tải thêm texture CC0 từ polyhaven.com và ambientcg.com nếu cần.
- Không làm: thêm chặng, xe, nhân vật; nhạc nền; sửa lỗi cảnh sát phanh không kịp (thuộc luật chơi, xem Nhật ký plan v2).

## Các phase

Mỗi phase xong khi: test cũ và mới đạt, build đạt, ảnh chụp 6 vị trí đã được xem lại bằng mắt, không có lỗi console, không vượt mục tiêu hiệu năng, bằng chứng nằm ở `docs/evidence/plan_v3/phase-N/`, cập nhật plan và có một commit.

| Phase | Nội dung | Test | Done when |
|---|---|---|---|
| ✅ 1. Cây và công viên | Lá, bản nhìn từ xa dựng riêng, cỏ, bụi cây, hàng rào cây | Model mới đủ node, bản xa nhẹ hơn bản gần, đồ trong công viên không nằm trên đường | Cây nhìn ra lá; công viên không còn mảng phẳng |
| ✅ 2. Nhà cửa và chân trời | Kính phản chiếu, tường đậm nhạt theo chiều cao, cửa sổ hông nhà, chân trời có cửa sổ | Cùng seed ra cùng thành phố | Kính thấy trời; không còn mảng tường trơn lớn |
| ✅ 3. Đêm và mưa | Sao, trăng, quầng sáng thành phố; ánh đèn và biển hiệu hắt xuống đường | Vệt sáng không vượt giới hạn | Đường đêm và mưa có ánh màu, vẫn thấy rõ vật cản |
| ✅ 4. Ô tô và mặt đường | Sửa ô tô, nắp cống, vết vá, mũi tên làn, sửa vạch qua đường | Kích thước lệch không quá 10% so với `VEHICLES` | Ô tô không còn chỗ hở |
| ✅ 5. Tiệm xe và khung hình | Hình xe 3D trong tiệm, tối nhẹ bốn góc | Mua xe, đổi xe vẫn chạy | Thấy đúng xe, đúng màu trước khi mua |
| ✅ 6. Nghiệm thu | Chơi trọn 3 chặng ở 2 mức, bản `dist/` thật, đổi chặng 10 lần, file `.blend` để mở xem | Toàn bộ | Đạt mục tiêu bên dưới |

**Phụ thuộc:** các phase 1 đến 5 không cần nhau. Phase 6 làm cuối.

**Mục tiêu hiệu năng** giữ như v2: mức Cao từ 60 fps, tối đa 350 lệnh vẽ và 800.000 tam giác; mức Thấp từ 30 fps, tối đa 180 lệnh vẽ và 300.000 tam giác; `dist/` không quá 8 MB.

## Không được làm

- Không push, deploy hay kết nối cloud. Không đọc secrets.
- Không dùng dịch vụ AI tạo model hay dịch vụ trả phí. Không tạo tài khoản hay API key.
- Không dùng tài sản ngoài CC0, thương hiệu thật hay phù hiệu thật.
- Không thêm thư viện npm. Không sửa luật chơi. Không bỏ hoặc làm yếu test.
- Không sửa file ngoài `D:\uit\code\road`. Không để game tải gì từ mạng ngoài khi chạy.

## Khi có vấn đề

Chọn cách an toàn nhất, ghi vào Nhật ký rồi làm tiếp. Bị kẹt sau 3 cách sửa khác nhau thì bỏ qua phase đó và báo ở cuối.

## Nhật ký
- Phase 2: model nhìn từ xa của xe giảm từ 12% xuống 8% (riders) và 10% (street) số tam giác để bù cho cửa sổ mới. Rút gọn lưới từng đẩy vài đỉnh xuống dưới đất, sửa bằng cách giữ mọi đỉnh trong khung bao gốc.
- Phase 3: lần đo đầu mức Thấp có 191 lệnh vẽ, vượt 180. Sửa bằng cách ẩn quầng sáng ở xa như khung cửa.
- Phase 4: không làm nắp cống tròn vì dễ nhầm với vật cản ổ gà, thay bằng rãnh thoát nước sát lề.
- Phase 6: nghiệm thu phát hiện mỗi vòng ba chặng tăng 2 texture (ảnh quầng sáng tạo mới mỗi lần), đã sửa thành dùng chung. File .blend chỉ để xem nên không đưa vào git.
