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
const ntNow=()=>new Date().toISOString();
const ntPn=id=>{const p=S.projects.find(x=>x.id===id);return p?pname(p):"(dự án đã xóa)"};
const ntShot=id=>window.SCAPI?SCAPI.shot(id):null;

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
  (n.body?`<div class="ntb">${esc(n.body)}</div>`:"")+`</div>`}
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
 ntS.form=null;ntQ=null;save();renderProj()}
function ntMenu(b,id){closeMenu();const n=NT.find(x=>x.id===id);if(!n)return;
 const d=document.createElement("div");d.id="mnu";d.className="mnu ntmnu";
 d.innerHTML=`<button onclick="closeMenu();ntEdit('${id}')">Sửa</button><button onclick="closeMenu();ntHide('${id}')">${n.hid?"Đưa lên lại":"Xong, chuyển xuống Done"}</button><button class="mrd" onclick="closeMenu();ntDel('${id}')">Xóa</button>`;
 document.body.appendChild(d);const r=b.getBoundingClientRect(),w=d.offsetWidth;d.style.top=(r.bottom+scrollY+4)+"px";d.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right+scrollX-w))+"px"}
function ntHide(id){const n=NT.find(x=>x.id===id);if(!n)return;n.hid=!n.hid;n.m=ntNow();save();renderProj()}
function ntDel(id){const n=NT.find(x=>x.id===id);if(!n)return;if(!confirm("Xóa note này?\n"+ntNameTxt(n.nm).slice(0,80)))return;
 const i=NT.indexOf(n);NT.splice(i,1);save();renderProj()}

/* ---------- API cho module khác (tìm kiếm...) ---------- */
window.NotesAPI={all:()=>NT,nameText:ntNameTxt,open(pid,nid){const n=NT.find(x=>x.id===nid);ntS.pid=pid;ntS.open=true;ntS.form=null;if(n&&n.hid)ntS.doneOpen=true;
 openProject(pid);setTimeout(()=>{const e=document.querySelector('[data-nid="'+nid+'"]');if(e){e.scrollIntoView({block:"center",behavior:"smooth"});e.classList.add("flash");setTimeout(()=>e.classList.remove("flash"),1900)}},120)}};

App.register({id:"notes",title:"Note",tab:false,mount(){
 AppHooks.projBar.push(p=>`<button class="ghost ntbtn${ntS.open&&ntS.pid===p.id?" on":""}" onclick="ntToggle('${p.id}')">Note</button>`);
 AppHooks.projPage.push(p=>{if(ntS.open&&ntS.pid!==p.id)ntS.open=false;return ntS.open&&ntS.pid===p.id?{html:ntPageH(p),after:ntAfter}:null});
 const t=document.querySelector('nav button[data-t="tasks"]');if(t)t.addEventListener("click",()=>{if(curP&&ntS.open)renderProj()});   /* chip live: vẽ lại khi quay về tab */
 if(curP)renderProj()}});
