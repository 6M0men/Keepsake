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
 prime();render();initSnaps();finishShare()}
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
 return `<article class="item" id="nt-${n.id}"><div class="b"><h3>${ic("note")}${esc(n.title||"Untitled note")}</h3>${q?where(n):""}<div class="note cl" data-nid="${n.id}">${esc(n.body)}</div>${its.length?`<div class="tags">${its.map(i=>`<button class="lk" data-goitem="${i.id}">${esc(itemName(i))}</button>`).join("")}</div>`:""}<div class="acts"><button data-nedit="${n.id}">Edit</button><button data-ndel="${n.id}">Delete</button></div></div></article>`}


/* ============================================================
   v4 preview UI
   Data layer above is unchanged from v3, so the preview reads and
   writes exactly the same storage keys as the live app.
   ============================================================ */
let view="all",snaps=[],lastExportAt="";

/* ---------- snapshots, last 5, inside IndexedDB ---------- */
async function loadSnaps(){snaps=[];if(!DB.db)return;
 try{snaps=(await DB.get("backups"))||[]}catch(e){snaps=[]}
 try{lastExportAt=(await DB.get("lastExportAt"))||""}catch(e){lastExportAt=""}}
async function snapNow(force){if(!DB.db)return false;
 const body=JSON.stringify(toStore(true)),last=snaps[snaps.length-1];
 if(!force&&last&&last.body===body)return false;
 const make=(b,noImg)=>({at:now(),body:b,noImg:!!noImg,items:S.items.length,notes:S.notes.length,folders:S.folders.length,goals:S.goals.length});
 const trySave=async list=>{try{await DB.set("backups",list);snaps=list;return true}catch(e){return false}};
 // Keep the newest 5. If the browser refuses for space, drop the oldest and retry.
 let next=snaps.concat([make(body)]).slice(-5);
 while(next.length>1){if(await trySave(next))return true;next=next.slice(1)}
 if(await trySave(next))return true;
 // Last resort: a snapshot without images is far smaller, and still protects every record.
 const small=[make(JSON.stringify(toStore(false)),true)];
 if(await trySave(small)){toast("Backup saved without images: storage is full");return true}
 return false}
function initSnaps(){loadSnaps().then(()=>{snapNow();setInterval(()=>snapNow(),1800000)})}
// An installed app can stay open for days, so back up when it goes to the background too.
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")snapNow()});
const lastBackup=()=>snaps.length?snaps[snaps.length-1].at:"";

/* ---------- export / import ---------- */
function dl(o,name){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:"application/json"}));
 a.download=name+"-"+new Date().toISOString().slice(0,10)+".json";document.body.appendChild(a);a.click();a.remove()}
async function markExport(at){lastExportAt=at||now();if(DB.db){try{await DB.set("lastExportAt",lastExportAt)}catch(e){}}}
// The anchor is taken before the file is built, so nothing edited during the export is skipped next time.
function changesSince(){const t=Date.parse(lastExportAt)||0,o=toStore(true);
 o.since=lastExportAt||null;
 o.records=o.records.filter(r=>Date.parse(r.updated_at)>t);
 o.edges=o.edges.filter(e=>Date.parse(e.updated_at)>t);
 const keep=new Set(o.records.filter(r=>r.type==="item").map(r=>r.id));
 Object.keys(o.localImages||{}).forEach(k=>{if(!keep.has(k))delete o.localImages[k]});
 return o}
function changesCount(){const t=Date.parse(lastExportAt)||0,o=toStore(false);
 return o.records.filter(r=>Date.parse(r.updated_at)>t).length+o.edges.filter(e=>Date.parse(e.updated_at)>t).length}
async function copyText(){const t=JSON.stringify(toStore(false),null,1);
 try{await navigator.clipboard.writeText(t)}catch(e){const ta=document.createElement("textarea");ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove()}
 toast("Copied the file as text")}
const when=iso=>iso?new Date(iso).toLocaleString([], {dateStyle:"medium",timeStyle:"short"}):"—";

/* ---------- link details preference (on by default) ---------- */
const PREF_FETCH="keepsake-fetch-previews";
function fetchPref(){try{return localStorage.getItem(PREF_FETCH)!=="0"}catch(e){return true}}
function setFetchPref(on){try{localStorage.setItem(PREF_FETCH,on?"1":"0")}catch(e){}}

