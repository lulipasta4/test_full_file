const KEY="film-multi-v1";
const PALETTE=["#5E8A5A","#C5953E","#8D5C2F","#7E7639","#5B7C8D","#8A5A7A","#6F8F72","#B07A3A","#5E3721","#7A8794"];
const NI=30,pad=n=>String(n).padStart(2,"0"),ICONS=Array.from({length:NI},(_,i)=>pad(i+1));
const STAGES=["Dựng","Chỉnh màu","Âm thanh","Đồ họa / VFX","Sửa theo góp ý","Xuất và giao"];
const KO=["jong","mix","gmix","dir","ott","nap","check"];
const MS={jong:"종편",mix:"믹싱",gmix:"가믹싱",dir:"감독 컨펌",ott:"OTT 컨펌",nap:"납품 (마감일)",check:"체크"},TL={jong:"종",mix:"믹",gmix:"가",dir:"감",ott:"OTT",nap:"납",check:"체"};
const PAL=["#4C7254","#E79897","#A76E7D","#768E78","#7DA8BF","#AB8424","#2A7387","#6E5982","#632223","#211D2B","#B7D4E6","#1A2F61"];
const WALL={1:["01-1.jpg","01-2.jpg"],2:["02-1.gif","02-2.jpg"],3:["03-1.gif","03-2.jpg"],4:["04-1.jpg","04-2.jpg"],5:["05-1.gif","05-2.jpg"],6:["06-1.jpg","06-2.jpg"],7:["07-1.jpg","07-2.jpg"],8:["08-1.jpg","08-2.jpg"],9:["09-1.gif","09-2.jpg"],10:["10-1.jpg","10-2.jpg"],11:["11-1.jpg","11-2.jpg","11-3.jpg"],12:["12-1.jpg","12-2.jpg"]};
const VW=["Chủ nhật","Thứ hai","Thứ ba","Thứ tư","Thứ năm","Thứ sáu","Thứ bảy"],VS=["T2","T3","T4","T5","T6","T7","CN"];
let S={projects:[{id:"p0",name:"Dự án 1"},{id:"p1",name:"Dự án 2"},{id:"p2",name:"Dự án 3"}],tasks:[],hide:[]};
try{const r=localStorage.getItem(KEY);
 if(r)S=Object.assign(S,JSON.parse(r));
 else{const o=localStorage.getItem("film-project-v1");if(o){const j=JSON.parse(o);
  S.tasks=(j.tasks||[]).map(t=>({id:t.id,pid:"p0",t:t.t,stage:t.phase,due:t.due||"",note:t.note||"",st:t.st}));
  if(j.title&&j.title!=="Tên phim của bạn")S.projects[0].name=j.title}}}catch(e){}
S.cfg=Object.assign({scheme:"auto",follow:"view",eod:true,eodT:"17:00",eodSn:30},S.cfg||{});
let mig=false;
S.projects.forEach(p=>{p.ms=(p.ms||[]).map(m=>({id:m.id,k:m.k==="shot"?"nap":m.k,d:m.d||"",t:m.t!==undefined?m.t:(m.n||""),n:m.t!==undefined?(m.n||""):"",st:m.st==="done"?"done":"doing",rec:m.rec||"",kr:m.kr||"",sub:m.sub||"extra",fb:m.fb||"",rm:m.rm||"",rmt:m.rmt||"",rmf:!!m.rmf,eodf:m.eodf||"",eodn:m.eodn||0}))});
(S.tasks||[]).forEach(t=>{const p=S.projects.find(x=>x.id===t.pid);if(p){p.ms.push({id:t.id,k:"check",d:t.due||"",t:t.t||"",n:t.note||"",st:t.st==="done"?"done":"doing",rec:"",kr:""});mig=true}});S.tasks=[];
window.AppHooks={projBar:[],projPage:[],save:[],live:null,hydrate:null,badges:null};  /* module gắn thêm nút / trang vào trang dự án */
const save=()=>{AppHooks.save.forEach(f=>{try{f()}catch(e){console.error(e)}});try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}snap()};   /* hook save: module (Note) chạy trước khi ghi để không cần ghi 2 lần */
/* IndexedDB nhỏ: chia sẻ dữ liệu với service worker (nhắc khi app đóng, nút Đã xong trên thông báo) */
const idb=(m,k,v)=>new Promise(res=>{try{const q=indexedDB.open("hauky",1);q.onupgradeneeded=()=>q.result.createObjectStore("kv");q.onerror=()=>res(null);
 q.onsuccess=()=>{const db=q.result,tx=db.transaction("kv",m==="get"?"readonly":"readwrite"),st=tx.objectStore("kv"),r=m==="get"?st.get(k):st.put(v,k);tx.oncomplete=()=>{db.close();res(m==="get"?r.result:true)};tx.onerror=()=>res(null)}}catch(e){res(null)}});
