/* ច្រោះរហ័ស · ពណ៌ចំណាំ · ទិដ្ឋភាពកាត */
/* ---------- មុខងារថ្មី: ច្រោះរហ័ស · ពណ៌ចំណាំ · កាត · Gantt · Dashboard ---------- */
let qf="",cardV=(()=>{const v=ls("prod_cv");return v==null?innerWidth<700:v==="1"})();
const xOk=(r,lv)=>qf===""||(qf==="late"&&lv===2)||(qf==="soon"&&lv===1)||(qf==="new"&&!!r.hl)||(qf==="tag"&&!!r.tag);
function clearF(){qf="";onlyLate=false;$("fl").value="";$("q").value="";$("fm").value="";render()}
function xEmpty(){return rows.some(r=>stat(r)===tab)?`គ្មានលទ្ធផលត្រូវតាមការច្រោះ<br><button type="button" class="p" style="margin-top:10px" onclick="clearF()">✕ លុបការច្រោះទាំងអស់</button>`:"មិនទាន់មានទិន្នន័យ · ចុច “+ បន្ថែម” ឬ Upload Template ដើម្បីចាប់ផ្តើម"}
function setQf(k){qf=qf===k?"":k;render()}
function setLn(l){const f=$("fl");f.value=String(f.value)===String(l)?"":String(l);render()}
function togCards(){cardV=!cardV;try{localStorage.setItem("prod_cv",cardV?"1":"0")}catch(e){}render()}
function tagRow(i){const T=["","r","y","g","b"],r=rows[i];if(!r)return;const n=T[(T.indexOf(r.tag||"")+1)%5];if(n)r.tag=n;else delete r.tag;persist();render()}
function xFilters(){
 const E=$("qf");if(!E)return;
 const all=rows.filter(r=>stat(r)===tab),cur=$("fl").value,a=all.filter(r=>!cur||String(r.line)===cur);let late=0,soon=0,nw=0,tg=0;const ln={};
 a.forEach(r=>{const v=lateLv(r);if(v===2)late++;else if(v===1)soon++;if(r.hl)nw++;if(r.tag)tg++});
 all.forEach(r=>{if(!xOk(r,lateLv(r)))return;const l=N(r.line);ln[l]=(ln[l]||0)+1});
 const ch=(k,t,n,c)=>`<button type="button" class="x-chip${qf===k?" on":""}${c?" "+c:""}" onclick="setQf('${k}')">${t} <b>${n}</b></button>`;
 const act=qf||cur||onlyLate||$("q").value||$("fm").value;
 E.innerHTML=`<div class="x-row">${ch("","ទាំងអស់",a.length)}${ch("late","⚠ យឺត",late,"bad")}${ch("soon","⏰ ជិតដល់",soon,"wn")}${ch("new","✨ ថ្មី/ប្តូរ",nw)}${ch("tag","● មានពណ៌",tg)}${act?`<button type="button" class="x-chip" onclick="clearF()">✕ លុបការច្រោះ</button>`:""}</div><div class="x-row">${Object.keys(ln).map(Number).sort((x,y)=>x-y).map(l=>`<button type="button" class="x-chip sm${String(l)===String(cur)?" on":""}" onclick="setLn(${l})">L${l} <b>${ln[l]}</b></button>`).join("")}</div>`;
 $("cvt").textContent=cardV?"☰ តារាង":"▦ កាត";
}
/* រចនាបថ «ព័ត៌មានក្នុងកាត» — ដាក់ក្នុង JS ដើម្បីដំណើរការដោយមិនពឹងលើ cache របស់ CSS */
(function(){
 if(document.getElementById("xiStyle"))return;
 const s=document.createElement("style");s.id="xiStyle";
 s.textContent=".xi{margin:8px 0 2px;display:grid;gap:7px}"
 +".xi-k{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}"
 +".xi-k>div{background:color-mix(in srgb,var(--tx) 5%,transparent);border-radius:8px;padding:5px 4px;min-width:0;text-align:center}"
 +".xi-k span{display:block;font-size:.66rem;color:var(--mut);line-height:1.25}"
 +".xi-k b{display:block;font-size:.88rem;line-height:1.3;font-variant-numeric:tabular-nums;white-space:nowrap}"
 +".xi-k small{display:block;font-size:.68rem;font-weight:600;line-height:1.2}"
 +".xi-k small.neg{color:var(--bad)}.xi-k small.ok{color:var(--ok)}"
 +".xi-g{display:grid;grid-template-columns:1fr 1fr;gap:0 14px;font-size:.74rem}"
 +".xi-g div{display:flex;justify-content:space-between;gap:6px;padding:3px 0;border-bottom:1px solid color-mix(in srgb,var(--bd) 70%,transparent)}"
 +".xi-g span{color:var(--mut);white-space:nowrap}.xi-g b{font-weight:600;font-variant-numeric:tabular-nums;text-align:right}"
 +".x-col{margin:6px 0 2px;font-size:.72rem;border:1px solid color-mix(in srgb,var(--bd) 80%,transparent);border-radius:8px;overflow:hidden}.x-col .xcs{max-height:150px;overflow-y:auto;overscroll-behavior:contain;padding:0 8px 4px;scrollbar-width:thin}"
 +".x-col .xc{display:grid;grid-template-columns:minmax(0,1fr) 54px 54px;gap:6px;padding:3px 0;align-items:start;border-bottom:1px solid color-mix(in srgb,var(--bd) 55%,transparent)}.x-col .xc:last-child{border-bottom:0}.x-col .xc span:first-child{min-width:0}.x-mq{display:block;overflow:hidden;white-space:nowrap;line-height:1.35}.x-mq i{display:inline-block;font-style:normal;will-change:transform}.x-mq.run i{animation:xmq var(--mt,8s) ease-in-out 1s infinite alternate}.x-mq.run:hover i{animation-play-state:paused}@keyframes xmq{0%,12%{transform:translateX(0)}88%,100%{transform:translateX(var(--md,0))}}@media (prefers-reduced-motion:reduce){.x-mq.run i{animation:none}.x-mq{text-overflow:ellipsis}}"
 +".x-col .xc b{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}.x-col .xh{position:sticky;top:0;z-index:1;background:var(--card);padding-top:4px;color:var(--mut);font-size:.68rem}.x-col .xh b{font-weight:500}.x-col .xm{color:var(--mut);padding-top:2px}.x-rl{display:block;width:100%;margin:6px 0 2px;padding:3px 8px;font-size:.7rem;border:1px dashed var(--bd);border-radius:8px;background:transparent;color:var(--mut);cursor:pointer}.x-rlb{border:0;background:transparent;padding:0 2px;font-size:.7rem;cursor:pointer;opacity:.7}.x-bar.q{grid-template-columns:30px 1fr 60px}.x-bar.q.e{grid-template-columns:30px 1fr 60px 20px}.x-eye{border:0;background:transparent;cursor:pointer;padding:0;font-size:.8rem;opacity:.75;min-height:0;line-height:1}.x-eye:hover{opacity:1}.x-col.x3 .xc{grid-template-columns:minmax(0,1fr) 46px 46px 46px}.x-col .xcur{background:color-mix(in srgb,var(--ac) 14%,transparent);border-radius:4px;font-weight:700}.x-col .xt{border-top:1px solid var(--bd);font-weight:700}.x-src{font-size:.68rem;color:var(--mut);margin:5px 0 1px}.x-src.old{color:var(--warn,#b45309)}.x-df{margin-left:6px;font-weight:600;font-size:.7rem;color:var(--mut)}.x-df.pos{color:var(--ok,#2e7d32)}.x-df.warn{color:var(--warn,#b45309)}.x-ap{border:0;background:transparent;cursor:pointer;font-size:.8rem;padding:0 3px;opacity:.8;min-height:0;color:var(--ac)}.x-ap:hover{opacity:1}"
 +".x-bar i{position:relative;overflow:hidden}.x-bar i::before,.x-bar i::after{content:'';position:absolute;top:0;right:0;bottom:0;left:0;background:radial-gradient(circle,#fff 1.15px,transparent 1.75px) 0 50%/7px 100% repeat-x}.x-bar i::before{opacity:.28}.x-bar i::after{-webkit-mask:linear-gradient(90deg,transparent,#000 40%,#000 60%,transparent) -70% 0/40% 100% no-repeat;mask:linear-gradient(90deg,transparent,#000 40%,#000 60%,transparent) -70% 0/40% 100% no-repeat;animation:xled 2.4s linear infinite}.x-bar + .x-bar i::after{animation-delay:.8s}.x-bar + .x-bar + .x-bar i::after{animation-delay:1.6s}@keyframes xled{from{-webkit-mask-position:-70% 0;mask-position:-70% 0}to{-webkit-mask-position:170% 0;mask-position:170% 0}}@media (prefers-reduced-motion:reduce){.x-bar i::after{animation:none;opacity:0}}"
 +"@property --xa{syntax:'<angle>';inherits:false;initial-value:0deg}.xi-k .x-led,.xi-r{position:relative}.xi-k .x-led::before,.xi-k .x-led::after,.xi-r::before,.xi-r::after{content:'';position:absolute;top:0;right:0;bottom:0;left:0;border-radius:inherit;pointer-events:none;background:radial-gradient(circle,var(--ac) 1.1px,transparent 1.7px) 0 0/7px 3px repeat-x,radial-gradient(circle,var(--ac) 1.1px,transparent 1.7px) 0 100%/7px 3px repeat-x,radial-gradient(circle,var(--ac) 1.1px,transparent 1.7px) 0 0/3px 7px repeat-y,radial-gradient(circle,var(--ac) 1.1px,transparent 1.7px) 100% 0/3px 7px repeat-y}.xi-k .x-led::before,.xi-r::before{opacity:.3}.xi-k .x-led.x-l2::after{animation-delay:-1s}.xi-k .x-led.x-l3::after{animation-delay:-2s}.xi-r::after{animation-delay:-1.5s}.xi-k .x-led::after,.xi-r::after{-webkit-mask:conic-gradient(from var(--xa),transparent 0 60%,#000 100%);mask:conic-gradient(from var(--xa),transparent 0 60%,#000 100%);animation:xspin 3s linear infinite;filter:drop-shadow(0 0 2px var(--ac))}@keyframes xspin{to{--xa:360deg}}@media (prefers-reduced-motion:reduce){.xi-k .x-led::after,.xi-r::after{animation:none;opacity:0}}"
 +".xi-r{font-size:.72rem;line-height:1.45;color:var(--mut);background:color-mix(in srgb,var(--tx) 5%,transparent);border-radius:8px;padding:5px 8px;white-space:pre-wrap;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer}"
 +".xi-r.open{display:block}";
 document.head.appendChild(s);
})();
function xInfo(r,k,rb){
 const has=v=>v!==""&&v!=null,
  tile=(t,v,d,c,ti)=>`<div${c?` class="${c}"`:""}${ti?` title="${esc(ti)}"`:""}><span>${t}</span><b>${v}</b>${d==null?"":`<small class="${dcl(d)}">${df(d)}</small>`}</div>`,
  kv=(t,v)=>`<div><span>${t}</span><b>${v}</b></div>`;
 return `<div class="xi"><div class="xi-k">`
  +tile("Order Plan",N(r.plan).toLocaleString(),null,"x-led")
  +(rb?tile("Cuttable 📊",N(rb.tcp).toLocaleString(),rb.pT?rb.tcp-rb.pT:null,"x-led x-l2","ពី Daily Report (Take Cutting Piece) · "+rb.tag):tile("Cuttable",has(r.cut)?N(r.cut).toLocaleString():"–",k.dc,"x-led x-l2"))
  +(rb&&rb.hasS?tile("Sewing 📊",N(rb.sew).toLocaleString(),rb.pS?rb.sew-rb.pS:null,"x-led x-l3","ពី Daily Report (Sewing) · "+rb.tag):tile("Sewing",has(r.sew)?N(r.sew).toLocaleString():"–",k.ds,"x-led x-l3"))
  +`</div><div class="xi-g">`
  +kv("Date",fd(r.date)||"–")+kv("OnLine",fd(r.on)||"–")
  +kv("Daily Output",N(r.daily).toLocaleString())+kv("Prod. days",k.days||"–")
  +`</div>`
  +(r.rem?`<div class="xi-r" title="ចុចដើម្បីបង្ហាញទាំងអស់" onclick="this.classList.toggle('open')">${esc(r.rem)}</div>`:"")
  +`</div>`;
}
/* ទាញពី Take Cutting Piece (TCP) ក្នុង Daily Report (prod_rpt) · បែកចែកពណ៌ បើមាន Sewing */
let rptC=null,rptT=0;
window.rptBust=()=>{rptC=null};
function rptMap(){
 if(rptC&&Date.now()-rptT<800)return rptC;
 const m=new Map(),by=new Map();let a=[];
 try{a=JSON.parse(ls("prod_rpt")||"[]");if(!Array.isArray(a))a=[]}catch(e){a=[]}
 const nz=v=>String(v||"").trim().toLowerCase(),sm=(rp,p,c)=>((rp.proc||{})[p]||[]).reduce((q,e)=>q+(!c||e.c===c?N(e.t):0),0);
 a.forEach(rp=>{
  if(!rp||!rp.proc)return;
  const tcp=sm(rp,"tcp"),sew=sm(rp,"sew"),plan=(rp.col||[]).reduce((q,x)=>q+N(x.planT),0),cs=[...new Set([...(rp.col||[]).map(x=>x.color),...(rp.proc.tcp||[]).map(e=>e.c),...(rp.proc.sew||[]).map(e=>e.c)])];
  const en=p=>((rp.proc||{})[p]||[]).map(e=>({c:e.c,f:String(e.f||"").trim(),l:String(e.l==null?"":e.l),t:N(e.t)})),o={id:rp.id,upd:String(rp.upd||""),tot:rp.tot||{},ent:{tcp:en("tcp"),sew:en("sew"),iron:en("iron")},has:!!(rp.proc.tcp&&rp.proc.tcp.length),tcp,sew,plan,pc:plan?tcp/plan*100:null,cols:cs.map(c=>({c,t:sm(rp,"tcp",c),s:sm(rp,"sew",c)})).filter(x=>x.t||x.s).sort((x,y)=>y.t-x.t||y.s-x.s)};
  const k=nz(rp.contract);(by.get(k)||by.set(k,[]).get(k)).push({sty:nz(rp.style),o});
 });
 rptC=by;rptT=Date.now();return by;
}
/* ផ្គូផ្គង Contract + Style · បើ Style ខុសបន្តិច (ឧ. C8589 ↔ SW8589) ប្រើលេខស្នូលក្នុង Style (≥3 ខ្ទង់) · បើ Contract មានរបាយការណ៍តែមួយ ប្រើវា */
function rptMapGet(){try{const o=JSON.parse(ls("prod_rptmap")||"{}");return o&&typeof o==="object"&&!Array.isArray(o)?o:{}}catch(e){return{}}}
function rptKey(r){const nz=v=>String(v||"").trim().toLowerCase();return nz(r.ut)+"|"+nz(r.style)}
function rptOf(r){
 const by=rptMap(),nz=v=>String(v||"").trim().toLowerCase(),arr=by.get(nz(r.ut))||[],s=nz(r.style),core=v=>(String(v).match(/\d{3,}/)||[""])[0];
 const pid=rptMapGet()[rptKey(r)];
 if(pid){for(const [,v] of by){const h=v.find(a=>a.o.id===pid);if(h)return h.o.has?h.o:null}}
 let x=arr.find(a=>a.sty===s);
 if(!x&&core(s)){const c=arr.filter(a=>core(a.sty)===core(s));if(c.length>=1)x=c[0]}
 if(!x&&arr.length===1)x=arr[0];
 return x&&x.o.has?x.o:null;
}
/* TCP/Sew ក្នុងកាតមួយ = ជួរ «组 Line» ដែលត្រូវនឹង Line របស់កាតនោះ (ឧ. កាត Line 15 → ជួរដែល Line=15) · បើរបាយការណ៍គ្មាន Line នោះ ប្រើសរុបទាំងអស់ */
function rptFor(o,r){
 if(!o)return null;
 const nl=v=>{const s=String(v==null?"":v).trim().toLowerCase(),m=/^(?:line|l|线|组|no\.?|#)?\s*0*(\d+(?:\.\d+)?)\s*(?:线|号|组)?$/.exec(s);return m?String(+m[1]):s},
  ln=nl(r.line),
  eq=l=>{const a=nl(l);return a!==""&&ln!==""&&a===ln},
  all=ls("prod_ui_rscope")==="all",
  mT=o.ent.tcp.filter(e=>eq(e.l)),mS=o.ent.sew.filter(e=>eq(e.l)),mI=(o.ent.iron||[]).filter(e=>eq(e.l)),
  anyF=!all&&(mT.length>0||mS.length>0||mI.length>0),
  T=anyF?mT:o.ent.tcp,S=anyF?mS:o.ent.sew,I=anyF?mI:(o.ent.iron||[]),tf=anyF,sf=anyF,inf=anyF,
  sep=ls("prod_ui_rsep")==="1",kf=e=>sep?e.c+"\u0001"+e.f:e.c,
  agg=a=>{const m=new Map();a.forEach(e=>m.set(kf(e),(m.get(kf(e))||0)+e.t));return m},
  withT=(m,st,fl)=>{if(!fl&&!sep&&o.tot&&o.tot[st])Object.keys(o.tot[st]).forEach(c=>m.set(c,Math.max(N(o.tot[st][c]),m.get(c)||0)));return m},
  pa=(m,a)=>m.length<a.length,tm=withT(agg(T),"tcp",tf&&pa(T,o.ent.tcp)),sm=withT(agg(S),"sew",sf&&pa(S,o.ent.sew)),sum=m=>[...m.values()].reduce((q,v)=>q+v,0),tcp=sum(tm),sew=sum(sm),im=withT(agg(I),"iron",inf&&pa(I,o.ent.iron||[])),iron=sum(im),
  rpl=N(r.plan),pT=tf&&rpl?rpl:o.plan,pS=sf&&rpl?rpl:o.plan,pI=inf&&rpl?rpl:o.plan,
  plan=pT,cs=[...new Set([...tm.keys(),...sm.keys(),...im.keys()])];
 return{...o,grps:rptGrps(o,r),all,tcp,sew,iron,plan,pc:plan?tcp/plan*100:null,pT,pS,pI,pcT:pT?tcp/pT*100:null,pcS:pS?sew/pS*100:null,pcI:pI?iron/pI*100:null,hasS:o.ent.sew.length>0,hasI:(o.ent.iron||[]).length>0,tf,sep,
  tag:anyF?"Line "+(r.line==null?"":r.line):"ទាំងអស់",
  cols:cs.map(k=>{const[c,f]=k.split("\u0001");return{c,f:f||"",t:tm.get(k)||0,s:sm.get(k)||0,i:im.get(k)||0}}).filter(x=>x.t||x.s||x.i).sort((x,y)=>y.t-x.t||y.s-x.s)};
}
/* របារវឌ្ឍនភាពលើកាត: TCP · Sew · Iron ពី Daily Report (តាម Line របស់កាត) · បើគ្មានរបាយការណ៍ប្រើ Cut/Sew ដើម */
function rptBars(o,bar,k,r){
 const ey=(st,v)=>v>0?`<button type="button" class="x-eye" title="មើលថ្ងៃដែលបានធ្វើ" onclick="rptEye('${st}','${encodeURIComponent(o.id||"").replace(/'/g,"%27")}','${encodeURIComponent(o.tf&&!o.all&&r&&r.line!=null?String(r.line):"").replace(/'/g,"%27")}')">👁</button>`:"<span></span>";
 const f=v=>N(v).toLocaleString(),tt=(nm,v,pl,pc)=>nm+" "+f(v)+(pl?" / Plan "+f(pl)+(pc!=null?" ("+pf(pc)+")":""):"");
 let h=bar("TCP",o.pcT!=null?o.pcT:k.pc,tt("Take Cutting Piece",o.tcp,o.pT,o.pcT),f(o.tcp),ey("tcp",o.tcp));
 h+=o.hasS?bar("Sew",o.pcS!=null?o.pcS:0,tt("Sewing",o.sew,o.pS,o.pcS),f(o.sew),ey("sew",o.sew)):bar("Sew",k.ps);
 if(o.hasI)h+=bar("Iron",o.pcI!=null?o.pcI:0,tt("Ironing",o.iron,o.pI,o.pcI),f(o.iron),ey("iron",o.iron));
 return h;
}
/* ក្រុម (Line) ទាំងអស់ដែលធ្វើ Contract នេះ: TCP · Sew · Iron ក្នុងមួយក្រុម (បូកពីជួរក្នុងសន្លឹក) */
function rptNl(v){const s=String(v==null?"":v).trim().toLowerCase(),m=/^(?:line|l|线|组|no\.?|#)?\s*0*(\d+(?:\.\d+)?)\s*(?:线|号|组)?$/.exec(s);return m?String(+m[1]):s}
function rptGrps(o,r){
 const m=new Map(),ln=rptNl(r.line);
 [["tcp",o.ent.tcp],["sew",o.ent.sew],["iron",o.ent.iron||[]]].forEach(([k,a])=>a.forEach(e=>{
  const key=rptNl(e.l);if(key==="")return;
  let g=m.get(key);if(!g){g={k:key,l:/^\d+(\.\d+)?$/.test(key)?key:String(e.l).trim(),tcp:0,sew:0,iron:0};m.set(key,g)}
  g[k]+=e.t;
 }));
 return[...m.values()].sort((a,b)=>a.l.localeCompare(b.l,undefined,{numeric:true})).map(g=>({...g,cur:g.k===ln}));
}
function rptView(){try{localStorage.setItem("prod_ui_rview",ls("prod_ui_rview")==="grp"?"col":"grp")}catch(e){}render()}
function rptCols(o,i){
 if(!o)return"";
 const gm=ls("prod_ui_rview")==="grp";
 if(gm?!(o.grps&&o.grps.length):!o.sew)return"";
 const f=v=>N(v).toLocaleString(),I=o.hasI,vb=`<button type="button" class="x-rlb" title="${gm?"កំពុងបង្ហាញតាមក្រុម (Line) · ចុចដើម្បីបង្ហាញតាមពណ៌":"កំពុងបង្ហាញតាមពណ៌ · ចុចដើម្បីបង្ហាញក្រុមទាំងអស់ក្នុង Contract នេះ"}" onclick="rptView()">${gm?"👥 ក្រុម":"🎨 ពណ៌"}</button>`;
 if(gm){
  const G=o.grps,T=G.reduce((q,g)=>({tcp:q.tcp+g.tcp,sew:q.sew+g.sew,iron:q.iron+g.iron}),{tcp:0,sew:0,iron:0});
  return`<div class="x-col${I?" x3":""}"><div class="xcs" tabindex="0" title="ក្រុមទាំងអស់ដែលធ្វើ Contract នេះ (ពីជួរ 组 Line)"><div class="xc xh"><span>ក្រុម (${G.length}) <button type="button" class="x-rlb" title="ប្តូរ/ភ្ជាប់ Report" onclick="rptLink(${i})">🔗</button> ${vb}</span><b>TCP</b><b>Sew</b>${I?"<b>Iron</b>":""}</div>`
   +G.map(g=>`<div class="xc${g.cur?" xcur":""}"><span>${g.cur?"▶ ":""}Line ${esc(g.l)}</span><b>${f(g.tcp)}</b><b>${f(g.sew)}</b>${I?`<b>${f(g.iron)}</b>`:""}</div>`).join("")
   +`<div class="xc xt"><span>សរុប</span><b>${f(T.tcp)}</b><b>${f(T.sew)}</b>${I?`<b>${f(T.iron)}</b>`:""}</div></div></div>`;
 }
 const L=o.cols;
 return`<div class="x-col${I?" x3":""}"><div class="xcs" tabindex="0" title="ស្រូលមើលពណ៌ទាំងអស់"><div class="xc xh"><span>ពណ៌ (${L.length}) <small title="${o.tf?"TCP/Sew ក្នុង Line នេះតែប៉ុណ្ណោះ (ជួរ 组 Line)":"រកមិនឃើញជួរ Line នេះក្នុងរបាយការណ៍ · បង្ហាញសរុបទាំងអស់"}" style="color:var(--mut);font-weight:400">· ${esc(o.tag)}</small> <button type="button" class="x-rlb" title="ប្តូរ/ភ្ជាប់ Report" onclick="rptLink(${i})">🔗</button> ${vb} <button type="button" class="x-rlb" title="${o.sep?'កំពុងញែកតាមប្លុក (រោងចក្រ) · ចុចដើម្បីបូករួម':'កំពុងបូកពណ៌ដូចគ្នារួម · ចុចដើម្បីញែកតាមប្លុក (រោងចក្រ)'}" onclick="rptSep()">${o.sep?"⛓ ញែក":"∑ រួម"}</button> <button type="button" class="x-rlb" title="${o.all?'កំពុងបង្ហាញសរុបទាំងរបាយការណ៍ (គ្រប់ Line) · ចុចដើម្បីបង្ហាញតែ Line នេះ':'កំពុងបង្ហាញតែ Line នេះ · ចុចដើម្បីបង្ហាញសរុបទាំងរបាយការណ៍ (គ្រប់ Line)'}" onclick="rptScope()">${o.all?"🌐 ទាំងអស់":"📍 Line"}</button></span><b>TCP</b><b>Sew</b>${I?"<b>Iron</b>":""}</div>`
  +L.map(x=>`<div class="xc"><span title="${esc(x.c)}${o.sep&&x.f?" · "+esc(x.f):""}"><span class="x-mq"><i>${esc(x.c)}</i></span>${o.sep&&x.f?`<span class="x-mq" style="font-size:.9em;color:var(--mut)"><i>${esc(x.f)}</i></span>`:""}</span><b>${f(x.t)}</b><b>${f(x.s)}</b>${I?`<b>${f(x.i)}</b>`:""}</div>`).join("")+`</div></div>`;
}
function rptScope(){try{localStorage.setItem("prod_ui_rscope",ls("prod_ui_rscope")==="all"?"line":"all")}catch(e){}render()}
function rptSep(){try{localStorage.setItem("prod_ui_rsep",ls("prod_ui_rsep")==="1"?"0":"1")}catch(e){}render()}
/* អក្សរត់ (marquee) សម្រាប់ឈ្មោះពណ៌វែង: ត្រឹមតែឈ្មោះដែលវែងហួសទំហំទើបរត់ទៅមក · ដាក់ mouse លើ = ផ្អាក */
function rptMq(){
 document.querySelectorAll(".x-mq:not([data-mq])").forEach(el=>{
  const i=el.firstElementChild;if(!i||!el.clientWidth)return;
  el.dataset.mq="1";
  const d=i.scrollWidth-el.clientWidth;
  if(d>2){el.style.setProperty("--md",-d+"px");el.style.setProperty("--mt",Math.max(5,d/22+3)+"s");el.classList.add("run")}
 });
}
(function(){
 if(typeof MutationObserver==="undefined"||!document.body)return;
 let q=0,rz=0;
 new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;rptMq()})}).observe(document.body,{childList:true,subtree:true});
 window.addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{document.querySelectorAll(".x-mq[data-mq]").forEach(e=>{delete e.dataset.mq;e.classList.remove("run")});rptMq()},250)});
 rptMq();
})();
/* ស្លាកប្រភព: លេខ «ជាក់ស្តែង» ពី Daily Report (មានថ្ងៃ Update) បែងចែកពី «ផែនការ» ក្នុងតារាង */
function rptStamp(o){
 const u=o.upd&&/^\d{4}-\d{2}-\d{2}/.test(o.upd)?o.upd.slice(0,10):"";
 let age=null;try{if(u){age=Math.round((new Date(tod()+"T00:00:00")-new Date(u+"T00:00:00"))/864e5)}}catch(e){}
 const old=age!=null&&age>3;
 return`<div class="x-src${old?" old":""}" title="លេខ TCP/Sew/Iron និងប្រអប់ 📊 មកពី Daily Report (ជាក់ស្តែង) · Order Plan/Input មកពីតារាង (ផែនការ)${old?" · របាយការណ៍ចាស់ "+age+" ថ្ងៃ":""}">📊 ជាក់ស្តែង · Daily Report${u?" · Update "+fd(u):""}${old?` <b>⚠ ចាស់ ${age} ថ្ងៃ</b>`:""}</div>`;
}
/* TCP (ជាក់ស្តែង) ធៀប Input (ផែនការ) */
function rptDiff(o,r,i){
 const inq=N(r.inq);if(!o||inq<=0)return"";
 const d=Math.round(o.tcp-inq),f=v=>Math.abs(v).toLocaleString();
 const cls=d===0?"pos":d>0?"warn":"";
 const tx=d===0?"TCP = Input ✓":"TCP "+(d>0?"+":"−")+f(d);
 return`<small class="x-df ${cls}" title="TCP ពី Daily Report ${N(o.tcp).toLocaleString()} ធៀប Input ក្នុងតារាង ${inq.toLocaleString()}${d>0?" · TCP លើស Input ប្រហែលជា Input ក្នុងតារាងចាស់ ឬត្រូវកែ":d<0?" · TCP នៅតិចជាង Input (មិនទាន់យកទៅធ្វើអស់)":""}">${tx}</small>${d!==0&&o.tf&&!o.all&&i!=null?`<button type="button" class="x-ap" onclick="rptApplyInq(${i})" title="ធ្វើបច្ចុប្បន្នភាព Input តាម TCP (មានប្រអប់បញ្ជាក់ · ត្រឡប់វិញបាន)">↻</button>`:""}`;
}
/* ជំហាន ៣: ធ្វើបច្ចុប្បន្នភាព Input QTY តាម TCP (មានប្រអប់បញ្ជាក់ ចាស់ → ថ្មី · ត្រឡប់វិញបាន · ចាក់សោ 🔒 កុំឱ្យ Excel សរសេរលើ) */
async function rptApplyInq(i){
 const r=rows[i];if(!r)return;
 const rb=rptFor(rptOf(r),r);
 if(!rb||!rb.tf||rb.all){uiAlert("ប្រើបានតែពេលកាតបង្ហាញ TCP របស់ Line នេះ (📍 Line) ហើយរបាយការណ៍មានជួរ Line នេះ",{title:"មិនអាចធ្វើបច្ចុប្បន្នភាព"});return}
 const nv=Math.round(rb.tcp),old=N(r.inq),f=v=>N(v).toLocaleString();
 if(nv<=0){uiAlert("TCP ជា 0 មិនអាចដាក់ជា Input បានទេ",{title:"មិនអាចធ្វើបច្ចុប្បន្នភាព"});return}
 if(nv===old){uiAlert("Input ស្មើ TCP រួចហើយ ("+f(nv)+")",{title:"គ្មានអ្វីត្រូវប្តូរ"});return}
 const d=nv-old,lock=!!r.inqManual,sewOver=N(r.sew)>nv,u=rb.upd&&/^\d{4}-\d{2}-\d{2}/.test(rb.upd)?fd(rb.upd.slice(0,10)):"–";
 const html=`<table><tbody><tr><td>ជួរ</td><td><b>Line ${esc(r.line)}</b> · ${esc(r.ut)}${r.style?" · "+esc(r.style):""}</td></tr>`
  +`<tr><td>Input QTY ចាស់</td><td>${f(old)}</td></tr><tr><td>Input QTY ថ្មី (= TCP Line ${esc(r.line)})</td><td><b>${f(nv)}</b></td></tr>`
  +`<tr><td>ផ្លាស់ប្តូរ</td><td><b style="color:${d>0?"var(--warn,#b45309)":"var(--mut,#6b7280)"}">${d>0?"+":"−"}${f(Math.abs(d))}</b></td></tr>`
  +`<tr><td>ប្រភព TCP</td><td>Daily Report · Update ${u}</td></tr></tbody></table>`
  +`<div style="margin-top:8px;line-height:1.6">${lock?"🔒 Input នេះធ្លាប់កែដោយដៃ — នឹងប្តូរតាម TCP ហើយនៅរក្សាសោ។":"🔒 ក្រោយប្តូរ Input នឹងចាក់សោ ដើម្បីកុំឱ្យ Excel (Upload Template) សរសេរលើវិញ។"}<br>↻ ថ្ងៃបញ្ចប់ និងចំនួនថ្ងៃផលិត នឹងគណនាថ្មី។ ត្រឡប់វិញបានដោយប៊ូតុង Undo។`
  +(sewOver?`<br><b style="color:var(--bad,#c62828)">⚠ Sewing ក្នុងតារាង (${f(r.sew)}) លើស Input ថ្មី (${f(nv)})</b>`:"")+`</div>`;
 const ok=await uiConfirm("ធ្វើបច្ចុប្បន្នភាព Input QTY តាម TCP ពី Daily Report?",{title:"Input ← TCP",ok:"ធ្វើបច្ចុប្បន្នភាព",danger:false,html});
 if(!ok)return;
 const r2=rows[i];
 if(!r2||r2.ut!==r.ut||N(r2.line)!==N(r.line)||N(r2.inq)!==old){msg("ជួរបានប្តូរក្នុងពេលនេះ សូមព្យាយាមម្តងទៀត",1);return}
 setPrev();
 const m={...r2,inq:nv,inqManual:true};delete m.fin;delete m.days;rows[i]=m;
 persist();render();msg("Input Line "+r.line+": "+f(old)+" → "+f(nv)+UNDO());
}

