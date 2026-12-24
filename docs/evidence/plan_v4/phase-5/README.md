# Phase 5: Nghiệm thu

- `npm ci` đạt, 0 lỗ hổng (`npm-ci.txt`). Test 109/109 đạt (`test.txt`). Build đạt (`build.txt`), `dist/` 6.605.679 byte (trần 8 MB).

## Độ khó, 20 seed mỗi chặng (`can-bang.txt`)

| Chặng | Kiểu cũ: về đích / top 3 / ngã | Số đo gốc | Thời gian kiểu cũ | Có dùng Vọt |
|---|---|---|---|---|
| 1 | 18 / 18 / 0,45 | 18 / 18 / 0,65 | 101,8 giây | 99,3 giây |
| 2 | 20 / 20 / 0,60 | 18 / 16 / 1,15 | 122,1 giây | 120,0 giây |
| 3 | 19 / 19 / 0,35 | 18 / 18 / 0,45 | 129,4 giây | 127,3 giây |

## Hiệu năng (đo riêng từng cái)

| | Cao | Thấp, giả lập điện thoại, CPU chậm 4 lần |
|---|---|---|
| fps ở 6 vị trí (`perf-*.json`) | 85 đến 120 | 36 đến 48 |
| fps lúc đang chạy (`live-*.json`) | 91 đến 108 | 40 đến 43 |
| Lệnh vẽ nhiều nhất | 247 | 163 |
| Tam giác nhiều nhất | 653.342 | 287.624 |

## Chơi thử

- Máy lái chạy trọn 3 chặng ở cả hai mức: đều về đích, tiền và hạng lưu đúng (`play-*.json`).
- Đổi chặng 10 lần: bộ nhớ GPU quay về đúng số cũ sau mỗi vòng, không phình (`switch-*.json`).
- Bản `dist/` thật với bản lưu cũ: tiền, xe, chặng đã mở còn nguyên; không có yêu cầu ra ngoài (`dist.json`).
- Cử chỉ hai ngón và cảnh đánh nhau chạy lại đều đạt (`cham.json`, ảnh `trung-*`, `vung-*`, `vot.jpg`).
- Console 0 lỗi.

## Trục trặc khi đo

- `--live` mức Thấp lần đầu bị cắt ở 75 giây vì ba chặng cộng lại vốn đã sát mốc đó. Đo lại từng chặng bằng `--only`. Một lần Chrome không khởi động, chạy lại thì đạt, chưa rõ nguyên nhân.
- `try-dist.mjs` mở trang trước khi máy chủ sẵn sàng nên có một lỗi giả. Đã sửa để đợi, chạy lại không còn lỗi.
- Sửa một câu ở bảng kết quả: hạng ngoài top 3 vẫn có thưởng táo bạo, nên ghi là "mới có thưởng hạng". Các ảnh `play-1-*` và `play-2-low-phone-result.jpg` chụp trước khi sửa câu này.

Chưa kiểm tra: chơi bằng tay, nghe bằng tai, điện thoại thật, trình duyệt khác Chrome.
