# Sửa lỗi vật bên đường che màn hình

**Nguyên nhân:** máy quay dời ngang theo xe, nên khi xe lên vỉa hè thì máy quay cũng vào giữa dù, mái sạp, cột điện.

**Sửa:** máy quay không vượt quá mép lòng đường (`cameraX` trong `src/render/view.ts`). Xe ở lòng đường thì góc nhìn y như cũ.

**Đo** (`node tools/shoot.mjs <thư mục> low --phone --curb --only=<chặng>`): rê xe sát tường dọc hai bên cả 3 chặng, 1.392 vị trí, bắn 35 tia khắp màn hình xem có vật nào cách máy quay dưới 3 m.

| | Trước | Sau |
|---|---|---|
| Vị trí bị che từ 25% màn hình | 623 | 0 |
| Chỗ tệ nhất | 94% | 20% |
| Vị trí có vật chắn giữa máy quay và người lái | 441 | 80 |

80 chỗ còn lại là lúc cây, cột hay sạp lướt ngang giữa máy quay và xe. Phép đo đặt xe cả vào chỗ có sạp, nơi khi chơi thật xe sẽ tông và ngã, nên khi chơi sẽ ít hơn.

- Ảnh chỗ tệ nhất mỗi bên: `truoc/`, `sau/`. Phép đo tắt xe cộ và đối thủ.
- Test mới ở `test/camera.test.ts`. Kết quả toàn bộ: `test.txt`, `build.txt`. Hiệu năng: `hieu-nang/`.

Chưa kiểm tra: chơi bằng tay, điện thoại thật.
