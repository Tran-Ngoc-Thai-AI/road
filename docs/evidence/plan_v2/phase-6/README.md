# Phase 6

Lệnh: `npm test`, `npm run build`, `node tools/shoot.mjs docs/evidence/plan_v2/phase-6 [low --phone]`, thêm `--only=6` cho cảnh ngã xe (kết quả thô: test.txt, build.txt, perf-high.json, perf-low-phone.json).

      Tests  68 passed (68)

- Mức Cao, 1920×1080: 120 fps cả 6 vị trí, tối đa 245 lệnh vẽ và 126 nghìn tam giác.
- Mức Thấp, giả lập điện thoại, CPU chậm 4 lần: 98 đến 108 fps, tối đa 158 lệnh vẽ.
- Bể hạt cố định 320 hạt mềm và 160 tia lửa, có test giữ giới hạn. Console trống.

Số đo fps lấy khi hình đứng yên, nên chưa tính công mô phỏng và cập nhật hạt lúc chạy.
Chưa kiểm tra bằng mắt: rung camera khi trúng đòn.
