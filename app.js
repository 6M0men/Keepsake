const $=id=>document.getElementById(id);
const KEY="keepsake-v1";
let S={schemaVersion:1,folders:[],items:[],notes:[],goals:[],comments:[],edges:[],tomb:[]},cur=null,curGoal=null,gEdit=null,iGoals=new Set(),editId=null,imgData=null,nEdit=null,nSel=new Set();
function mig(d){d.folders=d.folders||(d.cols||[]).map(c=>({id:c.id,name:c.name,p:null}));delete d.cols;d.folders=d.folders.filter(f=>!(f.id==="c1"&&f.name==="Unsorted"));d.items=d.items||[];d.notes=d.notes||[];d.goals=d.goals||[];
 const ids=new Set(d.folders.map(f=>f.id));[...d.items,...d.notes].forEach(x=>{if(!ids.has(x.col))x.col=null});return d}

S=mig(S);
const DB={db:null,
 open(){return new Promise((res,rej)=>{if(!window.indexedDB)return rej();const r=indexedDB.open("keepsake",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
 get(k){return new Promise((res,rej)=>{const t=this.db.transaction("kv").objectStore("kv").get(k);t.onsuccess=()=>res(t.result);t.onerror=()=>rej(t.error)})},
 set(k,v){return new Promise((res,rej)=>{const tx=this.db.transaction("kv","readwrite");tx.objectStore("kv").put(v,k);tx.oncomplete=res;tx.onerror=tx.onabort=()=>rej(tx.error)})}};
const T30=30*864e5,COLL={folder:"folders",goal:"goals",item:"items",note:"notes",comment:"comments"},TYPE={folders:"folder",goals:"goal",items:"item",notes:"note",comments:"comment"};
let SIG=new Map(),saving=Promise.resolve();
const live=()=>[...S.folders,...S.items,...S.notes,...S.goals,...S.comments,...S.edges];
const sig=r=>JSON.stringify({...r,updated_at:0,img:r.img?r.img.length:0});
function prime(){SIG=new Map();live().forEach(r=>SIG.set(r.id,sig(r)))}
// Conflict rule (schema v1.1): last write wins per record by updated_at; stamp() bumps updated_at on any change.
function stamp(){const t=now();for(const r of live()){if(!r.created_at){r.created_at=r.updated_at=t;r.deleted_at=""}else if(SIG.has(r.id)&&SIG.get(r.id)!==sig(r))r.updated_at=t;SIG.set(r.id,sig(r))}}
function kill(c,id){const a=S[c],k=a.findIndex(x=>x.id===id);if(k<0)return;const x=a.splice(k,1)[0],t=now();S.tomb.push({...x,_c:c,deleted_at:t,updated_at:t})}
function killDeep(c,id){S.edges.filter(e=>e.from===id||e.to===id).forEach(e=>kill("edges",e.id));if(c==="items")S.comments.filter(m=>m.item===id).forEach(m=>kill("comments",m.id));kill(c,id)}
function setEdges(from,type,tos){const cur=S.edges.filter(e=>e.from===from&&e.edge_type===type);cur.filter(e=>!tos.includes(e.to)).forEach(e=>kill("edges",e.id));tos.filter(t=>!cur.some(e=>e.to===t)).forEach(t=>S.edges.push({id:uid(),from,to:t,edge_type:type}))}
function rec(r,c){const ty=TYPE[c],o={id:r.id,type:ty,created_at:r.created_at,updated_at:r.updated_at,deleted_at:r.deleted_at||""};
 if(ty==="folder"){o.title=r.name;o.data={parent:r.p||null}}
 else if(ty==="goal"){o.title=r.name;o.data={desc:r.desc||"",done:!!r.done}}
 else if(ty==="item"){o.title=r.title||"";o.data={url:r.url||"",does:r.does||"",note:r.note||"",tags:r.tags||[],folder:r.col||null,image:r.img?{driveFileId:r.fid||"",mime:"image/jpeg"}:null}}
 else if(ty==="note"){o.title=r.title||"";o.data={body:r.body||"",folder:r.col||null}}
 else{o.title="";o.data={item:r.item,text:r.text}}
 return o}
function toStore(withImg){const R=[];for(const c of Object.values(COLL)){S[c].forEach(r=>R.push(rec(r,c)));S.tomb.filter(r=>r._c===c).forEach(r=>R.push(rec(r,c)))}
 const E=[...S.edges,...S.tomb.filter(r=>r._c==="edges")].map(e=>({id:e.id,from:e.from,to:e.to,edge_type:e.edge_type,created_at:e.created_at,updated_at:e.updated_at,deleted_at:e.deleted_at||""}));
 const o={schemaVersion:1,exportedAt:now(),records:R,edges:E};
 if(withImg){o.localImages={};S.items.forEach(i=>{if(i.img)o.localImages[i.id]=i.img})}
 return o}
function clean(n){const cut=Date.now()-T30,old=r=>r.deleted_at&&Date.parse(r.deleted_at)<cut;n.tomb=n.tomb.filter(r=>!old(r));
 const ids=new Set([...n.folders,...n.items,...n.notes,...n.goals,...n.comments,...n.tomb].map(r=>r.id)),ok=e=>ids.has(e.from)&&ids.has(e.to);
 n.edges=n.edges.filter(ok);n.tomb=n.tomb.filter(r=>r._c!=="edges"||ok(r));n.comments=n.comments.filter(c=>ids.has(c.item));
 n.folders.forEach(f=>{if(f.p&&!ids.has(f.p))f.p=null});[...n.items,...n.notes].forEach(x=>{if(x.col&&!ids.has(x.col))x.col=null});return n}
function fromStore(x){const n={schemaVersion:1,folders:[],items:[],notes:[],goals:[],comments:[],edges:[],tomb:[]},im=x.localImages||{};
 for(const r of x.records){const d=r.data||{},c=COLL[r.type];if(!c)continue;
  const b={id:r.id,created_at:r.created_at,updated_at:r.updated_at,deleted_at:r.deleted_at||"",date:Date.parse(r.created_at)||0};
  if(r.type==="folder")Object.assign(b,{name:r.title,p:d.parent||null});
  else if(r.type==="goal")Object.assign(b,{name:r.title,desc:d.desc||"",done:!!d.done});
  else if(r.type==="item")Object.assign(b,{title:r.title,url:d.url||"",does:d.does||"",note:d.note||"",tags:d.tags||[],col:d.folder||null,img:im[r.id]||null,fid:(d.image&&d.image.driveFileId)||""});
  else if(r.type==="note")Object.assign(b,{title:r.title,body:d.body||"",col:d.folder||null});
  else Object.assign(b,{item:d.item,text:d.text});
  if(b.deleted_at)n.tomb.push({...b,_c:c});else n[c].push(b)}
 for(const e of x.edges||[]){const b={...e,deleted_at:e.deleted_at||""};if(b.deleted_at)n.tomb.push({...b,_c:"edges"});else n.edges.push(b)}
 return clean(n)}
function mergeStore(a,b){const m=new Map(),E=new Set(),add=(r,e)=>{const x=m.get(r.id);if(!x||r.updated_at>x.updated_at){m.set(r.id,r);if(e)E.add(r.id)}};
 a.records.forEach(r=>add(r));(a.edges||[]).forEach(r=>add(r,1));b.records.forEach(r=>add(r));(b.edges||[]).forEach(r=>add(r,1));
 const all=[...m.values()];return{schemaVersion:1,records:all.filter(r=>!E.has(r.id)),edges:all.filter(r=>E.has(r.id)),localImages:{...(a.localImages||{}),...(b.localImages||{})}}}
function mig3(d){const M=new Map(),nid=k=>{if(!M.has(k))M.set(k,uid());return M.get(k)},iso=ms=>new Date(ms||Date.now()).toISOString(),t=now(),
 E=(f,to,ty)=>({id:uid(),from:f,to,edge_type:ty,created_at:t,updated_at:t,deleted_at:""}),
 T=(o,ms)=>({created_at:iso(ms),updated_at:iso(ms),deleted_at:"",date:ms||0}),
 n={schemaVersion:1,folders:[],items:[],notes:[],goals:[],comments:[],edges:[],tomb:[]};
 d.folders.forEach(f=>n.folders.push({id:nid(f.id),name:f.name,p:f.p?nid(f.p):null,created_at:t,updated_at:t,deleted_at:"",date:0}));
 d.goals.forEach(g=>n.goals.push({id:nid(g.id),name:g.name,desc:g.desc||"",done:!!g.done,...T(g,g.date)}));
 d.items.forEach(i=>{const{id:o,goals,cmts,col,...r}=i;n.items.push({...r,id:nid(o),col:col?nid(col):null,...T(i,i.date)});
  (goals||[]).forEach(g=>n.edges.push(E(nid(o),nid(g),"serves")));
  (cmts||[]).forEach(c=>n.comments.push({id:nid(c.id),item:nid(o),text:c.t,...T(c,c.d)}))});
 d.notes.forEach(x=>{const{id:o,links,col,...r}=x;n.notes.push({...r,id:nid(o),col:col?nid(col):null,...T(x,x.date)});(links||[]).forEach(l=>n.edges.push(E(nid(o),nid(l),"mentions")))});
 return clean(n)}
function persist(){stamp();
 if(!DB.db){try{localStorage.setItem("keepsake-v3",JSON.stringify(S));return true}catch(e){toast("Storage is full or blocked. Please back up now.");return false}}
 saving=saving.then(()=>DB.set("state3",S)).catch(()=>toast("Could not save. Please back up now."));return true}
async function init(){
 let d=null,v3=false;
 try{DB.db=await DB.open();d=await DB.get("state3");v3=!!d;if(!d)d=await DB.get("state")}catch(e){DB.db=null}
 if(!d){try{const r=localStorage.getItem("keepsake-v3")||localStorage.getItem(KEY);if(r)d=JSON.parse(r)}catch(e){}}
 if(d&&!d.schemaVersion)d=mig3(mig(d));
 if(d)S=clean({...S,...d});
 if(DB.db&&!v3){try{await DB.set("state3",S);const c=await DB.get("state3");if(!c||c.items.length!==S.items.length||c.notes.length!==S.notes.length)throw 0}catch(e){DB.db=null;toast("Using basic storage. Please back up.")}}
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 prime();render()}
function toast(m){const t=$("toast");t.textContent=m;t.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display="none",2800)}
const uid=()=>crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:r&3|8).toString(16)});
const now=()=>new Date().toISOString();
function esc(s){const d=document.createElement("div");d.textContent=s;return d.innerHTML}
function domain(u){try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return ""}}
function fixUrl(u){u=u.trim();if(u&&!/^https?:\/\//i.test(u))u="https://"+u;return u}
const itemName=i=>i.title||domain(i.url)||"Untitled";
const goalOf=id=>S.goals.find(g=>g.id===id);
const itemGoals=i=>S.edges.filter(e=>e.from===i.id&&e.edge_type==="serves").map(e=>goalOf(e.to)).filter(Boolean);
const linksOf=n=>S.edges.filter(e=>e.from===n.id&&e.edge_type==="mentions").map(e=>S.items.find(i=>i.id===e.to)).filter(Boolean);
const inGoal=i=>curGoal==="none"?!itemGoals(i).length:S.edges.some(e=>e.from===i.id&&e.to===curGoal&&e.edge_type==="serves");
const kids=id=>S.folders.filter(f=>(f.p||null)===id);
function path(id){const a=[];while(id){const f=S.folders.find(x=>x.id===id);if(!f)break;a.unshift(f);id=f.p||null}return a}
function opts(sel){return `<option value="">Home (no folder)</option>`+(function w(p,d){return kids(p).map(f=>`<option value="${f.id}" ${f.id===sel?"selected":""}>${"\u00a0\u00a0".repeat(d)}${esc(f.name)}</option>`+w(f.id,d+1)).join("")})(null,0)}
function tree(p,d){return kids(p).map(f=>`<button class="col ${cur===f.id?"on":""}" style="padding-left:${10+d*16}px" data-c="${f.id}">📁 ${esc(f.name)}</button>`+tree(f.id,d+1)).join("")}
function where(x){return x.col?`<div class="dom">in ${path(x.col).map(f=>esc(f.name)).join(" / ")}</div>`:""}
function ask(msg,def,ok){return new Promise(r=>{const d=$("adlg"),i=$("a_in"),txt=def!==null;$("a_msg").textContent=msg;i.hidden=!txt;i.value=txt?def:"";$("a_ok").textContent=ok||"OK";
 const done=v=>{d.close();r(v)};
 $("a_ok").onclick=()=>done(txt?i.value:true);$("a_no").onclick=()=>done(txt?null:false);
 d.oncancel=e=>{e.preventDefault();done(txt?null:false)};i.onkeydown=e=>{if(e.key==="Enter")$("a_ok").click()};
 d.showModal();if(txt)i.focus()})}
const OPEN=new Set();
function fitNotes(){document.querySelectorAll(".note.cl").forEach(n=>{const id=n.dataset.nid,o=OPEN.has(id);n.classList.toggle("open",o);
 if(o||n.scrollHeight>n.clientHeight+1){const b=document.createElement("button");b.className="more";b.dataset.more=id;b.textContent=o?"Read less":"Read more";n.after(b)}})}
function flash(id){const e=$(id);if(!e)return;e.scrollIntoView({block:"center"});e.classList.add("flash");setTimeout(()=>e.classList.remove("flash"),2200)}

function backHtml(i){const ns=S.notes.filter(n=>S.edges.some(e=>e.from===n.id&&e.to===i.id&&e.edge_type==="mentions"));return ns.length?`<div class="tags">${ns.map(n=>`<button class="lk" data-gonote="${n.id}">Note: ${esc(n.title||"Untitled note")}</button>`).join("")}</div>`:""}
function cmtHtml(i){return `<div class="cmts">${S.comments.filter(c=>c.item===i.id).map(c=>`<div class="cm"><span>${esc(c.text)}</span><small>${new Date(c.created_at).toLocaleDateString()}</small><button data-delc="${i.id}|${c.id}" aria-label="Delete comment">×</button></div>`).join("")}<form class="cf" data-form="${i.id}"><input name="c" placeholder="Add a comment…" aria-label="Add a comment" autocomplete="off"><button class="sec" type="submit">Post</button></form></div>`}
function itemCard(i,q){return `<article class="item" id="it-${i.id}">${i.img?`<img src="${i.img}" alt="${esc(i.title)}" data-big="${i.id}">`:""}
 <div class="b"><h3>${esc(itemName(i))}</h3>${i.url?`<div class="dom">${esc(domain(i.url))}</div>`:""}${q?where(i):""}
 ${i.does?`<div class="does"><b>Does:</b> ${esc(i.does)}</div>`:""}
 ${i.note?`<div class="note cl" data-nid="${i.id}">${esc(i.note)}</div>`:""}
 ${itemGoals(i).length?`<div class="tags">${itemGoals(i).map(g=>`<button class="lk" data-g="${g.id}">🎯 ${esc(g.name)}</button>`).join("")}</div>`:""}
 ${i.tags&&i.tags.length?`<div class="tags">${i.tags.map(t=>`<span>${esc(t)}</span>`).join("")}</div>`:""}
 ${backHtml(i)}${cmtHtml(i)}<div class="acts">${i.url?`<a href="${esc(i.url)}" target="_blank" rel="noopener noreferrer">Open</a>`:""}<button data-edit="${i.id}">Edit</button><button data-del="${i.id}">Delete</button></div></div></article>`}
function noteCard(n,q){const its=linksOf(n);
 return `<article class="item" id="nt-${n.id}"><div class="b"><h3>📝 ${esc(n.title||"Untitled note")}</h3>${q?where(n):""}<div class="note cl" data-nid="${n.id}">${esc(n.body)}</div>${its.length?`<div class="tags">${its.map(i=>`<button class="lk" data-goitem="${i.id}">${esc(itemName(i))}</button>`).join("")}</div>`:""}<div class="acts"><button data-nedit="${n.id}">Edit</button><button data-ndel="${n.id}">Delete</button></div></div></article>`}

function render(){
 const q=$("q").value.toLowerCase().trim();
 if(curGoal&&curGoal!=="none"&&!goalOf(curGoal))curGoal=null;
 const gl=curGoal&&curGoal!=="none"?goalOf(curGoal):null;
 $("gdesc").innerHTML=(!q&&gl)?`${gl.desc?`<div class="note" style="margin-bottom:10px">${esc(gl.desc)}</div>`:""}<div class="bar"><button class="sec" data-goaledit="${gl.id}">Edit goal</button><button class="sec" data-goaldone="${gl.id}">${gl.done?"Reopen":"Mark done"}</button><button class="sec" data-goaldel="${gl.id}">Delete goal</button></div>`:"";
 $("cols").innerHTML=`<button class="col ${cur===null&&!curGoal?"on":""}" data-c="">🏠 Home</button>`+tree(null,0)+`<div class="sec-h">🎯 Goals</div>`+[...S.goals].sort((a,b)=>!!a.done-!!b.done).map(g=>`<button class="col ${curGoal===g.id?"on":""}" data-g="${g.id}">${g.done?"✅":"🎯"} ${esc(g.name)}</button>`).join("")+`<button class="col ${curGoal==="none"?"on":""}" data-g="none">❔ No goal yet</button>`;
 $("title").innerHTML=q?"Search results":curGoal==="none"?"❔ No goal yet":gl?`🎯 ${esc(gl.name)}${gl.done?" ✅":""}`:[{id:"",name:"Home"},...path(cur)].map(f=>`<button class="lk" data-c="${f.id}">${esc(f.name)}</button>`).join(" / ")+(cur?` <button class="sec" id="ren" style="font-size:13px">Rename</button> <button class="sec" id="delc" style="font-size:13px">Delete folder</button>`:"");
 const gm=!q&&curGoal,m=s=>!q||s.toLowerCase().includes(q),here=x=>q||(x.col||null)===cur;
 const fs=gm?[]:(q?S.folders:kids(cur)).filter(f=>m(f.name));
 const ns=gm?[]:S.notes.filter(n=>here(n)&&m((n.title||"")+" "+n.body)).sort((a,b)=>b.date-a.date);
 const its=S.items.filter(i=>(gm?inGoal(i):here(i))&&m([i.title,i.note,i.does,itemGoals(i).map(g=>g.name).join(" "),i.url,(i.tags||[]).join(" "),S.comments.filter(c=>c.item===i.id).map(c=>c.text).join(" ")].join(" "))).sort((a,b)=>b.date-a.date);
 const fc=f=>{const a=kids(f.id).length,b=S.notes.filter(n=>n.col===f.id).length,c=S.items.filter(i=>i.col===f.id).length;return `<article class="item fold" data-c="${f.id}"><div class="b"><h3>📁 ${esc(f.name)}</h3><div class="dom">${a} folders · ${b} notes · ${c} items</div></div></article>`};
 const html=fs.map(fc).join("")+ns.map(n=>noteCard(n,q)).join("")+its.map(i=>itemCard(i,q||gm)).join("");
 $("grid").innerHTML=html||`<div class="empty" style="grid-column:1/-1">${q?"Nothing matches your search.":gm?(gl?"Nothing serves this goal yet. Edit a saved item and tick this goal.":"Every saved item serves a goal. Nice."):"This place is empty. Use “+ Folder” to organize, “+ Note” to write, or “+ Save item” to keep a link or image."}</div>`;
 fitNotes();
}

function openDlg(id){
 editId=id||null;const it=S.items.find(i=>i.id===id)||{};
 $("dt").textContent=id?"Edit item":"Save something";
 $("f_does").value=it.does||"";iGoals=new Set(it.id?itemGoals(it).map(g=>g.id):[]);if(!id&&curGoal&&goalOf(curGoal))iGoals.add(curGoal);drawGoalPick();$("f_url").value=it.url||"";$("f_title").value=it.title||"";$("f_note").value=it.note||"";$("f_tags").value=(it.tags||[]).join(", ");$("f_img").value="";
 $("f_col").innerHTML=opts(id?it.col:cur);imgData=it.img||null;showPrev();$("dlg").showModal();
}
function showPrev(){const p=$("prev");if(imgData){p.src=imgData;p.hidden=false}else p.hidden=true}
function shrink(file){
 const r=new FileReader();
 r.onload=()=>{const im=new Image();im.onload=()=>{const mx=900,s=Math.min(1,mx/Math.max(im.width,im.height));
  const c=document.createElement("canvas");c.width=im.width*s;c.height=im.height*s;c.getContext("2d").drawImage(im,0,0,c.width,c.height);
  imgData=c.toDataURL("image/jpeg",.75);showPrev()};im.src=r.result};
 r.readAsDataURL(file);
}
$("f_img").onchange=e=>{if(e.target.files[0])shrink(e.target.files[0])};
document.addEventListener("paste",e=>{if(!$("dlg").open)return;for(const it of e.clipboardData.items)if(it.type.startsWith("image/")){shrink(it.getAsFile());toast("Screenshot added");break}});
$("add").onclick=()=>openDlg();
$("cancel").onclick=()=>$("dlg").close();
$("save").onclick=()=>{
 const url=fixUrl($("f_url").value),title=$("f_title").value.trim();
 if(!url&&!imgData&&!title&&!$("f_note").value.trim()){toast("Add a link, an image, or a note first.");return}
 const data={url,img:imgData,title,note:$("f_note").value.trim(),tags:$("f_tags").value.split(",").map(t=>t.trim()).filter(Boolean),does:$("f_does").value.trim(),col:$("f_col").value||null};
 let it2;if(editId){it2=S.items.find(i=>i.id===editId);Object.assign(it2,data)}else{it2={id:uid(),date:Date.now(),...data};S.items.push(it2)}setEdges(it2.id,"serves",[...iGoals]);
 if(persist()){$("dlg").close();toast("Saved")}render();
};

function drawPick(){const f=$("n_f").value.toLowerCase();
 $("n_list").innerHTML=S.items.filter(i=>!f||(itemName(i)+" "+domain(i.url)+" "+(i.tags||[]).join(" ")).toLowerCase().includes(f)).map(i=>`<label class="pk"><input type="checkbox" data-pick="${i.id}" ${nSel.has(i.id)?"checked":""}> ${esc(itemName(i))}</label>`).join("")||`<div class="dom">No saved items found.</div>`}
function openNote(id){nEdit=id||null;const n=S.notes.find(x=>x.id===id)||{};
 $("n_title").value=n.title||"";$("n_body").value=n.body||"";$("n_f").value="";$("n_col").innerHTML=opts(id?n.col:cur);nSel=new Set(n.id?linksOf(n).map(i=>i.id):[]);drawPick();$("ndlg").showModal()}
$("n_f").oninput=drawPick;
function drawGoalPick(){$("f_goals").innerHTML=S.goals.filter(g=>!g.done||iGoals.has(g.id)).map(g=>`<label class="pk"><input type="checkbox" data-gpick="${g.id}" ${iGoals.has(g.id)?"checked":""}> ${esc(g.name)}</label>`).join("")||`<div class="dom">No goals yet. Create one from the sidebar.</div>`}
document.addEventListener("change",e=>{const d=e.target.dataset||{};if(d.pick){e.target.checked?nSel.add(d.pick):nSel.delete(d.pick)}if(d.gpick){e.target.checked?iGoals.add(d.gpick):iGoals.delete(d.gpick)}});
$("n_cancel").onclick=()=>$("ndlg").close();
$("n_save").onclick=()=>{const title=$("n_title").value.trim(),body=$("n_body").value.trim();
 if(!title&&!body){toast("Write something first.");return}
 const hay=(title+" "+body).toLowerCase();
 S.items.forEach(i=>{const nm=(i.title||"").toLowerCase();if(nm.length>=3&&hay.includes(nm))nSel.add(i.id)});
 const d={title,body,col:$("n_col").value||null};
 let n2;if(nEdit){n2=S.notes.find(x=>x.id===nEdit);Object.assign(n2,d)}else{n2={id:uid(),date:Date.now(),...d};S.notes.push(n2)}setEdges(n2.id,"mentions",[...nSel]);
 if(persist()){$("ndlg").close();toast("Note saved")}render()};
$("newNote").onclick=()=>openNote();

$("newFolder").onclick=async()=>{const n=await ask("Name your new folder"+(cur?" (inside “"+path(cur).slice(-1)[0].name+"”)":"")+":","");if(n&&n.trim()){S.folders.push({id:uid(),name:n.trim(),p:cur});persist();render()}};
document.addEventListener("click",e=>{
 const t=e.target,c=t.closest("[data-c]");
 if(c){cur=c.dataset.c||null;curGoal=null;$("q").value="";render();return}
 const g=t.closest("[data-g]");if(g){curGoal=g.dataset.g;cur=null;$("q").value="";render();return}
 if(t.dataset.edit)openDlg(t.dataset.edit);
 if(t.dataset.del){const id=t.dataset.del;ask("Delete this item?",null,"Delete").then(ok=>{if(ok){killDeep("items",id);persist();render()}})}
 if(t.dataset.big){$("bigimg").src=S.items.find(i=>i.id===t.dataset.big).img;$("big").showModal()}
 if(t.id==="closebig")$("big").close();
 if(t.dataset.more){const id=t.dataset.more,n=document.querySelector(`.note[data-nid="${id}"]`),o=!OPEN.has(id);o?OPEN.add(id):OPEN.delete(id);n.classList.toggle("open",o);t.textContent=o?"Read less":"Read more"}
 if(t.dataset.nedit)openNote(t.dataset.nedit);
 if(t.dataset.goaledit)openGoal(t.dataset.goaledit);
 if(t.dataset.goaldone){const g=goalOf(t.dataset.goaldone);g.done=!g.done;persist();render()}
 if(t.dataset.goaldel){const id=t.dataset.goaldel;ask("Delete this goal? Your saved items stay, they just lose this goal.",null,"Delete").then(ok=>{if(ok){killDeep("goals",id);curGoal=null;persist();render()}})}
 if(t.dataset.ndel){const id=t.dataset.ndel;ask("Delete this note?",null,"Delete").then(ok=>{if(ok){killDeep("notes",id);persist();render()}})}
 if(t.dataset.goitem){const it=S.items.find(i=>i.id===t.dataset.goitem);cur=it.col||null;curGoal=null;$("q").value="";render();flash("it-"+it.id)}
 if(t.dataset.gonote){const n=S.notes.find(i=>i.id===t.dataset.gonote);cur=n.col||null;curGoal=null;$("q").value="";render();flash("nt-"+n.id)}
 if(t.dataset.delc){kill("comments",t.dataset.delc.split("|")[1]);persist();render()}
 if(t.id==="ren"){const f=S.folders.find(x=>x.id===cur);ask("New name for this folder:",f.name,"Rename").then(n=>{if(n&&n.trim()){f.name=n.trim();persist();render()}})}
 if(t.id==="delc"){const f=S.folders.find(x=>x.id===cur),fid=cur;ask("Delete the folder “"+f.name+"”? Everything inside moves up one level.",null,"Delete").then(ok=>{if(ok){const up=f.p||null;S.folders.forEach(x=>{if(x.p===fid)x.p=up});[...S.items,...S.notes].forEach(x=>{if(x.col===fid)x.col=up});kill("folders",f.id);cur=up;persist();render()}})}
});
document.addEventListener("submit",e=>{const f=e.target.closest("[data-form]");if(!f)return;e.preventDefault();const v=f.c.value.trim();if(!v)return;S.comments.push({id:uid(),item:f.dataset.form,text:v,date:Date.now()});persist();render();toast("Comment added")});
function openGoal(id){gEdit=id||null;const g=goalOf(id)||{};$("g_t").textContent=id?"Edit goal":"New goal";$("g_name").value=g.name||"";$("g_desc").value=g.desc||"";$("gdlg").showModal()}
$("newGoal").onclick=()=>openGoal();
$("g_cancel").onclick=()=>$("gdlg").close();
$("g_save").onclick=()=>{const name=$("g_name").value.trim();if(!name){toast("Give your goal a name.");return}
 const d={name,desc:$("g_desc").value.trim()};
 if(gEdit)Object.assign(goalOf(gEdit),d);else{const g={id:uid(),date:Date.now(),done:false,...d};S.goals.push(g);curGoal=g.id;cur=null}
 if(persist()){$("gdlg").close();toast("Goal saved")}render()};
$("q").oninput=render;
function dl(o,name){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:"application/json"}));a.download=name+"-"+new Date().toISOString().slice(0,10)+".json";document.body.appendChild(a);a.click();a.remove()}
$("exp").onclick=()=>{dl(toStore(true),"keepsake-backup");toast("Backup file created")};
$("expi").onclick=()=>{dl(toStore(false),"keepsake-for-instinct");toast("Export created")};
$("imp").onclick=()=>$("impf").click();
$("impf").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{let d=JSON.parse(r.result);
 if(!d.records&&d.items){const keep=S;S=mig3(mig(d));d=toStore(true);S=keep}
 if(!d.records||d.schemaVersion>1)throw 0;
 ask("Merge this file into your data? Newer edits win, and nothing is replaced wholesale.",null,"Merge").then(ok=>{if(ok){S=fromStore(mergeStore(toStore(true),d));prime();persist();cur=null;curGoal=null;render();toast("Merged")}})}catch(x){toast("That file is not a Keepsake file this version can read.")}};r.readAsText(f);e.target.value=""};
render();
init();
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}))}