let snT=0;function snap(){clearTimeout(snT);snT=setTimeout(()=>{const t=ymd(new Date()),L=[];S.projects.forEach(p=>{if(p.st==="done")return;(p.ms||[]).forEach(m=>{if(m.st!=="done"&&m.d>=addDays(t,-1)&&m.d<=addDays(t,14))L.push({pid:p.id,id:m.id,k:m.k,d:m.d,t:plain(m.t),p:pname(p)})})});idb("set","snap",{eod:S.cfg.eod,eodT:S.cfg.eodT,sn:S.cfg.eodSn,items:L})},600)}
if(mig)save();
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
/* văn bản định dạng: giữ b, i, u, s, màu, cỡ chữ, độ đậm nhạt, căn lề, thụt lề, danh sách, đường kẻ, ô checkbox, xuống dòng */
function cleanNode(n){let o="";const nb=()=>!o||/(<br>|<\/div>|<\/ul>|<\/ol>|<hr>)$/.test(o);
 n.childNodes.forEach(c=>{
 if(c.nodeType===3){o+=esc(c.nodeValue.replace(/\u200b/g,""));return}if(c.nodeType!==1)return;
 const t=c.tagName;if(t==="BR"){o+="<br>";return}if(t==="HR"){o+="<hr>";return}
 if(t==="SPAN"&&c.dataset&&c.dataset.nid){o+=`<span class="nlk" data-nid="${esc(c.dataset.nid)}"${c.dataset.wait?' data-wait="1"':""}></span>`;return}   /* chip @note: chỉ lưu ID, chữ hiện theo note */
 if(t==="SPAN"&&c.classList.contains("ckb")){o+=`<span class="ckb"${c.dataset.ck==="1"?' data-ck="1"':""}></span>`;return}   /* ô checkbox dạng ký hiệu */
 const al=(c.dataset&&c.dataset.al)||(c.style&&c.style.textAlign)||"",A=["center","right","justify"].includes(al)?al:"",
  lv=Math.max(0,Math.min(6,+((c.dataset&&c.dataset.in)||0)||(c.style&&parseInt(c.style.marginLeft)>0?Math.round(parseInt(c.style.marginLeft)/40):0)));
 if(t==="DIV"&&c.classList.contains("tg")){o+=`<div class="tg${c.classList.contains("closed")?" closed":""}">${cleanNode(c)}</div>`;return}   /* danh sách thu gọn/mở rộng: dòng tiêu đề + các dòng nội dung */
 if(t==="DIV"&&c.classList.contains("tgh")){o+=`<div class="tgh"${A?` data-al="${A}"`:""}>${cleanNode(c)}</div>`;return}
 if(t==="DIV"&&c.classList.contains("tgb")){let b2="";c.childNodes.forEach(l=>{if(l.nodeType===1&&l.tagName==="DIV"){const a2=l.dataset.al||"";b2+=`<div${["center","right","justify"].includes(a2)?` data-al="${a2}"`:""}>${cleanNode(l)}</div>`}else{const w=document.createElement("div");w.appendChild(l.cloneNode(true));b2+=`<div>${cleanNode(w)}</div>`}});o+=`<div class="tgb">${b2}</div>`;return}
 if(t==="UL"||t==="OL"){const k=c.classList.contains("td")?"td":c.classList.contains("tg")?"tg":"",g=t.toLowerCase();o+=`<${g}${k?` class="${k}"`:""}>${cleanNode(c)}</${g}>`;return}
 if(t==="LI"){o+=`<li${c.dataset.ck==="1"?' data-ck="1"':""}${c.classList.contains("closed")?' class="closed"':""}${A?` data-al="${A}"`:""}>${cleanNode(c)}</li>`;return}
 let x=cleanNode(c);
 if(t==="DIV"||t==="P"||t==="BLOCKQUOTE"){if(A||lv){o+=`<div${A?` data-al="${A}"`:""}${lv?` data-in="${lv}"`:""}>${x}</div>`;return}o+=(nb()?"":"<br>")+x;return}
 const st=c.style||{},fw=st.fontWeight==="bold"||st.fontWeight==="bolder"?700:(/^\d+$/.test(st.fontWeight||"")?+st.fontWeight:0),
  b=t==="B"||t==="STRONG"||fw>=700,i=t==="I"||t==="EM"||st.fontStyle==="italic",td=String(st.textDecorationLine||st.textDecoration||""),
  u=t==="U"||td.includes("underline"),sk=t==="S"||t==="STRIKE"||t==="DEL"||td.includes("line-through"),
  k=st.color||(t==="FONT"&&c.getAttribute("color"))||"",fs=parseFloat(st.fontSize)||0,sy=[];
 if(/^(#[0-9a-f]{3,8}|rgba?\([\d\s,.]+\))$/i.test(k))sy.push("color:"+k);
 if(/px$/.test(st.fontSize||"")&&fs>=8&&fs<=60)sy.push("font-size:"+Math.round(fs*10)/10+"px");
 if(fw>0&&fw<700)sy.push("font-weight:"+[300,400,500,600].reduce((a,v)=>Math.abs(v-fw)<Math.abs(a-fw)?v:a));
 if(sy.length&&x)x=`<span style="${sy.join(";")}">${x}</span>`;
 if(u)x=`<u>${x}</u>`;if(sk)x=`<s>${x}</s>`;if(i)x=`<i>${x}</i>`;if(b)x=`<b>${x}</b>`;o+=x});return o}
const cleanHtml=h=>cleanNode(new DOMParser().parseFromString(h,"text/html").body).replace(/(<br>)+$/,"");
const getRich=id=>cleanNode($(id)).replace(/(<br>)+$/,"").replace(/^(<br>)+/,"");
if(S.fmt!==2){const toH=x=>esc(x||"").replace(/\n/g,"<br>");S.projects.forEach(p=>(p.ms||[]).forEach(m=>{m.t=toH(m.t);m.n=toH(m.n)}));S.fmt=2;save()}
const col=pid=>{const i=S.projects.findIndex(p=>p.id===pid),p=S.projects[i]||{};return p.color||PALETTE[(p.ci??i)%PALETTE.length]};
const ico=p=>{if(p.icon)return p.icon;const i=Math.max(0,S.projects.findIndex(x=>x.id===p.id));return pad((i*7)%NI+1)};
const isImg=v=>/^\d\d$/.test(v);
const icoH=v=>isImg(v)?`<img src="icons/${v}.jpg" alt="">`:v;
const dotH=(p,big)=>{const v=ico(p);return `<span class="dot${big?" big":""}${isImg(v)?" im":""}" style="--c:${col(p.id)}">${icoH(v)}</span>`};
const pname=p=>p.name.trim()||"Chưa đặt tên";
const fmt=i=>i?i.split("-").reverse().map((x,k)=>k===2?x.slice(2):x).join("/"):"";
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const addDays=(i,n)=>{const d=new Date(i+"T00:00");d.setDate(d.getDate()+n);return ymd(d)};
const fmtW=i=>VW[new Date(i+"T00:00").getDay()]+", "+fmt(i);
const act=()=>S.projects.filter(p=>p.st!=="done");
const shown=p=>p.st!=="done"&&!S.hide.includes(p.id);
const dn=i=>i.st==="done";
let cur=new Date();cur.setDate(1);let sel=ymd(new Date()),addOpen=false,curP=null,armed=null,shP=null,shArmed=false,pgOpen=false;

function showTab(t){document.querySelectorAll("nav button").forEach(x=>x.setAttribute("aria-selected",x.dataset.t===t));
 document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("on",p.id===t))}
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>showTab(b.dataset.t));

/* mục */
const LAB={jong:"종편",mix:"믹싱",gmix:"가믹싱",dir:"감독 컨펌",ott:"OTT 컨펌",check:"체크",nap:"납품"},SUBL={extra:"추가 컷",fb:"피드백 컷"};
let editId=null;
function itemsOf(p){return(p.ms||[]).map(m=>({id:m.id,k:m.k,d:m.d,t:m.t||"",note:m.n||"",st:m.st,rec:m.rec,kr:m.kr,sub:m.sub||"extra",fb:m.fb||"",rm:m.rm||"",rmt:m.rmt||"",rmf:m.rmf,red:m.k==="nap"&&!!m.kr&&m.kr===m.d&&m.st!=="done"}))}
const byDone=(a,b)=>dn(a)-dn(b);
const findM=(pid,id)=>S.projects.find(p=>p.id===pid).ms.find(x=>x.id===id);
/* chữ trong [ngoặc vuông] hiện thành chip (ví dụ shot code) */
function chipH(h){if(!h||h.indexOf("[")<0)return h||"";const d=document.createElement("div");d.innerHTML=h;const w=document.createTreeWalker(d,NodeFilter.SHOW_TEXT),L=[];while(w.nextNode())L.push(w.currentNode);
 let ci=0;L.forEach(n=>{const v=n.nodeValue;if(!/\[[^\[\]]{1,40}\]/.test(v))return;const f=document.createDocumentFragment();let i=0;
  v.replace(/\[([^\[\]]{1,40})\]/g,(m,a,k)=>{f.append(v.slice(i,k));const e=document.createElement("span");e.className="cp";e.dataset.ci=ci++;e.textContent=a.trim();f.append(e);i=k+m.length;return m});f.append(v.slice(i));n.replaceWith(f)});return d.innerHTML}
function row(it,pid,gd){
 if(editId===it.id)return editHTML(it,pid);
 const d=dn(it),nap=it.k==="nap",hasR=it.rm&&it.rmt,fb=it.sub==="fb",rc=fb?it.fb:it.rec,
  meta=(it.kr?`<span>한국 일정 ${fmt(it.kr)}</span>`:"")+(rc?`<span>${fb?"FB date":"입고"} ${fmt(rc)}</span>`:"");
 return `<div class="tk${d?" fin":""}${it.red?" red":""}" data-mid="${it.id}" style="--c:${col(pid)}"><div class="th">
 <button class="stb${d?" on":""}" aria-label="${d?"Done. Bấm để chuyển về Doing":"Doing. Bấm để chuyển sang Done"}" onclick="tog('${pid}','${it.id}')">${d?"✓":""}</button>
 <span class="bd k${it.red?" red":""}">${LAB[it.k]}</span>${nap?`<span class="bd s">${SUBL[it.sub]}</span>`:""}${AppHooks.badges?AppHooks.badges(it):""}
 ${hasR?`<span class="rmc">🔔 ${it.rmt} - ${fmt(it.rm)}</span>`:""}<div class="mn"><button class="mb" aria-label="Tùy chọn" onclick="openMenu(this,'${pid}','${it.id}')">⋮</button></div></div>
 <div class="tt" data-pid="${pid}" data-id="${it.id}" data-own="t|${pid}|${it.id}">${SCH.includes(it.k)?(esc(epLabel(plain(it.t)))||"—"):((AppHooks.live?AppHooks.live(chipH(it.t),it.id):chipH(it.t))||"—")}</div>`+
 (it.d&&it.d!==gd?`<div class="sd1">날짜 ${fmt(it.d)}</div>`:"")+
 (nap&&meta?`<hr class="dv"><div class="sd">${meta}</div>`:"")+
 (it.note?`<div class="nb"><div class="nl">Note</div><div class="nt" data-own="tn|${pid}|${it.id}">${it.note}</div><button class="more" hidden onclick="moreNote(this)">Xem thêm</button></div>`:"")+`</div>`}
/* menu ⋮ của thẻ: Sửa, Thêm vào lịch, Xóa (luôn hỏi xác nhận) */
let cpLast={t:0,k:""};
document.addEventListener("click",e=>{const c=e.target.closest&&e.target.closest(".cp"),tt=c&&c.closest(".tt");if(!tt||!tt.dataset.id)return;
 const k=tt.dataset.id+"#"+c.dataset.ci,now=Date.now();
 if(cpLast.k===k&&now-cpLast.t<420){cpLast={t:0,k:""};cpStrike(tt.dataset.pid,tt.dataset.id,+c.dataset.ci)}else cpLast={t:now,k}});
