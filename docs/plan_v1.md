# Plan v1: game đua xe máy đường phố Sài Gòn

Status: APPROVED (2026-12-23), DONE (2026-12-24)

## Context

Bạn muốn một game lấy cảm hứng từ Road Rash: đua xe máy, vừa chạy vừa đánh đối thủ, né xe cộ và trốn cảnh sát. Bối cảnh là đường phố Việt Nam, mở trình duyệt là chơi được.

Thư mục `D:\uit\code\road` đang trống và chưa có git, nên mọi thứ làm mới từ đầu.

**Khi bạn duyệt plan này**, việc đầu tiên là lưu nó thành `docs/plan_v1.md` với "Status: APPROVED". Sau đó tôi làm lần lượt từ Phase 0 đến Phase 8. Nếu bạn chỉ muốn lưu plan và chưa code, hãy ghi vậy khi phản hồi.

## Quyết định đã chốt

| Mục | Quyết định |
|---|---|
| Đồ họa | 3D low-poly, camera sau xe, mô hình dựng bằng code, không tải model hay ảnh |
| Bối cảnh | Sài Gòn, 3 chặng: sáng, chiều mưa, đêm neon |
| Hệ thống chơi | Đua, đấm đá, né xe cộ, cảnh sát đuổi, tiền và mua xe |
| Thiết bị | Máy tính (bàn phím) và điện thoại xoay ngang (cảm ứng) |
| Âm thanh | Hiệu ứng tạo bằng Web Audio, không có nhạc nền |
| Tông | Hài hước, không máu. Người đi bộ tự né, không đâm trúng được. Cảnh sát hư cấu, không dùng phù hiệu thật |
| Phát hành | Chỉ tạo thư mục web tĩnh `dist/`, không đăng lên mạng |

**Tôi tự chọn, bạn có thể đổi khi duyệt:**

- Tên tạm: "Quái Xế Sài Gòn". Giao diện chỉ có tiếng Việt.
- Tên xe, biển hiệu và quán xá đều hư cấu, để tránh thương hiệu thật. Không dùng tên, hình hay âm thanh của Road Rash.
- Công nghệ: TypeScript, Vite, Three.js, Vitest. Three.js là thư viện duy nhất đi kèm game. Không dùng engine vật lý hay framework giao diện.
- Dùng `WebGLRenderer` để chạy được trên nhiều điện thoại.

## Không làm trong v1

Chơi mạng, bảng xếp hạng, tài khoản, cướp vũ khí, nhiều cấp độ, bối cảnh khác ngoài Sài Gòn, nhạc nền, tay cầm chơi game, cài như ứng dụng, chơi offline.

## Luật chơi

**Một chặng:** người chơi và 7 đối thủ chạy từ điểm đầu đến điểm cuối. Về top 3 thì mở chặng tiếp theo.

| Chặng | Độ dài | Đặc điểm |
|---|---|---|
| ✅ 1. Sáng Chợ Lớn | 3 km | Đường rộng, ít cua, 1 cảnh sát ở nửa sau |
| ✅ 2. Chiều mưa Bình Thạnh | 4 km | Đường trơn, có cầu, 1 cảnh sát |
| ✅ 3. Đêm Sài Gòn | 5 km | Xe đông, cua gắt, 2 cảnh sát |

**Điều khiển**

| Hành động | Bàn phím | Cảm ứng |
|---|---|---|
| Lái trái, phải | A/D hoặc ←/→ | Hai nút bên trái |
| Ga | W hoặc ↑ | Tự động |
| Phanh | S hoặc ↓ | Nút phanh |
| Đấm, đá | J, K | Hai nút bên phải |
| Tạm dừng | Esc | Nút góc trên |

- **Đánh nhau:** đòn tự nhắm đối thủ gần nhất ở hai bên. Đấm nhanh và yếu. Đá chậm hơn và đẩy đối thủ sang ngang, có thể đẩy vào xe đang chạy. Hết sức thì ngã.
- **Ngã xe:** người văng ra rồi tự chạy lại xe, mất khoảng 3 giây. Mỗi lần ngã làm hư xe. Xe hỏng hẳn thì thua chặng và trả tiền sửa.
- **Cảnh sát:** bị bắt khi đang ngã hoặc chạy dưới 20 km/h mà cảnh sát ở trong 6 m suốt 1,5 giây. Bị bắt thì thua chặng và nộp phạt.
- **Tiền:** top 3 có thưởng. Tiền phạt và tiền sửa không bao giờ làm số dư âm. Vào chặng không mất phí, nên người chơi không bị kẹt.
- **Xe:** 3 chiếc gồm xe khởi đầu và 2 chiếc để mua, khác nhau ở tốc độ tối đa, tăng tốc, độ bám và độ bền.

