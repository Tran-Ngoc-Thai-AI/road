# Phase 8

Lệnh: `npm test`, `npm run build` (kết quả thô: test.txt, build.txt).

      Tests  64 passed (64)

Hiệu năng máy tính (perf.json): 120 fps cả 3 chặng, tối đa 130 lệnh vẽ mỗi khung hình. Giả lập điện thoại CPU chậm 4 lần: 114 fps (phase-7). Tổng tải khoảng 164 KB sau nén.

Cân bằng (balance.txt), người lái tự động có đấm, 20 seed: xe khởi đầu vào top 3 chặng 1 ở 18/20 lượt.

Chơi trọn từ dữ liệu trống trên bản dev bằng người lái tự động: lần đầu về hạng 8, lần hai bị bắt hoặc nát xe (không ghi lại loại), sau khi chỉnh độ khó thì về nhất, mở chặng 2, tải lại trang vẫn còn. Mua xe chỉ thử với số tiền đặt sẵn (phase-6). choi-that-chang-1.png là lượt hạng 8. Các màn hình thua (hạng 8, bị bắt, nát xe) được dựng bằng công cụ dev.

Bản build: chỉ tải 3 file nội bộ, console trống (ban-build.png).

Chưa kiểm tra: điện thoại thật, nghe âm thanh bằng tai, trình duyệt ngoài Chrome, tính năng tự giảm độ phân giải trên máy chậm thật, người thật chơi.
