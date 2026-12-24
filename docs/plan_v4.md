# Plan v4: "Quái Xế Sài Gòn" chơi đã tay hơn

Status: APPROVED, đã xong cả 5 phase

## Context

v2 và v3 chỉ làm hình ảnh, luật chơi gần như giữ nguyên từ v1. Hiện người chơi chỉ có đấm và đá, phần lớn thời gian là giữ ga và né xe. Chạy liều không được thưởng gì. Trên điện thoại, bấm nút lái là bẻ hết cỡ nên khó chạy chính xác.

Kết quả mong muốn: lúc nào cũng có lý do để áp sát đối thủ và lách sát xe, đánh trúng thì thấy rõ lực, điện thoại lái được nhẹ tay. Người chơi theo kiểu cũ vẫn thắng được như bây giờ.

## Bạn đã chốt

| Mục | Quyết định |
|---|---|
| Vũ khí | Dép tổ ong (nhanh, nhẹ), chổi chà (tầm xa), chảo (chậm, rất đau) |
| Cách lấy | Đấm trúng lúc đối thủ đang vung, hoặc đánh họ ngã |
| Độ bền | Dép 8 cú trúng, chổi 6, chảo 4. Ngã xe thì mất |
| Tăng tốc | Nạp nhờ lách sát, đánh trúng, hạ đối thủ. Giữ phím L hoặc nút để xả, nhanh hơn 20%. Ngã xe mất một nửa |
| Độ khó | Giữ như hiện tại, không đổi ngưỡng test cân bằng cũ |
| Thưởng | 20.000đ mỗi lần lách sát, 100.000đ mỗi đối thủ bị hạ, tối đa 20% thưởng hạng 1. Chỉ nhận khi về đích |
| Va chạm | Khựng 0,05 đến 0,1 giây, tia lửa, rung camera, tiếng riêng từng vũ khí. Không quay chậm |
| Lái cảm ứng | Vùng trượt ngón cái bên trái, thay hai nút ◀ ▶ |

## Tôi tự chọn, bạn có thể đổi khi duyệt

- Tăng tốc tên là **"Vọt"**. Đầu chặng có sẵn 30%, thanh đầy xả được 4 giây. Chỉ người chơi có.
- Đối thủ hung hăng nhất được cầm vũ khí: 2 người ở chặng 1, 3 ở chặng 2, 4 ở chặng 3. Cảnh sát không có vũ khí, hạ cảnh sát không có thưởng.
- Đối thủ có vũ khí phải giơ tay 0,5 giây rồi mới đánh. Trong lúc đó bạn đấm để giật, hoặc lách ra để né.
- Đang cầm vũ khí mà giật được món khác thì đổi sang món mới. Phím J dùng luôn vũ khí đang cầm, K vẫn là đá.
- **Lách sát** là vượt qua hoặc chạy ngược chiều một xe, cách dưới 0,6 m, chênh tốc độ trên 25 km/h và không chạm.
- Số khởi điểm bên dưới được chỉnh trong lúc làm, miễn là đạt test cân bằng.

| | Sát thương | Tầm ngang | Thời gian chờ |
|---|---|---|---|
| Đấm (đang có) | 20 | 1,9 m | 0,45 giây |
| Dép | 26 | 1,9 m | 0,4 giây |
| Chổi | 26 | 2,9 m | 0,7 giây |
| Chảo | 45 | 1,9 m | 0,95 giây |

- Gợi ý ngắn hiện trong lúc chạy, không dừng game, chỉ khi bản lưu chưa về đích chặng nào. Không thêm trường nào vào bản lưu.
- Máy bật "giảm chuyển động" thì không khựng hình và không rung camera.
- Điện thoại rung khi va chạm nếu trình duyệt cho phép. Safari trên iPhone không hỗ trợ.

## Không làm trong v4

Thêm chặng hay xe, nhạc nền, lái nghiêng máy, quay chậm, tay cầm chơi game, nâng cấp xe, tối ưu lại mức Thấp, lỗi 3/60 lượt dừng xe vẫn thoát cảnh sát.

## Thiết kế kỹ thuật

- **Số cân bằng** nằm ở `src/data.ts` như cũ: thêm `WEAPONS`, `BOOST`, `STYLE`, và trường `weapons` cho mỗi chặng.
- **Luật** trong `src/sim/race.ts`:
  - `Rider` thêm vũ khí đang cầm, thời gian vung và mức Vọt; `RaceState` thêm số lần lách sát và số đối thủ bị hạ.
  - Sửa `stepAttack`, `moveRider`, `crash`, `hit`. Sự kiện `hit` ghi thêm ai đánh và đánh bằng gì.
  - Đối thủ bị đá văng vào xe khác cũng tính là bạn hạ.
  - `Input` thêm `boost` tùy chọn, nên test cũ không phải sửa.