/* ---------- settings screen ---------- */
function settingsHtml(){
 const cc=lastExportAt?changesCount():0;
 const rows=snaps.length?snaps.map((s,i)=>s).reverse().map((s,n)=>`<div class="snap"><div><b>${when(s.at)}</b><div class="dom">${s.items} items · ${s.notes} notes · ${s.folders} folders · ${s.goals} goals</div></div><button class="sec" data-set="restore" data-i="${snaps.length-1-n}">Restore</button></div>`).join("")
  :`<div class="dom">No snapshots yet. One is saved each time the app opens.</div>`;
 return `<div class="settings">
 <section class="scard"><h3>Link details</h3>
  <p class="dom">When you add a link, Keepsake reads the page for its title, description and image.</p>
  <label class="swrow"><input type="checkbox" id="prefFetch"${fetchPref()?" checked":""}><span class="sw" aria-hidden="true"></span><span>Fetch link details</span></label></section>
 <section class="scard"><h3>Backup</h3>
  <p class="dom">A full snapshot is kept inside this browser when the app opens, when it goes to the background, and every 30 minutes while it is open. The last 5 are kept.</p>
  <div class="srow"><button class="pri" data-set="backup">Back up now</button></div>
  <div class="snaps">${rows}</div></section>
 <section class="scard"><h3>Export</h3>
  <p class="dom">A file you can keep, edit, or hand to your assistant.</p>
  <div class="srow"><button class="sec" data-set="expall">Export everything</button><button class="sec" data-set="expchg">Export changes since last export</button><button class="sec" data-set="copy">Copy as text</button></div>
  <p class="dom" style="margin-top:8px">Last export: ${lastExportAt?when(lastExportAt):"never"}${lastExportAt?` · ${cc} record${cc===1?"":"s"} changed since then`:""}</p></section>
 <section class="scard"><h3>Import</h3>
  <p class="dom">Merges a Keepsake file into what is here. Newer edits win; nothing is replaced wholesale.</p>
  <div class="srow"><button class="sec" data-set="imp">Import / merge a file</button></div></section>
 <section class="scard"><h3>Recovery check</h3>
  <p class="dom">Looks for Keepsake data anywhere in this browser. It changes nothing.</p>
  <div class="srow"><a class="sec" href="recover.html">Open recovery check</a></div></section>
 <section class="scard"><h3>About</h3>
  <p class="dom">Keepsake v5 · ${S.items.length} items · ${S.notes.length} notes · ${S.folders.length} folders · ${S.goals.length} goals</p>
  <p class="dom" id="storageUsed">Storage: checking…</p>
  <p class="dom">Last backup: ${lastBackup()?when(lastBackup()):"none yet"}</p></section>
 </div>`}
function afterSettings(){const el=$("storageUsed");if(!el||!navigator.storage||!navigator.storage.estimate)return;
 navigator.storage.estimate().then(e=>{const m=(e.usage||0)/1048576;el.textContent="Storage used: "+m.toFixed(m<1?2:1)+" MB"}).catch(()=>{el.textContent="Storage used: not reported by this browser"})}

async function settingsAction(a,i){
 if(a==="backup"){const ok=await snapNow(true);toast(ok?"Snapshot saved":"Could not save a snapshot");if(view==="settings")render();return}
 if(a==="restore"){const s=snaps[+i];if(!s)return;
  const ok=await ask("Restore the snapshot from "+when(s.at)+"? Anything newer in this browser is replaced.",null,"Restore");
  if(!ok)return;
  try{const d=JSON.parse(s.body);S=clean(fromStore(d));prime();persist();view="all";cur=null;curGoal=null;render();toast("Snapshot restored")}
  catch(x){toast("That snapshot could not be read.")}
  return}
 if(a==="expall"){const t0=now(),o=toStore(true);o.exportedAt=t0;dl(o,"keepsake-export");markExport(t0);toast("Exported everything");if(view==="settings")render();return}
 if(a==="expchg"){const had=!!lastExportAt,t0=now(),o=changesSince();o.exportedAt=t0;
  if(!o.records.length&&!o.edges.length){toast(had?"Nothing has changed since your last export.":"Nothing saved yet, so there is nothing to export.");return}
  dl(o,"keepsake-changes");markExport(t0);
  toast(had?"Exported the changes":"No earlier export, so this file has everything");if(view==="settings")render();return}
 if(a==="copy"){copyText();return}
 if(a==="imp"){$("impf").click();return}
 if(a==="settings"){view="settings";cur=null;curGoal=null;$("q").value="";closeSide();render();return}
}


