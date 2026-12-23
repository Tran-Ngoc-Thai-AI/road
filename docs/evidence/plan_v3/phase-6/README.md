# Phase 6: Nghiệm thu

- Test 78/78 đạt, build đạt, `dist/` 6,55 MB (mục tiêu tối đa 8 MB).
- Máy tự lái trọn 3 chặng ở 2 mức: cả 6 trường hợp đều về đích và hiện bảng kết quả. Lượt đầu của chặng đêm mức Thấp bị cảnh sát bắt, giữ ở `play-2-low-phone-bi-bat*`, chạy lại thì về đích.
- Đổi chặng 10 lần (`switch-high.json`): lần đầu thấy texture tăng 2 cái mỗi vòng, đã sửa. Đo lại đứng yên ở 35 đến 37.
- Bản `dist/` thật với bản lưu v1 (`dist.json`): tiền, xe, chặng còn nguyên, 0 lỗi, 0 yêu cầu ra ngoài. Lượt đầu có lỗi trên trang lỗi của Chrome (chrome-error://), chạy lại thì không còn.

| | fps | Lệnh vẽ tối đa | Tam giác tối đa |
|---|---|---|---|
| Cao, 6 vị trí | 101 đến 120 | 247 | 653.419 |
| Cao, đang chạy | 110 đến 118 | | |
| Thấp, 6 vị trí (gồm `cong-vien/`) | 44 đến 78 | 178 | 292.562 |
| Thấp, đang chạy | 44 đến 50 | | |

Mức Thấp khi đang chạy, chặng 2 và 3 tự giảm độ phân giải xuống 0,75 để giữ tốc độ.

Các lượt chơi trọn chặng chạy trước khi sửa rò texture. Bản sửa chỉ đổi cách giữ ảnh, sau đó đã chạy lại test, build, `dist/`, đổi chặng và đo hiệu năng.

Chưa kiểm tra: điện thoại thật, người chơi bằng tay trọn chặng, trình duyệt khác Chrome.
