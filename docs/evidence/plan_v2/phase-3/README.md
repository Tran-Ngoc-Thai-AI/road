# Phase 3: xe máy và tay đua

## Lệnh đã chạy
- `blender --background --factory-startup --python tools/blender/riders.py`: ra `riders.glb`, 1190 KB
- `npx vitest run`: `test.txt`, 70 đạt, 0 lỗi (trước đó 68)
- `npm run build`: `build.txt`, đạt, `dist/` 3,14 MB
- `node tools/shoot.mjs`: ảnh và số đo; `/tools/studio.html`: `studio-back.png`, `studio-front.png`

## Số đo (cảnh đứng yên)
| | fps | Lệnh vẽ tối đa | Tam giác tối đa |
|---|---|---|---|
| Cao, 1920×1080, 6 vị trí | 119–120 | 277 | 369.450 |
| Thấp, giả lập điện thoại, CPU chậm 4 lần, 3 vị trí | 63–99 | 174 | 210.058 |

- Đổi chặng 9 lần: số geometry lặp lại 145/149/159 theo chặng, texture không tăng dần. Vài lần đọc được 3 vì đo trước khi khung hình mới được vẽ.
- Console không có lỗi, không có yêu cầu mạng ra ngoài.
- `src/sim/` và `src/data.ts` không đổi. Test cũ không bị sửa.

## Đã xem bằng mắt
Lái, nghiêng hai bên, đấm hai bên, đá hai bên, ba giai đoạn ngã, xe cảnh sát: không thấy hở khớp.

## Lỗi gặp và sửa
Blender xuất kênh màu trắng vào COLOR_0 vì chưa đặt `render_color_index`. Đã sửa và thêm test.

## Chưa kiểm tra
- Blender MCP: phiên này không có công cụ của nó.
- Bánh quay khi đang chạy: chỉ kiểm tra bằng code, chưa xem trong chuyển động.
- fps lúc đang chơi thật, điện thoại thật.
