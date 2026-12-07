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
function xInfo(r,k){
 const has=v=>v!==""&&v!=null,it=(t,v,c)=>`<div class="x-ii${c?" "+c:""}"><span>${t}</span><b>${v}</b></div>`,
  dd=(v,c)=>v==null?"":` <small class="${c}">(${df(v)})</small>`;
 return `<div class="x-i">`
  +it("Date",fd(r.date)||"–")
  +it("Order Plan",cw(r,"plan",N(r.plan).toLocaleString()))
  +it("Cuttable",(has(r.cut)?N(r.cut).toLocaleString():"–")+dd(k.dc,dcl(k.dc)))
  +it("Sewing",(has(r.sew)?N(r.sew).toLocaleString():"–")+dd(k.ds,dcl(k.ds)))
  +it("Daily Output",cw(r,"daily",N(r.daily).toLocaleString()))
  +it("Prod. days",cw(r,"days",k.days||"–"))
  +it("OnLine",cw(r,"on",fd(r.on)||"–"))
  +it("Finish",cw(r,"fin",fd(k.fin)||"–"))
  +(r.rem?`<div class="x-ir"><span>Remark</span>${cw(r,"rem",esc(r.rem))}</div>`:"")
  +`</div>`;
}
function xCard(i,r,k,lv,st){
 const key=imgKey(r.style),L=N(r.line),src=key?(imgUrl.get(imgRow(key,L))||imgSlots(key).map(q=>imgUrl.get(q))[0]):"",cl=v=>Math.min(100,Math.max(0,v||0));
 const bar=(t,v)=>`<div class="x-bar"><span>${t}</span><div><i style="width:${cl(v)}%"></i></div><b>${pf(v)}</b></div>`;
 return `<div class="x-cd${r.tag?" t-"+r.tag:""}"><div class="x-ci"${key?` onclick="imgView(${imgId(key)},${L})"`:""}>${src?`<img src="${src}" alt="">`:"📷"}</div><div class="x-cb"><div class="x-h"><span class="lk" onclick="openOv('line',${i})">Line ${esc(r.line)}</span><span class="pill ${st}">${PL[st]}</span>${r.hl?`<span class="pill run">${r.hl==="new"?"🆕":"✎"}</span>`:""}</div><div class="x-t">${esc(r.style)}</div><div class="x-s">${esc(r.ut)}${r.po?" · PO "+esc(r.po):""}</div>${bar("Cut",k.pc)}${bar("Sew",k.ps)}${xInfo(r,k)}<div class="x-f"><span class="${lv==2?"neg":lv==1?"warn":""}">${lv==2?"⚠ ":""}${fd(k.fin)||"–"}</span><span>Input ${N(r.inq).toLocaleString()}</span></div><div class="x-a"><button type="button" class="x-tg" onclick="tagRow(${i})">${r.tag?`<i class="dot d-${r.tag}" style="margin:0"></i>`:"○"}</button><button type="button" onclick="alHist(${i})" title="ប្រវត្តិចែក Sewing">🧾</button><button type="button" onclick="rptSize(${i})" title="Size ពី Daily Report">📐</button><button type="button" onclick="openF(${i})">✎</button><button type="button" onclick="del(${i})">🗑</button></div></div></div>`;
}