function cpStrike(pid,id,n){const m=findM(pid,id);if(!m)return;const doc=new DOMParser().parseFromString(m.t||"","text/html"),w=doc.createTreeWalker(doc.body,NodeFilter.SHOW_TEXT),L=[];
 while(w.nextNode())L.push(w.currentNode);let i=0;const re=/\[[^\[\]]{1,40}\]/g;
 for(const nd of L){const v=nd.nodeValue;re.lastIndex=0;let x;while((x=re.exec(v))){if(i++!==n)continue;
  const a=v.slice(0,x.index),b=x[0],c=v.slice(x.index+b.length),par=nd.parentNode;
  if(par.tagName==="S"&&par.textContent===b)par.replaceWith(doc.createTextNode(b));
  else{const s=doc.createElement("s");s.textContent=b;const f=doc.createDocumentFragment();if(a)f.append(a);f.append(s);if(c)f.append(c);nd.replaceWith(f)}
  m.t=cleanNode(doc.body).replace(/(<br>)+$/,"");save();render();return}}}
function openMenu(b,pid,id){closeMenu();const m=findM(pid,id),h=[`<button onclick="closeMenu();edit('${id}')">Sửa</button>`];
 if(m.rm&&m.rmt)h.push(`<button onclick="closeMenu();icsOne('${pid}','${id}')">Thêm vào lịch điện thoại</button>`);
 h.push(`<button class="mrd" onclick="closeMenu();askDel('${pid}','${id}')">Xóa</button>`);
 const d=document.createElement("div");d.id="mnu";d.className="mnu";d.innerHTML=h.join("");document.body.appendChild(d);
 const r=b.getBoundingClientRect(),w=d.offsetWidth;d.style.top=(r.bottom+scrollY+4)+"px";d.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right+scrollX-w))+"px"}
function closeMenu(){const d=$("mnu");if(d)d.remove()}
document.addEventListener("pointerdown",e=>{if(!e.target.closest(".mnu,.mb"))closeMenu()});addEventListener("scroll",closeMenu,{passive:true});
function askDel(pid,id){const m=findM(pid,id),t=plain(m.t);if(confirm("Xóa mục này?\n"+LAB[m.k]+(t?" · "+t.slice(0,60):"")))del(pid,id)}
function moreNote(b){const n=b.parentNode;n.classList.toggle("open");b.textContent=n.classList.contains("open")?"Thu gọn":"Xem thêm"}
function fitNotes(){document.querySelectorAll(".nb").forEach(n=>{const t=n.querySelector(".nt"),b=n.querySelector(".more");b.hidden=!(n.classList.contains("open")||t.scrollHeight>t.clientHeight+2)})}
addEventListener("load",fitNotes);addEventListener("resize",fitNotes);

/* nhắc giờ */
const rmH=(px,it)=>`<div class="rw rm"><span class="ri">🔔 Nhắc</span>${dp(px+"M",it.rm)}<input type="time" id="${px}MT" value="${it.rmt||""}" aria-label="Giờ nhắc"><button type="button" class="ghost x" aria-label="Bỏ nhắc" onclick="dpPut('${px}M','');$('${px}MT').value=''">✕</button></div>`;
function rmRead(px,d){const t=$(px+"MT").value;let r=gv(px+"M");if(!t)r="";else if(!r)r=d;if(t&&"Notification"in window&&Notification.permission==="default")Notification.requestPermission();return{rm:r,rmt:t}}
const plain=h=>new DOMParser().parseFromString((h||"").replace(/<br\s*\/?>|<\/(li|div|p)>|<hr\s*\/?>/gi," "),"text/html").body.textContent.replace(/\s+/g," ").trim();
function notify(x){if(!("Notification"in window)||Notification.permission!=="granted")return;const o={body:plain(x.m.t)||LAB[x.m.k],tag:x.m.id,icon:"icon-192.png"},ti="🔔 "+LAB[x.m.k]+" · "+pname(x.p);
 if(navigator.serviceWorker)navigator.serviceWorker.ready.then(r=>r.showNotification(ti,o)).catch(()=>new Notification(ti,o));else new Notification(ti,o)}
let dueL=[];
function checkRem(){const now=Date.now(),n=[];S.projects.forEach(p=>(p.ms||[]).forEach(m=>{if(!m.rm||!m.rmt||m.rmf||m.st==="done")return;if(new Date(m.rm+"T"+m.rmt).getTime()<=now){m.rmf=true;n.push({p,m})}}));
 if(n.length){save();n.forEach(notify);dueL=dueL.concat(n);renderDue();render()}}
function renderDue(){const b=$("dueBar");b.hidden=!dueL.length;b.innerHTML=dueL.map(x=>`<div><span>🔔 <b>${esc(pname(x.p))}</b> · ${LAB[x.m.k]}: ${esc(plain(x.m.t))}</span></div>`).join("")+(dueL.length?`<div><span></span><button onclick="dueL=[];renderDue()">Đã xem</button></div>`:"")}
setInterval(checkRem,20000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkRem()});
function icsOne(pid,id){const p=S.projects.find(x=>x.id===pid),m=findM(pid,id),z=x=>x.replace(/\\/g,"\\\\").replace(/([,;])/g,"\\$1").replace(/\n/g," "),
 st=m.rm.replace(/-/g,"")+"T"+m.rmt.replace(":","")+"00",e=new Date(m.rm+"T"+m.rmt+":00");e.setMinutes(e.getMinutes()+15);
 const en=ymd(e).replace(/-/g,"")+"T"+pad(e.getHours())+pad(e.getMinutes())+"00",ti=z(LAB[m.k]+" · "+pname(p)+(plain(m.t)?" · "+plain(m.t):""));
 const c=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//LichHauKy//VI","BEGIN:VEVENT","UID:"+m.id+"@lichhauky","DTSTAMP:"+new Date().toISOString().replace(/[-:]|\.\d+/g,""),"DTSTART:"+st,"DTEND:"+en,"SUMMARY:"+ti,"DESCRIPTION:"+z(plain(m.n)),"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+ti,"TRIGGER:PT0M","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n"),
 a=document.createElement("a");a.href=URL.createObjectURL(new Blob([c],{type:"text/calendar"}));a.download="nhac-"+m.rm+".ics";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}

/* chọn ngày dd/mm/yy tiếng Việt */
const gv=id=>$(id).dataset.v||"";
const dp=(id,v,after,px)=>`<button type="button" class="dp${v?"":" ph"}" id="${id}" data-v="${v||""}" data-after="${after||""}" data-px="${px||""}" onclick="dpOpen('${id}')">${v?fmt(v):"dd/mm/yy"}</button>`;
let dpId=null,dpM=null;
function dpPut(id,v){const b=$(id);if(!b)return;b.dataset.v=v||"";b.textContent=v?fmt(v):"dd/mm/yy";b.classList.toggle("ph",!v)}
function dpOpen(id){dpId=id;const v=gv(id),d=v?new Date(v+"T00:00"):new Date();dpM=new Date(d.getFullYear(),d.getMonth(),1);$("dpBg").hidden=false;dpRender()}
function dpClose(){$("dpBg").hidden=true;dpId=null}
function dpNav(n){dpM=new Date(dpM.getFullYear(),dpM.getMonth()+n,1);dpRender()}
function dpPick(v){const b=$(dpId),a=b.dataset.after,px=b.dataset.px;dpPut(dpId,v);dpClose();if(a&&window[a])window[a](px)}
function dpRender(){const y=dpM.getFullYear(),m=dpM.getMonth(),off=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate(),v=gv(dpId),t=ymd(new Date());
 let h=VS.map(d=>`<div class="dow">${d}</div>`).join("")+"<span></span>".repeat(off);
 for(let i=1;i<=n;i++){const iso=y+"-"+pad(m+1)+"-"+pad(i);h+=`<button type="button" class="dpd${iso===v?" on":""}${iso===t?" td":""}" onclick="dpPick('${iso}')">${i}</button>`}
 $("dpT").textContent="Tháng "+(m+1)+" năm "+y;$("dpG").innerHTML=h}