function rptLinkBtn(i,st){
 if(st!=="run")return"";
 try{const a=JSON.parse(ls("prod_rpt")||"[]");if(!Array.isArray(a)||!a.length)return""}catch(e){return""}
 return`<button type="button" class="x-rl" onclick="rptLink(${i})">🔗 ភ្ជាប់ Daily Report (ដើម្បីបង្ហាញ TCP តាមពណ៌)</button>`;
}
async function rptLink(i){
 const r=rows[i];if(!r)return;
 let a=[];try{a=JSON.parse(ls("prod_rpt")||"[]");if(!Array.isArray(a))a=[]}catch(e){}
 if(!a.length){msg("មិនទាន់មាន Daily Report · សូម Upload ជាមុន",1);return}
 const nz=v=>String(v||"").trim().toLowerCase(),core=v=>(String(v).match(/\d{3,}/)||[""])[0],s=nz(r.style),m=rptMapGet(),cur=m[rptKey(r)];
 const items=a.filter(x=>x&&x.id).map(x=>{
  const sc=(nz(x.contract)===nz(r.ut)?4:0)+(nz(x.style)===s?3:core(nz(x.style))&&core(nz(x.style))===core(s)?2:0)+(x.po&&r.po&&nz(x.po)===nz(r.po)?2:0);
  return{id:x.id,label:(x.contract||"")+" · "+(x.style||""),sub:"PO "+(x.po||"–")+(x.factory?" · "+x.factory:"")+(x.upd?" · update "+fd(x.upd):""),hint:sc>=3?"★ ត្រូវគ្នា":"",sc}
 }).sort((p,q)=>q.sc-p.sc||p.label.localeCompare(q.label));
 const v=await uiPick("កាតនេះ៖ "+r.ut+" · "+r.style+(r.po?" · PO "+r.po:"")+"\nជ្រើស Daily Report ដែលត្រូវនឹងវា (ប្រើសម្រាប់គ្រប់ Line នៃ Contract/Style នេះ)",items,{title:"ភ្ជាប់ Daily Report",current:cur,none:"ដកការភ្ជាប់"});
 if(v===undefined)return;
 const o=rptMapGet();if(v)o[rptKey(r)]=v;else delete o[rptKey(r)];
 try{localStorage.setItem("prod_rptmap",JSON.stringify(o))}catch(e){msg("រក្សាទុកមិនបាន",1);return}
 rptC=null;render();msg(v?"បានភ្ជាប់ Report":"បានដកការភ្ជាប់");
}
function xCard(i,r,k,lv,st){
 const key=imgOf(r),L=N(r.line),src=key?(imgUrl.get(imgRow(key,L))||imgSlots(key).map(q=>imgUrl.get(q))[0]):"",cl=v=>Math.min(100,Math.max(0,v||0));
 const bar=(t,v,tt,q,ey)=>`<div class="x-bar${q!=null?" q":""}${ey?" e":""}"${tt?` title="${esc(tt)}"`:""}><span>${t}</span><div><i style="width:${cl(v)}%"></i></div><b>${q!=null?q:pf(v)}</b>${ey||""}</div>`,rb=rptFor(rptOf(r),r);
 return `<div class="x-cd${r.tag?" t-"+r.tag:""}"><div class="x-ci"${key?` onclick="imgView(${imgId(key)},${L})"`:""}>${src?`<img src="${src}" alt="">`:"📷"}</div><div class="x-cb"><div class="x-h"><span class="lk" onclick="openOv('line',${i})">Line ${esc(r.line)}</span><span class="pill ${st}">${PL[st]}</span>${r.hl?`<span class="pill run">${r.hl==="new"?"🆕":"✎"}</span>`:""}</div><div class="x-t">${esc(r.style)}</div><div class="x-s">${esc(r.ut)}${r.po?" · PO "+esc(r.po):""}</div>${rb?rptStamp(rb)+rptBars(rb,bar,k,r):bar("Cut",k.pc)+bar("Sew",k.ps)}${rb?rptCols(rb,i):rptLinkBtn(i,st)}${xInfo(r,k,rb)}<div class="x-f"><span class="${lv==2?"neg":lv==1?"warn":""}">${lv==2?"⚠ ":""}${fd(k.fin)||"–"}</span><span title="ផែនការ: លេខ Input ក្នុងតារាង (មិនមែនពី Daily Report)">ផែនការ Input ${N(r.inq).toLocaleString()}${rb?rptDiff(rb,r,i):""}</span></div><div class="x-a"><button type="button" class="x-tg" onclick="tagRow(${i})">${r.tag?`<i class="dot d-${r.tag}" style="margin:0"></i>`:"○"}</button><button type="button" onclick="alHist(${i})" title="ប្រវត្តិចែក Sewing">🧾</button><button type="button" onclick="rptSize(${i})" title="Size ពី Daily Report">📐</button><button type="button" onclick="openF(${i})">✎</button><button type="button" onclick="del(${i})">🗑</button></div></div></div>`;
}
