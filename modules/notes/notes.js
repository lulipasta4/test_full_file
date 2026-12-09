/* =====================================================================
   MODULE: Note (id: notes)  — trang Note trong "Theo dự án"
   - Dữ liệu: S.notes (trong kho chung nên đi theo sao lưu).
     Note = {id,pid,nm:[{t:"chữ"}|{s:"shotId"}|{f:"chip chữ tự do"}],st,body,hid(=Done),c,m,shots:[shotId],hist:[{d,from,to,src}]}
   - shotId = "projectId|taskId|SHOTCODE" (lấy từ Counting qua window.SCAPI; status luôn đọc trực tiếp từ Counting, không lưu bản sao).
   - Quy ước: tên hàm/biến toàn cục của module này bắt đầu bằng "nt".
   ===================================================================== */
const NT=App.ns("notes",[]);
const NT_ST=["Đang làm","Đã OK","Sửa","Omit","Chờ gửi","Đã nhận","Gửi lại"];
const NT_CL={"Đang làm":"doing","Đã OK":"ok","Sửa":"fix","Omit":"omit","Chờ gửi":"wait","Đã nhận":"recv","Gửi lại":"resend"};
const ntS={pid:null,open:false,form:null,doneOpen:true};   /* form: {id|null, nm:[], st:"", body:""} (bản nháp, giữ khi vẽ lại) */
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
function ntDraft(){const f=ntS.form,ed=document.getElementById("ntNm");if(!f||!ed)return;f.nm=ntSer(ed);const b=document.getElementById("ntBody");if(b)f.body=b.value}

/* ---------- trang Note ---------- */
function ntList_(pid){return NT.filter(n=>n.pid===pid).sort((a,b)=>(b.m||b.c||"").localeCompare(a.m||a.c||""))}
function ntCardH(n){const cl=NT_CL[n.st];
 return `<div class="ntcard${n.hid?" hid":""}" data-nid="${n.id}"><div class="nth"><div class="ntn">${ntNameH(n.nm)}</div><div class="ntr">${n.st?`<span class="ntst ${cl}">${n.st}</span>`:""}<button class="ntm" aria-label="Tùy chọn note" onclick="ntMenu(this,'${n.id}')">⋮</button></div></div>`+
  (n.body?`<div class="ntb">${esc(n.body)}</div>`:"")+ntActsH(n)+ntUseH(n)+`</div>`}
/* hàng nút chỉ hiện khi note có shot hợp lệ (đã nhập ở trang Counting) */
const ntValid=n=>(n.shots||[]).map(ntShot).filter(Boolean);
function ntDir(n,sh){if(n.st==="Đã OK")return"up";if(n.st==="Sửa"||n.st==="Gửi lại")return"down";return sh.some(x=>x.lab==="wip")?"up":"down"}
function ntActsH(n){const sh=ntValid(n);if(!sh.length)return"";const up=ntDir(n,sh)==="up";
 return `<div class="ntacts"><button class="ghost" onclick="ntCnt('${n.id}')">Counting: ${up?"wip → fin":"fin → wip"}</button><button class="ghost" onclick="ntOpenTask('${n.id}')">Mở task</button></div>`}
function ntUsage(nid){const o=[];S.projects.forEach(p=>(p.ms||[]).forEach(m=>{if((m.t||"").includes('data-nid="'+nid+'"'))o.push({p,m})}));return o}
const ntUseH=n=>`<button class="ntuse" onclick="ntUse('${n.id}')">Được dùng ở: ${ntUsage(n.id).length} task, ${(n.shots||[]).length} shot</button>`;
function ntFormH(){const f=ntS.form;
 return `<div class="ntform"><div class="ntlb">Tên note</div><div class="ntwrap"><div class="ntin" id="ntNm" contenteditable="true" role="textbox" aria-label="Tên note" data-ph="Tên note (gõ [ để gắn shot)">${ntNameH(f.nm,true)}</div><div class="ntsg" id="ntSg" role="listbox" hidden></div></div>
 <div class="ntlb">Trạng thái (không bắt buộc)</div><div class="ntsts">${NT_ST.map(s=>`<button type="button" class="ntsc ${NT_CL[s]}${f.st===s?" on":""}" aria-pressed="${f.st===s}" onclick="ntSetSt('${s}')">${s}</button>`).join("")}</div>
 <div class="ntlb">Nội dung</div><textarea id="ntBody" rows="4" placeholder="Nội dung (nhập tự do)" oninput="ntDraft()">${esc(f.body)}</textarea>
 <div class="err ntErr" id="ntErr"></div><div class="ntact"><button class="ghost" onclick="ntCancel()">Hủy</button><button class="btn" onclick="ntSave()">Lưu</button></div></div>`}
