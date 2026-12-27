/* =====================================================================
   MODULE: Shot Counting   (id: counting)
   - Dữ liệu lưu ở S.sc (qua App.ns). Giao diện + logic nằm hoàn toàn trong file này.
   - Quy ước: mọi tên hàm/biến toàn cục của module này bắt đầu bằng "sc" (hoặc là tên
     engine nội bộ) để không trùng với module khác.
   - Core chỉ cần module gọi App.register(...) ở cuối file.
   ===================================================================== */
const SC=App.ns("sc",{tasks:[{id:"t_comp",name:"COMP",br:[{id:"b_comp",name:"comp"},{id:"b_rem",name:"remove"}]},{id:"t_matte",name:"MATTE",br:[],special:"matte"},{id:"t_roto",name:"ROTO",br:[]},{id:"t_mm",name:"MM",br:[]}],batches:[],events:[],quarters:[],seq:0});SC.tasks.forEach(t=>{t.br=t.br||[]});SC.batches.forEach(b=>{if(b.pid===undefined)b.pid=""});
/* Migrate quý kiểu cũ (khoảng ngày chung, có cờ locked) sang quý theo dự án: mỗi quý = 1 dự án + danh sách id đợt (bids). Dữ liệu từng đợt/sự kiện không bị đụng tới. */
(function(){if(SC.quarters.every(q=>Array.isArray(q.bids)))return;const nq=[];
 SC.quarters.forEach(q=>{if(Array.isArray(q.bids)){nq.push(q);return}
  const g={};SC.batches.forEach(b=>{if(b.date>=q.start&&b.date<=q.end)(g[b.pid||""]=g[b.pid||""]||[]).push(b.id)});
  Object.keys(g).forEach(p=>nq.push({id:"q_"+uid(),name:q.name,start:q.start,end:q.end,pid:p,bids:g[p]}))});
 SC.quarters=nq;save()})();
SC.cfg=SC.cfg||{};SC.pn=SC.pn||{};   /* SC.pn[projectId] = ô Note đầu project: [{t:"chữ"}|{n:"noteId"}] */
let R,scF={view:"project",hist:false,hp:"",open:{},pne:""},U={},scEd=null,an=null;
const SCC={"WORK":"#3E6FB0","FINISH":"#5E8A5A","OMIT (후)":"#C5993E","OMIT (전)":"#8D5C2F","ON HOLD":"#7A8794"};
/*ENGINE-START*/
const STS=["WORK","FINISH","OMIT (후)","OMIT (전)","ON HOLD"],OTH=STS.slice(1);
const scT=id=>SC.tasks.find(t=>t.id===id);
const tName=id=>{const t=scT(id);return t?t.name:"?"};
const bName=(tid,bid)=>{const t=scT(tid),b=t&&t.br.find(x=>x.id===bid);return b?b.name:""};
const cellName=(tid,bid)=>tName(tid)+(bid==="_"?"":"/"+bName(tid,bid));
const K=(t,b)=>t+"|"+b;
const nId=(c,s)=>{let k=0;for(const x in c.sh)if(c.sh[x].st===s)k++;return k};
const stat=(c,s)=>s==="WORK"?c.n-OTH.reduce((a,t)=>a+(c.u[t]||0)+nId(c,t),0):(c.u[s]||0)+nId(c,s);
const unidW=c=>c.n-Object.keys(c.sh).length-OTH.reduce((a,t)=>a+(c.u[t]||0),0);
function replay(evs){
 const B={},bad={},from={};
 const mk=(bid,k)=>{const b=B[bid];return b.items[k]||(b.items[k]={n:0,u:{},ent:{},sh:{}})};
 const dup=(bid,tid,cd)=>Object.keys(B[bid].items).some(k=>k.startsWith(tid+"|")&&B[bid].items[k].sh[cd]);
 const step=ev=>{
  if(ev.type==="add"){const seen=new Set();
    for(const k in(ev.codes||{})){const tid=k.split("|")[0],L=ev.codes[k]||[];
     if(L.length>(ev.items[k]||0))return"Số Shot Code nhiều hơn số lượng ("+cellName(tid,k.split("|")[1])+")";
     for(const x of L){if(seen.has(k+"#"+x.c)||(B[ev.batchId]&&dup(ev.batchId,tid,x.c)))return"Shot Code đã ghi nhận: "+x.c;seen.add(k+"#"+x.c)}}
    const b=B[ev.batchId]||(B[ev.batchId]={total:0,items:{},tn:{}});b.total+=ev.total||0;for(const k in ev.items)mk(ev.batchId,k).n+=ev.items[k];
    for(const k in(ev.codes||{}))ev.codes[k].forEach(x=>{mk(ev.batchId,k).sh[x.c]={st:"WORK",link:"",omit:"",note:"",frame:x.f||"",rn:x.n||"",hist:[{ev:ev.id,from:"(ADD)",to:"WORK"}]}});
    for(const t in(ev.tnote||{}))if(ev.tnote[t])((b.tn=b.tn||{})[t]=b.tn[t]||[]).push(ev.tnote[t]);return null}
  const b=B[ev.batchId];if(!b)return"Chưa có đợt nhận (ADD) cho ngày này";
  if(ev.type==="chg"){const seen=new Set();let any=false;
   for(const bid in ev.parts){const p=ev.parts[bid];if(!p.n)continue;any=true;const c=b.items[K(ev.tid,bid)];
    if(!c)return"Pipeline/nhánh chưa có trong đợt nhận";
    if(p.codes.length&&p.codes.length!==p.n)return"Số Shot Code không khớp số lượng ("+cellName(ev.tid,bid)+")";
    if(ev.status==="WORK"&&!p.codes.length)return"WORK: cần Shot Code (không có gì để thay đổi)";
    for(const cd of p.codes){if(seen.has(cd)||dup(ev.batchId,ev.tid,cd))return"Shot Code đã ghi nhận: "+cd;seen.add(cd)}
    if(p.n>unidW(c))return"Vượt số lượng WORK còn lại ("+unidW(c)+") ở "+cellName(ev.tid,bid)}
   if(!any)return"Chưa nhập số lượng";
   for(const bid in ev.parts){const p=ev.parts[bid];if(!p.n)continue;const c=b.items[K(ev.tid,bid)];
    if(p.codes.length)p.codes.forEach(cd=>c.sh[cd]={st:ev.status,link:ev.link||"",omit:ev.omit||"",note:ev.note||"",hist:[{ev:ev.id,from:"WORK",to:ev.status}]});
    else{c.u[ev.status]=(c.u[ev.status]||0)+p.n;(c.ent[ev.status]=c.ent[ev.status]||[]).push({n:p.n,link:ev.link||"",omit:ev.omit||"",note:ev.note||"",ev:ev.id})}}
   return null}
  if(ev.type==="rechg"){if(!ev.moves.length)return"Chưa chọn shot nào";const seen=new Set(),fr=[];
   for(const m of ev.moves){const c=b.items[K(m.tid,m.bid)],sh=c&&c.sh[m.code],key=K(m.tid,m.bid)+m.code;
    if(!sh)return"Không tìm thấy Shot Code "+m.code+" ("+cellName(m.tid,m.bid)+")";
    if(seen.has(key))return"Shot Code chọn trùng: "+m.code;seen.add(key);
    if(sh.st===ev.to)return m.code+" đã ở trạng thái "+ev.to;fr.push(sh.st)}
   from[ev.id]=fr;
   ev.moves.forEach(m=>{const sh=b.items[K(m.tid,m.bid)].sh[m.code];sh.hist.push({ev:ev.id,from:sh.st,to:ev.to});sh.st=ev.to;sh.link=ev.link||"";sh.omit=ev.omit||"";sh.note=ev.note||""});return null}
  if(ev.type==="assign"){const c=b.items[K(ev.tid,ev.bid)];if(!c)return"Pipeline/nhánh chưa có trong đợt nhận";
   const pool=ev.status==="WORK"?unidW(c):(c.u[ev.status]||0);
   if(!ev.codes.length)return"Chưa có Shot Code";if(ev.codes.length>pool)return"Chỉ còn "+pool+" shot chưa định danh ở "+ev.status;
   for(const cd of ev.codes)if(dup(ev.batchId,ev.tid,cd))return"Shot Code đã ghi nhận: "+cd;
   ev.codes.forEach(cd=>{let inf={link:"",omit:"",note:""};
    if(ev.status!=="WORK"){const e=(c.ent[ev.status]||[]).find(x=>x.n>0);if(e){e.n--;inf={link:e.link,omit:e.omit,note:e.note}}c.u[ev.status]--}
    c.sh[cd]={st:ev.status,...inf,hist:[{ev:ev.id,from:"(chưa định danh)",to:ev.status}]}});return null}
  return"Loại thao tác không hợp lệ"};
 for(const ev of evs){const e=step(ev);if(e)bad[ev.id]=e}
 return{B,bad,from}}
function agg(b){const r={total:b.total,sts:Object.fromEntries(STS.map(s=>[s,0])),cnt:0,mc:0,tk:{}};
 for(const k in b.items){const tid=k.split("|")[0],t=scT(tid),c=b.items[k];r.tk[tid]=(r.tk[tid]||0)+c.n;
  for(const s of STS)r.sts[s]+=stat(c,s);
  const w=stat(c,"WORK"),f=stat(c,"FINISH");
  const n=w+f+stat(c,"OMIT (후)");   /* count của status = WORK + FINISH + OMIT (후); không tính OMIT (전), ON HOLD */
  if(t&&t.special==="matte")r.mc+=n;else r.cnt+=n}   /* COUNTING = tổng count các task trừ matte; MATTE COUNTING = count của task matte */
 return r}
