# Lịch hậu kỳ — cấu trúc module

```
pwa8/
├── index.html              khung app (gần như không cần sửa)
├── css/
│   ├── base.css            giao diện của app cơ bản
│   └── modules.css         CSS dùng chung cho hệ thống module
├── core/
│   ├── app.js              chức năng cơ bản đã chốt (lịch, dự án, nhắc giờ, cài đặt, sao lưu)
│   └── modules.js          bộ nạp module: tạo tab, gọi module
└── modules/
    ├── index.js            DANH SÁCH MODULE  ← file liên kết, sửa khi thêm chức năng
    ├── _template.js        mẫu để sao chép khi làm module mới (không được nạp)
    └── counting/
        ├── counting.js     chức năng Shot Counting
        └── counting.css    CSS riêng của Shot Counting
```
(manifest.json, sw.js, _headers, icons/, wallpaper/, logo.jpg, icon-*.png: giữ nguyên như bản cơ bản.)

## Thêm một chức năng mới
1. Tạo thư mục `modules/ten-chuc-nang/` với `ten-chuc-nang.js` (và `.css` nếu cần). Bắt đầu từ `modules/_template.js`.
2. Thêm 1 dòng vào `modules/index.js`.
3. (Tuỳ chọn) thêm đường dẫn file vào danh sách `FILES` trong `sw.js` và đổi số `V` (hauky-v9 → v10) để app dùng offline được ngay từ lần mở đầu.

Không cần sửa `index.html`, `core/app.js`, `core/modules.js` hay module khác.

## Quy tắc của module
- Gọi `App.register({id, title, after?, mount(panel), render?(), show?()})` ở cuối file. `after` là vị trí tab: ví dụ `after:"tasks"` đặt tab ngay bên phải "Theo dự án" (không khai báo thì xếp cuối).
- Dữ liệu: `const D = App.ns("khoa-rieng", macDinh)`; sửa xong gọi `save()`. Toàn bộ dữ liệu nằm chung một kho nên nút ⚙ Xuất/Nhập sao lưu của app tự động gồm cả module.
- Đặt tiền tố riêng cho hàm/biến toàn cục (counting dùng `sc...`) để không trùng tên.
- Có thể dùng sẵn các hàm của app: `$ esc fmt uid ymd addDays save S pname ...`.
- Muốn tạm tắt module: đặt `//` trước dòng của nó trong `modules/index.js`. Dữ liệu vẫn được giữ.

Nếu module nạp lỗi, app hiện một dòng cảnh báo đỏ phía trên thanh tab và ghi chi tiết trong Console (F12).

## Quy tắc tính Counting
- Count của một status = WORK + FINISH + OMIT (후). Không tính OMIT (전) và ON HOLD.
- COUNTING = tổng count của các task, trừ MATTE. MATTE COUNTING = count của task MATTE (cùng quy tắc status).

## Cài lên điện thoại Android (GitHub Pages)
1. Đưa toàn bộ nội dung app lên repo GitHub. Nên để `index.html` ở gốc repo (hoặc để nguyên thư mục `pwa8/`, khi đó đường dẫn là `.../ten-repo/pwa8/`).
2. Repo → Settings → Pages → Source: "Deploy from a branch" → chọn nhánh `main`, thư mục `/ (root)` → Save. Chờ 1–2 phút.
3. Trên Android, mở Chrome, vào `https://<ten-github>.github.io/<ten-repo>/`.
4. Bấm menu ⋮ → **Install app** (hoặc **Add to Home screen**) → Install. App xuất hiện ở màn hình chính, mở toàn màn hình và dùng được khi không có mạng.

Mọi đường dẫn trong app là tương đối nên chạy được ở bất kỳ thư mục con nào. Mỗi lần cập nhật code, đổi số phiên bản `V` trong `sw.js` để điện thoại lấy bản mới (mở app 2 lần, hoặc đóng hẳn rồi mở lại).

## Thẻ công việc, định dạng chữ, nhắc cuối ngày
- Chữ đặt trong dấu ngoặc vuông ở phần nội dung, ví dụ `[S003_0030]`, hiện thành chip (bỏ ngoặc).
- Thanh định dạng: cỡ chữ (− / ô số / +), độ đậm nhạt (Nhạt, Thường, Vừa, Dày), B, I, U, S (gạch ngang), màu chữ, Tx (xóa định dạng).
- Nhắc cuối ngày: ⚙ Cài đặt → "Nhắc cuối ngày" (bật/tắt, đổi giờ, gửi thử thông báo). Mặc định 17:00. Mỗi mục chỉ nhắc 1 lần mỗi ngày. Mục tạo sau giờ nhắc của hôm nay thì không nhắc ngay.
- Thông báo khi app ở nền chỉ chạy khi trình duyệt còn giữ app; nhắc nền (kể cả khi đóng app) phụ thuộc Chrome nên không đảm bảo đúng giờ.

