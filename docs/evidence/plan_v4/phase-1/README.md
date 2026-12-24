# Phase 1: Vũ khí

- Test 90/90 đạt (`test.txt`), build đạt (`build.txt`), `dist/` 6,60 MB.
- Lệnh: `npx vitest run`, `npm run build`, `node tools/shoot.mjs <thư mục> high`, `... low --phone`, thêm `--fight` cho cảnh đánh nhau.
- Hiệu năng (`perf-*.json`, trước khi sửa ở `truoc/`): mức Cao 96 đến 120 fps, tối đa 247 lệnh vẽ, 653.342 tam giác. Mức Thấp: xem `perf-low-phone.json`, trong giới hạn ở cả 6 vị trí.
- Console 0 lỗi, 0 yêu cầu ra ngoài.
- Ảnh: `vung-*` (đối thủ giơ vũ khí), `cam-chao`, `danh-choi-trai`, `studio-*` (dáng cầm nhìn gần).

Cân bằng, máy lái tự động, 20 seed. "Kiểu cũ" là vứt mọi vũ khí giật được. Số trước khi sửa ở `can-bang-truoc.json`.

| Chặng, xe | Trước: về đích / top 3 / ngã | Kiểu cũ sau khi sửa | Có dùng vũ khí |
|---|---|---|---|
| 1, xe 1 | 18 / 18 / 0,65 | 18 / 15 / 0,60 | 19 / 16 / 0,55 |
| 2, xe 2 | 18 / 16 / 1,15 | 19 / 17 / 0,80 | 19 / 18 / 1,00 |
| 3, xe 3 | 18 / 18 / 0,45 | 18 / 18 / 0,50 | 18 / 18 / 0,45 |

Chặng 1 vào top 3 giảm từ 18 xuống 15 lượt, vừa đúng ngưỡng 15 của test. Đo 40 seed là 32/40.

Chưa kiểm tra: người chơi bằng tay; tiếng riêng từng vũ khí nằm ở Phase 3.
