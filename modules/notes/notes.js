/* =====================================================================
   MODULE: Note (id: notes)  — trang Note trong "Theo dự án"
   - Dữ liệu: S.notes (trong kho chung nên đi theo sao lưu).
     Note = {id,pid,nm:[{t:"chữ"}|{s:"shotId"}|{f:"chip chữ tự do"}],st,body,hid(=Done),c,m,shots:[shotId],hist:[{d,from,to,src}]}
   - shotId = "projectId|taskId|SHOTCODE" (lấy từ Counting qua window.SCAPI; status luôn đọc trực tiếp từ Counting, không lưu bản sao).
   - Quy ước: tên hàm/biến toàn cục của module này bắt đầu bằng "nt".
   ===================================================================== */
const NT=App.ns("notes",[]);
const NT_ST=["Đang làm","Đã OK","Sửa","Omit","Chờ gửi","Chờ check","Đã nhận","Gửi lại"];
const NT_CL={"Đang làm":"doing","Đã OK":"ok","Sửa":"fix","Omit":"omit","Chờ gửi":"wait","Chờ check":"chk","Đã nhận":"recv","Gửi lại":"resend"};
const ntS={pid:null,open:false,form:null,doneOpen:true};   /* form: {id|null, nm:[], st:"", bd:[khối nội dung]} (bản nháp, giữ khi vẽ lại) */
/* Quy tắc tự đồng bộ Note ⇄ Counting (sửa ở đây): */
const NT_RULES={allFinToOK:true,   /* mọi shot được tag đều fin  -> note tự thành "Đã OK" */
                finToWipFix:true}; /* có shot chuyển fin -> wip   -> note tự thành "Sửa" */
const ntR=()=>{render()};   /* vẽ lại toàn app (thẻ task cũng đổi theo trạng thái note) */
const ntNow=()=>new Date().toISOString();
const ntPn=id=>{const p=S.projects.find(x=>x.id===id);return p?pname(p):"(dự án đã xóa)"};
const ntShot=id=>window.SCAPI?SCAPI.shot(id):null;
const ntById=id=>NT.find(n=>n.id===id);
const ntNz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLowerCase();
const ntTitle=n=>(n.nm||[]).map(x=>x.f!==undefined?" "+x.f+" ":x.s?" "+(ntShot(x.s)?ntShot(x.s).code:"shot")+" ":x.t).join("").replace(/\s+/g," ").trim();
const ntShort=(n,l)=>{l=l||34;const t=ntTitle(n)||"(không tên)";return t.length>l?t.slice(0,l-1)+"…":t};

/* ---------- chip shot: luôn hiện dạng đầy đủ "Shot code – PIPELINE – status", status đọc live ---------- */
function ntChipH(sid,ed){const sh=ntShot(sid),a=ed?` contenteditable="false" data-sid="${esc(sid)}"`:"";
 if(!sh)return `<span class="ntc gone"${a}>shot đã xóa</span>`;
 return `<span class="ntc ${sh.lab==="fin"?"fin":sh.lab==="wip"?"wip":"oth"}"${a}><i></i>${esc(sh.code)} – ${esc(sh.pipe)} – ${esc(sh.lab)}</span>`}
/* chip chữ tự do: [chữ] không khớp shot nào vẫn đóng thành chip (không gắn shot, không đổi theo counting) */
const ntFreeH=(t,ed)=>`<span class="ntc free"${ed?` contenteditable="false" data-free="${esc(t)}"`:""}>${esc(t)}</span>`;
const ntNameH=(nm,ed)=>(nm||[]).map(x=>x.s?ntChipH(x.s,ed):x.f!==undefined?ntFreeH(x.f,ed):esc(x.t)).join("");
const ntShotsOf=nm=>[...new Set((nm||[]).filter(x=>x.s).map(x=>x.s))];
const ntNameTxt=nm=>(nm||[]).map(x=>x.f!==undefined?x.f:x.s?(ntShot(x.s)?ntShot(x.s).code+" "+ntShot(x.s).pipe+" "+ntShot(x.s).lab:""):x.t).join("");

/* ---------- gợi ý khi gõ "[" ---------- */
let ntQ=null,ntAi=0,ntList=[];
function ntSugs(q){if(!window.SCAPI)return[];const k=q.trim().toLowerCase();let L=Object.values(SCAPI.shots());
 const full=x=>(x.code+" – "+x.pipe+" – "+x.lab).toLowerCase();
 if(k)L=L.filter(x=>full(x).includes(k));
 return L.sort((a,b)=>((b.pid===ntS.pid)-(a.pid===ntS.pid))||(((b.code.toLowerCase().startsWith(k))-(a.code.toLowerCase().startsWith(k))))||a.code.localeCompare(b.code)||a.pipe.localeCompare(b.pipe))}
function ntShowSg(){const sg=document.getElementById("ntSg"),ed=document.getElementById("ntNm");if(!sg)return;
 if(!ntQ){sg.hidden=true;return}
 ntList=ntSugs(ntQ.q);ntAi=Math.min(ntAi,Math.max(0,ntList.length-1));
 sg.innerHTML=ntList.length?ntList.map((x,i)=>`<div class="ntsr${i===ntAi?" on":""}" role="option" data-i="${i}"><i class="d ${x.lab==="fin"?"fin":x.lab==="wip"?"wip":"oth"}"></i><span class="ntsx">${esc(x.code)} – ${esc(x.pipe)} – ${esc(x.lab)}</span>${x.pid!==ntS.pid?`<small>${esc(ntPn(x.pid))}</small>`:""}</div>`).join(""):`<div class="ntsn">Không có shot khớp (shot có sau khi nhập Shot code ở Counting).</div>`+(ntQ.q.trim()?`<div class="ntsr free" role="option" data-free="1"><i class="d oth"></i><span class="ntsx">Giữ “${esc(ntQ.q.trim())}” làm chip chữ</span><small>Enter hoặc ]</small></div>`:"");
 sg.hidden=false;sg.classList.remove("up");
 const r=ed.getBoundingClientRect(),vv=window.visualViewport,vh=vv?vv.height:innerHeight,top=vv?vv.offsetTop:0,h=sg.offsetHeight;
 if(vh-(r.bottom-top)<h+8&&r.top-top>h+8)sg.classList.add("up");
 const on=sg.querySelector(".on");if(on)on.scrollIntoView({block:"nearest"})}
function ntCheck(){const ed=document.getElementById("ntNm"),s=getSelection();ntQ=null;
 if(ed&&s.rangeCount&&s.anchorNode&&ed.contains(s.anchorNode)&&s.anchorNode.nodeType===3){const t=s.anchorNode.nodeValue.slice(0,s.anchorOffset),
  c=/\[([^\[\]]+)\]$/.exec(t);   /* vừa gõ "]" đóng ngoặc: khớp đúng 1 shot thì gắn shot, còn lại đóng thành chip chữ */
  if(c){const q=c[1].trim(),ex=Object.values(window.SCAPI?SCAPI.shots():{}).filter(x=>x.code.toLowerCase()===q.toLowerCase());
   ntQ={node:s.anchorNode,start:c.index,end:s.anchorOffset,q:c[1]};
   if(!q){ntQ=null}
   else if(ex.length>1){   /* mã có ở nhiều pipeline: bỏ "]" và giữ ô gợi ý để bạn chọn đúng pipeline */
    const nd=s.anchorNode,o=s.anchorOffset;nd.nodeValue=nd.nodeValue.slice(0,o-1)+nd.nodeValue.slice(o);const r=document.createRange();r.setStart(nd,o-1);r.collapse(true);s.removeAllRanges();s.addRange(r);
    ntQ={node:nd,start:c.index,end:o-1,q:c[1]};ntShowSg();return}
   else{if(ex.length===1)ntPick(ex[0].id);else ntFree(q);return}}
  const m=/\[([^\[\]]*)$/.exec(t);
  if(m)ntQ={node:s.anchorNode,start:m.index,end:s.anchorOffset,q:m[1]}}
 if(!ntQ)ntAi=0;ntShowSg()}
function ntPick(sid,free){if(!ntQ)return;const ed=document.getElementById("ntNm"),{node,start,end}=ntQ,r=document.createRange();
 r.setStart(node,start);r.setEnd(node,end);r.deleteContents();
 const w=document.createElement("span");w.innerHTML=free?ntFreeH(sid,true):ntChipH(sid,true);const chip=w.firstChild,sp=document.createTextNode("\u00a0");
 r.insertNode(sp);r.insertNode(chip);
 ntQ=null;ntShowSg();ed.focus();const n=document.createRange();n.setStartAfter(sp);n.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(n);ntDraft()}
function ntFree(q){q=q.trim();if(q)ntPick(q,true)}
function ntKey(e){const sg=document.getElementById("ntSg"),open=ntQ&&sg&&!sg.hidden;
 if(open){if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(ntList.length){ntAi=(ntAi+(e.key==="ArrowDown"?1:-1)+ntList.length)%ntList.length;ntShowSg()}return}
  if(e.key==="Enter"||e.key==="Tab"){if(ntList.length){e.preventDefault();ntPick(ntList[ntAi].id)}else{e.preventDefault();if(ntQ.q.trim())ntFree(ntQ.q)}return}
  if(e.key==="Escape"){e.preventDefault();ntQ=null;ntShowSg();return}}
 else if(e.key==="Enter")e.preventDefault()}   /* tên note chỉ 1 dòng */

