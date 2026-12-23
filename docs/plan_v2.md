# Plan v2: nâng cấp đồ họa "Quái Xế Sài Gòn"

Status: APPROVED (2026-12-24). Đã xong mọi phase.

## Context

Plan v1 đã xong, game chơi được nhưng hình còn đơn giản. Nguyên nhân thấy trong code và ảnh chụp:

- Xe, người, cây ghép từ khối hộp một màu, không có texture (`src/render/models.ts`).
- Nhà là hộp phẳng, cửa sổ là tấm màu dán lên tường (`src/render/city.ts`).
- Vật liệu Lambert, không phản chiếu. Đường ướt và kính xe trông như nhựa mờ.
- Không có bóng đổ thật, chỉ có hình tròn đen dưới xe. Đèn neon không tỏa sáng.

Kết quả mong muốn: phong cách cách điệu cao cấp, nhìn ảnh trước và sau là thấy khác ngay. Luật chơi và độ khó giữ nguyên.

**Khi bạn duyệt**, việc đầu tiên là lưu plan này thành `docs/plan_v2.md` với "Status: APPROVED", rồi làm lần lượt các phase. Nếu bạn chỉ muốn lưu file và chưa code, hãy ghi vậy khi phản hồi.

## Tư vấn MCP

| MCP | Dùng để | Kết luận |
|---|---|---|
| **MCP for Blender** (`mcp-for-blender`, tên cũ `blender-mcp`) | Dựng model, xem thử trong Blender, xuất `.glb`. Lấy được texture Poly Haven, không cần API key | **Cài thêm, duy nhất cái này** |
| Chrome DevTools | Chụp ảnh, đo fps, xem lỗi console và network | Đã có |
| Context7 | Tra API Three.js và Blender | Đã có |
| codebase-memory | Tìm nơi gọi hàm trước khi sửa | Đã có |
| Meshy, Tripo, Hyper3D | AI tạo model | Không dùng: cần API key, có thể tốn phí, lưới thường nặng |
| SketchUp, Three.js 3D Viewer | Mô hình kiến trúc, xem demo | Không dùng: không hợp model game |

**Cần biết về MCP for Blender:** đây là dự án của bên thứ ba, không phải của Blender. Nó chạy được mã Python bất kỳ trong Blender, và cổng kết nối không có mật khẩu. Vì vậy chỉ bật khi làm việc, và tắt thu thập dữ liệu bằng `DISABLE_TELEMETRY=true`.

### Bạn cần cài (một lần)

Phase 1 và 2 không cần Blender, nên bạn có thể cài trong lúc tôi làm.

1. Cài Blender: `winget install --id BlenderFoundation.Blender -e`
2. Cài addon: `uvx mcp-for-blender install-addon` (máy đã có `uvx`)
3. Trong Blender: Edit → Preferences → Add-ons, bật "MCP for Blender". Nhấn N ở khung 3D rồi bấm "Start MCP Server".
4. Mở lại phiên Claude Code và đồng ý dùng server `blender`. Tôi tạo sẵn file `.mcp.json` ở Phase 0.

**Nếu MCP không kết nối được:** tôi chạy cùng các script đó bằng `blender --background --python`, kết quả `.glb` như nhau. Nếu chưa có cả Blender thì Phase 3 đến 5 bị bỏ qua và tôi báo lại.

## Quyết định đã chốt

| Mục | Quyết định |
|---|---|
| Phong cách | Cách điệu cao cấp: dáng bo tròn, tỉ lệ hơi phóng đại, màu tươi, vật liệu và ánh sáng tốt |
| Dựng model | Blender MCP, xuất `.glb` |
| Dung lượng | Tối đa 8 MB cho toàn bộ `dist/` |
| Hiệu năng | Hai mức Cao và Thấp, đổi trong menu |
| Tài sản tải về | Chỉ CC0, từ Poly Haven, ambientCG và Quaternius |

**Tôi tự chọn, bạn có thể đổi khi duyệt:**

