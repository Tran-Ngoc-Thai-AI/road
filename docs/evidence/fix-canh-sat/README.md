# Sửa cảnh sát phanh quá đà

Lỗi: cảnh sát chỉ tính quãng phanh khi người chơi đã gần dừng, nên ở chặng 2 và 3 vượt quá 10 đến 54 m và không bắt được.
Sửa: `copInput` trong `src/sim/ai.ts` luôn chừa đủ quãng phanh theo tốc độ hiện tại của hai xe.

- Test mới (3 chặng × 3 xe × 5 thời điểm thắng gấp): trước khi sửa trượt 15 trường hợp, sau khi sửa 0.
- Trình duyệt, chặng 2 và 3 (`play-*-stop*`, đã dẹp xe cộ): đều bị bắt, console 0 lỗi.
- Chưa kiểm tra: người chơi bằng tay.

20 seed mỗi chặng, đường đông xe. "dua" là chạy đua bình thường, "dung xe" là đang chạy thì thắng gấp 4 giây sau khi cảnh sát xuất hiện; "chang 0+1" là chặng 1.

truoc:
```
chang 0+1 dua: {"finish":18,"busted":2} top3 18 | dung xe: {"busted":19,"thoat":1}
chang 1+1 dua: {"finish":19,"busted":1} top3 16 | dung xe: {"busted":17,"thoat":3}
chang 2+1 dua: {"busted":2,"finish":18} top3 18 | dung xe: {"busted":8,"thoat":12}
```
sau:
```
chang 0+1 dua: {"finish":18,"busted":2} top3 18 | dung xe: {"busted":20}
chang 1+1 dua: {"finish":18,"busted":2} top3 16 | dung xe: {"busted":19,"thoat":1}
chang 2+1 dua: {"busted":2,"finish":18} top3 18 | dung xe: {"busted":18,"thoat":2}
```