/* ---------- đọc tên từ ô nhập ---------- */
function ntSer(ed){const out=[],push=t=>{if(!t)return;const l=out[out.length-1];if(l&&l.t!==undefined)l.t+=t;else out.push({t})};
 ed.childNodes.forEach(n=>{if(n.nodeType===3)push(n.nodeValue.replace(/[\u00a0\n]/g," "));else if(n.nodeType===1){if(n.dataset&&n.dataset.sid)out.push({s:n.dataset.sid});else if(n.dataset&&n.dataset.free!==undefined)out.push({f:n.dataset.free});else if(n.tagName!=="BR")push(n.textContent.replace(/[\u00a0\n]/g," "))}});
 if(out.length&&out[0].t!==undefined){out[0].t=out[0].t.replace(/^\s+/,"");if(!out[0].t)out.shift()}
 const l=out[out.length-1];if(l&&l.t!==undefined){l.t=l.t.replace(/\s+$/,"");if(!l.t)out.pop()}
 return out}
function ntDraft(){const f=ntS.form,ed=document.getElementById("ntNm");if(!f||!ed)return;f.nm=ntSer(ed);ntSyncBlocks()}
/* ---------- trang Note ---------- */
function ntList_(pid){return NT.filter(n=>n.pid===pid).sort((a,b)=>(b.m||b.c||"").localeCompare(a.m||a.c||""))}
function ntCardH(n){const cl=NT_CL[n.st];
 return `<div class="ntcard${n.hid?" hid":""}" data-nid="${n.id}"><div class="nth"><div class="ntn">${ntNameH(n.nm)}</div><div class="ntr"><button type="button" class="ntst ${n.st?cl:"none"}" data-nid="${n.id}" aria-haspopup="menu" aria-label="Trạng thái: ${n.st||"chưa có"}. Giữ để đổi">${n.st||"Trạng thái"}</button><button class="ntm" aria-label="Tùy chọn note" onclick="ntMenu(this,'${n.id}')">⋮</button></div></div>`+
  ntBodyH(n)+ntActsH(n)+ntUseH(n)+`</div>`}
/* hàng nút chỉ hiện khi note có shot hợp lệ (đã nhập ở trang Counting) */
const ntValid=n=>(n.shots||[]).map(ntShot).filter(Boolean);
function ntDir(n,sh){if(n.st==="Đã OK")return"up";if(n.st==="Sửa"||n.st==="Gửi lại")return"down";return sh.some(x=>x.lab==="wip")?"up":"down"}
function ntActsH(n){const sh=ntValid(n);if(!sh.length)return"";const up=ntDir(n,sh)==="up";
 return `<div class="ntacts"><button class="ghost" onclick="ntCnt('${n.id}')">Counting: ${up?"wip → fin":"fin → wip"}</button><button class="ghost" onclick="ntOpenTask('${n.id}')">Mở task</button></div>`}
function ntUsage(nid){const o=[];S.projects.forEach(p=>(p.ms||[]).forEach(m=>{if((m.t||"").includes('data-nid="'+nid+'"'))o.push({p,m})}));return o}
const ntUseH=n=>`<button class="ntuse" onclick="ntUse('${n.id}')">Được dùng ở: ${ntUsage(n.id).length} task, ${(n.shots||[]).length} shot</button>`;
function ntFormH(){const f=ntS.form;
 return `<div class="ntform"><div class="ntlb">Tên note</div><div class="ntwrap"><div class="ntin" id="ntNm" contenteditable="true" role="textbox" aria-label="Tên note" data-ph="Tên note (gõ [ để gắn shot)">${ntNameH(f.nm,true)}</div><div class="ntsg" id="ntSg" role="listbox" hidden></div></div>
 <div class="ntlb">Trạng thái</div><select class="ntsel" id="ntSt" aria-label="Trạng thái note" onchange="ntFormSt(this.value)"><option value="">No status</option>${NT_ST.map(s=>`<option value="${s}"${f.st===s?" selected":""}>${s}</option>`).join("")}</select>
 <div class="ntlb">Nội dung</div><div id="ntBlks">${ntBlksH(f)}</div>
 <div class="err ntErr" id="ntErr"></div><div class="ntact"><button class="ghost" onclick="ntCancel()">Hủy</button><button class="btn" onclick="ntSave()">Lưu</button></div></div>`}
function ntPageH(p){const L=ntList_(p.id),A=L.filter(n=>!n.hid),D=L.filter(n=>n.hid);
 return `<div class="addw">${ntS.form?`<div class="addbox">${ntFormH()}</div>`:`<button class="btn" onclick="ntAdd()">+ Thêm note</button>`}</div>`+
  `<div class="detail"><h3>Note</h3><p class="nthint">Giữ vào nhãn trạng thái của note để đổi nhanh.</p>`+
  (A.map(ntCardH).join("")||`<div class="empty">${D.length?"Không còn note đang làm.":"Chưa có note nào. Bấm + Thêm note để tạo."}</div>`)+
  (D.length?`<button class="dnb" aria-expanded="${ntS.doneOpen}" onclick="ntS.doneOpen=!ntS.doneOpen;renderProj()"><span>Done · ${D.length}</span><i class="car${ntS.doneOpen?" up":""}"></i></button>`+(ntS.doneOpen?D.map(ntCardH).join(""):""):"")+`</div>`}
function ntAfter(){ntFreeze(document.getElementById("proj"));ntKbUpdate();const ed=document.getElementById("ntNm");if(!ed)return;
 const bl=document.getElementById("ntBlks");if(bl)bl.addEventListener("input",()=>ntSyncBlocks());
 ed.addEventListener("input",()=>{ntDraft();ntCheck()});ed.addEventListener("keydown",ntKey);ed.addEventListener("keyup",e=>{if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key))ntCheck()});
 ed.addEventListener("click",ntCheck);
 ed.addEventListener("paste",e=>{e.preventDefault();const t=(e.clipboardData||window.clipboardData).getData("text").replace(/\s+/g," ");document.execCommand("insertText",false,t)});
 const sg=document.getElementById("ntSg");sg.addEventListener("mousedown",e=>e.preventDefault());
 sg.addEventListener("click",e=>{const r=e.target.closest(".ntsr");if(!r)return;if(r.dataset.free)ntFree(ntQ?ntQ.q:"");else if(ntList[+r.dataset.i])ntPick(ntList[+r.dataset.i].id)});
 ed.addEventListener("beforeinput",e=>{if(e.inputType==="insertParagraph"){e.preventDefault();if(ntQ&&ntQ.q.trim()&&!ntList.length)ntFree(ntQ.q);else if(ntQ&&ntList.length)ntPick(ntList[ntAi].id)}});
 if(ntS.form.fresh){ntS.form.fresh=false;ed.focus()}}
document.addEventListener("pointerdown",e=>{if(ntQ&&!e.target.closest("#ntSg,#ntNm")){ntQ=null;ntShowSg()}});

function ntToggle(pid){const same=ntS.open&&ntS.pid===pid;ntS.open=!same;ntS.pid=pid;ntS.form=null;renderProj()}
function ntView(pid,on){ntS.open=!!on;ntS.pid=pid;ntS.form=null;ntQ=null;renderProj();ntKbUpdate(true)}
function ntAdd(){ntS.form={id:null,nm:[],st:"",bd:[{t:"rich",h:""}],fresh:true};ntT=null;renderProj()}
function ntEdit(id){const n=NT.find(x=>x.id===id);if(!n)return;ntS.form={id,nm:JSON.parse(JSON.stringify(n.nm)),st:n.st||"",bd:JSON.parse(JSON.stringify(ntBd(n))),fresh:true};ntT=null;renderProj();
 const e=document.querySelector(".ntform");if(e)e.scrollIntoView({block:"start",behavior:"smooth"})}
