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

## Sửa game

- Xe, chặng, tiền thưởng, độ khó: `src/data.ts`
- Luật chơi, không phụ thuộc trình duyệt: `src/sim/`
- Hình ảnh: `src/render/`. Chữ trên biển hiệu: `src/render/signs.ts`