/* ô nhập có định dạng: in đậm, nghiêng, gạch chân, đổi màu */
const RC=["#D64545","#E08A1E","#2E9E5B","#2F7BD9","#9B59B6","#8A6D3B"],NP='tabindex="-1" onmousedown="event.preventDefault()"';
/* ô soạn có định dạng. Thanh chỉnh chữ là thanh nổi dùng chung (core/rtbar.js) */
const rtEd=h=>(h||"").replace(/<span class="ckb"/g,'<span class="ckb" contenteditable="false"');
const rt=(id,h,ph)=>`<div class="rt"><div class="rte" id="${id}" contenteditable="true" data-ph="${ph}">${rtEd(/T$/.test(id)&&AppHooks.hydrate?AppHooks.hydrate(h):h)}</div></div>`;
/* lưu vùng chọn trong ô nhập để các nút (kể cả ô số, ô chọn) áp dụng đúng chỗ */
let rtR=null,rtE=null;
document.addEventListener("selectionchange",()=>{const s=getSelection();if(!s.rangeCount)return;const n=s.anchorNode,e=n&&(n.nodeType===1?n:n.parentElement),ed=e&&e.closest&&e.closest(".rte");if(!ed)return;
 rtE=ed;rtR=s.getRangeAt(0).cloneRange();const tb=ed.parentNode.querySelector(".rtb"),cs=getComputedStyle(e),w=+cs.fontWeight||400;
 if(tb){tb.querySelector(".fsz").value=Math.round(parseFloat(cs.fontSize));tb.querySelector(".fwt").value=[300,400,500,600].reduce((a,v)=>Math.abs(v-w)<Math.abs(a-w)?v:a)}});   /* ô soạn không có thanh riêng (Note dùng thanh nổi trên bàn phím) thì bỏ qua */
function rtGo(fn){if(!rtE||!rtE.isConnected||!rtR)return;rtE.focus();const s=getSelection();s.removeAllRanges();s.addRange(rtR);fn(s.getRangeAt(0),s)}
function fmtC(c,v){rtGo(()=>{document.execCommand("styleWithCSS",false,true);document.execCommand(c,false,v||null)})}
function rtStyle(prop,val){rtGo((r,s)=>{const sp=document.createElement("span");sp.style[prop]=val;
 if(r.collapsed){sp.textContent="\u200b";r.insertNode(sp);const n=document.createRange();n.setStart(sp.firstChild,1);n.collapse(true);s.removeAllRanges();s.addRange(n);return}
 sp.appendChild(r.extractContents());
 sp.querySelectorAll("*").forEach(e=>{if(e.style&&e.style[prop])e.style[prop]="";if(prop==="fontWeight"&&/^(B|STRONG)$/.test(e.tagName)){while(e.firstChild)e.parentNode.insertBefore(e.firstChild,e);e.remove()}});
 r.insertNode(sp);const n=document.createRange();n.selectNodeContents(sp);s.removeAllRanges();s.addRange(n)})}
/* B: tự xử lý vì Chrome coi chữ từ độ đậm 600 là "đã đậm" (nội dung công việc mặc định 600) */
function rtW(r){const c=r.commonAncestorContainer;if(!r.collapsed){const w=document.createTreeWalker(c.nodeType===3?c.parentNode:c,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))if(r.intersectsNode(n)&&n.nodeValue.replace(/\u200b/g,"")!=="")return+getComputedStyle(n.parentElement).fontWeight||400}
 const n=r.startContainer;return+getComputedStyle(n.nodeType===1?n:n.parentElement).fontWeight||400}
function rtBold(){if(!rtE||!rtR)return;const w=rtW(rtR);rtStyle("fontWeight",w>=700?(/T$/.test(rtE.id)?"600":"400"):"800")}
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&String(e.key).toLowerCase()==="b"&&e.target.closest&&e.target.closest(".rte")){e.preventDefault();rtBold()}});
function rtCurSize(){if(!rtR)return 14;const n=rtR.startContainer,e=n.nodeType===1?n:n.parentElement;return Math.round(parseFloat(getComputedStyle(e).fontSize))||14}
function rtSz(d){if(!rtE)return;const f=rtE.parentNode.querySelector(".fsz"),v=(f&&+f.value)||rtCurSize();rtStyle("fontSize",Math.max(8,Math.min(48,v+d))+"px")}
function rtSzSet(v){v=Math.round(+v);if(v>=8&&v<=48)rtStyle("fontSize",v+"px")}
function rtWt(v){rtStyle("fontWeight",v)}
function rtPal(b){const p=b.closest(".rt").querySelector(".rtp");p.hidden=!p.hidden}
document.addEventListener("paste",e=>{if(e.target.closest&&e.target.closest(".rte")){e.preventDefault();document.execCommand("insertText",false,(e.clipboardData||window.clipboardData).getData("text/plain"))}});
document.addEventListener("input",e=>{const t=e.target;if(t.classList&&t.classList.contains("rte")&&(t.innerHTML==="<br>"))t.innerHTML=""});

/* các trường riêng của 납품 */
const kOpts=k=>KO.map(x=>`<option value="${x}"${k===x?" selected":""}>${LAB[x]}</option>`).join("");
const nxH=(px,it)=>`<div class="rw nx" id="${px}X" ${it.k==="nap"?"":"hidden"}><label class="fl">Loại<select id="${px}U" onchange="fk('${px}')"><option value="extra"${it.sub==="fb"?"":" selected"}>추가 컷</option><option value="fb"${it.sub==="fb"?" selected":""}>피드백 컷</option></select></label>
 <label class="fl" id="${px}Lr" ${it.sub==="fb"?"hidden":""}>입고 날짜${dp(px+"R",it.rec)}</label><label class="fl" id="${px}Lf" ${it.sub==="fb"?"":"hidden"}>FB date${dp(px+"F",it.fb)}</label><label class="fl">한국 일정${dp(px+"H",it.kr)}</label></div>`;
const tfH=(px,it)=>{const sc=SCH.includes(it.k);return `<div class="rw" id="${px}TW" ${sc?"hidden":""}>${rt(px+"T",sc?"":it.t,"Nội dung")}</div><div class="rw" id="${px}EW" ${sc?"":"hidden"}><input class="epi" id="${px}E" type="text" autocomplete="off" placeholder="Số tập (ví dụ: 1 hoặc EP01)" value="${sc?attr(epLabel(plain(it.t))):""}" aria-label="Số tập"></div>`};
function editHTML(it,pid){
 return `<div class="tk edit" style="--c:${col(pid)}"><div class="add"><div class="rw hd3"><select id="eK" aria-label="Loại" onchange="fk('e')">${kOpts(it.k)}</select>${dp("eD",it.d,"fd","e")}
 <select id="eS" aria-label="Trạng thái"><option value="doing"${it.st!=="done"?" selected":""}>Doing</option><option value="done"${it.st==="done"?" selected":""}>Done</option></select></div>
 ${tfH("e",it)}${nxH("e",it)}${rmH("e",it)}${rt("eN",it.note,"Note")}
 <div class="rw bt"><button class="ghost" onclick="edit(null)">Hủy</button><button class="btn" onclick="saveEdit('${pid}','${it.id}')">Lưu</button></div></div></div>`}
function edit(id){editId=id;render()}
function saveEdit(pid,id){const d=gv("eD");if(!d){$("eD").focus();return}const m=findM(pid,id);
 Object.assign(m,{k:$("eK").value,d,st:$("eS").value,t:tVal("e"),n:getRich("eN"),sub:$("eU").value,rec:gv("eR"),fb:gv("eF"),kr:gv("eH")});const R=rmRead("e",d);m.rmf=(m.rm===R.rm&&m.rmt===R.rmt)?m.rmf:false;m.rm=R.rm;m.rmt=R.rmt;editId=null;save();render()}
function tog(pid,id){const m=findM(pid,id);m.st=m.st==="done"?"doing":"done";save();render()}
function del(pid,id){const q=S.projects.find(x=>x.id===pid);q.ms=q.ms.filter(x=>x.id!==id);if(editId===id)editId=null;save();render()}