- Giữ `WebGLRenderer` và Three.js 0.188. Không thêm thư viện nào: `GLTFLoader` và `UnrealBloomPass` có sẵn trong gói `three`.
- Tự dựng xe máy, ba gác, xe bánh mì, gánh hàng rong, vì không tìm được model CC0 phù hợp.
- Nhà vẫn sinh bằng code để mỗi căn một khác, nhưng thêm texture, chiều sâu và chi tiết từ Blender.
- Tay chân vẫn là các mảnh rời xoay ở khớp, nên dùng lại được các hàm `poseRide`, `poseFall`, `poseAttack`.
- Mặc định: màn hình cảm ứng dùng mức Thấp, còn lại dùng mức Cao. Đổi mức thì tải lại trang.

| | Cao | Thấp |
|---|---|---|
| Bóng đổ thật | Có, trong khoảng 70 m quanh người chơi | Không, giữ bóng tròn |
| Tỏa sáng (bloom) | Có | Không |
| Texture, model, phản chiếu | Có | Có |
| Tỉ lệ điểm ảnh tối đa | 2 | 1,5 |

## Không làm trong v2

Đổi luật chơi, thêm chặng hay xe mới, nhạc nền, WebGPU, phản chiếu gương thật trên đường (SSR), nhân vật có xương và biểu cảm mặt, thiết kế lại giao diện (chỉ thêm nút đồ họa và màn hình tải).

## Thiết kế kỹ thuật

- **`src/sim/` và `src/data.ts` không đổi.** Kích thước model phải khớp `VEHICLES` và `HAZARDS`, nếu không người chơi sẽ thấy va chạm sai.
- **`src/render/assets.ts` (mới)** tải mọi `.glb` và texture một lần trước khi dựng `RaceView`. `main.ts` hiện màn hình tải. Tải lỗi thì báo và có nút "Tải lại".
- **Dọn bộ nhớ:** `RaceView.dispose()` đang hủy mọi geometry và gần như mọi material khi đổi chặng. Tài sản dùng chung phải được loại trừ, nếu không chặng thứ hai sẽ phải nạp lại lên GPU.
- **Hậu kỳ:** tạo renderer với `outputBufferType: HalfFloatType`, rồi gọi `renderer.setEffects([bloom])`. Không dùng `OutputPass`, vì renderer tự xử lý tone mapping. Mức Thấp không bật phần này.
- **Phản chiếu:** `PMREMGenerator` tạo `scene.environment` từ ảnh trời của từng chặng. Không tải thêm file HDR.
- **Bóng tiếp xúc (AO)** nướng sẵn vào màu đỉnh trong Blender, vì Three.js bản này không còn `GTAOPass`.
- **Đổi màu xe:** mỗi model có vật liệu tên `Tint` cho phần đổi màu, khớp với cặp `tinted`/`fixed` của `InstancedMesh`.
- **Quy ước model:** 1 đơn vị là 1 m, mũi xe hướng -Z, gốc ở mặt đất. Tay đua có các node `Bike`, `Torso`, `ArmL`, `ArmR`, `LegL`, `LegR`, gốc đặt ở khớp. Bánh xe là node riêng để quay được.
- **Dựng lại được:** script Blender nằm trong repo, chạy lại sẽ ra cùng model.

```
.mcp.json                 cấu hình Blender MCP
tools/blender/*.py        script dựng và xuất model
public/assets/models/     .glb
public/assets/textures/   .webp, .jpg
docs/assets.md            nguồn và giấy phép từng file
src/render/assets.ts      tải tài sản
```

**File sửa:** `src/main.ts`, `src/render/{view,models,city,walkers}.ts`, `src/save.ts` (thêm `quality`), `src/ui.ts`, `style.css`, `README.md`.

## Các phase

Mỗi phase xong khi: `npm test` và `npm run build` đạt, 64 test cũ không bị sửa, `git diff` của `src/sim/` và `src/data.ts` trống, đã chạy thử bằng Chrome DevTools MCP, bằng chứng nằm ở `docs/evidence/plan_v2/phase-N/`, cập nhật trạng thái trong plan, và có một commit.

