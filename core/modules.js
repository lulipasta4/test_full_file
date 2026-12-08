/* =====================================================================
   CORE: nạp module (plugin)
   - Đọc danh sách trong modules/index.js (window.APP_MODULES)
   - Với mỗi module: nạp CSS + JS, rồi module tự gọi App.register({...})
   - Core tạo tab (nút) + khung giao diện (panel) cho module, rồi gọi mount(panel)
   File này gần như không cần sửa khi thêm chức năng mới.
   ===================================================================== */
(function(){
  const loaded=new Set(), lastAfter={};            /* id các module đã đăng ký thành công */

  function warn(msg){
    console.error("[modules] "+msg);
    let b=document.getElementById("modWarn");
    if(!b){b=document.createElement("div");b.id="modWarn";b.className="modwarn";
      const w=document.querySelector(".wrap");w.insertBefore(b,document.querySelector("nav"))}
    const d=document.createElement("div");d.textContent=msg;b.appendChild(d);
  }

  /* API cho module */
  window.App={
    /* Lấy (hoặc tạo nếu chưa có) vùng dữ liệu riêng của module trong kho dữ liệu chung S.
       Ví dụ: const D = App.ns("weekly", {goal: 0, weeks: []}); */
    ns(key,defaults){ if(S[key]===undefined)S[key]=defaults; return S[key]; },
    save(){ save(); },
    register(m){
      try{
        if(!m||!m.id||typeof m.mount!=="function")throw new Error("module thiếu id hoặc mount()");
        if(loaded.has(m.id))throw new Error("trùng id module: "+m.id);
        if(m.tab===false){m.mount(null);loaded.add(m.id);return}   /* module không có tab riêng (Note, Tìm kiếm...) */
        const pid="mod-"+m.id,
              btn=document.createElement("button"),
              panel=document.createElement("section");
        btn.setAttribute("role","tab");btn.setAttribute("aria-selected","false");
        btn.dataset.t=pid;btn.textContent=m.title||m.id;
        btn.onclick=()=>{showTab(pid);if(typeof m.show==="function")m.show()};
        /* m.after = data-t của tab đứng trước (ví dụ "tasks"); không khai báo thì đặt cuối thanh tab */
        const ref=m.after&&(lastAfter[m.after]||document.querySelector('nav button[data-t="'+m.after+'"]'));
        if(ref){ref.after(btn);lastAfter[m.after]=btn}else document.querySelector("nav").appendChild(btn);
        panel.className="panel";panel.id=pid;
        document.querySelector(".wrap").appendChild(panel);
        m.mount(panel);
        loaded.add(m.id);
      }catch(e){warn("Module \""+(m&&m.id)+"\" lỗi khi khởi tạo: "+e.message);console.error(e)}
    }
  };

  const loadCss=href=>{const l=document.createElement("link");l.rel="stylesheet";l.href=href;document.head.appendChild(l)};
  const loadJs=src=>new Promise(res=>{const s=document.createElement("script");s.src=src;
    s.onload=()=>res(true);s.onerror=()=>{warn("Không tải được file: "+src);res(false)};document.body.appendChild(s)});

  (async()=>{
    for(const m of (window.APP_MODULES||[])){
      if(m.css)loadCss(m.css);
      if(!(await loadJs(m.js)))continue;
      if(!loaded.has(m.id))warn("Module \""+m.id+"\" đã tải nhưng không đăng ký được (xem Console để biết lỗi).");
    }
  })();
})();
