/* ខែ · Upload ម្តងមួយ Line · Archive */
/* ---------- ខែ · Upload មួយ Line/ក្រុមម្តងៗ · Archive ---------- */
const rowMonth=r=>String(r.date||"").slice(0,7);
const monLbl=m=>m==="-"?"គ្មានខែ":m.slice(5,7)+"/"+m.slice(0,4);
const mOk=(r,fm)=>!fm||(fm==="-"?!rowMonth(r):rowMonth(r)===fm);
let pendFull=null,pvSel=new Set();
function pvChooser(p0){
 const cnt={};p0.rows.forEach(r=>{const l=N(r.line);cnt[l]=(cnt[l]||0)+1});
 const ls2=Object.keys(cnt).map(Number).sort((a,b)=>a-b);
 if(ls2.length<2)return"";
 return `<div style="margin-bottom:8px"><b>ជ្រើស Line ដែលត្រូវនាំចូល</b> <button type="button" onclick="pvAll(true)">ទាំងអស់</button> <button type="button" onclick="pvAll(false)">គ្មាន</button><div style="display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:6px">${ls2.map(l=>`<label style="display:flex;align-items:center;gap:4px"><input type="checkbox" ${pvSel.has(l)?"checked":""} onchange="pvTog(${l},this.checked)"> Line ${l} <span style="color:var(--mut)">(${cnt[l]})</span></label>`).join("")}</div></div><hr style="border:0;border-top:1px solid var(--bd);margin:8px 0">`;
}
function pvTog(l,on){if(on)pvSel.add(l);else pvSel.delete(l);pvRender()}
function pvAll(on){pvSel=on?new Set(pendFull.rows.map(r=>N(r.line))):new Set();pvRender()}