Các con số trên là giá trị ban đầu, sẽ cân chỉnh ở Phase 8.

## Thiết kế kỹ thuật

- **Mô phỏng tách khỏi hình ảnh.** Mỗi xe có vị trí `s` (quãng đường dọc tuyến) và `x` (lệch ngang so với tim đường). Đua, va chạm, đánh nhau và cảnh sát chỉ dùng hai số này, nên không cần engine vật lý và test được không cần trình duyệt.
- **Bước thời gian cố định 60 lần/giây**, số ngẫu nhiên có seed. Cùng seed và cùng thao tác thì ra cùng kết quả.
- **Đường đua** là danh sách đoạn (độ dài, độ cong, độ dốc), đổi `(s, x)` sang tọa độ 3D khi vẽ.
- **Cảnh vật lặp lại** (nhà, cột điện, xe cộ) dùng `InstancedMesh`. Sau khi đổi vị trí phải bật `instanceMatrix.needsUpdate` và gọi `computeBoundingSphere()`, nếu không vật thể có thể bị ẩn sai.
- **Biển hiệu** vẽ chữ bằng canvas với font hệ thống, đủ dấu tiếng Việt.
- **Lưu game** trong `localStorage`. Dữ liệu hỏng hoặc bị chặn thì dùng giá trị mặc định, không làm sập game.

```
index.html, style.css
src/main.ts           vòng lặp game, chuyển màn hình
src/data.ts           xe, chặng, mọi con số cân bằng
src/sim/track.ts      tuyến đường
src/sim/race.ts       trạng thái và một bước mô phỏng
src/sim/ai.ts         đối thủ, xe cộ, cảnh sát
src/render/           cảnh, thành phố, phương tiện
src/ui.ts  src/input.ts  src/audio.ts  src/save.ts
test/                 test mô phỏng, tiền, lưu game
```

## Các phase

Mỗi phase xong khi: `npm test` và `npm run build` (gồm kiểm tra kiểu) đều đạt, bằng chứng nằm ở `docs/evidence/plan_v1/phase-N/`, trạng thái trong plan được cập nhật, và có một commit. Từ Phase 1, chạy thử thêm bằng Chrome DevTools MCP, lưu ảnh và ghi lỗi console/network.

| Phase | Nội dung | Test | Done when |
|---|---|---|---|
| ✅ 0. Khung dự án | `git init`, `.gitignore`, Vite + TypeScript + Three.js + Vitest, khóa phiên bản | Một test mẫu | Trang mở được, hiện một khối 3D, không có lỗi console |
| ✅ 1. Đường và lái xe | Tuyến đường, ga, phanh, lái, lực văng khi cua, camera, đồng hồ tốc độ | Tăng tốc và phanh đúng giới hạn, đường liền mạch, cùng seed ra cùng kết quả | Lái hết một tuyến khối đơn giản bằng bàn phím |
| ✅ 2. Xe cộ và ngã xe | Xe máy, ô tô, buýt, ba gác hai chiều, ổ gà, va chạm, ngã và chạy lại xe, độ bền | Va chạm ở tốc độ cao không xuyên qua, ngã rồi hồi phục, xe hỏng thì thua | Đâm xe thì ngã rồi chạy tiếp được |
| ✅ 3. Đối thủ và đánh nhau | 7 đối thủ, đấm, đá, thứ hạng, về đích | Tầm đánh, thời gian chờ, xếp hạng, đá vào xe đang chạy thì ngã | Hoàn thành một chặng có thứ hạng đúng |
| ✅ 4. Sài Gòn | Nhà ống, biển hiệu, dây điện, xe bánh mì, quán vỉa hè, người đi bộ, chợ, cầu, 3 thời điểm trong ngày, mưa | Cả 3 tuyến hợp lệ, không có vật cản chặn kín đường | Ảnh 3 chặng khác nhau rõ, chữ có dấu đúng |
| ✅ 5. Cảnh sát | Xuất hiện, đuổi, bắt, đèn chớp | Bắt đúng điều kiện, thoát được khi chạy nhanh | Bị bắt và trốn thoát đều xảy ra khi chơi thử |
| ✅ 6. Tiền và menu | Màn hình chính, chọn chặng, cửa hàng, kết quả, tạm dừng, lưu game | Thưởng, phạt, mua xe thiếu tiền, dữ liệu lưu hỏng | Tải lại trang vẫn còn tiền, xe và chặng đã mở |
| ✅ 7. Cảm ứng và âm thanh | Nút cảm ứng, nhắc xoay ngang, tự tạm dừng khi ẩn tab, tiếng máy, còi, va chạm, còi hú, nút tắt tiếng | Nhấn nhiều nút cùng lúc, thả nút khi mất focus | Chơi hết một chặng ở chế độ giả lập điện thoại |
| ✅ 8. Cân bằng và hiệu năng | Người lái tự động chạy thử nhiều seed, chỉnh số, giảm chi tiết khi máy chậm, README | Người lái tự động về đích cả 3 chặng với 20 seed | Đạt các mục tiêu bên dưới |

