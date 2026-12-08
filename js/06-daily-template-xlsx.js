/* Template Excel កត់ត្រាប្រចាំថ្ងៃ + ម៉ាស៊ីនសរសេរ .xlsx */
/* ---------- Template កត់ត្រាប្រចាំថ្ងៃ: បង្កើត → ទាញយក → Upload ---------- */
const serialOf=d=>Math.round((Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10))-Date.UTC(1899,11,30))/864e5);
function tplDates(m,incOff){
 const y=+m.slice(0,4),mo=+m.slice(5,7),n=new Date(y,mo,0).getDate(),out=[];
 for(let d=1;d<=n;d++){const dt=new Date(y,mo-1,d);if(incOff||!isOff(dt))out.push(ymd(dt))}
 return out;
}
function tplLines(m){
 const s2=new Set(rows.map(r=>N(r.line)).filter(Boolean));
 Object.keys(daily).forEach(d=>{if(d.startsWith(m))Object.keys(daily[d]).forEach(l=>s2.add(+l))});
 const a=[...s2].sort((x,y)=>x-y);return a.length?a:Array.from({length:15},(_,i)=>i+1);
}
function dayTplOpen(){$("dtp_m").value=dayD.slice(0,7);dtpInfo();dtp.showModal()}
function dtpInfo(){const m=$("dtp_m").value,e=$("dtp_i");if(!/^\d{4}-\d{2}$/.test(m)){e.textContent="";return}e.textContent=tplDates(m,$("dtp_o").checked).length+" ថ្ងៃ · "+tplLines(m).length+" Line (មួយថ្ងៃ = មួយប្លុក ៥ ជួរឈរ ដូច Excel របស់អ្នក)"}
/* ---- .xlsx writer តូច (មានពណ៌ ស៊ុម ហ្វុង merge រូបមន្ត conditional format) — មិនត្រូវការ library ---- */
const xEsc=t=>String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const xCrcT=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function xCrc(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=xCrcT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zipStore(files){
 const enc=new TextEncoder(),parts=[],cd=[];let off=0;
 const now=new Date(),dd=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate(),tt=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
 const u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
 files.forEach(f=>{
  const nm=enc.encode(f.name),d=enc.encode(f.data),crc=xCrc(d);
  const lh=Uint8Array.from([0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(tt),...u16(dd),...u32(crc),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0)]);
  parts.push(lh,nm,d);
  cd.push([nm,Uint8Array.from([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(tt),...u16(dd),...u32(crc),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)])]);
  off+=lh.length+nm.length+d.length;
 });
 let cds=0;cd.forEach(([nm,h])=>{parts.push(h,nm);cds+=h.length+nm.length});
 parts.push(Uint8Array.from([0x50,0x4b,5,6,...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cds),...u32(off),...u16(0)]));
 const out=new Uint8Array(parts.reduce((n,x)=>n+x.length,0));let o=0;parts.forEach(x=>{out.set(x,o);o+=x.length});return out;
}
function XLW(){
 const idx=(arr,x)=>{let i=arr.indexOf(x);if(i<0){arr.push(x);i=arr.length-1}return i};
 const fontX=f=>`<font>${f.b?"<b/>":""}<sz val="${f.sz||11}"/><color rgb="${f.color||"FF000000"}"/><name val="${xEsc(f.name||"Khmer OS Battambang")}"/><family val="2"/></font>`;
 const fonts=[fontX({})],fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'],borders=['<border><left/><right/><top/><bottom/><diagonal/></border>'],xfs=['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'],dxfs=[],numFmts=[],sheets=[];
 const BX='<border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border>';
 const W={
  sheets,
  style(o){
   const font=idx(fonts,fontX(o.font||{})),fill=o.fill?idx(fills,`<fill><patternFill patternType="solid"><fgColor rgb="${o.fill}"/><bgColor indexed="64"/></patternFill></fill>`):0,border=o.border?idx(borders,BX):0;
   let nf=0;if(o.nf){let k=numFmts.indexOf(o.nf);if(k<0){numFmts.push(o.nf);k=numFmts.length-1}nf=164+k}
   const al=(o.h||o.v||o.wrap)?`<alignment${o.h?` horizontal="${o.h}"`:""}${o.v?` vertical="${o.v}"`:""}${o.wrap?' wrapText="1"':""}/>`:"";
   return idx(xfs,`<xf numFmtId="${nf}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${al?' applyAlignment="1">'+al+"</xf>":"/>"}`);
  },
  dxf(o){dxfs.push(`<dxf><font><color rgb="${o.color}"/></font><fill><patternFill><bgColor rgb="${o.fill}"/></patternFill></fill></dxf>`);return dxfs.length-1},
  sheet(name){const sh={name,cells:{},cols:[],rows:{},merges:[],cf:[],freeze:0,set(r,c,x){(sh.cells[r]=sh.cells[r]||{})[c]=x}};sheets.push(sh);return sh},
  bytes(){
   let prio=0;
   const sx=(sh,first)=>{
    const rs=Object.keys(sh.cells).map(Number).sort((a,b)=>a-b);let maxC=0;
    const body=rs.map(r=>{
     const cs=Object.keys(sh.cells[r]).map(Number).sort((a,b)=>a-b),ht=sh.rows[r];
     return `<row r="${r+1}"${ht?` ht="${ht}" customHeight="1"`:""}>`+cs.map(c=>{
      maxC=Math.max(maxC,c);const x=sh.cells[r][c],ref=colN(c)+(r+1),st=x.s?` s="${x.s}"`:"";
      if(x.f!=null){const cv=x.v==null?"":x.v;return typeof cv==="string"?`<c r="${ref}"${st} t="str"><f>${xEsc(x.f)}</f><v>${xEsc(cv)}</v></c>`:`<c r="${ref}"${st}><f>${xEsc(x.f)}</f><v>${cv}</v></c>`}
      if(typeof x.v==="number")return `<c r="${ref}"${st}><v>${x.v}</v></c>`;
      if(x.v==null||x.v==="")return `<c r="${ref}"${st}/>`;
      return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${xEsc(x.v)}</t></is></c>`;
     }).join("")+"</row>";
    }).join("");
    const maxR=rs.length?rs[rs.length-1]:0;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${colN(maxC)}${maxR+1}"/><sheetViews><sheetView workbookViewId="0"${first?' tabSelected="1"':""}>${sh.freeze?`<pane ySplit="${sh.freeze}" topLeftCell="A${sh.freeze+1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>`:""}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="21" customHeight="1"/>${sh.cols.length?"<cols>"+sh.cols.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")+"</cols>":""}<sheetData>${body}</sheetData>${sh.merges.length?`<mergeCells count="${sh.merges.length}">${sh.merges.map(m=>`<mergeCell ref="${m}"/>`).join("")}</mergeCells>`:""}${sh.cf.map(g=>`<conditionalFormatting sqref="${g.sqref}">${g.rules.map(r=>`<cfRule type="expression" dxfId="${r.dxf}" priority="${++prio}"><formula>${xEsc(r.f)}</formula></cfRule>`).join("")}</conditionalFormatting>`).join("")}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/></worksheet>`;
   };
   const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',NS="http://schemas.openxmlformats.org/spreadsheetml/2006/main",RN="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
   const styles=`${H}<styleSheet xmlns="${NS}">${numFmts.length?`<numFmts count="${numFmts.length}">${numFmts.map((f,i)=>`<numFmt numFmtId="${164+i}" formatCode="${xEsc(f)}"/>`).join("")}</numFmts>`:""}<fonts count="${fonts.length}">${fonts.join("")}</fonts><fills count="${fills.length}">${fills.join("")}</fills><borders count="${borders.length}">${borders.join("")}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="${dxfs.length}">${dxfs.join("")}</dxfs></styleSheet>`;
   const files=[
    {name:"[Content_Types].xml",data:`${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`},
    {name:"_rels/.rels",data:`${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:"xl/workbook.xml",data:`${H}<workbook xmlns="${NS}" xmlns:r="${RN}"><bookViews><workbookView/></bookViews><sheets>${sheets.map((sh,i)=>`<sheet name="${xEsc(sh.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`},
    {name:"xl/_rels/workbook.xml.rels",data:`${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {name:"xl/styles.xml",data:styles},
    ...sheets.map((sh,i)=>({name:`xl/worksheets/sheet${i+1}.xml`,data:sx(sh,i===0)}))
   ];
   return zipStore(files);
  }
 };
 return W;
}
function dlBytes(b,name){
 const u=URL.createObjectURL(new Blob([b],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})),a=document.createElement("a");
 a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);
}
function dayTplBuild(m,incOff,fill){
 const dates=tplDates(m,incOff),ln=tplLines(m),X=XLW(),W=6,R0=5,last=R0+ln.length-1;
 const base={h:"center",v:"center",border:1};
 const sTitle=X.style({...base,font:{sz:20,name:"Khmer OS Muol Light"},fill:"FFED7D31"}),
  sLab=X.style({...base,font:{b:1,color:"FF00B050"}}),
  sDate=X.style({...base,font:{b:1},nf:"dd/mm/yyyy"}),
  sHead=X.style({...base,font:{b:1},fill:"FFF8CBAD"}),
  sSumL=X.style({...base,font:{b:1}}),
  sSumY=X.style({...base,font:{b:1,sz:12},fill:"FFFFFF00"}),
  sSumP=X.style({...base,font:{b:1},fill:"FFF8CBAD"}),
  sLnI=X.style({...base,font:{b:1},fill:"FFFFE699"}),
  sLnS=X.style({...base,font:{b:1},fill:"FFDDEBF7"}),
  sVal=X.style({...base}),
  dRed=X.dxf({color:"FF9C0006",fill:"FFFFC7CE"}),dGrn=X.dxf({color:"FF006100",fill:"FFC6EFCE"});
 const sh=X.sheet(m.slice(5,7));sh.freeze=4;sh.rows[0]=26;sh.rows[1]=26;
 dates.forEach((d,b)=>{
  const c0=b*W,E=(r,c)=>colN(c)+(r+1);
  for(let c=0;c<5;c++){sh.cols[c0+c]=c%2===0&&c<4?10:13}
  sh.cols[c0+5]=3;
  sh.set(0,c0,{v:"កត់ត្រាប្រចាំថ្ងៃ",s:sTitle});for(let c=1;c<5;c++)sh.set(0,c0+c,{s:sTitle});for(let c=0;c<5;c++)sh.set(1,c0+c,{s:sTitle});
  sh.merges.push(E(0,c0)+":"+E(1,c0+4));
  sh.set(2,c0,{v:"ថ្ងៃ-ខែ-ឆ្នាំ",s:sLab});sh.set(2,c0+1,{v:serialOf(d),s:sDate});for(let c=2;c<5;c++)sh.set(2,c0+c,{s:sDate});
  sh.merges.push(E(2,c0+1)+":"+E(2,c0+4));
  ["ថ្នែក IE","ចំនួន IE","ថ្នែក ដេរ","ចំនួន ដេរ","Balance"].forEach((h,c)=>sh.set(3,c0+c,{v:h,s:sHead}));
  let ti=0,ts=0;const D=fill?(daily[d]||{}):{};
  ln.forEach((l,i)=>{
   const r=R0+i,e=D[l]||{};
   ti+=e.i||0;ts+=e.s||0;
   sh.set(r,c0,{v:l,s:sLnI});sh.set(r,c0+1,{v:e.i==null?null:e.i,s:sVal});sh.set(r,c0+2,{v:l,s:sLnS});sh.set(r,c0+3,{v:e.s==null?null:e.s,s:sVal});
   sh.set(r,c0+4,{f:`IF(AND(${E(r,c0+1)}="",${E(r,c0+3)}=""),"",${E(r,c0+3)}-${E(r,c0+1)})`,v:(e.i==null&&e.s==null)?"":(e.s||0)-(e.i||0),s:sVal});
  });
  sh.set(4,c0,{v:"សរុប",s:sSumL});
  sh.set(4,c0+1,{f:`SUM(${E(R0,c0+1)}:${E(last,c0+1)})`,v:ti,s:sSumY});sh.set(4,c0+2,{s:sSumP});
  sh.set(4,c0+3,{f:`SUM(${E(R0,c0+3)}:${E(last,c0+3)})`,v:ts,s:sSumY});sh.set(4,c0+4,{f:`${E(4,c0+3)}-${E(4,c0+1)}`,v:ts-ti,s:sSumP});
  const top=E(R0,c0+4);
  sh.cf.push({sqref:top+":"+E(last,c0+4),rules:[{dxf:dRed,f:`AND(ISNUMBER(${top}),${top}<0)`},{dxf:dGrn,f:`AND(ISNUMBER(${top}),${top}>0)`}]});
 });
 const g=X.sheet("ណែនាំ");g.cols=[100];
 const sB=X.style({font:{b:1,sz:13}}),sT=X.style({});
 ["របៀបប្រើ Template","១. វាយលេខក្នុងជួរ ចំនួន IE និង ចំនួន ដេរ ឱ្យត្រូវ Line (ទុកទទេបើមិនទាន់មាន)។","២. កុំប្តូរក្បាលតារាង (ថ្នែក IE / ចំនួន IE / ថ្នែក ដេរ / ចំនួន ដេរ) លេខ Line ឬថ្ងៃ-ខែ-ឆ្នាំ។","៣. Balance និង សរុប គណនាដោយ Excel (មិនត្រូវបាននាំចូល)។ ក្រហម = ដេរតិចជាង IE · បៃតង = ដេរច្រើនជាង IE។","៤. Save ហើយ Upload ក្នុងកម្មវិធី៖ ⬆ Upload។ ក្រឡាទទេ = មិនប្តូរទិន្នន័យដែលមានស្រាប់។"].forEach((t2,i)=>g.set(i,0,{v:t2,s:i?sT:sB}));
 return{X,sh,dates,ln};
}
function dayTplGo(){
 const m=$("dtp_m").value;
 if(!/^\d{4}-\d{2}$/.test(m)){msg("សូមជ្រើសខែ",1);return}
 if(!tplDates(m,$("dtp_o").checked).length){msg("គ្មានថ្ងៃក្នុងខែនេះ",1);return}
 let T,bytes;
 try{T=dayTplBuild(m,$("dtp_o").checked,$("dtp_f").checked);bytes=T.X.bytes()}catch(e){msg("បង្កើត Excel មិនបាន: "+e.message,1);return}
 dlBytes(bytes,"daily-template-"+m+".xlsx");
 dtp.close();msg("បានបង្កើត Template "+m+" · "+T.dates.length+" ថ្ងៃ · "+T.ln.length+" Line");
}
function dayParse(a){
 const cl=v=>String(v??"").replace(/\s+/g,"").toLowerCase();
 const num=v=>{if(typeof v==="number")return Number.isFinite(v)?v:null;if(typeof v==="string"){const t=v.replace(/[,\s]/g,"");if(/^-?\d+(\.\d+)?$/.test(t))return +t}return null};
 const okd=x=>{if(!DRE.test(x))return"";const d=new Date(x+"T00:00:00");return !isNaN(d)&&ymd(d)===x?x:""};
 const pdate=v=>{
  if(typeof v==="number"&&v>20000&&v<80000)return okd(new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10));
  if(v instanceof Date&&!isNaN(v))return okd(ymd(v));
  if(typeof v==="string"){const t=v.trim();let m=/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(t);if(m)return okd(m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0"));m=/^(\d{4})-(\d{2})-(\d{2})/.exec(t);if(m)return okd(m[1]+"-"+m[2]+"-"+m[3])}
  return"";
 };
 const out=[];let empty=0;
 for(let r=0;r<Math.min(15,a.length);r++){
  const row=a[r]||[];
  for(let c=1;c<row.length;c++){
   if(cl(row[c])!=="ចំនួនie")continue;
   let sc=-1;for(let k=c+1;k<=c+4&&k<row.length;k++)if(cl(row[k])==="ចំនួនដេរ"){sc=k;break}
   if(sc<0)continue;
   let date="";
   for(let rr=r-1;rr>=0&&!date;rr--)for(let cc=c-1;cc<=c+4&&!date;cc++)date=pdate((a[rr]||[])[cc]);
   const vals={};let seen=0,miss=0,ti=0,ts=0;
   for(let rr=r+1;rr<Math.min(a.length,r+150);rr++){
    const rw=a[rr]||[],l=num(rw[c-1]);
    if(l!=null&&Number.isInteger(l)&&l>=1&&l<=999){
     seen++;miss=0;
     const i=num(rw[c]),s=num(rw[sc]),e={};
     if(i!=null&&i>=0)e.i=Math.round(i);
     if(s!=null&&s>=0)e.s=Math.round(s);
     if("i" in e||"s" in e){vals[l]=e;ti+=e.i||0;ts+=e.s||0}
    }else if(seen&&++miss>=3)break;
   }
   if(Object.keys(vals).length)out.push({col:c,date,vals,ti,ts});else empty++;
  }
 }
 out.empty=empty;return out;
}
let dayBlk=[];
const colN=n=>{let t="";n++;while(n){const m=(n-1)%26;t=String.fromCharCode(65+m)+t;n=Math.floor((n-1)/26)}return t};
function dayUp(f){
 if(!f)return;
 if(typeof XLSX==="undefined"){msg("មិនអាចអាន Excel បានទេ (library មិនទាន់ផ្ទុក ត្រូវការអ៊ីនធឺណិត)",1);return}
 const rd=new FileReader();
 rd.onload=e=>{
  try{
   const wb=XLSX.read(e.target.result,{type:"array"}),blocks=[];let empty=0;
   wb.SheetNames.forEach(n=>{const b=dayParse(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null}));empty+=b.empty||0;b.forEach(x=>{x.sheet=n;blocks.push(x)})});
   if(!blocks.length)throw new Error(empty?"Template ទទេ (មិនទាន់មានលេខ IE / ដេរ)":"រកមិនឃើញក្បាលតារាង ចំនួន IE / ចំនួន ដេរ ក្នុង file នេះទេ");
   blocks.empty=empty;dayUpOpen(blocks);
  }catch(err){msg("អាន file មិនបាន: "+err.message,1)}
 };
 rd.readAsArrayBuffer(f);
}
function dayUpOpen(b){
 dayBlk=b.map(x=>({...x,on:!!x.date}));dayBlk.empty=b.empty||0;
 const seen=new Set();
 dayBlk.forEach(x=>{if(!x.on)return;if(seen.has(x.date))x.on=false;else seen.add(x.date)});
 dpvRender();dpv.showModal();
}
function dayDiff(x){
 let nw=0,ch=0,sm=0;const E=daily[x.date]||{};
 for(const l in x.vals){const e=E[l]||{},v=x.vals[l];["i","s"].forEach(k=>{if(v[k]==null)return;if(e[k]==null)nw++;else if(e[k]!==v[k])ch++;else sm++})}
 return{nw,ch,sm};
}
function dpvRender(){
 const cnt={};dayBlk.forEach(x=>{if(x.on&&x.date)cnt[x.date]=(cnt[x.date]||0)+1});
 const body=dayBlk.map((x,i)=>{
  const d=dayDiff(x),dupe=x.on&&cnt[x.date]>1,bad=!x.date;
  return `<tr><td><input type="checkbox" ${x.on?"checked":""} ${bad?"disabled":""} onchange="dpvOn(${i},this.checked)"></td><td>${esc(x.sheet||"")} · ${colN(x.col)}</td><td><input type="date" value="${esc(x.date)}" onchange="dpvDate(${i},this.value)"></td><td>${Object.keys(x.vals).length}</td><td>${x.ti.toLocaleString()}</td><td>${x.ts.toLocaleString()}</td><td>${bad?'<span style="color:var(--bad)">គ្មានថ្ងៃ — សូមជ្រើស</span>':dupe?'<span style="color:var(--bad)">⚠ ថ្ងៃដូចគ្នា — សូមប្តូរថ្ងៃ ឬដោះ</span>':`${d.nw} ថ្មី · ${d.ch} ប្តូរ · ${d.sm} ដូចដើម`}</td></tr>`;
 }).join("");
 $("dpvb").innerHTML=`<div style="margin-bottom:8px;color:var(--mut);font-size:.82rem">រកឃើញ ${dayBlk.length} ប្លុក (ថ្ងៃ)${dayBlk.empty?" · រំលង "+dayBlk.empty+" ប្លុកទទេ":""}។ ក្រឡាទទេក្នុង file = មិនប្តូរទិន្នន័យដែលមានស្រាប់។ ប្តូរថ្ងៃបាននៅទីនេះបើ file សរសេរថ្ងៃខុស។</div><table style="min-width:0"><thead><tr><th></th><th>Sheet · ជួរ</th><th>ថ្ងៃ</th><th>Line</th><th>IE</th><th>ដេរ</th><th>ស្ថានភាព</th></tr></thead><tbody>${body}</tbody></table>`;
}
function dpvOn(i,on){dayBlk[i].on=on;dpvRender()}
function dpvDate(i,v){const x=dayBlk[i];x.date=/^\d{4}-\d{2}-\d{2}$/.test(v)?v:"";x.on=!!x.date;dpvRender()}
async function dayUpApply(){
 const on=dayBlk.filter(x=>x.on&&x.date);
 if(!on.length){msg("មិនបានជ្រើសប្លុកណាមួយទេ",1);return}
 const cnt={};on.forEach(x=>{cnt[x.date]=(cnt[x.date]||0)+1});
 if(Object.values(cnt).some(n=>n>1)){msg("មានប្លុកថ្ងៃដូចគ្នា សូមប្តូរថ្ងៃ ឬដោះមួយ",1);return}
 let ch=0;on.forEach(x=>{ch+=dayDiff(x).ch});
 if(ch&&!await uiConfirm("ជំនួស "+ch+" លេខដែលមានស្រាប់ក្នុងកត់ត្រាប្រចាំថ្ងៃ។ បន្តឬទេ?"))return;
 try{localStorage.setItem("prod_daily_prev",JSON.stringify(daily))}catch(e){}
 on.forEach(x=>{
  const D=daily[x.date]=daily[x.date]||{};
  for(const l in x.vals){const v=x.vals[l],e=D[l]=D[l]||{};if(v.i!=null)e.i=v.i;if(v.s!=null)e.s=v.s;if(!("i" in e)&&!("s" in e))delete D[l]}
  if(!Object.keys(D).length)delete daily[x.date];
 });
 saveDaily();dayD=on.map(x=>x.date).sort()[0];dpv.close();render();
 msg("នាំចូលកត់ត្រាប្រចាំថ្ងៃ "+on.length+" ថ្ងៃ"+(ch?" · ជំនួស "+ch+" លេខ":"")+" · ចុច ↩ ត្រឡប់ Upload បើចាំបាច់");
}
async function dayUndoUp(){
 let p=null;try{p=JSON.parse(ls("prod_daily_prev")||"null")}catch(e){}
 if(!p||typeof p!=="object"||Array.isArray(p)){msg("មិនមានអ្វីត្រូវត្រឡប់ទេ",1);return}
 if(!await uiConfirm("ត្រឡប់កត់ត្រាប្រចាំថ្ងៃទៅមុន Upload ចុងក្រោយ? (ទិន្នន័យដែលបានវាយក្រោយ Upload នឹងបាត់ · ចុចម្តងទៀតដើម្បីយកមកវិញ)"))return;
 const cur=JSON.stringify(daily);
 daily=cleanDaily(p);saveDaily();
 try{localStorage.setItem("prod_daily_prev",cur)}catch(e){}
 render();msg("បានត្រឡប់កត់ត្រាប្រចាំថ្ងៃ");
}
