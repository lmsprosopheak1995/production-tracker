/* Gantt ខ្សែពេលវេលា Line */
function xGantt(q,fl,fm){
 const it=[];let miss=0;
 rows.forEach((r,i)=>{if((fl&&r.line!=fl)||!mOk(r,fm)||!hit(r,q)||stat(r)==="end")return;const k=calc(r);if(!r.on||!k.fin){miss++;return}it.push({i,r,k,s:r.on,e:k.fin<r.on?r.on:k.fin})});
 const E=$("dw");
 if(!it.length){E.innerHTML='<div class="x-empty">គ្មានជួរដែលមាន OnLine date និង Finish date</div>';return}
 const D=864e5,T=tod(),W=18,mn=it.reduce((m,x)=>x.s<m?x.s:m,T),mx=it.reduce((m,x)=>x.e>m?x.e:m,T),A=new Date(mn+"T00:00:00");A.setDate(A.getDate()-2);
 const off=d=>Math.round((new Date(d+"T00:00:00")-A)/D),n=Math.min(900,off(mx)+5);
 let hm="",hd="";
 for(let j=0;j<n;j++){const d=new Date(A.getTime());d.setDate(d.getDate()+j);const y=ymd(d);
  if(j===0||d.getDate()===1)hm+=`<span class="x-gm" style="left:${j*W}px">${d.getMonth()+1}/${d.getFullYear()}</span>`;
  hd+=`<i class="${isOff(d)?"off":""}${y===T?" td":""}">${d.getDate()}</i>`}
 const g={};it.forEach(x=>(g[x.r.line]=g[x.r.line]||[]).push(x));
 const body=Object.keys(g).sort((a,b)=>a-b).map(l=>{
  const a=g[l].sort((x,y)=>x.s<y.s?-1:x.s>y.s?1:0),lanes=[];
  a.forEach(x=>{let k=lanes.findIndex(e=>e<x.s);if(k<0){k=lanes.length;lanes.push("")}lanes[k]=x.e;x.ln=k});
  const bars=a.map(x=>{const lv=lateLv(x.r,x.k),c=lv===2?"bad":lv===1?"wn":stat(x.r)==="run"?"ru":"ot",ps=Math.min(100,Math.max(0,x.k.ps||0));
   return `<div class="x-b ${c}" style="left:${off(x.s)*W}px;width:${(off(x.e)-off(x.s)+1)*W-2}px;top:${x.ln*28+4}px" onclick="openOv('style',${x.i})" title="${esc(x.r.ut+" · "+x.r.style+" · "+fd(x.s)+" → "+fd(x.e)+" · Sew "+pf(x.k.ps))}"><u style="width:${ps}%"></u><span>${esc(x.r.style)} · ${esc(x.r.ut)}</span></div>`}).join("");
  return `<div class="x-gr"><div class="x-gl"><b>Line ${esc(l)}</b></div><div class="x-gt" style="width:${n*W}px;height:${lanes.length*28+8}px;background-size:${W}px 100%">${bars}</div></div>`}).join("");
 E.innerHTML=`<div class="x-lg"><span><i class="bad"></i>ហួសកំណត់</span><span><i class="wn"></i>ជិតដល់</span><span><i class="ru"></i>កំពុងផលិត</span><span><i class="ot"></i>រង់ចាំ</span>${miss?`<span style="color:var(--mut)">· ${miss} ជួរគ្មានថ្ងៃ មិនបង្ហាញ</span>`:""}</div><div class="wrap x-gw"><div class="x-gb" style="width:${n*W+70}px"><div class="x-gh"><div class="x-gl"></div><div class="x-gd" style="width:${n*W}px"><div class="x-gmr">${hm}</div><div class="x-gdr">${hd}</div></div></div>${body}<div class="x-tl" style="left:${70+(off(T)+.5)*W}px"></div></div></div>`;
 const w=E.querySelector(".x-gw");if(w)w.scrollLeft=Math.max(0,(off(T)-6)*W);
}
