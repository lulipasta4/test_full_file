/* =====================================================================
   MẪU MODULE MỚI — sao chép file này, đổi tên, rồi thêm 1 dòng vào modules/index.js
   (File này KHÔNG được nạp vì không có trong modules/index.js.)

   Quy tắc:
   1. Dùng tiền tố riêng cho mọi hàm/biến toàn cục (ví dụ "wk" cho weekly-shots),
      để không trùng tên với core hoặc module khác.
   2. Dữ liệu: dùng App.ns("khoa-rieng", giaTriMacDinh) rồi gọi save() sau khi sửa.
      Muốn đọc dữ liệu shot của module khác, đọc S.sc (hoặc hỏi module đó cách dùng).
   3. Dùng được sẵn các hàm của app: $, esc, fmt, uid, ymd, addDays, save, S, pname...
   4. Giao diện: dùng class có sẵn (.btn, .ghost, .detail, .add, .ev, .tag, .empty ...)
      và đặt CSS riêng trong file css của module.
   ===================================================================== */
const WK=App.ns("weekly",{weeks:[]});

function wkRender(){
  document.getElementById("wk").innerHTML=
    '<div class="detail"><h3>Tên chức năng</h3><div class="empty">Nội dung ở đây.</div></div>';
}

App.register({
  id:"weekly-shots",
  title:"Shot theo tuần",
  mount(panel){panel.innerHTML='<div id="wk"></div>';wkRender()},
  render(){wkRender()},
  /* show(){ ... }  (tuỳ chọn) chạy mỗi khi người dùng bấm vào tab này */
});