function ntCancel(){ntS.form=null;ntQ=null;renderProj();ntKbUpdate(true)}
function ntFormSt(v){ntDraft();if(ntS.form)ntS.form.st=v}
function ntSave(){ntDraft();const f=ntS.form,er=document.getElementById("ntErr");
 if(!f.nm.length||!f.nm.some(x=>x.s||x.f!==undefined||(x.t||"").trim())){er.textContent="Tên note không được để trống.";return}
 const t=ntNow(),shots=ntShotsOf(f.nm),bd=f.bd.filter(b=>b.t==="tbl"||ntPlainNL(b.h).trim()),body=ntBodyText({bd});
 if(f.id){const n=NT.find(x=>x.id===f.id);if(!n){ntCancel();return}
  if((n.st||"")!==(f.st||""))(n.hist=n.hist||[]).push({d:t,from:n.st||"—",to:f.st||"—",src:"sửa thủ công"});
  n.nm=f.nm;n.shots=shots;n.st=f.st;n.bd=bd;n.body=body;n.m=t}
 else NT.push({id:"n_"+uid(),pid:ntS.pid,nm:f.nm,shots,st:f.st,bd,body,hid:false,c:t,m:t,hist:f.st?[{d:t,from:"—",to:f.st,src:"tạo mới"}]:[]});
 ntS.form=null;ntQ=null;save();ntR();ntKbUpdate(true)}
function ntMenu(b,id){closeMenu();const n=NT.find(x=>x.id===id);if(!n)return;
 const d=document.createElement("div");d.id="mnu";d.className="mnu ntmnu";
 d.innerHTML=`<button onclick="closeMenu();ntEdit('${id}')">Sửa</button><button class="mrd" onclick="closeMenu();ntDel('${id}')">Xóa</button><button onclick="closeMenu();ntHide('${id}')">${n.hid?"Đưa lên lại":"Done"}</button>`;
 document.body.appendChild(d);const r=b.getBoundingClientRect(),w=d.offsetWidth;d.style.top=(r.bottom+scrollY+4)+"px";d.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right+scrollX-w))+"px"}
function ntHide(id){const n=NT.find(x=>x.id===id);if(!n)return;n.hid=!n.hid;n.m=ntNow();save();ntR()}
function ntDel(id){const n=NT.find(x=>x.id===id);if(!n)return;if(!confirm("Xóa note này?\n"+ntNameTxt(n.nm).slice(0,80)))return;
 const i=NT.indexOf(n);NT.splice(i,1);save();ntR()}

/* =====================================================================
   NỘI DUNG NOTE = các khối: {t:"rich",h:html} (văn bản định dạng) hoặc {t:"tbl",...} (bảng / bảng check)
   Bảng: {hr:có hàng tiêu đề, hc:có cột tiêu đề, fr:số hàng cố định, fc:số cột cố định,
          rows:[[{h:chữ,k:1=ô check,v:đã tick,cs:colspan,rs:rowspan,m:1=bị ô khác gộp che}]]}
   ===================================================================== */
const ntPlainNL=h=>{const d=document.createElement("div");d.innerHTML=(h||"").replace(/<br\s*\/?>/gi,"\n");return d.textContent};
function ntBd(n){if(Array.isArray(n.bd))return n.bd;return n.body?[{t:"rich",h:esc(n.body).replace(/\n/g,"<br>")}]:[]}   /* note cũ chỉ có chữ thường */
const ntCellH=c=>c.x?c.h:esc(c.h||"").replace(/\n/g,"<br>");
const ntCellPlain=c=>c.x?ntPlainNL(c.h).trim():(c.h||"");
const ntCellTxt=c=>c.k?(c.v?"☑":"☐"):ntCellPlain(c);
const ntTblText=b=>b.rows.map(r=>r.filter(c=>!c.m).map(ntCellTxt).join(" | ")).join("\n");
const ntBodyText=n=>ntBd(n).map(b=>b.t==="tbl"?ntTblText(b):ntPlainNL(b.h).trim()).filter(Boolean).join("\n");
const ntCell=(h,k)=>({h:h||"",k:k?1:0,v:0,cs:1,rs:1,m:0});
function ntNewTbl(chk){const T=(a,k)=>a.map((x,i)=>ntCell(x,k&&k[i]));
 return chk?{t:"tbl",hr:1,hc:0,fr:0,fc:0,cw:[150,96,96],rh:[0,0,0,0],rows:[T(["Shot","Chờ beauty","Đã thay"]),T(["","",""],[0,1,1]),T(["","",""],[0,1,1]),T(["","",""],[0,1,1])]}
  :{t:"tbl",hr:0,hc:0,fr:0,fc:0,cw:[120,120,120],rh:[0,0,0],rows:[T(["","",""]),T(["","",""]),T(["","",""])]}}
function ntNorm(b){const C=b.rows[0].length,R=b.rows.length;b.cw=(b.cw||[]).slice(0,C);while(b.cw.length<C)b.cw.push(b.rows.some(r=>r[b.cw.length]&&r[b.cw.length].k)?96:120);b.rh=(b.rh||[]).slice(0,R);while(b.rh.length<R)b.rh.push(0)}
let ntT=null;   /* ô đang chọn trong bảng khi soạn: {b:chỉ số khối,r,c} */
function ntTblH(b,bi,edit,nid){ntNorm(b);const sel=edit&&ntT&&ntT.b===bi?ntT:null,W=b.cw.reduce((a,x)=>a+x,0)+(edit?30:0);
 let h=`<div class="ntbw${edit?" ed":""}" data-b="${bi}"><table class="ntbl" data-fr="${b.fr||0}" data-fc="${b.fc||0}" style="width:${W}px"><colgroup>${edit?'<col style="width:30px">':""}${b.cw.map(w=>`<col style="width:${w}px">`).join("")}</colgroup><tbody>`;
 if(edit)h+=`<tr class="nthrow"><th class="ntcorner"></th>${b.cw.map((w,i)=>`<th class="ntc2"><span class="ntgh c" data-k="c" data-i="${i}" role="separator" aria-label="Kéo để đổi độ rộng cột ${i+1}"></span></th>`).join("")}</tr>`;
 b.rows.forEach((row,r)=>{h+=`<tr${b.rh[r]?` style="height:${b.rh[r]}px"`:""}>`+(edit?`<th class="ntr2"><span class="ntgh r" data-k="r" data-i="${r}" role="separator" aria-label="Kéo để đổi độ cao hàng ${r+1}"></span></th>`:"");
  row.forEach((c,ci)=>{if(c.m)return;const hd=(b.hr&&r===0)||(b.hc&&ci===0),tg=hd?"th":"td",s=sel&&sel.r===r&&sel.c===ci,
   body=c.k?`<input type="checkbox" class="ntck2" ${c.v?"checked":""} aria-label="Ô check"${edit?"":` onchange="ntTick('${nid}',${bi},${r},${ci},this.checked)"`}>`
    :(edit?`<div class="rte ntce" contenteditable="true" role="textbox" aria-label="Ô bảng">${ntCellH(c)}</div>`:ntCellH(c));
   h+=`<${tg} data-r="${r}" data-c="${ci}"${c.cs>1?` colspan="${c.cs}"`:""}${c.rs>1?` rowspan="${c.rs}"`:""} class="${c.k?"ck":""}${s?" sel":""}">${body}</${tg}>`});h+="</tr>"});
 return h+"</tbody></table></div>"}
function ntBlkH(b,i,n){const ctl=n>1?`<div class="ntbc"><button type="button" aria-label="Chuyển khối lên" onclick="ntMv(${i},-1)">↑</button><button type="button" aria-label="Chuyển khối xuống" onclick="ntMv(${i},1)">↓</button><button type="button" aria-label="Xóa khối" onclick="ntRm(${i})">✕</button></div>`:"";
 return `<div class="ntblk" data-bi="${i}">${ctl}${b.t==="rich"?`<div class="rt"><div class="rte ntrich" id="ntR${i}" contenteditable="true" data-ph="Nội dung (nhập tự do)">${b.h||""}</div></div>`:ntTblH(b,i,true)}</div>`}