/* ---------- icons (inline SVG, so they never depend on an emoji font) ---------- */
const ICON={
 grid:'<rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/>',
 note:'<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4"/><path d="M9 12.5h6M9 16h4"/>',
 target:'<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.2"/>',
 folder:'<path d="M3 7.4A2.4 2.4 0 0 1 5.4 5h3.3l2 2h7.9A2.4 2.4 0 0 1 21 9.4v7.2A2.4 2.4 0 0 1 18.6 19H5.4A2.4 2.4 0 0 1 3 16.6z"/>',
 link:'<path d="M10.2 13.8a3.9 3.9 0 0 0 5.5 0l2.2-2.2a3.9 3.9 0 1 0-5.5-5.5l-1.2 1.2"/><path d="M13.8 10.2a3.9 3.9 0 0 0-5.5 0l-2.2 2.2a3.9 3.9 0 1 0 5.5 5.5l1.2-1.2"/>',
 gear:'<circle cx="12" cy="12" r="3.1"/><path d="M12 2.9l1.3 2 2.4-.5.5 2.4 2.1 1.2-1.1 2.1 1.1 2.1-2.1 1.2-.5 2.4-2.4-.5L12 21.1l-1.3-2-2.4.5-.5-2.4-2.1-1.2 1.1-2.1-1.1-2.1 2.1-1.2.5-2.4 2.4.5z"/>',
 check:'<path d="M20 6.5 9.2 17.3 4 12.1"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 ask:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.1 1-1.1 1.8"/><circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none"/>'
};
const ic=(n,cls)=>`<svg class="ic${cls?" "+cls:""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]||""}</svg>`;
function paintIcons(){document.querySelectorAll("[data-ic]").forEach(el=>{const c=el.className.replace(/\bic\b/g,"").trim();el.outerHTML=ic(el.dataset.ic,c)})}

/* ---------- rendering ---------- */
function crumbHtml(parts){return `<div class="crumbs">`+parts.map((p,i)=>{const last=i===parts.length-1;
 return (p.id!==undefined&&!last?`<button data-c="${p.id}">${esc(p.name)}</button>`:`<span class="${last?"here":""}">${esc(p.name)}</span>`)+(last?"":`<span class="sep">/</span>`)}).join("")+`</div>`}
const secBlock=(label,html)=>html?`<div class="sec-h">${label}</div><div class="grid">${html}</div>`:"";
function goalRow(g){const n=S.items.filter(i=>S.edges.some(e=>e.from===i.id&&e.to===g.id&&e.edge_type==="serves")).length;
 return `<button class="goalrow${g.done?" done":""}" data-g="${g.id}"><span class="gt">${ic(g.done?"check":"target")}${esc(g.name)}</span><span class="dom">${n} item${n===1?"":"s"}</span></button>`}
function folderCard(f){const a=kids(f.id).length,b=S.notes.filter(n=>n.col===f.id).length,c=S.items.filter(i=>i.col===f.id).length;
 return `<article class="item fold" data-c="${f.id}"><div class="b"><h3>${ic("folder")}${esc(f.name)}</h3><div class="dom">${a} folders · ${b} notes · ${c} items</div></div></article>`}
const byDate=(a,b)=>b.date-a.date;
const hit=(s,q)=>(s||"").toLowerCase().includes(q);
const itemHay=i=>[i.title,i.note,i.does,i.url,(i.tags||[]).join(" "),itemGoals(i).map(g=>g.name).join(" "),S.comments.filter(c=>c.item===i.id).map(c=>c.text).join(" ")].join(" ");
function ftree(p,d){return kids(p).map(f=>`<button class="col ${view==="folder"&&cur===f.id?"on":""}" style="padding-left:${10+d*16}px" data-c="${f.id}">${ic("folder")}${esc(f.name)}</button>`+ftree(f.id,d+1)).join("")}
const isEmptyApp=()=>!S.items.length&&!S.notes.length&&!S.folders.length&&!S.goals.length;
function emptyAdd(){return `<div class="empty">Nothing here yet. Tap <b>+ Add</b> to keep a link, a note or a folder.`+(isEmptyApp()?`<div class="empty-act"><button class="sec" id="seedExample">See an example</button></div>`:"")+`</div>`}

