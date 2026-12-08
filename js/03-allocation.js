/* ចែក Sewing របស់ Line ទៅ Contract */
/* ---------- ចែក Sewing របស់ Line ទៅ Contract (បន្ថែមចូល Sewing ក្នុងតារាងចម្បង) ---------- */
/* ledger នៅក្នុងជួរ: r.al = {"YYYY-MM-DD": ចំនួនដែលបានចែក}  → ត្រឡប់ / Backup ដំណើរការជាមួយជួរ */
let alLine=0,alWait=false,alDraft={};
const allocOf=(i,d)=>N((rows[i].al||{})[d]);
const lineAlloc=(l,d)=>rows.reduce((s,r,i)=>N(r.line)===l?s+allocOf(i,d):s,0);
const alAll=()=>rows.reduce((s,r,i)=>s+allocOf(i,dayD),0);
function alCell(l){
 const Y=lineAlloc(l,dayD),X=N(((daily[dayD]||{})[l]||{}).s),diff=X-Y;
 return `<button type="button" class="dbtn" onclick="alOpen(${l})" title="ចែក Sewing របស់ Line នេះទៅ Contract">📑 ${Y?Y.toLocaleString():"ចែក"}</button>`+(Y&&diff!==0?`<div class="dnote">${diff>0?"នៅសល់ "+diff.toLocaleString():"លើស "+(-diff).toLocaleString()}</div>`:"");
}
function alRows(){
 const rk={run:0,oth:1,end:2};
 return rows.map((r,i)=>i).filter(i=>{const r=rows[i];if(N(r.line)!==alLine)return false;const st=stat(r);return st==="run"||(alWait&&st==="oth")||allocOf(i,dayD)>0}).sort((a,b)=>rk[stat(rows[a])]-rk[stat(rows[b])]||a-b);
}
function alTarget(i){
 const v=alDraft[i];if(v===undefined)return allocOf(i,dayD);
 const t=String(v).trim();if(t==="")return 0;
 const n=Number(t);return Number.isFinite(n)&&n>=0?Math.round(n):NaN;
}
function alOpen(l){alLine=l;alWait=false;alDraft={};$("ac_w").checked=false;alRender();ac.showModal()}
function alIn(el){alDraft[el.dataset.i]=el.value;alUpd()}
function alRender(){
 const idx=alRows();
 const body=idx.map(i=>{
  const r=rows[i],st=stat(r),has=r.cut!==""&&r.cut!=null,ex=allocOf(i,dayD),dv=alDraft[i]!==undefined?alDraft[i]:(ex||"");
  return `<tr><td>${esc(r.ut)}</td><td>${esc(r.style)}</td><td><span class="pill ${st}">${PL[st]}</span></td><td>${has?N(r.cut).toLocaleString():"–"}</td><td>${N(r.sew).toLocaleString()}</td><td><input class="din" type="number" inputmode="numeric" min="0" step="1" data-i="${i}" value="${esc(dv)}" oninput="alIn(this)" style="width:110px"></td><td id="alp_${i}"></td></tr>`;
 }).join("");
 $("act").textContent="ចែក Sewing តាម Contract · Line "+alLine+" · "+fd(dayD);
 $("acb").innerHTML=idx.length?`<table style="min-width:0"><thead><tr><th>Contract</th><th>Style</th><th>ស្ថានភាព</th><th>Cuttable</th><th>Sewing ឥឡូវ</th><th>ចែកថ្ងៃនេះ</th><th>Sewing ថ្មី</th></tr></thead><tbody>${body}</tbody></table>`:`<div style="padding:12px;color:var(--mut)">គ្មាន Contract កំពុងផលិតនៅ Line នេះទេ</div>`;
 alUpd();
}
function alUpd(){
 let y=0;
 alRows().forEach(i=>{
  const r=rows[i],t=alTarget(i),old=allocOf(i,dayD),c=$("alp_"+i);
  if(Number.isNaN(t)){if(c)c.innerHTML='<span style="color:var(--bad)">មិនត្រឹមត្រូវ</span>';return}
  y+=t;
  const ns=N(r.sew)+(t-old),w=ns<0||(r.cut!==""&&r.cut!=null&&ns>N(r.cut));
  if(c)c.innerHTML=`<b style="color:${w?"var(--bad)":"inherit"}">${ns.toLocaleString()}</b>${w?" ⚠":""}`;
 });
 const X=N(((daily[dayD]||{})[alLine]||{}).s),diff=X-y;
 $("acs").innerHTML="ចំនួន ដេរ របស់ Line៖ <b>"+X.toLocaleString()+"</b> · ចែករួច៖ <b>"+y.toLocaleString()+"</b>"+(X?" · "+(diff===0?"✓ ត្រូវគ្នា":`<span style="color:var(--bad)">${diff>0?"នៅសល់ "+diff.toLocaleString():"លើស "+(-diff).toLocaleString()}</span>`):' · <span style="color:var(--mut)">(ចំនួន ដេរ របស់ Line នឹងត្រូវដាក់ស្វ័យប្រវត្តិ)</span>');
}
async function alSave(){
 const chg=[];let bad=false,neg=0,warn=0;
 alRows().forEach(i=>{const t=alTarget(i);if(Number.isNaN(t)){bad=true;return}const old=allocOf(i,dayD);if(t!==old)chg.push([i,t,old])});
 if(bad){msg("មានលេខមិនត្រឹមត្រូវ (ត្រូវជាលេខ ០ ឬធំជាង)",1);return}
 if(!chg.length){msg("គ្មានអ្វីត្រូវរក្សាទុកទេ",1);return}
 chg.forEach(([i,t,old])=>{const r=rows[i],ns=N(r.sew)+(t-old);if(ns<0)neg++;else if(r.cut!==""&&r.cut!=null&&ns>N(r.cut))warn++});
 if(neg&&!await uiConfirm("Sewing របស់ "+neg+" Contract តិចជាងចំនួនដែលត្រូវដក (ប្រហែលជាអ្នកបានកែ Sewing ដោយដៃរួចហើយ)។\nយល់ព្រម = កែតែកំណត់ត្រាចែក ហើយទុក Sewing ដដែល\nបោះបង់ = បោះបង់"))return;
 if(warn&&!await uiConfirm(warn+" Contract មាន Sewing លើស Cuttable (⚠)។ រក្សាទុកដែរឬទេ?"))return;
 setPrev();
 chg.forEach(([i,t,old])=>{const r=rows[i],ns=N(r.sew)+(t-old);if(ns>=0)r.sew=ns;const a=r.al=r.al||{};if(t>0)a[dayD]=t;else delete a[dayD];if(!Object.keys(a).length)delete r.al});
 const Y=lineAlloc(alLine,dayD),D=daily[dayD]=daily[dayD]||{},e=D[alLine]=D[alLine]||{};
 if(e.s==null&&Y>0)e.s=Y;
 if(!Object.keys(e).length)delete D[alLine];
 if(!Object.keys(D).length)delete daily[dayD];
 saveDaily();persist();ac.close();render();
 msg("បានបន្ថែម Sewing ទៅ "+chg.length+" Contract"+(neg?" · "+neg+" Contract ទុក Sewing ដដែល":"")+UNDO());
}
