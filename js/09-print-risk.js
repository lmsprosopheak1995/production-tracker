/* Print តាម Line/Style · ហានិភ័យល្បឿន */
/* ---------- Print report by Line / Style ---------- */
function lineGroups(){
 const m={};rows.forEach((r,i)=>{if(stat(r)!=="end")(m[r.line]=m[r.line]||[]).push(i)});
 return Object.keys(m).sort((a,b)=>a-b).map(l=>({title:"Line "+l,ix:m[l]}));
}
function prtHtml(d,groups){
 const n=v=>N(v).toLocaleString(),rk={run:0,oth:1,end:2};
 return groups.map(g=>{
  const ix=g.ix.filter(i=>stat(rows[i])!=="end").sort((a,b)=>rk[stat(rows[a])]-rk[stat(rows[b])]||N(rows[a].line)-N(rows[b].line));
  let ti=0,tc=0,ts=0;
  const body=ix.map(i=>{
   const r=rows[i],k=calc(r),st=stat(r),lv=lateLv(r,k),left=dayN(k.fin);
   ti+=N(r.inq);tc+=effN(r,"cut");ts+=effN(r,"sew");
   const al=lv===2?`<span class="bad">ហួសកំណត់${left!=null?" "+(-left)+" ថ្ងៃ":""}</span>`:lv===1?`<span class="warn">ជិតដល់${left!=null?" "+left+" ថ្ងៃ":""}</span>`:"";
   return `<tr><td>${esc(r.line)}</td><td class="l">${esc(r.ut)}</td><td class="l">${esc(r.style)}</td><td>${PL[st]}</td><td>${n(r.inq)}</td><td>${n(effC(r).cut)}</td><td>${pf(k.pc)}</td><td>${n(effC(r).sew)}</td><td>${pf(k.ps)}</td><td>${fd(r.on)||"–"}</td><td>${fd(k.fin)||"–"}</td><td>${al}</td><td class="l">${esc(r.rem)}</td></tr>`;
  }).join("");
  return `<section><h2>${esc(g.title)}</h2><div class="meta">របាយការណ៍ថ្ងៃ ${fd(d)} · ជួរមិនទាន់បញ្ចប់ ${ix.length}</div><table><thead><tr><th>Line</th><th>Contract</th><th>Style</th><th>ស្ថានភាព</th><th>Input QTY</th><th>TCP</th><th>% TCP</th><th>Sewing</th><th>% Sew</th><th>OnLine</th><th>Finish</th><th>ព្រមាន</th><th>Remark</th></tr></thead><tbody>${body}<tr><th colspan="4">សរុប</th><th>${n(ti)}</th><th>${n(tc)}</th><th>${pf(pct(tc,ti))}</th><th>${n(ts)}</th><th>${pf(pct(ts,ti))}</th><th colspan="4"></th></tr></tbody></table></section>`;
 }).join("");
}
function printReport(groups,d){
 groups=groups.filter(g=>g.ix.some(i=>stat(rows[i])!=="end"));
 if(!groups.length){uiAlert("មិនមានជួរដែលមិនទាន់បញ្ចប់សម្រាប់ Print");return}
 $("prt").innerHTML=prtHtml(d||tod(),groups);
 document.body.classList.add("printing");
 const done=()=>{document.body.classList.remove("printing");removeEventListener("afterprint",done)};
 addEventListener("afterprint",done);
 setTimeout(()=>{window.print();setTimeout(done,10000)},60);
}
function printOv(){
 if(!ovT)return;
 const isL=ovT.k==="line",ix=[];
 rows.forEach((r,i)=>{if(isL?String(r.line)===ovT.v:String(r.style||"")===ovT.v)ix.push(i)});
 printReport([{title:(isL?"Line ":"Style ")+ovT.v,ix}]);
}

function snoozeBk(){try{localStorage.setItem("prod_bk_snooze",String(Date.now()+3*864e5))}catch(e){}render()}

/* ---------- risk: needed speed vs daily capacity ---------- */
function riskOf(x){
 const n=needOf(x.r,x.k);
 return !!(n&&n.wl>0&&N(x.r.daily)>0&&n.nd>N(x.r.daily));
}
