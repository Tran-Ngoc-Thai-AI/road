# Phase 4: xe cộ, vật cản, người đi bộ

- `tools/blender/street.py` ra `street.glb` (2086 KB); `riders.glb` 1333 KB
- `npx vitest run`: `test.txt`, 72 đạt, 0 lỗi. Test mới đo kích thước cả bản gần và bản xa so với `VEHICLES` và `HAZARDS`, lệch dưới 10%. Chỉ đo phần thấp hơn 1,15 m; dù, gương và mái che ở trên không tính.
- `npm run build`: `build.txt`, đạt, `dist/` 5,42 MB
- Ảnh: 6 vị trí, `studio-back.png`, `studio-front.png`

| | fps | Lệnh vẽ tối đa | Tam giác tối đa |
|---|---|---|---|
| Cao, 1920×1080, 6 vị trí | 120 | 223 | 518.846 |
| Thấp, giả lập điện thoại, 3 vị trí | 73–88 | 127 | 222.618 |

Lần đo đầu vượt mục tiêu (879.344 và 409.556 tam giác), đã giảm bằng bản `_far`.
Console không có lỗi, không có yêu cầu mạng ra ngoài. `src/sim/` và `src/data.ts` không đổi.

Chưa kiểm tra: điện thoại thật; cảnh chuyển mức chi tiết khi đang chạy (xem ở Phase 7).
