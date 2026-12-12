/* ម៉ឺនុយចំហៀង */
/* ---------- Sidebar menu ---------- */
function sbItems(cn){
 return [
  {h:"ទំព័រដើម"},
  {i:"📊",t:"Dashboard",tab:"dsh"},
  {h:"ផលិតកម្ម"},
  {i:"🏭",t:"កំពុងផលិត",tab:"run",n:cn.run},
  {i:"⏳",t:"រង់ចាំផលិត",tab:"oth",n:cn.oth},
  {i:"✅",t:"បញ្ចប់",tab:"end",n:cn.end},
  {h:"តាមដាន"},
  {i:"📈",t:"តាមដាន Line",tab:"mon",n:cn.mon,warn:1},
  {i:"📋",t:"កត់ត្រាប្រចាំថ្ងៃ",tab:"day"},
  {i:"🚚",t:"Shipment តាម PO",a:"openShip()"},
  {i:"🏭",t:"MES លំហូរផលិតកម្ម",a:"openMes()"},
  {h:"ទិន្នន័យ"},
  {i:"⬆",t:"Upload Template",a:"$('fi').click()",pr:1},
  {i:"📥",t:"Upload Daily Report",a:"openRpt()"},
  {tg:1},
  {m:1,i:"🗓",t:"Gantt ខ្សែពេល",tab:"gnt"},
  {m:1,i:"📦",t:"Archive ប្រចាំខែ",a:"openArch()"},
  {m:1,i:"📅",t:"ថ្ងៃឈប់",a:"dh2.showModal();showH()"},
  {m:1,i:"📊",t:"Excel",a:"xlsx()"},
  {m:1,i:"🖨",t:"Print",a:"window.print()"},
  {m:1,i:"🖨",t:"Print តាម Line",a:"printReport(lineGroups(),tod())"},
  {m:1,i:"⚙",t:"ជួរឈរ",a:"showCols();cv.showModal()"},
  {h:"ប្រព័ន្ធ"},
  {i:"🌓",t:"Dark / Light",a:"toggleTheme()"}
 ];
}
let sbCn=null;
function sbMore(){try{localStorage.setItem("prod_sb_more",ls("prod_sb_more")==="1"?"0":"1")}catch(e){}if(sbCn)renderSidebar(sbCn)}
function renderSidebar(cn){
 const sb=$("sb");if(!sb)return;
 sbCn=cn;
 const its=sbItems(cn),nMore=its.filter(x=>x.m).length,moreOpen=ls("prod_sb_more")==="1"||tab==="gnt";
 sb.innerHTML=`<div class="sbh"><span class="lb"><b>🏭 ផលិតកម្ម</b></span><button type="button" class="sbc" onclick="sbToggle()" title="បង្រួម / ពង្រីក Menu" aria-label="Toggle menu">☰</button></div>`
  +its.map(x=>{
   if(x.h)return `<h6><span>${x.h}</span></h6>`;
   if(x.tg)return `<button type="button" class="sbi sbmore" onclick="sbMore()" title="ម៉ឺនុយបន្ថែម" aria-expanded="${moreOpen}"><span class="ic">⋯</span><span class="lb">ម៉ឺនុយបន្ថែម</span><span class="nb">${moreOpen?"▴":"▾ "+nMore}</span></button>`;
   if(x.m&&!moreOpen)return "";
   const act=x.tab?`setTab('${x.tab}')`:x.a,on=x.tab&&x.tab===tab,n=x.n;
   return `<button type="button" class="sbi${on?" on":""}${x.pr?" pr":""}" onclick="${act};sbClose()" title="${esc(x.t)}"><span class="ic">${x.i}</span><span class="lb">${esc(x.t)}</span>${n!=null?`<span class="nb${x.warn&&n>0?" wn":""}">${n}</span>`:""}</button>`;
  }).join("")
;
}
function sbSet(min){document.body.classList.toggle("sbmin",min);try{localStorage.setItem("prod_sb",min?"min":"open")}catch(e){}}
function sbToggle(){if((window.innerWidth||1400)<900)document.body.classList.toggle("sbopen");else sbSet(!document.body.classList.contains("sbmin"))}
function sbClose(){document.body.classList.remove("sbopen")}
function sbInit(){const v=ls("prod_sb"),min=v?v==="min":(window.innerWidth||1400)<1280;document.body.classList.toggle("sbmin",min)}

