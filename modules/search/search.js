/* =====================================================================
   MODULE: Tìm kiếm (id: search) — nút 🔍 trên đầu trang
   Tìm trong: nội dung task, note của task, tên + nội dung Note (không phân biệt hoa/thường, bỏ dấu tiếng Việt).
   Quy ước: tên hàm/biến toàn cục của module này bắt đầu bằng "sr".
   ===================================================================== */
const srNz=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase();
const srMark=(txt,toks)=>{/* tô sáng từ khóa trong đoạn trích (so khớp trên bản đã bỏ dấu, cắt trên bản gốc) */
 const n=srNz(txt);let at=-1,len=0;toks.forEach(t=>{const i=n.indexOf(t);if(i>=0&&(at<0||i<at)){at=i;len=t.length}});
 const a=Math.max(0,(at<0?0:at)-24),b=Math.min(txt.length,a+110),seg=txt.slice(a,b);
 let h="",i=0;const ns=srNz(seg),hit=new Array(seg.length).fill(false);
 toks.forEach(t=>{let k=ns.indexOf(t);while(k>=0&&t){for(let j=k;j<k+t.length;j++)hit[j]=true;k=ns.indexOf(t,k+t.length)}});
 while(i<seg.length){let j=i;while(j<seg.length&&hit[j]===hit[i])j++;const part=esc(seg.slice(i,j));h+=hit[i]?`<mark>${part}</mark>`:part;i=j}
 return(a>0?"…":"")+h+(b<txt.length?"…":"")};
function srRun(q){const toks=srNz(q).split(/\s+/).filter(Boolean),out=[];if(!toks.length)return{toks,out};
 const ok=s=>{const n=srNz(s);return toks.every(t=>n.includes(t))};
 S.projects.forEach(p=>{(p.ms||[]).forEach(m=>{const t=(window.NotesAPI?NotesAPI.plainT(m.t):plain(m.t)),n=plain(m.n),all=LAB[m.k]+" "+t+" "+n;
  if(!ok(all))return;const inT=ok(t)||ok(LAB[m.k]+" "+t);
  out.push({type:"task",pid:p.id,id:m.id,d:m.d,title:t||LAB[m.k],kind:LAB[m.k],txt:inT?t:n,from:inT?"":"Note của task",done:m.st==="done"})})});
 if(window.NotesAPI)NotesAPI.all().forEach(n=>{const nm=NotesAPI.nameText(n.nm),bt=NotesAPI.bodyText(n),all=nm+" "+bt+" "+(n.st||"");if(!ok(all))return;
  const inN=ok(nm);out.push({type:"note",pid:n.pid,id:n.id,title:nm,kind:n.st||"Note",txt:inN?nm:bt,from:inN?"":"Nội dung note",hid:n.hid})});
 out.sort((a,b)=>(ok(b.title)-ok(a.title))||(b.d||"").localeCompare(a.d||""));return{toks,out:out.slice(0,60)}}
function srRender(){const q=document.getElementById("srQ").value,{toks,out}=srRun(q),box=document.getElementById("srR");
 if(!toks.length){box.innerHTML='<div class="srh">Gõ từ khóa để tìm trong nội dung task, note của task, tên và nội dung Note. Không cần gõ dấu.</div>';return}
 if(!out.length){box.innerHTML='<div class="srh">Không tìm thấy kết quả nào.</div>';return}
 const grp=(t,l)=>{const L=out.filter(x=>x.type===t);return L.length?`<div class="srg">${l} (${L.length})</div>`+L.map(x=>{const p=S.projects.find(y=>y.id===x.pid);
  return `<button class="srr" onclick="srGo('${x.type}','${x.pid}','${x.id}')"><div class="srt"><span class="srb">${esc(x.kind)}</span><span class="srp">${p?esc(pname(p)):"(dự án đã xóa)"}</span>${x.d?`<span class="srd">${fmt(x.d)}</span>`:""}${x.done?'<span class="srd">đã xong</span>':""}${x.hid?'<span class="srd">Done</span>':""}${p&&p.st==="done"?'<span class="srd">lưu trữ</span>':""}</div><div class="srx">${x.from?`<em>${x.from}: </em>`:""}${srMark(x.txt||"",toks)}</div></button>`}).join(""):""};
 box.innerHTML=grp("task","Task công việc")+grp("note","Note")}
function srOpen(){const b=document.getElementById("srBg");b.hidden=false;const i=document.getElementById("srQ");i.value="";srRender();setTimeout(()=>i.focus(),50)}
function srClose(){document.getElementById("srBg").hidden=true}
function srFlash(sel){setTimeout(()=>{const e=document.querySelector(sel);if(e){e.scrollIntoView({block:"center",behavior:"smooth"});e.classList.add("flash");setTimeout(()=>e.classList.remove("flash"),1900)}},180)}
function srGo(type,pid,id){srClose();const p=S.projects.find(x=>x.id===pid);if(!p)return;
 if(type==="note"&&window.NotesAPI){NotesAPI.open(pid,id);return}
 const m=(p.ms||[]).find(x=>x.id===id);if(m&&m.d&&shown(p))goCal(m.d);else openProject(pid);srFlash('[data-mid="'+id+'"]')}
App.register({id:"search",title:"Tìm kiếm",tab:false,mount(){
 const hd=document.querySelector(".hd"),gear=hd.querySelector(".gear"),w=document.createElement("div");w.className="hdb";hd.appendChild(w);
 const b=document.createElement("button");b.className="ghost gear";b.id="srBtn";b.setAttribute("aria-label","Tìm kiếm");b.textContent="🔍";b.onclick=srOpen;w.appendChild(b);w.appendChild(gear);
 const bg=document.createElement("div");bg.className="bg";bg.id="srBg";bg.hidden=true;
 bg.innerHTML='<div class="sheet srs" role="dialog" aria-label="Tìm kiếm"><div class="srq"><input id="srQ" type="search" placeholder="Tìm task, note..." autocomplete="off" enterkeyhint="search" oninput="srRender()"><button class="ghost" onclick="srClose()">Đóng</button></div><div id="srR"></div></div>';
 bg.addEventListener("click",e=>{if(e.target===bg)srClose()});document.body.appendChild(bg);
 addEventListener("keydown",e=>{if(e.key==="Escape"&&!bg.hidden)srClose()})}});
