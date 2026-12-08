/* Backup · Restore · Undo · cleanRow */
async function backup(){
 const imgs=imgMem.size?await imgExport():null;
 dl("production-backup-"+tod()+".json",JSON.stringify({v:1,saved:new Date().toISOString(),rows,hol,hist,daily,arch,...(imgs?{imgs}:{})}),"application/json");
 try{localStorage.setItem("prod_lastbk",String(Date.now()))}catch(e){}
 render();msg("បាន Backup "+rows.length+" ជួរ · "+Object.keys(daily).length+" ថ្ងៃកត់ត្រា"+(Object.keys(arch).length?" · Archive "+Object.keys(arch).length+" ខែ":"")+(imgs?" · រូប "+Object.keys(imgs).length:""));
}
function cleanLogs(a){return(Array.isArray(a)?a:[]).filter(g=>g&&typeof g==="object"&&DRE.test(String(g.d))).map(g=>({d:String(g.d),cut:N(g.cut),sew:N(g.sew)}))}
function cleanRow(r){
 if(!r||typeof r!=="object"||Array.isArray(r)||!N(r.line))return null;
 const dt=v=>DRE.test(String(v||""))?String(v):"",o={line:N(r.line),date:dt(r.date),ut:String(r.ut??""),style:String(r.style??""),po:String(r.po??"").slice(0,80),on:dt(r.on),fin:dt(r.fin),rem:String(r.rem??"")};
 ["plan","inq","daily","days"].forEach(k=>o[k]=Math.max(0,N(r[k])));
 ["cut","sew"].forEach(k=>o[k]=r[k]===""||r[k]==null?"":N(r[k]));
 if(["run","oth","end"].includes(r.st))o.st=r.st;
 if(["r","y","g","b"].includes(r.tag))o.tag=r.tag;
 if(r.remManual===true)o.remManual=true;
 if(r.inqManual===true)o.inqManual=true;
 if(r.al&&typeof r.al==="object"&&!Array.isArray(r.al)){const a={};for(const d of Object.keys(r.al)){const n=Math.round(Number(r.al[d]));if(DRE.test(d)&&Number.isFinite(n)&&n>0)a[d]=n}if(Object.keys(a).length)o.al=a}
 const ad=(Array.isArray(r.adj)?r.adj:[]).filter(x=>x&&typeof x==="object"&&DRE.test(String(x.d))&&["cut","sew","inq"].includes(x.k)).map(x=>({d:String(x.d),t:/^\d{2}:\d{2}$/.test(String(x.t))?String(x.t):"",k:x.k,a:N(x.a),b:N(x.b),s:x.s==="f"?"f":"e"})).slice(-300);
 if(ad.length)o.adj=ad;
 if(r.sz&&typeof r.sz==="object"&&!Array.isArray(r.sz)){const z={};for(const k of["sew","tcp"]){const m=r.sz[k];if(m&&typeof m==="object"&&!Array.isArray(m)){const q={};for(const l of Object.keys(m)){const n=Math.round(Number(m[l]));if(l.length<=8&&Number.isFinite(n)&&n>=0)q[l]=n}if(Object.keys(q).length)z[k]=q}}if(Object.keys(z).length){if(DRE.test(String(r.sz.at||"")))z.at=String(r.sz.at);o.sz=z}}
 if(DRE.test(String(r.cu||"")))o.cu=String(r.cu);
 if(DRE.test(String(r.su||"")))o.su=String(r.su);
 if(DRE.test(String(r.iu||"")))o.iu=String(r.iu);
 if(r.hl==="new"||r.hl==="chg"){
  o.hl=r.hl;
  if(typeof r.hlf==="string")o.hlf=r.hlf;
  const hc=(Array.isArray(r.hlc)?r.hlc:[]).filter(x=>Array.isArray(x)&&x.length>=3&&FL.some(f=>f[0]===x[0])).map(x=>[x[0],x[1],x[2]]);
  if(hc.length)o.hlc=hc;
 }
 const lg=cleanLogs(r.logs);if(lg.length)o.logs=lg;
 return o;
}
function cleanHol(a){const s=new Set();return(Array.isArray(a)?a:[]).filter(h=>h&&typeof h==="object"&&DRE.test(String(h.d))&&!s.has(String(h.d))&&s.add(String(h.d))).map(h=>({d:String(h.d),n:String(h.n??"")}))}
function cleanHist(a){
 return(Array.isArray(a)?a:[]).filter(x=>x&&typeof x==="object").slice(0,30).map(x=>({
  t:String(x.t??""),
  nw:Array.isArray(x.nw)?x.nw.map(String):[],
  ch:Array.isArray(x.ch)?x.ch.filter(c=>c&&typeof c==="object").map(c=>({l:String(c.l??""),d:Array.isArray(c.d)?c.d.filter(e=>Array.isArray(e)&&e.length>=3).map(e=>[String(e[0]),e[1],e[2]]):[]})):[]
 }));
}
function restore(f){
 if(!f)return;
 const rd=new FileReader();
 rd.onload=async e=>{
  try{
   const j=JSON.parse(e.target.result),raw=Array.isArray(j)?j:(j&&j.rows);
   if(!Array.isArray(raw))throw new Error("ទម្រង់ file មិនត្រឹមត្រូវ");
   const a=raw.map(cleanRow).filter(Boolean),bad=raw.length-a.length;
   if(!a.length)throw new Error("គ្មានជួរត្រឹមត្រូវក្នុង file នេះ");
   if(!await uiConfirm("Restore "+a.length+" ជួរ?"+(bad?" (រំលង "+bad+" ជួរមិនត្រឹមត្រូវ)":"")+" ទិន្នន័យបច្ចុប្បន្ន ("+rows.length+" ជួរ) នឹងត្រូវជំនួស (ប៊ូតុង ត្រឡប់ អាចយកមកវិញ)។"+(!Array.isArray(j)&&j&&j.daily?"\nកត់ត្រាប្រចាំថ្ងៃ៖ ថ្ងៃដែលមានក្នុង file នឹងជំនួសថ្ងៃដូចគ្នា ថ្ងៃផ្សេងទៀតនៅដដែល (ត្រឡប់ មិនប៉ះពាល់)។":"")+(!Array.isArray(j)&&j&&j.arch?"\nArchive៖ នឹងត្រូវជំនួសផងដែរ (ត្រឡប់ អាចយកមកវិញ)។":"")))return;
   setPrev();
   snapHist();sel.clear();rows=a;
   if(!Array.isArray(j)){
    if(Array.isArray(j.hol)){hol=cleanHol(j.hol);saveHol()}
    if(Array.isArray(j.hist)){hist=cleanHist(j.hist);saveHist()}
    if(j.daily&&typeof j.daily==="object"&&!Array.isArray(j.daily)){daily={...daily,...cleanDaily(j.daily)};saveDaily()}
    if(j.arch&&typeof j.arch==="object"&&!Array.isArray(j.arch)){arch=cleanArch(j.arch);saveArch()}
    if(j.imgs&&typeof j.imgs==="object"&&!Array.isArray(j.imgs))imgImport(j.imgs);
   }
   persist();render();msg("Restore "+a.length+" ជួរ រួចរាល់"+(bad?" · រំលង "+bad:""));
  }catch(err){msg("Restore មិនបាន: "+err.message,1)}finally{$("fr").value=""}
 };
 rd.readAsText(f);
}
async function undo(){
 let p=null;try{p=JSON.parse(ls("prod_prev")||"null")}catch(e){}
 if(!Array.isArray(p)){msg("មិនមានអ្វីត្រូវត្រឡប់ទេ",1);return}
 let pa=null;try{pa=JSON.parse(ls("prod_prev_a")||"null")}catch(e){}
 const t=ls("prod_prev_t")||"មិនស្គាល់ម៉ោង";
 if(!await uiConfirm("ត្រឡប់ទៅទិន្នន័យដែលបានរក្សាទុកនៅ "+t+" ?\n\nឥឡូវ៖ "+rows.length+" ជួរ\nត្រឡប់ទៅ៖ "+p.length+" ជួរ\n\nអ្វីៗដែលបានបញ្ចូល ឬកែក្រោយម៉ោងនោះ នឹងបាត់ (ចុច ត្រឡប់ ម្តងទៀត ដើម្បីយកមកវិញ)។"))return;
 setPrev();
 try{const hp=ls("prod_hist_prev");snapHist();if(hp){hist=JSON.parse(hp);saveHist()}}catch(e){}
 sel.clear();rows=p;if(pa&&typeof pa==="object"&&!Array.isArray(pa)){arch=cleanArch(pa);saveArch()}persist();render();msg("បានត្រឡប់ "+p.length+" ជួរ");
}