function render(){
 const q=$("q").value.trim().toLowerCase();
 if(curGoal&&curGoal!=="none"&&!goalOf(curGoal)){curGoal=null;if(view==="goal")view="goals"}
 $("tree").innerHTML=ftree(null,0)||`<div class="side-empty">No folders yet.</div>`;
 document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("on",!q&&view===b.dataset.view));
 $("gear").classList.toggle("on",view==="settings");
 document.body.classList.toggle("at-settings",view==="settings");

 const gl=curGoal&&curGoal!=="none"?goalOf(curGoal):null;
 let crumbs="",body="";

 if(q){
  crumbs=crumbHtml([{name:"Search"}]);
  const its=S.items.filter(i=>hit(itemHay(i),q)).sort(byDate);
  const ns=S.notes.filter(n=>hit((n.title||"")+" "+n.body,q)).sort(byDate);
  const gs=S.goals.filter(g=>hit((g.name||"")+" "+(g.desc||""),q));
  body=secBlock("Goals",gs.map(goalRow).join(""))+secBlock("Notes",ns.map(n=>noteCard(n,true)).join(""))+secBlock("Items",its.map(i=>itemCard(i,true)).join(""));
  if(!body)body=`<div class="empty">Nothing matches “${esc($("q").value.trim())}”.</div>`;
 }
 else if(view==="settings"){crumbs=crumbHtml([{name:"Home",id:""},{name:"Settings"}]);body=settingsHtml()}
 else if(view==="notes"){
  crumbs=crumbHtml([{name:"Notes"}]);
  const ns=S.notes.slice().sort(byDate);
  body=secBlock("",ns.map(n=>noteCard(n,true)).join(""))||`<div class="empty">No notes yet. Tap <b>+ Add</b>, then <b>Note</b>.</div>`;
 }
 else if(view==="goals"){
  crumbs=crumbHtml([{name:"Goals"}]);
  const gs=S.goals.slice().sort((a,b)=>!!a.done-!!b.done);
  const free=S.items.filter(i=>!itemGoals(i).length).length;
  body=`<div class="goals">${gs.map(goalRow).join("")||`<div class="empty">No goals yet. Tap <b>+ Add</b>, then <b>Goal</b>.</div>`}</div>`
   +(free?`<button class="goalrow ghostrow" data-g="none"><span class="gt">${ic("ask")}Items with no goal</span><span class="dom">${free} item${free===1?"":"s"}</span></button>`:"");
 }
 else if(view==="goal"&&curGoal==="none"){
  crumbs=crumbHtml([{name:"Goals",id:""},{name:"No goal yet"}]);
  const its=S.items.filter(i=>!itemGoals(i).length).sort(byDate);
  body=secBlock("",its.map(i=>itemCard(i,true)).join(""))||`<div class="empty">Every saved item serves a goal. Nice.</div>`;
 }
 else if(view==="goal"&&gl){
  crumbs=crumbHtml([{name:"Goals",id:""},{name:gl.name}]);
  body=`<div class="goalhead"><h2 style="margin:0 0 6px">${ic("target")}${esc(gl.name)}${gl.done?" "+ic("check"):""}</h2>${gl.desc?`<div class="note">${esc(gl.desc)}</div>`:""}
   <div class="bar" style="margin:12px 0 0"><button class="sec" data-goaledit="${gl.id}">Edit goal</button><button class="sec" data-goaldone="${gl.id}">${gl.done?"Reopen":"Mark done"}</button><button class="sec" data-goaldel="${gl.id}">Delete goal</button></div></div>`;
  const its=S.items.filter(i=>S.edges.some(e=>e.from===i.id&&e.to===gl.id&&e.edge_type==="serves")).sort(byDate);
  body+=secBlock("",its.map(i=>itemCard(i,true)).join(""))||`<div class="empty">Nothing serves this goal yet. Open a saved item, tap Edit, and tick this goal.</div>`;
 }
 else if(view==="folder"){
  const p=path(cur);
  crumbs=crumbHtml([{name:"Home",id:""}].concat(p.map(f=>({name:f.name,id:f.id}))));
  const fs=kids(cur);
  const ns=S.notes.filter(n=>(n.col||null)===cur).sort(byDate);
  const its=S.items.filter(i=>(i.col||null)===cur).sort(byDate);
  body=secBlock("Folders",fs.map(folderCard).join(""))+secBlock("Notes",ns.map(n=>noteCard(n,false)).join(""))+secBlock("Items",its.map(i=>itemCard(i,false)).join(""));
  if(!body)body=`<div class="empty">This folder is empty. Tap <b>+ Add</b> to put something in it.</div>`;
 }
 else{
  crumbs=crumbHtml([{name:"Home"}]);
  const its=S.items.slice().sort(byDate);
  body=secBlock("",its.map(i=>itemCard(i,true)).join(""))||emptyAdd();
 }
 $("crumbs").innerHTML=crumbs;
 $("view").innerHTML=body;
 if(view==="settings")afterSettings();
 fitNotes();
}