const ntBlksH=f=>f.bd.length?f.bd.map((b,i)=>ntBlkH(b,i,f.bd.length)).join(""):`<button type="button" class="ghost ntadd0" onclick="ntInsert('rich')">+ Thêm nội dung</button>`;
/* hiển thị trong thẻ note (chỉ đọc, ô check bấm được và lưu ngay) */
function ntBodyH(n){return ntBd(n).map((b,i)=>b.t==="tbl"?ntTblH(b,i,false,n.id):(b.h?`<div class="ntb">${b.h}</div>`:"")).join("")}
function ntTick(nid,bi,r,c,v){const n=ntById(nid);if(!n||!Array.isArray(n.bd))return;const b=n.bd[bi],x=b&&b.rows[r]&&b.rows[r][c];if(!x)return;x.v=v?1:0;n.body=ntBodyText(n);save()}
/* cố định hàng/cột: dán (sticky) theo số hàng/cột đã chọn; bảng rộng thì kéo trái phải trong khung */
function ntFreeze(root){(root||document).querySelectorAll(".ntbw").forEach(w=>{const t=w.querySelector("table");if(!t)return;const fr=+t.dataset.fr||0,fc=+t.dataset.fc||0;w.style.maxHeight=fr?"60vh":"";if(!fr&&!fc)return;
 const hdr=t.querySelector(".nthrow"),rows=[...t.rows].filter(x=>!x.classList.contains("nthrow")),tops=[];let top=hdr?hdr.offsetHeight:0;rows.forEach((tr,ri)=>{tops[ri]=top;if(ri<fr)top+=tr.offsetHeight});
 rows.forEach((tr,ri)=>[...tr.cells].forEach(td=>{if(td.dataset.c===undefined)return;const c=+td.dataset.c,r=+td.dataset.r;if(!(r<fr||c<fc))return;td.classList.add("fz");td.style.position="sticky";
  if(r<fr)td.style.top=tops[ri]+"px";if(c<fc)td.style.left=td.offsetLeft+"px";td.style.zIndex=(r<fr&&c<fc)?4:3}))})}
/* ---- thao tác trên bảng (chỉ khi soạn) ---- */
function ntAt(b,r,c){for(let i=r;i>=0;i--)for(let j=c;j>=0;j--){const x=b.rows[i][j];if(!x.m&&i+x.rs>r&&j+x.cs>c)return{r:i,c:j,cell:x}}return{r,c,cell:b.rows[r][c]}}
function ntSplit(b,r0,c0){const x=b.rows[r0][c0];for(let i=r0;i<r0+x.rs;i++)for(let j=c0;j<c0+x.cs;j++)if(i!==r0||j!==c0)b.rows[i][j].m=0;x.rs=x.cs=1}
function ntUnmerge(b,pred){for(let i=0;i<b.rows.length;i++)for(let j=0;j<b.rows[0].length;j++){const x=b.rows[i][j];if(!x.m&&(x.rs>1||x.cs>1)&&pred(i,j,x))ntSplit(b,i,j)}}
function ntInsR(b,i){ntUnmerge(b,(r,c,x)=>r<i&&r+x.rs>i);const above=b.rows[i-1];b.rows.splice(i,0,above.map(x=>ntCell("",x.k)));b.rh.splice(i,0,0)}
function ntInsC(b,j){ntUnmerge(b,(r,c,x)=>c<j&&c+x.cs>j);b.rows.forEach(row=>row.splice(j,0,ntCell("",row[j-1].k)));b.cw.splice(j,0,b.rows[0][j].k?96:120)}
function ntDelR(b,r){ntUnmerge(b,(r0,c0,x)=>r0<=r&&r0+x.rs>r);b.rows.splice(r,1);b.rh.splice(r,1);if(b.fr>r)b.fr--}
function ntDelC(b,c){ntUnmerge(b,(r0,c0,x)=>c0<=c&&c0+x.cs>c);b.rows.forEach(row=>row.splice(c,1));b.cw.splice(c,1);if(b.fc>c)b.fc--}
function ntMerge(b,o,dir){const x=o.cell;let nr=o.r,nc=o.c;if(dir==="r")nc=o.c+x.cs;else nr=o.r+x.rs;
 if(nr>=b.rows.length||nc>=b.rows[0].length){alert("Không còn ô bên cạnh để gộp.");return}
 const n=ntAt(b,nr,nc);if(n.r!==nr||n.c!==nc||(dir==="r"?n.cell.rs!==x.rs:n.cell.cs!==x.cs)){alert("Ô bên cạnh có kích thước khác. Hãy tách ô đó trước hoặc chọn ô khác.");return}
 if(!x.k&&!n.cell.k&&ntCellPlain(n.cell)){const a=ntCellPlain(x)?ntCellH(x)+"<br>":"";x.h=a+ntCellH(n.cell);x.x=1}
 for(let i=n.r;i<n.r+n.cell.rs;i++)for(let j=n.c;j<n.c+n.cell.cs;j++)b.rows[i][j].m=1;
 if(dir==="r")x.cs+=n.cell.cs;else x.rs+=n.cell.rs;n.cell.cs=n.cell.rs=1}
function ntTop(a,bi){ntSyncBlocks();const f=ntS.form,b=f&&f.bd[bi];if(!b||b.t!=="tbl")return;ntNorm(b);const s=ntT&&ntT.b===bi?ntT:{b:bi,r:0,c:0};
 const o=ntAt(b,Math.min(s.r,b.rows.length-1),Math.min(s.c,b.rows[0].length-1)),cell=o.cell,r1=o.r+cell.rs-1,c1=o.c+cell.cs-1;
 switch(a){
  case"addr":ntInsR(b,r1+1);break;case"addc":ntInsC(b,c1+1);break;
  case"delr":if(b.rows.length<2){alert("Bảng cần ít nhất 1 hàng.");return}ntDelR(b,s.r);ntT={b:bi,r:Math.min(s.r,b.rows.length-1),c:s.c};break;
  case"delc":if(b.rows[0].length<2){alert("Bảng cần ít nhất 1 cột.");return}ntDelC(b,s.c);ntT={b:bi,r:s.r,c:Math.min(s.c,b.rows[0].length-1)};break;
  case"hr":b.hr=b.hr?0:1;break;case"hc":b.hc=b.hc?0:1;break;
  case"fr":b.fr=b.fr===r1+1?0:r1+1;break;case"fc":b.fc=b.fc===c1+1?0:c1+1;break;
  case"mr":ntMerge(b,o,"r");break;case"md":ntMerge(b,o,"d");break;case"sp":ntSplit(b,o.r,o.c);break;
  case"ck":cell.k=cell.k?0:1;cell.v=0;if(cell.k)cell.h="";break;
  case"del":f.bd.splice(bi,1);ntT=null;break}
 ntBlkRender();ntRefocus()}
function ntSel(td){const w=td.closest(".ntbw");ntT={b:+w.dataset.b,r:+td.dataset.r,c:+td.dataset.c};w.querySelectorAll(".sel").forEach(x=>x.classList.remove("sel"));td.classList.add("sel")}
document.addEventListener("pointerdown",e=>{const td=e.target.closest&&e.target.closest(".ntbw.ed td,.ntbw.ed th");if(td)ntSel(td)});
document.addEventListener("focusin",e=>{const td=e.target.closest&&e.target.closest(".ntbw.ed td,.ntbw.ed th");if(td)ntSel(td)});
/* ---- danh sách khối trong form ---- */
function ntBlkRender(){const f=ntS.form,c=document.getElementById("ntBlks");if(!c)return;c.innerHTML=ntBlksH(f);ntFreeze(c)}
function ntSyncBlocks(){const f=ntS.form;if(!f||!document.getElementById("ntBlks"))return;
 f.bd=f.bd.map((b,i)=>{if(b.t==="rich")return document.getElementById("ntR"+i)?{t:"rich",h:getRich("ntR"+i)}:b;
  const w=document.querySelector('#ntBlks .ntbw[data-b="'+i+'"]');if(!w)return b;
  w.querySelectorAll("td,th").forEach(td=>{const cell=td.dataset.r!==undefined&&b.rows[+td.dataset.r]&&b.rows[+td.dataset.r][+td.dataset.c];if(!cell)return;
   if(cell.k){const ck=td.querySelector("input");cell.v=ck&&ck.checked?1:0}else{const e=td.querySelector(".ntce");if(e){cell.h=cleanHtml(e.innerHTML);cell.x=1}}});return b})}
