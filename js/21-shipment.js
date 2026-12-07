/* Shipment តាម PO — ទិន្នន័យ PO មកពីជួរក្នុងប្រព័ន្ធ, Shipment រក្សាក្នុង Supabase (mes_shipments) */
(function () {
  const T = 'mes_shipments';
  const ST = { planned: 'ផែនការ', shipped: 'បានដឹក', delivered: 'ដល់គោលដៅ' };
  const TR = { sea: 'ផ្លូវទឹក', air: 'ផ្លូវអាកាស', land: 'ផ្លូវគោក' };
  const PS = { none: ['មិនទាន់ដឹក', 'oth'], part: ['ដឹកខ្លះ', 'run'], done: ['ដឹកគ្រប់', 'end'], over: ['លើសបរិមាណ', 'bad'] };
  let ships = [], cur = '', q = '', fil = '', msgT = null, dlg = null, frm = null, editId = null;

  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = v => +v || 0, fmt = v => n(v).toLocaleString();
  const db = () => window.cloudSupa || null;
  const fdate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (s || '–'); };
  const today = () => { const d = new Date(), p = x => String(x).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };

  function css() {
    if (document.getElementById('shStyle')) return;
    const s = document.createElement('style');
    s.id = 'shStyle';
    s.textContent =
      '#shipDlg{border:0;padding:0;margin:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;background:var(--bg,#f3f4f6);color:var(--tx,inherit)}' +
      '#shipDlg[open]{display:flex;flex-direction:column}' +
      '#shipDlg .sh-h{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 20px;background:var(--card,#fff);border-bottom:1px solid var(--bd,#ddd);font-weight:700;font-size:1.05rem}' +
      '#shipDlg .sh-b{flex:1;overflow:auto;padding:16px 20px}' +
      '#shipDlg .sh-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}' +
      '#shipDlg .sh-bar input,#shipDlg .sh-bar select{height:34px}' +
      '#shipDlg .sh-msg{min-height:20px;margin-bottom:8px;font-size:.85rem}' +
      '#shipDlg .pgb{display:inline-block;width:90px;height:8px;border-radius:4px;background:var(--bd,#ddd);overflow:hidden;vertical-align:middle;margin-right:6px}' +
      '#shipDlg .pgb i{display:block;height:100%;background:var(--ac,#2563eb)}' +
      '#shipDlg tr.po{cursor:pointer}' +
      '#shipDlg td.l,#shipDlg th.l{text-align:left}' +
      '#shipForm{max-width:560px;width:94%}';
    document.head.appendChild(s);
  }

  /* ---------- ទិន្នន័យ ---------- */
  function aggregate() {
    const m = new Map();
    const get = po => { if (!m.has(po)) m.set(po, { po, items: [], plan: 0, sew: 0, shipped: 0, planned: 0, last: '', cnt: 0 }); return m.get(po); };
    (typeof rows !== 'undefined' ? rows : []).forEach(r => {
      const po = String(r.po || '').trim(); if (!po) return;
      const o = get(po); o.items.push(r); o.plan += n(r.plan); o.sew += n(r.sew);
    });
    ships.forEach(s => {
      const o = get(s.po_no); o.cnt++;
      if (s.status === 'planned') o.planned += n(s.qty); else o.shipped += n(s.qty);
      if (s.status !== 'planned' && s.ship_date > o.last) o.last = s.ship_date;
    });
    m.forEach(o => {
      o.bal = o.plan - o.shipped;
      o.pct = o.plan ? o.shipped / o.plan * 100 : 0;
      o.st = !o.shipped && !o.planned ? 'none' : (o.plan && o.shipped > o.plan) ? 'over' : (o.plan && o.shipped === o.plan) ? 'done' : 'part';
    });
    return [...m.values()].sort((a, b) => a.po.localeCompare(b.po, undefined, { numeric: true }));
  }

  async function load() {
    const c = db(); if (!c) { say('សូម login ជាមុន (Supabase មិនទាន់ភ្ជាប់)', 1); return; }
    const { data, error } = await c.from(T).select('*').order('ship_date', { ascending: false });
    if (error) { console.warn(error); say(/relation|does not exist|schema cache/i.test(error.message) ? 'មិនទាន់មាន table — សូម run sql/mes_shipment.sql ក្នុង Supabase' : 'ទាញទិន្នន័យមិនបាន៖ ' + error.message, 1); return; }
    ships = data || []; say('');
  }

  function say(t, bad) {
    const el = dlg && dlg.querySelector('.sh-msg'); if (!el) return;
    el.textContent = t || ''; el.style.color = bad ? 'var(--bad,#c00)' : 'var(--ok,#157f5b)';
    clearTimeout(msgT); if (t && !bad) msgT = setTimeout(() => { el.textContent = ''; }, 2500);
  }

  /* ---------- បង្ហាញ ---------- */
  function draw() {
    const body = dlg.querySelector('.sh-b'), all = aggregate();
    dlg.querySelector('.sh-t').textContent = cur ? '🚚 Shipment · PO ' + cur : '🚚 Shipment តាម PO';
    const keep = dlg.querySelector('.sh-msg') ? dlg.querySelector('.sh-msg').textContent : '';
    if (cur) { body.innerHTML = '<div class="sh-msg"></div>' + detail(all.find(o => o.po === cur)); }
    else { body.innerHTML = '<div class="sh-msg"></div>' + list(all); }
    const mEl = body.querySelector('.sh-msg'); if (mEl && keep) mEl.textContent = keep;
  }

  function list(all) {
    const f = all.filter(o => (!q || o.po.toLowerCase().includes(q) || o.items.some(r => String(r.ut || '').toLowerCase().includes(q) || String(r.style || '').toLowerCase().includes(q))) && (!fil || o.st === fil));
    const T1 = f.reduce((a, o) => a + o.plan, 0), T2 = f.reduce((a, o) => a + o.shipped, 0), T3 = f.reduce((a, o) => a + o.planned, 0);
    const card = (v, t) => '<div><b>' + v + '</b><span>' + t + '</span></div>';
    const rowsH = f.map(o => {
      const ut = [...new Set(o.items.map(r => r.ut))].filter(Boolean), sty = [...new Set(o.items.map(r => r.style))].filter(Boolean);
      const [pl, pc] = PS[o.st];
      return '<tr class="po" data-a="open" data-po="' + E(o.po) + '"><td class="l"><b>' + E(o.po) + '</b></td><td class="l" title="' + E(ut.join(', ')) + '">' + (ut.length > 1 ? E(ut[0]) + ' +' + (ut.length - 1) : E(ut[0] || '–')) + '</td><td class="l">' + E(sty.slice(0, 2).join(', ') || '–') + '</td><td>' + fmt(o.plan) + '</td><td>' + fmt(o.sew) + '</td><td>' + fmt(o.shipped) + '</td><td>' + (o.planned ? fmt(o.planned) : '–') + '</td><td class="' + (o.bal < 0 ? 'neg' : '') + '">' + fmt(o.bal) + '</td><td><span class="pgb"><i style="width:' + Math.min(100, o.pct) + '%"></i></span>' + Math.round(o.pct) + '%</td><td><span class="pill ' + pc + '">' + pl + '</span></td><td>' + fdate(o.last) + '</td><td><button type="button" data-a="open" data-po="' + E(o.po) + '">មើល</button></td></tr>';
    }).join('');
    return '<div class="sum">' + card(f.length, 'ចំនួន PO') + card(fmt(T1), 'Order Plan សរុប') + card(fmt(T2), 'ដឹករួចសរុប') + card(fmt(T1 - T2), 'នៅសល់ត្រូវដឹក') + card(fmt(T3), 'ផែនការដឹក (មិនទាន់ចេញ)') + '</div>' +
      '<div class="sh-bar"><input id="shQ" type="search" placeholder="ស្វែងរក PO / Contract / Style..." value="' + E(q) + '">' +
      '<select id="shF"><option value="">ស្ថានភាពទាំងអស់</option>' + Object.keys(PS).map(k => '<option value="' + k + '"' + (fil === k ? ' selected' : '') + '>' + PS[k][0] + '</option>').join('') + '</select>' +
      '<button type="button" data-a="new">+ Shipment ថ្មី</button><button type="button" data-a="xls">📊 Excel</button><button type="button" data-a="reload">🔄 ទាញថ្មី</button></div>' +
      '<div class="wrap" style="max-height:none"><table style="min-width:980px"><thead><tr><th class="l">PO</th><th class="l">Contract</th><th class="l">Style</th><th>Order Plan</th><th>Sewing</th><th>ដឹករួច</th><th>ផែនការដឹក</th><th>នៅសល់</th><th>% ដឹក</th><th>ស្ថានភាព</th><th>ដឹកចុងក្រោយ</th><th></th></tr></thead><tbody>' +
      (rowsH || '<tr><td colspan="12" style="padding:30px;color:var(--mut)">មិនមាន PO — បញ្ចូលលេខ PO ក្នុងជួរផលិតកម្ម ឬ Upload Template ដែលមាន PO</td></tr>') + '</tbody></table></div>';
  }

  function detail(o) {
    if (!o) { cur = ''; return ''; }
    const my = ships.filter(s => s.po_no === o.po);
    const [pl, pc] = PS[o.st];
    const card = (v, t) => '<div><b>' + v + '</b><span>' + t + '</span></div>';
    const items = o.items.map(r => '<tr><td>' + E(r.line) + '</td><td class="l">' + E(r.ut) + '</td><td class="l">' + E(r.style) + '</td><td>' + fmt(r.plan) + '</td><td>' + fmt(r.inq) + '</td><td>' + fmt(r.sew) + '</td><td>' + fdate(r.fin || '') + '</td></tr>').join('');
    const sh = my.map(s => '<tr><td class="l"><b>' + E(s.shipment_no) + '</b></td><td>' + fdate(s.ship_date) + '</td><td>' + fmt(s.qty) + '</td><td>' + (s.cartons == null ? '–' : fmt(s.cartons)) + '</td><td class="l">' + E(s.invoice_no || '–') + '</td><td class="l">' + E(s.container_no || '–') + '</td><td>' + E(TR[s.transport] || '–') + '</td><td class="l">' + E(s.destination || '–') + '</td><td><span class="pill ' + (s.status === 'planned' ? 'oth' : 'run') + '">' + ST[s.status] + '</span></td><td class="l">' + E(s.remark || '') + '</td><td style="white-space:nowrap"><button type="button" data-a="edit" data-id="' + E(s.id) + '">✎</button> <button type="button" data-a="del" data-id="' + E(s.id) + '">🗑</button></td></tr>').join('');
    return '<div class="sh-bar"><button type="button" data-a="back">← ត្រឡប់ទៅបញ្ជី PO</button><button type="button" class="p" data-a="new">+ បន្ថែម Shipment</button></div>' +
      '<div class="sum">' + card(fmt(o.plan), 'Order Plan') + card(fmt(o.sew), 'Sewing (ផលិតរួច)') + card(fmt(o.shipped), 'ដឹករួច') + card(fmt(o.bal), 'នៅសល់ត្រូវដឹក') + card('<span class="pill ' + pc + '">' + pl + '</span>', 'ស្ថានភាព PO') + '</div>' +
      '<div class="dh" style="margin:10px 0 6px">Contract ក្នុង PO នេះ</div><div class="wrap" style="max-height:none"><table style="min-width:640px"><thead><tr><th>Line</th><th class="l">Contract</th><th class="l">Style</th><th>Order Plan</th><th>Input</th><th>Sewing</th><th>Finish</th></tr></thead><tbody>' + (items || '<tr><td colspan="7" style="color:var(--mut);padding:14px">គ្មានជួរក្នុងផែនការ (អាចត្រូវបាន Archive)</td></tr>') + '</tbody></table></div>' +
      '<div class="dh" style="margin:16px 0 6px">ប្រវត្តិ Shipment (' + my.length + ')</div><div class="wrap" style="max-height:none"><table style="min-width:900px"><thead><tr><th class="l">Shipment</th><th>ថ្ងៃដឹក</th><th>ចំនួន</th><th>កេស</th><th class="l">Invoice</th><th class="l">Container/BL</th><th>ដឹកជញ្ជូន</th><th class="l">គោលដៅ</th><th>ស្ថានភាព</th><th class="l">កំណត់ចំណាំ</th><th></th></tr></thead><tbody>' + (sh || '<tr><td colspan="11" style="color:var(--mut);padding:14px">មិនទាន់មាន Shipment</td></tr>') + '</tbody></table></div>';
  }

  /* ---------- Form ---------- */
  function ensureForm() {
    if (frm) return frm;
    frm = document.createElement('dialog'); frm.id = 'shipForm';
    frm.innerHTML = '<div style="font-weight:600;margin-bottom:10px" id="sfT"></div><div class="g">' +
      '<label>PO<input id="sf_po"></label><label>Shipment No<input id="sf_no"></label>' +
      '<label>ថ្ងៃដឹក<input id="sf_date" type="date"></label><label>ចំនួន (pcs)<input id="sf_qty" type="number" min="1"></label>' +
      '<label>ចំនួនកេស<input id="sf_ct" type="number" min="0"></label><label>Invoice No<input id="sf_inv"></label>' +
      '<label>Container / BL / AWB<input id="sf_cn"></label><label>ដឹកជញ្ជូន<select id="sf_tr"><option value="">–</option><option value="sea">ផ្លូវទឹក</option><option value="air">ផ្លូវអាកាស</option><option value="land">ផ្លូវគោក</option></select></label>' +
      '<label>គោលដៅ<input id="sf_dest"></label><label>ស្ថានភាព<select id="sf_st"><option value="planned">ផែនការ</option><option value="shipped">បានដឹក</option><option value="delivered">ដល់គោលដៅ</option></select></label>' +
      '<label class="f">កំណត់ចំណាំ<input id="sf_rm"></label></div>' +
      '<div id="sfM" style="color:var(--bad,#c00);font-size:.82rem;min-height:18px;margin-top:6px"></div>' +
      '<div class="ft"><button type="button" id="sfC">បោះបង់</button><button type="button" class="p" id="sfS">រក្សាទុក</button></div>';
    document.body.appendChild(frm);
    frm.querySelector('#sfC').onclick = () => frm.close();
    frm.querySelector('#sfS').onclick = saveForm;
    return frm;
  }
  const V = id => frm.querySelector('#' + id);

  function openForm(id) {
    ensureForm(); editId = id || null;
    const s = id ? ships.find(x => x.id === id) : null;
    V('sfT').textContent = s ? 'កែ Shipment' : 'Shipment ថ្មី';
    V('sf_po').value = s ? s.po_no : cur;
    V('sf_po').readOnly = !!cur && !s;
    const k = ships.filter(x => x.po_no === (V('sf_po').value || '')).length + 1;
    V('sf_no').value = s ? s.shipment_no : (cur ? cur + '-S' + String(k).padStart(2, '0') : '');
    V('sf_date').value = s ? s.ship_date : today();
    V('sf_qty').value = s ? s.qty : '';
    V('sf_ct').value = s && s.cartons != null ? s.cartons : '';
    V('sf_inv').value = s ? s.invoice_no || '' : '';
    V('sf_cn').value = s ? s.container_no || '' : '';
    V('sf_tr').value = s ? s.transport || '' : '';
    V('sf_dest').value = s ? s.destination || '' : '';
    V('sf_st').value = s ? s.status : 'planned';
    V('sf_rm').value = s ? s.remark || '' : '';
    V('sfM').textContent = '';
    frm.showModal();
  }

  async function saveForm() {
    const c = db(), m = V('sfM'); m.textContent = '';
    if (!c) { m.textContent = 'សូម login ជាមុន'; return; }
    const po = V('sf_po').value.trim(), no = V('sf_no').value.trim(), qty = n(V('sf_qty').value);
    if (!po) { m.textContent = 'សូមបញ្ចូលលេខ PO'; return; }
    if (!no) { m.textContent = 'សូមបញ្ចូល Shipment No'; return; }
    if (qty <= 0) { m.textContent = 'ចំនួនត្រូវធំជាង 0'; return; }
    const o = aggregate().find(x => x.po === po);
    if (o && o.plan) {
      const other = ships.filter(s => s.po_no === po && s.id !== editId && s.status !== 'planned').reduce((a, s) => a + n(s.qty), 0);
      if (V('sf_st').value !== 'planned' && other + qty > o.plan && !confirm('ចំនួនដឹកសរុប (' + fmt(other + qty) + ') លើសពី Order Plan (' + fmt(o.plan) + ')។ បន្តរក្សាទុក?')) return;
    }
    const rec = { shipment_no: no, po_no: po, ship_date: V('sf_date').value || today(), qty, cartons: V('sf_ct').value === '' ? null : n(V('sf_ct').value), invoice_no: V('sf_inv').value.trim() || null, container_no: V('sf_cn').value.trim() || null, transport: V('sf_tr').value || null, destination: V('sf_dest').value.trim() || null, status: V('sf_st').value, remark: V('sf_rm').value.trim() || null };
    const b = V('sfS'); b.disabled = true;
    const r = editId ? await c.from(T).update(rec).eq('id', editId) : await c.from(T).insert(rec);
    b.disabled = false;
    if (r.error) { m.textContent = 'រក្សាទុកមិនបាន៖ ' + r.error.message; return; }
    frm.close(); await load(); draw(); say('✔ បានរក្សាទុក');
  }

  async function del(id) {
    const s = ships.find(x => x.id === id); if (!s || !confirm('លុប Shipment ' + s.shipment_no + '?')) return;
    const { error } = await db().from(T).delete().eq('id', id);
    if (error) { say('លុបមិនបាន៖ ' + error.message, 1); return; }
    await load(); draw(); say('✔ បានលុប');
  }

  function xls() {
    if (typeof XLSX === 'undefined') { say('មិនមាន library Excel', 1); return; }
    const data = ships.map(s => ({ PO: s.po_no, 'Shipment No': s.shipment_no, 'ថ្ងៃដឹក': s.ship_date, 'ចំនួន': s.qty, 'កេស': s.cartons, Invoice: s.invoice_no, 'Container/BL': s.container_no, 'ដឹកជញ្ជូន': TR[s.transport] || '', 'គោលដៅ': s.destination, 'ស្ថានភាព': ST[s.status], 'កំណត់ចំណាំ': s.remark }));
    const sum = aggregate().map(o => ({ PO: o.po, 'Order Plan': o.plan, Sewing: o.sew, 'ដឹករួច': o.shipped, 'ផែនការដឹក': o.planned, 'នៅសល់': o.bal, '% ដឹក': Math.round(o.pct), 'ស្ថានភាព': PS[o.st][0] }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sum), 'PO Summary');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'Shipments');
    XLSX.writeFile(wb, 'shipment-by-po-' + today() + '.xlsx');
  }

  /* ---------- បើក ---------- */
  function build() {
    css();
    if (dlg) return dlg;
    dlg = document.createElement('dialog'); dlg.id = 'shipDlg';
    dlg.innerHTML = '<div class="sh-h"><span class="sh-t"></span><button type="button" data-a="close" aria-label="បិទ">✕ បិទ</button></div><div class="sh-b"></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'close') dlg.close();
      else if (a === 'open') { cur = b.dataset.po; draw(); }
      else if (a === 'back') { cur = ''; draw(); }
      else if (a === 'new') openForm();
      else if (a === 'edit') openForm(b.dataset.id);
      else if (a === 'del') del(b.dataset.id);
      else if (a === 'xls') xls();
      else if (a === 'reload') load().then(draw);
    });
    dlg.addEventListener('input', e => {
      if (e.target.id === 'shQ') { q = e.target.value.trim().toLowerCase(); const p = e.target.selectionStart; draw(); const i = dlg.querySelector('#shQ'); if (i) { i.focus(); i.setSelectionRange(p, p); } }
    });
    dlg.addEventListener('change', e => { if (e.target.id === 'shF') { fil = e.target.value; draw(); } });
    return dlg;
  }

  window.openShip = async function () {
    build(); cur = ''; draw();
    if (!dlg.open) dlg.showModal();
    say('កំពុងទាញ Shipment...');
    await load(); draw();
  };
})();