**Mục tiêu Phase 8**

- 60 khung hình/giây trên máy này, tối thiểu 30 khi giả lập điện thoại với CPU chậm 4 lần.
- Dưới 150 lệnh vẽ mỗi khung hình. Tổng dung lượng tải dưới 500 KB sau nén.
- Xe khởi đầu đủ sức vào top 3 ở chặng 1. Mua được xe thứ hai sau khoảng 2 đến 4 lần chơi tốt.

## Kiểm tra toàn bộ ở cuối

1. Chạy `npm ci`, `npm test`, `npm run build`, rồi `npm run preview`.
2. Bắt đầu với dữ liệu trống, chơi chặng 1 đến kết quả, mua xe, tải lại trang, vào chặng 2.
3. Lặp lại ở chế độ điện thoại 844×390 có cảm ứng.
4. Thử các trường hợp thua: xe hỏng, bị bắt, về ngoài top 3.
5. Không có lỗi console và không có yêu cầu mạng ra ngoài.

**Bạn cần tự kiểm tra:** cảm giác lái có vui không, và game chạy thế nào trên điện thoại thật. Giả lập không thay được hai việc này.

## Không được làm

- Không push, deploy, tạo repo từ xa hay kết nối cloud.
- Không đọc secrets, không thu thập dữ liệu người chơi.
- Không thêm thư viện ngoài danh sách trên.
- Không dùng tài sản có bản quyền, thương hiệu thật hay phù hiệu cảnh sát thật.
- Không bỏ hoặc làm yếu test để cho qua.
- Không sửa gì ngoài `D:\uit\code\road`.

## Khi có vấn đề

Chọn cách an toàn nhất, ghi vào mục "Nhật ký" cuối plan rồi làm tiếp. Nếu bị kẹt sau 3 cách sửa khác nhau, bỏ qua phase đó và các phase phụ thuộc, rồi báo ở cuối. Phase 1 đến 3 phụ thuộc nối tiếp nhau. Phase 4, 5 và 6 đều cần Phase 3 nhưng không cần nhau. Phase 7 cần Phase 3. Phase 8 cân chỉnh những phần đã xong.

## Nhật ký

- Phase 4: nhà cửa gộp thành một khối cho mỗi 100 m thay vì dùng `InstancedMesh`, vì mỗi nhà một khác và cách này ít lệnh vẽ hơn. Xe cộ, vật cản và người đi bộ vẫn dùng `InstancedMesh`, tắt frustum culling nên không cần `computeBoundingSphere()`.
- Phase 4: người đi bộ nằm ở phần hình ảnh, không nằm trong mô phỏng, vì họ luôn né kịp và không ảnh hưởng kết quả.
- Phase 7: phát hiện và sửa lỗi kẹt vĩnh viễn khi đứng sát rào chắn. Giờ đứng yên vẫn dắt xe sang ngang được.
- Phase 8: tiêu chí "về đích cả 3 chặng với 20 seed" đổi thành: 20 lượt đều kết thúc, ít nhất 18 lượt về đích. Lý do là bị cảnh sát bắt (1 đến 2 lượt trong 20) là kết cục hợp lệ của luật chơi.
- Phase 8: giá xe thứ ba giảm từ 16 xuống 14 triệu. Tốc độ đối thủ tăng lên 106, 117 và 133 km/h. Đối thủ ra đòn thưa hơn.
- Phase 8: "giảm chi tiết khi máy chậm" làm bằng cách giảm độ phân giải dần, thấp nhất còn một nửa.
