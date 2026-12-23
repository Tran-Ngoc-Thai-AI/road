# Quái Xế Sài Gòn

Game đua xe máy 3D trên trình duyệt: vừa chạy vừa đánh đối thủ, né xe cộ và trốn cảnh sát giữa phố Sài Gòn. Lấy cảm hứng từ thể loại đua đối kháng thập niên 90. Tên xe, quán xá và nhân vật đều hư cấu.

## Chạy

Cần Node.js 22.12 trở lên.

```
npm install
npm run dev
```

| Lệnh | Tác dụng |
|---|---|
| `npm test` | Chạy test, gồm 60 lượt đua tự động |
| `npm run build` | Kiểm tra kiểu và tạo bản web tĩnh ở `dist/` |
| `npm run preview` | Mở thử bản trong `dist/` |

Muốn thử trên điện thoại cùng mạng Wi-Fi: `npm run preview -- --host`, rồi mở địa chỉ Network được in ra.

`dist/` đặt được lên bất kỳ máy chủ web tĩnh nào. Mở thẳng file `index.html` từ ổ đĩa thì không chạy, vì trình duyệt chặn module JavaScript từ `file://`.

## Điều khiển

| Hành động | Bàn phím | Điện thoại |
|---|---|---|
| Ga | W hoặc ↑ | Tự động |
| Thắng | S hoặc ↓ | Nút Thắng |
| Lái | A, D hoặc ←, → | ◀ ▶ |
| Đấm, đá | J, K | Nút Đấm, Đá |
| Tạm dừng | Esc | Nút góc phải |

## Đồ họa

Nút "Đồ họa" ở menu đổi giữa hai mức. Mức Cao có bóng đổ và đèn tỏa sáng. Mức Thấp nhẹ hơn, là mặc định trên màn hình cảm ứng.

## Sửa game

- Xe, chặng, tiền thưởng, độ khó: `src/data.ts`
- Luật chơi, không phụ thuộc trình duyệt: `src/sim/`
- Hình ảnh: `src/render/`. Chữ trên biển hiệu: `src/render/signs.ts`
- Texture và model nằm ở `public/assets/`, nguồn và cách dựng lại ở `docs/assets.md`
- Chụp ảnh và đo hiệu năng: chạy `npm run dev -- --port 5199`, rồi `node tools/shoot.mjs <thư mục ra>`. Cần Google Chrome. Thêm `--play=0` để máy tự lái trọn chặng 1
- Dựng lại model bằng Blender 5.3: `blender --background --factory-startup --python tools/blender/riders.py` (cùng cách với `street.py` và `city.py`). Xem gần từng model ở `/tools/studio.html?view=front` khi dev server đang chạy
- Mở xem mọi model trong Blender: chạy `tools/blender/view.py` theo cách trên, rồi mở `tools/blender/xem-model.blend`
