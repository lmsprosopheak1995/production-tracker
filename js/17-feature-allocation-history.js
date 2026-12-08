/* ប្រវត្តិចែក Sewing ក្នុងមួយ Contract */
/* ---------- ប្រវត្តិចែក Sewing ក្នុងមួយ Contract ---------- */
const alh=$("alh");let alHi=-1;
function alHist(i){alHi=i;alhRender();alh.showModal()}
async function alhDaily(l,days){
 const t=days.filter(d=>N(((daily[d]||{})[l]||{}).s)>0&&lineAlloc(l,d)===0);
 if(!t.length)return;
 if(!await uiConfirm("លុបចំនួន ដេរ របស់ Line "+l+" ក្នុងកត់ត្រាប្រចាំថ្ងៃផងដែរ ("+t.map(fd).join(", ")+")?\nIE នៅដដែល · ផ្នែកនេះមិនអាចត្រឡប់វិញបានទេ"))return;
 t.forEach(d=>{const e=daily[d][l];delete e.s;if(!("i" in e))delete daily[d][l];if(!Object.keys(daily[d]).length)delete daily[d]});saveDaily()}
async function alhDel(d){const r=rows[alHi];if(!r||!r.al||!r.al[d])return;const a=N(r.al[d]);
 if(!await uiConfirm("លុបការចែក "+a.toLocaleString()+" នៃថ្ងៃ "+fd(d)+" ហើយដកចេញពី Sewing ("+N(r.sew).toLocaleString()+" → "+Math.max(0,N(r.sew)-a).toLocaleString()+")?"))return;
 setPrev();r.sew=Math.max(0,N(r.sew)-a);delete r.al[d];if(!Object.keys(r.al).length)delete r.al;persist();await alhDaily(N(r.line),[d]);render();alhRender();msg("បានលុបការចែក"+UNDO())}
async function alhDelAll(){const r=rows[alHi];if(!r||!r.al)return;const dys=Object.keys(r.al),tot=Object.values(r.al).reduce((s,v)=>s+N(v),0),ns=Math.max(0,N(r.sew)-tot);
 if(!await uiConfirm("លុបការចែកទាំងអស់ ("+Object.keys(r.al).length+" ថ្ងៃ · សរុប "+tot.toLocaleString()+") ហើយដកចេញពី Sewing?\nSewing "+N(r.sew).toLocaleString()+" → "+ns.toLocaleString()+"\n(កត់ត្រាប្រចាំថ្ងៃរបស់ Line មិនត្រូវបានលុបទេ)"))return;
 setPrev();r.sew=ns;delete r.al;persist();await alhDaily(N(r.line),dys);render();alhRender();msg("បានលុបការចែកទាំងអស់"+UNDO())}
async function alhFix(){const r=rows[alHi];if(!r)return;const tot=Object.values(r.al||{}).reduce((s,v)=>s+N(v),0);
 if(!await uiConfirm("កំណត់ Sewing ពី "+N(r.sew).toLocaleString()+" ទៅ "+tot.toLocaleString()+" (ស្មើផលបូកដែលបានចែក)?"))return;
 setPrev();r.sew=tot;persist();render();alhRender();msg("បានកំណត់ Sewing = "+tot.toLocaleString()+UNDO())}
function alhGo(d){alh.close();dayD=d;setTab("day")}
function alhRender(){
 const r=rows[alHi];if(!r){alh.close();return}
 const l=N(r.line),al=r.al||{},ds=new Set(Object.keys(al)),LS=d=>N(((daily[d]||{})[l]||{}).s);
 Object.keys(daily).forEach(d=>{if(LS(d)>0)ds.add(d)});
 let tot=0,miss=0;
 const body=[...ds].sort().map(d=>{const a=N(al[d]),X=LS(d),Y=lineAlloc(l,d),left=X-Y;tot+=a;if(left>0)miss+=left;
  const st=!X?"–":left===0?"✓ ត្រូវគ្នា":left>0?"⚠ នៅសល់ "+left.toLocaleString():"លើស "+(-left).toLocaleString();
  return `<tr><td><span class="lk" onclick="alhGo('${d}')">${fd(d)}</span>${a?` <button type="button" onclick="alhDel('${d}')" title="លុបការចែកថ្ងៃនេះ ហើយដក Sewing" style="height:22px;padding:0 6px;font-size:.7rem">លុប</button>`:""}</td><td>${X?X.toLocaleString():"–"}</td><td><b>${a?a.toLocaleString():"–"}</b></td><td>${tot.toLocaleString()}</td><td>${Y?Y.toLocaleString():"–"}</td><td style="color:${left>0?"var(--warn)":left<0?"var(--bad)":"var(--mut)"}">${st}${left>0?` <button type="button" onclick="alhGo('${d}')" style="height:24px;padding:0 8px;font-size:.74rem">ទៅចែក</button>`:""}</td></tr>`}).join("");
 const diff=N(r.sew)-tot,msgD=diff===0?'<span style="color:var(--ok)">✓ ត្រូវគ្នា</span>':diff>0?`<span style="color:var(--warn)">Sewing លើសផលបូកចែក ${diff.toLocaleString()} (ដាក់ដោយដៃ / Upload / មុនប្រើមុខងារចែក)</span>`:`<span style="color:var(--bad)">Sewing តិចជាងផលបូកចែក ${(-diff).toLocaleString()} (ប្រហែលកែ Sewing ដោយដៃក្រោយចែក)</span>`;
 $("alht").textContent="ប្រវត្តិចែក Sewing · "+r.ut+" · "+r.style;
 $("alhs").textContent="Line "+r.line;
 $("alhb").innerHTML=`<div class="sum"><div><b>${N(r.sew).toLocaleString()}</b><span>Sewing ក្នុងតារាង</span></div><div><b>${tot.toLocaleString()}</b><span>ផលបូកដែលបានចែក</span></div><div><b style="color:${diff?"var(--warn)":"var(--ok)"}">${diff.toLocaleString()}</b><span>ភាពខុសគ្នា</span></div></div><div style="margin:8px 0">${msgD}${tot?` <button type="button" onclick="alhDelAll()" style="height:26px;padding:0 10px;font-size:.78rem">🗑 លុបការចែកទាំងអស់</button>`:""}${diff?` <button type="button" onclick="alhFix()" style="height:26px;padding:0 10px;font-size:.78rem">កំណត់ Sewing = ${tot.toLocaleString()}</button>`:""}</div>`+(miss?`<div style="margin:0 0 8px;color:var(--warn)">⚠ Sewing របស់ Line ${l} ដែលមិនទាន់ចែកទៅ Contract ណាមួយ៖ <b>${miss.toLocaleString()}</b></div>`:"")+(body?`<div class="wrap" style="max-height:50vh;overflow:auto"><table style="min-width:0"><thead><tr><th>ថ្ងៃ</th><th>Sewing Line (កត់ត្រា)</th><th>ចែកទៅ Contract នេះ</th><th>បូកបន្តបន្ទាប់</th><th>ចែកសរុប Line</th><th>ស្ថានភាព</th></tr></thead><tbody>${body}</tbody></table></div>`:'<div class="x-empty">មិនទាន់មានការចែក ឬកត់ត្រា Sewing សម្រាប់ Line នេះទេ</div>');
}
