# Phase 4: Điện thoại và gợi ý

- Test 109/109 đạt (`test.txt`), build đạt (`build.txt`), `dist/` 6.605.672 byte.
- Cử chỉ hai ngón thật qua Chrome, 844×390, CPU chậm 4 lần: `node tools/shoot.mjs docs/evidence/plan_v4/phase-4 low --phone --touch` (`cham.json`):
  - kéo 22 px lái 0,2; kéo 130 px lái hết cỡ; kéo ngược lại 38 px là giảm ngay còn 0,2;
  - vừa lái vừa Đấm được, trượt ngón thứ hai sang Vọt được; nhấc ngón lái thì về 0; Thắng thì nhả ga;
  - các nút và ô thông tin không chồng nhau (`overlap` rỗng);
  - đấm trúng đối thủ thì `navigator.vibrate(25)` được gọi và trình duyệt nhận (`buzz`).
- Ảnh: `cham-hai-ngon.jpg`, `goi-y.jpg`. Hiệu năng: `perf-high.json`, `perf-low-phone.json`, đều trong mục tiêu. Console 0 lỗi, 0 yêu cầu ra ngoài.

Lần chạy đầu cho thấy 4 nút nằm nhầm bên trái và đè lên cần lái, đã sửa. Cần lái lúc đầu chạy theo ngón tay nên chạm vào xe khi xe ở mép trái, giờ đứng yên một chỗ.

Chưa kiểm tra: điện thoại thật, cảm giác rung, Safari. Máy quay có thể bị dù hay tường che khi chạy sát mép vỉa hè; phần máy quay không sửa trong v4.