function ntMv(i,d){ntSyncBlocks();const L=ntS.form.bd,j=i+d;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];ntBlkRender()}
function ntRm(i){ntSyncBlocks();ntS.form.bd.splice(i,1);ntBlkRender()}

/* ---- đổi trạng thái nhanh: giữ vào nhãn trạng thái ---- */
let ntLpT=0,ntLpDone=false;
const ntStBtn=e=>e.target.closest&&e.target.closest(".ntst[data-nid]");
document.addEventListener("pointerdown",e=>{const b=ntStBtn(e);if(!b)return;ntLpDone=false;clearTimeout(ntLpT);ntLpT=setTimeout(()=>{ntLpDone=true;ntStMenu(b,b.dataset.nid)},450)});
["pointerup","pointercancel"].forEach(t=>document.addEventListener(t,()=>clearTimeout(ntLpT)));
document.addEventListener("contextmenu",e=>{const b=ntStBtn(e);if(b){e.preventDefault();clearTimeout(ntLpT);ntLpDone=true;ntStMenu(b,b.dataset.nid)}});
document.addEventListener("click",e=>{if(ntStBtn(e)&&ntLpDone){e.stopPropagation();e.preventDefault();ntLpDone=false}},true);
document.addEventListener("keydown",e=>{const b=e.target.matches&&e.target.matches(".ntst[data-nid]")?e.target:null;if(b&&(e.key==="Enter"||e.key===" ")){e.preventDefault();ntStMenu(b,b.dataset.nid)}});
function ntStMenu(b,nid){closeMenu();const n=ntById(nid);if(!n)return;const d=document.createElement("div");d.id="mnu";d.className="mnu ntmnu ntstm";
 d.innerHTML=NT_ST.map(s=>`<button class="${NT_CL[s]}${n.st===s?" cur":""}" onclick="closeMenu();ntQuick('${nid}','${s}')"><i></i>${s}</button>`).join("")+(n.st?`<button onclick="closeMenu();ntQuick('${nid}','')"><i></i>Bỏ trạng thái</button>`:"");
 document.body.appendChild(d);const r=b.getBoundingClientRect(),w=d.offsetWidth,h=d.offsetHeight,vh=innerHeight;let top=r.bottom+scrollY+4;if(r.bottom+h+8>vh&&r.top>h+8)top=r.top+scrollY-h-4;
 d.style.top=top+"px";d.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right+scrollX-w))+"px"}
function ntQuick(nid,st){const n=ntById(nid);if(!n||(n.st||"")===st)return;(n.hist=n.hist||[]).push({d:ntNow(),from:n.st||"—",to:st||"—",src:"đổi nhanh (giữ nhãn)"});n.st=st;n.m=ntNow();save();ntR()}

/* =====================================================================
   THANH CÔNG CỤ NỔI TRÊN BÀN PHÍM (chỉ trong phần Nội dung của Note)
   - Hiện khi đang gõ trong khối văn bản hoặc ô bảng; nằm ngay trên bàn phím, kéo ngang để chọn.
   - "+" chèn Văn bản / Bảng / Bảng check. "Aa" mở cỡ chữ + độ đậm nhạt. Khi con trỏ ở trong bảng, các nút bảng hiện thêm bên cạnh.
   ===================================================================== */
const ntIc=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const NT_TI={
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
 del:'<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10.5 11v5M13.5 11v5"/>'};
const NT_TB=[["addr","Thêm hàng bên dưới"],["addc","Thêm cột bên phải"],["delr","Xóa hàng"],["delc","Xóa cột"],["hr","Hàng tiêu đề"],["hc","Cột tiêu đề"],["mr","Gộp ô sang phải"],["md","Gộp ô xuống dưới"],["sp","Tách ô"],["fr","Cố định hàng"],["fc","Cố định cột"],["ck","Đổi ô thường ⇄ ô check"],["del","Xóa bảng"]];
function ntKbInit(){if(document.getElementById("ntKb"))return;const k=document.createElement("div");k.id="ntKb";k.hidden=true;k.setAttribute("role","toolbar");k.setAttribute("aria-label","Công cụ soạn note");
 k.innerHTML=`<div id="ntKbp" hidden></div><div class="ntkbs"><button type="button" class="kb" data-p="ins" aria-label="Chèn văn bản, bảng" title="Chèn">${ntIc(NT_TI.plus)}</button><span class="ksep"></span>`+
  `<button type="button" class="kb tx" data-p="aa" aria-label="Cỡ chữ, độ đậm nhạt" title="Cỡ chữ, độ đậm nhạt">Aa</button>`+
  `<button type="button" class="kb tx" data-t="b" aria-label="In đậm" title="In đậm"><b>B</b></button><button type="button" class="kb tx" data-t="i" aria-label="In nghiêng" title="In nghiêng"><i>I</i></button><button type="button" class="kb tx" data-t="u" aria-label="Gạch chân" title="Gạch chân"><u>U</u></button><button type="button" class="kb tx" data-t="s" aria-label="Gạch ngang" title="Gạch ngang"><s>S</s></button>`+
  `<button type="button" class="kb tx" data-p="col" aria-label="Màu chữ" title="Màu chữ"><span class="ka">A</span><i id="ntKbBar"></i></button><button type="button" class="kb tx" data-t="rm" aria-label="Xóa định dạng" title="Xóa định dạng"><span class="kx">T<sub>x</sub></span></button>`+
  `<span class="ksep tbo"></span>`+NT_TB.map(x=>`<button type="button" class="kb tbo" data-a="${x[0]}" aria-label="${x[1]}" title="${x[1]}">${ntIc(NT_TI[x[0]])}</button>`).join("")+`</div>`;
 document.body.appendChild(k);
 k.addEventListener("pointerdown",e=>{if(e.target.closest("button"))e.preventDefault()});k.addEventListener("mousedown",e=>{if(e.target.closest("button"))e.preventDefault()});
 k.addEventListener("click",ntKbClick)}
let ntPanel="";
function ntKbPanel(name){const p=document.getElementById("ntKbp");if(!p)return;ntPanel=ntPanel===name?"":name;
 if(!ntPanel){p.hidden=true;p.innerHTML="";document.querySelectorAll("#ntKb .kb[data-p]").forEach(b=>b.classList.remove("on"));return}
 let h="";
 if(ntPanel==="ins")h=`<div class="kbt">Chèn</div><div class="kbg"><button type="button" data-ins="rich">${ntIc(NT_TI.txt)}<span>Văn bản</span></button><button type="button" data-ins="tbl">${ntIc(NT_TI.tbl)}<span>Bảng</span></button><button type="button" data-ins="chk">${ntIc(NT_TI.chk)}<span>Bảng check</span></button></div>`;
 else if(ntPanel==="aa")h=`<div class="kbr"><button type="button" data-sz="-1" aria-label="Giảm cỡ chữ">−</button><b id="ntSzv">${rtCurSize()}</b><button type="button" data-sz="1" aria-label="Tăng cỡ chữ">+</button><span class="kbs"></span>${[[300,"Nhạt"],[400,"Thường"],[500,"Vừa"],[600,"Dày"]].map(w=>`<button type="button" class="kbw" data-w="${w[0]}">${w[1]}</button>`).join("")}</div>`;
 else if(ntPanel==="col")h=`<div class="kbr">${RC.map(c=>`<button type="button" class="kbc" data-c="${c}" style="background:${c}" aria-label="Màu ${c}"></button>`).join("")}</div>`;
 p.innerHTML=h;p.hidden=false;document.querySelectorAll("#ntKb .kb[data-p]").forEach(b=>b.classList.toggle("on",b.dataset.p===ntPanel))}
function ntKbClick(e){const b=e.target.closest("button");if(!b)return;
 if(b.dataset.p){ntKbPanel(b.dataset.p);return}
 if(b.dataset.ins){ntInsert(b.dataset.ins);ntKbPanel("");return}
 if(b.dataset.sz){rtSz(+b.dataset.sz);return}
 if(b.dataset.w){rtWt(b.dataset.w);return}
 if(b.dataset.c){fmtC("foreColor",b.dataset.c);const bar=document.getElementById("ntKbBar");if(bar)bar.style.background=b.dataset.c;ntKbPanel("");return}
 if(b.dataset.a){if(ntT)ntTop(b.dataset.a,ntT.b);return}
 const t=b.dataset.t;if(t==="b")rtBold();else if(t==="i")fmtC("italic");else if(t==="u")fmtC("underline");else if(t==="s")fmtC("strikeThrough");else if(t==="rm")fmtC("removeFormat");
 setTimeout(ntKbSync,30)}
