/* Dashboard + ក្រាហ្វ */
function xDash(){
 const act=rows.filter(r=>stat(r)!=="end"),sum=f=>act.reduce((a,r)=>a+N(r[f]),0),I=sum("inq"),S=sum("sew");
 let late=0,soon=0;act.forEach(r=>{const v=lateLv(r);if(v===2)late++;else if(v===1)soon++});
 const t=dayTot(tod()),card=(v,l,c)=>`<div class="dcard"><b${c?` style="color:${c}"`:""}>${v}</b><span>${l}</span></div>`;
 const days=[];for(let j=13;j>=0;j--){const d=new Date(tod()+"T00:00:00");d.setDate(d.getDate()-j);days.push(ymd(d))}
 const vs=days.map(d=>dayTot(d)),mx=Math.max(1,...vs.flatMap(v=>[v.i,v.s])),H=170,bw=16,any=vs.some(v=>v.i||v.s);
 const svg=`<svg viewBox="0 0 ${days.length*44+20} ${H+30}" class="x-svg" role="img" aria-label="IE / Sewing">${days.map((d,j)=>{const x=10+j*44,hi=vs[j].i/mx*H,hs=vs[j].s/mx*H;return `<rect class="bi" x="${x}" y="${H-hi+4}" width="${bw}" height="${hi}" rx="3"><title>${fd(d)} · IE ${vs[j].i.toLocaleString()}</title></rect><rect class="bs" x="${x+bw+2}" y="${H-hs+4}" width="${bw}" height="${hs}" rx="3"><title>${fd(d)} · Sew ${vs[j].s.toLocaleString()}</title></rect><text x="${x+bw}" y="${H+22}" text-anchor="middle">${d.slice(8)}/${d.slice(5,7)}</text>`}).join("")}</svg>`;
 const L={};act.forEach(r=>{const l=N(r.line),a=L[l]=L[l]||{i:0,c:0,s:0};a.i+=N(r.inq);a.c+=effN(r,"cut");a.s+=effN(r,"sew")});
 const lines=Object.keys(L).map(Number).sort((a,b)=>a-b).map(l=>{const a=L[l],pc=a.i?a.c/a.i*100:0,ps=a.i?a.s/a.i*100:0;return `<div class="x-lr"><span class="lk" onclick="setTab('run');setLn(${l})">Line ${l}</span><div class="x-tr"><i class="c" style="width:${Math.min(100,pc)}%"></i><i class="s" style="width:${Math.min(100,ps)}%"></i></div><b>${Math.round(ps)}%</b><small>${a.s.toLocaleString()} / ${a.i.toLocaleString()}</small></div>`}).join("");
 $("dw").innerHTML=`<div class="dcards">${card(act.length,"Contract មិនទាន់បញ្ចប់")}${card(pf(I?S/I*100:null),"Sewing / Input")}${card(late,"ហួសកំណត់",late?"var(--bad)":"")}${card(soon,"ជិតដល់",soon?"var(--warn)":"")}${card(t.i.toLocaleString()+" / "+t.s.toLocaleString(),"ថ្ងៃនេះ IE / ដេរ")}</div>
<div class="x-sec"><div class="dh">IE ធៀប ដេរ · ១៤ ថ្ងៃចុងក្រោយ <span class="x-lg" style="display:inline-flex;margin:0 0 0 8px"><span><i class="mi"></i>IE</span><span><i class="ms"></i>ដេរ</span></span></div>${any?`<div class="x-sc">${svg}</div>`:'<div class="x-empty">មិនទាន់មានកត់ត្រាប្រចាំថ្ងៃ · បញ្ចូលក្នុងទំព័រ «កត់ត្រាប្រចាំថ្ងៃ»</div>'}</div>
<div class="x-sec"><div class="dh">វឌ្ឍនភាពតាម Line <span style="color:var(--mut);font-weight:400">(ស្រាល = TCP · បៃតង = Sewing)</span></div>${lines||'<div class="x-empty">មិនទាន់មានទិន្នន័យ</div>'}</div>`;
}
