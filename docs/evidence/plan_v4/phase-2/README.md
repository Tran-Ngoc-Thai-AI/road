# Phase 2: Lách sát, Vọt, thưởng

- Test 100/100 đạt (`test.txt`), build đạt (`build.txt`).
- Bấm phím thật ở hai mức: giữ W và L lên 121 km/h, xe tối đa 112. Về đích có 240.000đ thưởng thì bảng kết quả và bản lưu đều cộng đúng 2.740.000đ. Console 0 lỗi, 0 yêu cầu ra ngoài.
- Ảnh: `vot*`, `lach-sat*`, `ket-qua*`. Hiệu năng: `perf-*.json`.

Cân bằng, máy lái tự động, 40 seed mỗi dòng. "Trước v4" là không ai có vũ khí, không Vọt; 20 seed đầu trùng khớp số đo gốc ở phase 1.

| Chặng, xe | Kiểu chơi | Về đích | Top 3 | Ngã | Thời gian |
|---|---|---|---|---|---|
| 1, xe 1 | Trước v4 | 37 | 37 | 0,63 | 102,9 s |
| | Kiểu cũ | 38 | 37 | 0,53 | 102,8 s |
| | Dùng vũ khí | 39 | 38 | 0,50 | 102,2 s |
| 2, xe 2 | Trước v4 | 37 | 34 | 1,07 | 124,5 s |
| | Kiểu cũ | 40 | 40 | 0,65 | 122,9 s |
| | Dùng vũ khí | 40 | 38 | 0,70 | 124,0 s |
| 3, xe 3 | Trước v4 | 38 | 38 | 0,65 | 131,2 s |
| | Kiểu cũ | 38 | 38 | 0,50 | 130,1 s |
| | Dùng vũ khí | 39 | 39 | 0,45 | 129,6 s |

Dùng thêm Vọt (đo trước khi giảm nhịp ra đòn của đối thủ): 99,0 / 119,9 / 127,2 giây, về đích 39 đến 40/40. Test vẫn kiểm tra Vọt nhanh hơn kiểu cũ ở cả 3 chặng.

Chưa kiểm tra: người chơi bằng tay.