/* ---------- add sheet ---------- */
function closeSide(){document.body.classList.remove("side-open")}
$("fab").onclick=()=>$("addSheet").showModal();
$("addCancel").onclick=()=>$("addSheet").close();
document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>{
 const k=b.dataset.add;$("addSheet").close();
 setTimeout(()=>{if(k==="link")openDlg();else if(k==="note")openNote();else if(k==="folder")newFolder();else openGoal()},30)}));
$("openSide").onclick=()=>document.body.classList.add("side-open");
$("closeSide").onclick=closeSide;
$("scrim").onclick=closeSide;

/* ---------- item form ---------- */
function openDlg(id){
 editId=id||null;const it=S.items.find(i=>i.id===id)||{};
 $("dt").textContent=id?"Edit item":"Save a link";
 $("f_does").value=it.does||"";iGoals=new Set(it.id?itemGoals(it).map(g=>g.id):[]);
 if(!id&&curGoal&&goalOf(curGoal))iGoals.add(curGoal);
 drawGoalPick();$("f_url").value=it.url||"";$("f_title").value=it.title||"";$("f_note").value=it.note||"";$("f_tags").value=(it.tags||[]).join(", ");$("f_img").value="";
 $("f_col").innerHTML=opts(id?it.col:cur);imgData=it.img||null;showPrev();
 dlSeq++;dlUrl="";dlgBusy(false);previewOn();$("dlg").showModal();
}
function showPrev(){const p=$("prev");if(imgData){p.src=imgData;p.hidden=false}else p.hidden=true}

/* ---------- link details: fill the form from the page ---------- */
let dlSeq=0,dlUrl="";
function dlgBusy(on,txt){const b=$("f_fetch");if(!b)return;b.disabled=!!on;b.textContent=on?(txt||"Reading the page…"):"Fetch details"}
function okUrl(u){try{const x=new URL(u);return x.protocol==="http:"||x.protocol==="https:"}catch(e){return false}}
function previewOn(){const on=fetchPref();if($("f_fetch"))$("f_fetch").hidden=!on;if($("f_hint"))$("f_hint").hidden=!on;return on}
async function pullDetails(){
 if(!previewOn())return;
 const url=fixUrl($("f_url").value);
 if(!okUrl(url)||dlUrl===url)return;
 dlUrl=url;const seq=++dlSeq;dlgBusy(true);
 let m=null;
 try{m=await KeepsakePreview.readPage(url,8000)}catch(e){m=null}
 if(seq!==dlSeq)return;
 if(!m){dlUrl="";dlgBusy(false);return}
 if(m.title&&!$("f_title").value.trim())$("f_title").value=m.title;
 if(m.description&&!$("f_does").value.trim())$("f_does").value=m.description;
 if(m.image&&!imgData){
  dlgBusy(true,"Adding the image…");
  let du=null;try{du=await KeepsakePreview.grabImage(m.image,8000)}catch(e){du=null}
  if(seq===dlSeq&&du&&!imgData){imgData=du;showPrev()}
 }
 if(seq===dlSeq)dlgBusy(false);
}
$("f_fetch").onclick=()=>{if($("dlg").open)pullDetails()};
$("f_url").addEventListener("blur",()=>{if($("dlg").open)pullDetails()});
function shrink(file){
 const r=new FileReader();
 r.onload=()=>{const im=new Image();im.onload=()=>{const mx=900,s=Math.min(1,mx/Math.max(im.width,im.height));
  const c=document.createElement("canvas");c.width=im.width*s;c.height=im.height*s;c.getContext("2d").drawImage(im,0,0,c.width,c.height);
  imgData=c.toDataURL("image/jpeg",.75);showPrev()};im.src=r.result};
 r.readAsDataURL(file);
}
$("f_img").onchange=e=>{if(e.target.files[0])shrink(e.target.files[0])};
document.addEventListener("paste",e=>{if(!$("dlg").open)return;for(const it of e.clipboardData.items)if(it.type.startsWith("image/")){shrink(it.getAsFile());toast("Screenshot added");break}});
$("cancel").onclick=()=>$("dlg").close();
$("save").onclick=()=>{
 const url=fixUrl($("f_url").value),title=$("f_title").value.trim();
 if(!url&&!imgData&&!title&&!$("f_note").value.trim()){toast("Add a link, an image, or a note first.");return}
 const data={url,img:imgData,title,note:$("f_note").value.trim(),tags:$("f_tags").value.split(",").map(t=>t.trim()).filter(Boolean),does:$("f_does").value.trim(),col:$("f_col").value||null};
 let it2;if(editId){it2=S.items.find(i=>i.id===editId);Object.assign(it2,data)}else{it2={id:uid(),date:Date.now(),...data};S.items.push(it2)}
 setEdges(it2.id,"serves",[...iGoals]);
 if(persist()){$("dlg").close();toast("Saved")}
 render();
};
function drawGoalPick(){$("f_goals").innerHTML=S.goals.filter(g=>!g.done||iGoals.has(g.id)).map(g=>`<label class="pk"><input type="checkbox" data-gpick="${g.id}" ${iGoals.has(g.id)?"checked":""}> ${esc(g.name)}</label>`).join("")||`<div class="dom">No goals yet. Add one with + Add.</div>`}
document.addEventListener("change",e=>{const d=e.target.dataset||{};
 if(e.target.id==="prefFetch"){setFetchPref(e.target.checked);toast(e.target.checked?"Link details will be fetched":"Link details stay manual")}
 if(d.pick){e.target.checked?nSel.add(d.pick):nSel.delete(d.pick)}if(d.gpick){e.target.checked?iGoals.add(d.gpick):iGoals.delete(d.gpick)}});

