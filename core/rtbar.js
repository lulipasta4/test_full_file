/* =====================================================================
   THANH CHỈNH CHỮ NỔI TRÊN BÀN PHÍM — dùng cho mọi ô nhập có định dạng (.rte)
   (task, note của task, Note, ô bảng, ô Note đầu project)
   Nút: + (chèn, chỉ trong Note) · Aa · B (chạm = đậm, giữ = Nhạt/Thường/Vừa/Dày/Đậm) · I · U · S · màu · căn lề ▾ ·
        danh sách ▾ (ẩn bàn phím để chọn) · ☐ checkbox · Tx · [nút bảng khi con trỏ ở trong bảng] · thụt ra · thụt vào
   Module khác gắn thêm qua window.RtBar: ctx.ins(el), ctx.tbl(el), onIns(kind), onTbl(action), persist{loại:fn}
   ===================================================================== */
(function(){
const ic=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I={
 plus:'<path d="M12 5v14M5 12h14"/>',
 txt:'<path d="M5 6h14M12 6v13M9 19h6"/>',
 tbl:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15M15 4.5v15"/>',
 chk:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M12.5 4.5v15"/><path d="m5.5 7.4 .9.9 1.6-1.8M5.5 12.4l.9.9 1.6-1.8M5.5 16.9l.9.9 1.6-1.8"/>',
 addr:'<rect x="3.5" y="3.5" width="17" height="11" rx="2"/><path d="M3.5 9h17M12 17.5v4M10 19.5h4"/>',
 addc:'<rect x="3.5" y="3.5" width="11" height="17" rx="2"/><path d="M9 3.5v17M17.5 12h4M19.5 10v4"/>',
 delr:'<rect x="3.5" y="3.5" width="17" height="11" rx="2"/><path d="M3.5 9h17M10 19.5h4"/>',
 delc:'<rect x="3.5" y="3.5" width="11" height="17" rx="2"/><path d="M9 3.5v17M17.5 12h4"/>',
 hr:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17"/><path d="M4.5 6.2h15v2.4h-15z" fill="currentColor" stroke="none" opacity=".55"/>',
 hc:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9.5 4.5v15M3.5 12h17"/><path d="M5.2 5.5h3.1v13H5.2z" fill="currentColor" stroke="none" opacity=".55"/>',
 mr:'<rect x="3.5" y="6.5" width="17" height="11" rx="2"/><path d="M8 12h8M13 9l3 3-3 3"/>',
 md:'<rect x="6.5" y="3.5" width="11" height="17" rx="2"/><path d="M12 8v8M9 13l3 3 3-3"/>',
 sp:'<rect x="3.5" y="6.5" width="17" height="11" rx="2"/><path d="M12 6.5v11M7 12h2M15 12h2"/>',
 fr:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15M15 4.5v15"/><path d="M3.5 9.5h17" stroke-width="3.2"/>',
 fc:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15M15 4.5v15"/><path d="M9.5 4.5v15" stroke-width="3.2"/>',
 ck:'<rect x="4.5" y="4.5" width="15" height="15" rx="3"/><path d="m8.5 12.3 2.3 2.4 4.7-5"/>',
 del:'<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10.5 11v5M13.5 11v5"/>',
 al_left:'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',al_center:'<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',al_right:'<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',al_justify:'<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
 list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/>',
 l_bl:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/>',
 l_num:'<path d="M10 6h10M10 12h10M10 18h10M4.5 4.5 6 4v4M4 14.5c0-1.2 2.2-1.2 2.2 0 0 1-2.2 1.7-2.2 2.7h2.4"/>',
 l_td:'<path d="M10 6h10M10 12h10M10 18h10"/><path d="m3.5 5.2 1.3 1.3 2-2.3"/><rect x="3.6" y="9.6" width="3.2" height="3.2"/><rect x="3.6" y="15.6" width="3.2" height="3.2"/>',
 l_tg:'<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 4.5l3 2-3 2zM4 10.5l3 2-3 2z" fill="currentColor"/>',
 box:'<rect x="4.5" y="4.5" width="15" height="15" rx="3"/>',
 ind:'<path d="M4 5h16M12 9h8M12 13h8M4 17h16"/><path d="m4 9 4 3-4 3z" fill="currentColor"/>',
 out:'<path d="M4 5h16M12 9h8M12 13h8M4 17h16"/><path d="m8 9-4 3 4 3z" fill="currentColor"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-4"/>',redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h4"/>'};
const TB=[["addr","Thêm hàng bên dưới"],["addc","Thêm cột bên phải"],["delr","Xóa hàng"],["delc","Xóa cột"],["hr","Hàng tiêu đề"],["hc","Cột tiêu đề"],["mr","Gộp ô sang phải"],["md","Gộp ô xuống dưới"],["sp","Tách ô"],["fr","Cố định hàng"],["fc","Cố định cột"],["ck","Đổi ô thường ⇄ ô check"],["del","Xóa bảng"]];
const LISTS=[["bl","Danh sách có dấu đầu dòng","-"],["num","Danh sách được đánh số","1."],["td","Danh sách việc cần làm","[]"],["tg","Danh sách có thể thu gọn/mở rộng",">"]];
let K=null,panel="",keep=false,hideT=0,lpT=0,lpDone=false,hrSel=null;
const R=window.RtBar={I,ic,ctx:{ins:()=>false,tbl:()=>false},onIns:()=>{},onTbl:()=>{},persist:{},
 /* sửa html: đảo trạng thái ô tick thứ idx (.ckb hoặc li của ul.td) */
 tog(html,idx,val){const d=document.createElement("div");d.innerHTML=html||"";const e=d.querySelectorAll(".ckb,ul.td>li")[idx];if(e){if(val)e.dataset.ck="1";else delete e.dataset.ck}return d.innerHTML}};
const blk=(n,ed,tag)=>{for(let e=n&&(n.nodeType===1?n:n.parentNode);e&&e!==ed;e=e.parentNode)if(tag?e.tagName===tag:/^(LI|DIV|P)$/.test(e.tagName))return e;return null};
function blocks(){const ed=rtE,s=getSelection();if(!ed||!s.rangeCount)return[];let r=s.getRangeAt(0);
 if(!blk(r.startContainer,ed)||r.commonAncestorContainer===ed){document.execCommand("formatBlock",false,"div");r=getSelection().getRangeAt(0)}
 const c=[...ed.querySelectorAll("li,div,p")].filter(e=>r.intersectsNode(e));return c.filter(e=>!c.some(o=>o!==e&&e.contains(o)))}
function fix(ed){ed.querySelectorAll("li>ul,li>ol").forEach(u=>{const pc=u.parentNode.parentNode.className;if(!u.className&&pc)u.className=pc})}
function tgUnwrap(ed,tg){const kids=[...tg.querySelectorAll(":scope>.tgh, :scope>.tgb>div")];kids.forEach(k=>{k.removeAttribute("class")});tg.replaceWith(...kids)}
function tgMake(){const bl=blocks().filter(b=>b.tagName!=="LI");if(!bl.length)return;
 const w=document.createElement("div");w.className="tg";const h=document.createElement("div");h.className="tgh";const bd=document.createElement("div");bd.className="tgb";
 bl.forEach((b,i)=>{const d=i?document.createElement("div"):h;while(b.firstChild)d.appendChild(b.firstChild);if(!d.firstChild)d.appendChild(document.createElement("br"));if(i)bd.appendChild(d)});
 w.append(h,bd);bl[0].before(w);bl.forEach(b=>b.remove());const rr=document.createRange();rr.selectNodeContents(h);rr.collapse(false);const g=getSelection();g.removeAllRanges();g.addRange(rr)}
function list(type){rtGo((r,s)=>{const ed0=rtE,l0=blk(s.anchorNode,ed0,"DIV"),tg0=l0&&l0.closest(".tg");
 if(tg0&&ed0.contains(tg0)){tgUnwrap(ed0,tg0);if(type==="tg")return}   /* đang trong danh sách thu gọn: bấm lại để tắt, hoặc đổi sang loại khác */
 else if(type==="tg"){tgMake();return}
const ed=rtE,li=blk(s.anchorNode,ed,"LI"),cur=li&&li.parentNode,tag=type==="num"?"OL":"UL",cls=type==="td"||type==="tg"?type:"",
  kind=cur?(cur.classList.contains("td")?"td":cur.classList.contains("tg")?"tg":""):null;
 if(cur&&cur.tagName===tag&&kind===cls)document.execCommand(type==="num"?"insertOrderedList":"insertUnorderedList");
 else if(cur&&cur.tagName===tag)cur.className=cls;
 else if(cur){const n=document.createElement(tag.toLowerCase());while(cur.firstChild)n.appendChild(cur.firstChild);if(cls)n.className=cls;const rr=s.getRangeAt(0).cloneRange();cur.replaceWith(n);s.removeAllRanges();s.addRange(rr)}
 else{   /* tự bọc các dòng đang chọn vào danh sách mới (lệnh có sẵn của trình duyệt gộp với danh sách liền kề và làm mất loại danh sách) */
  const bl=blocks().filter(b=>b.tagName!=="LI");if(!bl.length)return;
  const l=document.createElement(tag.toLowerCase());if(cls)l.className=cls;bl[0].before(l);let last=null;
  bl.forEach(b=>{const li=document.createElement("li");while(b.firstChild)li.appendChild(b.firstChild);if(!li.firstChild)li.appendChild(document.createElement("br"));l.appendChild(li);b.remove();last=li});
  const rr=document.createRange();rr.selectNodeContents(last);rr.collapse(false);const g=getSelection();g.removeAllRanges();g.addRange(rr)}
 fix(ed)})}
function align(v){rtGo(()=>{blocks().forEach(b=>{if(v==="left")delete b.dataset.al;else b.dataset.al=v})})}
function indent(d){rtGo(()=>{const bl=blocks(),lis=bl.filter(b=>b.tagName==="LI"),ot=bl.filter(b=>b.tagName!=="LI");
 if(lis.length)document.execCommand(d>0?"indent":"outdent");
 ot.forEach(b=>{const v=Math.max(0,Math.min(6,(+b.dataset.in||0)+d));if(v)b.dataset.in=v;else delete b.dataset.in});fix(rtE)})}
function checkbox(){rtGo((r,s)=>{const sp=document.createElement("span");sp.className="ckb";sp.contentEditable="false";sp.textContent="\u200b";const t=document.createTextNode("\u00a0");
 r.deleteContents();r.insertNode(t);r.insertNode(sp);const n=document.createRange();n.setStartAfter(t);n.collapse(true);s.removeAllRanges();s.addRange(n);rtE.dispatchEvent(new Event("input",{bubbles:true}))})}
/* ---------- hoàn tác / làm lại: ghi lại nội dung ô soạn sau mỗi thay đổi (kể cả thao tác danh sách, căn lề...) ---------- */
const H=new WeakMap();
function hs(ed){let h=H.get(ed);if(!h){h={a:[ed.innerHTML],i:0,t:0,lock:0};H.set(ed,h)}return h}
function snap(ed,now){if(!ed)return;const h=hs(ed);if(h.lock)return;clearTimeout(h.t);const f=()=>{const v=ed.innerHTML;if(v!==h.a[h.i]){h.a.length=h.i+1;h.a.push(v);if(h.a.length>120)h.a.shift();h.i=h.a.length-1}};if(now)f();else h.t=setTimeout(f,350)}
function hist(d){const a=document.activeElement,ed=a&&a.closest&&a.closest(".rte");
 if(!ed){try{document.execCommand(d<0?"undo":"redo")}catch(x){}return}   /* ô văn bản thường: dùng hoàn tác của trình duyệt */
 const h=hs(ed);snap(ed,true);const j=h.i+d;if(j<0||j>=h.a.length)return;h.i=j;h.lock=1;ed.innerHTML=h.a[j];ed.focus();
 const r=document.createRange();r.selectNodeContents(ed);r.collapse(false);const g=getSelection();g.removeAllRanges();g.addRange(r);ed.dispatchEvent(new Event("input",{bubbles:true}));h.lock=0}
document.addEventListener("input",e=>{const ed=e.target.closest&&e.target.closest(".rte");if(ed)snap(ed)});
/* ---------- khung thanh công cụ ---------- */
function init(){if(K)return;K=document.createElement("div");K.id="ntKb";K.hidden=true;K.setAttribute("role","toolbar");K.setAttribute("aria-label","Công cụ soạn chữ");
 const b=(a,l,cls,inner)=>`<button type="button" class="kb ${cls||""}" ${a} aria-label="${l}" title="${l}">${inner}</button>`;
 K.innerHTML=`<div id="ntKbp" hidden></div><div class="ntkbs">`+
  b('data-t="undo"',"Hoàn tác (như Ctrl+Z)","ur",ic(I.undo))+b('data-t="redo"',"Làm lại (như Ctrl+Y)","ur",ic(I.redo))+`<span class="ksep"></span>`+
  b('data-p="ins"',"Chèn văn bản, bảng","ins bk",ic(I.plus))+`<span class="ksep ins bk"></span>`+
  b('data-p="aa"',"Cỡ chữ","tx","Aa")+b('data-t="b"',"In đậm (giữ để chọn Nhạt, Đậm...)","tx","<b>B</b>")+b('data-t="i"',"In nghiêng","tx","<i>I</i>")+b('data-t="u"',"Gạch chân","tx","<u>U</u>")+b('data-t="s"',"Gạch ngang","tx","<s>S</s>")+
  b('data-p="col"',"Màu chữ","tx",'<span class="ka">A</span><i id="ntKbBar"></i>')+
  b('data-p="al"',"Căn lề","tx bk",`<span id="kbAl" class="ki">${ic(I.al_left)}</span><span class="kcv">▾</span>`)+
  b('data-p="ls"',"Danh sách (ẩn bàn phím để chọn)","tx bk",`<span class="ki">${ic(I.list)}</span><span class="kcv">▾</span>`)+
  b('data-t="ckb"',"Chèn ô checkbox","tx bk",ic(I.box))+
  b('data-t="rm"',"Xóa định dạng","tx",'<span class="kx">T<sub>x</sub></span>')+
  `<span class="ksep tbo"></span>`+TB.map(x=>b(`data-a="${x[0]}"`,x[1],"tbo",ic(I[x[0]]))).join("")+
  `<span class="ksep bk"></span>`+b('data-t="out"',"Thụt ra","tx bk",ic(I.out))+b('data-t="ind"',"Thụt vào","tx bk",ic(I.ind))+`</div>`;
 document.body.appendChild(K);
 K.addEventListener("pointerdown",e=>{const x=e.target.closest("button");if(!x)return;e.preventDefault();
  if(x.dataset.t==="b"){lpDone=false;clearTimeout(lpT);lpT=setTimeout(()=>{lpDone=true;setPanel("wt")},450)}});
 ["pointerup","pointercancel"].forEach(t=>K.addEventListener(t,()=>clearTimeout(lpT)));
 K.addEventListener("mousedown",e=>{if(e.target.closest("button"))e.preventDefault()});
 K.addEventListener("click",onClick)}
function setPanel(n){const p=document.getElementById("ntKbp");panel=panel===n?"":n;keep=panel==="ls";
 K.querySelectorAll(".kb[data-p]").forEach(x=>x.classList.toggle("on",x.dataset.p===panel));
 if(!panel){p.hidden=true;p.innerHTML="";p.className="";return}
 let h="";p.className="";
 if(panel==="ins")h=`<div class="kbt">Chèn</div><div class="kbg"><button type="button" data-ins="rich">${ic(I.txt)}<span>Văn bản</span></button><button type="button" data-ins="tbl">${ic(I.tbl)}<span>Bảng</span></button><button type="button" data-ins="chk">${ic(I.chk)}<span>Bảng check</span></button></div>`;
 else if(panel==="aa")h=`<div class="kbr"><button type="button" data-sz="-1" aria-label="Giảm cỡ chữ">−</button><b id="ntSzv">${rtCurSize()}</b><button type="button" data-sz="1" aria-label="Tăng cỡ chữ">+</button></div>`;
 else if(panel==="wt")h=`<div class="kbt">Độ đậm nhạt</div><div class="kbr">${[[300,"Nhạt"],[400,"Thường"],[500,"Vừa"],[600,"Dày"],[800,"Đậm"]].map(w=>`<button type="button" class="kbw" data-w="${w[0]}">${w[1]}</button>`).join("")}</div>`;
 else if(panel==="col")h=`<div class="kbr">${RC.map(c=>`<button type="button" class="kbc" data-c="${c}" style="background:${c}" aria-label="Màu ${c}"></button>`).join("")}</div>`;
 else if(panel==="al")h=`<div class="kbr">${["left","center","right","justify"].map(a=>`<button type="button" class="kbal" data-al="${a}" aria-label="Căn ${{left:"trái",center:"giữa",right:"phải",justify:"đều"}[a]}">${ic(I["al_"+a])}</button>`).join("")}</div>`; else if(panel==="ls"){p.className="sheet";h=`<div class="kbt">Danh sách</div>`+LISTS.map(x=>`<button type="button" class="kbl" data-l="${x[0]}">${ic(I["l_"+x[0]])}<span>${x[1]}</span><em>${x[2]}</em></button>`).join("");
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}   /* ẩn bàn phím để thấy đủ các loại danh sách */
 p.innerHTML=h;p.hidden=false}
function onClick(e){const b=e.target.closest("button");if(!b)return;const ed=rtE&&rtE.isConnected?rtE:null,hb=b.dataset.t==="undo"||b.dataset.t==="redo";
 if(ed&&!hb)snap(ed,true);act(e,b);if(ed&&!hb)setTimeout(()=>snap(ed,true),60)}
function act(e,b){if(b.dataset.t==="undo"){hist(-1);return}if(b.dataset.t==="redo"){hist(1);return}
 if(b.dataset.p){setPanel(b.dataset.p);return}
 if(b.dataset.ins){R.onIns(b.dataset.ins);setPanel("");return}
 if(b.dataset.sz){rtSz(+b.dataset.sz);return}
 if(b.dataset.w){const w=+b.dataset.w;if(w>=700)rtStyle("fontWeight","800");else rtWt(w);setPanel("");return}
 if(b.dataset.c){fmtC("foreColor",b.dataset.c);const bar=document.getElementById("ntKbBar");if(bar)bar.style.background=b.dataset.c;setPanel("");return}
 if(b.dataset.al){align(b.dataset.al);document.getElementById("kbAl").innerHTML=ic(I["al_"+b.dataset.al]);setPanel("");return}
 if(b.dataset.l){const t=b.dataset.l;setPanel("");list(t);return}
 if(b.dataset.a){R.onTbl(b.dataset.a);return}
 const t=b.dataset.t;
 if(t==="b"){if(lpDone){lpDone=false;return}rtBold()}else if(t==="i")fmtC("italic");else if(t==="u")fmtC("underline");else if(t==="s")fmtC("strikeThrough");
 else if(t==="rm")fmtC("removeFormat");else if(t==="ckb")checkbox();else if(t==="ind")indent(1);else if(t==="out")indent(-1);
 setTimeout(sync,30)}
function sync(){if(!K||K.hidden)return;const on=(t,v)=>{const x=K.querySelector('[data-t="'+t+'"]');if(x)x.classList.toggle("on",!!v)};
 try{on("b",rtR&&rtW(rtR)>=700);on("i",document.queryCommandState("italic"));on("u",document.queryCommandState("underline"));on("s",document.queryCommandState("strikeThrough"))}catch(e){}
 const z=document.getElementById("ntSzv");if(z)z.textContent=rtCurSize()}
function pos(){if(!K)return;const vv=window.visualViewport;K.style.bottom=(vv?Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop)):0)+"px"}
/* loại ô đang gõ: rich (nhiều dòng, đủ nút) · line (tiêu đề một dòng: chỉ nút chữ) · plain (ô chữ thường: chỉ hoàn tác/làm lại) */
function modeOf(a){if(!a||!a.closest)return"";if(a.closest(".rte")&&a.closest("[data-line]"))return"line";if(a.closest(".rte")||a.closest(".ntbw.ed"))return"rich";
 if(a.matches&&a.matches("textarea,input:not([type]),input[type=text]")&&a.closest(".addbox,.tk.edit,#scmb,.ntform,.scpn"))return"plain";return""}
function update(now){if(!K)return;const a=document.activeElement,mode=modeOf(a),rte=mode==="rich",show=!!mode||keep;clearTimeout(hideT);K.classList.toggle("plainm",mode==="plain");K.classList.toggle("linem",mode==="line");
 if(!show&&!now){hideT=setTimeout(()=>update(true),350);return}   /* ẩn trễ: nút Lưu/Hủy không bị trượt khỏi tay bấm */
 K.hidden=!show;document.documentElement.classList.toggle("ntkb",show);if(!show&&panel&&!keep)setPanel(panel);
 const inTbl=!!(rte&&a.closest&&R.ctx.tbl(a)),inIns=!!(rte&&R.ctx.ins(a));K.classList.toggle("intbl",inTbl);K.classList.toggle("canins",inIns);pos();if(show)sync()}
R.update=update;R.init=init;R.panel=setPanel;
document.addEventListener("focusin",()=>update());
document.addEventListener("focusout",()=>setTimeout(update,0));
document.addEventListener("selectionchange",()=>{if(K&&!K.hidden)sync()});
if(window.visualViewport)["resize","scroll"].forEach(t=>visualViewport.addEventListener(t,pos));
/* bấm ra ngoài khi đang mở bảng danh sách: đóng và quay lại soạn */
document.addEventListener("pointerdown",e=>{if(panel==="ls"&&!e.target.closest("#ntKb")){setPanel("");if(rtE)rtE.focus()}});
/* ---------- đường kẻ: gõ từ 6 dấu "-" rồi Enter; chọn đường kẻ rồi bấm Xóa ---------- */
function tgEnter(e,ed,s){let l=s.anchorNode&&(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentNode);
 while(l&&l!==ed&&!(l.classList&&(l.classList.contains("tgh")||(l.parentNode&&l.parentNode.classList&&l.parentNode.classList.contains("tgb")))))l=l.parentNode;
 if(!l||l===ed)return false;const tg=l.closest(".tg"),head=l.classList.contains("tgh"),body=tg.querySelector(":scope>.tgb");e.preventDefault();
 const empty=!l.textContent.replace(/[\u200b\s]/g,"")&&!l.querySelector(".ckb,hr");
 const caretIn=el=>{const r=document.createRange();r.setStart(el,0);r.collapse(true);s.removeAllRanges();s.addRange(r)};
 if(!head&&empty){l.remove();const nd=document.createElement("div");nd.innerHTML="<br>";tg.after(nd);caretIn(nd);return true}   /* Enter lần 2: thoát khỏi danh sách */
 const r=document.createRange();r.setStart(s.anchorNode,s.anchorOffset);r.setEnd(l,l.childNodes.length);const nd=document.createElement("div");nd.appendChild(r.extractContents());
 if(!nd.firstChild||!nd.textContent&&!nd.querySelector("*"))nd.innerHTML="<br>";if(!l.firstChild)l.innerHTML="<br>";
 if(head){tg.classList.remove("closed");body.insertBefore(nd,body.firstChild)}else l.after(nd);caretIn(nd);return true}
document.addEventListener("keydown",e=>{const ed=e.target.closest&&e.target.closest(".rte");if(!ed||ed.hasAttribute("data-line"))return;const s=getSelection();
 if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&s.rangeCount&&s.isCollapsed&&tgEnter(e,ed,s))return;
 if((e.key==="Backspace"||e.key==="Delete")&&hrSel){e.preventDefault();hrSel.remove();hrSel=null;return}
 if(e.key==="Backspace"&&s.rangeCount&&s.isCollapsed&&s.anchorOffset===0){const b=blk(s.anchorNode,ed)||(s.anchorNode.nodeType===3&&s.anchorNode.parentNode===ed?s.anchorNode:null),pv=b&&b.previousElementSibling;if(pv&&pv.tagName==="HR"){e.preventDefault();pv.remove();return}}
 if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&s.rangeCount&&s.isCollapsed){const n=s.anchorNode;let b=blk(n,ed),t;
  if(b&&b.tagName==="LI")return;
  if(b)t=b.textContent;else if(n.nodeType===3&&n.parentNode===ed)t=n.nodeValue;else return;
  if(/^\s*-{6,}\s*$/.test(t)){e.preventDefault();const hr=document.createElement("hr");hr.contentEditable="false";const nd=document.createElement("div");nd.innerHTML="<br>";
   (b||n).replaceWith(hr);hr.after(nd);const r=document.createRange();r.setStart(nd,0);r.collapse(true);s.removeAllRanges();s.addRange(r)}}});