/* form thêm dùng chung */
function formHTML(px,wp,wd,cx){
 return `<div class="add"><div class="rw hd3"><select id="${px}K" aria-label="Loại" onchange="fk('${px}')">${kOpts("jong")}</select>`+
 (wp?`<select id="${px}P" aria-label="Dự án">${act().map(p=>`<option value="${p.id}">${esc(pname(p))}</option>`).join("")}</select>`:"")+
 (wd?dp(px+"D","","fd",px):"")+`</div>`+tfH(px,{k:"jong",t:""})+nxH(px,{k:"jong",sub:"extra"})+rmH(px,{})+rt(px+"N","","Note")+
 `<div class="rw bt">${cx?`<button class="ghost" onclick="${cx}">Hủy</button>`:""}<button class="btn" onclick="sub('${px}')">Thêm</button></div></div>`}
function fk(px){const sc=SCH.includes($(px+"K").value);$(px+"TW").hidden=sc;$(px+"EW").hidden=!sc;const nap=$(px+"K").value==="nap",fb=$(px+"U").value==="fb";$(px+"X").hidden=!nap;$(px+"Lr").hidden=fb;$(px+"Lf").hidden=!fb;fd(px)}
function fd(px){if($(px+"K").value!=="nap")return;const d=px==="q"?sel:gv(px+"D");if(d&&!gv(px+"H"))dpPut(px+"H",addDays(d,2))}
function sub(px){const k=$(px+"K").value,pid=px==="q"?$("qP").value:curP,d=px==="q"?sel:gv(px+"D"),nap=k==="nap";
 if(!pid)return;if(!d){$(px+"D").focus();return}
 S.projects.find(x=>x.id===pid).ms.push({id:uid(),k,d,t:tVal(px),n:getRich(px+"N"),st:"doing",sub:$(px+"U").value,rec:nap?gv(px+"R"):"",fb:nap?gv(px+"F"):"",kr:nap?gv(px+"H"):"",...rmRead(px,d),rmf:false});
 addOpen=false;pgOpen=false;save();render()}

/* dự án */
function setP(id,k,v){S.projects.find(p=>p.id===id)[k]=v;save();render()}
function togP(id){S.hide=S.hide.includes(id)?S.hide.filter(x=>x!==id):[...S.hide,id];save();renderPJ();renderCal()}
function openP(id){curP=id;pgOpen=false;pjDone=false;renderCols();scrollTo(0,0)}
function openProject(id){curP=id;pgOpen=false;pjDone=false;showTab("tasks");renderCols();scrollTo(0,0)}
function goCal(iso){const d=new Date(iso+"T00:00");cur=new Date(d.getFullYear(),d.getMonth(),1);sel=iso;addOpen=false;calDone=false;showTab("calp");renderCal();$("detail").scrollIntoView({behavior:"smooth"})}
function addProject(){const used=act().map(p=>col(p.id));
 S.projects.push({id:uid(),name:"Dự án mới",st:"active",color:PALETTE.find(c=>!used.includes(c))||PALETTE[S.projects.length%PALETTE.length],icon:pad(Math.floor(Math.random()*NI)+1),ms:[]});save();render()}
function delProj(id){if(armed!==id){armed=id;renderArch();return}
 S.tasks=S.tasks.filter(t=>t.pid!==id);S.notes=(S.notes||[]).filter(n=>n.pid!==id);S.projects=S.projects.filter(p=>p.id!==id);armed=null;save();render()}

/* sheet sửa dự án (bấm giữ) */
function openSheet(id){shP=id;shArmed=false;$("sheet").hidden=false;fillSheet();$("shName").value=S.projects.find(p=>p.id===id).name}
function fillSheet(){const p=S.projects.find(x=>x.id===shP);if(!p)return;
 $("shCol").innerHTML=PALETTE.map(c=>`<button class="sw" style="background:${c}" aria-label="Chọn màu ${c}" aria-pressed="${col(p.id)===c}" onclick="shSet('color','${c}')"></button>`).join("");
 $("shIco").innerHTML=ICONS.map(e=>`<button class="sw ic" aria-label="Chọn biểu tượng ${e}" aria-pressed="${ico(p)===e}" onclick="shSet('icon','${e}')">${icoH(e)}</button>`).join("");
 $("shDel").textContent=shArmed?"Bấm lần nữa để xóa hẳn":"Xóa dự án"}
function shSet(k,v){const p=S.projects.find(x=>x.id===shP);p[k]=v;save();fillSheet();renderPJ();renderCal()}
function shRename(v){const p=S.projects.find(x=>x.id===shP);if(!p)return;p.name=v;save();renderPJ();renderCal();renderCols()}
function closeSheet(){$("sheet").hidden=true;shP=null;render()}
function shArchive(){const p=S.projects.find(x=>x.id===shP);if(p)p.st="done";save();closeSheet()}
function shDelete(){if(!shArmed){shArmed=true;fillSheet();return}
 S.tasks=S.tasks.filter(t=>t.pid!==shP);S.projects=S.projects.filter(p=>p.id!==shP);save();closeSheet()}
addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(!$("dpBg").hidden)dpClose();else if(!$("setBg").hidden)$("setBg").hidden=true;else if(!$("sheet").hidden)closeSheet()});
let lpT=null,lpF=false,lpX=0,lpY=0;
document.addEventListener("pointerdown",e=>{const el=e.target.closest("[data-lp]");if(!el)return;lpF=false;lpX=e.clientX;lpY=e.clientY;clearTimeout(lpT);
 lpT=setTimeout(()=>{lpF=true;if(navigator.vibrate)navigator.vibrate(15);openSheet(el.dataset.lp)},550)});
document.addEventListener("pointermove",e=>{if(Math.abs(e.clientX-lpX)+Math.abs(e.clientY-lpY)>10)clearTimeout(lpT)});
["pointerup","pointercancel"].forEach(t=>document.addEventListener(t,()=>{clearTimeout(lpT);setTimeout(()=>{lpF=false},400)}));
document.addEventListener("scroll",()=>clearTimeout(lpT),true);
document.addEventListener("click",e=>{if(lpF){e.stopPropagation();e.preventDefault();lpF=false}},true);
document.addEventListener("contextmenu",e=>{if(e.target.closest("[data-lp]"))e.preventDefault()});

function renderPJ(){
 $("pjs").innerHTML=act().map(p=>{const its=itemsOf(p),d=its.filter(dn).length,red=its.some(i=>i.red);
  return `<button class="pj" data-lp="${p.id}" style="--c:${col(p.id)}" aria-pressed="${shown(p)}" onclick="togP('${p.id}')"><div class="ph">${dotH(p)}<b>${esc(pname(p))}</b></div><div class="bar"><i style="width:${its.length?d/its.length*100:0}%"></i></div><small>${d}/${its.length} mục xong</small>${red?'<small style="color:var(--red);font-weight:700">일정 동일</small>':""}</button>`}).join("")}

function renderCols(){
 if(curP&&!act().some(p=>p.id===curP))curP=null;
 $("cols").hidden=!!curP;$("addp").hidden=!!curP;$("proj").hidden=!curP;
 if(curP){renderProj();return}
 $("cols").innerHTML=act().map(p=>{const its=itemsOf(p),w=its.filter(i=>!dn(i)).length,red=its.some(i=>i.red);
  return `<div class="pc" data-lp="${p.id}" style="--c:${col(p.id)}"><div class="ph">${dotH(p,1)}<h3>${esc(pname(p))}</h3><button class="ghost" aria-label="Sửa dự án" onclick="openSheet('${p.id}')">✎</button></div><div class="f"><span class="tag">${w} Doing</span><span class="tag">${its.length-w} Done</span>${red?'<span class="tag red">일정 동일</span>':""}</div><button class="btn" onclick="openProject('${p.id}')">Xem thêm</button></div>`}).join("")||'<div class="empty">Chưa có dự án đang làm.</div>'}