/* ---------- note form ---------- */
function drawPick(){const f=$("n_f").value.toLowerCase();
 $("n_list").innerHTML=S.items.filter(i=>!f||hit(itemName(i)+" "+domain(i.url)+" "+(i.tags||[]).join(" "),f)).map(i=>`<label class="pk"><input type="checkbox" data-pick="${i.id}" ${nSel.has(i.id)?"checked":""}> ${esc(itemName(i))}</label>`).join("")||`<div class="dom">No saved items found.</div>`}
function openNote(id){nEdit=id||null;const n=S.notes.find(x=>x.id===id)||{};
 $("n_title").value=n.title||"";$("n_body").value=n.body||"";$("n_f").value="";$("n_col").innerHTML=opts(id?n.col:cur);
 nSel=new Set(n.id?linksOf(n).map(i=>i.id):[]);drawPick();$("ndlg").showModal()}
$("n_f").oninput=drawPick;
$("n_cancel").onclick=()=>$("ndlg").close();
$("n_save").onclick=()=>{const title=$("n_title").value.trim(),body=$("n_body").value.trim();
 if(!title&&!body){toast("Write something first.");return}
 const hay=(title+" "+body).toLowerCase();
 S.items.forEach(i=>{const nm=(i.title||"").toLowerCase();if(nm.length>=3&&hay.includes(nm))nSel.add(i.id)});
 const d={title,body,col:$("n_col").value||null};
 let n2;if(nEdit){n2=S.notes.find(x=>x.id===nEdit);Object.assign(n2,d)}else{n2={id:uid(),date:Date.now(),...d};S.notes.push(n2)}
 setEdges(n2.id,"mentions",[...nSel]);
 if(persist()){$("ndlg").close();toast("Note saved")}
 render()};

/* ---------- goal form ---------- */
function openGoal(id){gEdit=id||null;const g=goalOf(id)||{};$("g_t").textContent=id?"Edit goal":"New goal";$("g_name").value=g.name||"";$("g_desc").value=g.desc||"";$("gdlg").showModal()}
$("g_cancel").onclick=()=>$("gdlg").close();
$("g_save").onclick=()=>{const name=$("g_name").value.trim();if(!name){toast("Give your goal a name.");return}
 const d={name,desc:$("g_desc").value.trim()};
 if(gEdit)Object.assign(goalOf(gEdit),d);else{const g={id:uid(),date:Date.now(),done:false,...d};S.goals.push(g);curGoal=g.id;cur=null;view="goal"}
 if(persist()){$("gdlg").close();toast("Goal saved")}
 render()};