/*ENGINE-END*/

const TYL={add:"ADD",chg:"UPDATE · 변경",rechg:"UPDATE · 재변경",assign:"재변경 · Gán code"};
const mkEv=o=>({id:"e_"+uid(),seq:++SC.seq,ts:new Date().toISOString(),...o});
const batchOn=(d,p)=>SC.batches.find(b=>b.date===d&&(b.pid||"")===(p||""));
const ensureBatch=(d,p)=>{let b=batchOn(d,p);if(!b){b={id:"bt_"+uid(),date:d,pid:p||""};SC.batches.push(b)}return b};
const bDate=id=>{const b=SC.batches.find(x=>x.id===id);return b?b.date:""};
const parseRaw=v=>(v||"").toUpperCase().split(/[\s,;]+/).filter(Boolean);
const fbr=(t,ev)=>{let l=t.br.filter(b=>!b.hide||(ev&&ev.items[K(t.id,b.id)]));if(ev&&ev.items[K(t.id,"_")]&&t.br.length)l=[{id:"_",name:""},...l];return l.length?l:[{id:"_",name:""}]};
const fts=d=>new Date(d).toLocaleString("vi-VN");
function scOpen(h){if(h!==undefined)$("scmb").innerHTML=h;$("scm").hidden=false}
function scClose(){$("scm").hidden=true;scEd=null;an=null}
function grab(){document.querySelectorAll("#scmb input[id],#scmb select[id],#scmb textarea[id]").forEach(e=>{U[e.id]=e.type==="checkbox"?e.checked:e.value})}
function restore(){for(const k in U){const e=document.getElementById(k);if(!e)continue;if(e.type==="checkbox")e.checked=!!U[k];else e.value=U[k]}}
const errS=m=>{const e=$("scErr");if(e)e.textContent=m};

/* ---- trang chính ---- */
function evSum(e){const d=(scD(bDate(e.batchId))||"?")+" · "+pn(bPid(e.batchId));
 if(e.type==="add"){const tk={};for(const k in e.items){const[t,b]=k.split("|");(tk[t]=tk[t]||[]).push([b,e.items[k]])}
  return d+" · 총 "+e.total+(Object.keys(tk).length?" · ":"")+Object.keys(tk).map(t=>tName(t)+" "+tk[t].reduce((a,x)=>a+x[1],0)+(tk[t].length>1||tk[t][0][0]!=="_"?" ("+tk[t].map(x=>bName(t,x[0])+" "+x[1]).join(", ")+")":"")).join(", ")}
 if(e.type==="chg")return d+" · "+e.status+" · "+tName(e.tid)+": "+Object.keys(e.parts).filter(b=>e.parts[b].n).map(b=>(b==="_"?"":bName(e.tid,b)+" ")+e.parts[b].n).join(", ");
 if(e.type==="rechg")return d+" · "+e.moves.map(m=>m.code).join(", ")+" → "+e.to;
 return d+" · Gán "+e.codes.join(", ")+" ("+cellName(e.tid,e.bid)+" · "+e.status+")"}
/* ---- API cho module khác (Note...): shot = project|pipeline|code; nguồn status duy nhất là Counting ---- */
const scLab=st=>st==="WORK"?"wip":st==="FINISH"?"fin":String(st||"").toLowerCase();
let scShC={k:"",v:{}};
function scShots(){const k=SC.events.map(e=>e.id+(e.edited||"")).join(",")+"|"+SC.batches.length;if(scShC.k===k)return scShC.v;
 const R2=replay(SC.events),out={};
 SC.batches.filter(b=>R2.B[b.id]).slice().sort((a,b)=>a.date.localeCompare(b.date)).forEach(b=>{const it=R2.B[b.id].items;
  for(const key in it){const [tid,cb]=key.split("|"),c=it[key];for(const code in c.sh){const id=(b.pid||"")+"|"+tid+"|"+code;
   out[id]={id,pid:b.pid||"",tid,cb,code,pipe:tName(tid).toUpperCase(),st:c.sh[code].st,lab:scLab(c.sh[code].st),bid:b.id,date:b.date}}}});
 scShC={k,v:out};return out}
/* đổi status nhiều shot cùng lúc (tạo thao tác 재변경 trong History, có kiểm tra phụ thuộc như UPDATE) */
function scSetStatus(ids,toLab){const to=toLab==="fin"?"FINISH":"WORK",all=scShots(),by={};
 ids.forEach(id=>{const x=all[id];if(x&&x.lab!==toLab)(by[x.bid]=by[x.bid]||[]).push(x)});
 const evs=Object.keys(by).map(bid=>mkEv({batchId:bid,type:"rechg",moves:by[bid].map(x=>({tid:x.tid,bid:x.cb,code:x.code})),to,link:"",omit:"",note:"Đổi từ Note"}));
 if(!evs.length)return{ok:false,msg:"Không có shot nào cần đổi."};
 let msg="";const ok=scCommit([...SC.events,...evs],evs.map(e=>e.id),m=>{msg=m});return{ok,msg}}
window.SCAPI={shots:scShots,shot:id=>scShots()[id]||null,lab:scLab,setStatus:scSetStatus};
/* ---- tiện ích giao diện ---- */
const scD=i=>i?(+i.slice(8))+"/"+(+i.slice(5,7))+"/"+i.slice(0,4):"";
const pv=v=>v==="_"?"":(v||"");
const pById=id=>S.projects.find(p=>p.id===id);
const pn=id=>{const p=pById(id);return p?pname(p):(id?"(dự án đã xóa)":"Chưa gán dự án")};
const pTag=id=>{const p=pById(id);return `<span class="scpj">${p?dotH(p):""}<span>${esc(pn(id))}</span></span>`};
const bPid=id=>{const b=SC.batches.find(x=>x.id===id);return b?b.pid||"":""};
const pOpts=(sel,legacy)=>{const A=act().slice();if(sel&&sel!=="_"&&!A.some(p=>p.id===sel)){const p=pById(sel);if(p)A.push(p)}
 return A.map(p=>`<option value="${p.id}"${sel===p.id?" selected":""}>${esc(pname(p))}</option>`).join("")+(legacy?`<option value="_"${sel==="_"?" selected":""}>Chưa gán dự án</option>`:"")};
