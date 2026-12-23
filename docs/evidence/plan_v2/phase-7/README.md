# Phase 7 (một phần)

Phase này chưa xong: phần tối ưu model và nghiệm thu chờ Phase 3 đến 5, đang chờ cài Blender.

Lệnh: `npm test`, `npm run build`, `node tools/shoot.mjs docs/evidence/plan_v2/phase-7 [low --phone] --live` (kết quả thô: test.txt, build.txt, live-high.json, live-low-phone.json).

      Tests  68 passed (68)

- Đổi chặng 10 lần: số geometry (129, 133, 143) và texture (29, 29, 31) lặp lại theo từng chặng, không tăng dần.
- Máy tự lái 12 giây mỗi chặng, mức Cao, 1920×1080: 120 fps, 99% khung hình dưới 8,7 ms.
- Như trên, mức Thấp, giả lập điện thoại, CPU chậm 4 lần: 70, 65 và 61 fps. Độ phân giải không bị tự giảm.
- `dist/` nặng 1,85 MB. Console trống, không có yêu cầu mạng ra ngoài. `src/sim/` và `src/data.ts` không đổi so với v1.

Chưa kiểm tra: chơi trọn một chặng đến kết quả trên bản v2, bản build qua `npm run preview`, điện thoại thật, trình duyệt ngoài Chrome.