function ntKbSync(){const k=document.getElementById("ntKb");if(!k||k.hidden)return;
 const on=(t,v)=>{const b=k.querySelector('[data-t="'+t+'"]');if(b)b.classList.toggle("on",!!v)};
 try{on("b",rtR&&rtW(rtR)>=700);on("i",document.queryCommandState("italic"));on("u",document.queryCommandState("underline"));on("s",document.queryCommandState("strikeThrough"))}catch(e){}
 const z=document.getElementById("ntSzv");if(z)z.textContent=rtCurSize()}
function ntKbPos(){const k=document.getElementById("ntKb");if(!k)return;const vv=window.visualViewport;k.style.bottom=(vv?Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop)):0)+"px"}
let ntKbHide=0;
function ntKbUpdate(now){const k=document.getElementById("ntKb");if(!k)return;const a=document.activeElement,inB=a&&a.closest&&a.closest("#ntBlks .rte,#ntBlks .ntbw.ed"),show=!!(ntS.form&&inB);
 clearTimeout(ntKbHide);
 if(!show&&!now){ntKbHide=setTimeout(()=>ntKbUpdate(true),350);return}   /* trễ khi ẩn: tránh làm nút bấm (Lưu/Hủy) trượt khỏi ngón tay */
 k.hidden=!show;document.documentElement.classList.toggle("ntkb",show);if(!show&&ntPanel)ntKbPanel(ntPanel);
 k.classList.toggle("intbl",!!(show&&a.closest(".ntbw.ed")));ntKbPos();if(show)ntKbSync()}
document.addEventListener("focusin",()=>ntKbUpdate());
document.addEventListener("focusout",()=>setTimeout(ntKbUpdate,0));
document.addEventListener("selectionchange",()=>{const k=document.getElementById("ntKb");if(k&&!k.hidden)ntKbSync()});
if(window.visualViewport)["resize","scroll"].forEach(t=>visualViewport.addEventListener(t,ntKbPos));
/* chèn khối mới ngay sau khối đang gõ */
function ntInsert(kind){ntSyncBlocks();const f=ntS.form;if(!f)return;const a=document.activeElement,cur=a&&a.closest?a.closest(".ntblk"):null,i=cur?+cur.dataset.bi+1:f.bd.length;
 f.bd.splice(i,0,kind==="rich"?{t:"rich",h:""}:ntNewTbl(kind==="chk"));ntT=kind==="rich"?null:{b:i,r:0,c:0};ntBlkRender();
 const blk=document.querySelector('#ntBlks .ntblk[data-bi="'+i+'"]'),e=blk&&blk.querySelector(".rte");if(e){e.focus();blk.scrollIntoView({block:"nearest",behavior:"smooth"})}}
function ntRefocus(){if(!ntT)return;const w=document.querySelector('#ntBlks .ntbw[data-b="'+ntT.b+'"]');if(!w)return;
 const td=w.querySelector('[data-r="'+ntT.r+'"][data-c="'+ntT.c+'"]')||w.querySelector("td[data-r],th[data-r]"),e=td&&(td.querySelector(".rte")||td.querySelector("input"));if(e)e.focus()}

/* ---- kéo để đổi độ rộng cột / độ cao hàng (tay nắm trên thanh xám của bảng khi soạn) ---- */
document.addEventListener("pointerdown",e=>{const g=e.target.closest&&e.target.closest(".ntgh");if(!g)return;e.preventDefault();e.stopPropagation();
 const w=g.closest(".ntbw"),t=w.querySelector("table"),bi=+w.dataset.b;ntSyncBlocks();const b=ntS.form&&ntS.form.bd[bi];if(!b)return;ntNorm(b);
 const i=+g.dataset.i,isC=g.dataset.k==="c",col=t.querySelectorAll("col")[i+1],tr=[...t.rows].filter(x=>!x.classList.contains("nthrow"))[i],
  start=isC?e.clientX:e.clientY,v0=isC?b.cw[i]:(b.rh[i]||tr.offsetHeight);g.setPointerCapture(e.pointerId);
 const mv=ev=>{const d=(isC?ev.clientX:ev.clientY)-start,v=Math.max(isC?48:34,Math.round(v0+d));
  if(isC){col.style.width=v+"px";b.cw[i]=v;t.style.width=(b.cw.reduce((a,x)=>a+x,0)+30)+"px"}else{tr.style.height=v+"px";b.rh[i]=v}};
 const up=()=>{g.removeEventListener("pointermove",mv);g.removeEventListener("pointerup",up);g.removeEventListener("pointercancel",up);ntFreeze(w)};
 g.addEventListener("pointermove",mv);g.addEventListener("pointerup",up);g.addEventListener("pointercancel",up)});

/* ---------- API cho module khác (tìm kiếm...) ---------- */
window.NotesAPI={all:()=>NT,nameText:ntNameTxt,bodyText:ntBodyText,refH:ntRefH,edH:ntEdSegs,serMulti:ntSerMulti,bind:ntMnBind,plainT:ntPlainT,open(pid,nid){const n=NT.find(x=>x.id===nid);ntS.pid=pid;ntS.open=true;ntS.form=null;if(n&&n.hid)ntS.doneOpen=true;
 openProject(pid);setTimeout(()=>{const e=document.querySelector('[data-nid="'+nid+'"]');if(e){e.scrollIntoView({block:"center",behavior:"smooth"});e.classList.add("flash");setTimeout(()=>e.classList.remove("flash"),1900)}},120)}};

/* =====================================================================
   GĐ2: ĐỒNG BỘ NOTE ⇄ COUNTING  (Counting là nguồn status duy nhất; note chỉ tham chiếu theo ID shot)
   ===================================================================== */
function ntAutoStatus(n,chg,cur){const mine=chg.filter(c=>(n.shots||[]).includes(c.id));if(!mine.length)return null;
 if(NT_RULES.finToWipFix&&mine.some(c=>c.from==="fin"&&c.to==="wip"))return"Sửa";
 if(NT_RULES.allFinToOK&&mine.some(c=>c.from==="wip"&&c.to==="fin")){const L=n.shots.map(id=>cur[id]).filter(Boolean);if(L.length&&L.every(x=>x==="fin"))return"Đã OK"}
 return null}
let ntSyncing=false,ntChanged=false;
function ntSync(){if(ntSyncing||!window.SCAPI)return;ntSyncing=true;ntChanged=false;
 try{const cur={};Object.values(SCAPI.shots()).forEach(x=>{cur[x.id]=x.lab});const prev=S.ntsh;S.ntsh=cur;if(!prev)return;
  const chg=[];for(const id in cur)if(prev[id]&&prev[id]!==cur[id])chg.push({id,from:prev[id],to:cur[id]});if(!chg.length)return;
  NT.forEach(n=>{const ns=ntAutoStatus(n,chg,cur);if(!ns||ns===n.st)return;
   const why=chg.filter(c=>n.shots.includes(c.id)).map(c=>{const x=ntShot(c.id);return(x?x.code+" "+x.pipe:"shot")+" "+c.from+" → "+c.to}).join(", ");
   (n.hist=n.hist||[]).push({d:ntNow(),from:n.st||"—",to:ns,src:"counting: "+why});n.st=ns;n.m=ntNow();ntChanged=true})}
 finally{ntSyncing=false;if(ntChanged){ntChanged=false;setTimeout(ntR,0)}}}   /* note tự đổi trạng thái: vẽ lại để chip/nhãn "đợi" trong task đổi theo */

/* ---------- hộp thoại dùng chung ---------- */
function ntDlg(h){const b=document.getElementById("ntDlgB");b.innerHTML=h;document.getElementById("ntDlg").hidden=false}
function ntDlgClose(){document.getElementById("ntDlg").hidden=true}
function ntCnt(nid){const n=ntById(nid);if(!n)return;const sh=ntValid(n);if(!sh.length)return;const up=ntDir(n,sh)==="up",from=up?"wip":"fin",to=up?"fin":"wip";
 ntDlg(`<h3>Đổi status Counting</h3><p class="sub" style="margin:0 0 10px">${esc(ntShort(n,60))}<br><b>${from} → ${to}</b>. Chỉ các shot được tick sẽ đổi.</p>`+
  n.shots.map(id=>{const x=ntShot(id);return x?`<label class="ntck"><input type="checkbox" value="${esc(id)}" ${x.lab===from?"checked":""} ${x.lab===to?"disabled":""}><span>${esc(x.code)} – ${esc(x.pipe)} · ${esc(x.lab)} → ${to}${x.lab===to?" (đã "+to+")":""}</span></label>`:""}).join("")+
  `<div class="err" id="ntDErr"></div><div class="ntact"><button class="ghost" onclick="ntDlgClose()">Hủy</button><button class="btn" onclick="ntCntOk('${nid}','${to}')">Xác nhận</button></div>`)}