const scDefP=()=>{const a=act();return a.some(p=>p.id===SC.lastP)?SC.lastP:(a[0]?a[0].id:"")};
const selBt=B=>SC.batches.find(b=>b.date===U.uD&&(b.pid||"")===pv(U.uP||"")&&B[b.id]);
const isOpen=(k,def)=>scF.open[k]===undefined?def:scF.open[k];
function scTg(k,def){scF.open[k]=!isOpen(k,def);renderSC()}
const SCI={plus:'<path d="M12 5v14M5 12h14"/>',ref:'<path d="M20 11a8 8 0 0 0-14.9-3M4 5v3.5h3.5M4 13a8 8 0 0 0 14.9 3M20 19v-3.5h-3.5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',fil:'<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 pen:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'};
const svg=n=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SCI[n]}</svg>`;
const scIb=(ic,lbl,fn,cls)=>`<button class="scib${cls?" "+cls:""}" aria-label="${lbl}" title="${lbl}" onclick="${fn}">${svg(ic)}</button>`;
const chip=(key,def,label,cls)=>{const o=isOpen(key,def);return `<button class="scch${cls?" "+cls:""}${o?" on":""}" aria-expanded="${o}" onclick="scTg('${key}',${def})">${label}<i class="chv"></i></button>`};

/* ---- dữ liệu hiển thị ---- */
const cntOf=(tid,c)=>stat(c,"WORK")+stat(c,"FINISH")+stat(c,"OMIT (후)");
function tasksOf(bid){const by={};Object.keys(R.B[bid].items).forEach(k=>{const[t,br]=k.split("|");(by[t]=by[t]||[]).push([br,R.B[bid].items[k]])});
 const ord=SC.tasks.map(t=>t.id).filter(t=>by[t]);Object.keys(by).forEach(t=>{if(!ord.includes(t))ord.push(t)});
 return ord.map(tid=>{const t=scT(tid);return[tid,by[tid].sort((x,y)=>(t?t.br.findIndex(q=>q.id===x[0]):0)-(t?t.br.findIndex(q=>q.id===y[0]):0))]})}
/* chi tiết (code / date / link / note) của 1 status trong 1 ô; WORK không có chi tiết */
function dInfo(c,s){const o=[];
 Object.keys(c.sh).filter(k=>c.sh[k].st===s).forEach(k=>o.push({code:k,frame:c.sh[k].frame,rn:c.sh[k].rn,omit:c.sh[k].omit,link:c.sh[k].link,note:c.sh[k].note}));
 (c.ent[s]||[]).filter(e=>e.n>0&&(e.link||e.omit||e.note)).forEach(e=>o.push({n:e.n,omit:e.omit,link:e.link,note:e.note}));return o}
const kv2=(k,v)=>`<div class="sck">${k}</div><div class="scv">${v}</div>`;
const dtH=A=>`<div class="scdt">`+A.map(x=>`<div class="scdi">`+(x.code?kv2("code",esc(x.code)):kv2("shot",x.n+" shot chưa định danh"))+(x.frame?kv2("frame",esc(x.frame)):"")+(x.rn?kv2("note · ADD",esc(x.rn)):"")+(x.omit?kv2("date",scD(x.omit)):"")+(x.link?kv2("link",esc(x.link)):"")+(x.note?kv2("note",esc(x.note)):"")+`</div>`).join("")+`</div>`;
const numH=(key,n,A,red)=>A.length?chip(key,false,n,"num"+(red?" scred":"")):`<b class="scn${red?" scred":""}">${n}</b>`;
const detOf=(key,A)=>A.length&&isOpen(key,false)?dtH(A):"";
const brN=(tid,br)=>br==="_"?"(không nhánh)":esc(bName(tid,br));

/* Task → status → nhánh → chi tiết */
function taskH(bid,tid,arr){
 const t=scT(tid),tot=arr.reduce((a,x)=>a+x[1].n,0),cnt=arr.reduce((a,x)=>a+cntOf(tid,x[1]),0),key=`t|${bid}|${tid}`;
 const head=`<div class="sctk"><span class="scbul"></span>${chip(key,true,esc(tName(tid)),"big")}<b class="sctot">${tot}</b><span class="sccnt">${t&&t.special==="matte"?"matte count":"count"}: <b>${cnt}</b></span></div>`;
 if(!isOpen(key,true))return `<div class="sctw">${head}</div>`;
 const tn=(R.B[bid].tn||{})[tid];let body=tn?`<div class="sctn">Note: ${esc(tn.join(" · "))}</div>`:"";
 STS.forEach(s=>{
  const cells=arr.filter(x=>stat(x[1],s)>0);if(!cells.length)return;
  const sum=cells.reduce((a,x)=>a+stat(x[1],s),0),red=s.startsWith("OMIT"),single=cells.length===1&&cells[0][0]==="_",nm=s.toLowerCase();
  if(s==="WORK"){const k2=`w|${bid}|${tid}`;
   const wA=single?dInfo(cells[0][1],"WORK"):[],wk=`d|${bid}|${tid}|_|WORK|k`;
   body+=`<div class="scst">${single?`<span class="scsn">${nm}</span>`:chip(k2,true,nm,"")}${single?numH(wk,sum,wA,false):`<b class="scn">${sum}</b>`}</div>`+(single?detOf(wk,wA):"");
   if(!single&&isOpen(k2,true))body+=`<div class="scbr">`+cells.map(([br,c])=>`<div class="scr"><span>${brN(tid,br)}</span><b class="scn">${stat(c,s)}</b></div>`).join("")+`</div>`;
   return}
  if(single){const A=dInfo(cells[0][1],s),dk=`d|${bid}|${tid}|_|${s}|k`;
   body+=`<div class="scst"><span class="scsn">${nm}</span>${numH(dk,sum,A,red)}</div>`+detOf(dk,A);return}
  body+=`<div class="scst"><span class="scsn">${nm}</span><b class="scn${red?" scred":""}">${sum}</b></div><div class="scbr">`+cells.map(([br,c])=>{const A=dInfo(c,s),dk=`d|${bid}|${tid}|${br}|${s}|k`;
   return `<div class="scr"><span>${brN(tid,br)}</span>${numH(dk,stat(c,s),A,false)}</div>`+detOf(dk,A)}).join("")+`</div>`});
 return `<div class="sctw">${head}<div class="scbody">${body}</div></div>`}
/* Status → task/nhánh → chi tiết */
function statusSecH(bid,tasks){let h="";
 STS.forEach(s=>{const rows=[];tasks.forEach(([tid,arr])=>arr.forEach(([br,c])=>{const v=stat(c,s);if(v>0)rows.push({tid,br,c,v})}));
  if(!rows.length)return;const sum=rows.reduce((a,x)=>a+x.v,0),key=`ss|${bid}|${s}`;
  h+=`<div class="sctk"><span class="scbul" style="background:${SCC[s]}"></span>${chip(key,false,s.toLowerCase(),"big")}<b class="sctot${s.startsWith("OMIT")?" scred":""}">${sum}</b></div>`;
  if(isOpen(key,false))h+=`<div class="scbr">`+rows.map(x=>{const A=dInfo(x.c,s),dk=`d|${bid}|${x.tid}|${x.br}|${s}|s`;return `<div class="scr"><span>${esc(cellName(x.tid,x.br))}</span>${numH(dk,x.v,A,false)}</div>`+detOf(dk,A)}).join("")+`</div>`});
 return h||'<div class="empty">Chưa có dữ liệu.</div>'}
/* thẻ 1 đợt nhận */
function batchH(b,badge){
 const B=R.B[b.id],key="b|"+b.id,o=isOpen(key,false);
 let h=`<div class="bc"><div class="bh"><button class="bhb" aria-expanded="${o}" onclick="scTg('${key}',false)"><span class="scl2"><span class="scrc${o?" on":""}"><i class="chv"></i></span><span class="scdate">입고 날짜 <b>${scD(b.date)}</b></span></span><span class="sctotal">입고 분량 <b>${B.total}</b></span></button></div>${badge||""}`;
 if(o){const a=ovAgg([b.id]),tasks=tasksOf(b.id),ks="bs|"+b.id,kt="bt|"+b.id,sn=STS.reduce((s,x)=>s+a.sts[x],0);
  h+=ovH(a)+`<div class="scsecs"><div class="scsec">${chip(ks,false,"Status","wide")}<span class="scpill">${sn} shots</span></div>${isOpen(ks,false)?`<div class="scsb">${statusSecH(b.id,tasks)}</div>`:""}`+
   `<div class="scsec">${chip(kt,true,"Pipeline","wide")}</div>${isOpen(kt,true)?`<div class="scsb">${tasks.map(([tid,arr])=>taskH(b.id,tid,arr)).join("")||'<div class="empty">Chưa có Pipeline trong đợt này.</div>'}</div>`:""}</div>`}
 return h+`</div>`}

/* ---- Tổng quan (Pipeline + Status), tính tự động từ dữ liệu thật ---- */
const SB=[{k:"fin",l:"fin"},{k:"wip",l:"wip"},{k:"nocg",l:"omit/nocg (work)"},{k:"hold",l:"omit/onhold (nowork)",no:1}];
/* fin = FINISH · wip = WORK · omit/nocg (work) = OMIT (후) · omit/onhold (nowork) = OMIT (전) + ON HOLD */
const sbVal=(s,k)=>k==="fin"?s.FINISH:k==="wip"?s.WORK:k==="nocg"?s["OMIT (후)"]:s["OMIT (전)"]+s["ON HOLD"];
function scFm(){const C=SC.cfg;
 if(!Array.isArray(C.tp)){const L=[];SC.tasks.forEach(t=>{const n=t.name.toUpperCase();
   if(n==="ROTO")(t.br.length?t.br.map(b=>K(t.id,b.id)):[K(t.id,"_")]).forEach(k=>L.push(k));
   else if(n==="COMP")t.br.forEach(b=>{if(/^(comp|remove)$/i.test(b.name))L.push(K(t.id,b.id))})});C.tp=L}
 if(!Array.isArray(C.ts))C.ts=["fin","wip","nocg"];
 return C}
const okCell=k=>{const[t,b]=k.split("|"),x=scT(t);return !!x&&(b==="_"?!x.br.length:x.br.some(y=>y.id===b))};
const inTp=k=>{const tp=scFm().tp;if(tp.includes(k))return true;const[t,b]=k.split("|");return b==="_"&&tp.some(x=>x.startsWith(t+"|"))};
const cellIdx=k=>{const[t,b]=k.split("|"),ti=SC.tasks.findIndex(x=>x.id===t),x=scT(t),bi=x?x.br.findIndex(y=>y.id===b):0;return(ti<0?999:ti)*1000+(bi<0?0:bi)};
const fmTxt=a=>(a.length?a.join(" + "):"chưa chọn mục nào");
/* frame của shot: số "234" hoặc khoảng "1001-1100" (= 100 frame); ghi chú khác không tính */
const frN=v=>{v=String(v||"").trim();let m;if(/^\d+$/.test(v))return+v;if(m=/^(\d+)\s*[-–~]\s*(\d+)$/.exec(v))return Math.max(0,+m[2]-+m[1]+1);return 0};
const cellFr=c=>Object.values(c.sh||{}).reduce((n,x)=>n+frN(x.frame),0);
const isRotoCell=k=>{const t=scT(k.split("|")[0]);return !!t&&scExtra(t).includes("table")};
function ovAgg(ids){const a={shots:0,sts:Object.fromEntries(STS.map(s=>[s,0])),cells:{},fr:{}};
 ids.forEach(id=>{const b=R.B[id];if(!b)return;a.shots+=b.total;
  for(const k in b.items){const c=b.items[k];STS.forEach(s=>a.sts[s]+=stat(c,s));a.cells[k]=(a.cells[k]||0)+cntOf(null,c);a.fr[k]=(a.fr[k]||0)+cellFr(c)}});
 return a}
function ovH(a){const F=scFm(),keys=Object.keys(a.cells).sort((x,y)=>cellIdx(x)-cellIdx(y)),
  tp=keys.filter(inTp).reduce((s,k)=>s+a.cells[k],0),ts=F.ts.reduce((s,k)=>s+sbVal(a.sts,k),0),
  c=(l,v,cls)=>`<div class="ovc${cls?" "+cls:""}"><span>${l}</span><b>${v}</b></div>`,
  tpn=F.tp.filter(okCell).sort((x,y)=>cellIdx(x)-cellIdx(y)).map(k=>esc(cellName(...k.split("|")))),
  tsn=SB.filter(s=>F.ts.includes(s.k)).map(s=>s.l);
 return `<div class="ov"><div class="ovl">Pipeline (số cut)</div>`+
  (keys.length?`<div class="ovg">${keys.map(k=>{const b=c(esc(cellName(...k.split("|"))),a.cells[k],inTp(k)?"in":"");return isRotoCell(k)&&a.fr[k]>0?`<div class="ovpair">${b}${c("Σ frame",a.fr[k].toLocaleString("en-US"),"fr")}</div>`:b}).join("")}</div>`:'<div class="empty">Chưa có pipeline.</div>')+
  `<div class="ovt"><div><span>Total pipeline</span><b>${tp}</b></div><small>total = ${fmTxt(tpn)}</small></div>`+
  `<div class="ovl">Status</div><div class="ovg">${SB.map(s=>c(s.l,sbVal(a.sts,s.k),s.no?"hold":"")).join("")}</div>`+
  `<div class="ovt"><div><span>Total status</span><b>${ts}</b></div><small>total = ${fmTxt(tsn)}</small></div></div>`}

/* ---- Note đầu project: gõ @ để gắn note, nội dung note hiện bên dưới ---- */
const pnSeg=pid=>SC.pn[pid]||[];
function pnViewH(pid){const L=pnSeg(pid);if(!L.length)return'<div class="scpe">Chưa có note. Bấm ✎ để ghi; gõ @ để gắn note.</div>';
 return L.map((x,i)=>x.n?(window.NotesAPI?NotesAPI.refH(x.n):""):x.h!==undefined?`<div class="scpt" data-own="p|${pid}|${i}">${x.h}</div>`:`<div class="scpt">${esc(x.t||"")}</div>`).join("")}
if(window.RtBar)RtBar.persist.p=(a,i,v)=>{const g=SC.pn[a[1]]&&SC.pn[a[1]][+a[2]];if(g&&g.h!==undefined){g.h=RtBar.tog(g.h,i,v);save()}};
function pnH(pid){if(!pid)return"";const ed=scF.pne===pid;
 return `<div class="scpn"><div class="scpnh"><span>Note</span>${ed?"":scIb("pen","Sửa note của project","scPnEdit('"+pid+"')","sm")}</div>`+
  (ed?`<div class="scpe2 rte" id="scPnE" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Note của project" data-ph="Ghi note; gõ @ để gắn note">${window.NotesAPI?NotesAPI.edH(pnSeg(pid)):""}</div><div class="scpna"><button class="ghost" onclick="scPnCancel()">Hủy</button><button class="btn" onclick="scPnSave('${pid}')">Lưu</button></div>`:pnViewH(pid))+`</div>`}
