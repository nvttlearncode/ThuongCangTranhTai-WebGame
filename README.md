# ⚓ Thương Cảng Tranh Tài

Game mua bán theo chuyến tàu, lấy cảm hứng từ chế độ "Tranh Bá Shop" trong video mẫu. Hình ảnh, tên gọi, thế giới và bố cục đều được làm lại mới.

## Cách chạy
Mở file `index.html` bằng Chrome hoặc Edge (bấm đúp là chạy). Không cần cài đặt hay mạng internet. Dữ liệu người chơi lưu trong trình duyệt (localStorage).

## Tài khoản
- Màn hình đăng nhập có 2 tab **Đăng nhập** và **Đăng ký**. Sai mật khẩu thì báo lỗi và cho nhập lại.
- Tài khoản mặc định: **`toannvtt` / `1111`**. Nếu máy đã có save từ bản cũ, save đó được chuyển vào tài khoản này.
- Mỗi tài khoản lưu riêng: tên, điểm hạng, vàng, chân dung đã mở, lịch sử trận, lượt xếp hạng trong ngày.
- Có tùy chọn "Ghi nhớ đăng nhập". Trong **Hồ sơ** có đổi tên, đổi mật khẩu và đăng xuất; nút ⏻ trên thanh trên cũng là đăng xuất.
- Mật khẩu được băm trước khi lưu vào localStorage của trình duyệt, nên đây chỉ là bảo vệ cho game offline, không phải bảo mật thật.

## Luồng màn hình
1. **Đăng nhập / đăng ký** (xem mục Tài khoản ở trên).
2. **Sảnh chờ**: thẻ hồ sơ (bậc, điểm), xu, ngọc trai, kênh chat bến cảng, đồng hồ mùa giải, các nút Thưởng XH / Lịch sử / Luật chơi / Hồ sơ.
   - **Luyện tập**: 4 người, mỗi tàu đậu 35 giây, có tạm dừng và nút "Gọi tàu tiếp".
   - **Vào đấu (xếp hạng)**: 8 người, mỗi tàu đậu 22 giây, mỗi ngày 5 lượt, được cộng/trừ điểm hạng.
3. **Ghép trận**: đồng hồ chờ, các ô người chơi lần lượt được lấp đầy, mẹo chơi xoay vòng, nút hủy, đếm ngược 3 giây.
4. **Trận đấu**: 15 chuyến tàu.
5. **Kết quả**: hạng, tổng tiền, phần thưởng, bảng xếp hạng.

## Luật chính (giữ đúng tinh thần video)
| Video gốc | Bản này |
|---|---|
| 15 tàu hàng, mỗi tàu đậu khoảng 25 giây | 15 tàu; xếp hạng 22 giây, luyện tập 35 giây |
| Mua và bán theo giá của tàu | Như gốc |
| Tàu không mua hàng đó thì bán được 25% giá | Như gốc |
| Vốn 10.000, kho 100, có thể mở rộng kho | Như gốc; mở rộng +50 chỗ, giá 1.500 × cấp |
| "Chủ đề hot" và "Tin tức mỗi ngày" | 🔥 **Tin đồn** báo trước tàu sau, đúng khoảng 78% · 📰 **Tin tức hôm nay** cho biết chuyện đang xảy ra với giá của tàu hiện tại |
| Giá nắm giữ | Giá vốn trung bình, kèm % lãi/lỗ khi tàu có mua hàng đó |
| Bảng xếp hạng người chơi thật | 7 đối thủ AI, cũng đọc tin đồn; độ giỏi tăng theo bậc của bạn |

**Phần thêm mới:** mũi tên ▲▼ so với giá lần trước, nhật ký tin tức, phím tắt (1–9, Enter, Esc, ←/→), trời chuyển từ sáng sang đêm theo tiến trình trận, âm thanh tạo bằng WebAudio, lịch sử trận và bậc hạng (Tập Sự → Kim Cương).

## Vàng & cửa hàng chân dung
- Người chơi mới chỉ có chân dung mặc định 🦊. Các chân dung khác mở khóa trong **🛍️ Cửa hàng**, giá **200 vàng** một chân dung.
- Chỉ trận **xếp hạng** mới thưởng vàng:
  - **Vàng hạng:** #1 → #8 nhận 100 / 70 / 50 / 35 / 25 / 20 / 15 / 10. Thắng 2 ván top 1 là đủ mở một chân dung.
  - **Thưởng tích lũy:** ⌊√(tiền cuối − 10.000) / 10⌋, tối đa 150. Ví dụ: 100k → +31, 500k → +70, 1 triệu → +99.