function ntPageH(p){const L=ntList_(p.id),A=L.filter(n=>!n.hid),D=L.filter(n=>n.hid);
 return `<div class="nthead"><h3>Note</h3><button class="btn" onclick="ntAdd()">+ Add</button></div>`+
  (ntS.form?ntFormH():"")+
  (A.map(ntCardH).join("")||`<div class="empty">${D.length?"Không còn note đang làm.":"Chưa có note nào. Bấm + Add để tạo."}</div>`)+
  (D.length?`<button class="ntdh" aria-expanded="${ntS.doneOpen}" onclick="ntS.doneOpen=!ntS.doneOpen;renderProj()"><span>Done · ${D.length}</span><i class="ntcv${ntS.doneOpen?" up":""}"></i></button>`+(ntS.doneOpen?D.map(ntCardH).join(""):""):"")}
function ntAfter(){const ed=document.getElementById("ntNm");if(!ed)return;
 ed.addEventListener("input",()=>{ntDraft();ntCheck()});ed.addEventListener("keydown",ntKey);ed.addEventListener("keyup",e=>{if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key))ntCheck()});
 ed.addEventListener("click",ntCheck);
 ed.addEventListener("paste",e=>{e.preventDefault();const t=(e.clipboardData||window.clipboardData).getData("text").replace(/\s+/g," ");document.execCommand("insertText",false,t)});
 const sg=document.getElementById("ntSg");sg.addEventListener("mousedown",e=>e.preventDefault());
 sg.addEventListener("click",e=>{const r=e.target.closest(".ntsr");if(!r)return;if(r.dataset.free)ntFree(ntQ?ntQ.q:"");else if(ntList[+r.dataset.i])ntPick(ntList[+r.dataset.i].id)});
 ed.addEventListener("beforeinput",e=>{if(e.inputType==="insertParagraph"){e.preventDefault();if(ntQ&&ntQ.q.trim()&&!ntList.length)ntFree(ntQ.q);else if(ntQ&&ntList.length)ntPick(ntList[ntAi].id)}});
 if(ntS.form.fresh){ntS.form.fresh=false;ed.focus()}}
document.addEventListener("pointerdown",e=>{if(ntQ&&!e.target.closest("#ntSg,#ntNm")){ntQ=null;ntShowSg()}});

function ntToggle(pid){const same=ntS.open&&ntS.pid===pid;ntS.open=!same;ntS.pid=pid;ntS.form=null;renderProj()}
function ntAdd(){ntS.form={id:null,nm:[],st:"",body:"",fresh:true};renderProj()}
function ntEdit(id){const n=NT.find(x=>x.id===id);if(!n)return;ntS.form={id,nm:JSON.parse(JSON.stringify(n.nm)),st:n.st||"",body:n.body||"",fresh:true};renderProj();
 const e=document.querySelector(".ntform");if(e)e.scrollIntoView({block:"start",behavior:"smooth"})}
function ntCancel(){ntS.form=null;ntQ=null;renderProj()}
function ntSetSt(s){const f=ntS.form;ntDraft();f.st=f.st===s?"":s;document.querySelectorAll(".ntsc").forEach(b=>{const on=b.textContent===f.st;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)})}
function ntSave(){ntDraft();const f=ntS.form,er=document.getElementById("ntErr");
 if(!f.nm.length||!f.nm.some(x=>x.s||x.f!==undefined||(x.t||"").trim())){er.textContent="Tên note không được để trống.";return}
 const t=ntNow(),shots=ntShotsOf(f.nm);
 if(f.id){const n=NT.find(x=>x.id===f.id);if(!n){ntCancel();return}
  if((n.st||"")!==(f.st||""))(n.hist=n.hist||[]).push({d:t,from:n.st||"—",to:f.st||"—",src:"sửa thủ công"});
  n.nm=f.nm;n.shots=shots;n.st=f.st;n.body=f.body.trim();n.m=t}
 else NT.push({id:"n_"+uid(),pid:ntS.pid,nm:f.nm,shots,st:f.st,body:f.body.trim(),hid:false,c:t,m:t,hist:f.st?[{d:t,from:"—",to:f.st,src:"tạo mới"}]:[]});
 ntS.form=null;ntQ=null;save();ntR()}