function scPnEdit(pid){scF.pne=pid;renderSC();const e=$("scPnE");if(e){if(window.NotesAPI)NotesAPI.bind(e,()=>pid,true);e.focus()}}
function scPnCancel(){scF.pne="";renderSC()}
function scPnSave(pid){const e=$("scPnE"),L=window.NotesAPI?NotesAPI.serMulti(e):[];if(L.length)SC.pn[pid]=L;else delete SC.pn[pid];scF.pne="";save();renderSC()}
/* ---- khu vực PROJECT ---- */
const qOfB=id=>SC.quarters.find(q=>q.bids.includes(id));
const lastD=A=>A.reduce((m,b)=>b.date>m?b.date:m,"");
function qGroupH(q){const key="q|"+q.id,o=isOpen(key,false),
  A=q.bids.map(id=>SC.batches.find(b=>b.id===id)).filter(b=>b&&R.B[b.id]).sort((x,y)=>y.date.localeCompare(x.date)),a=ovAgg(A.map(b=>b.id));
 return `<div class="scq"><div class="scqh"><button class="scqb" aria-expanded="${o}" onclick="scTg('${key}',false)"><span class="scrc${o?" on":""}"><i class="chv"></i></span><span class="scqn"><b>${esc(q.name)}</b> <small>(${scD(q.start)} - ${scD(q.end)}) · ${A.length} đợt</small></span></button>${scIb("pen","Sửa quý","scQEdit('"+q.id+"')","sm")}</div>${ovH(a)}`+
  (o?`<div class="scsh">Các đợt trong quý</div>`+(A.map(b=>batchH(b)).join("")||'<div class="empty">Không còn đợt nào trong quý.</div>'):"")+`</div>`}
function projH(pid,A){const key="p|"+(pid||"_"),o=isOpen(key,false),a=ovAgg(A.map(b=>b.id)),pip=sbVal(a.sts,"fin")+sbVal(a.sts,"wip")+sbVal(a.sts,"nocg"),
  inQ=new Set();SC.quarters.forEach(q=>q.bids.forEach(i=>inQ.add(i)));
 const free=A.filter(b=>!inQ.has(b.id)).sort((x,y)=>y.date.localeCompare(x.date)),qs=SC.quarters.filter(q=>(q.pid||"")===pid).sort((x,y)=>y.start.localeCompare(x.start)),p=pById(pid);
 let h=`<section class="scp" style="--c:${p?col(p.id):"var(--line)"}"><div class="scph">${pTag(pid)}<button class="scch scpm${o?" on":""}" aria-expanded="${o}" onclick="scTg('${key}',false)">${o?"Thu gọn":"Xem thêm"}<i class="chv"></i></button></div>`+
  `<div class="scps"><div><small>Tổng shot đã nhận</small><b>${a.shots}</b></div><div><small>Tổng số pipeline</small><b>${pip}</b></div></div>`;
 if(o)h+=pnH(pid)+`<div class="scsh">Đợt chưa chốt (${free.length})</div>`+(free.map(b=>batchH(b)).join("")||'<div class="empty">Không có đợt chưa chốt.</div>')+
  `<div class="scsh">Quý đã chốt (${qs.length})</div>`+(qs.map(qGroupH).join("")||'<div class="empty">Chưa có quý nào được chốt.</div>');
 return h+`</section>`}
function projectsH(){const by={};SC.batches.forEach(b=>{if(R.B[b.id])(by[b.pid||""]=by[b.pid||""]||[]).push(b)});
 return Object.keys(by).sort((x,y)=>lastD(by[y]).localeCompare(lastD(by[x]))).map(p=>projH(p,by[p])).join("")||'<div class="empty">Chưa có đợt nhận nào. Bấm + để thêm đợt nhận đầu tiên.</div>'}

/* ---- khu vực LỌC ---- */
const scL={pid:"",from:"",to:"",res:null,msg:""};
const scLIds=c=>SC.batches.filter(b=>R.B[b.id]&&(c.pid==="_"?!b.pid:b.pid===c.pid)&&b.date>=c.from&&b.date<=c.to).sort((x,y)=>y.date.localeCompare(x.date));
function filterH(){const leg=SC.batches.some(b=>!b.pid);if(!scL.pid)scL.pid=scDefP()||(leg?"_":"");
 let h=`<div class="scfm"><div class="scfh"><b>Lọc đợt nhập</b><button class="btn scchot" onclick="scChot()">${svg("lock")} CHỐT</button></div>`+
  `<label class="fl">Dự án<select id="scLP" onchange="scL.pid=this.value">${pOpts(scL.pid,leg)}</select></label>`+
  `<div class="scfr"><label class="fl">Từ ngày<input type="date" id="scLF" value="${scL.from}" onchange="scL.from=this.value"></label><label class="fl">Đến ngày<input type="date" id="scLT" value="${scL.to}" onchange="scL.to=this.value"></label></div>`+
  `<button class="btn scfind" onclick="scFind()">${svg("search")} Tìm</button>${scL.msg?`<div class="err">${esc(scL.msg)}</div>`:""}</div>`;
 const c=scL.res;if(!c)return h;
 const L=scLIds(c),free=L.filter(b=>!qOfB(b.id));
 h+=`<div class="scsh">Kết quả: ${L.length} đợt · ${free.length} chưa chốt · ${L.length-free.length} đã thuộc quý</div>`;
 if(!L.length)return h+'<div class="empty">Không có đợt nhận nào trong khoảng này.</div>';
 return h+`<div class="bc"><div class="scqn"><b>Tổng ${L.length} đợt tìm được</b> <small>(${scD(c.from)} - ${scD(c.to)})</small></div>${ovH(ovAgg(L.map(b=>b.id)))}</div>`+
  L.map(b=>{const q=qOfB(b.id);return batchH(b,`<div class="scbd${q?" lk":""}">${q?"Đã thuộc "+esc(q.name):"Chưa chốt"}</div>`)}).join("")}
function scFind(){const p=$("scLP").value,f=$("scLF").value,t=$("scLT").value;scL.pid=p;scL.from=f;scL.to=t;scL.res=null;scL.msg="";
 if(!p)scL.msg="Chọn dự án (nếu chưa có, hãy tạo ở trang Theo dự án).";
 else if(!f||!t)scL.msg="Chọn đủ Từ ngày và Đến ngày.";
 else if(t<f)scL.msg="Đến ngày không được trước Từ ngày.";
 else scL.res={pid:p,from:f,to:t};
 renderSC()}