- Chế độ luyện tập không thưởng vàng, để người chơi không cày vàng ở đó.
- Muốn đổi các con số này: `RANK_GOLD`, `bonusGold` trong `js/ui.js`; `AVATAR_SHOP` trong `js/data.js`. Trường `price` trong `AVATAR_SHOP` để dành cho chân dung cao cấp sau này.

## Nâng cấp Cảng & Đảo
Vào **🏝️ Nâng cấp** ở cột trái sảnh. Mỗi cấp có ảnh xem trước vẽ trực tiếp, phải nâng lần lượt, và mỗi tài khoản lưu cấp riêng. Cảng đã nâng hiện ở sảnh và làm bối cảnh trong mọi trận đấu.

| Cấp | Tên | Giá | Thay đổi |
|---|---|---|---|
| 0 | Bến Cá Nhỏ | — | Cầu tàu gỗ, sạp trái cây, đảo hải đăng nhỏ |
| 1 | Cảng Thương Mại | 200 | Bờ kè đá, nhà kho, cối xay gió quay, vườn hoa và bến thuyền trên đảo |
| 2 | Cảng Hoàng Gia | 500 | Sân đá lát, thảm đỏ, cờ và lính gác hoàng gia, lâu đài, hải đăng đá trắng, đèn trời bay mỗi đêm |
| 3 | Đế Đô Hải Cảng | 1000 | Sân cẩm thạch viền vàng, tượng mỏ neo vàng, cung điện mái vòm vàng, tháp vàng, pháo hoa mỗi đêm |

Muốn sửa tên, giá hoặc mô tả từng cấp thì sửa `HARBOR_LEVELS` trong `js/data.js`. Phần hình ảnh của từng cấp nằm trong `buildMid` / `buildFg` ở `js/scene.js`.

## Ngày đêm & thời tiết ở sảnh
- Một chu kỳ khoảng 86 giây: **ngày 40s → hoàng hôn 8s → đêm 30s → bình minh 8s**. Mặt trời và mặt trăng di chuyển qua bầu trời; màu trời, màu biển và ánh đèn thay đổi theo.
- **Thời tiết** đổi ngẫu nhiên mỗi 15 giây và chuyển dần, không đổi đột ngột:
  - Trời quang (mặc định, 50%)
  - Nắng đẹp (25%): trời và biển xanh trong, mặt nước lấp lánh hơn
  - Mưa rào (25%): mây đen, mưa rơi, biển xám, đôi khi có sấm chớp
- Ô ở thanh trên cho biết lúc này là ngày hay đêm và thời tiết ra sao. Muốn đổi độ dài các pha thì sửa `Scene.Ambient` trong `js/scene.js`.

## Kênh chat sảnh
Có khoảng 80 người chơi giả lập, mỗi 1–4 giây có một tin nhắn và đôi khi có quãng lặng. Kênh chat gồm:
- Câu chat ngẫu nhiên, nhắc tên nhau (@tên), hội thoại 3–5 câu giữa 2–3 người, các đợt "spam" sôi nổi.
- Thông báo hệ thống: có người top 1, có người mở khóa chân dung, có người thăng bậc.
- Khi bạn nhắn, 1–3 người trả lời theo từ khóa (chào, mẹo, tên hàng hóa, avatar…). Tin nhắn nhắc tên bạn được tô sáng.
- Sau mỗi trận, kênh thông báo kết quả của bạn và mọi người vào chúc mừng hoặc động viên.

## Cấu trúc code
```
index.html        khung các màn hình
css/style.css     giao diện (khung 1280x720 tự co giãn theo cửa sổ)
js/data.js        hàng hóa, nội dung tin tức, tên bot, mẹo, câu chat
js/market.js      sinh giá, tin đồn và tin tức cho cả trận (có seed)
js/trader.js      Trader (tiền, kho, mua/bán) và Bot (AI)
js/scene.js       vẽ bến cảng pixel bằng canvas
js/audio.js       hiệu ứng âm thanh
js/ui.js          tiện ích, lưu trữ, bậc hạng, hộp thoại
js/game.js        vòng đời trận đấu và giao dịch
js/lobby.js       đăng nhập, sảnh, ghép trận, màn kết quả
```
Muốn chỉnh độ khó hoặc cân bằng, xem `dwell` trong `game.js`, các hệ số trong `generateMatch` (`market.js`) và `Bot.act` (`trader.js`).