| Phase | Nội dung | Test | Done when |
|---|---|---|---|
| ✅ 0. Chuẩn bị | Lưu plan, tạo `.mcp.json`. Chụp ảnh "trước" ở 6 vị trí cố định (2 mỗi chặng, cùng seed), đo fps và lệnh vẽ | Test cũ | Có bộ ảnh và số đo gốc để so sánh |
| ✅ 1. Ánh sáng và hai mức đồ họa | Tone mapping, vật liệu Standard, phản chiếu từ trời, bóng đổ, bloom, nút Cao/Thấp | Lưu, đọc và sửa giá trị `quality` hỏng; bản lưu cũ vẫn giữ tiền và xe | Cả hai mức chạy cả 3 chặng. Bóng không rung khi chạy. Chữ biển hiệu đêm vẫn đọc được |
| ✅ 2. Mặt đường, trời và texture | `assets.ts`, màn hình tải, texture nhựa đường, vỉa hè, tường, ảnh trời, vũng nước phản chiếu | File thiếu thì báo lỗi, không treo; mọi file trong `public/assets` có trong `docs/assets.md` | Không thấy texture lặp hay nhấp nháy rõ. Chặn mạng thì hiện nút "Tải lại" |
| ✅ 3. Xe máy và tay đua | 3 xe người chơi khác dáng nhau, 7 đối thủ, cảnh sát hư cấu, bánh quay | `.glb` đủ node, đúng kích thước, dưới giới hạn tam giác | Lái, nghiêng, đấm, đá, ngã đều đúng khớp, không hở |
| ✅ 4. Xe cộ, vật cản, người đi bộ | Xe máy thường, xe chở hàng, ba gác, ô tô, buýt, xe bánh mì, quán cà phê, sạp chợ, rào chắn, người đi bộ, gánh hàng rong | Kích thước lệch không quá 10% so với `VEHICLES` và `HAZARDS` | Không còn khối hộp nào trong phần xe và người |
| ✅ 5. Phố Sài Gòn | Cửa sổ lõm, ban công, cửa cuốn, máy lạnh, bồn nước, chậu cây, cây xanh, cột điện, đèn đường, cầu | Cùng seed ra cùng thành phố | 3 chặng khác nhau rõ, vẫn giữ biển hiệu và dây điện |
| ✅ 6. Hiệu ứng khi chơi | Bụi và tia lửa khi ngã, khói xả, nước bắn khi mưa, vệt sáng đèn hậu, rung camera khi trúng đòn | Số hạt không vượt giới hạn | Hiệu ứng không che đường hay đối thủ |
| ✅ 7. Tối ưu và nghiệm thu | Giảm tam giác ở xa, nén texture, xóa code dựng hình cũ không còn dùng, README, bộ ảnh "sau" | Tổng `dist/` không quá 8 MB | Đạt các mục tiêu bên dưới |

**Phụ thuộc:** 1 → 2 → các phase sau. Phase 3, 4 và 5 cần Blender nhưng không cần nhau. Phase 6 chỉ cần Phase 2. Code dựng hình cũ của phần nào chỉ bị xóa khi model mới của phần đó đã chạy.

**Mục tiêu Phase 7**

| | Cao, trên máy này (Radeon 780M, 1920×1080) | Thấp, giả lập điện thoại, CPU chậm 4 lần |
|---|---|---|
| Khung hình/giây | Từ 60 | Từ 30 |
| Lệnh vẽ mỗi khung hình, gồm bóng đổ | Tối đa 350 | Tối đa 180 |
| Tam giác mỗi khung hình | Tối đa 800.000 | Tối đa 300.000 |

Nếu không đạt, giảm theo thứ tự: kích thước bóng đổ, độ phân giải bloom, số tam giác. Không giảm độ khó hay số xe.

## Kiểm tra toàn bộ ở cuối

1. Chạy `npm ci`, `npm test`, `npm run build`, rồi `npm run preview`.
2. Mở bằng bản lưu của v1: tiền, xe và chặng đã mở vẫn còn.
3. Chơi cả 3 chặng ở hai mức, gồm ngã xe, bị bắt và về đích. Lặp lại mức Thấp ở 844×390 có cảm ứng.
4. Đổi chặng 10 lần liên tiếp: `renderer.info.memory` không tăng dần.
5. Không có lỗi console và không có yêu cầu mạng ra ngoài.
6. So 6 cặp ảnh trước và sau.

