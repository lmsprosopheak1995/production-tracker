/* ពិនិត្យ/លុបការចែក Sewing គ្រប់ Contract ក្នុងពេលតែមួយ */
const aua=$("aua");let auSel=new Set();
const auTot=r=>Object.values(r.al||{}).reduce((s,v)=>s+N(v),0);
const auRows=()=>rows.map((r,i)=>i).filter(i=>rows[i].al&&Object.keys(rows[i].al).length);
const auBad=i=>N(rows[i].sew)!==auTot(rows[i]);
function auOpen(){auSel=new Set(auRows().filter(auBad));auRender();aua.showModal()}
function auTog(i,c){if(c)auSel.add(i);else auSel.delete(i);auSum()}
function auTogAll(c){auSel=c?new Set(auRows()):new Set();auRender()}
function auSum(){const n=[...auSel].filter(i=>rows[i]).length,e=$("aus");if(e)e.textContent="បានជ្រើស "+n+" Contract"}
function auRender(){
 const idx=auRows().sort((a,b)=>(auBad(b)-auBad(a))||N(rows[a].line)-N(rows[b].line)),bad=idx.filter(auBad).length;
 $("auh").innerHTML=idx.length?`<div class="sum"><div><b>${idx.length}</b><span>Contract ដែលមានការចែក</span></div><div><b style="color:${bad?"var(--warn)":"var(--ok)"}">${bad}</b><span>Sewing មិនស្មើផលបូកចែក</span></div></div>`:"";
 $("aub").innerHTML=idx.length?`<div class="wrap" style="max-height:48vh;overflow:auto"><table style="min-width:0"><thead><tr><th><input type="checkbox" ${auSel.size===idx.length?"checked":""} onchange="auTogAll(this.checked)" aria-label="ជ្រើសទាំងអស់"></th><th>Line</th><th>Contract</th><th>Style</th><th>Sewing</th><th>ផលបូកចែក</th><th>ខុសគ្នា</th><th></th></tr></thead><tbody>${idx.map(i=>{const r=rows[i],t=auTot(r),d=N(r.sew)-t;return `<tr><td><input type="checkbox" ${auSel.has(i)?"checked":""} onchange="auTog(${i},this.checked)"></td><td>${esc(r.line)}</td><td>${esc(r.ut)}</td><td>${esc(r.style)}</td><td>${N(r.sew).toLocaleString()}</td><td>${t.toLocaleString()}</td><td style="color:${d?"var(--warn)":"var(--ok)"}">${d?(d>0?"+":"")+d.toLocaleString():"✓"}</td><td><button type="button" onclick="aua.close();alHist(${i})" title="ប្រវត្តិ">🧾</button></td></tr>`}).join("")}</tbody></table></div>`:'<div class="x-empty">មិនទាន់មាន Contract ណាមួយដែលបានចែក Sewing ទេ</div>';
 $("aua_btns").style.display=idx.length?"":"none";auSum();
}
async function auFix(){
 const t=[...auSel].filter(i=>rows[i]&&rows[i].al);if(!t.length){msg("សូមជ្រើស Contract ជាមុន",1);return}
 if(!await uiConfirm("កំណត់ Sewing = ផលបូកដែលបានចែក សម្រាប់ "+t.length+" Contract?"))return;
 setPrev();t.forEach(i=>{rows[i].sew=auTot(rows[i])});persist();render();auRender();msg("បានកំណត់ Sewing "+t.length+" Contract"+UNDO());
}
async function auDel(all){
 const t=(all?auRows():[...auSel].filter(i=>rows[i]&&rows[i].al));if(!t.length){msg("សូមជ្រើស Contract ជាមុន",1);return}
 const sum=t.reduce((s,i)=>s+auTot(rows[i]),0);
 if(!await uiConfirm("លុបការចែកទាំងអស់របស់ "+t.length+" Contract (សរុប "+sum.toLocaleString()+") ហើយដកចេញពី Sewing?\n(កត់ត្រាប្រចាំថ្ងៃរបស់ Line មិនត្រូវបានលុបទេ)"))return;
 if(all&&!await uiConfirm("⚠ បញ្ជាក់ម្តងទៀត៖ លុបការចែកគ្រប់ "+t.length+" Contract។ ចុច យល់ព្រម ដើម្បីបន្ត (អាចចុច ត្រឡប់ ដើម្បីយកមកវិញ)។"))return;
 setPrev();t.forEach(i=>{const r=rows[i];r.sew=Math.max(0,N(r.sew)-auTot(r));delete r.al});auSel=new Set();persist();render();auRender();msg("បានលុបការចែក "+t.length+" Contract"+UNDO());
}
