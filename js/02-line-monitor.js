/* ផ្ទាំង «តាមដាន Line» (monData / renderMon) */
function monData(q,fl,fm){
 const L={};
 rows.forEach((r,i)=>{
  if(fl&&r.line!=fl)return;if(!mOk(r,fm))return;if(!hit(r,q))return;
  const st=stat(r);if(st==="end")return;
  const a=L[r.line]=L[r.line]||{line:r.line,i0:i,run:[],nxt:[]};
  if(st==="run"){const k=calc(r);a.run.push({r,i,k,left:dayN(k.fin)})}
  else a.nxt.push({r,i,on:dayN(r.on)});
 });
 const out=Object.values(L).map(a=>{
  a.run.sort((x,y)=>(x.left==null)-(y.left==null)||x.left-y.left);
  a.nxt.sort((x,y)=>(x.on==null)-(y.on==null)||x.on-y.on);
  a.risk=a.run.some(riskOf);
  a.late=a.run.some(x=>x.left!=null&&x.left<0);
  a.soon=a.run.some(x=>x.left!=null&&x.left>=0&&x.left<=SOON);
  a.newSoon=a.nxt.length>0&&a.nxt[0].on!=null&&a.nxt[0].on<=SOON;
  return a;
 });
 out.sort((a,b)=>(b.late-a.late)||(b.soon-a.soon)||(b.newSoon-a.newSoon)||N(a.line)-N(b.line));
 return{lines:out,late:out.filter(a=>a.late).length,soon:out.filter(a=>a.soon).length,nw:out.filter(a=>a.newSoon).length,alerts:out.filter(a=>a.late||a.soon||a.newSoon).length};
}
function renderMon(q,fl,fm){
 const M=monData(q,fl,fm),bad="color:var(--bad);font-weight:600",warn="color:var(--warn);font-weight:600";
 const card=(v,t,col)=>`<div><b${col?` style="color:${col}"`:""}>${v}</b><span>${t}</span></div>`;
 const need=x=>{
  const r=x.r,n=needOf(r,x.k);if(!n)return "";
  if(n.wl===0)return `<div style="font-size:.76rem;font-weight:400;color:var(--bad)">ហួសកំណត់ · នៅសល់ដេរ ${n.rem.toLocaleString()}</div>`;
  const bad=N(r.daily)>0&&n.nd>N(r.daily);
  return `<div style="font-size:.76rem;font-weight:400;color:${bad?"var(--bad)":"var(--mut)"}">នៅសល់ដេរ ${n.rem.toLocaleString()} · ត្រូវការ ${n.nd.toLocaleString()}/ថ្ងៃ (ផលិតបាន ${N(r.daily).toLocaleString()})${bad?" ⚠":""}</div>`;
 };
 const rl=x=>{
  const r=x.r,k=x.k,left=x.left,c=left==null?"":left<0?bad:left<=SOON?warn:"";
  const t=left==null?"មិនមានថ្ងៃកំណត់":left<0?"យឺត "+(-left)+" ថ្ងៃ":left===0?"បញ្ចប់ថ្ងៃនេះ":"នៅសល់ "+left+" ថ្ងៃ";
  return `<div style="margin:2px 0;${c}">${esc(r.ut)} · <span class="lk" onclick="openOv('style',${x.i})">${esc(r.style)}</span> — ${fd(k.fin)||"–"} (${t}) · Sew ${pf(k.ps)}${need(x)}</div>`;
 };
 const nx=(x,i)=>{
  const r=x.r,on=x.on,c=on!=null&&on<=SOON&&i===0?warn:"";
  const t=on==null?"មិនមានថ្ងៃចូលខ្សែ":on<0?"ហួសថ្ងៃចូលខ្សែ "+(-on)+" ថ្ងៃ":on===0?"ចូលខ្សែថ្ងៃនេះ":"ក្នុង "+on+" ថ្ងៃ";
  return `<div style="margin:2px 0;${c}">${esc(r.ut)} · <span class="lk" onclick="openOv('style',${x.i})">${esc(r.style)}</span> — ${fd(r.on)||"–"} (${t})</div>`;
 };
 const bg=(t,c,b)=>`<span class="pill" style="color:${c};background:${b};margin:1px 2px">${t}</span>`;
 const badges=a=>[a.late&&bg("⚠ ផលិតមិនទាន់ថ្ងៃកំណត់","var(--bad)","rgba(198,40,40,.15)"),a.soon&&bg("⏰ ជិតដល់ថ្ងៃបញ្ចប់","var(--warn)","rgba(230,160,0,.18)"),a.risk&&bg("📉 ល្បឿនមិនគ្រប់","#b34a00","rgba(230,110,0,.16)"),a.newSoon&&bg("🧵 ជិតដេរស្តាយថ្មី","var(--ac)","rgba(29,111,216,.15)")].filter(Boolean).join("")||bg("✓ ធម្មតា","var(--ok)","rgba(46,160,67,.16)");
 const cell='style="text-align:left;white-space:normal;vertical-align:top"',dash='<span style="color:var(--mut)">–</span>';
 const body=M.lines.map(a=>`<tr><td><b class="lk" onclick="openOv('line',${a.i0})">${esc(a.line)}</b></td><td style="white-space:normal">${badges(a)}</td><td ${cell}>${a.run.map(rl).join("")||dash}</td><td ${cell}>${a.nxt.slice(0,2).map(nx).join("")||dash}${a.nxt.length>2?`<div style="color:var(--mut)">... +${a.nxt.length-2}</div>`:""}</td></tr>`).join("");
 $("dw").innerHTML=`<div class="sum">${card(M.late,"Line ផលិតមិនទាន់ថ្ងៃកំណត់",M.late?"var(--bad)":"")}${card(M.soon,"Line ជិតដល់ថ្ងៃបញ្ចប់ (≤ "+SOON+" ថ្ងៃ)",M.soon?"var(--warn)":"")}${card(M.nw,"Line ជិតដេរស្តាយថ្មី (≤ "+SOON+" ថ្ងៃ)",M.nw?"var(--ac)":"")}${card(M.lines.length,"Line សរុប (មិនទាន់បញ្ចប់)")}</div>
<div class="wrap"><table style="min-width:760px"><thead><tr><th>Line</th><th>ការតាមដាន</th><th>កំពុងផលិត (ថ្ងៃបញ្ចប់)</th><th>ស្តាយបន្ទាប់ (ថ្ងៃចូលខ្សែ)</th></tr></thead><tbody>${body||'<tr><td colspan="4" style="padding:20px;color:var(--mut)">មិនទាន់មានទិន្នន័យ</td></tr>'}</tbody></table></div>`;
}