function scChot(){const c=scL.res;
 if(!c){scL.msg="Hãy chọn dự án, khoảng ngày và bấm Tìm trước khi CHỐT.";return renderSC()}
 if(!scLIds(c).length){scL.msg="Không có đợt nào trong khoảng này nên không tạo quý.";return renderSC()}
 scOpen(`<h3>CHỐT quý</h3><div class="sub" style="margin:0 0 8px">${pTag(c.pid==="_"?"":c.pid)}</div><div class="add"><label>Tên quý <input id="qcN" placeholder="Ví dụ: Quý 3" style="width:160px"></label></div><div class="add"><label>Từ <input type="date" id="qcS" value="${c.from}" onchange="scChotList()"></label><label>đến <input type="date" id="qcE" value="${c.to}" onchange="scChotList()"></label></div><div id="scCl"></div><div class="err" id="scErr"></div><div class="acts"><button class="btn" id="qcOk" onclick="scChotOk()">Xác nhận chốt</button><button class="ghost" onclick="scClose()">Hủy</button></div>`);scChotList()}
function scChotList(){const c=scL.res,s=$("qcS").value,e=$("qcE").value,o=$("scCl"),ok=$("qcOk");
 if(!s||!e||e<s){o.innerHTML='<div class="err">Nhập khoảng ngày hợp lệ.</div>';ok.disabled=true;return}
 const L=scLIds({pid:c.pid,from:s,to:e}),el=L.filter(b=>!qOfB(b.id)),bl=L.filter(b=>qOfB(b.id)),row=(b,x)=>`<div class="ev${x?" red":""}"><div class="r"><span>입고 날짜 <b>${scD(b.date)}</b>${x?` <span class="tag red">${esc(x.name)}</span>`:""}</span><span>입고 분량 <b>${R.B[b.id].total}</b></span></div></div>`;
 o.innerHTML=`<div class="lbl">Sẽ được chốt (${el.length} đợt)</div>`+(el.map(b=>row(b)).join("")||'<div class="empty">Không có đợt nào đủ điều kiện.</div>')+
  (bl.length?`<div class="lbl" style="color:var(--red)">Đã thuộc quý khác, sẽ bỏ qua (${bl.length} đợt)</div>`+bl.map(b=>row(b,qOfB(b.id))).join(""):"");
 ok.disabled=!el.length}
function scChotOk(){const c=scL.res,n=$("qcN").value.trim(),s=$("qcS").value,e=$("qcE").value;
 if(!n)return errS("Nhập tên quý");if(!s||!e||e<s)return errS("Nhập khoảng ngày hợp lệ");
 const el=scLIds({pid:c.pid,from:s,to:e}).filter(b=>!qOfB(b.id));if(!el.length)return errS("Không có đợt nào đủ điều kiện để chốt");
 const pid=c.pid==="_"?"":c.pid;
 if(SC.quarters.some(q=>(q.pid||"")===pid&&q.name.toLowerCase()===n.toLowerCase()))return errS("Dự án này đã có quý tên \""+n+"\". Hãy đặt tên khác.");
 const q={id:"q_"+uid(),name:n,start:s,end:e,pid,bids:el.map(b=>b.id)};SC.quarters.push(q);save();
 scF.view="project";scF.open["p|"+(pid||"_")]=true;scF.open["q|"+q.id]=false;scL.res=null;scL.msg="";scClose();renderSC()}
function scQEdit(id){const q=SC.quarters.find(x=>x.id===id);if(!q)return;
 scOpen(`<h3>Sửa quý</h3><div class="sub" style="margin:0 0 8px">${pTag(q.pid)}</div><div class="add"><label>Tên <input id="qEn" value="${esc(q.name)}" style="width:160px"></label></div><div class="add"><label>Từ <input type="date" id="qEs" value="${q.start}"></label><label>đến <input type="date" id="qEe" value="${q.end}"></label></div><div class="err" id="scErr"></div><div class="acts"><button class="btn" onclick="scQSave('${id}')">Lưu</button><button class="ghost" onclick="scQDel('${id}')">Xóa quý</button><button class="ghost" onclick="scClose()">Hủy</button></div>`)}
function scQSave(id){const q=SC.quarters.find(x=>x.id===id),n=$("qEn").value.trim(),s=$("qEs").value,e=$("qEe").value;
 if(!n||!s||!e||e<s)return errS("Nhập tên quý và khoảng ngày hợp lệ");
 if(SC.quarters.some(x=>x.id!==id&&(x.pid||"")===(q.pid||"")&&x.name.toLowerCase()===n.toLowerCase()))return errS("Dự án này đã có quý tên \""+n+"\"");
 q.name=n;q.start=s;q.end=e;save();scClose();renderSC()}
function scQDel(id){const q=SC.quarters.find(x=>x.id===id);if(!confirm("Xóa "+q.name+"?\n\nCác đợt trong quý trở về danh sách chưa chốt. Dữ liệu từng đợt không bị xóa."))return;
 SC.quarters=SC.quarters.filter(x=>x.id!==id);save();scClose();renderSC()}
function scFmTp(k,on){const F=scFm();F.tp=F.tp.filter(x=>x!==k);if(on)F.tp.push(k);save();renderSC()}
function scFmTs(k,on){const F=scFm();F.ts=F.ts.filter(x=>x!==k);if(on)F.ts.push(k);save();renderSC()}

/* ---- trang chính ---- */
function histH(){const bOf=id=>SC.batches.find(x=>x.id===id),leg=SC.batches.some(b=>!b.pid),
  L2=SC.events.filter(e=>{const b=bOf(e.batchId);return b&&(!scF.hp||(scF.hp==="_"?!b.pid:b.pid===scF.hp))}).slice().reverse();
 return `<div class="detail"><h3>History / 기록</h3><div class="add"><label>Dự án <select onchange="scF.hp=this.value;renderSC()"><option value="">Tất cả dự án</option>${pOpts(scF.hp,leg)}</select></label></div>`+(L2.map(e=>`<div class="ev${R.bad[e.id]?" red":""}"><div class="r"><span><span class="tag" style="margin:0">${TYL[e.type]}</span> <small>${fts(e.ts)}${e.edited?" · đã sửa":""}</small></span><span class="acts"><button class="ghost" onclick="scView('${e.id}')">View</button><button class="ghost" onclick="scEdit('${e.id}')">Edit</button><button class="ghost" onclick="scDel('${e.id}')">Delete</button></span></div><div>${esc(evSum(e))}</div>${R.bad[e.id]?`<div class="err" style="margin:4px 0 0">Không còn hiệu lực: ${esc(R.bad[e.id])}</div>`:""}</div>`).join("")||'<div class="empty">Chưa có thao tác nào.</div>')+`</div>`}
function renderSC(){
 R=replay(SC.events);
 const badN=Object.keys(R.bad).length;
 let h=`<div class="sct"><div class="sctg">${scIb("plus","ADD · Thêm đợt nhận","scAdd()","p")}${scIb("ref","UPDATE · Cập nhật","scUpd()","p")}${scIb("clock","History / 기록","scF.hist=!scF.hist;renderSC()",scF.hist?"on":"")}</div><div class="sctg">${scIb("gear","Cài đặt","scCfg()")}</div></div>`;
 if(badN)h+=`<div class="err">Có ${badN} thao tác không còn hiệu lực (không tính vào số liệu). Xem trong History / 기록.</div>`;
 if(scF.hist)h+=histH();
 else{const v=scF.view;
  h+=`<div class="scseg" role="tablist"><button role="tab" aria-selected="${v==="project"}" onclick="scF.view='project';renderSC()">PROJECT</button><button role="tab" aria-selected="${v==="filter"}" onclick="scF.view='filter';renderSC()">${svg("search")} LỌC</button></div>`+(v==="filter"?filterH():projectsH())}
 $("sc").innerHTML=h}
/* ---- commit có kiểm tra phụ thuộc ---- */
function scCommit(list,ids,err){
 const R2=replay(list);
 for(const i of ids)if(R2.bad[i]){if(err)err(R2.bad[i]);return false}
 const nb=Object.keys(R2.bad).filter(i=>!R.bad[i]&&!ids.includes(i));
 if(nb.length){const byId={};SC.events.forEach(e=>byId[e.id]=e);
  if(!confirm("Thay đổi này làm "+nb.length+" thao tác khác không còn hợp lệ:\n"+nb.map(i=>"• "+TYL[byId[i].type]+" — "+evSum(byId[i])+"\n   ("+R2.bad[i]+")").join("\n")+"\n\nCác thao tác này vẫn được giữ trong History nhưng bị đánh dấu không còn hiệu lực và không tính vào số liệu. Tiếp tục?"))return false}
 SC.events=list;save();scClose();renderSC();return true}
function scDel(id){const e=SC.events.find(x=>x.id===id);
 if(!confirm("Xóa thao tác này?\n"+TYL[e.type]+" — "+evSum(e)+"\n\nẢnh hưởng của thao tác sẽ được hoàn nguyên và toàn bộ số liệu được tính lại."))return;
 scCommit(SC.events.filter(x=>x.id!==id),[],null)}
