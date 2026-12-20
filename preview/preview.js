/* Keepsake link previews.
   Reads a page's title, description and lead image through public preview
   services, because a browser cannot read another site's HTML directly.
   Shared by the app (index.html) and the share target (share-target.html). */
(function(){
 const enc=encodeURIComponent;
 const PROVIDERS=[
  {n:"allorigins",kind:"html",url:u=>"https://api.allorigins.win/get?url="+enc(u),json:true,ms:3000},
  {n:"microlink",kind:"meta",url:u=>"https://api.microlink.io/?url="+enc(u),ms:4500},
  {n:"codetabs",kind:"html",url:u=>"https://api.codetabs.com/v1/proxy?quest="+enc(u),ms:1800},
  {n:"allorigins-raw",kind:"html",url:u=>"https://api.allorigins.win/raw?url="+enc(u),ms:1800}
 ];
 const IMG=[u=>"https://wsrv.nl/?url="+enc(u)+"&w=800&output=jpg&q=82",
            u=>"https://api.allorigins.win/raw?url="+enc(u)];

 async function get(u,ms,as){
  const c=new AbortController(),t=setTimeout(()=>{try{c.abort()}catch(e){}},ms);
  try{
   const r=await fetch(u,{signal:c.signal,mode:"cors",credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store"});
   if(!r.ok)throw new Error("http "+r.status);
   return as==="blob"?await r.blob():await r.text();
  }finally{clearTimeout(t)}
 }
 function abs(v,b){try{return new URL(v,b).href}catch(e){return ""}}

 /* og:title > twitter:title > <title>; og:description > meta description;
    og:image > twitter:image. Relative URLs resolve against the page. */
 function metaOf(html,page){
  if(!html||typeof html!=="string")return null;
  let doc=null;
  try{doc=new DOMParser().parseFromString(html,"text/html")}catch(e){return null}
  if(!doc)return null;
  const m={};
  doc.querySelectorAll("meta").forEach(function(el){
   const k=(el.getAttribute("property")||el.getAttribute("name")||el.getAttribute("itemprop")||"").toLowerCase().trim();
   const v=(el.getAttribute("content")||"").trim();
   if(k&&v&&!m[k])m[k]=v;
  });
  const te=doc.querySelector("title");
  const clean=s=>(s||"").replace(/\s+/g," ").trim();
  const title=clean(m["og:title"]||m["twitter:title"]||(te&&te.textContent));
  const description=clean(m["og:description"]||m["description"]||m["twitter:description"]);
  const raw=m["og:image"]||m["og:image:url"]||m["og:image:secure_url"]||m["twitter:image"]||m["twitter:image:src"]||"";
  return {title:title,description:description,image:raw?abs(raw,page):""};
 }
 const useful=m=>!!(m&&(m.title||m.description||m.image));

 async function readPage(url,budget){
  budget=budget||8000;
  const end=Date.now()+budget,left=()=>end-Date.now();
  for(const p of PROVIDERS){
   const ms=Math.min(p.ms||2000,left());
   if(ms<700)break;
   try{
    const raw=await get(p.url(url),ms,"text");
    let m=null;
    if(p.kind==="meta"){
     const j=JSON.parse(raw),x=(j&&j.data)||{};
     m={title:(x.title||"").trim(),description:(x.description||"").trim(),
        image:(x.image&&(x.image.url||x.image))||""};
    }else{
     let html=raw;
     if(p.json){
      let j=null;try{j=JSON.parse(raw)}catch(e){j=null}
      if(!j||!j.contents)continue;
      if(j.status&&j.status.http_code>=400)continue;
      html=j.contents;
     }
     m=metaOf(html,url);
    }
    if(useful(m))return {title:m.title,description:m.description,image:m.image||"",via:p.n};
   }catch(e){}
  }
  return null;
 }

 function shrink(blob,max,cap){
  return new Promise(function(res){
   let u="";
   try{u=URL.createObjectURL(blob)}catch(e){return res(null)}
   const im=new Image();
   im.onload=function(){
    try{
     const w0=im.naturalWidth,h0=im.naturalHeight;
     if(!w0||!h0)return res(null);
     const s=Math.min(1,max/Math.max(w0,h0)),w=Math.max(1,Math.round(w0*s)),h=Math.max(1,Math.round(h0*s));
     const c=document.createElement("canvas");c.width=w;c.height=h;
     const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);
     let q=.82,out=c.toDataURL("image/jpeg",q);
     while(out.length*0.75>cap&&q>.4){q-=.12;out=c.toDataURL("image/jpeg",q)}
     res(out.length*0.75>cap?null:out);
    }catch(e){res(null)}
    finally{URL.revokeObjectURL(u)}
   };
   im.onerror=function(){URL.revokeObjectURL(u);res(null)};
   im.src=u;
  });
 }

 /* Image bytes for offline use: downscaled to 800px on the long side and
    kept under ~200 KB, as a JPEG data URL. */
 async function grabImage(url,budget){
  budget=budget||8000;
  const end=Date.now()+budget;
  for(const f of IMG){
   const ms=Math.max(1500,Math.min(budget,end-Date.now()));
   if(end-Date.now()<600)break;
   try{
    const b=await get(f(url),ms,"blob");
    if(!b||!/^image\//i.test(b.type||"")||b.size<800)continue;
    const du=await shrink(b,800,200*1024);
    if(du)return du;
   }catch(e){}
  }
  return null;
 }

 async function details(url,opt){
  opt=opt||{};
  const m=await readPage(url,opt.budget||8000);
  if(!m)return null;
  const out={title:m.title,description:m.description,image:"",via:m.via};
  if(opt.image&&m.image)out.image=(await grabImage(m.image,opt.imageBudget||8000))||"";
  return out;
 }

 window.KeepsakePreview={readPage:readPage,grabImage:grabImage,details:details,metaOf:metaOf};
})();