function ntCntOk(nid,to){const ids=[...document.querySelectorAll("#ntDlgB input[type=checkbox]:checked")].map(e=>e.value),er=document.getElementById("ntDErr");
 if(!ids.length){er.textContent="Chưa chọn shot nào.";return}
 const r=SCAPI.setStatus(ids,to);if(!r.ok){er.textContent=r.msg||"Không đổi được status.";return}
 ntDlgClose();ntR()}

/* ---------- GĐ3: "Mở task" và "Được dùng ở" ---------- */
function ntGoTask(pid,mid){ntDlgClose();const p=S.projects.find(x=>x.id===pid),m=p&&(p.ms||[]).find(x=>x.id===mid);if(!m)return;
 if(m.d&&shown(p))goCal(m.d);else openProject(pid);
 setTimeout(()=>{const e=document.querySelector('[data-mid="'+mid+'"]');if(e){e.scrollIntoView({block:"center",behavior:"smooth"});e.classList.add("flash");setTimeout(()=>e.classList.remove("flash"),1900)}},180)}
const ntTaskRow=u=>`<button class="ntrow" onclick="ntGoTask('${u.p.id}','${u.m.id}')"><b>${LAB[u.m.k]}</b> · ${esc(pname(u.p))}${u.m.d?" · "+fmt(u.m.d):""}<br><span>${esc(ntPlainT(u.m.t)||"—")}</span></button>`;
function ntOpenTask(nid){const L=ntUsage(nid);if(!L.length){alert("Chưa có task liên kết.");return}
 if(L.length===1){ntGoTask(L[0].p.id,L[0].m.id);return}
 ntDlg(`<h3>Chọn task</h3>${L.map(ntTaskRow).join("")}<div class="ntact"><button class="ghost" onclick="ntDlgClose()">Đóng</button></div>`)}
function ntUse(nid){const n=ntById(nid);if(!n)return;const L=ntUsage(nid);
 ntDlg(`<h3>Được dùng ở</h3><div class="ntlb">Task (${L.length})</div>${L.map(ntTaskRow).join("")||'<div class="empty">Chưa có task nào gắn note này. Trong ô nội dung task, gõ @ rồi chọn note.</div>'}`+
  `<div class="ntlb">Shot (${(n.shots||[]).length})</div><div>${(n.shots||[]).map(id=>ntChipH(id)).join("")||'<div class="empty">Note chưa gắn shot nào.</div>'}</div><div class="ntact"><button class="ghost" onclick="ntDlgClose()">Đóng</button></div>`)}

/* =====================================================================
   GĐ3: "@" gắn note vào task (chip lưu theo ID note) và vào ô Note của Counting
   ===================================================================== */
const ntSt=n=>n.st?" · "+n.st:"";
/* chip hiển thị (live): tên + trạng thái, bấm mở note; nút ▾ bung/thu nội dung; "đợi OK" nếu có */
function ntLinkH(nid,wait){const n=ntById(nid);if(!n)return`<span class="nlw"><span class="nlk gone">@ note đã xóa</span></span>`;
 return `<span class="nlw"><span class="nlk ${n.st?NT_CL[n.st]:""}" data-nid="${nid}" role="button" tabindex="0">@${esc(ntShort(n))}${ntSt(n)}${n.hid?" · Done":""}</span>${wait?`<span class="nlwt">đợi OK</span>`:""}<button type="button" class="nlx" data-nx aria-expanded="false" aria-label="Xem nội dung note">▾</button><span class="nlb" hidden>${ntBodyText(n)?esc(ntBodyText(n)):"(không có nội dung)"}</span></span>`}
function ntLive(html){if(!html||html.indexOf("nlk")<0)return html;const d=document.createElement("div");d.innerHTML=html;
 d.querySelectorAll("span.nlk[data-nid]").forEach(e=>{const w=document.createElement("span");w.innerHTML=ntLinkH(e.dataset.nid,!!e.dataset.wait);e.replaceWith(w.firstChild)});return d.innerHTML}
/* chip trong ô soạn: không sửa được, chạm để bật/tắt "đợi OK" */
function ntEdChipH(nid,wait){const n=ntById(nid);
 return `<span class="nlk ed ${n&&n.st?NT_CL[n.st]:""}${n?"":" gone"}" contenteditable="false" data-nid="${esc(nid)}"${wait?' data-wait="1"':""}>${n?"@"+esc(ntShort(n))+(wait?" · đợi OK":""):"@ note đã xóa"}</span>`}
function ntHydrate(html){if(!html||html.indexOf("nlk")<0)return html;const d=document.createElement("div");d.innerHTML=html;
 d.querySelectorAll("span.nlk[data-nid]").forEach(e=>{const w=document.createElement("span");w.innerHTML=ntEdChipH(e.dataset.nid,!!e.dataset.wait);e.replaceWith(w.firstChild)});return d.innerHTML}