function scView(id){const e=SC.events.find(x=>x.id===id),kv=(k,v)=>v?`<div><b>${k}:</b> ${esc(v)}</div>`:"";
 let h=`<h3>${TYL[e.type]}</h3>`+kv("ID",e.id)+kv("Thời gian",fts(e.ts))+kv("Đã sửa",e.edited?fts(e.edited):"")+kv("Dự án",pn(bPid(e.batchId)))+kv("입고 날짜",scD(bDate(e.batchId)));
 if(R.bad[id])h+=`<div class="err">Không còn hiệu lực: ${esc(R.bad[id])}</div>`;
 if(e.type==="add"){h+=kv("총",String(e.total));for(const k in e.items)h+=kv(cellName(...k.split("|")),String(e.items[k]));
  for(const k in(e.codes||{}))h+=kv("Shot code · "+cellName(...k.split("|")),e.codes[k].map(x=>x.c+(x.f?" ("+x.f+")":"")+(x.n?" – "+x.n:"")).join(", "));
  for(const t in(e.tnote||{}))h+=kv("Note · "+tName(t),e.tnote[t])}
 if(e.type==="chg"){h+=kv("Status","WORK → "+e.status)+kv("Pipeline",tName(e.tid));for(const b in e.parts){const p=e.parts[b];if(p.n)h+=kv(cellName(e.tid,b),p.n+" shot"+(p.codes.length?" · "+p.codes.join(", "):" · chưa định danh"))}}
 if(e.type==="rechg"){const fr=R.from[id]||[];e.moves.forEach((m,i)=>h+=kv(m.code+" ("+cellName(m.tid,m.bid)+")",(fr[i]||"?")+" → "+e.to))}
 if(e.type==="assign")h+=kv("Pipeline",cellName(e.tid,e.bid))+kv("Status",e.status)+kv("Shot Code",e.codes.join(", "));
 h+=kv("Link",e.link)+kv("Ngày Omit",scD(e.omit))+kv("Note",e.note)+`<div class="acts" style="margin-top:14px"><button class="btn" onclick="scClose()">Đóng</button></div>`;scOpen(h)}
function scEdit(id){const e=SC.events.find(x=>x.id===id);if(e.type==="add")scAdd(e);else if(e.type==="assign")alert("Lần gán Shot Code không sửa trực tiếp. Hãy Delete rồi gán lại.");else scUpd(e)}

/* ---- ADD ---- */
/* Ô nhập thêm theo pipeline (sửa ở đây nếu muốn đổi): codes = shot code (mỗi dòng 1 mã), table = bảng Shot code / Frame / Note (ROTO), note = ghi chú của pipeline */
const SC_EXTRA={COMP:["note"],MATTE:["codes","note"],ROTO:["table"],MM:["codes","note"]};
const scExtra=t=>SC_EXTRA[(t.name||"").toUpperCase()]||(t.special==="matte"?SC_EXTRA.MATTE:[]);
const codesTxt=L=>(L||[]).map(x=>x.c).join("\n");
function scRotoRow(c,f,n){return `<div class="scxr"><input data-f="c" placeholder="S003_0090" value="${esc(c||"")}" aria-label="Shot code"><input data-f="f" inputmode="numeric" placeholder="234" value="${esc(f||"")}" aria-label="Frame"><input data-f="n" placeholder="full shot" value="${esc(n||"")}" aria-label="Note"><button type="button" class="scxx" aria-label="Xóa dòng" onclick="this.parentNode.remove()">✕</button></div>`}
function scRotoAdd(tid){const b=document.querySelector("#aT_"+tid+" .scxb");if(!b)return;b.insertAdjacentHTML("beforeend",scRotoRow());const l=b.lastElementChild.querySelector("input");if(l)l.focus()}
function scRotoRead(tid){const o=[];document.querySelectorAll("#aT_"+tid+" .scxr").forEach(r=>{const g=k=>r.querySelector('[data-f="'+k+'"]').value.trim(),c=g("c").toUpperCase();if(c)o.push({c,f:g("f"),n:g("n")})});return o}
function taskRowH(t,ev){const bl=fbr(t,ev),on=ev&&bl.some(b=>ev.items[K(t.id,b.id)]);
 return `<div class="ev"><label class="chk"><input type="checkbox" id="aC_${t.id}" ${on?"checked":""} onchange="document.getElementById('aR_${t.id}').hidden=!this.checked"> <b>${esc(t.name)}</b></label><div id="aR_${t.id}" ${on?"":"hidden"}><div class="add" style="margin:6px 0 0">${bl.map(b=>`<label>${esc(b.name||"Số lượng")} <input type="number" min="0" id="aN_${t.id}_${b.id}" value="${ev&&ev.items[K(t.id,b.id)]||""}" style="width:90px" oninput="aSum('${t.id}')"></label>`).join("")}${bl.length>1?`<span class="tag" id="aS_${t.id}"></span>`:""}</div>${xfH(t,ev,bl)}</div></div>`}
function xfH(t,ev,bl){const ex=scExtra(t),k=K(t.id,bl[0].id),one=bl.length===1;let h="";
 if(ex.includes("codes")&&one)h+=`<textarea id="aK_${t.id}" rows="3" placeholder="Shot code (mỗi dòng 1 mã) — gắn với ${esc(t.name)} · WORK">${esc(codesTxt(ev&&ev.codes&&ev.codes[k]))}</textarea>`;
 if(ex.includes("table")&&one){const L=(ev&&ev.codes&&ev.codes[k])||[],rows=L.length?L:[{},{}];
  h+=`<div class="scxt" id="aT_${t.id}"><div class="scxh"><span>Shot code</span><span>Frame</span><span>Note</span><span></span></div><div class="scxb">${rows.map(x=>scRotoRow(x.c,x.f,x.n)).join("")}</div><button type="button" class="ghost scxa" onclick="scRotoAdd('${t.id}')">+ Thêm dòng</button></div>`}
 if(ex.includes("note"))h+=`<textarea id="aE_${t.id}" rows="2" placeholder="Note ${esc(t.name)} (không bắt buộc)">${esc((ev&&ev.tnote&&ev.tnote[t.id])||"")}</textarea>`;
 return h?`<div class="xf">${h}</div>`:""}
function aSum(tid){const o=document.getElementById("aS_"+tid);if(!o)return;let s=0;document.querySelectorAll("#aR_"+tid+" input[type=number]").forEach(e=>s+=Math.floor(+e.value||0));o.textContent="Tổng "+tName(tid)+": "+s}
function scAdd(ev){const b=ev&&SC.batches.find(x=>x.id===ev.batchId);scEd=ev||null;
 scOpen(`<h3>${ev?"Sửa ADD":"+ ADD · Thêm đợt nhận shot"}</h3><div class="add"><label>Dự án <select id="aP">${pOpts(ev?(bPid(ev.batchId)||"_"):scDefP(),ev&&!bPid(ev.batchId))}</select></label></div><div class="add"><label>입고 날짜 <input type="date" id="aD" value="${b?b.date:""}"></label><label>총 <input type="number" min="0" id="aT" value="${ev?ev.total:""}" style="width:90px"></label></div>`+
 SC.tasks.filter(t=>!t.hide||(ev&&fbr(t,ev).some(x=>ev.items[K(t.id,x.id)]))).map(t=>taskRowH(t,ev)).join("")+
 `<div class="err" id="scErr"></div><div class="acts"><button class="btn" onclick="scAddSave()">Lưu</button><button class="ghost" onclick="scClose()">Hủy</button></div>`);
 SC.tasks.forEach(t=>aSum(t.id))}
function scAddSave(){const d=$("aD").value,total=Math.floor(+$("aT").value||0);const pid=pv($("aP").value);if(!pid&&!(scEd&&!bPid(scEd.batchId)))return errS("Chọn dự án (nếu chưa có, hãy tạo ở trang Theo dự án)");if(!d)return errS("Chọn 입고 날짜");
 const items={};SC.tasks.forEach(t=>{const cb=$("aC_"+t.id);if(!cb||!cb.checked)return;fbr(t,scEd).forEach(b=>{const el=$("aN_"+t.id+"_"+b.id),n=Math.floor(+(el&&el.value)||0);if(n>0)items[K(t.id,b.id)]=n})});
 const codes={},tnote={};
 for(const t of SC.tasks){const cb=$("aC_"+t.id);if(!cb||!cb.checked)continue;const ex=scExtra(t),bl=fbr(t,scEd);
  const ne=$("aE_"+t.id);if(ex.includes("note")&&ne&&ne.value.trim())tnote[t.id]=ne.value.trim();
  if(bl.length!==1||!(ex.includes("codes")||ex.includes("table")))continue;
  let L=[];if(ex.includes("table"))L=scRotoRead(t.id);else{const ke=$("aK_"+t.id);L=parseRaw(ke?ke.value:"").map(c=>({c,f:"",n:""}))}
  if(!L.length)continue;const k=K(t.id,bl[0].id);
  if(new Set(L.map(x=>x.c)).size!==L.length)return errS("Shot Code bị trùng trong "+t.name);
  if(!items[k])items[k]=L.length;else if(items[k]<L.length)return errS("Số Shot Code ("+L.length+") nhiều hơn số lượng ("+items[k]+") ở "+t.name);
  codes[k]=L}
 if(!total&&!Object.keys(items).length)return errS("Nhập 총 hoặc số lượng của ít nhất một Pipeline");
 if(pid)SC.lastP=pid;const o={batchId:ensureBatch(d,pid).id,type:"add",total,items};if(Object.keys(codes).length)o.codes=codes;if(Object.keys(tnote).length)o.tnote=tnote;
 if(scEd){const ne={...o,id:scEd.id,seq:scEd.seq,ts:scEd.ts,edited:new Date().toISOString()};scCommit(SC.events.map(e=>e.id===scEd.id?ne:e),[ne.id],errS)}
 else{const ne=mkEv(o);scCommit([...SC.events,ne],[ne.id],errS)}}