/* ---------- new folder ---------- */
async function newFolder(){
 const inFolder=view==="folder"&&cur?path(cur).slice(-1)[0]:null;
 const n=await ask("Name your new folder"+(inFolder?" inside “"+inFolder.name+"”":"")+":","");
 if(n&&n.trim()){S.folders.push({id:uid(),name:n.trim(),p:inFolder?cur:null});persist();render();toast("Folder created")}}

/* ---------- clicks ---------- */
document.addEventListener("click",e=>{
 const t=e.target;
 if(t.id==="seedExample"){seedExample();return}
 const c=t.closest("[data-c]");
 if(c){view="folder";cur=c.dataset.c||null;curGoal=null;$("q").value="";closeSide();render();return}
 const g=t.closest("[data-g]");
 if(g){view="goal";curGoal=g.dataset.g;cur=null;$("q").value="";closeSide();render();return}
 const v=t.closest("[data-view]");
 if(v){view=v.dataset.view;cur=null;curGoal=null;$("q").value="";closeSide();render();return}
 const s=t.closest("[data-set]");
 if(s){settingsAction(s.dataset.set,s.dataset.i);return}
 if(t.dataset.edit)openDlg(t.dataset.edit);
 if(t.dataset.del){const id=t.dataset.del;ask("Delete this item?",null,"Delete").then(ok=>{if(ok){killDeep("items",id);persist();render()}})}
 if(t.dataset.big){$("bigimg").src=S.items.find(i=>i.id===t.dataset.big).img;$("big").showModal()}
 if(t.id==="closebig")$("big").close();
 if(t.dataset.more){const id=t.dataset.more,n=document.querySelector(`.note[data-nid="${id}"]`),o=!OPEN.has(id);o?OPEN.add(id):OPEN.delete(id);n.classList.toggle("open",o);t.textContent=o?"Read less":"Read more"}
 if(t.dataset.nedit)openNote(t.dataset.nedit);
 if(t.dataset.goaledit)openGoal(t.dataset.goaledit);
 if(t.dataset.goaldone){const g2=goalOf(t.dataset.goaldone);g2.done=!g2.done;persist();render()}
 if(t.dataset.goaldel){const id=t.dataset.goaldel;ask("Delete this goal? Your saved items stay, they just lose this goal.",null,"Delete").then(ok=>{if(ok){killDeep("goals",id);curGoal=null;view="goals";persist();render()}})}
 if(t.dataset.ndel){const id=t.dataset.ndel;ask("Delete this note?",null,"Delete").then(ok=>{if(ok){killDeep("notes",id);persist();render()}})}
 if(t.dataset.goitem){const it=S.items.find(i=>i.id===t.dataset.goitem);view="folder";cur=it.col||null;curGoal=null;$("q").value="";render();flash("it-"+it.id)}
 if(t.dataset.gonote){const n=S.notes.find(i=>i.id===t.dataset.gonote);view="folder";cur=n.col||null;curGoal=null;$("q").value="";render();flash("nt-"+n.id)}
 if(t.dataset.delc){kill("comments",t.dataset.delc.split("|")[1]);persist();render()}
 if(t.id==="ren"){const f=S.folders.find(x=>x.id===cur);ask("New name for this folder:",f.name,"Rename").then(n=>{if(n&&n.trim()){f.name=n.trim();persist();render()}})}
 if(t.id==="delc"){const f=S.folders.find(x=>x.id===cur),fid=cur;ask("Delete the folder “"+f.name+"”? Everything inside moves up one level.",null,"Delete").then(ok=>{if(ok){const up=f.p||null;S.folders.forEach(x=>{if(x.p===fid)x.p=up});[...S.items,...S.notes].forEach(x=>{if(x.col===fid)x.col=up});kill("folders",f.id);cur=up;persist();render()}})}
});
document.addEventListener("submit",e=>{const f=e.target.closest("[data-form]");if(!f)return;e.preventDefault();const v=f.c.value.trim();if(!v)return;
 S.comments.push({id:uid(),item:f.dataset.form,text:v,date:Date.now()});persist();render();toast("Comment added")});

