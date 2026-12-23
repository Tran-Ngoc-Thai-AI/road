# Phase 5: Phố Sài Gòn

Lệnh: `npx vitest run`, `npm run build`, `node tools/shoot.mjs docs/evidence/plan_v2/phase-5` (mức Cao), thêm `low --phone --only=0,2,4` (mức Thấp).

- Test: 76/76 đạt (`test.txt`). Build đạt (`build.txt`), `dist/` 7,72 MB, giới hạn 8 MB.
- `src/sim/` và `src/data.ts`: không đổi.
- Lỗi console: 0. Yêu cầu ra mạng ngoài: 0.

| | fps | Lệnh vẽ tối đa | Tam giác tối đa | Mục tiêu |
|---|---|---|---|---|
| Cao, 1920×1080 | 105 đến 120 | 230 | 660.266 | 60 fps, 350, 800.000 |
| Thấp, giả lập điện thoại, CPU chậm 4 lần | 55 đến 77 | 144 | 292.132 | 30 fps, 180, 300.000 |

Ảnh `*-1.jpg`, `*-2.jpg` là mức Cao, `*-phone.jpg` là mức Thấp. Số đo thô nằm trong `perf-*.json`.

Ảnh và số đo mức Cao được chụp trước lần sửa cuối. Lần sửa đó chỉ tác động mức Thấp, và khoảng cách 3,5 thay cho 4 lần khi ẩn khung cửa ở xa (mức Cao: từ 128 m xuống 112 m).

Chưa kiểm tra: lúc model đổi giữa bản gần và bản xa khi đang chạy (làm ở Phase 7), điện thoại thật.