/* Theo dự án: bảng lịch tham khảo + danh sách việc cần làm */
const epM=t=>/^(?:ep\.?\s*)?0*(\d+)$/i.exec((t||"").trim());
const epLabel=t=>{const m=epM(t);return m?"EP"+m[1].padStart(2,"0"):(t||"").trim()},epKey=t=>{const m=epM(t);return m?"ep"+(+m[1]):(t||"").trim().toLowerCase()};
const attr=x=>esc(x).replace(/"/g,"&quot;");
const tVal=px=>SCH.includes($(px+"K").value)?esc(($(px+"E").value||"").trim()):getRich(px+"T");
const KW=["일","월","화","수","목","금","토"],SCH=["gmix","mix","dir","ott","jong"];
let pjDone=false;
const fmtK=iso=>{const d=new Date(iso+"T00:00");return(d.getMonth()+1)+"/"+d.getDate()+"("+KW[d.getDay()]+")"};
function schedHTML(p,its){
 const L=its.filter(i=>SCH.includes(i.k));
 if(!L.length)return'<div class="empty">Chưa có lịch 종편, 믹싱, 가믹싱, 감독 컨펌 hay OTT 컨펌.</div>';
 const cols=SCH.filter(k=>L.some(i=>i.k===k)),M=new Map(),today=ymd(new Date());
 L.forEach(i=>{const key=epKey(plain(i.t));if(!M.has(key))M.set(key,{label:epLabel(plain(i.t)),min:"9999",by:{}});
  const r=M.get(key);if(i.d&&i.d<r.min)r.min=i.d;(r.by[i.k]=r.by[i.k]||[]).push(i)});
 const rows=[...M.values()].sort((a,b)=>a.min.localeCompare(b.min)||a.label.localeCompare(b.label,undefined,{numeric:true}));
 /* mỗi ô: ưu tiên lịch chưa Done gần nhất; nếu đã Done hết thì lấy lịch Done mới nhất (gạch ngang) */
 rows.forEach(r=>{r.c={};cols.forEach(k=>{const a=r.by[k];if(!a)return;
  const pen=a.filter(i=>!dn(i)).sort((x,y)=>(x.d===""?1:0)-(y.d===""?1:0)||x.d.localeCompare(y.d));
  r.c[k]=pen.length?pen[0]:a.slice().sort((x,y)=>y.d.localeCompare(x.d))[0]})});
 const same=(a,b)=>!!a&&!!b&&a.d!==""&&a.d===b.d&&dn(a)===dn(b),skip={};cols.forEach(k=>skip[k]=[]);
 let h=`<div class="sch"><table><thead><tr><th class="sn0">${esc(pname(p))}</th>${cols.map(k=>`<th>${LAB[k]}</th>`).join("")}</tr></thead><tbody>`;
 rows.forEach((r,ri)=>{h+=`<tr><th class="sn" scope="row">${esc(r.label)||"—"}</th>`;
  cols.forEach(k=>{if(skip[k][ri])return;const it=r.c[k];if(!it){h+='<td class="em">—</td>';return}
   let sp=1;while(rows[ri+sp]&&same(it,rows[ri+sp].c[k])){skip[k][ri+sp]=true;sp++}
   const od=!dn(it)&&it.d&&it.d<today;
   h+=`<td rowspan="${sp}" class="${dn(it)?"fin":""}${od?" ov":""}"><div class="sdt"><span class="dv2">${it.d?fmtK(it.d):"—"}</span>${it.d?`<button class="mo" aria-label="Mở ${LAB[k]} ngày ${fmt(it.d)} trên lịch" onclick="goCal('${it.d}')">Mở</button>`:""}</div>${plain(it.note)?`<div class="sn2">${esc(plain(it.note))}</div>`:""}</td>`});
  h+="</tr>"});
 return h+"</tbody></table></div>"}
function todoHTML(p,its){
 const L=its.filter(i=>i.k==="check"||i.k==="nap"),today=ymd(new Date());
 if(!L.length)return'<div class="empty">Chưa có việc 체크 hay 납품.</div>';
 const days=[...new Set(L.map(i=>i.d))],G=d=>L.filter(i=>i.d===d).sort(byDone),fin=d=>G(d).every(dn),
  A=days.filter(d=>!fin(d)).sort((a,b)=>(a===""?1:0)-(b===""?1:0)||a.localeCompare(b)),F=days.filter(fin).sort((a,b)=>b.localeCompare(a)),
  cb=d=>d?`<button class="ghost" onclick="goCal('${d}')">Xem trên lịch</button>`:"",
  tg=(d,w)=>!w||!d?"":d<today?'<span class="tag red">Quá hạn</span>':d===today?'<span class="tag">Hôm nay</span>':"",
  grp=(d,w)=>`<div class="grp"><h4>${d?fmtW(d):"Chưa có ngày"} ${tg(d,w)} ${cb(d)}</h4>${G(d).map(i=>row(i,p.id,d)).join("")}</div>`,
  nt=F.reduce((n,d)=>n+G(d).length,0);
 return (A.map(d=>grp(d,1)).join("")||'<div class="empty">Đã xong hết việc cần làm 🎉</div>')+
  (F.length?`<button class="dnb" aria-expanded="${pjDone}" onclick="togDone()"><span>Done · ${F.length} ngày, ${nt} task</span><i class="car${pjDone?" up":""}"></i></button>${pjDone?F.map(d=>grp(d,0)).join(""):""}`:"")}
function togDone(){pjDone=!pjDone;renderProj()}
function renderProj(){
 const p=S.projects.find(x=>x.id===curP),its=itemsOf(p),c=col(p.id);
 const bar=`<div class="pbar"><button class="ghost" onclick="openP(null)">‹ Danh sách dự án</button>${AppHooks.projBar.map(f=>f(p)).join("")}</div>`,pg=AppHooks.projPage.map(f=>f(p)).find(Boolean),
  head=`<div class="phead" style="--c:${c}">${dotH(p,1)}<input class="nm" value="${esc(p.name)}" aria-label="Tên dự án" oninput="setP2('${p.id}',this.value)"><button class="pmb" aria-label="Tùy chọn dự án" aria-haspopup="menu" onclick="pMenu(this,'${p.id}')">⋮</button></div>`;
 if(pg){$("proj").innerHTML=bar+head+pg.html;if(pg.after)pg.after();return}
 $("proj").innerHTML=bar+head+`
 <div class="addw">${pgOpen?`<div class="addbox">${formHTML("pg",false,true,"togPg()")}</div>`:`<button class="btn" onclick="togPg()">+ Thêm task</button>`}</div>
 <div class="detail"><h3>Lịch tham khảo</h3>${schedHTML(p,its)}</div>
 <div class="detail"><h3>Việc cần làm (체크 · 납품)</h3>${todoHTML(p,its)}</div>`;
 if(pgOpen)fk("pg")}
/* menu ⋮ của thanh tên dự án: sửa màu/avatar, lưu trữ */
function pMenu(b,id){closeMenu();const d=document.createElement("div");d.id="mnu";d.className="mnu";
 d.innerHTML=`<button onclick="closeMenu();openSheet('${id}')">Sửa màu, avatar</button><button onclick="closeMenu();setP('${id}','st','done')">Lưu trữ</button>`;
 document.body.appendChild(d);const r=b.getBoundingClientRect(),w=d.offsetWidth;d.style.top=(r.bottom+scrollY+4)+"px";d.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right+scrollX-w))+"px"}
function togPg(){pgOpen=!pgOpen;renderProj();if(pgOpen){const e=$("pgT");if(e)e.focus()}}
function setP2(id,v){S.projects.find(p=>p.id===id).name=v;save();renderPJ();renderCal()}

function renderArch(){const L=S.projects.filter(p=>p.st==="done");
 $("arch").innerHTML=L.map(p=>{const its=itemsOf(p);
  return `<div class="pc" style="--c:${col(p.id)}"><div class="ph">${dotH(p,1)}<h3>${esc(pname(p))}</h3></div><div class="f"><span class="tag">${its.filter(dn).length}/${its.length} mục xong</span></div><div class="acts"><button class="ghost ok" onclick="setP('${p.id}','st','active')">Khôi phục</button><button class="ghost" onclick="delProj('${p.id}')">${armed===p.id?"Bấm lần nữa để xóa hẳn":"Xóa"}</button></div></div>`}).join("")||'<div class="empty">Chưa có dự án nào trong lưu trữ.</div>'}