/* ---------- import ---------- */
$("impf").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{
  try{let d=JSON.parse(r.result);
   if(!d.records&&d.items){const keep=S;S=mig3(mig(d));d=toStore(true);S=keep}
   if(!d.records||d.schemaVersion>1)throw 0;
   const before=new Map(toStore(true).records.map(x=>[x.id,x]));
   let added=0,updated=0,same=0,skipped=0;
   (d.records||[]).forEach(x=>{if(!COLL[x.type]){skipped++;return}const b=before.get(x.id);
    if(!b)added++;else if((x.updated_at||"")>(b.updated_at||""))updated++;else same++});
   const summary=added+" new, "+updated+" newer, "+same+" unchanged"+(skipped?", "+skipped+" skipped":"");
   ask("Merge this file? "+summary+". Nothing is replaced wholesale.",null,"Merge").then(async ok=>{
    if(!ok)return;
    await snapNow(true);          // a pre-merge snapshot, so a merge can be undone from Backup
    S=fromStore(mergeStore(toStore(true),d));prime();persist();cur=null;curGoal=null;view="all";render();
    ask("Merge done. "+summary+".",null,"OK")});
  }catch(x){toast("That file is not a Keepsake file this version can read.")}
 };
 r.readAsText(f);e.target.value=""};

/* ---------- search ---------- */
$("q").oninput=render;
$("q").onkeydown=e=>{if(e.key==="Escape"){e.target.value="";render()}};

/* ---------- first-run welcome ---------- */
const WELCOME_KEY="keepsake-welcome-v4";
function welcomeSeen(){try{return localStorage.getItem(WELCOME_KEY)==="1"}catch(e){return false}}
function welcomeDone(){const w=$("welcome");if(w)w.hidden=true;try{localStorage.setItem(WELCOME_KEY,"1")}catch(e){}}
function showWelcome(){const w=$("welcome");if(!w)return;w.hidden=false;const b=$("welcomeGo");if(b)b.onclick=welcomeDone}
if(!welcomeSeen())showWelcome();

/* ---------- "See an example": seeds a folder, a link, a note and a goal ---------- */
const EX_NAME="Try this";
function seedExample(){
 const f=S.folders.find(x=>x.name===EX_NAME);
 const seeded=f?S.items.filter(i=>i.col===f.id):[];
 if(f&&seeded.length){view="folder";cur=f.id;curGoal=null;$("q").value="";render();toast("The examples are already here. Delete them whenever you like.");return}
 if(!isEmptyApp()){toast("You already have your own things here, so nothing was added.");return}
 const t=now(),d=Date.now(),base={created_at:t,updated_at:t,deleted_at:"",date:d};
 const fold={id:uid(),name:EX_NAME,p:null,...base};
 const goal={id:uid(),name:"Example: a goal",desc:"Goals group what you save around something you want to achieve. The example link and note serve this one.",done:false,...base};
 const link={id:uid(),title:"Example: a saved link",url:"https://www.wikipedia.org/",does:"What a saved link looks like: a page, a video or a tool you want to come back to.",note:"Tap Open to visit it, or Edit to change it. Delete it whenever you like.",tags:["example"],col:fold.id,img:null,fid:"",...base};
 const note={id:uid(),title:"Example: a note",body:"Notes are for things you write yourself: an idea, a quote, a plan.",col:fold.id,...base};
 S.folders.push(fold);S.goals.push(goal);S.items.push(link);S.notes.push(note);
 setEdges(link.id,"serves",[goal.id]);
 prime();
 if(persist()){view="folder";cur=fold.id;curGoal=null;$("q").value="";render();toast("Examples added. Delete them whenever you like.")}
}

/* ---------- share target: finish the share share-target.html handed over ---------- */
async function takePendingShare(){
 let p=null;
 try{if(DB.db)p=await DB.get("pendingShare")}catch(e){}
 if(!p){try{const s=sessionStorage.getItem("keepsake-pending-share");if(s)p=JSON.parse(s)}catch(e){}}
 if(!p)return null;
 try{if(DB.db)await DB.set("pendingShare",null)}catch(e){}
 try{sessionStorage.removeItem("keepsake-pending-share")}catch(e){}
 return p;
}
async function finishShare(){
 const p=await takePendingShare();if(!p)return false;
 const t=now(),url=fixUrl(p.url||"");
 const it={id:uid(),title:(p.title||"").trim()||domain(url)||"Shared item",url,img:null,note:(p.note||"").trim(),tags:[],does:(p.description||"").trim(),col:null,created_at:t,updated_at:t,deleted_at:"",date:Date.now()};
 S.items.push(it);
 if(persist()){render();toast("Saved to Keepsake")}
 return true;
}

/* ---------- start ---------- */
paintIcons();
init();
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{}))}