function ntMenu(b,id){closeMenu();const n=NT.find(x=>x.id===id);if(!n)return;
 const d=document.createElement("div");d.id="mnu";d.className="mnu ntmnu";
 d.innerHTML=`<button onclick="closeMenu();ntEdit('${id}')">Sửa</button><button class="mrd" onclick="closeMenu();ntDel('${id}')">Xóa</button><button onclick="closeMenu();ntHide('${id}')">${n.hid?"Đưa lên lại":"Done"}</button>`;
 document.body.appendChild(d);const r=b.getBoundingClientRect(),w=d.offsetWidth;d.style.top=(r.bottom+scrollY+4)+"px";d.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right+scrollX-w))+"px"}
function ntHide(id){const n=NT.find(x=>x.id===id);if(!n)return;n.hid=!n.hid;n.m=ntNow();save();ntR()}
function ntDel(id){const n=NT.find(x=>x.id===id);if(!n)return;if(!confirm("Xóa note này?\n"+ntNameTxt(n.nm).slice(0,80)))return;
 const i=NT.indexOf(n);NT.splice(i,1);save();ntR()}

/* ---------- API cho module khác (tìm kiếm...) ---------- */
window.NotesAPI={all:()=>NT,nameText:ntNameTxt,refH:ntRefH,edH:ntEdSegs,serMulti:ntSerMulti,bind:ntMnBind,plainT:ntPlainT,open(pid,nid){const n=NT.find(x=>x.id===nid);ntS.pid=pid;ntS.open=true;ntS.form=null;if(n&&n.hid)ntS.doneOpen=true;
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
 return `<span class="nlw"><span class="nlk ${n.st?NT_CL[n.st]:""}" data-nid="${nid}" role="button" tabindex="0">@${esc(ntShort(n))}${ntSt(n)}${n.hid?" · Done":""}</span>${wait?`<span class="nlwt">đợi OK</span>`:""}<button type="button" class="nlx" data-nx aria-expanded="false" aria-label="Xem nội dung note">▾</button><span class="nlb" hidden>${n.body?esc(n.body):"(không có nội dung)"}</span></span>`}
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
 return `<div class="ntref"><button type="button" class="ntrh ${n.st?NT_CL[n.st]:""}" onclick="NotesAPI.open('${n.pid}','${n.id}')">@ ${esc(ntShort(n,60))}${ntSt(n)}${n.hid?" · Done":""}</button>${n.body?`<div class="ntrb">${esc(n.body)}</div>`:""}</div>`}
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
 AppHooks.live=ntLive;AppHooks.hydrate=ntHydrate;AppHooks.badges=ntBadges;AppHooks.save.push(ntSync);
 const first=S.ntsh===undefined;ntSync();if(first)save();
 const dlg=document.createElement("div");dlg.className="bg";dlg.id="ntDlg";dlg.hidden=true;dlg.innerHTML='<div class="sheet" id="ntDlgB" role="dialog"></div>';dlg.addEventListener("click",e=>{if(e.target===dlg)ntDlgClose()});document.body.appendChild(dlg);
 AppHooks.projBar.push(p=>`<button class="ghost ntbtn${ntS.open&&ntS.pid===p.id?" on":""}" onclick="ntToggle('${p.id}')">Note</button>`);
 AppHooks.projPage.push(p=>{if(ntS.open&&ntS.pid!==p.id)ntS.open=false;return ntS.open&&ntS.pid===p.id?{html:ntPageH(p),after:ntAfter}:null});
 const t=document.querySelector('nav button[data-t="tasks"]');if(t)t.addEventListener("click",()=>{if(curP&&ntS.open)renderProj()});   /* chip live: vẽ lại khi quay về tab */
 if(curP)renderProj()}});
