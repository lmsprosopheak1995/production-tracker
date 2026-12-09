/* រូប Style (IndexedDB) ច្រើនរូប និងតាម Line */
/* ---------- រូប Style (នៅខាងស្តាំ Style) · រក្សាក្នុង IndexedDB (មិនប៉ះ localStorage) ---------- */
const imgKey=x=>String(x??"").trim().toUpperCase();
/* គន្លឹះរូបរបស់ជួរ: Style · បើ Style ទទេ ប្រើលេខ Contract (UT) ជំនួស ដើម្បីអាចដាក់រូបបាន */
const imgOf=r=>imgKey(r&&r.style)||imgKey(r&&r.ut);
const imgUrl=new Map(),imgMem=new Map(),imgIds=[];
let imgDB=null,imgCur="",imgWarned=false;
const imgId=k=>{let i=imgIds.indexOf(k);if(i<0){imgIds.push(k);i=imgIds.length-1}return i};
function imgOpen(){
 return new Promise(res=>{
  if(typeof indexedDB==="undefined"||!indexedDB){res(null);return}
  let q;try{q=indexedDB.open("prod_img",1)}catch(e){res(null);return}
  q.onupgradeneeded=()=>{try{q.result.createObjectStore("img")}catch(e){}};
  q.onsuccess=()=>res(q.result);
  q.onerror=()=>res(null);
  q.onblocked=()=>res(null);
 });
}
function imgReq(mode,fn){
 return new Promise((res,rej)=>{
  if(!imgDB){rej(new Error("no db"));return}
  try{const tx=imgDB.transaction("img",mode),rq=fn(tx.objectStore("img"));tx.oncomplete=()=>res(rq?rq.result:undefined);tx.onerror=tx.onabort=()=>rej(tx.error||new Error("tx"))}catch(e){rej(e)}
 });
}
async function imgInit(){
 imgDB=await imgOpen();
 let list=[];
 try{list=imgDB?((await imgReq("readonly",st=>st.getAll()))||[]):[]}catch(e){list=[]}
 list.forEach(x=>{if(x&&x.k&&x.blob){imgMem.set(x.k,x.blob);imgUrl.set(x.k,URL.createObjectURL(x.blob))}});
 if(list.length)render();
}
async function imgPut(k,blob){
 imgMem.set(k,blob);const old=imgUrl.get(k);imgUrl.set(k,URL.createObjectURL(blob));if(old)URL.revokeObjectURL(old);
 if(imgDB){try{await imgReq("readwrite",st=>st.put({k,blob,t:Date.now()},k))}catch(e){msg("រក្សាទុករូបមិនបាន (browser)។ រូបនឹងបាត់ពេលបិទទំព័រ",1)}}
 else if(!imgWarned){imgWarned=true;msg("browser នេះមិនអនុញ្ញាតរក្សាទុករូបអចិន្ត្រៃយ៍ (private mode?) — រូបនឹងបាត់ពេលបិទទំព័រ",1)}
}
async function imgDel(k){
 imgMem.delete(k);const old=imgUrl.get(k);imgUrl.delete(k);if(old)URL.revokeObjectURL(old);
 if(imgDB){try{await imgReq("readwrite",st=>st.delete(k))}catch(e){}}
}
function imgFit(file,max=480){
 return new Promise((res,rej)=>{
  const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{
   try{
    const sc=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*sc)),h=Math.max(1,Math.round(im.naturalHeight*sc));
    const c=document.createElement("canvas");c.width=w;c.height=h;
    const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);
    c.toBlob(b=>{URL.revokeObjectURL(u);b?res(b):rej(new Error("បង្រួមរូបមិនបាន"))},"image/jpeg",0.78);
   }catch(e){URL.revokeObjectURL(u);rej(e)}
  };
  im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error("មិនអាចអានរូបនេះបាន"))};
  im.src=u;
 });
}
const IMX=4;let imgLn="",imgSc="s";
const imgRow=(k,l)=>k+"@"+l;
const imgSlots=k=>{const a=[];for(let i=1;i<=IMX;i++){const q=i===1?k:k+"#"+i;if(imgUrl.has(q))a.push(q)}return a};
const imgKeys=()=>imgSc==="r"&&imgLn?(imgUrl.has(imgRow(imgCur,imgLn))?[imgRow(imgCur,imgLn)]:[]):imgSlots(imgCur);
function imgThumb(x,l){
 const k=imgKey(x);if(!k)return"";
 const id=imgId(k),L=N(l),rk=L?imgRow(k,L):"",own=rk&&imgUrl.has(rk),ks=own?[rk]:imgSlots(k),on=`onclick="imgView(${id},${L})"`;
 if(!ks.length)return ` <button type="button" class="stb" ${on} title="ដាក់រូប Style នេះ">📷</button>`;
 return ks.slice(0,2).map(q=>` <img class="sti${own?" rw":""}" src="${imgUrl.get(q)}" alt="" loading="lazy" decoding="async" ${on} title="${esc(q)}">`).join("")+(ks.length>2?` <button type="button" class="stb" ${on}>+${ks.length-2}</button>`:"");
}
function imgDraw(){
 const ks=imgKeys(),n=rows.filter(r=>imgOf(r)===imgCur).length,can=imgSc==="r"?!ks.length:ks.length<IMX;
 $("imt").innerHTML="រូប Style៖ <b>"+esc(imgCur)+"</b> · "+n+" Contract";
 const sc=imgLn?`<div class="imsc"><button type="button" class="${imgSc==="s"?"p":""}" onclick="imgScope('s')">ទាំង Style (រូបច្រើនបាន)</button><button type="button" class="${imgSc==="r"?"p":""}" onclick="imgScope('r')">Line ${imgLn} តែប៉ុណ្ណោះ</button></div><div style="text-align:center;font-size:.8rem;margin:-4px 0 10px;color:${imgSc==="r"?"var(--ac)":"var(--warn)"}">${imgSc==="r"?"រូបនេះបង្ហាញតែលើ Line "+imgLn:"⚠ រូបនេះបង្ហាញលើគ្រប់ Line ទាំង "+imgLines(imgCur)+" នៃ Style នេះ"}</div>`:"";
 $("imb").innerHTML=sc+(ks.length?`<div class="imgrid">${ks.map((q,i)=>`<div><img src="${imgUrl.get(q)}" alt=""><button type="button" onclick="imgRemove(${i})" title="លុប" aria-label="លុបរូប">✕</button></div>`).join("")}</div>`:`<div style="padding:28px 10px;color:var(--mut);border:2px dashed var(--bd);border-radius:10px">មិនទាន់មានរូប<br>ចុច 📷 ជ្រើសរូប · Ctrl+V paste · ឬអូសរូបមកទីនេះ</div>`);
 const d=$("im_d");if(d)d.style.display="none";
 const a=$("im_p");if(a)a.style.display=can?"":"none";
}
const imgLines=k=>new Set(rows.filter(r=>imgOf(r)===k).map(r=>N(r.line))).size;
function imgScope(v){imgSc=v;imgDraw()}
function imgView(id,l){imgCur=imgIds[id]||"";if(!imgCur)return;imgLn=N(l)||"";imgSc=imgLn&&(imgUrl.has(imgRow(imgCur,imgLn))||imgLines(imgCur)>1)?"r":"s";imgDraw();imd.showModal();if(imd.focus)imd.focus()}
async function imgPick(f){
 if(!f||!imgCur)return;
 if(!/^image\//.test(f.type||"")){msg("សូមជ្រើស file រូបភាព",1);return}
 let key=null;
 if(imgSc==="r"&&imgLn)key=imgRow(imgCur,imgLn);
 else for(let i=1;i<=IMX;i++){const q=i===1?imgCur:imgCur+"#"+i;if(!imgUrl.has(q)){key=q;break}}
 if(!key){msg("ពេញ "+IMX+" រូបហើយ",1);return}
 try{const b=await imgFit(f);await imgPut(key,b);render();if(imd.open)imgDraw();msg("បានដាក់រូប "+key+" ("+Math.max(1,Math.round(b.size/1024))+" KB)")}
 catch(e){msg("ដាក់រូបមិនបាន: "+e.message,1)}
}
function imgPaste(ev){
 const it=[...((ev.clipboardData&&ev.clipboardData.items)||[])].find(x=>/^image\//.test(x.type));
 if(!it)return;ev.preventDefault();return imgPick(it.getAsFile());
}
function imgDrop(ev){
 ev.preventDefault();const f=ev.dataTransfer&&ev.dataTransfer.files&&ev.dataTransfer.files[0];if(f)return imgPick(f);
}
async function imgRemove(i){
 const k=imgKeys()[i];if(!k)return;
 if(!await uiConfirm("លុបរូបនេះ?"))return;
 await imgDel(k);render();imgDraw();msg("បានលុបរូប "+k);
}
function imgExport(){
 return Promise.all([...imgMem].map(([k,b])=>new Promise(res=>{const rd=new FileReader();rd.onload=()=>res([k,rd.result]);rd.onerror=()=>res(null);rd.readAsDataURL(b)}))).then(a=>{const o={};a.forEach(x=>{if(x&&typeof x[1]==="string")o[x[0]]=x[1]});return o});
}
async function imgImport(o){
 let n=0;
 for(const k of Object.keys(o)){
  const key=imgKey(k),m=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(o[k]));
  if(!key||key.length>80||!m||m[2].length>900000)continue;
  try{const bin=atob(m[2]),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);await imgPut(key,new Blob([u8],{type:m[1]}));n++}catch(e){}
 }
 if(n){render();msg("បាននាំចូលរូប Style "+n)}
}
