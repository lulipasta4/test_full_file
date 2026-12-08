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
