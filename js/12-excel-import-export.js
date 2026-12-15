/* Upload Template · ប្រៀបធៀប · Export Excel */
const H={"\u7ec4\u522b":"line","\u5408\u540c\u53f7":"ut","\u6b3e\u53f7":"style","\u8ba2\u5355\u6570":"plan","\u6392\u5355\u6570/\u4ef6":"inq","\u7ec4\u65e5\u4ea7\u91cf":"daily","\u751f\u4ea7\u5929\u6570":"days","\u8ba1\u5212\u4e0a\u7ebf\u65e5\u671f":"on","\u8ba1\u5212\u4e0b\u7ebf\u65e5\u671f":"fin","\u5907\u6ce8":"rem","PO":"po","po":"po","PO#":"po","PO\u53f7":"po","PO\u53f7\u7801":"po","\u5ba2\u6237PO":"po","\u5ba2\u6237\u8ba2\u5355\u53f7":"po"};
const iso=v=>{
 if(typeof v==="number")return v>20000?new Date(Math.floor(v-25569)*864e5).toISOString().slice(0,10):"";
 const t=String(v==null?"":v).trim(),z=x=>String(x).padStart(2,"0"),ok=(y,m,d)=>m>=1&&m<=12&&d>=1&&d<=31&&y>=2000&&y<=2100;
 let m=/^(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})(?!\d)/.exec(t);if(m&&ok(+m[1],+m[2],+m[3]))return m[1]+"-"+z(m[2])+"-"+z(m[3]);
 m=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})(?!\d)/.exec(t);if(m&&ok(+m[3],+m[2],+m[1]))return m[3]+"-"+z(m[2])+"-"+z(m[1]);
 return"";
};
/* Line: «6» · «6组» · «Line 6» · «6线» */
const lineOf=v=>{if(typeof v==="number")return v;const m=/^\s*(?:line)?\s*(\d+)\s*(?:组|线|線)?\s*$/i.exec(String(v==null?"":v));return m?+m[1]:null};
const cl=s=>String(s).replace(/\s/g,"");
function keys(a){const s={};return a.map(r=>{const k=[r.line,r.ut,r.style].join("|");s[k]=(s[k]||0)+1;return k+"|"+s[k]})}
let msgT,rdT;
function msg(t,bad){const m=$("msg");m.style.color=bad?"var(--bad)":"var(--ok)";m.textContent=t;clearTimeout(msgT);msgT=setTimeout(()=>{m.textContent=""},bad?9000:6000)}
function rdb(){clearTimeout(rdT);rdT=setTimeout(render,160)}
/* លេខដែលមានឯកតាតាមក្រោយ ឧ. «2600套» · «2,600 件» · «2600pcs» → យកលេខខាងមុខ (ពីមុនអានជា 0) */
const numOf=v=>{if(typeof v==="number")return v;const m=String(v==null?"":v).replace(/[,\s]/g,"").match(/-?\d+(\.\d+)?/);return m?+m[0]:0};
function parse(wb){
 for(const n of wb.SheetNames){
  const a=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:""});
  const hi=a.findIndex(r=>r.some(c=>cl(c)==="\u7ec4\u522b")&&r.some(c=>cl(c)==="\u5408\u540c\u53f7"));
  if(hi<0)continue;
  const col={};a[hi].forEach((c,i)=>{const k=H[cl(c)]||(/^PO/i.test(cl(c))?"po":null);if(k&&!(k in col))col[k]=i});
  let day="";
  for(const r of a.slice(0,hi)){const i=r.findIndex(c=>String(c).includes("\u6392\u5355\u65e5\u671f"));if(i>=0){const dd0=iso(r.slice(i+1).find(c=>typeof c==="number"));if(dd0)day=dd0}}
  day=day||tod();
  const out=[];
  for(const r of a.slice(hi+1)){
   const g=k=>r[col[k]];
   const ut=String(g("ut")||"").trim();
   const ln=lineOf(g("line"));if(ln==null||!ut)continue;
   out.push({line:ln,date:day,ut,style:String(g("style")||"").trim(),...(poOf(g("po"))?{po:poOf(g("po"))}:{}),plan:numOf(g("plan")),inq:numOf(g("inq")),daily:Math.round(numOf(g("daily"))),days:Math.round(numOf(g("days"))),on:iso(g("on")),fin:iso(g("fin")),rem:String(g("rem")||"").replace(/\s+/g," ").trim()});
  }
  return{sheet:n,day,rows:out};
 }
 return null;
}
function reportData(){
 const H=["Line","Date","UT/Contract No","Style","PO","Order Plan","Input QTY","TCP","% TCP","TCP +/-","Sewing","% Sewing","Sewing +/-","Daily Output","Production days","OnLine date","Finish date","Alert","Status","Remark"];
 const ST={run:"Running",oth:"Waiting",end:"Finished"},o={run:[],oth:[],end:[],H};
 const v=x=>x==null||x===""?"":x,p=x=>x==null?"":+x.toFixed(1);
 rows.forEach(r=>{
  const k=calc(r),st=stat(r),lv=lateLv(r,k);
  o[st].push([r.line,fd(r.date),r.ut,r.style,r.po||"",N(r.plan),N(r.inq),v(effC(r).cut),p(k.pc),v(k.dc),v(effC(r).sew),p(k.ps),v(k.ds),N(r.daily),k.days,fd(r.on),fd(k.fin),lv==2?"LATE":lv==1?"SOON":"",ST[st],r.rem||""]);

 });

 return o;
}
function xlsx(){
 if(typeof XLSX==="undefined"){msg("មិនអាចបង្កើត Excel បានទេ (library មិនទាន់ផ្ទុក ត្រូវការអ៊ីនធឺណិត)",1);return}
 const d=reportData(),wb=XLSX.utils.book_new();
 [["Running",d.run],["Waiting",d.oth],["Finished",d.end]].forEach(([n,a])=>{
  const ws=XLSX.utils.aoa_to_sheet([d.H,...a]);ws["!cols"]=d.H.map((h,i)=>({wch:i===2||i===19?20:12}));
  XLSX.utils.book_append_sheet(wb,ws,n);
 });

 {const dd2=Object.keys(daily).sort().reverse(),a2=[];
  dd2.forEach(dt=>Object.keys(daily[dt]).sort((x,y)=>x-y).forEach(l=>{const e=daily[dt][l];a2.push([fd(dt),+l,e.i??"",e.s??"",(e.s||0)-(e.i||0)])}));
  if(a2.length){const w2=XLSX.utils.aoa_to_sheet([["Date","Line","ចំនួន IE","ចំនួន ដេរ","Balance"],...a2]);w2["!cols"]=[12,8,12,12,12].map(w=>({wch:w}));XLSX.utils.book_append_sheet(wb,w2,"Daily")}}
 XLSX.writeFile(wb,"production-report-"+tod()+".xlsx");msg("បានទាញយក Excel");
}
let pend=null;
function mergeRow(o,r){
 /* Upload Template = ប្រភពផ្លូវការ: គ្រប់ជួរក្នុង Template ជំនួសលេខក្នុងតារាង (រួមទាំង Input និង Remark ដែលកែដោយដៃ) */
 const m={...o,...r};
 delete m.inqManual;delete m.remManual;
 return m;
}
const poOf=v=>String(v==null?"":v).split(/\r?\n/).map(s=>s.trim()).filter(Boolean).join(", ");
const FL=[["line","Line"],["po","PO"],["plan","Order Plan"],["inq","Input QTY"],["daily","Daily Output"],["days","Prod. days"],["on","OnLine date"],["fin","Finish date"],["rem","Remark"]];
const fv=(k,v)=>k==="on"||k==="fin"?(fd(v)||"–"):k==="rem"||k==="po"?(String(v||"")||"–"):N(v).toLocaleString();
const lst=(a,f,col)=>a.slice(0,50).map(x=>"<div style='padding-left:14px;color:"+col+"'>"+esc(f(x))+"</div>").join("")+(a.length>50?"<div style='padding-left:14px;color:var(--mut)'>... +"+(a.length-50)+"</div>":"");
function plan(p){
 const ek=keys(rows),nk=keys(p.rows),em=new Map(ek.map((k,i)=>[k,i])),ns=new Set(nk),upd=[],add=[],gone=[];
 const add0=[];p.rows.forEach((r,i)=>em.has(nk[i])?upd.push(i):add0.push(i));
 /* ជួរដែលផ្លាស់ទី Line ក្នុង Template ថ្មី (Contract+Style+Order Plan+Input ដូចគ្នា តែ Line ថ្មី) → ប្តូរ Line ជួរចាស់ ជំនួសការបង្កើតថ្មី + ជួរចាស់ស្ទួន */
 const fullK=new Set(keys((typeof pendFull!=="undefined"&&pendFull?pendFull:p).rows)),stale=[];
 ek.forEach((k,j)=>{if(!fullK.has(k))stale.push(j)});
 const nsty=s=>String(s||"").replace(/\s+/g,"").toLowerCase(),nut=s=>String(s||"").trim().toLowerCase(),
  utEq=(a,b)=>{a=nut(a);b=nut(b);return !!a&&!!b&&(a===b||a.startsWith(b)||b.startsWith(a))},
  mov=[],usedS=new Set();
 add0.forEach(i=>{
  const r=p.rows[i];
  const c=stale.filter(j=>{const o=rows[j];return !usedS.has(j)&&nsty(o.style)===nsty(r.style)&&utEq(o.ut,r.ut)&&N(o.line)!==N(r.line)&&N(o.plan)===N(r.plan)&&N(o.inq)===N(r.inq)});
  if(!c.length){add.push(i);return}
  usedS.add(c[0]);mov.push({i,j:c[0]});
 });
 /* ជួរចាស់ដែលមានជួរដូចគ្នាស្រាប់នៅ Line ថ្មី (កើតពីការនាំចូលមុន ដែលបង្កើតថ្មី ហើយទុកជួរចាស់) → ជួរស្ទួន នឹងលុប */
 const allP=(typeof pendFull!=="undefined"&&pendFull?pendFull:p).rows,allNk=keys(allP),sd=[],sdS=new Set();
 stale.forEach(j=>{
  if(usedS.has(j))return;const o=rows[j];
  const t=allP.findIndex((r,ti)=>{const jj=em.get(allNk[ti]);return jj!=null&&jj!==j&&(!p.sel||p.sel.has(N(r.line)))&&nsty(o.style)===nsty(r.style)&&utEq(o.ut,r.ut)&&N(o.line)!==N(r.line)&&N(o.plan)===N(r.plan)&&N(o.inq)===N(r.inq)});
  if(t>=0){sd.push({j,t});sdS.add(j)}
 });
 ek.forEach((k,i)=>{if(!ns.has(k)&&!usedS.has(i)&&!sdS.has(i)&&(!p.sel||p.sel.has(N(rows[i].line))))gone.push(rows[i])});
 const dup=add.filter(i=>{const r=p.rows[i];return gone.some(o=>o.ut===r.ut&&(o.style===r.style||o.line==r.line))});
 const kept=upd.filter(i=>{const o=rows[em.get(nk[i])];return o.remManual&&String(o.rem||"")!==String(p.rows[i].rem||"")}).length;
 const held=upd.filter(i=>{const o=rows[em.get(nk[i])];return o.inqManual&&N(o.inq)!==N(p.rows[i].inq)}).map(i=>({o:rows[em.get(nk[i])],b:p.rows[i].inq}));
 const chg=[];let same=0;
 upd.forEach(i=>{
  const o=rows[em.get(nk[i])],r=p.rows[i],d=[];
  FL.forEach(([k,n])=>{
   if(k==="po"&&!("po" in r))return;
   const a=o[k],b=r[k],df=(k==="on"||k==="fin"||k==="rem"||k==="po")?String(a||"")!==String(b||""):N(a)!==N(b);
   if(df)d.push([k,n,a,b]);
  });
  d.length?chg.push({i,d}):same++;
 });
 mov.forEach(m=>{const o=rows[m.j],r=p.rows[m.i],d=[];FL.forEach(([k,n])=>{if(k==="po"&&!("po" in r))return;const a=o[k],b=r[k],df=(k==="on"||k==="fin"||k==="rem"||k==="po")?String(a||"")!==String(b||""):N(a)!==N(b);if(df)d.push([k,n,a,b])});m.d=d});
 return{upd,add,gone,dup,kept,held,chg,same,em,nk,mov,sd};
}
const allPv=p=>(typeof pendFull!=="undefined"&&pendFull?pendFull:p).rows;
const lbl=r=>"Line "+r.line+" · "+r.ut+" · "+(r.style||"");
const ex=(a,f)=>a.slice(0,5).map(x=>"<div style='color:var(--mut);padding-left:14px'>"+esc(f(x))+"</div>").join("")+(a.length>5?"<div style='color:var(--mut);padding-left:14px'>... +"+(a.length-5)+"</div>":"");
function showPv(p0){pendFull=p0;pvSel=new Set(p0.rows.map(r=>N(r.line)));pvRender();pv.showModal()}
function pvRender(){
 const p0=pendFull,tot=new Set(p0.rows.map(r=>N(r.line))),p={...p0,rows:p0.rows.filter(r=>pvSel.has(N(r.line))),sel:pvSel.size<tot.size?pvSel:null};
 const pl=plan(p);let h="<b>ត្រួតពិនិត្យមុននាំចូល</b> · ថ្ងៃ "+fd(p.day)+" <small style=\"color:var(--mut)\">· ក្បួនថ្មី v3: Template ជំនួសគ្រប់យ៉ាង · រកជួរផ្លាស់ទី Line · លុបជួរស្ទួនចាស់</small><br>";
 h+="➕ ថ្មី៖ <b>"+pl.add.length+"</b> ជួរ<br>"+lst(pl.add.map(i=>p.rows[i]),lbl,"var(--ok)")+(pl.add.length?"<br>":"");
 h+="🔄 Update៖ <b>"+pl.upd.length+"</b> ជួរ · មានការផ្លាស់ប្តូរ <b>"+pl.chg.length+"</b> · មិនប្តូរ "+pl.same+" (ផ្អែកតាម Template ទាំងអស់ · TCP, Sewing ក្នុងតារាងមិនមានក្នុង Template)<br>";
 h+=pl.chg.slice(0,40).map(c=>"<div style='padding-left:14px;margin:4px 0;line-height:1.5'>"+esc(lbl(p.rows[c.i]))+c.d.map(x=>"<div style='padding-left:14px;color:var(--mut);font-size:.82rem'>"+x[1]+"៖ "+esc(fv(x[0],x[2]))+" → <b style='color:var(--tx)'>"+esc(fv(x[0],x[3]))+"</b></div>").join("")+"</div>").join("")+(pl.chg.length>40?"<div style='padding-left:14px;color:var(--mut)'>... +"+(pl.chg.length-40)+"</div>":"")+(pl.chg.length?"<br>":"");
 if(pl.kept)h+="🔓 Remark ដែលកែដោយដៃ ត្រូវជំនួសតាម Template៖ <b>"+pl.kept+"</b> ជួរ<br>";
 if(pl.held.length)h+="🔓 Input QTY ដែលកែដោយដៃ ត្រូវជំនួសតាម Template៖ <b>"+pl.held.length+"</b> ជួរ"+ex(pl.held,x=>lbl(x.o)+" — ដៃ "+N(x.o.inq).toLocaleString()+" → Excel "+N(x.b).toLocaleString())+"<br>";
 if(pl.sd.length)h+="🗑 ជួរចាស់ស្ទួន (បានមានជួរដូចគ្នានៅ Line ថ្មីក្នុង Template ហើយ) នឹងលុប៖ <b>"+pl.sd.length+"</b> ជួរ"+ex(pl.sd,x=>"Line "+rows[x.j].line+" → "+allPv(p)[x.t].line+" · "+rows[x.j].ut+" · "+(rows[x.j].style||""))+"<br>";
 if(pl.mov.length)h+="🔀 ប្តូរ Line ជួរចាស់ (Contract+Style+Plan+Input ដូចគ្នា តែ Line ថ្មី ក្នុង Template)៖ <b>"+pl.mov.length+"</b> ជួរ"+ex(pl.mov,m=>"Line "+rows[m.j].line+" → "+p.rows[m.i].line+" · "+p.rows[m.i].ut+" · "+(p.rows[m.i].style||""))+"<br>";
 if(pl.gone.length)h+="📌 មិនមានក្នុង file ថ្មី តែរក្សាទុក៖ <b>"+pl.gone.length+"</b> ជួរ"+ex(pl.gone,lbl)+"<br>";
 if(pl.dup.length)h+="<span style='color:var(--warn)'>⚠ អាចស្ទួន៖ <b>"+pl.dup.length+"</b> ជួរ (Line ឬ Style ប្រែក្នុង Excel ជួរចាស់នៅដដែល)</span>"+ex(pl.dup,i=>lbl(p.rows[i]))+"<br>";
 $("pvb").innerHTML=pvChooser(p0)+h;pend=p;
}
function applyImp(){
 const p=pend;if(!p)return;if(!p.rows.length){msg("មិនបានជ្រើស Line ទេ",1);return}const pl=plan(p),old=rows;
 setPrev();
 snapHist();
 pl.add.forEach(i=>p.rows[i].hl="new");
 pl.chg.forEach(c=>{
  const r=p.rows[c.i],o=old[pl.em.get(pl.nk[c.i])],pv0=(o.hlc||[]).map(x=>x.slice());
  c.d.forEach(x=>{const e=pv0.find(y=>y[0]===x[0]);if(e)e[2]=x[3];else pv0.push([x[0],x[2],x[3]])});
  const mc=pv0.filter(x=>fv(x[0],x[1])!==fv(x[0],x[2]));
  r.hl=o.hl==="new"?"new":(mc.length?"chg":undefined);
  r.hlc=mc.length?mc:undefined;
  r.hlf=mc.length?mc.map(x=>(FL.find(f=>f[0]===x[0])||[0,x[0]])[1]).join(", "):undefined;
 });
 pl.mov.forEach(m=>{
  const r=p.rows[m.i],o=old[m.j],pv0=(o.hlc||[]).map(x=>x.slice());
  m.d.forEach(x=>{const e=pv0.find(y=>y[0]===x[0]);if(e)e[2]=x[3];else pv0.push([x[0],x[2],x[3]])});
  const mc=pv0.filter(x=>fv(x[0],x[1])!==fv(x[0],x[2]));
  r.hl=o.hl==="new"?"new":(mc.length?"chg":undefined);
  r.hlc=mc.length?mc:undefined;
  r.hlf=mc.length?mc.map(x=>(FL.find(f=>f[0]===x[0])||[0,x[0]])[1]).join(", "):undefined;
 });
 const hs={t:new Date().toLocaleString("en-GB"),nw:pl.add.map(i=>lbl(p.rows[i])),ch:pl.chg.map(c=>({l:lbl(p.rows[c.i]),d:c.d.map(x=>[x[0],x[2],x[3]])})).concat(pl.mov.map(m=>({l:"ប្តូរ Line · "+lbl(p.rows[m.i]),d:m.d.map(x=>[x[0],x[2],x[3]])})))};
 pl.sd.forEach(x=>hs.ch.push({l:"លុបជួរស្ទួនចាស់ · "+lbl(old[x.j]),d:[]}));
 if(hs.nw.length||hs.ch.length){hist.unshift(hs);hist=hist.slice(0,30);saveHist()}
 pl.upd.forEach(i=>{const j=pl.em.get(pl.nk[i]);rows[j]=mergeRow(rows[j],p.rows[i])});
 pl.mov.forEach(m=>{rows[m.j]=mergeRow(rows[m.j],p.rows[m.i])});
 pl.sd.map(x=>x.j).sort((a,b)=>b-a).forEach(j=>rows.splice(j,1));
 pl.add.forEach(i=>rows.push(p.rows[i]));
 try{localStorage.setItem("prod_upl","Upload: "+new Date().toLocaleString("en-GB"))}catch(e){}
 sel.clear();persist();render();pv.close();pend=null;
 msg("ថ្ងៃ "+fd(p.day)+" · ថ្មី "+pl.add.length+" · Update "+pl.upd.length+(pl.mov.length?" · ប្តូរ Line "+pl.mov.length:"")+(pl.sd.length?" · លុបស្ទួន "+pl.sd.length:"")+(pl.held.length?" · 🔓 ជំនួស Input ដៃ "+pl.held.length:""));
}
function imp(f){
 if(!f)return;
 if(typeof XLSX==="undefined"){msg("មិនអាចអាន Excel បានទេ (library មិនទាន់ផ្ទុក ត្រូវការអ៊ីនធឺណិត)",1);$("fi").value="";return}
 const rd=new FileReader();
 rd.onload=e=>{
  try{
   const p=parse(XLSX.read(e.target.result,{type:"array"}));
   if(!p||!p.rows.length){msg("រកមិនឃើញតារាងរៀបចំផែនការ (Line / Contract No) ក្នុង file នេះទេ",1);return}
   showPv(p);
  }catch(err){msg("អានឯកសារមិនបាន: "+err.message,1)}finally{$("fi").value=""}
 };
 rd.readAsArrayBuffer(f);
}