- **Khựng hình** chỉ nằm ở `src/main.ts`: vòng lặp ngừng gọi `stepRace` trong chốc lát. Luật chơi vẫn chạy đúng từng bước 1/60 giây.
- **Vũ khí không tốn thêm lệnh vẽ**: gộp vào lưới cánh tay bằng `dress()` trong `src/render/models.ts` rồi đổi lưới khi nhặt hay mất. Mức Thấp đang ở 178/180 nên cần cách này. Lưới không dùng phải được hủy khi đổi chặng.
- **Model** dựng thêm trong `tools/blender/riders.py`, chạy Blender ở chế độ nền như trước. Mỗi món tối đa 600 tam giác.
- **Tia lửa, lửa ống xả** dùng lại bể hạt trong `src/render/effects.ts`. **Âm thanh** dùng lại `tone()` và `burst()` trong `src/audio.ts`.
- **Lái trượt**: `Input.steer` vốn là số nên luật không đổi. `Controls` trong `src/input.ts` nhận thêm giá trị lái từ -1 đến 1.
- **Tiền thưởng** cộng trong `settle()` ở `src/save.ts`, hiện thành dòng riêng ở `resultHtml()` trong `src/ui.ts`.

## Các phase

Mỗi phase xong khi: `npm test` và `npm run build` đạt; đã chạy thử trong trình duyệt và xem ảnh bằng mắt; console và network không có lỗi; không vượt mục tiêu hiệu năng; bằng chứng (lệnh, kết quả gốc, số test, phần chưa kiểm tra) nằm ở `docs/evidence/plan_v4/phase-N/`; cập nhật trạng thái plan; có một commit.

| Phase | Nội dung | Test | Done when |
|---|---|---|---|
| ✅ 1. Vũ khí | Lưu plan. Ghi số đo gốc: 60 lượt đua tự động và hiệu năng. Luật vung, giật, gãy, rơi; 3 model; tên vũ khí và số cú còn lại trên màn hình | Đấm lúc đang vung thì giật được, đấm lúc khác thì không; đánh ngã thì lấy được; né ra xa thì đối thủ đánh trượt; hết số cú thì gãy; ngã thì mất; model đủ node và dưới giới hạn tam giác | Thấy rõ đối thủ giơ tay trước khi đánh; vũ khí nằm đúng trong tay ở cả hai bên |
| ✅ 2. Lách sát, Vọt, thưởng | Tính lách sát, thanh Vọt, phím L và nút cảm ứng, tiền thưởng ở bảng kết quả | Lách sát tính một lần mỗi xe, quẹt hông thì không tính; Vọt nhanh hơn, cạn thì hết, ngã mất một nửa; thưởng không vượt 20%, bị bắt hay nát xe thì không có; bản lưu cũ vẫn đọc được | Chạy liều thấy thanh đầy lên và có tiền; không dùng Vọt thì xe chạy y như cũ |
| ✅ 3. Cảm giác va chạm | Khựng hình, tia lửa, rung, góc nhìn mở rộng khi Vọt, lửa ống xả, tiếng riêng từng món, tiếng gió khi lách sát | Khựng không làm đổi kết quả mô phỏng; số hạt không vượt giới hạn; bật giảm chuyển động thì không khựng, không rung | Ảnh lúc đánh trúng và lúc Vọt khác hẳn lúc thường, vẫn thấy rõ đường |
| ✅ 4. Điện thoại và gợi ý | Vùng trượt ngón cái, xếp lại 4 nút bên phải, rung máy, gợi ý lượt đầu, cập nhật dòng phím ở menu | Trượt ít lái nhẹ, trượt nhiều lái gắt; đổi hướng ăn ngay; nhấc ngón thì thẳng lái; vừa lái vừa bấm nút được; đã về đích một lần thì hết gợi ý | Ở 844×390 các nút không chồng nhau, không che xe; cử chỉ hai ngón chạy đúng |
| ✅ 5. Nghiệm thu | Chơi trọn 3 chặng ở 2 mức, bản `dist/` thật, đổi chặng 10 lần, README, chỉnh số lần cuối | Toàn bộ | Đạt mọi mục tiêu bên dưới |

**Phụ thuộc:** 1 và 2 không cần nhau. Phase 3 cần cả hai, phase 4 cần phase 2, phase 5 làm cuối.

## Mục tiêu cuối

**Độ khó**, 20 seed mỗi chặng:

