/* Form បន្ថែម/កែ · ថ្ងៃឈប់ · persist */
function esc(s){return String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
const F={line:"f_line",date:"f_date",ut:"f_ut",style:"f_style",po:"f_po",plan:"f_plan",inq:"f_in",daily:"f_daily",cut:"f_cut",sew:"f_sew",on:"f_on",st:"f_st",rem:"f_rem"};
function openF(i=-1){
 edit=i;const r=i>=0?rows[i]:{date:tod()};
 for(const k in F)$(F[k]).value=r[k]??"";
 $("f_lock").checked=!!r.inqManual;
 dg.showModal();
}
function save(){
 const r={};for(const k in F)r[k]=$(F[k]).value;
 r.ut=r.ut.trim();r.style=r.style.trim();r.po=r.po.trim();
 if(!N(r.line)||!r.ut){uiAlert("សូមបញ្ចូល Line និង Contract No");return}
 r.line=N(r.line);
 ["plan","inq","daily"].forEach(k=>r[k]=Math.max(0,N(r[k])));
 ["cut","sew"].forEach(k=>r[k]=r[k]===""?"":Math.max(0,N(r[k])));
 if(edit>=0){
  const o=rows[edit];
  r.remManual=r.rem!==""&&(!!o.remManual||r.rem!==(o.rem||""));
  const chg=r.on!==(o.on||"")||r.daily!==N(o.daily)||r.inq!==N(o.inq);
  const m={...o,...r,logs:o.logs};
  if(String(r.inq)!==String(o.inq??"")||$("f_lock").checked)m.inqManual=true;else delete m.inqManual;
  if(chg){delete m.fin;delete m.days}
  rows[edit]=m;
 }else{r.remManual=r.rem!=="";rows.push(r)}
 persist();dg.close();render();
}
async function del(i){if(await uiConfirm("លុបកំណត់ត្រានេះ?")){setPrev();snapHist();rows.splice(i,1);sel.clear();persist();render();msg("លុបរួច"+UNDO())}}
function saveHist(){try{localStorage.setItem("prod_hist",JSON.stringify(hist))}catch(e){msg("រក្សាទុកប្រវត្តិ Upload មិនបាន",1)}}
function snapHist(){try{localStorage.setItem("prod_hist_prev",JSON.stringify(hist))}catch(e){}}
function saveHol(){try{localStorage.setItem("prod_hol",JSON.stringify(hol))}catch(e){msg("រក្សាទុកថ្ងៃឈប់មិនបាន",1)}}
function showH(){
 hol.sort((a,b)=>a.d.localeCompare(b.d));
 $("hl").innerHTML=hol.length?hol.map((h,j)=>`<tr><td>${fd(h.d)}</td><td style="text-align:left">${esc(h.n)}</td><td><button type="button" onclick="delHol(${j})">🗑</button></td></tr>`).join(""):'<tr><td style="color:var(--mut)">មិនទាន់មានថ្ងៃឈប់</td></tr>';
}
function addHol(){
 const a=$("h_d").value,b=$("h_e").value||a,n=$("h_n").value.trim();
 if(!a||b<a){uiAlert("សូមជ្រើសថ្ងៃឱ្យត្រឹមត្រូវ");return}
 const d=new Date(a+"T00:00:00");
 for(let c=0;ymd(d)<=b&&c<60;c++,d.setDate(d.getDate()+1)){const k=ymd(d);if(!hol.some(h=>h.d===k))hol.push({d:k,n})}
 saveHol();$("h_d").value=$("h_e").value=$("h_n").value="";showH();render();
}
function delHol(j){hol.splice(j,1);saveHol();showH();render()}
function persist(){try{localStorage.setItem("prod",JSON.stringify(rows))}catch(e){msg("រក្សាទុកក្នុង browser មិនបាន សូមធ្វើ Backup ភ្លាមៗ",1)}if(ov.open)showOv()}
function dl(name,text,type){
 const u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement("a");
 a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
}