/* ---- UPDATE ---- */
const baseB=()=>scEd?replay(SC.events.filter(e=>e.seq<scEd.seq)).B:R.B;
function fieldsH(s){let h="";if(s==="OMIT (후)")h+=`<input id="uL" placeholder="Link đã gửi (không bắt buộc)">`;
 if(s==="OMIT (후)"||s==="OMIT (전)")h+=`<label>Ngày Omit * <input type="date" id="uO"></label>`;
 return (h?`<div class="add">${h}</div>`:"")+`<textarea id="uN" rows="2" placeholder="Note (không bắt buộc, Enter để xuống dòng)"></textarea>`}
function chgH(B,bt){const items=B[bt.id].items,tids=[...new Set(Object.keys(items).map(k=>k.split("|")[0]))];
 let h=`<div class="add"><label>Status <select id="uS" onchange="scRe(1)"><option value="">— chọn —</option>${STS.map(s=>`<option>${s}</option>`).join("")}</select></label></div>`;
 if(!U.uS)return h;
 h+=`<div class="add"><label>Pipeline <select id="uT" onchange="scRe(1)"><option value="">— chọn —</option>${tids.map(t=>`<option value="${t}">${esc(tName(t))}</option>`).join("")}</select></label></div>`;
 if(!U.uT||!tids.includes(U.uT))return h;
 const keys=Object.keys(items).filter(k=>k.startsWith(U.uT+"|")),multi=keys.length>1;
 if(multi)h+=`<div class="add"><label>Tổng số lượng <input type="number" min="0" id="uQ" oninput="scSum()" style="width:90px"></label><span class="red" id="uQs"></span></div>`;
 h+=keys.map(k=>{const bid=k.split("|")[1],c=items[k];return `<div class="ev"><b>${esc(cellName(U.uT,bid))}</b> <span class="tag">WORK chưa định danh: ${unidW(c)}</span><div class="add" style="margin:6px 0"><label>${multi?esc(bName(U.uT,bid)):"Số lượng"} <input type="number" min="0" id="uB_${bid}" oninput="scSum()" style="width:90px"></label></div><textarea id="uC_${bid}" rows="2" placeholder="Shot Code (mỗi dòng 1 mã, không bắt buộc)"></textarea></div>`}).join("");
 return h+fieldsH(U.uS)}
function pools(B,bt){const o=[];for(const k in B[bt.id].items){const c=B[bt.id].items[k],[t,b]=k.split("|");STS.forEach(s=>{const p=s==="WORK"?unidW(c):(c.u[s]||0);if(p>0)o.push({v:t+"|"+b+"|"+s,t:cellName(t,b)+" · "+s+" · còn "+p+" chưa định danh"})})}return o}
function rechgH(B,bt){let h=`<textarea id="uK" rows="3" placeholder="Nhập Shot Code (mỗi dòng 1 mã hoặc cách nhau bằng dấu phẩy)"></textarea><div class="add"><button class="ghost ok" onclick="scCheck()">Kiểm tra Shot Code</button></div>`;
 if(!an)return h;
 h+=an.map((a,i)=>a.f.length?`<div class="ev"><b>${esc(a.code)}</b>`+a.f.map((f,j)=>`<label class="chk"><input type="checkbox" id="rM_${i}_${j}"> ${esc(cellName(f.tid,f.bid))} · hiện tại: <b>${f.st}</b></label>`).join("")+`</div>`:
  `<div class="ev"><b>${esc(a.code)}</b> <span class="tag red">Chưa có trong dữ liệu</span>${scEd?"":`<label class="chk">Gán cho shot chưa định danh: <select id="rA_${i}"><option value="">— bỏ qua mã này —</option>${pools(B,bt).map(p=>`<option value="${p.v}">${esc(p.t)}</option>`).join("")}</select></label>`}</div>`).join("");
 h+=`<div class="add"><label>Chuyển đến <select id="uS" onchange="scRe(1)"><option value="">— chọn —</option>${STS.map(s=>`<option>${s}</option>`).join("")}</select></label></div>`;
 return h+(U.uS?fieldsH(U.uS):"")}
function updH(){const P=U.uP||"",d=U.uD||"",B=baseB(),bt=d&&selBt(B),
  ds=SC.batches.filter(b=>(b.pid||"")===pv(P)&&B[b.id]).map(b=>b.date).sort().reverse();
 if(d&&!ds.includes(d))ds.unshift(d);
 let h=`<h3>${scEd?"Sửa UPDATE":"UPDATE · Cập nhật trạng thái"}</h3><div class="add"><label>Dự án <select id="uP" onchange="scPick(this.value)" ${scEd?"disabled":""}>${pOpts(P,SC.batches.some(b=>!b.pid)||P==="_")}</select></label></div><div class="add"><label>입고 날짜 <select id="uD" onchange="an=null;scRe(1)" ${scEd?"disabled":""}><option value="">— chọn —</option>${ds.map(x=>`<option value="${x}">${scD(x)}</option>`).join("")}</select></label></div>`;
 if(!ds.length)h+=`<div class="err">Dự án này chưa có đợt nhận. Hãy dùng + ADD trước.</div>`;
 else if(d&&!bt)h+=`<div class="err">Không có đợt nhận ngày ${scD(d)}. Hãy dùng + ADD trước.</div>`;
 let M="";if(bt){M=U.uM||"";h+=`<div class="add"><label>Tác vụ <select id="uM" onchange="an=null;scRe(1)" ${scEd?"disabled":""}><option value="">— chọn —</option><option value="chg">변경</option><option value="rechg">재변경</option></select></label></div>`;
  if(M==="chg")h+=chgH(B,bt);else if(M==="rechg")h+=rechgH(B,bt)}
 return h+`<div class="err" id="scErr"></div><div class="acts"><button class="btn" onclick="scUpSave()" ${M?"":"disabled"}>Lưu</button><button class="ghost" onclick="scClose()">Hủy</button></div>`}
function scPick(v){U={uP:v};an=null;scRe()}
function scRe(g){if(g)grab();$("scmb").innerHTML=updH();restore();scSum();scOpen()}
function scSum(){const q=$("uQ"),o=$("uQs");if(!q||!o)return;let s=0;document.querySelectorAll('#scmb [id^="uB_"]').forEach(e=>s+=Math.floor(+e.value||0));const t=Math.floor(+q.value||0);o.textContent="Phân chia: "+s+" / "+t;o.className=s===t?"ok":"red"}
function scAn(text,B){const bt=selBt(B);return[...new Set(parseRaw(text))].map(code=>({code,f:Object.keys(B[bt.id].items).filter(k=>B[bt.id].items[k].sh[code]).map(k=>({tid:k.split("|")[0],bid:k.split("|")[1],st:B[bt.id].items[k].sh[code].st}))}))}
function scCheck(){grab();if(!(U.uK||"").trim())return errS("Nhập ít nhất một Shot Code");an=scAn(U.uK,baseB());for(const k in U)if(/^r[MA]_/.test(k))delete U[k];an.forEach((a,i)=>{if(a.f.length===1)U["rM_"+i+"_0"]=true});scRe()}
function scUpd(ev){scEd=ev||null;U={uP:scDefP()||"_"};an=null;
 if(ev){U.uP=bPid(ev.batchId)||"_";U.uD=bDate(ev.batchId);U.uL=ev.link||"";U.uO=ev.omit||"";U.uN=ev.note||"";
  if(ev.type==="chg"){U.uM="chg";U.uS=ev.status;U.uT=ev.tid;let q=0;for(const b in ev.parts){U["uB_"+b]=ev.parts[b].n||"";U["uC_"+b]=ev.parts[b].codes.join("\n");q+=ev.parts[b].n||0}U.uQ=q||""}
  else{U.uM="rechg";U.uS=ev.to;U.uK=ev.moves.map(m=>m.code).join("\n");an=scAn(U.uK,baseB());an.forEach((a,i)=>a.f.forEach((f,j)=>{U["rM_"+i+"_"+j]=ev.moves.some(m=>m.code===a.code&&m.tid===f.tid&&m.bid===f.bid)}))}}
 scRe()}
