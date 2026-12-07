/* ចម្លងរបាយការណ៍ប្រចាំថ្ងៃ (សម្រាប់ផ្ញើ Telegram / Zalo / Messenger) */
function dayReport(){
 const D=daily[dayD]||{},dt=new Date(dayD+"T00:00:00"),wd=["អាទិត្យ","ច័ន្ទ","អង្គារ","ពុធ","ព្រហស្បតិ៍","សុក្រ","សៅរ៍"][dt.getDay()],f=v=>v==null?"–":N(v).toLocaleString();
 const out=["📋 របាយការណ៍ប្រចាំថ្ងៃ · "+fd(dayD)+" ("+wd+")",""];
 dayLines().forEach(l=>{const e=D[l];if(!e||(e.i==null&&e.s==null))return;const b=N(e.s)-N(e.i),both=e.i!=null&&e.s!=null;
  out.push("Line "+l+" · IE "+f(e.i)+" · ដេរ "+f(e.s)+(both?" · "+(b===0?"✓":(b>0?"+":"")+b.toLocaleString()):""))});
 const t=dayTot(dayD);out.push("","សរុប · IE "+t.i.toLocaleString()+" · ដេរ "+t.s.toLocaleString()+" · Balance "+((t.s-t.i)>0?"+":"")+(t.s-t.i).toLocaleString());
 return out.join("\n");
}
async function dayCopy(){
 if(!daily[dayD]){msg("ថ្ងៃនេះគ្មានទិន្នន័យទេ",1);return}
 const t=dayReport();
 try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy")}catch(x){}a.remove()}
 msg("បានចម្លងរបាយការណ៍ "+fd(dayD)+" — Paste (Ctrl+V) ទៅក្រុមបាន");
}