function ntBadges(it){const h=it.t||"";if(h.indexOf("data-wait")<0)return"";const seen=new Set();let o="";
 for(const m of h.matchAll(/<span class="nlk" data-nid="([^"]+)" data-wait="1"><\/span>/g)){const n=ntById(m[1]);if(!n||seen.has(n.id)||n.st==="Đã OK")continue;seen.add(n.id);o+=`<span class="bd wait" title="Đợi note: ${esc(ntTitle(n))}">đợi ${esc(ntShort(n,22))}</span>`}return o}
function ntPlainT(html){if(!html)return"";const d=document.createElement("div");d.innerHTML=html;
 d.querySelectorAll("span.nlk[data-nid]").forEach(e=>{const n=ntById(e.dataset.nid);e.replaceWith(document.createTextNode(" @"+(n?ntTitle(n):"note đã xóa")+" "))});return d.textContent.replace(/\s+/g," ").trim()}
/* khối hiển thị trong ô Note của Counting: "@ Tên note" rồi nội dung note bên dưới */
function ntRefH(nid){const n=ntById(nid);if(!n)return`<div class="ntref gone">@ note đã xóa</div>`;
 return `<div class="ntref"><button type="button" class="ntrh ${n.st?NT_CL[n.st]:""}" onclick="NotesAPI.open('${n.pid}','${n.id}')">@ ${esc(ntShort(n,60))}${ntSt(n)}${n.hid?" · Done":""}</button>${ntBodyText(n)?`<div class="ntrb">${esc(ntBodyText(n))}</div>`:""}</div>`}
function ntEdSegs(L){return(L||[]).map(x=>x.n?ntEdChipH(x.n,false)+"\u00a0":esc(x.t)).join("")}
function ntSerMulti(ed){const out=[];let buf="";const flush=()=>{if(buf){const l=out[out.length-1];if(l&&l.t!==undefined)l.t+=buf;else out.push({t:buf});buf=""}};
 const walk=n=>n.childNodes.forEach(c=>{if(c.nodeType===3)buf+=c.nodeValue.replace(/\u00a0/g," ");
  else if(c.nodeType===1){if(c.dataset&&c.dataset.nid){flush();out.push({n:c.dataset.nid})}else if(c.tagName==="BR")buf+="\n";else{if(c.tagName==="DIV"&&buf&&!buf.endsWith("\n"))buf+="\n";walk(c)}}});
 walk(ed);flush();
 if(out.length&&out[0].t!==undefined){out[0].t=out[0].t.replace(/^\s+/,"");if(!out[0].t)out.shift()}
 const l=out[out.length-1];if(l&&l.t!==undefined){l.t=l.t.replace(/\s+$/,"");if(!l.t)out.pop()}return out}

/* ---------- ô gợi ý "@" ---------- */
let ntMnS=null;
function ntMnSugs(q,pid){const tk=ntNz(q).split(/\s+/).filter(Boolean),names={};NT.forEach(n=>{const t=ntTitle(n);names[t]=(names[t]||0)+1});
 const L=NT.filter(n=>!pid||n.pid===pid).filter(n=>{const h=ntNz(ntTitle(n)+" "+(n.st||"")+" "+(n.shots||[]).map(id=>{const x=ntShot(id);return x?x.code+" "+x.pipe:""}).join(" "));return tk.every(t=>h.includes(t))});
 const k=ntNz(q).trim();return L.sort((a,b)=>((a.hid?1:0)-(b.hid?1:0))||((ntNz(ntTitle(b)).startsWith(k)?1:0)-(ntNz(ntTitle(a)).startsWith(k)?1:0))||(b.m||"").localeCompare(a.m||"")).slice(0,30).map(n=>({n,dup:names[ntTitle(n)]>1}))}
function ntMnEl(){let e=document.getElementById("ntMn");if(!e){e=document.createElement("div");e.id="ntMn";e.setAttribute("role","listbox");e.hidden=true;document.body.appendChild(e);
 e.addEventListener("mousedown",ev=>ev.preventDefault());e.addEventListener("click",ev=>{const r=ev.target.closest(".ntmr");if(r&&ntMnS&&ntMnS.list[+r.dataset.i])ntMnPick(ntMnS.list[+r.dataset.i].n.id)})}return e}
function ntMnShow(){const e=ntMnEl(),m=ntMnS;if(!m||!m.list.length){e.hidden=true;return}
 e.innerHTML=m.list.map((x,i)=>`<div class="ntmr${i===m.ai?" on":""}" role="option" data-i="${i}"><span class="ntmx"><b>${esc(ntShort(x.n,40))}</b>${x.n.st?` · ${x.n.st}`:""}${(x.n.shots||[]).length?` · ${x.n.shots.length} shot`:""}${x.n.hid?" · Done":""}</span>${x.dup?`<small>${esc(ntPn(x.n.pid))}</small>`:""}</div>`).join("")+(m.multi?"":'<div class="ntmh">Chạm chip trong ô để bật/tắt “đợi OK”.</div>');
 e.hidden=false;const w=Math.min(innerWidth-16,360);e.style.width=w+"px";
 const s=getSelection();let r=s.rangeCount?s.getRangeAt(0).getBoundingClientRect():null;if(!r||(!r.width&&!r.height))r=m.ed.getBoundingClientRect();
 const vv=window.visualViewport,vh=vv?vv.height:innerHeight,off=vv?vv.offsetTop:0,h=e.offsetHeight;let top=r.bottom+6;if(top+h>off+vh-8)top=Math.max(off+8,r.top-h-6);
 e.style.top=top+"px";e.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+"px";const on=e.querySelector(".on");if(on)on.scrollIntoView({block:"nearest"})}
function ntMnClose(){ntMnS=null;const e=document.getElementById("ntMn");if(e)e.hidden=true}
function ntMnCheck(ed,pidFn,multi){const s=getSelection();if(!(s.rangeCount&&s.anchorNode&&ed.contains(s.anchorNode)&&s.anchorNode.nodeType===3)){ntMnClose();return}
 const t=s.anchorNode.nodeValue.slice(0,s.anchorOffset),m=/(^|[\s\u00a0])@([^@\n]{0,40})$/.exec(t);if(!m){ntMnClose();return}
 const list=ntMnSugs(m[2],pidFn());if(!list.length){ntMnClose();return}
 ntMnS={ed,node:s.anchorNode,start:m.index+m[1].length,end:s.anchorOffset,q:m[2],list,ai:0,multi:!!multi};ntMnShow()}
function ntMnPick(nid){const m=ntMnS;if(!m)return;const r=document.createRange();r.setStart(m.node,m.start);r.setEnd(m.node,m.end);r.deleteContents();
 const w=document.createElement("span");w.innerHTML=ntEdChipH(nid,false);const chip=w.firstChild,sp=document.createTextNode("\u00a0");r.insertNode(sp);r.insertNode(chip);
 const ed=m.ed;ntMnClose();ed.focus();const c=document.createRange();c.setStartAfter(sp);c.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(c);ed.dispatchEvent(new Event("input",{bubbles:true}))}
function ntMnBind(ed,pidFn,multi){if(ed._mn)return;ed._mn=1;
 ed.addEventListener("input",()=>ntMnCheck(ed,pidFn,multi));ed.addEventListener("click",()=>ntMnCheck(ed,pidFn,multi));
 ed.addEventListener("keydown",e=>{const m=ntMnS;
  if(m&&m.ed===ed&&m.list.length){if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();m.ai=(m.ai+(e.key==="ArrowDown"?1:-1)+m.list.length)%m.list.length;ntMnShow();return}
   if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();ntMnPick(m.list[m.ai].n.id);return}
   if(e.key==="Escape"){e.preventDefault();ntMnClose();return}}});
 ed.addEventListener("beforeinput",e=>{if(e.inputType!=="insertParagraph")return;const m=ntMnS;
  if(m&&m.ed===ed&&m.list.length){e.preventDefault();ntMnPick(m.list[m.ai].n.id)}else if(multi){e.preventDefault();document.execCommand("insertText",false,"\n")}});
 if(multi)ed.addEventListener("paste",e=>{e.preventDefault();document.execCommand("insertText",false,(e.clipboardData||window.clipboardData).getData("text"))})}
/* ô nội dung task (.rte có id kết thúc bằng T): gắn "@" khi được focus; dự án lấy theo form đang mở */
function ntTaskPid(ed){const id=ed.id;if(id==="pgT")return curP;if(id==="qT"){const s=document.getElementById("qP");return s?s.value:curP}
 if(id==="eT"){const p=S.projects.find(p=>(p.ms||[]).some(m=>m.id===editId));return p?p.id:curP}return curP}
document.addEventListener("focusin",e=>{const ed=e.target.closest&&e.target.closest(".rte");if(ed&&/T$/.test(ed.id))ntMnBind(ed,()=>ntTaskPid(ed),false)});
document.addEventListener("pointerdown",e=>{if(ntMnS&&!e.target.closest("#ntMn")&&!ntMnS.ed.contains(e.target))ntMnClose()});
document.addEventListener("click",e=>{const t=e.target;if(!t.closest)return;
 const x=t.closest(".nlx[data-nx]");if(x){const b=x.closest(".nlw").querySelector(".nlb");b.hidden=!b.hidden;x.setAttribute("aria-expanded",!b.hidden);x.textContent=b.hidden?"▾":"▴";e.stopPropagation();return}
 const ed=t.closest(".rte .nlk.ed");if(ed){const n=ntById(ed.dataset.nid);if(!n)return;if(ed.dataset.wait)delete ed.dataset.wait;else ed.dataset.wait="1";
  ed.textContent="@"+ntShort(n)+(ed.dataset.wait?" · đợi OK":"");return}
 const l=t.closest(".nlk[data-nid]:not(.ed)");if(l){const n=ntById(l.dataset.nid);if(n)NotesAPI.open(n.pid,n.id)}});

/* đăng ký module: đặt cuối file để mọi hàm phía trên đã được khai báo */
App.register({id:"notes",title:"Note",tab:false,mount(){
 ntKbInit();AppHooks.live=ntLive;AppHooks.hydrate=ntHydrate;AppHooks.badges=ntBadges;AppHooks.save.push(ntSync);
 const first=S.ntsh===undefined;ntSync();if(first)save();
 const dlg=document.createElement("div");dlg.className="bg";dlg.id="ntDlg";dlg.hidden=true;dlg.innerHTML='<div class="sheet" id="ntDlgB" role="dialog"></div>';dlg.addEventListener("click",e=>{if(e.target===dlg)ntDlgClose()});document.body.appendChild(dlg);
 AppHooks.projBar.push(p=>{const on=ntS.open&&ntS.pid===p.id;return `<div class="pseg" role="group" aria-label="Chế độ xem dự án"><button type="button" aria-pressed="${!on}" onclick="ntView('${p.id}',0)">Task</button><button type="button" aria-pressed="${on}" onclick="ntView('${p.id}',1)">Note</button></div>`});
 AppHooks.projPage.push(p=>{if(ntS.open&&ntS.pid!==p.id)ntS.open=false;return ntS.open&&ntS.pid===p.id?{html:ntPageH(p),after:ntAfter}:null});
 const t=document.querySelector('nav button[data-t="tasks"]');if(t)t.addEventListener("click",()=>{if(curP&&ntS.open)renderProj()});   /* chip live: vẽ lại khi quay về tab */
 if(curP)renderProj()}});
