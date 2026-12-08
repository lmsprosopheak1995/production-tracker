/* 🏭 MES — ផ្ទាំងត្រួតពិនិត្យលំហូរផលិតកម្មតាមដំណាក់កាល (Manufacturing Execution)
   - មុខងារដាច់ដោយឡែក: អានតែទិន្នន័យពី key `prod_rpt` (Upload Daily Report) · មិនកែ rows / daily / Archive
   - បង្ហាញ: Plan → Cutting → TCP → Sewing → Ironing → Packing · WIP រវាងដំណាក់កាល · ចំណុចរាំងស្ទះ · Reject · ផលិតកម្មតាម Line
   - បន្ថែម: គោលដៅ Sewing ប្រចាំថ្ងៃតាម Line · កំណត់ត្រាម៉ាស៊ីន/Line ឈប់ (Downtime) · ប៉ាន់ស្មានថ្ងៃបញ្ចប់ (ETA) · Export Excel
   - បន្ថែមទី២: ភ្ជាប់ Shipment តាម PO (អានតែប៉ុណ្ណោះពី Supabase table mes_shipments) · ក្រាហ្វ Downtime · គោលដៅ Sewing/ថ្ងៃ តាម Contract
   - បន្ថែមទី៣: ផ្ទាំងព្រមាន (រួម) · ផ្ទាំង Reject + ក្រាហ្វ · ក្រាហ្វ Sewing vs គោលដៅ · ចម្លងសង្ខេប MES (សម្រាប់ផ្ញើក្រុម)
   - បន្ថែមទី៤: ផ្ទាំង «ក្រុម · ពណ៌» — ជ្រើស ក្រុមកាត់ (ពី Cutting piece/TCP) / ក្រុមបើកក្រណាត់ (Cutting) / ក្រុមដេរ / ទាំងអស់ · បង្ហាញចំនួន (បើកក្រណាត់ / ដេរ) និងពណ៌នីមួយៗ (ថ្ងៃដែលបានជ្រើស ឬសរុបទាំងអស់)
   - ទិន្នន័យគោលដៅ/Downtime រក្សាក្នុង localStorage key `prod_mes` (រួមជាមួយ Cloud sync ដូចទិន្នន័យ prod ផ្សេង)
   - បើកពីម៉ឺនុយចំហៀង «MES» (openMes()) */