- 3 test cân bằng cũ giữ nguyên ngưỡng và vẫn đạt.
- Thêm máy lái "kiểu cũ" (bỏ mọi vũ khí nhặt được, không dùng Vọt) phải đạt cùng ngưỡng đó. Số lần ngã trung bình mỗi lượt không tăng quá 0,5 so với số đo gốc.
- Máy lái có dùng Vọt về đích nhanh hơn máy lái kiểu cũ ở cả 3 chặng.

**Hiệu năng** giữ như v3:

| | Cao | Thấp, giả lập điện thoại |
|---|---|---|
| Khung hình/giây | Từ 60 | Từ 30 |
| Lệnh vẽ | Tối đa 350 | Tối đa 180 |
| Tam giác | Tối đa 800.000 | Tối đa 300.000 |

`dist/` không quá 8 MB.

## Cách kiểm tra toàn bộ

1. `npm ci`, `npm test`, `npm run build`.
2. Dev server cổng 5199 (cấu hình `game`), rồi `tools/shoot.mjs` cho ảnh, đo hiệu năng, `--live`, `--play` và `--switch`. Thêm cờ chụp cho lúc vung, lúc cầm vũ khí, lúc Vọt và cử chỉ cảm ứng. Đo fps chạy riêng, không song song việc khác.
3. Thử Chrome DevTools MCP trước cho console, network và cảm ứng. Nếu vẫn bị khóa hồ sơ thì dùng `tools/shoot.mjs` và ghi lại.
4. `tools/try-dist.mjs` với bản lưu cũ: tiền, xe, chặng đã mở còn nguyên, không có yêu cầu mạng ra ngoài.

**Bạn cần tự kiểm tra:** chơi tay có đã không, lái trượt và rung trên điện thoại thật, trình duyệt khác Chrome.

## Không được làm

- Không push, deploy hay kết nối cloud. Không đọc secrets.
- Không thêm thư viện npm. Không dùng tài sản ngoài CC0 hay thương hiệu thật.
- Không dùng dịch vụ AI tạo ảnh, video, model hay dịch vụ trả phí, kể cả qua MCP `blender`. Không tạo tài khoản hay API key.
- Không bỏ hoặc làm yếu test. Không hạ ngưỡng cân bằng cũ.
- Không sửa file ngoài `D:\uit\code\road`, trừ file tạm. Không để game tải gì từ mạng ngoài khi chạy.

## Khi có vấn đề

Chọn cách an toàn nhất, ghi vào Nhật ký rồi làm tiếp. Bị kẹt sau 3 cách sửa khác nhau thì bỏ qua phase đó cùng các phase phụ thuộc, và báo ở cuối.

## Nhật ký

- Phase 1: số đo gốc cho thấy vị trí `dem-2` ở mức Thấp đã vượt trần từ trước v4 (321.942 tam giác, sinh ra sau bản sửa cảnh sát vì xe đi khác vị trí). Sửa bằng cách chỉ vẽ sạp trên vỉa hè trong 110 m ở mức Thấp.
- Phase 1: chặng 2 phát chảo cho người hung hăng nhất thì chỉ 17/20 lượt máy lái về đích, dưới ngưỡng 18. Đổi thứ tự: người hung hăng nhất cầm dép. Đo 40 seed thì cả ba cách phát đều gần như nhau (37 đến 38/40), nên phần lớn chênh lệch là may rủi của seed.
- Phase 1: Chrome DevTools MCP nối được nhưng chụp ảnh bị treo, nên vẫn dùng `tools/shoot.mjs`, thêm cờ `--fight`.
- Phase 2: đo 40 seed thấy chặng 1 khó hơn trước cho người chơi kiểu cũ (top 3 là 32/40, trước đó 37/40). Giảm nhịp ra đòn của đối thủ cầm vũ khí còn khoảng một nửa thì về lại 37/40. Tách test cân bằng kiểu cũ ra file riêng để chạy song song.
- Phase 3: khựng hình nằm trong lớp `Clock` ở `src/feel.ts` thay vì viết thẳng trong `main.ts`, để test được là khựng không đổi kết quả. Khi hết khựng thì bỏ phần thời gian dư, nên game không chạy nhanh bù.
- Phase 4: cần lái trên màn hình đứng yên thay vì hiện ở chỗ chạm, để không che xe lúc xe ở mép trái. Chạm chỗ nào bên trái cũng lái được. Gợi ý nằm ở `src/hints.ts`.
- Phase 5: mọi mục tiêu đạt, không phải chỉnh số thêm. Sửa câu ở bảng kết quả cho người ngoài top 3, vì họ vẫn nhận thưởng táo bạo.