/* lịch tháng */
function dayData(iso){return S.projects.filter(shown).map(p=>({p,its:itemsOf(p).filter(i=>i.d===iso).sort(byDone)})).filter(g=>g.its.length)}
function calGo(n){cur.setMonth(cur.getMonth()+n);renderCal()}
function calToday(){const n=new Date();cur=new Date(n.getFullYear(),n.getMonth(),1);sel=ymd(n);renderCal()}
function calSel(i){sel=i;addOpen=false;calDone=false;renderCal()}
function togCalDone(){const o=document.querySelector("#detail .dnb");calDone=!(o&&o.getAttribute("aria-expanded")==="true");renderCal()}
function toggleAdd(){addOpen=!addOpen;renderCal();if(addOpen){const e=$("qT");if(e)e.focus()}}
function cellRow(g){const by={};KO.forEach(k=>by[k]=[]);g.its.forEach(i=>by[i.k].push(i));const c=col(g.p.id);
 const t=k=>{const a=by[k];if(!a.length)return"";return `<i class="t t-${k}${a.some(i=>i.red)?" red":""}${a.every(dn)?" fin":""}" style="--c:${c}">${TL[k]}</i>`};
 return `<div class="pr">${dotH(g.p)}${KO.map(t).join("")}</div>`}
let calDone=false;   /* phần Done trong chi tiết ngày: mặc định thu gọn */
function renderCal(){
 applyTheme();
 const y=cur.getFullYear(),m=cur.getMonth(),today=ymd(new Date()),off=(new Date(y,m,1).getDay()+6)%7;
 $("calTitle").textContent="Tháng "+(m+1)+" năm "+y;
 const start=new Date(y,m,1-off),weeks=Math.ceil((off+new Date(y,m+1,0).getDate())/7);
 let h=["T2","T3","T4","T5","T6","T7","CN"].map(d=>`<div class="dow">${d}</div>`).join("");
 for(let i=0;i<weeks*7;i++){const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),iso=ymd(d),g=dayData(iso);
  h+=`<button class="day${d.getMonth()!==m?" out":""}${iso===today?" today":""}${iso===sel?" sel":""}" onclick="calSel('${iso}')" aria-label="Ngày ${d.getDate()}/${d.getMonth()+1}"><span class="num">${d.getDate()}</span>${g.map(cellRow).join("")}</button>`}
 $("cal").innerHTML=h;
 const g=dayData(sel),A=g.map(x=>({p:x.p,its:x.its.filter(i=>!dn(i))})).filter(x=>x.its.length),D=g.map(x=>({p:x.p,its:x.its.filter(dn)})).filter(x=>x.its.length),nD=D.reduce((n,x)=>n+x.its.length,0),dOpen=calDone||(editId&&D.some(x=>x.its.some(i=>i.id===editId))),
  grp=x=>`<div class="grp"><h4>${dotH(x.p)}${esc(pname(x.p))}<button class="ghost" onclick="openProject('${x.p.id}')">Mở dự án ›</button></h4>${x.its.map(i=>row(i,x.p.id,sel)).join("")}</div>`;
 $("detail").innerHTML=`<div class="dayh"><h3>${fmtW(sel)}</h3><button class="${addOpen?"ghost":"btn"} dayadd" onclick="toggleAdd()">${addOpen?"Hủy":"+ Thêm task"}</button></div>`+
  (addOpen?`<div class="addbox">${formHTML("q",true,false,"toggleAdd()")}</div>`:"")+
  (A.map(grp).join("")||`<div class="empty">${nD?"Đã xong hết task của ngày này 🎉":"Ngày này chưa có công việc nào."}</div>`)+
  (nD?`<button class="dnb" aria-expanded="${dOpen}" onclick="togCalDone()"><span>Done · ${nD} task</span><i class="car${dOpen?" up":""}"></i></button>${dOpen?D.map(grp).join(""):""}`:"");
 if(addOpen)fk("q")}

Object.assign(window,{tog,del,edit,saveEdit,fk,fd,sub,setP,setP2,togP,openP,openProject,goCal,addProject,delProj,openSheet,shSet,shRename,closeSheet,shArchive,shDelete,calGo,calToday,calSel,toggleAdd,togCalDone,pMenu});
function render(){renderPJ();renderCols();renderCal();renderArch();fitNotes()}
/* giao diện theo tháng */
function hex2hsl(x){const r=parseInt(x.slice(1,3),16)/255,g=parseInt(x.slice(3,5),16)/255,b=parseInt(x.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0,s=0;if(d){s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,s,l]}
function hsl2hex(h,s,l){const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round((l-a*Math.max(-1,Math.min(k-3,9-k,1)))*255).toString(16).padStart(2,"0")};return"#"+f(0)+f(8)+f(4)}
const lum=x=>{const c=[1,3,5].map(i=>{const v=parseInt(x.slice(i,i+2),16)/255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const mq=matchMedia("(prefers-color-scheme: dark)");mq.addEventListener("change",()=>applyTheme());
const isDark=()=>S.cfg.scheme==="dark"||(S.cfg.scheme==="auto"&&mq.matches);
function applyTheme(){const mo=S.cfg.follow==="now"?new Date().getMonth():cur.getMonth(),A=PAL[mo],[h,s,l]=hex2hsl(A),dk=isDark(),st=Math.min(s,.4),H=(sa,li)=>hsl2hex(h,sa,li);let v;
 if(dk){const ac=H(Math.min(Math.max(s,.25),.7),Math.min(Math.max(l,.6),.76));v={bg:H(st*.8,.08),surface:H(st*.8,.125),soft:H(st*.75,.18),line:H(st*.7,.26),ink:H(.25,.94),muted:H(.18,.72),accent:ac,"accent-ink":ac,red:"#E27A66",sh:"0 1px 2px rgba(0,0,0,.35),0 8px 24px rgba(0,0,0,.3)"}}
 else v={bg:H(st,.95),surface:H(st,.985),soft:H(st,.9),line:H(st*.9,.8),ink:H(Math.min(s,.5),.14),muted:H(Math.min(s,.35),.38),accent:A,"accent-ink":H(Math.min(s,.8),Math.min(l,.34)),red:"#B8432F",sh:"0 1px 2px rgba(0,0,0,.07),0 8px 24px rgba(0,0,0,.08)"};
 const L=lum(v.accent);v["on-accent"]=1.05/(L+.05)>=(L+.05)/(lum("#1E1A12")+.05)?"#fff":"#1E1A12";
 const r=document.documentElement;for(const k in v)r.style.setProperty("--"+k,v[k]);r.dataset.theme=dk?"dark":"light";
 const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=v.bg}

/* cài đặt, sao lưu */
function openSet(){$("stScheme").value=S.cfg.scheme;$("stFollow").value=S.cfg.follow;$("stEod").value=S.cfg.eod?"1":"0";$("stEodT").value=S.cfg.eodT;$("stEodSn").value=S.cfg.eodSn||30;$("setBg").hidden=false}
function setCfg(k,v){S.cfg[k]=v;save();renderCal()}
function exportData(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:"application/json"}));a.download="lich-hau-ky-"+ymd(new Date())+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
function importData(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);if(!Array.isArray(j.projects))throw 0;
 if(!confirm("Thay toàn bộ dữ liệu hiện tại bằng file sao lưu này?"))return;
 j.projects.forEach(p=>(p.ms||[]).forEach(m=>{m.t=cleanHtml(m.t||"");m.n=cleanHtml(m.n||"")}));
 S=Object.assign({projects:[],hide:[],tasks:[]},j);S.cfg=Object.assign({scheme:"auto",follow:"view",eod:true,eodT:"17:00",eodSn:30},S.cfg||{});S.fmt=2;save();location.reload()}catch(e){alert("File sao lưu không hợp lệ.")}};r.readAsText(f);inp.value=""}

/* ===== NHẮC CUỐI NGÀY =====
   Đến giờ đã đặt (mặc định 17:00) mà mục của HÔM NAY chưa Done thì nhắc: popup trong app, hoặc thông báo hệ thống (có nút Đã xong / Dời)
   khi app đang ở nền. Mỗi mục chỉ nhắc 1 lần mỗi ngày (m.eodf). Mục tạo sau giờ nhắc của hôm nay thì không nhắc ngay. */
const findMs=(pid,id)=>{const p=S.projects.find(x=>x.id===pid);return p&&(p.ms||[]).find(x=>x.id===id)};
const created=id=>{const n=parseInt(String(id).slice(0,-4),36);return n>1.5e12&&n<4e12?n:0};
let eodQ=[];
function eodDue(){const now=new Date(),t=ymd(now),nm=now.getTime();if(!S.cfg.eod||!/^\d\d:\d\d$/.test(S.cfg.eodT||""))return[];const lim=new Date(t+"T"+S.cfg.eodT).getTime();if(nm<lim)return[];
 const r=[];S.projects.forEach(p=>{if(p.st==="done")return;(p.ms||[]).forEach(m=>{if(m.d!==t||m.st==="done")return;
  if(m.eodn){if(m.eodn<=nm)r.push({p,m});return}   /* đã bấm "Nhắc lại": đến giờ hẹn thì nhắc tiếp */
  if(m.eodf===t)return;const c=created(m.id);if(c&&c>lim)return;r.push({p,m})})});return r}