function scUpSave(){grab();const B=baseB(),bt=selBt(B);if(!bt)return errS("Chưa chọn đợt nhận");if(pv(U.uP))SC.lastP=pv(U.uP);
 const o={batchId:bt.id,link:U.uL||"",omit:U.uO||"",note:(U.uN||"").trim()};
 if((U.uS==="OMIT (후)"||U.uS==="OMIT (전)")&&!U.uO)return errS("Ngày Omit là bắt buộc");
 let evs=[];
 if(U.uM==="chg"){if(!U.uS||!U.uT)return errS("Chọn Status và Pipeline");
  const keys=Object.keys(B[bt.id].items).filter(k=>k.startsWith(U.uT+"|")),parts={};let sum=0;
  for(const k of keys){const bid=k.split("|")[1],n=Math.floor(+U["uB_"+bid]||0),raw=parseRaw(U["uC_"+bid]),codes=[...new Set(raw)];
   if(raw.length!==codes.length)return errS("Shot Code bị trùng trong danh sách ("+cellName(U.uT,bid)+")");
   if(codes.length&&codes.length!==n)return errS("Số Shot Code ("+codes.length+") phải bằng số lượng ("+n+") ở "+cellName(U.uT,bid));
   parts[bid]={n,codes};sum+=n}
  if(keys.length>1&&sum!==Math.floor(+U.uQ||0))return errS("Tổng phân chia ("+sum+") phải bằng tổng số lượng ("+(Math.floor(+U.uQ||0))+")");
  if(!sum)return errS("Chưa nhập số lượng");
  evs=[{...o,type:"chg",status:U.uS,tid:U.uT,parts}]}
 else if(U.uM==="rechg"){if(!an)return errS("Hãy bấm Kiểm tra Shot Code trước");if(!U.uS)return errS("Chọn trạng thái muốn chuyển đến");
  const moves=[],asg={},skip=[];
  an.forEach((a,i)=>{if(a.f.length)a.f.forEach((f,j)=>{if(U["rM_"+i+"_"+j])moves.push({tid:f.tid,bid:f.bid,code:a.code})});
   else{const v=U["rA_"+i];if(v){const[t,b,s]=v.split("|");(asg[v]=asg[v]||{batchId:bt.id,type:"assign",tid:t,bid:b,status:s,codes:[]}).codes.push(a.code);moves.push({tid:t,bid:b,code:a.code})}else skip.push(a.code)}});
  if(!moves.length)return errS("Không có shot hợp lệ để chuyển");
  if(skip.length&&!confirm("Các mã sau không có trong dữ liệu và sẽ bị bỏ qua:\n"+skip.join(", ")+"\n\nTiếp tục với các mã còn lại?"))return;
  evs=[...Object.values(asg),{...o,type:"rechg",moves,to:U.uS}]}
 else return errS("Chọn tác vụ");
 if(scEd){const ne={...evs[0],id:scEd.id,seq:scEd.seq,ts:scEd.ts,edited:new Date().toISOString()};scCommit(SC.events.map(e=>e.id===scEd.id?ne:e),[ne.id],errS)}
 else{const ne=evs.map(mkEv);scCommit([...SC.events,...ne],ne.map(e=>e.id),errS)}}

/* ---- Cài đặt ---- */
const scUsed=(tid,bid)=>SC.events.some(e=>(e.type==="add"&&Object.keys(e.items).some(k=>k.startsWith(tid+"|")&&(!bid||k.endsWith("|"+bid))))||((e.type==="chg"||e.type==="assign")&&e.tid===tid&&(!bid||(e.type==="chg"?e.parts[bid]&&e.parts[bid].n:e.bid===bid)))||(e.type==="rechg"&&e.moves.some(m=>m.tid===tid&&(!bid||m.bid===bid))));
function scCfg(){let h=`<h3>Cài đặt Shot Counting</h3><h4>Pipeline và nhánh nhỏ</h4><p class="sub" style="margin:0 0 8px">Tên Pipeline tự chuyển IN HOA, nhánh nhỏ chữ thường. Xóa Pipeline hoặc nhánh đã có dữ liệu chỉ ẩn khỏi form, dữ liệu và lịch sử được giữ nguyên.</p>`;
 SC.tasks.forEach(t=>{h+=`<div class="ev${t.hide?" fin":""}"><div class="add" style="margin:0"><button class="ghost" onclick="scMv('${t.id}',-1)" aria-label="Lên">▲</button><button class="ghost" onclick="scMv('${t.id}',1)" aria-label="Xuống">▼</button><input value="${esc(t.name)}" onchange="scRn('${t.id}','',this.value)" aria-label="Tên Pipeline" style="font-weight:700;flex:1"><button class="ghost" onclick="scDelT('${t.id}')">${t.hide?"Hiện lại":"Xóa"}</button></div><div class="add" style="margin:6px 0 0">${t.br.map(b=>`<span class="brc${b.hide?" fin":""}"><button class="ghost" onclick="scMv('${t.id}',-1,'${b.id}')">◀</button><input value="${esc(b.name)}" onchange="scRn('${t.id}','${b.id}',this.value)" style="width:90px"><button class="ghost" onclick="scMv('${t.id}',1,'${b.id}')">▶</button><button class="ghost" onclick="scDelB('${t.id}','${b.id}')">${b.hide?"Hiện":"✕"}</button></span>`).join("")}<input id="nb_${t.id}" placeholder="+ nhánh nhỏ" style="width:110px"><button class="ghost" onclick="scAddB('${t.id}')">Thêm nhánh</button></div></div>`});
 h+=`<div class="add"><input id="nt" placeholder="Tên Pipeline mới"><button class="btn" onclick="scAddT()">Thêm Pipeline</button></div>`;
 {const F=scFm();h+=`<h4>Công thức Total</h4><p class="sub" style="margin:0 0 8px">Tick các mục được cộng vào Total ở phần Tổng quan (đợt, quý, kết quả lọc). Pipeline hoặc nhánh mới thêm sẽ chưa được tick.</p><div class="lbl" style="margin-top:4px">Total pipeline =</div>`;
 SC.tasks.forEach(t=>{(t.br.length?t.br.map(b=>K(t.id,b.id)):[K(t.id,"_")]).forEach(k=>{const[x,y]=k.split("|");h+=`<label class="chk"><input type="checkbox" ${F.tp.includes(k)?"checked":""} onchange="scFmTp('${k}',this.checked)"> <b>${esc(cellName(x,y))}</b>${t.hide?' <span class="tag">đã ẩn</span>':""}</label>`})});
 h+=`<div class="lbl">Total status =</div>`+SB.map(x=>`<label class="chk"><input type="checkbox" ${F.ts.includes(x.k)?"checked":""} onchange="scFmTs('${x.k}',this.checked)"> <b>${x.l}</b>${x.no?' <span class="tag">không tính vào count</span>':""}</label>`).join("")}
 h+=`<p class="sub" style="margin:14px 0 0">Chốt quý: dùng tab LỌC. Sao lưu / khôi phục: dùng nút ⚙ ở đầu trang (đã gồm cả dữ liệu Shot Counting).</p><div class="acts" style="margin-top:14px"><button class="btn" onclick="scClose()">Xong</button></div>`;
 scOpen(h)}
const scAfter=()=>{save();scCfg();renderSC()};
function scRn(tid,bid,v){v=v.trim();if(!v)return scCfg();const t=scT(tid);if(bid)t.br.find(b=>b.id===bid).name=v.toLowerCase();else t.name=v.toUpperCase();scAfter()}
function scMv(tid,d,bid){const a=bid?scT(tid).br:SC.tasks,i=a.findIndex(x=>x.id===(bid||tid)),j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];scAfter()}
function scDelT(tid){const t=scT(tid);if(t.hide){t.hide=false}else if(scUsed(tid)){if(!confirm("Pipeline "+t.name+" đã có dữ liệu. Chỉ ẩn khỏi form Add/Update, dữ liệu và lịch sử được giữ nguyên. Tiếp tục?"))return;t.hide=true}else SC.tasks=SC.tasks.filter(x=>x.id!==tid);scAfter()}
function scDelB(tid,bid){const t=scT(tid),b=t.br.find(x=>x.id===bid);if(b.hide){b.hide=false}else if(scUsed(tid,bid)){if(!confirm("Nhánh "+b.name+" đã có dữ liệu. Chỉ ẩn khỏi form, dữ liệu và lịch sử được giữ nguyên. Tiếp tục?"))return;b.hide=true}else t.br=t.br.filter(x=>x.id!==bid);scAfter()}
function scAddT(){const v=$("nt").value.trim().toUpperCase();if(!v)return;SC.tasks.push({id:"t_"+uid(),name:v,br:[]});scAfter()}
function scAddB(tid){const v=$("nb_"+tid).value.trim().toLowerCase();if(!v)return;scT(tid).br.push({id:"b_"+uid(),name:v});scAfter()}
Object.assign(window,{scAdd,scUpd,scCfg,scClose,scView,scEdit,scDel,scAddSave,scUpSave,scRe,scSum,scCheck,aSum,scRn,scMv,scDelT,scDelB,scAddT,scAddB,scTg,scPick,scFind,scChot,scChotList,scChotOk,scQEdit,scQSave,scQDel,scFmTp,scFmTs,renderSC,scRotoAdd,scPnEdit,scPnCancel,scPnSave});

const SC_MODAL='<div class="bg" id="scm" hidden onclick="if(event.target===this)scClose()"><div class="scs" id="scmb" role="dialog" aria-label="Shot Counting"></div></div>';
App.register({
  show(){renderSC()},          /* vẽ lại khi quay lại tab: chip note và status luôn mới */
  id:"counting",
  title:"Shot Counting",
  after:"tasks",            /* đặt ngay bên phải tab "Theo dự án" */
  mount(panel){            /* core gọi 1 lần: tạo khung giao diện của module */
    panel.innerHTML='<div id="sc"></div>';
    document.body.insertAdjacentHTML("beforeend",SC_MODAL);
    renderSC();
  },
  render(){renderSC()}     /* core gọi lại khi cần vẽ lại (ví dụ sau khi nhập dữ liệu) */
});