let ovT=null;
function openOv(k,i){const r=rows[i];ovT={k,v:k==="line"?String(r.line):String(r.style||"")};showOv();if(!ov.open)ov.showModal()}
function showOv(){
 if(!ovT)return;
 const isL=ovT.k==="line",ix=[];
 rows.forEach((r,i)=>{if(isL?String(r.line)===ovT.v:String(r.style||"")===ovT.v)ix.push(i)});
 if(!ix.length){ov.close();return}
 const rk={run:0,oth:1,end:2};
 ix.sort((a,b)=>rk[stat(rows[a])]-rk[stat(rows[b])]||N(rows[a].line)-N(rows[b].line));
 const act=ix.filter(i=>stat(rows[i])!=="end"),sum=f=>act.reduce((a,i)=>a+N(rows[i][f]),0);
 const sumE=f=>act.reduce((a,i)=>a+effN(rows[i],f),0),I=sum("inq"),C=sumE("cut"),S=sumE("sew"),P=sum("plan"),cnt={run:0,oth:0,end:0};
 ix.forEach(i=>{cnt[stat(rows[i])]++});
 const late=ix.filter(i=>lateLv(rows[i])===2).length,soon=ix.filter(i=>lateLv(rows[i])===1).length;
 $("ovh").textContent=(isL?"Line ":"Style ")+ovT.v;
 $("ovs").textContent=isL?"":"Line: "+[...new Set(ix.map(i=>rows[i].line))].sort((a,b)=>a-b).join(", ");
 const card=(v,t,col)=>`<div><b${col?` style="color:${col}"`:""}>${v}</b><span>${t}</span></div>`;
 const rowsH=ix.map(i=>{
  const r=rows[i],k=calc(r),st=stat(r),lv=lateLv(r,k);
  return `<tr class="${st}"><td><span class="lk" onclick="openOv('line',${i})">${esc(r.line)}</span></td><td>${esc(r.ut)}</td><td class="st">${imgThumb(imgOf(r),r.line)}<span class="lk" onclick="openOv('style',${i})">${esc(r.style)}</span></td><td><span class="pill ${st}">${PL[st]}</span></td><td>${N(r.inq).toLocaleString()}</td><td>${r.cut===""&&!effC(r).rb?"":effN(r,"cut").toLocaleString()}</td><td>${r.sew===""&&!effC(r).rb?"":effN(r,"sew").toLocaleString()}</td><td class="pc ${pcc(k.ps)}" style="--p:${Math.min(100,Math.max(0,k.ps||0))}">${pf(k.ps)}</td><td class="${lv==2?"neg":lv==1?"warn":""}">${lv==2?"⚠ ":""}${fd(k.fin)||"–"}</td><td style="white-space:nowrap">${updCell(r)}</td><td style="white-space:nowrap"><button type="button" onclick="alHist(${i})" title="ប្រវត្តិចែក Sewing">🧾</button> <button type="button" onclick="openF(${i})" title="កែ">✎</button></td></tr>`;
 }).join("");
 $("ovb").innerHTML=`<div class="sum">${card(cnt.run+" / "+cnt.oth+" / "+cnt.end,"កំពុងផលិត / រង់ចាំ / បញ្ចប់")}${card(I.toLocaleString(),"Input QTY (មិនទាន់បញ្ចប់)")}${card(C.toLocaleString()+" · "+pf(pct(C,I)),"TCP")}${card(S.toLocaleString()+" · "+pf(pct(S,I)),"Sewing")}${card(late+" · "+soon,"ហួសកាលកំណត់ · ជិតដល់",late?"var(--bad)":soon?"var(--warn)":"")}</div>
<div class="wrap" style="max-height:52vh;overflow:auto"><table style="min-width:880px"><thead><tr><th>Line</th><th>Contract</th><th>Style</th><th>ស្ថានភាព</th><th>Input</th><th>TCP</th><th>Sewing</th><th>% Sew</th><th>Finish date</th><th>អាប់ដេត</th><th>សកម្មភាព</th></tr></thead><tbody>${rowsH}</tbody></table></div>`;
}
function updCell(r){
 if(r.hl==="new")return '<span class="pill run" title="ថ្មីពី Upload ចុងក្រោយ">🆕 ថ្មី</span>';
 if(r.hl==="chg")return `<button type="button" class="eye" onclick="openRowChg(${rows.indexOf(r)})" title="មើលអ្វីដែលបានប្តូរ" aria-label="មើលអ្វីដែលបានប្តូរ"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>`;
 return '<span style="color:var(--mut)">–</span>';
}
const cw=(r,k,h)=>{
 const c=(r.hlc||[]).find(x=>x[0]===k);if(!c)return h;
 const n=(FL.find(f=>f[0]===k)||[0,k])[1];
 return `<span class="chgc" title="${esc(n+": "+fv(k,c[1])+" → "+fv(k,c[2]))}">${h}</span>`;
};
function chgHtml(d){return d.map(c=>{const n=(FL.find(f=>f[0]===c[0])||[0,c[0]])[1];return `<div style="padding-left:14px;color:var(--mut);font-size:.82rem">${esc(n)}៖ ${esc(fv(c[0],c[1]))} → <b style="color:var(--tx)">${esc(fv(c[0],c[2]))}</b></div>`}).join("")}
function openRowChg(i){
 const r=rows[i];if(!r)return;
 const body=(r.hlc||[]).map(c=>{const n=(FL.find(f=>f[0]===c[0])||[0,c[0]])[1];return `<tr><td><b>${esc(n)}</b></td><td>${esc(fv(c[0],c[1]))}</td><td style="color:var(--warn,#b45309);font-weight:600">${esc(fv(c[0],c[2]))}</td></tr>`}).join("");
 $("cdt").textContent="អ្វីដែលបានប្តូរ · Line "+r.line+" · "+r.ut+" · "+(r.style||"");
 $("cdm").textContent=ls("prod_upl")||"";
 $("cdb").innerHTML=body?`<table style="min-width:0"><thead><tr><th>វាល</th><th>មុន</th><th>ថ្មី</th></tr></thead><tbody>${body}</tbody></table>`:`<div style="padding:12px;color:var(--mut)">${esc(r.hlf||"មិនមានព័ត៌មានលម្អិត")}</div>`;
 cd.showModal();
}
function openChg(){
 const nw=rows.filter(r=>r.hl==="new"),ch=rows.filter(r=>r.hl==="chg"),lb=r=>esc("Line "+r.line+" · "+r.ut+" · "+(r.style||""));
 let h=`<div style="color:var(--mut);margin-bottom:6px">${esc(ls("prod_upl")||"")}</div><div style="font-weight:600;margin-bottom:4px">សញ្ញាដែលកំពុងរក្សាទុក (នៅរហូតដល់អ្នកលុប)</div>`;
 h+=`<div><b>🆕 ថ្មី៖ ${nw.length} ជួរ</b></div>`+nw.map(r=>`<div style="padding-left:14px;color:var(--ok)">${lb(r)}</div>`).join("");
 h+=`<div style="margin-top:8px"><b>✎ ប្តូរ៖ ${ch.length} ជួរ</b></div>`+ch.map(r=>`<div style="padding-left:14px;margin:4px 0">${lb(r)}`+((r.hlc&&r.hlc.length)?chgHtml(r.hlc):`<div style="padding-left:14px;color:var(--mut);font-size:.82rem">${esc(r.hlf||"")}</div>`)+`</div>`).join("");
 h+=`<div style="font-weight:600;margin:14px 0 4px;border-top:1px solid var(--bd);padding-top:10px">ប្រវត្តិ Upload (${hist.length})</div>`;
 h+=hist.length?hist.map(x=>`<details style="margin:3px 0"><summary style="cursor:pointer">${esc(x.t)} · ថ្មី ${x.nw.length} · ប្តូរ ${x.ch.length}</summary>`+x.nw.map(l=>`<div style="padding-left:14px;color:var(--ok)">🆕 ${esc(l)}</div>`).join("")+x.ch.map(c=>`<div style="padding-left:14px;margin:3px 0">✎ ${esc(c.l)}${chgHtml(c.d)}</div>`).join("")+`</details>`).join(""):`<div style="color:var(--mut)">មិនទាន់មាន</div>`;
 $("cgb").innerHTML=h;cg.showModal();
}
try{const t0=localStorage.getItem("prod_theme");if(t0)document.documentElement.setAttribute("data-theme",t0)}catch(e){}
function toggleTheme(){
 const h=document.documentElement,cur=h.getAttribute("data-theme")||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"),nx=cur==="dark"?"light":"dark";
 h.setAttribute("data-theme",nx);try{localStorage.setItem("prod_theme",nx)}catch(e){}
}
let hidC=[1];try{const c0=ls("prod_cols");if(c0!==null)hidC=JSON.parse(c0)}catch(e){}
if(!Array.isArray(hidC))hidC=[];
if(!ls("prod_cols_v2")){hidC=hidC.map(i=>i>=3?i+1:i);try{localStorage.setItem("prod_cols",JSON.stringify(hidC));localStorage.setItem("prod_cols_v2","1")}catch(e){}}
function applyCols(){$("colcss").textContent=hidC.map(i=>`#wrap th:nth-child(${i+1}),#wrap td:nth-child(${i+1}){display:none}`).join("")}
function saveCols(){try{localStorage.setItem("prod_cols",JSON.stringify(hidC))}catch(e){}applyCols()}
function togCol(c,on){hidC=hidC.filter(x=>x!==c);if(!on)hidC.push(c);saveCols()}
function allCols(){hidC=[];saveCols();showCols()}
function showCols(){
 $("cvb").innerHTML=HD.map((h,c)=>c===0?"":`<label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" ${hidC.includes(c)?"":"checked"} onchange="togCol(${c},this.checked)">${h}${c===9?" (Cut)":c===12?" (Sew)":""}</label>`).join("");
}
function workDaysLeft(fin){
 if(!fin)return null;
 const e=new Date(fin+"T00:00:00"),d=new Date(tod()+"T00:00:00");let n=0;
 while(d<=e&&n<800){if(!isOff(d))n++;d.setDate(d.getDate()+1)}
 return n;
}
function needOf(r,k){
 const rem=Math.max(0,N(r.inq)-N(r.sew));if(!rem)return null;
 const wl=workDaysLeft(k.fin);if(wl==null)return null;
 return{rem,wl,nd:wl?Math.ceil(rem/wl):null};
}
const sel=new Set();let visIdx=[];
function togSel(i,on){on?sel.add(i):sel.delete(i);renderBulk()}
function selAll(on){visIdx.forEach(i=>on?sel.add(i):sel.delete(i));document.querySelectorAll("#tb .sel").forEach(c=>c.checked=on);renderBulk()}
function renderBulk(){
 const main=["run","oth","end"].includes(tab),n=main?visIdx.filter(i=>sel.has(i)).length:0;
 $("bulk").style.display=n?"":"none";$("bulk_n").textContent=n;
 const a=$("selAll");if(a){a.checked=n>0&&n===visIdx.length;a.indeterminate=n>0&&n<visIdx.length}
 requestAnimationFrame(fitWrap);
}
function snapPrev(){setPrev();snapHist()}
async function bulkSt(){
 const ix=visIdx.filter(i=>sel.has(i));if(!ix.length)return;
 const v=$("bulk_st").value;
 if(!await uiConfirm("ប្តូរស្ថានភាព "+ix.length+" ជួរ ទៅជា "+(v?PL[v]:"ស្វ័យប្រវត្តិ")+"?"))return;
 snapPrev();ix.forEach(i=>{if(v)rows[i].st=v;else delete rows[i].st});
 sel.clear();persist();render();msg("ប្តូរស្ថានភាព "+ix.length+" ជួរ"+UNDO());
}
async function bulkDel(){
 const ix=visIdx.filter(i=>sel.has(i));if(!ix.length)return;
 if(!await uiConfirm("លុប "+ix.length+" ជួរ?"))return;
 snapPrev();const S=new Set(ix);rows=rows.filter((r,i)=>!S.has(i));
 sel.clear();persist();render();msg("លុប "+ix.length+" ជួរ"+UNDO());
}