function cleanArch(o){
 const out={};if(!o||typeof o!=="object"||Array.isArray(o))return out;
 for(const m of Object.keys(o)){if(!/^(\d{4}-\d{2}|-)$/.test(m)||!Array.isArray(o[m]))continue;const a=o[m].map(cleanRow).filter(Boolean);if(a.length)out[m]=a}
 return out;
}
let arch={};try{arch=cleanArch(JSON.parse(ls("prod_arch")||"{}"))}catch(e){}
function saveArch(){try{localStorage.setItem("prod_arch",JSON.stringify(arch));return true}catch(e){msg("រក្សាទុក Archive មិនបាន (ទំហំ browser ពេញ) សូមធ្វើ Backup",1);return false}}
let arView="";
function openArch(){arView="";arRender();ar.showModal()}
function arRender(){
 const b=$("arb");
 if(arView){
  const a=arch[arView]||[];
  b.innerHTML=`<div style="margin-bottom:8px"><button type="button" onclick="arView='';arRender()">← ត្រឡប់</button> <b>${esc(monLbl(arView))}</b> · ${a.length} ជួរ</div><div class="wrap" style="max-height:50vh;overflow:auto"><table style="min-width:0"><thead><tr><th>Line</th><th>Contract</th><th>Style</th><th>Order Plan</th><th>Input QTY</th><th>Cuttable</th><th>Sewing</th></tr></thead><tbody>${a.map(r=>`<tr><td>${esc(r.line)}</td><td>${esc(r.ut)}</td><td>${esc(r.style)}</td><td>${N(r.plan).toLocaleString()}</td><td>${N(r.inq).toLocaleString()}</td><td>${N(r.cut).toLocaleString()}</td><td>${N(r.sew).toLocaleString()}</td></tr>`).join("")}</tbody></table></div>`;
  return;
 }
 const cur={};rows.forEach(r=>{const m=rowMonth(r)||"-",c=cur[m]=cur[m]||{n:0,e:0};c.n++;if(stat(r)==="end")c.e++});
 const cm=Object.keys(cur).sort().reverse(),thisM=tod().slice(0,7);
 const sec1=cm.length?`<table style="min-width:0"><thead><tr><th></th><th>ខែ</th><th>ជួរសរុប</th><th>បញ្ចប់</th><th>កំពុងប្រើ</th></tr></thead><tbody>${cm.map(m=>`<tr><td><input type="checkbox" class="arm" value="${m}" ${m!=="-"&&m<thisM&&cur[m].e?"checked":""}></td><td>${esc(monLbl(m))}</td><td>${cur[m].n}</td><td>${cur[m].e}</td><td>${cur[m].n-cur[m].e}</td></tr>`).join("")}</tbody></table>
<label style="display:flex;align-items:center;gap:6px;margin:8px 0"><input type="checkbox" id="ar_e" checked> Archive តែជួរដែលបានបញ្ចប់ (Contract កំពុងផលិត/រង់ចាំ នៅក្នុងតារាងចម្បង)</label>
<button type="button" class="p" onclick="arDo()">📦 Archive ដែលបានជ្រើស</button>`:'<div style="color:var(--mut)">គ្មានទិន្នន័យក្នុងតារាងចម្បង</div>';
 const am=Object.keys(arch).sort().reverse();
 const sec2=am.length?`<table style="min-width:0"><thead><tr><th>ខែ</th><th>ជួរ</th><th>Input QTY</th><th>Cuttable</th><th>Sewing</th><th></th></tr></thead><tbody>${am.map(m=>{const a=arch[m],sm=k=>a.reduce((x,r)=>x+N(r[k]),0);return `<tr><td>${esc(monLbl(m))}</td><td>${a.length}</td><td>${sm("inq").toLocaleString()}</td><td>${sm("cut").toLocaleString()}</td><td>${sm("sew").toLocaleString()}</td><td style="white-space:nowrap"><button type="button" onclick="arView='${m}';arRender()">មើល</button> <button type="button" onclick="arBack('${m}')">ស្តារ</button> <button type="button" onclick="arDel('${m}')" title="លុប">🗑</button></td></tr>`}).join("")}</tbody></table>`:'<div style="color:var(--mut)">មិនទាន់មាន Archive</div>';
 b.innerHTML=`<div style="font-weight:600;margin:0 0 6px">១. ជ្រើសខែដើម្បី Archive</div>${sec1}<div style="font-weight:600;margin:16px 0 6px">២. ក្នុង Archive</div>${sec2}<div style="font-size:.78rem;color:var(--mut);margin-top:10px">ខែ = ខែនៃ Upload ចុងក្រោយដែលមាន Contract នោះ (ជួរ "ថ្ងៃ")។ Archive រក្សាក្នុង Backup ហើយ ត្រឡប់ អាចយកមកវិញ។</div>`;
}
async function arDo(){
 const ms=[...document.querySelectorAll("#arb .arm")].filter(x=>x.checked).map(x=>x.value),oe=$("ar_e").checked;
 if(!ms.length){msg("សូមជ្រើសខែមុន",1);return}
 const n=rows.filter(r=>ms.includes(rowMonth(r)||"-")&&(!oe||stat(r)==="end")).length;
 if(!n){msg("គ្មានជួរត្រូវ Archive ទេ",1);return}
 if(!await uiConfirm("Archive "+n+" ជួរ ពីខែ "+ms.map(monLbl).join(", ")+"?"))return;
 arRun(ms,oe);
}
function arRun(months,onlyEnd){
 const set=new Set(months),move=[],keep=[];
 rows.forEach(r=>{const m=rowMonth(r)||"-";(set.has(m)&&(!onlyEnd||stat(r)==="end")?move:keep).push(r)});
 if(!move.length){msg("គ្មានជួរត្រូវ Archive ទេ",1);return 0}
 const oldArch=JSON.stringify(arch);
 setPrev();
 move.forEach(r=>{const m=rowMonth(r)||"-";(arch[m]=arch[m]||[]).push(r)});
 if(!saveArch()){arch=JSON.parse(oldArch);return 0}
 rows=keep;sel.clear();persist();render();arRender();
 msg("បាន Archive "+move.length+" ជួរ"+UNDO());
 return move.length;
}
async function arBack(m){
 const a=arch[m];if(!a||!a.length)return;
 if(!await uiConfirm("ស្តារ "+a.length+" ជួរ ("+monLbl(m)+") ត្រឡប់ទៅតារាងចម្បងវិញ?"))return;
 const have=new Set(keys(rows)),ks=keys(a),back=[],skip=[];
 a.forEach((r,i)=>(have.has(ks[i])?skip:back).push(r));
 setPrev();rows=rows.concat(back);
 if(skip.length)arch[m]=skip;else delete arch[m];
 saveArch();persist();render();arRender();
 msg("បានស្តារ "+back.length+" ជួរ"+(skip.length?" · រំលង "+skip.length+" ស្ទួន (នៅ Archive)":"")+UNDO());
}
async function arDel(m){
 const a=arch[m];if(!a)return;
 if(!await uiConfirm("លុប Archive "+monLbl(m)+" ("+a.length+" ជួរ) ជាអចិន្ត្រៃយ៍? (ត្រឡប់ អាចយកមកវិញតែមួយជំហាន)"))return;
 setPrev();delete arch[m];saveArch();arRender();msg("បានលុប Archive "+monLbl(m)+UNDO());
}
