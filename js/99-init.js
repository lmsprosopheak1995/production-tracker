/* ចាប់ផ្តើម: DOM refs, ស្ដារ UI, render ដំបូង — ត្រូវផ្ទុកចុងក្រោយបំផុត */
const dg=$("dg"),pv=$("pv"),dh2=$("dh2"),ov=$("ov"),cg=$("cg"),cv=$("cv"),ck=$("ck"),cd=$("cd"),ac=$("ac"),ar=$("ar"),dtp=$("dtp"),dpv=$("dpv"),imd=$("imd");
try{
 const u=JSON.parse(localStorage.getItem("prod_ui")||"null");
 if(u){
  if(["run","oth","end","mon","day","gnt","dsh"].includes(u.tab))tab=u.tab;
  if(u.fm&&/^(\d{4}-\d{2}|-)$/.test(u.fm)){$("fm").innerHTML='<option value="">ខែទាំងអស់</option><option value="'+u.fm+'">'+u.fm+'</option>';$("fm").value=u.fm}
  if(Number.isInteger(u.sc)&&u.sc>=-1&&u.sc<SK.length){sc=(!ls("prod_sc_v2")&&u.sc>=3)?u.sc+1:u.sc;if(!ls("prod_cols_sc3")&&sc>=5)sc++;sd=u.sd===-1?-1:1;try{localStorage.setItem("prod_sc_v2","1");localStorage.setItem("prod_cols_sc3","1")}catch(e){}}
  $("q").value=String(u.q||"");
  if(u.fl&&rows.some(r=>String(r.line)===String(u.fl))){$("fl").innerHTML='<option value="">Line ទាំងអស់</option><option>'+esc(u.fl)+'</option>';$("fl").value=String(u.fl)}
 }
}catch(e){}
try{localStorage.removeItem("prod_tg");localStorage.removeItem("prod_emode")}catch(e){}
applyCols();
sbInit();
imgInit();
addEventListener("resize",fitWrap);addEventListener("resize",dayPin);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitWrap);
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches(".lk,th.sr")){e.preventDefault();e.target.click()}});
new MutationObserver(ms=>requestAnimationFrame(()=>{const S=".lk:not([tabindex]),th.sr:not([tabindex])",f=e=>{e.tabIndex=0;e.setAttribute("role","button")};ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.matches&&n.matches(S))f(n);if(n.querySelectorAll)n.querySelectorAll(S).forEach(f)}))})).observe(document.body,{childList:true,subtree:true});
render();