**Bạn cần tự kiểm tra:** hình có hợp ý bạn không, và game chạy thế nào trên điện thoại thật.

## Được phép và không được làm

**Được phép:** tải texture và model CC0 từ polyhaven.com, ambientcg.com và quaternius.com; chạy script của dự án trong Blender.

**Không được làm:**

- Không push, deploy hay kết nối cloud. Không đọc secrets.
- Không dùng dịch vụ AI tạo model hay dịch vụ trả phí. Không tạo tài khoản hay API key.
- Không dùng tài sản ngoài CC0, thương hiệu thật hay phù hiệu cảnh sát thật.
- Không thêm thư viện npm. Không sửa luật chơi để bù hiệu năng.
- Không bỏ hoặc làm yếu test. Không sửa file ngoài `D:\uit\code\road`.
- Không để game tải gì từ mạng ngoài khi chạy.

## Khi có vấn đề

Chọn cách an toàn nhất, ghi vào "Nhật ký" rồi làm tiếp. Bị kẹt sau 3 cách sửa khác nhau thì bỏ qua phase đó cùng các phase phụ thuộc, và báo ở cuối.

## Nhật ký

- Phase 0: Chrome DevTools MCP không mở được vì một Chrome khác đang giữ hồ sơ của nó. Thay bằng `tools/shoot.mjs`, chạy một Chrome riêng để chụp ảnh, đo hiệu năng và ghi lỗi console, network.
- Phase 1: trường `quality` trong bản lưu là tùy chọn, vì test cũ đòi bản lưu đọc lại phải giống hệt.
- Phase 2: Blender chưa được cài khi Phase 2 xong, nên làm Phase 6 trước vì phase này không cần Blender.
- Phase 6: người chơi không có vệt đèn hậu vì vệt này che mặt đường ngay trước camera; xe khác vẫn có.
- Phase 3, 4, 5: bỏ qua vì máy chưa có Blender, đúng theo phần "Bạn cần cài". Xe, người, cây và nhà vẫn là khối đơn giản của v1.
- Phase 7: mới kiểm tra bộ nhớ khi đổi chặng, chạy thật và cập nhật README. Phần tối ưu và nghiệm thu chờ model mới.
- Phase 3: đã có Blender 5.3.1. Phiên này không có công cụ MCP `blender` (dù cổng 9876 đang mở), nên dựng bằng `blender --background --python` như phương án dự phòng. Thay vật liệu tên `Tint` bằng ô đánh dấu trong uv.y, để mỗi phần thân chỉ tốn một lệnh vẽ. Mỗi chặng gộp lưới riêng nên không cần loại trừ tài sản chung khi dọn bộ nhớ. Thêm `tools/studio.html` để xem gần model và `assetsInclude` trong `vite.config.ts` để test đọc được `.glb`.
- Phase 4: mỗi model có thêm bản `_far` (12% số tam giác, không đổ bóng) dùng từ 32 m ở mức Cao và 15 m ở mức Thấp. Việc này vốn thuộc Phase 7, làm sớm vì số tam giác vượt mục tiêu. Phần đổi màu do shader chọn theo uv.y nên mỗi loại xe chỉ cần một lưới thay vì hai. Đèn xe ban đêm giờ là đèn của model, bỏ tấm sáng cũ. Blender MCP: server chạy và nối được vào Blender của người dùng, nhưng chưa được duyệt cho dự án nên phiên này không có công cụ.
- Phase 5: số tam giác lúc đầu là 1,34 triệu (Cao), giảm còn tối đa 660 nghìn bằng cách cho model nhẹ đổ bóng, dựng riêng bản nhìn từ xa và bỏ đồ sau lưng camera ở mức Thấp.
- Phase 7: model nén bằng số nguyên, dist/ từ 7,72 còn 5,79 MB. Khi thử lượt bị bắt, thấy luật chơi có sẵn từ v1: ở chặng 2 và 3, dừng xe lúc cảnh sát đang chạy nhanh thì cảnh sát phanh không kịp, dừng trước mặt 10 đến 60 m và không bắt người chơi. Không sửa vì plan cấm đổi luật chơi.