async function checkEod(){const n=eodDue();if(!n.length){eodShow();return}
 const t=ymd(new Date());n.forEach(x=>{x.m.eodf=t;x.m.eodn=0});save();eodQ=eodQ.concat(n.map(x=>({pid:x.p.id,id:x.m.id})));
 if(document.visibilityState!=="visible"){const sent=(await idb("get","sent"))||{};n.forEach(x=>{if(sent[x.m.id]!==t){sent[x.m.id]=t;eodNotify(x)}});await idb("set","sent",sent)}
 eodShow()}
function eodNotify(x){if(!("Notification"in window)||Notification.permission!=="granted")return;const tx=plain(x.m.t),ti="🚨 Còn task chưa hoàn thành",
 o={body:LAB[x.m.k]+" · "+pname(x.p)+(tx?" — "+tx:""),tag:"eod-"+x.m.id,icon:"icon-192.png",badge:"icon-192.png",requireInteraction:true,actions:[{action:"done",title:"Đã xong"},{action:"move",title:"Dời"},{action:"snooze",title:"Nhắc lại"}],data:{pid:x.p.id,id:x.m.id}};
 if(navigator.serviceWorker)navigator.serviceWorker.ready.then(r=>r.showNotification(ti,o)).catch(()=>{});else new Notification(ti,{body:o.body})}
function eodShow(){eodQ=eodQ.filter(q=>{const m=findMs(q.pid,q.id);return m&&m.st!=="done"});
 if(!eodQ.length||document.visibilityState!=="visible"){if(!eodQ.length)$("eodBg").hidden=true;return}
 $("eodL").innerHTML=eodQ.map(q=>{const p=S.projects.find(x=>x.id===q.pid),m=findMs(q.pid,q.id);
  return `<div class="eoi" style="--c:${col(q.pid)}"><div class="eot"><span class="bd k">${LAB[m.k]}</span><small>${esc(pname(p))}</small></div><div class="eoc">${esc(plain(m.t)||"—")}</div><div class="eob"><button class="btn" onclick="eodDone('${q.pid}','${q.id}')">Đã xong</button><button class="ghost" onclick="eodMove('${q.pid}','${q.id}')">Dời</button><button class="ghost" onclick="eodSnooze('${q.pid}','${q.id}')">Nhắc lại ${+S.cfg.eodSn||30}′</button></div></div>`}).join("");
 $("eodBg").hidden=false}
function eodDone(pid,id){const m=findMs(pid,id);if(m){m.st="done";save()}eodShow();render()}
function eodMove(pid,id){gotoEdit(pid,id)}
function eodSnooze(pid,id,ts,min){const m=findMs(pid,id);if(m){m.eodn=(ts||Date.now())+(+min||+S.cfg.eodSn||30)*60000;save()}eodQ=eodQ.filter(q=>q.id!==id);eodShow()}
function gotoEdit(pid,id){const m=findMs(pid,id),p=S.projects.find(x=>x.id===pid);if(!m||!p)return;eodQ=eodQ.filter(q=>q.id!==id);$("eodBg").hidden=true;editId=id;
 if(m.d&&shown(p))goCal(m.d);else openProject(pid);render();setTimeout(()=>{const e=document.querySelector(".tk.edit");if(e)e.scrollIntoView({block:"center",behavior:"smooth"})},80)}
async function eodDrain(){const q=(await idb("get","queue"))||[];if(!q.length)return;await idb("set","queue",[]);let ch=false;
 q.forEach(a=>{const m=findMs(a.pid,a.id);if(!m||m.st==="done")return;if(a.action==="done"){m.st="done";ch=true}else if(a.action==="snooze"){m.eodn=(a.ts||Date.now())+(+a.min||30)*60000;ch=true}});if(ch){save();render()}eodShow()}
function askPerm(){if("Notification"in window&&Notification.permission==="default")Notification.requestPermission()}
function setEod(k,v){S.cfg[k]=v;save();if(k==="eod"&&v)askPerm();eodPeriodic();checkEod()}
function testEod(){if(!("Notification"in window)){alert("Trình duyệt này không hỗ trợ thông báo.");return}
 const go=()=>{if(Notification.permission!=="granted"){alert("Chưa được cấp quyền thông báo. Hãy cho phép thông báo cho trang này trong cài đặt của Chrome.");return}
  eodNotify({p:{id:"__t",name:"Thử nghiệm"},m:{id:"__t",k:"check",t:"Đây là thông báo thử"}})};
 if(Notification.permission==="default")Notification.requestPermission().then(go);else go()}
async function eodPeriodic(){try{const r=await navigator.serviceWorker.ready;if(!r.periodicSync)return;if(!S.cfg.eod){await r.periodicSync.unregister("eod-check");return}
 const st=await navigator.permissions.query({name:"periodic-background-sync"});if(st.state==="granted")await r.periodicSync.register("eod-check",{minInterval:3600000})}catch(e){}}
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener("message",e=>{const d=e.data||{};if(d.type!=="eod")return;
 if(d.action==="done"){const m=findMs(d.pid,d.id);if(m&&m.st!=="done"){m.st="done";save();render()}eodShow()}else if(d.action==="snooze")eodSnooze(d.pid,d.id,d.ts,d.min);else gotoEdit(d.pid,d.id)});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)eodDrain().then(checkEod)});
document.addEventListener("click",()=>{if(S.cfg.eod)askPerm()},{once:true});

/* ảnh mở đầu: chia đều số ngày của tháng cho số ảnh (gif giữ nguyên để chuyển động) */
function wallFor(d){const L=WALL[d.getMonth()+1],n=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();return"wallpaper/"+L[Math.min(L.length-1,Math.floor((d.getDate()-1)*L.length/n))]}
let spT=[];
function showSplash(){const sp=$("splash"),q=new URLSearchParams(location.search).get("d"),d=q&&/^\d{4}-\d\d-\d\d$/.test(q)?new Date(q+"T00:00"):new Date(),mi=d.getMonth(),u=wallFor(d),[h,s,l]=hex2hsl(PAL[mi]);
 spT.forEach(clearTimeout);spT=[];sp.hidden=false;sp.classList.remove("out","has");sp.style.backgroundImage="";
 sp.style.setProperty("--sp1",PAL[mi]);sp.style.setProperty("--sp2",hsl2hex(h,s,l*.45));$("spMonth").textContent="Tháng "+(mi+1);
 let done=false,go=false;
 const close=()=>{if(done)return;done=true;spT.forEach(clearTimeout);sp.classList.add("out");setTimeout(()=>{sp.hidden=true},550)};
 const start=gif=>{if(go||done)return;go=true;spT.push(setTimeout(close,gif?5500:2800))};
 sp.onclick=close;
 const im=new Image();im.onload=()=>{if(done)return;sp.style.backgroundImage=`url("${u}")`;sp.classList.add("has");start(/\.gif$/i.test(u))};im.onerror=()=>start(false);im.src=u;
 spT.push(setTimeout(()=>start(false),7000))}
RtBar.init();RtBar.persist.t=(a,i,v)=>{const m=findMs(a[1],a[2]);if(m){m.t=RtBar.tog(m.t,i,v);save()}};RtBar.persist.tn=(a,i,v)=>{const m=findMs(a[1],a[2]);if(m){m.n=RtBar.tog(m.n,i,v);save()}};
render();
const QP=new URLSearchParams(location.search),eodGo=QP.get("eod")==="move"?{pid:QP.get("pid"),id:QP.get("id")}:null;
if(eodGo)$("splash").hidden=true;else showSplash();
checkRem();snap();
eodDrain().then(()=>{checkEod();if(eodGo){gotoEdit(eodGo.pid,eodGo.id);history.replaceState(null,"",location.pathname)}});
setInterval(checkEod,20000);
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(()=>eodPeriodic()).catch(()=>{}));
