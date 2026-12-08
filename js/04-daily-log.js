/* ទំព័រ «កត់ត្រាប្រចាំថ្ងៃ» (IE ធៀប ដេរ) */
/* ---------- កត់ត្រាប្រចាំថ្ងៃ: ចំនួន IE ធៀប ចំនួន ដេរ តាម Line ---------- */
function cleanDaily(o){
 const out={};if(!o||typeof o!=="object"||Array.isArray(o))return out;
 for(const d of Object.keys(o)){
  if(!DRE.test(d)||!o[d]||typeof o[d]!=="object"||Array.isArray(o[d]))continue;
  const day={};
  for(const l of Object.keys(o[d])){
   if(!/^\d{1,3}$/.test(l)||!+l)continue;
   const e=o[d][l];if(!e||typeof e!=="object")continue;
   const x={},num=v=>{if(v===""||v==null)return null;const n=Math.round(Number(v));return Number.isFinite(n)&&n>=0?n:null};
   const i=num(e.i),s=num(e.s);if(i!=null)x.i=i;if(s!=null)x.s=s;
   if("i" in x||"s" in x)day[String(+l)]=x;
  }
  if(Object.keys(day).length)out[d]=day;
 }
 return out;
}
let daily={};try{daily=cleanDaily(JSON.parse(ls("prod_daily")||"{}"))}catch(e){}
let dayD=tod();
function saveDaily(){try{localStorage.setItem("prod_daily",JSON.stringify(daily))}catch(e){msg("រក្សាទុកទិន្នន័យប្រចាំថ្ងៃមិនបាន (ទំហំ browser ពេញ) សូមធ្វើ Backup",1)}}
function dayTot(d){let i=0,s=0;const D=daily[d]||{};for(const l in D){i+=D[l].i||0;s+=D[l].s||0}return{i,s}}
const dayCol=b=>b<0?"var(--bad)":b>0?"var(--ok)":"inherit";
function dayBal(e){
 if(e.i==null&&e.s==null)return"";
 const b=(e.s||0)-(e.i||0),both=e.i!=null&&e.s!=null,cls=b<0?"neg":b>0?"pos":(both?"zero":"");
 return `<span class="dbal ${cls}">${b>0?"+":""}${b.toLocaleString()}${b===0&&both?" ✓":""}</span>`;
}
function dayLines(){
 const s=new Set(rows.map(r=>N(r.line)).filter(Boolean));
 Object.keys(daily[dayD]||{}).forEach(l=>s.add(+l));
 const a=[...s].sort((x,y)=>x-y);
 return a.length?a:Array.from({length:15},(_,i)=>i+1);
}
function dayHistHtml(){
 const ds=Object.keys(daily).sort().reverse().filter(d=>{const t=dayTot(d);return t.i||t.s}).slice(0,60);
 if(!ds.length)return '<div style="padding:14px;color:var(--mut)">មិនទាន់មានទិន្នន័យ</div>';
 return `<table class="dt"><thead><tr><th>ថ្ងៃ</th><th>IE</th><th>ដេរ</th><th>Balance</th></tr></thead><tbody>`+ds.map(d=>{const t=dayTot(d),b=t.s-t.i;return `<tr class="dhr${d===dayD?" dsel":""}" onclick="dayGo('${d}')"><td>${fd(d)}</td><td>${t.i.toLocaleString()}</td><td>${t.s.toLocaleString()}</td><td><span class="dbal ${b<0?"neg":"pos"}">${b>0?"+":""}${b.toLocaleString()}${b===0?" ✓":""}</span></td></tr>`}).join("")+`</tbody></table>`;
}
function dayMatch(D){let ok=0,all=0;Object.keys(D).forEach(l=>{all++;if(D[l].i!=null&&D[l].s!=null&&D[l].s===D[l].i)ok++});return ok+" / "+all}
function dayCards(){
 const t=dayTot(dayD),b=t.s-t.i,card=(id,v,lb,col)=>`<div class="dcard"><b id="${id}"${col?` style="color:${col}"`:""}>${v}</b><span>${lb}</span></div>`;
 return card("dc_i",t.i.toLocaleString(),"IE សរុប")+card("dc_s",t.s.toLocaleString(),"ដេរ សរុប")+card("dc_b",(b>0?"+":"")+b.toLocaleString(),"Balance",dayCol(b))+card("dc_m",dayMatch(daily[dayD]||{}),"Line ត្រូវគ្នា")+card("dc_a",alAll().toLocaleString(),"ចែក Contract");
}
function renderDaily(){
 const D=daily[dayD]||{},ln=dayLines(),dt=new Date(dayD+"T00:00:00");
 const wd=["អាទិត្យ","ច័ន្ទ","អង្គារ","ពុធ","ព្រហស្បតិ៍","សុក្រ","សៅរ៍"][dt.getDay()];
 const inp=(l,c,v)=>`<input class="din" type="number" inputmode="numeric" min="0" step="1" data-l="${l}" data-c="${c}" value="${v??""}" placeholder="–" oninput="dayIn(this)" onkeydown="dayKey(event)" onwheel="this.blur()">`;
 const body=ln.map(l=>{const e=D[l]||{};return `<tr><td class="dl">${l}</td><td>${inp(l,"i",e.i)}</td><td>${inp(l,"s",e.s)}</td><td id="db_${l}">${dayBal(e)}</td><td id="da_${l}">${alCell(l)}</td></tr>`}).join("");
 $("dw").innerHTML=`<div class="dsticky" id="dsticky"><div class="bar" style="margin-bottom:6px;flex-wrap:wrap"><b style="font-size:1rem">📋 កត់ត្រាប្រចាំថ្ងៃ</b>
<button onclick="dayStep(-1)" title="ថ្ងៃមុន">◀</button>
<input type="date" id="day_d" value="${dayD}" onchange="dayGo(this.value)">
<button onclick="dayStep(1)" title="ថ្ងៃបន្ទាប់">▶</button>
<button onclick="dayGo(tod())">ថ្ងៃនេះ</button>
<span class="dchip">${wd}${isOff(dt)?" · ថ្ងៃឈប់":""}</span>
<span class="sep"></span>
<button onclick="dayClear()">លុបថ្ងៃនេះ</button>
<button onclick="dayCopy()" title="ចម្លងរបាយការណ៍ ដើម្បី Paste ទៅ Telegram / Zalo">📋 ចម្លង</button>
<button onclick="auOpen()" title="ពិនិត្យ/លុបការចែក Sewing គ្រប់ Contract">🔎 ពិនិត្យការចែក</button>
<span class="sep"></span>
<button onclick="dayTplOpen()" title="បង្កើត Template Excel សម្រាប់កត់ត្រាប្រចាំថ្ងៃ ហើយទាញយក">⬇ Template</button>
<button onclick="document.getElementById('day_f').click()" title="Upload Excel កត់ត្រាប្រចាំថ្ងៃ">⬆ Upload</button>
<input type="file" id="day_f" accept=".xlsx,.xls" hidden onchange="dayUp(this.files[0]);this.value=''">${ls("prod_daily_prev")?`<button onclick="dayUndoUp()" title="ត្រឡប់ Upload ចុងក្រោយ">↩ ត្រឡប់ Upload</button>`:""}</div>
<div class="dcards">${dayCards()}</div></div>
<div class="dhint">IE = ចំនួនផ្ទៀងផ្ទាត់ជាមួយ Line · Balance = ដេរ − IE · 📑 ចែកចំនួន ដេរ ទៅ Contract ដើម្បីបន្ថែមចូល Sewing ក្នុងតារាងចម្បង · រក្សាទុកដោយស្វ័យប្រវត្តិ</div>
<div class="dgrid"><div class="wrap dbox"><table class="dt"><thead><tr><th>Line</th><th>ចំនួន IE</th><th>ចំនួន ដេរ</th><th>Balance</th><th>Contract</th></tr></thead><tbody>${body}</tbody></table></div>
<div><div class="dh">ប្រវត្តិប្រចាំថ្ងៃ <span style="color:var(--mut);font-weight:400">(ចុចដើម្បីបើក)</span></div><div id="dhist" class="wrap dbox">${dayHistHtml()}</div></div></div>`;
 dayPin();
 if(typeof requestAnimationFrame==="function")requestAnimationFrame(dayPin);
}
function dayPin(){const st=$("dsticky"),w=$("dw");if(st&&w&&w.style&&w.style.setProperty)w.style.setProperty("--dst",(st.offsetHeight||0)+"px")}
function dayRefresh(){
 const D=daily[dayD]||{};
 dayLines().forEach(l=>{const c=$("db_"+l);if(c)c.innerHTML=dayBal(D[l]||{});const a=$("da_"+l);if(a)a.innerHTML=alCell(l)});
 const t=dayTot(dayD),b=t.s-t.i,set=(id,v,col)=>{const c=$(id);if(c){c.textContent=v;c.style.color=col||""}};
 set("dc_i",t.i.toLocaleString());set("dc_s",t.s.toLocaleString());set("dc_b",(b>0?"+":"")+b.toLocaleString(),dayCol(b));set("dc_m",dayMatch(D));set("dc_a",alAll().toLocaleString());
 $("dhist").innerHTML=dayHistHtml();
}
function dayIn(el){
 const l=el.dataset.l,c=el.dataset.c,v=String(el.value).trim(),n=Number(v);
 const D=daily[dayD]=daily[dayD]||{},e=D[l]=D[l]||{};
 if(v===""||!Number.isFinite(n)||n<0)delete e[c];else e[c]=Math.round(n);
 if(!("i" in e)&&!("s" in e))delete D[l];
 if(!Object.keys(D).length)delete daily[dayD];
 saveDaily();dayRefresh();
}
function dayKey(ev){
 if(ev.key!=="Enter")return;ev.preventDefault();
 const t=ev.target,all=[...document.querySelectorAll("#dw .din")],col=all.filter(x=>x.dataset.c===t.dataset.c),k=col.indexOf(t),nx=col[k+1]||all.find(x=>x.dataset.c!==t.dataset.c);
 if(nx){nx.focus();nx.select()}
}
function dayGo(v){if(!DRE.test(String(v||"")))return;dayD=v;render()}
function dayStep(n){const d=new Date(dayD+"T00:00:00");d.setDate(d.getDate()+n);dayD=ymd(d);render()}
async function dayClear(){
 const t=dayTot(dayD);
 if(!daily[dayD]){msg("ថ្ងៃនេះគ្មានទិន្នន័យទេ",1);return}
 const na=alAll();if(!await uiConfirm("លុបទិន្នន័យថ្ងៃ "+fd(dayD)+" (IE "+t.i.toLocaleString()+" · ដេរ "+t.s.toLocaleString()+")? មិនអាចត្រឡប់វិញបានទេ។"+(na?"\n\n⚠ ការចែកទៅ Contract "+na.toLocaleString()+" និង Sewing ក្នុងតារាងមិនត្រូវបានលុបទេ។ ដើម្បីលុប សូមចុច 🧾 ក្នុង Contract នីមួយៗ ហើយចុច លុប នៅថ្ងៃនេះ។":"")))return;
 delete daily[dayD];saveDaily();render();msg("បានលុបទិន្នន័យថ្ងៃ "+fd(dayD));
}
