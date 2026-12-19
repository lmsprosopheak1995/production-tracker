/* ស្ថានភាពសកល, ឧបករណ៍ជំនួយ, គណនា (calc), តម្រៀប */
let rows=[],edit=-1,hol=[],hist=[];
try{rows=JSON.parse(localStorage.getItem("prod")||"[]")}catch(e){}
try{hol=JSON.parse(localStorage.getItem("prod_hol")||"[]")}catch(e){}
if(!Array.isArray(hol))hol=[];
try{hist=JSON.parse(localStorage.getItem("prod_hist")||"[]")}catch(e){}
if(!Array.isArray(hist))hist=[];
const $=id=>document.getElementById(id),N=v=>+v||0;
const ls=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const DRE=/^\d{4}-\d{2}-\d{2}$/;
const fd=s=>{if(!s)return"";const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));return m?m[3]+"/"+m[2]+"/"+m[1]:esc(s)};
let prevOk=true;
function setPrev(){
 try{
  localStorage.removeItem("prod_prev");localStorage.removeItem("prod_prev_t");
  localStorage.setItem("prod_prev",JSON.stringify(rows));
  localStorage.removeItem("prod_prev_a");localStorage.setItem("prod_prev_a",JSON.stringify(arch));
  localStorage.setItem("prod_prev_t",new Date().toLocaleString("en-GB"));
  prevOk=true;
 }catch(e){
  prevOk=false;
  try{localStorage.removeItem("prod_prev");localStorage.removeItem("prod_prev_t");localStorage.removeItem("prod_prev_a")}catch(x){}
  uiAlert("⚠ មិនអាចរក្សាទុកចំណុចត្រឡប់បានទេ (ទំហំ browser ពេញ ឬត្រូវបានបិទ)។ ប៊ូតុង ត្រឡប់ នឹងមិនអាចប្រើបានសម្រាប់ការប្តូរនេះ។ សូមធ្វើ Backup ជាមុន។");
 }
 return prevOk;
}
const UNDO=()=>prevOk?" · ចុច ត្រឡប់ ដើម្បីយកមកវិញ":"";
const effC=r=>typeof effCS==="function"?effCS(r):{cut:r.cut,sew:r.sew,rb:null};
const effN=(r,k)=>N(effC(r)[k]);
function calc(r){if(_kc){let c=_kc.get(r);if(!c){c=calc0(r);_kc.set(r,c)}return c}return calc0(r)}
function calc0(r){
 const days=N(r.days)>0?N(r.days):(N(r.daily)>0?Math.ceil(N(r.inq)/N(r.daily)):0);
 let fin=r.fin||"";
 if(!fin&&DRE.test(String(r.on||""))&&days){const d=new Date(r.on+"T00:00:00");let n=days-1,g=0;while(isOff(d)&&g++<400)d.setDate(d.getDate()+1);while(n>0){d.setDate(d.getDate()+1);if(!isOff(d))n--}fin=ymd(d)}
 const e=effC(r);
 return{days,fin,pc:pct(e.cut,r.inq),ps:pct(e.sew,r.inq),dc:dif(e.cut,r.inq),ds:dif(e.sew,r.inq)};
}
let tab="run",onlyLate=false;
const ymd=d=>{const p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())};
const tod=()=>ymd(new Date());
const isOff=d=>d.getDay()===0||hol.some(h=>h.d===ymd(d));

const hit=(r,q)=>!q||(String(r.ut||"")+" "+String(r.style||"")+" "+String(r.po||"")+" "+String(r.rem||"")).toLowerCase().includes(q);
function setTab(t){tab=t;qf="";sel.clear();render()}
const PL={run:"កំពុងផលិត",end:"បញ្ចប់",oth:"រង់ចាំផលិត"};
const pct=(a,b)=>a===""||a==null||!N(b)?null:N(a)/N(b)*100;
const dif=(a,b)=>a===""||a==null?null:N(a)-N(b);
const df=v=>v==null?"–":(v>0?"+":"")+v.toLocaleString();
const dcl=v=>v==null||v===0?"":v<0?"neg":"ok";
const pf=v=>v==null?"–":Math.round(v)+"%";
const pcc=v=>v==null?"":v>=100?"ok":"";
let _kc=null,_sc=null; /* cache ក្នុងមួយ render (បើក/បិទដោយ render()) */
const stat=r=>{if(_sc){let v=_sc.get(r);if(v===undefined){v=stat0(r);_sc.set(r,v)}return v}return stat0(r)};
const stat0=r=>{if(PL[r.st])return r.st;const t=String(r.rem||"");return/\u7ed3\u675f|បញ្ចប់/.test(t)?"end":/\u6b63\u5728\u751f\u4ea7|កំពុងផលិត/.test(t)?"run":"oth"};
function lateLv(r,k){
 k=k||calc(r);if(stat(r)==="end"||!k.fin)return 0;
 const n=Math.round((new Date(k.fin+"T00:00:00")-new Date(tod()+"T00:00:00"))/864e5);
 return n<0?2:n<=3?1:0;
}
const HD=["Line","Date of day","UT/Contract No","រូប","Style","PO","Order Plan","Input QTY","TCP","% TCP","ខ្វះ-លើស","Sewing","% Sewing","ខ្វះ-លើស","Daily Output","Prod. days","OnLine date","Finish date","ស្ថានភាព","Remark","អាប់ដេត"];
const nz=v=>v===""||v==null?null:N(v);
const SK=[r=>N(r.line),r=>r.date||"",r=>r.ut||"",r=>imgUrl.has(imgOf(r))?0:1,r=>r.style||"",r=>r.po||"",r=>N(r.plan),r=>N(r.inq),r=>nz(effC(r).cut),(r,k)=>k.pc,(r,k)=>k.dc,r=>nz(effC(r).sew),(r,k)=>k.ps,(r,k)=>k.ds,r=>N(r.daily),(r,k)=>k.days,r=>r.on||"",(r,k)=>k.fin||"",r=>stat(r),r=>r.rem||"",r=>r.hl==="new"?0:r.hl==="chg"?1:null];
let sc=-1,sd=1;
function setSort(c){if(sc===c){if(sd===1)sd=-1;else{sc=-1;sd=1}}else{sc=c;sd=1}render()}
function sorted(){
 const ix=rows.map((r,i)=>i);
 if(sc<0)return ix;
 const kv=ix.map(i=>SK[sc](rows[i],calc(rows[i])));
 return ix.sort((a,b)=>{const x=kv[a],y=kv[b];if(x==null&&y==null)return a-b;if(x==null)return 1;if(y==null)return -1;const c=typeof x==="number"?x-y:String(x).localeCompare(String(y));return c?c*sd:a-b});
}
const SOON=3;
const dayN=s=>s?Math.round((new Date(s+"T00:00:00")-new Date(tod()+"T00:00:00"))/864e5):null;
