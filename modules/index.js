/* =====================================================================
   DANH SÁCH MODULE — file "liên kết" duy nhất cần chỉnh khi thêm chức năng.
   Mỗi dòng = 1 chức năng. Thứ tự trong danh sách = thứ tự tab trên app.
   Muốn tạm tắt một chức năng: đặt // ở đầu dòng của nó.
   (Counting phải đứng trước Note vì Note đọc danh sách shot từ Counting.)
   ===================================================================== */
window.APP_MODULES=[
  {id:"counting", js:"modules/counting/counting.js", css:"modules/counting/counting.css"},
  {id:"notes", js:"modules/notes/notes.js", css:"modules/notes/notes.css"},
  {id:"search", js:"modules/search/search.js", css:"modules/search/search.css"},
  /* {id:"weekly-shots", js:"modules/weekly-shots/weekly-shots.js", css:"modules/weekly-shots/weekly-shots.css"}, */
];
