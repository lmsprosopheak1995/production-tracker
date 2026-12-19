/* ពិនិត្យទិន្នន័យ (checks) · render តារាងចម្បង */
/* ---------- data check ---------- */
function checks(){
 const out=[],seen={};
 rows.forEach((r,i)=>{
  const L="Line "+r.line+" · "+r.ut+" · "+(r.style||""),k=calc(r),st=stat(r),add=m=>out.push({i,l:L,m});
  const ec=effC(r);if(ec.cut!==""&&ec.cut!=null&&N(ec.sew)>N(ec.cut))add("Sewing ("+N(ec.sew).toLocaleString()+") ច្រើនជាង TCP ("+N(ec.cut).toLocaleString()+")");
  if(N(r.inq)>0&&N(r.sew)>N(r.inq))add("Sewing ច្រើនជាង Input QTY");
  if(N(r.plan)>0&&N(r.inq)>N(r.plan))add("Input QTY ច្រើនជាង Order Plan");
  if(st!=="end"&&!r.on)add("គ្មាន OnLine date");
  if(st!=="end"&&!k.fin)add("គ្មាន Finish date (គណនាមិនបាន)");
  if(st!=="end"&&N(r.daily)<=0)add("Daily Output ជា 0 ឬទទេ");
  if(st==="run"&&r.on&&dayN(r.on)>0)add("កំពុងផលិត តែ OnLine date មិនទាន់ដល់ ("+fd(r.on)+")");
  if(st==="oth"&&N(r.sew)>0)add("រង់ចាំផលិត តែមាន Sewing រួចហើយ");
  (seen[[r.line,r.ut,r.style].join("|")]=seen[[r.line,r.ut,r.style].join("|")]||[]).push(i);
 });
 Object.values(seen).filter(a=>a.length>1).forEach(a=>a.forEach(i=>out.push({i,l:"Line "+rows[i].line+" · "+rows[i].ut+" · "+(rows[i].style||""),m:"ស្ទួន (Line + Contract + Style ដូចគ្នា "+a.length+" ជួរ)"})));
 return out;
}
function openCk(){
 const by=new Map();checks().forEach(x=>{if(!by.has(x.i))by.set(x.i,{l:x.l,m:[]});by.get(x.i).m.push(x.m)});
 $("ckb").innerHTML=[...by].map(([i,v])=>`<div style="margin:6px 0"><span class="lk" onclick="ck.close();openF(${i})">${esc(v.l)}</span>${v.m.map(m=>`<div style="padding-left:14px;color:var(--mut);font-size:.82rem">• ${esc(m)}</div>`).join("")}</div>`).join("")||'<div style="color:var(--ok)">✓ មិនមានបញ្ហា</div>';
 ck.showModal();
}
function setSt(i,v){if(v)rows[i].st=v;else delete rows[i].st;persist();render()}
async function clrHl(){if(!await uiConfirm("លុបសញ្ញា update ទាំងអស់? (ប្រវត្តិ Upload នៅតែរក្សាទុក)"))return;rows.forEach(r=>{delete r.hl;delete r.hlf;delete r.hlc});persist();render()}
function fitWrap(){
 document.querySelectorAll("#wrap,#dw>.wrap").forEach(w=>{
  if(!w.offsetParent)return;
  const t=w.getBoundingClientRect().top+scrollY;
  w.style.maxHeight=Math.max(240,innerHeight-t-14)+"px";
 });
}
function render(){_kc=new Map();_sc=new Map();try{render0()}finally{_kc=null;_sc=null}}
function render0(){
 requestAnimationFrame(fitWrap);
 const q=$("q").value.toLowerCase(),fl=$("fl").value,fm=$("fm").value,cn={run:0,oth:0,end:0};
 try{localStorage.setItem("prod_ui",JSON.stringify({tab,sc,sd,q:$("q").value,fl,fm}))}catch(e){}
 rows.forEach(r=>{cn[stat(r)]++});
 cn.mon=monData(q,fl,fm).alerts;
 $("hr").innerHTML=HD.map((h,c)=>`<th class="sr" title="${c===10?"TCP":c===13?"Sewing":""}" onclick="setSort(${c})">${c===0?'<input type="checkbox" id="selAll" onclick="event.stopPropagation();selAll(this.checked)"> ':""}${h}${c===sc?(sd>0?" ▲":" ▼"):""}</th>`).join("")+"<th></th>";
 $("tabs").innerHTML=[["run","កំពុងផលិត"],["oth","រង់ចាំផលិត"],["end","បញ្ចប់"],["mon","តាមដាន Line"],["day","📋 កត់ត្រាប្រចាំថ្ងៃ"]].map(o=>`<button class="tab${o[0]===tab?" on":""}" onclick="setTab('${o[0]}')">${o[1]}${cn[o[0]]!=null?" ("+cn[o[0]]+")":""}</button>`).join("");
 renderSidebar(cn);
 let nl=0,ns=0;rows.forEach(r=>{const v=lateLv(r);if(v===2)nl++;else if(v===1)ns++});
 if(!nl)onlyLate=false;
 let alh=(nl||ns)?`⚠ ហួសកាលកំណត់៖ <b style="color:var(--bad)">${nl}</b> ជួរ · ជិតដល់ក្នុង 3 ថ្ងៃ៖ <b style="color:var(--warn)">${ns}</b> ជួរ`+(nl?`<button onclick="onlyLate=!onlyLate;render()">${onlyLate?"បង្ហាញទាំងអស់":"មើលតែជួរយឺត"}</button>`:""):"";
 const cks=checks();
 if(cks.length)alh+=(alh?"<i class=\"asep\"></i>":"")+`🔎 ទិន្នន័យចម្លែក៖ <b style="color:var(--warn)">${cks.length}</b><button onclick="openCk()">មើល</button>`;
 const lbk=+ls("prod_lastbk")||0,snz=+ls("prod_bk_snooze")||0,bkd=lbk?Math.floor((Date.now()-lbk)/864e5):null;
 if(rows.length&&(lbk===0||bkd>=7)&&Date.now()>snz)alh+=(alh?"<i class=\"asep\"></i>":"")+`💾 ${lbk?"មិនបាន Backup "+bkd+" ថ្ងៃ":"មិនទាន់ធ្លាប់ Backup"}<button onclick="backup()">Backup ឥឡូវ</button><button onclick="snoozeBk()">ក្រោយ</button>`;
 const hn=rows.filter(r=>r.hl==="new").length,hc=rows.filter(r=>r.hl==="chg").length;
 if(hn||hc||hist.length)alh+=(alh?"<i class=\"asep\"></i>":"")+(hn||hc?`✨ សញ្ញា update៖ ថ្មី <b style="color:var(--ok)">${hn}</b> · ប្តូរ <b style="color:var(--warn)">${hc}</b>`:"")+`<button onclick="openChg()">មើលការប្តូរ</button>`+(hn||hc?`<button onclick="clrHl()">លុបសញ្ញា</button>`:"");
 const oldEnd=rows.filter(r=>stat(r)==="end"&&rowMonth(r)&&rowMonth(r)<tod().slice(0,7)).length;
 if(oldEnd)alh+=(alh?"<i class=\"asep\"></i>":"")+`📦 ជួរបញ្ចប់ពីខែមុន <b>${oldEnd}</b><button onclick="openArch()">Archive</button>`;
 $("al").innerHTML=alh;
 const lines=[...new Set(rows.map(r=>String(r.line)))].sort((a,b)=>a-b);
 $("fl").innerHTML='<option value="">Line ទាំងអស់</option>'+lines.map(l=>`<option ${l==fl?"selected":""}>${esc(l)}</option>`).join("");
 const mons=[...new Set(rows.map(r=>rowMonth(r)||"-"))].sort().reverse();
 $("fm").innerHTML='<option value="">ខែទាំងអស់</option>'+mons.map(m=>`<option value="${m}"${m===fm?" selected":""}>${monLbl(m)}</option>`).join("");
 const isM=tab==="mon",isD=tab==="day",isX=tab==="gnt"||tab==="dsh";
 const oth=isM||isD||isX;$("wrap").style.display=oth||cardV?"none":"";$("dw").style.display=oth?"":"none";$("sm").style.display=oth?"none":"";$("xc").style.display=!oth&&cardV?"":"none";$("qf").style.display=oth?"none":"";
 
 if(isD){renderDaily();renderBulk();return}
 if(isM){renderMon(q,fl,fm);renderBulk();return}
 if(isX){if(tab==="gnt")xGantt(q,fl,fm);else xDash();renderBulk();return}
 let t=[0,0,0,0],h="",c=0,xh="";visIdx=[];
 sorted().forEach(i=>{const r=rows[i];
  if(fl&&r.line!=fl)return;
  if(!mOk(r,fm))return;
  if(!hit(r,q))return;
  const st=stat(r);if(st!==tab)return;

  const k=calc(r),lv=lateLv(r,k);if(onlyLate&&lv<2)return;if(!xOk(r,lv))return;c++;visIdx.push(i);t[0]+=N(r.plan);t[1]+=N(r.inq);const e=effC(r);t[2]+=N(e.cut);t[3]+=N(e.sew);if(cardV)xh+=xCard(i,r,k,lv,st);
  if(!cardV)h+=`<tr class="${st}${r.hl?" hl-"+r.hl:""}"${r.hlf?` title="${esc("ប្តូរ: "+r.hlf)}"`:""}><td style="white-space:nowrap"><input type="checkbox" class="sel" ${sel.has(i)?"checked":""} onclick="togSel(${i},this.checked)"> <span class="lk" onclick="openOv('line',${i})">${esc(r.line)}</span>${r.tag?`<i class="dot d-${r.tag}"></i>`:""}</td><td>${fd(r.date)}</td><td><span class="lk" onclick="rptSize(${i})" title="មើល Size ពី Excel Daily Report">${esc(r.ut)}</span>${r.sz?' <small title="មាន Size រក្សាទុក">📐</small>':""}</td><td class="im">${imgThumb(imgOf(r),r.line)}</td><td class="st"><span class="lk" onclick="openOv('style',${i})">${esc(r.style)}</span></td><td class="po"><span class="pos" title="${esc(r.po)}">${esc(r.po)}</span></td><td>${cw(r,"plan",N(r.plan))}</td><td>${cw(r,"inq",N(r.inq))}</td><td${e.rb?` title="ពី Daily Report (TCP · ${esc(e.rb.tag)})"`:""}>${e.rb?N(e.cut).toLocaleString()+' <small>📊</small>':esc(r.cut)}</td><td class="pc ${pcc(k.pc)}" style="--p:${Math.min(100,Math.max(0,k.pc||0))}">${pf(k.pc)}</td><td class="${dcl(k.dc)}">${df(k.dc)}</td><td${e.rb&&e.rb.hasS?` title="ពី Daily Report (Sewing · ${esc(e.rb.tag)})"`:""}>${e.rb&&e.rb.hasS?N(e.sew).toLocaleString()+' <small>📊</small>':esc(r.sew)}</td><td class="pc ${pcc(k.ps)}" style="--p:${Math.min(100,Math.max(0,k.ps||0))}">${pf(k.ps)}</td><td class="${dcl(k.ds)}">${df(k.ds)}</td><td>${cw(r,"daily",N(r.daily))}</td><td>${cw(r,"days",k.days)}</td><td>${cw(r,"on",fd(r.on))}</td><td class="${lv==2?"neg":lv==1?"warn":""}" title="${lv==2?"ហួសកាលកំណត់":lv==1?"ជិតដល់កាលកំណត់":""}">${lv==2?"⚠ ":""}${cw(r,"fin",fd(k.fin))}</td><td><select class="pill ${st}" onchange="setSt(${i},this.value)">${["run","oth","end"].map(v=>`<option value="${v}"${v===st?" selected":""}>${PL[v]}</option>`).join("")}<option value="">↺ ស្វ័យប្រវត្តិ</option></select></td><td class="rm" title="${esc(r.rem)}">${cw(r,"rem",esc(r.rem))}</td><td style="white-space:nowrap">${updCell(r)}</td><td style="white-space:nowrap"><button type="button" class="x-tg" onclick="tagRow(${i})" title="ពណ៌ចំណាំ">${r.tag?`<i class="dot d-${r.tag}" style="margin:0"></i>`:"○"}</button> <button type="button" onclick="alHist(${i})" title="ប្រវត្តិចែក Sewing">🧾</button> <button onclick="openF(${i})" title="កែ">✎</button> <button onclick="del(${i})">🗑</button></td></tr>`;
 });
 $("tb").innerHTML=h||`<tr class="empty"><td colspan="22">${xEmpty()}</td></tr>`;
 $("xc").innerHTML=xh||`<div class="x-empty">${xEmpty()}</div>`;xFilters();
 $("s1").textContent=c;[2,3,4,5].forEach((n,j)=>$("s"+n).textContent=t[j].toLocaleString());
 renderBulk();
}
