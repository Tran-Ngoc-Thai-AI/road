# Phase 1: Cây và công viên

- Test 77/77 đạt, thêm 1 test (số tam giác và hướng sáng của cây). Build đạt, `dist/` 6,61 MB.
- Lỗi console 0, yêu cầu ra ngoài 0.

| | fps | Lệnh vẽ tối đa | Tam giác tối đa |
|---|---|---|---|
| Cao, 6 vị trí | 111 đến 120 | 227 | 659.465 |
| Thấp, 3 vị trí của v2 | 50 đến 71 | 136 | 281.019 |
| Thấp, 2 công viên | 51 đến 68 | 162 | 277.582 |

Số thô của 3 vị trí mức Thấp bị lượt đo công viên ghi đè, nên `perf-low-phone.json` chỉ còn hai công viên.

Ảnh: `cong-vien.jpg`, `cong-vien-dem.jpg` và 6 vị trí cố định. Mỗi cây nặng khoảng 3.200 đến 4.700 tam giác, lá là hình thật nên bóng đổ có dáng lá.