(function () {
  const KEY = 'prod_rpt';
  const ST = [['cut', 'Cutting'], ['tcp', 'TCP'], ['sew', 'Sewing'], ['iron', 'Ironing'], ['pack', 'Packing']];
  /* WIP = ដំណាក់កាលមុន − ដំណាក់កាលបន្ទាប់ */
  const WP = [['cut', 'tcp', 'Cut→TCP'], ['tcp', 'sew', 'TCP→Sew'], ['sew', 'iron', 'Sew→Iron'], ['iron', 'pack', 'Iron→Pack']];
  const RJ = 3; /* % Reject ដែលព្រមាន */
  let curS = [], dlg = null, list = [], day = '', view = 'flow', sel = '', q = '';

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

  let gq = '', gs = 'tcp', per = 'day', note = '', noteT = null, alN = 0, M = { tg: {}, ct: {}, dt: [] }, ships = [], shipSt = '', pk = {};
  function loadM() { try { const o = JSON.parse(localStorage.getItem('prod_mes') || 'null'); if (o && typeof o === 'object') M = { tg: o.tg && typeof o.tg === 'object' ? o.tg : {}, ct: o.ct && typeof o.ct === 'object' ? o.ct : {}, dt: Array.isArray(o.dt) ? o.dt : [] }; } catch (e) { M = { tg: {}, ct: {}, dt: [] }; } }
  function saveM() { try { localStorage.setItem('prod_mes', JSON.stringify(M)); return true; } catch (e) { uiAlert('រក្សាទុកមិនបាន (browser ពេញ)'); return false; } }
  /* ---------- Shipment (អានតែប៉ុណ្ណោះ) ---------- */
  async function loadShip() {
    const c = window.cloudSupa;
    if (!c) { shipSt = 'no'; return; }
    try {
      const r = await c.from('mes_shipments').select('po_no,qty,status,ship_date');
      if (r.error) { shipSt = 'err'; ships = []; return; }
      ships = r.data || []; shipSt = 'ok';
    } catch (e) { shipSt = 'err'; ships = []; }
  }
  function shipOf(po) {
    const o = { shipped: 0, planned: 0, last: '' };
    ships.forEach(x => {
      if (String(x.po_no || '').trim() !== po) return;
      if (x.status === 'planned') o.planned += n(x.qty);
      else { o.shipped += n(x.qty); if (x.ship_date > o.last) o.last = x.ship_date; }
    });
    return o;
  }
  function calcPk() {
    pk = {};
    list.forEach(rp => { const po = String(rp.po || '').trim(); if (po) pk[po] = (pk[po] || 0) + sum(rp, 'pack', () => 1); });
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
    if (rp.upd) { const ag = Math.round((new Date(day + 'T00:00:00') - new Date(rp.upd + 'T00:00:00')) / 864e5); if (ag > 2) al.push('Report មិនទាន់ update ' + ag + ' ថ្ងៃ (ចុងក្រោយ ' + fdt(rp.upd) + ')'); }
    const rr = pc(t.rej, t.sew);
    if (rr != null && rr > RJ) al.push('Reject ' + rr + '% (> ' + RJ + '%)');
    /* ETA: ចំនួន Sewing ដែលនៅសល់ ÷ មធ្យម Sewing ក្នុង ៣ ថ្ងៃចុងក្រោយដែលមានទិន្នន័យ */
    const sd = {}; (rp.proc.sew || []).forEach(e => { if (e.d <= day) sd[e.d] = (sd[e.d] || 0) + n(e.t); });
    const l3 = Object.keys(sd).sort().slice(-3), avg = l3.length ? l3.reduce((a, k) => a + sd[k], 0) / l3.length : 0;
    const left = Math.max(0, plan - t.sew), eta = !plan ? null : !left ? 0 : avg ? Math.ceil(left / avg) : null;
    const po = String(rp.po || '').trim(), sh = po && shipSt === 'ok' ? shipOf(po) : null, ready = sh ? (pk[po] || 0) - sh.shipped : null;
    if (sh && sh.shipped > (pk[po] || 0)) al.push('Shipment (' + F(sh.shipped) + ') លើស Packing (' + F(pk[po] || 0) + ') — PO ' + po);
    const ctg = n(M.ct[rp.id]), tdays = ctg && left ? Math.ceil(left / ctg) : null;
    return { po, sh, ready, ctg, tdays, eta, avg, left, rp, t, d, plan, wip, bn, al, rr, has, wipT: wip.reduce((s, w) => s + w.v, 0) };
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
      '<button type="button" data-a="v" data-v="gc" class="ms-tab' + (view === 'gc' ? ' on' : '') + '">ក្រុម · ពណ៌</button>' +
      '<button type="button" data-a="v" data-v="al" class="ms-tab' + (view === 'al' ? ' on' : '') + '">⚠ ព្រមាន' + (alN ? ' (' + alN + ')' : '') + '</button>' +
      '<button type="button" data-a="v" data-v="rj" class="ms-tab' + (view === 'rj' ? ' on' : '') + '">Reject</button>' +
      '<button type="button" data-a="v" data-v="dt" class="ms-tab' + (view === 'dt' ? ' on' : '') + '">Downtime</button>' +
      '<button type="button" data-a="xl">⬇ Excel</button>' +
      '<button type="button" data-a="cp" title="ចម្លងសង្ខេបប្រចាំថ្ងៃ ដើម្បី paste ទៅក្រុម Telegram / Zalo">📋 ចម្លងសង្ខេប</button>' +
      '<span style="font-size:.8rem;color:var(--ok,#157f5b)">' + E(note) + '</span>' +
      '<span style="font-size:.78rem;color:var(--mut)">' + (shipSt === 'ok' ? '🚚 Shipment ភ្ជាប់ (' + ships.length + ')' : shipSt === 'no' ? '🚚 Shipment មិនទាន់ភ្ជាប់' : shipSt === 'err' ? '🚚 Shipment: ទាញមិនបាន' : '🚚 កំពុងភ្ជាប់...') + '</span>' +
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
      ST.map(x => '<th>' + x[1] + '</th>').join('') + '<th>Reject</th><th>WIP</th><th>រាំងស្ទះ</th><th>ថ្ងៃនេះ Sew</th><th>គោលដៅ/ថ្ងៃ</th><th>% គោលដៅ</th><th>ETA Sew</th><th>ដឹកហើយ</th><th>ត្រៀមដឹក</th><th>ពិនិត្យ</th>';
    const body = S.map(x => {
      const r = x.rp, on = sel === r.id;
      return '<tr class="mr' + (on ? ' on' : '') + '" data-a="sel" data-id="' + E(r.id) + '">' +
        '<td class="l"><b>' + E(r.contract) + '</b></td><td class="l">' + E(r.style) + '</td><td class="l">' + E(r.po) + '</td><td>' + F(x.plan) + '</td>' +
        ST.map(s => '<td>' + bar(x.t[s[0]], x.plan) + ' <small style="color:var(--mut)">' + pcs(pc(x.t[s[0]], x.plan)) + '</small></td>').join('') +
        '<td' + (x.rr != null && x.rr > RJ ? ' class="bn"' : '') + '>' + F(x.t.rej) + (x.rr != null ? ' <small>(' + x.rr + '%)</small>' : '') + '</td>' +
        '<td class="wp">' + F(x.wipT) + '</td>' +
        '<td' + (x.bn ? ' class="bn"' : '') + '>' + (x.bn ? E(x.bn.lb) + ' · ' + F(x.bn.v) : '–') + '</td>' +
        '<td>' + F(x.d.sew) + '</td>' +
        '<td><input type="number" min="0" style="width:84px" data-f="ct" data-id="' + E(r.id) + '" value="' + (x.ctg || '') + '" placeholder="គោលដៅ"></td>' +
        '<td' + (x.ctg && x.d.sew < x.ctg ? ' class="wp"' : '') + '>' + (x.ctg ? pcs(pc(x.d.sew, x.ctg)) : '–') + '</td>' +
        '<td title="នៅសល់ ' + F(x.left) + ' · មធ្យម ' + F(Math.round(x.avg)) + '/ថ្ងៃ">' + (x.eta == null ? '–' : x.eta === 0 ? '✔' : '~' + x.eta + ' ថ្ងៃ') + (x.tdays != null ? '<br><small style="color:var(--mut)">តាមគោលដៅ ~' + x.tdays + '</small>' : '') + '</td>' +
        '<td title="Shipment តាម PO ' + E(x.po) + '">' + (x.sh ? F(x.sh.shipped) + (x.sh.planned ? ' <small style="color:var(--mut)">(+' + F(x.sh.planned) + ' ផែនការ)</small>' : '') : '–') + '</td>' +
        '<td' + (x.ready != null && x.ready > 0 ? ' class="wp"' : '') + ' title="Packing − ដឹកហើយ (រាប់តាម PO)">' + (x.ready == null ? '–' : x.ready < 0 ? '⚠ ' + F(x.ready) : F(x.ready)) + '</td>' +
        '<td>' + (x.al.length ? '⚠ ' + x.al.length : '<span style="color:var(--mut)">–</span>') + '</td></tr>';
    }).join('');
    const cur = S.find(x => x.rp.id === sel);
    return '<div class="wrap"><table style="min-width:1560px"><thead><tr>' + th + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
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
      (x.sh ? '<div style="font-size:.8rem;color:var(--mut);margin-bottom:6px">🚚 PO ' + E(x.po) + ': ដឹកហើយ ' + F(x.sh.shipped) + ' · ផែនការដឹក ' + F(x.sh.planned) + (x.sh.last ? ' · ដឹកចុងក្រោយ ' + fdt(x.sh.last) : '') + ' · ត្រៀមដឹក (Pack−ដឹក) ' + F(x.ready) + '</div>' : '') +
      '<div class="wrap"><table style="min-width:640px"><thead><tr><th class="l">Color</th><th>Plan</th>' + ST.map(s => '<th>' + s[1] + '</th>').join('') + '<th>Reject</th></tr></thead><tbody>' + (colRows || '<tr><td colspan="8" class="em">គ្មាន Color</td></tr>') + '</tbody></table></div>' +
      '<h4>៧ ថ្ងៃចុងក្រោយ (ដល់ ' + fdt(day) + ')</h4>' +
      '<div class="wrap"><table style="min-width:560px"><thead><tr><th class="l">ថ្ងៃ</th>' + ST.map(s => '<th>' + s[1] + '</th>').join('') + '<th>Reject</th></tr></thead><tbody>' + dRows + '</tbody></table></div>';
  }
  const short = c => String(c || '').replace(/\s*[\u4e00-\u9fff]+\s*$/, '') || String(c || '');

  const dtMin = l => M.dt.filter(x => x.d === day && String(x.l) === String(l)).reduce((a, x) => a + n(x.m), 0);
  function lineAgg(S) {
    const m = new Map();
    S.forEach(x => lines(x.rp).forEach((v, l) => {
      if (!m.has(l)) m.set(l, { l, cut: 0, tcp: 0, sew: 0, iron: 0, pack: 0, items: [] });
      const o = m.get(l); ST.forEach(s => { o[s[0]] += v[s[0]]; });
      o.items.push(x.rp.contract + (x.rp.style ? ' / ' + x.rp.style : ''));
    }));
    Object.keys(M.tg).forEach(l => { if (!m.has(l)) m.set(l, { l, cut: 0, tcp: 0, sew: 0, iron: 0, pack: 0, items: [] }); });
    M.dt.filter(x => x.d === day).forEach(x => { const l = String(x.l); if (!m.has(l)) m.set(l, { l, cut: 0, tcp: 0, sew: 0, iron: 0, pack: 0, items: [] }); });
    const L = [...m.values()].sort((a, b) => String(a.l).localeCompare(String(b.l), undefined, { numeric: true }));
    return L;
  }
  function vLine(S) {
    const L = lineAgg(S);
    if (!L.length) return '<div class="em">គ្មានទិន្នន័យសម្រាប់ថ្ងៃ ' + fdt(day) + '</div>';
    const body = L.map(o => {
      const tg = n(M.tg[o.l]), r = pc(o.sew, tg), dm = dtMin(o.l);
      return '<tr><td class="l"><b>' + E(o.l) + '</b></td>' + ST.map(s => '<td>' + F(o[s[0]]) + '</td>').join('') +
        '<td><input type="number" min="0" style="width:90px" data-f="tg" data-l="' + E(o.l) + '" value="' + (tg || '') + '" placeholder="គោលដៅ"></td>' +
        '<td' + (tg && r < 100 ? ' class="wp"' : '') + '>' + (tg ? pcs(r) : '–') + '</td>' +
        '<td' + (dm ? ' class="wp"' : '') + '>' + (dm ? F(dm) + ' នាទី' : '–') + '</td>' +
        '<td class="l" style="color:var(--mut);font-size:.8rem">' + E([...new Set(o.items)].join(', ')) + '</td></tr>';
    }).join('');
    const tot = p => L.reduce((s, o) => s + o[p], 0), tT = L.reduce((s, o) => s + n(M.tg[o.l]), 0);
    return '<div style="font-size:.8rem;color:var(--mut);margin-bottom:6px">វាយលេខគោលដៅ Sewing (ក្នុងមួយថ្ងៃ) ក្នុងប្រអប់ — រក្សាទុកដោយស្វ័យប្រវត្តិ ហើយប្រើសម្រាប់គ្រប់ថ្ងៃ</div>' +
      '<div class="wrap"><table style="min-width:860px"><thead><tr><th class="l">Line</th>' + ST.map(s => '<th>' + s[1] + '</th>').join('') + '<th>គោលដៅ Sew</th><th>% គោលដៅ</th><th>Downtime</th><th class="l">Contract / Style</th></tr></thead><tbody>' + body +
      '</tbody><tfoot><tr><td class="l"><b>សរុប</b></td>' + ST.map(s => '<td><b>' + F(tot(s[0])) + '</b></td>').join('') + '<td><b>' + F(tT) + '</b></td><td><b>' + (tT ? pcs(pc(tot('sew'), tT)) : '–') + '</b></td><td><b>' + F(L.reduce((a, o) => a + dtMin(o.l), 0)) + ' នាទី</b></td><td></td></tr></tfoot></table></div>' +
      '<h4>Sewing ១៤ ថ្ងៃ ធៀបគោលដៅសរុបតាម Line</h4><div style="overflow-x:auto">' + (() => { const ds = days14(); return barSvg(ds, ds.map(d => list.reduce((a, rp) => a + sum(rp, 'sew', e => e.d === d), 0)), 'var(--ac,#2563eb)', 'pcs', tT); })() + '</div>';
  }

  /* ក្រុមកាត់ / ក្រុមដេរ / ទាំងពីរ × ពណ៌ : Cutting (បើកក្រណាត់) · TCP · Sewing (ដេរ) */
  const GL = { cut: 'Cutting (បើកក្រណាត់)', tcp: 'Cutting piece (TCP)', sew: 'Sewing (ដេរ)' };
  const gStages = () => (gs === 'both' ? ['cut', 'tcp', 'sew'] : [gs]);
  const gName = () => (gs === 'tcp' ? 'ក្រុមកាត់' : gs === 'cut' ? 'ក្រុមបើកក្រណាត់' : gs === 'sew' ? 'ក្រុមដេរ' : 'ក្រុម / Line');
  function colAgg(S) {
    const m = new Map(), ok = e => per === 'all' || e.d === day;
    S.forEach(x => gStages().forEach(p => (x.rp.proc[p] || []).forEach(e => {
      if (!ok(e)) return;
      const l = String(e.l || '–'), k = l + '|' + x.rp.id + '|' + e.c;
      if (!m.has(k)) m.set(k, { l, rp: x.rp, c: e.c || '–', cut: 0, tcp: 0, sew: 0 });
      m.get(k)[p] += n(e.t);
    })));
    return [...m.values()].sort((a, b) => String(a.l).localeCompare(String(b.l), undefined, { numeric: true }) || String(a.rp.contract).localeCompare(String(b.rp.contract)) || String(a.c).localeCompare(String(b.c)));
  }
  function vGroup(S) {
    const gl = gq.trim().toLowerCase(), G0 = colAgg(S), G = gl ? G0.filter(o => (String(o.l) + ' ' + String(o.c)).toLowerCase().includes(gl)) : G0, st = gStages(), one = st.length === 1, p1 = st[0];
    const btn = (a, v, cur, t) => '<button type="button" data-a="' + a + '" data-v="' + v + '" class="ms-tab' + (cur === v ? ' on' : '') + '">' + t + '</button>';
    const tb = '<div class="ms-bar">' + btn('gs', 'tcp', gs, 'ក្រុមកាត់ (Cutting piece)') + btn('gs', 'cut', gs, 'ក្រុមបើកក្រណាត់') + btn('gs', 'sew', gs, 'ក្រុមដេរ') + btn('gs', 'both', gs, 'ទាំងអស់') +
      '<span style="width:14px"></span>' + btn('per', 'day', per, 'ថ្ងៃ ' + fdt(day)) + btn('per', 'all', per, 'សរុបទាំងអស់') +
      '<input type="search" data-f="gq" placeholder="ស្វែងរកក្រុម / ពណ៌" value="' + E(gq) + '" style="width:190px"></div>';
    if (!G.length) return tb + '<div class="em">' + (gl && G0.length ? 'រកមិនឃើញ «' + E(gq) + '»' : 'គ្មានទិន្នន័យ' + (per === 'day' ? 'សម្រាប់ថ្ងៃ ' + fdt(day) : '')) + '</div>';
    const by = new Map(); G.forEach(o => { if (!by.has(o.l)) by.set(o.l, []); by.get(o.l).push(o); });
    const T = f => G.reduce((a, o) => a + o[f], 0), cols = new Set(G.map(o => o.c)).size;
    const cd = (v, l) => '<div><b>' + v + '</b><span>' + l + '</span></div>';
    const planC = o => { const c = (o.rp.col || []).find(x => x.color === o.c); return c ? n(c.planT) : 0; };
    const doneC = o => sum(o.rp, p1, e => e.c === o.c);
    const nc = one ? 5 : 6;
    let body = '';
    by.forEach((arr, l) => {
      const s = f => arr.reduce((a, o) => a + o[f], 0), cn = new Set(arr.map(o => o.c)).size;
      body += '<tr style="background:rgba(37,99,235,.10)"><td class="l" colspan="2"><b>' + gName() + ' ' + E(l) + '</b> · ' + cn + ' ពណ៌</td>' +
        (one ? '<td><b>' + F(s(p1)) + '</b></td><td></td><td></td>' : '<td><b>' + F(s('cut')) + '</b></td><td><b>' + F(s('tcp')) + '</b></td><td><b>' + F(s('sew')) + '</b></td><td><b>' + pcs(pc(s('sew'), s('cut'))) + '</b></td>') + '</tr>';
      arr.forEach(o => {
        body += '<tr><td class="l">' + E(o.rp.contract) + (o.rp.style ? ' · ' + E(o.rp.style) : '') + '</td><td class="l">' + E(o.c) + '</td>' +
          (one ? '<td>' + F(o[p1]) + '</td><td>' + F(planC(o)) + '</td><td title="សរុបគ្រប់ក្រុម ' + F(doneC(o)) + ' / Plan ' + F(planC(o)) + '">' + pcs(pc(doneC(o), planC(o))) + '</td>'
            : '<td>' + F(o.cut) + '</td><td>' + F(o.tcp) + '</td><td>' + F(o.sew) + '</td><td>' + pcs(pc(o.sew, o.cut)) + '</td>') + '</tr>';
      });
    });
    const head = one ? '<th>' + GL[p1] + '</th><th>Plan ពណ៌</th><th>% សរុប/Plan</th>' : '<th>' + GL.cut + '</th><th>' + GL.tcp + '</th><th>' + GL.sew + '</th><th>% ដេរ/កាត់</th>';
    const foot = one ? '<td><b>' + F(T(p1)) + '</b></td><td></td><td></td>' : '<td><b>' + F(T('cut')) + '</b></td><td><b>' + F(T('tcp')) + '</b></td><td><b>' + F(T('sew')) + '</b></td><td><b>' + pcs(pc(T('sew'), T('cut'))) + '</b></td>';
    return tb + '<div class="sum">' + cd(by.size, gName()) + cd(cols, 'ពណ៌') + (one ? cd(F(T(p1)), GL[p1] + ' សរុប') : cd(F(T('cut')), GL.cut) + cd(F(T('sew')), GL.sew)) + '</div>' +
      (one ? '<div style="font-size:.78rem;color:var(--mut);margin-bottom:6px">«% សរុប/Plan» រាប់ពីគ្រប់ក្រុម និងគ្រប់ថ្ងៃ សម្រាប់ពណ៌នោះក្នុង Contract នោះ</div>' : '') +
      '<div class="wrap"><table style="min-width:720px"><thead><tr><th class="l">Contract / Style</th><th class="l">ពណ៌</th>' + head + '</tr></thead><tbody>' + body +
      '</tbody><tfoot><tr><td class="l" colspan="2"><b>សរុប</b></td>' + foot + '</tr></tfoot></table></div>';
  }

  function days14() { const ds = []; for (let j = 13; j >= 0; j--) { const d = new Date((day || tod()) + 'T00:00:00'); d.setDate(d.getDate() - j); ds.push(ymd(d)); } return ds; }
  function barSvg(ds, vs, color, unit, tgt) {
    const mx = Math.max(1, tgt || 0, ...vs), H = 130, bw = 24, W = ds.length * 44 + 20, ty = tgt ? H - tgt / mx * H + 14 : 0;
    return '<svg viewBox="0 0 ' + W + ' ' + (H + 34) + '" style="width:100%;max-width:700px;height:auto" role="img">' +
      ds.map((d, j) => { const x = 10 + j * 44, h = vs[j] / mx * H; return '<rect x="' + x + '" y="' + (H - h + 14) + '" width="' + bw + '" height="' + h + '" rx="3" fill="' + color + '"><title>' + fdt(d) + ' · ' + F(vs[j]) + ' ' + unit + '</title></rect>' +
        (vs[j] ? '<text x="' + (x + bw / 2) + '" y="' + (H - h + 10) + '" text-anchor="middle" font-size="10" fill="var(--tx,#000)">' + F(vs[j]) + '</text>' : '') +
        '<text x="' + (x + bw / 2) + '" y="' + (H + 30) + '" text-anchor="middle" font-size="10" fill="var(--mut,#888)">' + d.slice(8) + '/' + d.slice(5, 7) + '</text>'; }).join('') +
      (tgt ? '<line x1="0" x2="' + W + '" y1="' + ty + '" y2="' + ty + '" stroke="var(--ok,#157f5b)" stroke-dasharray="4 3"/><text x="' + (W - 2) + '" y="' + (ty - 3) + '" text-anchor="end" font-size="10" fill="var(--ok,#157f5b)">គោលដៅ ' + F(tgt) + '</text>' : '') + '</svg>';
  }
  const goBtn = id => ' data-a="goflow" data-id="' + E(id) + '" class="mr"';

  function vAlert(S) {
    const A = S.filter(x => x.al.length);
    const LL = lineAgg(S).filter(o => n(M.tg[o.l]) && pc(o.sew, n(M.tg[o.l])) < 80);
    const CC = S.filter(x => x.ctg && x.d.sew < x.ctg * 0.8);
    const aH = A.length ? '<div class="wrap"><table style="min-width:520px"><thead><tr><th class="l">Contract / Style</th><th class="l">ការព្រមាន</th></tr></thead><tbody>' +
      A.map(x => '<tr' + goBtn(x.rp.id) + '><td class="l"><b>' + E(x.rp.contract) + '</b> · ' + E(x.rp.style) + (x.po ? ' · PO ' + E(x.po) : '') + '</td><td class="l">' + x.al.map(a => '<div class="al">⚠ ' + E(a) + '</div>').join('') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="em">✔ មិនមានការព្រមាន</div>';
    const lH = LL.length ? '<div class="wrap"><table style="min-width:420px"><thead><tr><th class="l">Line</th><th>Sewing</th><th>គោលដៅ</th><th>%</th><th>Downtime</th></tr></thead><tbody>' +
      LL.map(o => '<tr><td class="l"><b>' + E(o.l) + '</b></td><td>' + F(o.sew) + '</td><td>' + F(M.tg[o.l]) + '</td><td class="wp">' + pcs(pc(o.sew, n(M.tg[o.l]))) + '</td><td>' + (dtMin(o.l) ? F(dtMin(o.l)) + ' នាទី' : '–') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="em">✔ គ្មាន Line ក្រោម 80% នៃគោលដៅ (ឬមិនទាន់កំណត់គោលដៅ)</div>';
    const cH = CC.length ? '<div class="wrap"><table style="min-width:420px"><thead><tr><th class="l">Contract / Style</th><th>Sewing</th><th>គោលដៅ</th><th>%</th></tr></thead><tbody>' +
      CC.map(x => '<tr' + goBtn(x.rp.id) + '><td class="l"><b>' + E(x.rp.contract) + '</b> · ' + E(x.rp.style) + '</td><td>' + F(x.d.sew) + '</td><td>' + F(x.ctg) + '</td><td class="wp">' + pcs(pc(x.d.sew, x.ctg)) + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="em">✔ គ្មាន Contract ក្រោម 80% នៃគោលដៅ (ឬមិនទាន់កំណត់គោលដៅ)</div>';
    return '<h4 style="margin-top:0">ការព្រមាន Contract (' + A.length + ')</h4>' + aH + '<h4>Line ក្រោម 80% នៃគោលដៅ · ' + fdt(day) + '</h4>' + lH + '<h4>Contract ក្រោម 80% នៃគោលដៅ · ' + fdt(day) + '</h4>' + cH;
  }

  function vRej(S) {
    const ds = days14(), vs = ds.map(d => list.reduce((a, rp) => a + sum(rp, 'rej', e => e.d === d), 0));
    const R = S.filter(x => x.t.rej || x.t.sew).sort((a, b) => (b.rr || 0) - (a.rr || 0));
    const tr = R.reduce((a, x) => a + x.t.rej, 0), ts = R.reduce((a, x) => a + x.t.sew, 0);
    const body = R.map(x => '<tr' + goBtn(x.rp.id) + '><td class="l"><b>' + E(x.rp.contract) + '</b></td><td class="l">' + E(x.rp.style) + '</td><td>' + F(x.t.sew) + '</td><td>' + F(x.t.rej) + '</td><td' + (x.rr != null && x.rr > RJ ? ' class="bn"' : '') + '>' + (x.rr == null ? '–' : x.rr + '%') + '</td><td>' + F(x.d.rej) + '</td></tr>').join('');
    return '<div class="sum"><div><b>' + F(tr) + '</b><span>Reject សរុប</span></div><div><b>' + pcs(pc(tr, ts)) + '</b><span>Reject / Sewing សរុប</span></div><div><b>' + F(vs[13]) + '</b><span>Reject ថ្ងៃ ' + fdt(day) + '</span></div></div>' +
      '<h4 style="margin-top:0">Reject ១៤ ថ្ងៃ ដល់ ' + fdt(day) + '</h4>' + (vs.some(v => v) ? '<div style="overflow-x:auto">' + barSvg(ds, vs, 'var(--bad,#dc2626)', 'pcs') + '</div>' : '<div class="em">មិនទាន់មាន Reject ក្នុង ១៤ ថ្ងៃចុងក្រោយ</div>') +
      '<h4>តាម Contract (តម្រៀប Reject % ខ្ពស់មុន · ព្រមាន > ' + RJ + '%)</h4>' +
      (R.length ? '<div class="wrap"><table style="min-width:560px"><thead><tr><th class="l">Contract</th><th class="l">Style</th><th>Sewing</th><th>Reject</th><th>Reject %</th><th>Reject ថ្ងៃនេះ</th></tr></thead><tbody>' + body + '</tbody></table></div>' : '<div class="em">គ្មានទិន្នន័យ</div>');
  }

  function copySum(S) {
    const tot = p => S.reduce((s, x) => s + x.d[p], 0), L = lineAgg(S), dm = M.dt.filter(x => x.d === day).reduce((a, x) => a + n(x.m), 0);
    const t = ['📊 MES · ' + fdt(day), 'Cutting ' + F(tot('cut')) + ' · Sewing ' + F(tot('sew')) + ' · Ironing ' + F(tot('iron')) + ' · Packing ' + F(tot('pack')),
      'WIP ' + F(S.reduce((s, x) => s + x.wipT, 0)) + ' · Reject ' + F(tot('rej')) + ' · Downtime ' + F(dm) + ' នាទី'];
    const ln = L.filter(o => o.sew || n(M.tg[o.l])).map(o => 'Line ' + o.l + ': ' + F(o.sew) + (n(M.tg[o.l]) ? '/' + F(M.tg[o.l]) + ' (' + pcs(pc(o.sew, n(M.tg[o.l]))) + ')' : '') + (dtMin(o.l) ? ' · ឈប់ ' + dtMin(o.l) + 'នាទី' : ''));
    if (ln.length) t.push('', 'Sewing តាម Line:', ...ln);
    const A = S.filter(x => x.al.length);
    if (A.length) t.push('', '⚠ ត្រូវពិនិត្យ ' + A.length + ':', ...A.slice(0, 8).map(x => '• ' + x.rp.contract + (x.rp.style ? '/' + x.rp.style : '') + ' — ' + x.al[0]));
    const bn = S.filter(x => x.bn).slice(0, 5);
    if (bn.length) t.push('', 'រាំងស្ទះ:', ...bn.map(x => '• ' + x.rp.contract + ' — ' + x.bn.lb + ' ' + F(x.bn.v)));
    const txt = t.join('\n');
    const ok = () => { note = '✔ បានចម្លង'; clearTimeout(noteT); noteT = setTimeout(() => { note = ''; if (dlg.open) draw(); }, 2200); draw(); };
    const fb = () => { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { uiAlert(txt); } ta.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fb); else fb();
  }

  function dtChart() {
    const ds = []; for (let j = 13; j >= 0; j--) { const d = new Date((day || tod()) + 'T00:00:00'); d.setDate(d.getDate() - j); ds.push(ymd(d)); }
    const vs = ds.map(d => M.dt.filter(x => x.d === d).reduce((a, x) => a + n(x.m), 0)), mx = Math.max(1, ...vs), H = 130, bw = 24;
    if (!vs.some(v => v)) return '<div class="em">មិនទាន់មានកំណត់ត្រា Downtime ក្នុង ១៤ ថ្ងៃចុងក្រោយ</div>';
    const svg = '<svg viewBox="0 0 ' + (ds.length * 44 + 20) + ' ' + (H + 34) + '" style="width:100%;max-width:700px;height:auto" role="img" aria-label="Downtime ១៤ ថ្ងៃ">' +
      ds.map((d, j) => { const x = 10 + j * 44, h = vs[j] / mx * H; return '<rect x="' + x + '" y="' + (H - h + 14) + '" width="' + bw + '" height="' + h + '" rx="3" fill="var(--warn,#b45309)"><title>' + fdt(d) + ' · ' + F(vs[j]) + ' នាទី</title></rect>' +
        (vs[j] ? '<text x="' + (x + bw / 2) + '" y="' + (H - h + 10) + '" text-anchor="middle" font-size="10" fill="var(--tx,#000)">' + vs[j] + '</text>' : '') +
        '<text x="' + (x + bw / 2) + '" y="' + (H + 30) + '" text-anchor="middle" font-size="10" fill="var(--mut,#888)">' + d.slice(8) + '/' + d.slice(5, 7) + '</text>'; }).join('') + '</svg>';
    const rg = M.dt.filter(x => x.d >= ds[0] && x.d <= ds[13]), grp = (f) => { const o = {}; rg.forEach(x => { const k = f(x) || '–'; o[k] = (o[k] || 0) + n(x.m); }); return Object.keys(o).sort((a, b) => o[b] - o[a]).slice(0, 6).map(k => [k, o[k]]); };
    const hb = (arr, pre) => { const m = Math.max(1, ...arr.map(a => a[1])); return arr.map(a => '<div style="display:flex;align-items:center;gap:8px;margin:3px 0"><span style="width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + E(a[0]) + '">' + pre + E(a[0]) + '</span><div style="flex:1;background:var(--bd,#ddd);height:10px;border-radius:5px"><i style="display:block;height:100%;width:' + Math.round(a[1] / m * 100) + '%;background:var(--warn,#b45309);border-radius:5px"></i></div><b style="min-width:70px;text-align:right">' + F(a[1]) + ' នាទី</b></div>').join(''); };
    return '<div class="x-sc" style="overflow-x:auto">' + svg + '</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px;margin-top:8px"><div><b>មូលហេតុ (១៤ ថ្ងៃ)</b>' + hb(grp(x => x.r), '') + '</div><div><b>តាម Line (១៤ ថ្ងៃ)</b>' + hb(grp(x => x.l), 'Line ') + '</div></div>';
  }

  function vDown() {
    const all = M.dt.filter(x => x.d === day), tot = all.reduce((a, x) => a + n(x.m), 0);
    const by = {}; all.forEach(x => { const k = x.r || '–'; by[k] = (by[k] || 0) + n(x.m); });
    const rs = Object.keys(by).sort((a, b) => by[b] - by[a]);
    const rows = all.map(x => '<tr><td class="l"><b>' + E(x.l) + '</b></td><td>' + F(x.m) + '</td><td class="l">' + E(x.r) + '</td><td><button type="button" data-a="deldt" data-id="' + E(x.id) + '">🗑</button></td></tr>').join('');
    return '<h4 style="margin-top:0">កត់ត្រា Downtime · ' + fdt(day) + '</h4>' +
      '<div class="ms-bar"><input type="text" data-f="dl" placeholder="Line" style="width:80px"><input type="number" min="1" data-f="dm" placeholder="នាទី" style="width:90px"><input type="text" data-f="dr" placeholder="មូលហេតុ (ឧ. ម៉ាស៊ីនខូច, ខ្វះក្រណាត់)" style="flex:1;min-width:200px"><button type="button" class="p" data-a="adddt">+ បន្ថែម</button></div>' +
      '<div class="sum"><div><b>' + F(tot) + ' នាទី</b><span>សរុបថ្ងៃនេះ (' + (tot / 60).toFixed(1) + ' ម៉ោង)</span></div><div><b>' + all.length + '</b><span>ចំនួនករណី</span></div>' + (rs[0] ? '<div><b>' + E(rs[0]) + '</b><span>មូលហេតុធំជាងគេ · ' + F(by[rs[0]]) + ' នាទី</span></div>' : '') + '</div>' +
      '<div class="wrap"><table style="min-width:420px"><thead><tr><th class="l">Line</th><th>នាទី</th><th class="l">មូលហេតុ</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="4" class="em">មិនទាន់មានកំណត់ត្រាសម្រាប់ថ្ងៃនេះ</td></tr>') + '</tbody></table></div>' +
      '<h4>ក្រាហ្វ Downtime · ១៤ ថ្ងៃ ដល់ ' + fdt(day) + '</h4>' + dtChart();
  }

  function exportXl(S) {
    if (typeof XLSX === 'undefined') { uiAlert('មិនអាចផ្ទុក Excel library (ត្រូវការអ៊ីនធឺណិត)'); return; }
    if (!S.length) { uiAlert('គ្មានទិន្នន័យ'); return; }
    const H = ['Contract', 'Style', 'PO', 'Plan', ...ST.map(x => x[1]), 'Reject', 'Reject %', ...WP.map(w => 'WIP ' + w[2]), 'រាំងស្ទះ', 'Sew ថ្ងៃ ' + day, 'គោលដៅ/ថ្ងៃ', 'ETA Sew (ថ្ងៃ)', 'ដឹកហើយ (PO)', 'ត្រៀមដឹក'];
    const A = [H, ...S.map(x => [x.rp.contract, x.rp.style, x.rp.po, x.plan, ...ST.map(s => x.t[s[0]]), x.t.rej, x.rr == null ? '' : x.rr, ...x.wip.map(w => w.v), x.bn ? x.bn.lb : '', x.d.sew, x.ctg || '', x.eta == null ? '' : x.eta, x.sh ? x.sh.shipped : '', x.ready == null ? '' : x.ready])];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(A), 'MES');
    const dt = [['ថ្ងៃ', 'Line', 'នាទី', 'មូលហេតុ'], ...M.dt.slice().sort((a, b) => a.d.localeCompare(b.d)).map(x => [x.d, x.l, n(x.m), x.r])];
    if (dt.length > 1) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dt), 'Downtime');
    const G = colAgg(S), gst = gStages();
    if (G.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([[gName(), 'Contract', 'Style', 'ពណ៌', ...gst.map(p => GL[p]), per === 'day' ? 'ថ្ងៃ ' + day : 'សរុបទាំងអស់'], ...G.map(o => [o.l, o.rp.contract, o.rp.style, o.c, ...gst.map(p => o[p]), ''])]), gs === 'tcp' ? 'ក្រុមកាត់-ពណ៌' : gs === 'cut' ? 'ក្រុមបើកក្រណាត់-ពណ៌' : gs === 'sew' ? 'ក្រុមដេរ-ពណ៌' : 'ក្រុម-ពណ៌');
    XLSX.writeFile(wb, 'MES_' + day + '.xlsx');
  }

  function draw() {
    const b = dlg.querySelector('.ms-b'), keep = b.scrollTop, fq = document.activeElement && document.activeElement.dataset && ['q', 'gq'].includes(document.activeElement.dataset.f) ? document.activeElement.dataset.f : '';
    const ql = q.trim().toLowerCase();
    calcPk();
    const S = list.map(stat).filter(x => !ql || (x.rp.contract + ' ' + x.rp.style + ' ' + x.rp.po).toLowerCase().includes(ql))
      .sort((a, b) => (b.al.length - a.al.length) || (b.wipT - a.wipT));
    alN = S.filter(x => x.al.length).length;
    b.innerHTML = head() + cards(S) + '<div style="height:10px"></div>' + (view === 'line' ? vLine(S) : view === 'dt' ? vDown() : view === 'gc' ? vGroup(S) : view === 'al' ? vAlert(S) : view === 'rj' ? vRej(S) : vFlow(S));
    curS = S;
    b.scrollTop = keep;
    if (fq) { const i = b.querySelector('[data-f=' + fq + ']'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }

  function mk() {
    if (dlg) return;
    css();
    dlg = document.createElement('dialog'); dlg.id = 'mesDlg';
    dlg.innerHTML = '<div class="ms-h"><span>🏭 MES · ត្រួតពិនិត្យលំហូរផលិតកម្ម</span><button type="button" data-a="close">បិទ</button></div><div class="ms-b"></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', async e => {
      if (e.target.closest('input')) return;
      const t = e.target.closest('[data-a]'); if (!t) return;
      const a = t.dataset.a;
      if (a === 'close') dlg.close();
      else if (a === 'today') { day = tod(); draw(); }
      else if (a === 'v') { view = t.dataset.v; draw(); }
      else if (a === 'xl') exportXl(curS);
      else if (a === 'cp') copySum(curS);
      else if (a === 'gs') { gs = t.dataset.v; draw(); }
      else if (a === 'per') { per = t.dataset.v; draw(); }
      else if (a === 'goflow') { view = 'flow'; sel = t.dataset.id; draw(); }
      else if (a === 'adddt') {
        const g = f => dlg.querySelector('[data-f=' + f + ']'), l = g('dl').value.trim(), m = n(g('dm').value), r = g('dr').value.trim();
        if (!l || m <= 0) { uiAlert('សូមបញ្ចូល Line និងចំនួននាទី'); return; }
        M.dt.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), d: day, l, m, r });
        if (saveM()) draw(); else M.dt.pop();
      }
      else if (a === 'deldt') { if (!await uiConfirm('លុបកំណត់ត្រានេះ?')) return; M.dt = M.dt.filter(x => x.id !== t.dataset.id); saveM(); draw(); }
      else if (a === 'sel') { sel = sel === t.dataset.id ? '' : t.dataset.id; draw(); }
    });
    dlg.addEventListener('input', e => { const f = e.target.dataset.f; if (f === 'q') { q = e.target.value; draw(); } else if (f === 'gq') { gq = e.target.value; draw(); } });
    dlg.addEventListener('change', e => {
      if (e.target.dataset.f === 'ct') { const v = n(e.target.value), id = e.target.dataset.id; if (v > 0) M.ct[id] = v; else delete M.ct[id]; saveM(); draw(); return; }
      if (e.target.dataset.f === 'tg') { const v = n(e.target.value); if (v > 0) M.tg[e.target.dataset.l] = v; else delete M.tg[e.target.dataset.l]; saveM(); draw(); return; }
      if (e.target.dataset.f === 'day' && DRE.test(e.target.value)) { day = e.target.value; draw(); }
    });
  }

  window.openMes = function () {
    mk(); load(); loadM();
    if (!day) day = lastDate() || tod();
    if (sel && !list.some(r => r.id === sel)) sel = '';
    shipSt = ''; draw();
    if (!dlg.open) dlg.showModal();
    loadShip().then(() => { if (dlg.open) draw(); });
  };
})();