## Note, @, Tìm kiếm, ADD có shot code
- **Note** (Theo dự án → nút Note): gõ `[` trong tên để gắn shot; chip giữ dạng "Shot – PIPELINE – status" và status đọc live từ Counting. `[chữ]` không khớp shot nào thì thành chip chữ. Menu ⋮: Sửa, Xóa, Done (xuống mục Done · N).
- **Đồng bộ Note ⇄ Counting**: shot wip → fin (đủ tất cả shot được tag) thì note thành "Đã OK"; shot fin → wip thì note thành "Sửa". Đổi trạng thái note bằng tay không đổi Counting. Quy tắc nằm ở `NT_RULES` và `ntAutoStatus` trong `modules/notes/notes.js`.
- Nút **Counting: wip → fin** trên thẻ note (hộp xác nhận, tick từng shot) và **Mở task**.
- **@ trong task**: gõ `@` trong ô nội dung task để gắn note (chip lưu theo ID). Chạm chip trong ô soạn để bật "đợi OK"; thẻ task hiện nhãn "đợi …" đến khi note thành Đã OK. Nút ▾ trên chip bung nội dung note.
- **Ô Note đầu mỗi project** trong Counting: gõ `@` để gắn note; hiện "@ Tên note" và nội dung bên dưới.
- **ADD (Counting)**: COMP có Note; MATTE/MM có Shot code + Note; ROTO có bảng Shot code | Frame | Note. Mã được ghi vào pipeline với status WORK, đổi status ở UPDATE → 재변경. Chỉnh ô nhập theo pipeline ở `SC_EXTRA` trong `counting.js`.
- **Tìm kiếm** (🔍 đầu trang): nội dung task, note của task, tên và nội dung Note, không cần gõ dấu.
- Bảng lịch tham khảo: cột tên tập cố định, các cột còn lại kéo ngang.
- `modules/index.js`: Counting phải đứng trước Notes.

## Cập nhật giao diện (v7)
- Thẻ dự án đầu trang vuốt ngang, chỉ còn tiến độ. Thanh tên dự án có menu ⋮ (Sửa màu, avatar; Lưu trữ).
- Trang dự án có tab **Task | Note**; trang Note giống trang Task (thanh dự án, nút "+ Thêm note").
- Note: nội dung soạn được định dạng chữ; thêm **Bảng** và **Bảng check** (hàng/cột tiêu đề, gộp/tách ô, cố định hàng/cột, kéo ngang khi rộng). Trạng thái mới **Chờ check**. Giữ vào nhãn trạng thái để đổi nhanh.
- Lịch: nút "+ Thêm task" cùng hàng với ngày; task xong xuống mục **Done** (thu gọn, vẫn chia theo dự án).
- Counting: bảng nhập ROTO thiết kế lại; Tổng quan có ô **Σ frame** cạnh ô ROTO (số "234" hoặc khoảng "1001-1100" = 100 frame).

## Soạn Note (v8)
- Thanh công cụ nổi nằm ngay trên bàn phím khi đang gõ trong Nội dung (kéo ngang để chọn): **+** (chèn Văn bản / Bảng / Bảng check), **Aa** (cỡ chữ, độ đậm nhạt), B, I, U, S, màu chữ, xóa định dạng. Khi con trỏ ở trong bảng, các nút bảng hiện thêm bên cạnh (thêm/xóa hàng cột, hàng/cột tiêu đề, gộp/tách ô, cố định hàng/cột, ô check, xóa bảng).
- Bảng: kéo thanh xám phía trên (cột) và bên trái (hàng) để đổi độ rộng, độ cao. Ô bảng soạn được định dạng chữ.
- Trạng thái note chọn bằng ô chọn, mặc định "No status".

## Thanh chỉnh chữ dùng chung (v9)
- Một thanh nổi trên bàn phím cho mọi ô nhập có định dạng: nội dung task, note của task, Note, ô bảng, ô Note đầu project. Kéo ngang để chọn.
- **B**: chạm = in đậm, giữ = Nhạt / Thường / Vừa / Dày / Đậm. **Căn lề** (trái, giữa, phải, đều). **Danh sách** (ẩn bàn phím để chọn): dấu đầu dòng, đánh số, việc cần làm (☐), thu gồn/mở rộng (▾). **Checkbox** dạng ký hiệu ☐/☑ (bấm để đổi, được lưu cả khi xem). **Thụt vào / thụt ra** (cuối thanh) dùng được cho cả đoạn thường lẫn danh sách.
- Gõ 6 dấu `-` rồi Enter để tạo đường kẻ; bấm vào đường kẻ rồi nhấn Xóa để bỏ.
- Mã nằm trong `core/rtbar.js`; module khác gắn thêm qua `window.RtBar` (ctx, onIns, onTbl, persist).

## Nhắc cuối ngày: Nhắc lại
- Popup và thông báo 17h có thêm nút **Nhắc lại** (số phút cài trong ⚙ Cài đặt, mặc định 30). Task vẫn được nhắc đến khi bạn bấm Đã xong hoặc Dời.
- Khi app đã đóng hẳn, thời điểm nhắc lại được áp dụng khi mở app lần sau (Chrome không cho hẹn giờ chắc chắn ở nền).

## Thanh chữ (v10)
- Có thêm nút **Hoàn tác / Làm lại** (như Ctrl+Z / Ctrl+Y) ở đầu thanh. Hoạt động cả với thao tác danh sách, căn lề, thụt lề, checkbox.
- **Căn lề**: bấm vào để mở bảng chọn (trái, giữa, phải, đều) như nút Aa.
- **Danh sách thu gọn/mở rộng** làm lại: chọn loại này thì dòng hiện ký hiệu ▾ và gõ bình thường trên cùng một dòng; Enter để xuống dòng nội dung mở rộng (thụt vào, có thanh dọc, chữ nhạt hơn); Enter lần nữa ở dòng trống để thoát ra ngoài. Bấm ▾ để thu gọn/mở rộng.
- Thanh chữ nay hiện ở mọi ô nhập: ô nhiều dòng (đủ nút), ô **tên note** (một dòng, định dạng được: đậm, nghiêng, gạch chân, gạch ngang, màu, cỡ), và các ô chữ thường (tiêu đề task 종편..., note trong ADD/UPDATE của Counting, ô bảng ROTO...) chỉ dùng được Hoàn tác / Làm lại.
