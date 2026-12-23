# Phase 2

Lệnh: `npm test`, `npm run build`, `node tools/shoot.mjs docs/evidence/plan_v2/phase-2 [low --phone]` (kết quả thô: test.txt, build.txt, perf-high.json, perf-low-phone.json).

      Tests  67 passed (67)

- Mức Cao, 1920×1080: 120 fps cả 6 vị trí, tối đa 241 lệnh vẽ và 125 nghìn tam giác.
- Mức Thấp, giả lập điện thoại, CPU chậm 4 lần: 116 đến 120 fps, tối đa 154 lệnh vẽ.
- `dist/` nặng 1,8 MB. Console trống, không có yêu cầu mạng ra ngoài.
- Thiếu file: tạm dời `wet.webp` đi rồi mở game, màn hình "Chưa tải được hình" hiện ra, nút "Tải lại" đưa về menu sau khi trả file lại.

Số đo hiệu năng lấy trước khi sửa UV của đèn đường. Bản sửa không đổi số lệnh vẽ hay số tam giác.

Chưa kiểm tra: ngắt mạng thật, texture nhấp nháy khi đang chạy (chỉ xem ảnh tĩnh).
