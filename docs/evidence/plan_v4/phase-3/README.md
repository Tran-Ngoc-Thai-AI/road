# Phase 3: Cảm giác va chạm

- Test 103/103 đạt (`test.txt`), build đạt (`build.txt`). Cùng seed, có khựng hay không thì sau 2.400 bước mọi tay đua ở đúng một chỗ.
- Đánh thật bằng phím J trong trình duyệt (`shoot.mjs --fight`), đo thời gian ván chơi đứng yên sau cú trúng: tay không 75 ms, dép 100, chổi 83, chảo 117. Số này gồm cả thời gian chờ khung hình kế tiếp; mức đặt là 50, 70, 70, 100 ms.
- Giả lập giảm chuyển động (`--calm`): cả bốn đều 17 ms, tức là không khựng; vệt tốc độ tắt. Rung camera tắt theo cùng cờ, chỉ đọc code, chưa đo.
- Console 0 lỗi, 0 yêu cầu ra ngoài. Hiệu năng: `perf-*.json`.
- Ảnh: `trung-*` (lúc trúng đòn), `vot.jpg` (lúc Vọt).

Chưa kiểm tra: nghe bằng tai. Chrome chạy ẩn và tắt tiếng, nên chỉ biết code âm thanh chạy không lỗi.
