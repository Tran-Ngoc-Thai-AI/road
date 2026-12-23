# Phase 1

Lệnh: `npm test`, `npm run build`, `node tools/shoot.mjs docs/evidence/plan_v2/phase-1 [low --phone]` (kết quả thô: test.txt, build.txt, perf-high.json, perf-low-phone.json).

      Tests  65 passed (65)

- Mức Cao, 1920×1080: 120 fps cả 6 vị trí, tối đa 192 lệnh vẽ và 133 nghìn tam giác, gồm bóng đổ và bloom.
- Mức Thấp, giả lập điện thoại 844×390, CPU chậm 4 lần: 78 đến 86 fps, tối đa 108 lệnh vẽ.
- Console trống, không có yêu cầu mạng ra ngoài.
- Nút "Đồ họa" trong menu: bấm thì tải lại trang, nhớ lựa chọn, bóng đổ tắt ở mức Thấp.

Bóng được dời từng nấc đúng một điểm ảnh bóng để không rung, nhưng tôi chỉ xem ảnh tĩnh, chưa xem khi đang chạy.
Còn lại: bóng dây điện tạo vệt sọc trên vỉa hè, xử lý ở Phase 2.
