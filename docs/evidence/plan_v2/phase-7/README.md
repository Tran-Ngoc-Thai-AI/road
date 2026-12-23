# Phase 7: Tối ưu và nghiệm thu

| Việc | Lệnh | Kết quả |
|---|---|---|
| Cài sạch | `npm ci` | Đạt, 0 lỗ hổng (`npm-ci.txt`) |
| Test, build | `npx vitest run`, `npm run build` | 76/76 đạt, build đạt, `dist/` 5,79 MB (giới hạn 8 MB) |
| Bản lưu v1 trên bản `dist/` thật | `node tools/try-dist.mjs` | Giữ đủ 12.500.000đ, 2 xe, 2 chặng; menu, tiệm xe, lái, tạm dừng chạy được (`dist.json`, `dist-*.jpg`) |
| Chơi trọn 3 chặng, 2 mức | `node tools/shoot.mjs <ra> high\|low --play=0..2` | 6/6 lượt về đích và hiện bảng kết quả (`play-*.json`) |
| Bị bắt | thêm `--stop` ở chặng 1 | Đạt ở cả 2 mức |
| Xe nát | `--stop` khi còn xe cộ | Đạt ở cả 2 mức (`xe-nat/`) |
| Ngã xe | | `nga.jpg`, `play-0-low-phone-down.jpg` |
| Đổi chặng 10 lần | `--switch` | Bộ nhớ lặp lại đúng chu kỳ 3 chặng, không tăng (`switch-*.json`) |
| Console, mạng ngoài | mọi lượt trên | 0 lỗi, 0 yêu cầu ra ngoài |

| | fps khi đứng hình | fps khi đang chạy | Lệnh vẽ | Tam giác | Mục tiêu |
|---|---|---|---|---|---|
| Cao, 1920×1080 | 101 đến 120 | 114 đến 119 | 230 | 660.266 | 60, 350, 800.000 |
| Thấp, giả lập điện thoại 844×390, CPU chậm 4 lần | 70 đến 91 | 44 đến 53 | 144 | 292.132 | 30, 180, 300.000 |

Ở mức Thấp chặng 3, game tự giảm tỉ lệ điểm ảnh từ 1,5 xuống 0,75 lúc vừa vào chặng.

So sánh trước và sau: `truoc-sau-*.jpg` (trái là v1, phải là v2).

Các lượt chơi do máy tự lái ở tốc độ nhanh 6 đến 9 lần. Lượt đầu tiên của bài "bị bắt" hết giờ vì xe dừng trước mốc cảnh sát xuất hiện, và ở chặng 2, 3 cảnh sát không bắt được người đứng yên (xem Nhật ký trong plan).

Chưa kiểm tra: điện thoại thật; người thật lái trọn chặng.