document.addEventListener("input",e=>{const ed=e.target.closest&&e.target.closest(".rte");if(!ed)return;if(hrSel){hrSel.classList.remove("hsel");hrSel=null}
 if(e.inputType==="insertParagraph"){const s=getSelection(),li=s.rangeCount&&blk(s.anchorNode,ed,"LI");if(li&&li.parentNode.classList.contains("td"))delete li.dataset.ck;if(li)delete li.dataset.al}});
/* ---------- bấm vào ô check / caret thu gọn / đường kẻ (cả khi soạn lẫn khi xem) ---------- */
document.addEventListener("click",e=>{const t=e.target;if(!t.closest)return;
 const hr=t.closest(".rte hr");if(hr){if(hrSel)hrSel.classList.remove("hsel");hrSel=hr;hr.classList.add("hsel");hr.closest(".rte").focus();return}
 if(hrSel&&!t.closest("hr")){hrSel.classList.remove("hsel");hrSel=null}
 const gh=t.classList&&t.classList.contains("tgh")?t:null;if(gh&&e.offsetX<26){e.preventDefault();gh.parentNode.classList.toggle("closed");return}
 let el=t.closest(".ckb");
 if(!el){const li=t.tagName==="LI"?t:null;if(li&&li.parentNode.matches&&li.offsetParent!==null){const x=e.offsetX;
   if(li.parentNode.matches("ul.td")&&x<30&&x>=-4)el=li;
   else if(li.parentNode.matches("ul.tg")&&x<26&&x>=-4){li.classList.toggle("closed");return}}}
 if(!el)return;e.preventDefault();
 const v=el.dataset.ck==="1"?0:1;if(v)el.dataset.ck="1";else delete el.dataset.ck;
 if(t.closest(".rte"))return;
 const own=el.closest("[data-own]");if(!own)return;const all=[...own.querySelectorAll(".ckb,ul.td>li")],idx=all.indexOf(el),a=own.dataset.own.split("|"),f=R.persist[a[0]];if(f&&idx>=0)f(a,idx,v)});
})();
