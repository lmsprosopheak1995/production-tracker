/* 🏭 MES — ផ្ទាំងត្រួតពិនិត្យលំហូរផលិតកម្មតាមដំណាក់កាល (Manufacturing Execution)
   - មុខងារដាច់ដោយឡែក: អានតែទិន្នន័យពី key `prod_rpt` (Upload Daily Report) · មិនកែ rows / daily / Archive
   - បង្ហាញ: Plan → Cutting → TCP → Sewing → Ironing → Packing · WIP រវាងដំណាក់កាល · ចំណុចរាំងស្ទះ · Reject · ផលិតកម្មតាម Line
   - បើកពីម៉ឺនុយចំហៀង «MES» (openMes()) */
(function () {
  const KEY = 'prod_rpt';
  const ST = [['cut', 'Cutting'], ['tcp', 'TCP'], ['sew', 'Sewing'], ['iron', 'Ironing'], ['pack', 'Packing']];
  /* WIP = ដំណាក់កាលមុន − ដំណាក់កាលបន្ទាប់ */
  const WP = [['cut', 'tcp', 'Cut→TCP'], ['tcp', 'sew', 'TCP→Sew'], ['sew', 'iron', 'Sew→Iron'], ['iron', 'pack', 'Iron→Pack']];
  const RJ = 3; /* % Reject ដែលព្រមាន */
  let dlg = null, list = [], day = '', view = 'flow', sel = '', q = '';

  const n = v => +v || 0, F = v => n(v).toLocaleString();
  const E = s => esc(s);
  const pc = (a, b) => (b ? Math.round(a / b * 100) : null);
  const pcs = v => (v == null ? '–' : v + '%');
  const fdt = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : '–'; };

  function css() {
    if (document.getElementById('mesStyle')) return;
    const s = document.createElement('style'); s.id = 'mesStyle';
    s.textContent =
      '#mesDlg{border:0;padding:0;margin:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;background:var(--bg,#f3f4f6);color:var(--tx,inherit)}' +
      '#mesDlg[open]{display:flex;flex-direction:column}' +
      '#mesDlg .ms-h{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 20px;background:var(--card,#fff);border-bottom:1px solid var(--bd,#ddd);font-weight:700;font-size:1.05rem}' +
      '#mesDlg .ms-b{flex:1;overflow:auto;padding:16px 20px}' +
      '#mesDlg .ms-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}' +
      '#mesDlg .ms-bar input,#mesDlg .ms-bar select{height:34px}' +
      '#mesDlg .ms-tab.on{background:var(--ac,#2563eb);color:#fff;border-color:var(--ac,#2563eb)}' +
      '#mesDlg td.l,#mesDlg th.l{text-align:left}' +
      '#mesDlg tr.mr{cursor:pointer}#mesDlg tr.mr.on td{background:rgba(37,99,235,.08)}' +
      '#mesDlg .mb{display:inline-block;width:56px;height:6px;border-radius:3px;background:var(--bd,#ddd);overflow:hidden;vertical-align:middle;margin-left:4px}' +
      '#mesDlg .mb i{display:block;height:100%;background:var(--ac,#2563eb)}' +
      '#mesDlg .bn{background:rgba(220,38,38,.14);color:var(--bad,#dc2626);font-weight:700}' +
      '#mesDlg .wp{color:var(--warn,#b45309);font-weight:600}' +
      '#mesDlg .al{font-size:.8rem;color:var(--bad,#dc2626);margin:2px 0}' +
      '#mesDlg h4{margin:16px 0 6px}' +
      '#mesDlg .em{padding:18px;color:var(--mut);text-align:center}';
    document.head.appendChild(s);
  }

  function load() { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); list = Array.isArray(a) ? a : []; } catch (e) { list = []; } }

  /* ---------- គណនា ---------- */
  const sum = (rp, p, f) => (rp.proc[p] || []).reduce((s, e) => s + (f(e) ? n(e.t) : 0), 0);
  const planOf = rp => (rp.col || []).reduce((s, c) => s + n(c.planT), 0);

  function lastDate() {
    let m = '';
    list.forEach(rp => Object.keys(rp.proc || {}).forEach(p => (rp.proc[p] || []).forEach(e => { if (e.d > m) m = e.d; })));
    return m;
  }

  function stat(rp) {
    const t = {}, d = {};
    [...ST.map(x => x[0]), 'rej', 'rem'].forEach(p => { t[p] = sum(rp, p, () => 1); d[p] = sum(rp, p, e => e.d === day); });
    const plan = planOf(rp);
    const wip = WP.map(w => ({ k: w[0] + '>' + w[1], lb: w[2], v: Math.max(0, t[w[0]] - t[w[1]]) }));
    const has = ST.filter(x => (rp.proc[x[0]] || []).length).length;
    let bn = null;
    wip.forEach(w => { if (w.v > 0 && (!bn || w.v > bn.v)) bn = w; });
    const al = [];
    if (t.sew > t.tcp && t.tcp) al.push('Sewing លើស TCP (' + F(t.sew - t.tcp) + ')');
    if (t.iron > t.sew && t.sew) al.push('Ironing លើស Sewing (' + F(t.iron - t.sew) + ')');
    if (t.pack > t.iron && t.iron) al.push('Packing លើស Ironing (' + F(t.pack - t.iron) + ')');
    if (plan && t.pack > plan) al.push('Packing លើស Order Plan (' + F(t.pack - plan) + ')');
    const rr = pc(t.rej, t.sew);
    if (rr != null && rr > RJ) al.push('Reject ' + rr + '% (> ' + RJ + '%)');
    return { rp, t, d, plan, wip, bn, al, rr, has, wipT: wip.reduce((s, w) => s + w.v, 0) };
  }

  function lines(rp) {
    const m = new Map();
    ST.forEach(([p]) => (rp.proc[p] || []).forEach(e => {
      if (e.d !== day) return;
      const l = String(e.l || '–');
      if (!m.has(l)) m.set(l, { l, cut: 0, tcp: 0, sew: 0, iron: 0, pack: 0 });
      m.get(l)[p] += n(e.t);
    }));
    return m;
  }

  /* ---------- គូរ ---------- */
  const bar = (v, plan) => { const p = plan ? Math.min(100, Math.round(v / plan * 100)) : 0; return F(v) + '<span class="mb"><i style="width:' + p + '%"></i></span>'; };

  function head() {
    return '<div class="ms-bar">' +
      '<label>ថ្ងៃ <input type="date" data-f="day" value="' + E(day) + '"></label>' +
      '<button type="button" data-a="today">ថ្ងៃនេះ</button>' +
      '<button type="button" data-a="v" data-v="flow" class="ms-tab' + (view === 'flow' ? ' on' : '') + '">លំហូរ / WIP</button>' +
      '<button type="button" data-a="v" data-v="line" class="ms-tab' + (view === 'line' ? ' on' : '') + '">តាម Line</button>' +
      '<input type="search" data-f="q" placeholder="ស្វែងរក Contract / Style / PO" value="' + E(q) + '">' +
      '</div>';
  }

  function cards(S) {
    const tot = p => S.reduce((s, x) => s + x.d[p], 0);
    const T = p => S.reduce((s, x) => s + x.t[p], 0);
    const al = S.filter(x => x.al.length).length, wip = S.reduce((s, x) => s + x.wipT, 0);
    const c = (v, l, col) => '<div><b' + (col ? ' style="color:' + col + '"' : '') + '>' + v + '</b><span>' + l + '</span></div>';
    return '<div class="sum">' + c(S.length, 'Contract/Style ក្នុងប្រព័ន្ធ') +
      c(F(tot('cut')), 'Cutting ថ្ងៃនេះ') + c(F(tot('sew')), 'Sewing ថ្ងៃនេះ') + c(F(tot('iron')), 'Ironing ថ្ងៃនេះ') + c(F(tot('pack')), 'Packing ថ្ងៃនេះ') +
      c(F(wip), 'WIP សរុប (រវាងដំណាក់កាល)', wip ? 'var(--warn)' : '') +
      c(F(T('rej')), 'Reject សរុប') + c(al, 'ត្រូវពិនិត្យ', al ? 'var(--bad)' : '') + '</div>';
  }

  function vFlow(S) {
    if (!S.length) return '<div class="em">គ្មានទិន្នន័យ · សូម Upload Daily Report ក្នុងម៉ឺនុយ «Upload Daily Report» ជាមុន</div>';
    const th = '<th class="l">Contract</th><th class="l">Style</th><th class="l">PO</th><th>Plan</th>' +
      ST.map(x => '<th>' + x[1] + '</th>').join('') + '<th>Reject</th><th>WIP</th><th>រាំងស្ទះ</th><th>ថ្ងៃនេះ Sew</th><th>ពិនិត្យ</th>';
    const body = S.map(x => {
      const r = x.rp, on = sel === r.id;
      return '<tr class="mr' + (on ? ' on' : '') + '" data-a="sel" data-id="' + E(r.id) + '">' +
        '<td class="l"><b>' + E(r.contract) + '</b></td><td class="l">' + E(r.style) + '</td><td class="l">' + E(r.po) + '</td><td>' + F(x.plan) + '</td>' +
        ST.map(s => '<td>' + bar(x.t[s[0]], x.plan) + ' <small style="color:var(--mut)">' + pcs(pc(x.t[s[0]], x.plan)) + '</small></td>').join('') +
        '<td' + (x.rr != null && x.rr > RJ ? ' class="bn"' : '') + '>' + F(x.t.rej) + (x.rr != null ? ' <small>(' + x.rr + '%)</small>' : '') + '</td>' +
        '<td class="wp">' + F(x.wipT) + '</td>' +
        '<td' + (x.bn ? ' class="bn"' : '') + '>' + (x.bn ? E(x.bn.lb) + ' · ' + F(x.bn.v) : '–') + '</td>' +
        '<td>' + F(x.d.sew) + '</td>' +
        '<td>' + (x.al.length ? '⚠ ' + x.al.length : '<span style="color:var(--mut)">–</span>') + '</td></tr>';
    }).join('');
    const cur = S.find(x => x.rp.id === sel);
    return '<div class="wrap"><table style="min-width:1100px"><thead><tr>' + th + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
      (cur ? detail(cur) : '<div style="color:var(--mut);font-size:.8rem;margin-top:8px">ចុចលើជួរ ដើម្បីមើលលម្អិត (Color · ៧ ថ្ងៃចុងក្រោយ · ការព្រមាន)</div>');
  }

  function detail(x) {
    const r = x.rp;
    const colRows = (r.col || []).map(c => {
      const g = p => sum(r, p, e => e.c === c.color);
      return '<tr><td class="l">' + E(c.color) + '</td><td>' + F(c.planT) + '</td>' + ST.map(s => '<td>' + F(g(s[0])) + ' <small style="color:var(--mut)">' + pcs(pc(g(s[0]), c.planT)) + '</small></td>').join('') + '<td>' + F(g('rej')) + '</td></tr>';
    }).join('');
    const ds = []; for (let j = 6; j >= 0; j--) { const d = new Date((day || tod()) + 'T00:00:00'); d.setDate(d.getDate() - j); ds.push(ymd(d)); }
    const dRows = ds.map(d => '<tr><td class="l">' + fdt(d) + '</td>' + ST.map(s => '<td>' + F(sum(r, s[0], e => e.d === d)) + '</td>').join('') + '<td>' + F(sum(r, 'rej', e => e.d === d)) + '</td></tr>').join('');
    return '<h4>' + E(r.contract) + ' · ' + E(r.style) + (r.po ? ' · PO ' + E(r.po) : '') + (r.factory ? ' · ' + E(short(r.factory)) : '') + '</h4>' +
      (x.al.length ? x.al.map(a => '<div class="al">⚠ ' + E(a) + '</div>').join('') : '') +
      '<div style="font-size:.8rem;color:var(--mut);margin-bottom:6px">WIP: ' + x.wip.map(w => E(w.lb) + ' ' + F(w.v)).join(' · ') + (r.upd ? ' · Report update ' + fdt(r.upd) : '') + '</div>' +
      '<div class="wrap"><table style="min-width:640px"><thead><tr><th class="l">Color</th><th>Plan</th>' + ST.map(s => '<th>' + s[1] + '</th>').join('') + '<th>Reject</th></tr></thead><tbody>' + (colRows || '<tr><td colspan="8" class="em">គ្មាន Color</td></tr>') + '</tbody></table></div>' +
      '<h4>៧ ថ្ងៃចុងក្រោយ (ដល់ ' + fdt(day) + ')</h4>' +
      '<div class="wrap"><table style="min-width:560px"><thead><tr><th class="l">ថ្ងៃ</th>' + ST.map(s => '<th>' + s[1] + '</th>').join('') + '<th>Reject</th></tr></thead><tbody>' + dRows + '</tbody></table></div>';
  }
  const short = c => String(c || '').replace(/\s*[\u4e00-\u9fff]+\s*$/, '') || String(c || '');

  function vLine(S) {
    const m = new Map();
    S.forEach(x => lines(x.rp).forEach((v, l) => {
      if (!m.has(l)) m.set(l, { l, cut: 0, tcp: 0, sew: 0, iron: 0, pack: 0, items: [] });
      const o = m.get(l); ST.forEach(s => { o[s[0]] += v[s[0]]; });
      o.items.push(x.rp.contract + (x.rp.style ? ' / ' + x.rp.style : ''));
    }));
    const L = [...m.values()].sort((a, b) => String(a.l).localeCompare(String(b.l), undefined, { numeric: true }));
    if (!L.length) return '<div class="em">គ្មានទិន្នន័យសម្រាប់ថ្ងៃ ' + fdt(day) + '</div>';
    const body = L.map(o => '<tr><td class="l"><b>' + E(o.l) + '</b></td>' + ST.map(s => '<td>' + F(o[s[0]]) + '</td>').join('') + '<td class="l" style="color:var(--mut);font-size:.8rem">' + E([...new Set(o.items)].join(', ')) + '</td></tr>').join('');
    const tot = p => L.reduce((s, o) => s + o[p], 0);
    return '<div class="wrap"><table style="min-width:640px"><thead><tr><th class="l">Line</th>' + ST.map(s => '<th>' + s[1] + '</th>').join('') + '<th class="l">Contract / Style</th></tr></thead><tbody>' + body +
      '</tbody><tfoot><tr><td class="l"><b>សរុប</b></td>' + ST.map(s => '<td><b>' + F(tot(s[0])) + '</b></td>').join('') + '<td></td></tr></tfoot></table></div>';
  }

  function draw() {
    const b = dlg.querySelector('.ms-b'), keep = b.scrollTop, fq = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.f === 'q';
    const ql = q.trim().toLowerCase();
    const S = list.map(stat).filter(x => !ql || (x.rp.contract + ' ' + x.rp.style + ' ' + x.rp.po).toLowerCase().includes(ql))
      .sort((a, b) => (b.al.length - a.al.length) || (b.wipT - a.wipT));
    b.innerHTML = head() + cards(S) + '<div style="height:10px"></div>' + (view === 'line' ? vLine(S) : vFlow(S));
    b.scrollTop = keep;
    if (fq) { const i = b.querySelector('[data-f=q]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }

  function mk() {
    if (dlg) return;
    css();
    dlg = document.createElement('dialog'); dlg.id = 'mesDlg';
    dlg.innerHTML = '<div class="ms-h"><span>🏭 MES · ត្រួតពិនិត្យលំហូរផលិតកម្ម</span><button type="button" data-a="close">បិទ</button></div><div class="ms-b"></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', e => {
      const t = e.target.closest('[data-a]'); if (!t) return;
      const a = t.dataset.a;
      if (a === 'close') dlg.close();
      else if (a === 'today') { day = tod(); draw(); }
      else if (a === 'v') { view = t.dataset.v; draw(); }
      else if (a === 'sel') { sel = sel === t.dataset.id ? '' : t.dataset.id; draw(); }
    });
    dlg.addEventListener('input', e => { if (e.target.dataset.f === 'q') { q = e.target.value; draw(); } });
    dlg.addEventListener('change', e => { if (e.target.dataset.f === 'day' && DRE.test(e.target.value)) { day = e.target.value; draw(); } });
  }

  window.openMes = function () {
    mk(); load();
    if (!day) day = lastDate() || tod();
    if (sel && !list.some(r => r.id === sel)) sel = '';
    draw();
    if (!dlg.open) dlg.showModal();
  };
})();
