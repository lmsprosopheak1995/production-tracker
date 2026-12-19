/* Shipment តាម PO — ទិន្នន័យ PO មកពីជួរក្នុងប្រព័ន្ធ, Shipment រក្សាក្នុង Supabase (mes_shipments) */
(function () {
  const T = 'mes_shipments';
  const ST = { planned: 'ផែនការ', shipped: 'បានដឹក', delivered: 'ដល់គោលដៅ' };
  const TR = { sea: 'ផ្លូវទឹក', air: 'ផ្លូវអាកាស', land: 'ផ្លូវគោក' };
  const PS = { none: ['មិនទាន់ដឹក', 'oth'], part: ['ដឹកខ្លះ', 'run'], done: ['ដឹកគ្រប់', 'end'], over: ['លើសបរិមាណ', 'bad'] };
  let ships = [], info = new Map(), cur = '', q = '', fil = '', cli = '', msgT = null, dlg = null, frm = null, ifrm = null, editId = null, noInfo = false;

  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = v => +v || 0, fmt = v => n(v).toLocaleString();
  const db = () => window.cloudSupa || null;
  const lab = o => o.type === 'sub' ? (o.client || 'រោងចក្រផ្សេង') : 'ផលិតខ្លួនឯង';
  const money = (v, c) => (Math.round(v * 100) / 100).toLocaleString() + ' ' + c;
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
      const i = info.get(o.po);
      o.type = i ? i.work_type : 'own'; o.client = i ? i.client || '' : ''; o.price = i && i.unit_price != null ? n(i.unit_price) : 0; o.cur = i ? i.currency || 'USD' : 'USD'; o.irem = i ? i.remark || '' : '';
      o.income = o.shipped * o.price;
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
    ships = data || [];
    const r2 = await c.from('mes_po_info').select('*');
    noInfo = !!r2.error; info = new Map((r2.data || []).map(x => [x.po_no, x]));
    say(noInfo ? 'ចំណាំ៖ មិនទាន់មាន table mes_po_info — run sql/mes_subcontract.sql ដើម្បីកត់ត្រារោងចក្រម្ចាស់ការងារ' : '', noInfo);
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
    const f = all.filter(o => (!q || o.po.toLowerCase().includes(q) || o.items.some(r => String(r.ut || '').toLowerCase().includes(q) || String(r.style || '').toLowerCase().includes(q))) && (!fil || o.st === fil) && (!cli || (cli === '__own' ? o.type !== 'sub' : (o.type === 'sub' && o.client === cli))));
    const T1 = f.reduce((a, o) => a + o.plan, 0), T2 = f.reduce((a, o) => a + o.shipped, 0), T3 = f.reduce((a, o) => a + o.planned, 0);
    const card = (v, t) => '<div><b>' + v + '</b><span>' + t + '</span></div>';
    const incM = {}; f.forEach(o => { if (o.income) incM[o.cur] = (incM[o.cur] || 0) + o.income; });
    const inc = Object.keys(incM).map(k => money(incM[k], k)).join(' · ');
    const clients = [...new Set([...info.values()].filter(x => x.work_type === 'sub' && x.client).map(x => x.client))].sort();
    const rowsH = f.map(o => {
      const ut = [...new Set(o.items.map(r => r.ut))].filter(Boolean), sty = [...new Set(o.items.map(r => r.style))].filter(Boolean);
      const [pl, pc] = PS[o.st];
      return '<tr class="po" data-a="open" data-po="' + E(o.po) + '"><td class="l"><b>' + E(o.po) + '</b></td><td class="l">' + (o.type === 'sub' ? '🏭 ' : '') + E(lab(o)) + '</td><td class="l" title="' + E(ut.join(', ')) + '">' + (ut.length > 1 ? E(ut[0]) + ' +' + (ut.length - 1) : E(ut[0] || '–')) + '</td><td class="l">' + E(sty.slice(0, 2).join(', ') || '–') + '</td><td>' + fmt(o.plan) + '</td><td>' + fmt(o.sew) + '</td><td>' + fmt(o.shipped) + '</td><td>' + (o.planned ? fmt(o.planned) : '–') + '</td><td class="' + (o.bal < 0 ? 'neg' : '') + '">' + fmt(o.bal) + '</td><td><span class="pgb"><i style="width:' + Math.min(100, o.pct) + '%"></i></span>' + Math.round(o.pct) + '%</td><td><span class="pill ' + pc + '">' + pl + '</span></td><td>' + fdate(o.last) + '</td><td><button type="button" data-a="open" data-po="' + E(o.po) + '">មើល</button></td></tr>';
    }).join('');
    return '<div class="sum">' + card(f.length, 'ចំនួន PO') + card(fmt(T1), 'Order Plan សរុប') + card(fmt(T2), 'ដឹករួចសរុប') + card(fmt(T1 - T2), 'នៅសល់ត្រូវដឹក') + card(fmt(T3), 'ផែនការដឹក (មិនទាន់ចេញ)') + (inc ? card(inc, 'ចំណូលថ្លៃដេរ (ដឹករួច)') : '') + '</div>' +
      '<div class="sh-bar"><input id="shQ" type="search" placeholder="ស្វែងរក PO / Contract / Style..." value="' + E(q) + '">' +
      '<select id="shF"><option value="">ស្ថានភាពទាំងអស់</option>' + Object.keys(PS).map(k => '<option value="' + k + '"' + (fil === k ? ' selected' : '') + '>' + PS[k][0] + '</option>').join('') + '</select>' +
      '<select id="shC"><option value="">ម្ចាស់ការងារទាំងអស់</option><option value="__own"' + (cli === '__own' ? ' selected' : '') + '>ផលិតខ្លួនឯង</option>' + clients.map(c => '<option value="' + E(c) + '"' + (cli === c ? ' selected' : '') + '>🏭 ' + E(c) + '</option>').join('') + '</select>' +
      '<button type="button" data-a="new">+ Shipment ថ្មី</button><button type="button" data-a="upo" title="នាំចូល PO ពី Excel (PO, ចំនួន, ថ្ងៃដឹក) ជា Shipment">⬆ Upload PO</button><button type="button" data-a="xls">📊 Excel</button><button type="button" data-a="reload">🔄 ទាញថ្មី</button></div>' +
      '<div class="wrap" style="max-height:none"><table style="min-width:1080px"><thead><tr><th class="l">PO</th><th class="l">ម្ចាស់ការងារ</th><th class="l">Contract</th><th class="l">Style</th><th>Order Plan</th><th>Sewing</th><th>ដឹករួច</th><th>ផែនការដឹក</th><th>នៅសល់</th><th>% ដឹក</th><th>ស្ថានភាព</th><th>ដឹកចុងក្រោយ</th><th></th></tr></thead><tbody>' +
      (rowsH || '<tr><td colspan="13" style="padding:30px;color:var(--mut)">មិនមាន PO — បញ្ចូលលេខ PO ក្នុងជួរផលិតកម្ម ឬ Upload Template ដែលមាន PO</td></tr>') + '</tbody></table></div>';
  }

  function detail(o) {
    if (!o) { cur = ''; return ''; }
    const my = ships.filter(s => s.po_no === o.po);
    const [pl, pc] = PS[o.st];
    const card = (v, t) => '<div><b>' + v + '</b><span>' + t + '</span></div>';
    const items = o.items.map(r => '<tr><td>' + E(r.line) + '</td><td class="l">' + E(r.ut) + '</td><td class="l">' + E(r.style) + '</td><td>' + fmt(r.plan) + '</td><td>' + fmt(r.inq) + '</td><td>' + fmt(r.sew) + '</td><td>' + fdate(r.fin || '') + '</td></tr>').join('');
    const sh = my.map(s => '<tr><td class="l"><b>' + E(s.shipment_no) + '</b></td><td>' + fdate(s.ship_date) + '</td><td>' + fmt(s.qty) + '</td><td>' + (s.cartons == null ? '–' : fmt(s.cartons)) + '</td><td class="l">' + E(s.invoice_no || '–') + '</td><td class="l">' + E(s.container_no || '–') + '</td><td>' + E(TR[s.transport] || '–') + '</td><td class="l">' + E(s.destination || '–') + '</td><td><span class="pill ' + (s.status === 'planned' ? 'oth' : 'run') + '">' + ST[s.status] + '</span></td><td class="l">' + E(s.remark || '') + '</td><td style="white-space:nowrap"><button type="button" data-a="edit" data-id="' + E(s.id) + '">✎</button> <button type="button" data-a="del" data-id="' + E(s.id) + '">🗑</button></td></tr>').join('');
    return '<div class="sh-bar"><button type="button" data-a="back">← ត្រឡប់ទៅបញ្ជី PO</button><button type="button" data-a="info">✎ ព័ត៌មាន PO / ម្ចាស់ការងារ</button><button type="button" class="p" data-a="new">+ បន្ថែម Shipment</button></div>' +
      '<div class="sum">' + card(E(lab(o)), o.type === 'sub' ? 'ដេរជួយរោងចក្រ' : 'ប្រភេទការងារ') + (o.price ? card(money(o.income, o.cur), 'ចំណូលថ្លៃដេរ (' + o.price + '/ដុំ)') : '') + card(fmt(o.plan), 'Order Plan') + card(fmt(o.sew), 'Sewing (ផលិតរួច)') + card(fmt(o.shipped), 'ដឹករួច') + card(fmt(o.bal), 'នៅសល់ត្រូវដឹក') + card('<span class="pill ' + pc + '">' + pl + '</span>', 'ស្ថានភាព PO') + '</div>' +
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
    const oo = aggregate().find(x => x.po === (V('sf_po').value || ''));
    V('sf_dest').value = s ? s.destination || '' : (oo && oo.type === 'sub' ? oo.client : '');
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
      if (V('sf_st').value !== 'planned' && other + qty > o.plan && !await uiConfirm('ចំនួនដឹកសរុប (' + fmt(other + qty) + ') លើសពី Order Plan (' + fmt(o.plan) + ')។ បន្តរក្សាទុក?')) return;
    }
    const rec = { shipment_no: no, po_no: po, ship_date: V('sf_date').value || today(), qty, cartons: V('sf_ct').value === '' ? null : n(V('sf_ct').value), invoice_no: V('sf_inv').value.trim() || null, container_no: V('sf_cn').value.trim() || null, transport: V('sf_tr').value || null, destination: V('sf_dest').value.trim() || null, status: V('sf_st').value, remark: V('sf_rm').value.trim() || null };
    const b = V('sfS'); b.disabled = true;
    const r = editId ? await c.from(T).update(rec).eq('id', editId) : await c.from(T).insert(rec);
    b.disabled = false;
    if (r.error) { m.textContent = 'រក្សាទុកមិនបាន៖ ' + r.error.message; return; }
    frm.close(); await load(); draw(); say('✔ បានរក្សាទុក');
  }

  async function del(id) {
    const s = ships.find(x => x.id === id); if (!s || !await uiConfirm('លុប Shipment ' + s.shipment_no + '?')) return;
    const { error } = await db().from(T).delete().eq('id', id);
    if (error) { say('លុបមិនបាន៖ ' + error.message, 1); return; }
    await load(); draw(); say('✔ បានលុប');
  }

  function xls() {
    if (typeof XLSX === 'undefined') { say('មិនមាន library Excel', 1); return; }
    const data = ships.map(s => ({ PO: s.po_no, 'Shipment No': s.shipment_no, 'ថ្ងៃដឹក': s.ship_date, 'ចំនួន': s.qty, 'កេស': s.cartons, Invoice: s.invoice_no, 'Container/BL': s.container_no, 'ដឹកជញ្ជូន': TR[s.transport] || '', 'គោលដៅ': s.destination, 'ស្ថានភាព': ST[s.status], 'កំណត់ចំណាំ': s.remark }));
    const sum = aggregate().map(o => ({ PO: o.po, 'ម្ចាស់ការងារ': lab(o), 'ថ្លៃដេរ/ដុំ': o.price || '', 'រូបិយប័ណ្ណ': o.price ? o.cur : '', 'ចំណូល': o.income ? Math.round(o.income * 100) / 100 : '', 'Order Plan': o.plan, Sewing: o.sew, 'ដឹករួច': o.shipped, 'ផែនការដឹក': o.planned, 'នៅសល់': o.bal, '% ដឹក': Math.round(o.pct), 'ស្ថានភាព': PS[o.st][0] }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sum), 'PO Summary');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'Shipments');
    XLSX.writeFile(wb, 'shipment-by-po-' + today() + '.xlsx');
  }

  /* ---------- ព័ត៌មាន PO (ម្ចាស់ការងារ / ថ្លៃដេរ) ---------- */
  function ensureInfo() {
    if (ifrm) return ifrm;
    ifrm = document.createElement('dialog'); ifrm.id = 'shipInfo'; ifrm.style.maxWidth = '480px'; ifrm.style.width = '94%';
    ifrm.innerHTML = '<div style="font-weight:600;margin-bottom:10px" id="ifT"></div><div class="g">' +
      '<label class="f">ប្រភេទការងារ<select id="if_type"><option value="own">ផលិតខ្លួនឯង</option><option value="sub">🏭 ដេរជួយរោងចក្រផ្សេង</option></select></label>' +
      '<label class="f">ឈ្មោះរោងចក្រម្ចាស់ការងារ<input id="if_client" list="shCl"></label><datalist id="shCl"></datalist>' +
      '<label>ថ្លៃដេរ / ១ ដុំ<input id="if_price" type="number" min="0" step="0.0001"></label>' +
      '<label>រូបិយប័ណ្ណ<select id="if_cur"><option>USD</option><option>KHR</option><option>CNY</option></select></label>' +
      '<label class="f">កំណត់ចំណាំ<input id="if_rm"></label></div>' +
      '<div id="ifM" style="color:var(--bad,#c00);font-size:.82rem;min-height:18px;margin-top:6px"></div>' +
      '<div class="ft"><button type="button" id="ifC">បោះបង់</button><button type="button" class="p" id="ifS">រក្សាទុក</button></div>';
    document.body.appendChild(ifrm);
    ifrm.querySelector('#ifC').onclick = () => ifrm.close();
    ifrm.querySelector('#ifS').onclick = saveInfo;
    return ifrm;
  }
  const I = id => ifrm.querySelector('#' + id);

  function openInfo() {
    if (!cur) return;
    ensureInfo();
    if (noInfo) { I('ifM').textContent = 'សូម run sql/mes_subcontract.sql ក្នុង Supabase ជាមុន'; }
    else I('ifM').textContent = '';
    const i = info.get(cur) || {};
    I('ifT').textContent = 'ព័ត៌មាន PO ' + cur;
    I('if_type').value = i.work_type || 'own';
    I('if_client').value = i.client || '';
    I('if_price').value = i.unit_price == null ? '' : i.unit_price;
    I('if_cur').value = i.currency || 'USD';
    I('if_rm').value = i.remark || '';
    I('shCl').innerHTML = [...new Set([...info.values()].map(x => x.client).filter(Boolean))].map(c => '<option value="' + E(c) + '">').join('');
    ifrm.showModal();
  }

  async function saveInfo() {
    const c = db(), m = I('ifM'); m.textContent = '';
    if (!c) { m.textContent = 'សូម login ជាមុន'; return; }
    const type = I('if_type').value, client = I('if_client').value.trim();
    if (type === 'sub' && !client) { m.textContent = 'សូមបញ្ចូលឈ្មោះរោងចក្រម្ចាស់ការងារ'; return; }
    const rec = { po_no: cur, work_type: type, client: type === 'sub' ? client : null, unit_price: I('if_price').value === '' ? null : n(I('if_price').value), currency: I('if_cur').value, remark: I('if_rm').value.trim() || null, updated_at: new Date().toISOString() };
    const b = I('ifS'); b.disabled = true;
    const r = await c.from('mes_po_info').upsert(rec, { onConflict: 'po_no' });
    b.disabled = false;
    if (r.error) { m.textContent = 'រក្សាទុកមិនបាន៖ ' + r.error.message; return; }
    ifrm.close(); await load(); draw(); say('✔ បានរក្សាទុក');
  }

  /* ---------- Upload PO (Excel) → Shipment ---------- */
  const PF = [['po', 'PO *'], ['qty', 'ចំនួន *'], ['date', 'ថ្ងៃដឹក'], ['no', 'Shipment No'], ['dest', 'គោលដៅ'], ['ct', 'កេស'], ['inv', 'Invoice'], ['cn', 'Container/BL'], ['tr', 'ដឹកជញ្ជូន'], ['st', 'ស្ថានភាព'], ['rm', 'កំណត់ចំណាំ']];
  const PA = {
    po: [[/^(po|purchaseorder|pono|ponumber|订单号|采购单|采购订单|po号)/]],
    qty: [[/shipqty|shipmentqty|shipquantity|出货数|发货数|交货数|交货量/], [/qty|quantity|pcs|pieces|数量|件数|订单数|订量|ចំនួន/, /unitprice|price|amount|cartonqty/]],
    date: [[/shipdate|shippingdate|shipmentdate|etd|exfactory|exfty|出货日期|发货日期|交货日期|ថ្ងៃដឹក/], [/deliver|dd|交期|duedate|date|日期/, /orderdate|下单|订单日期|issue/]],
    no: [[/shipmentno|shipno|shipmentnumber|出货单号|装运/]],
    dest: [[/destination|dest|country|国家|目的|គោលដៅ/]],
    ct: [[/carton|ctn|箱数|កេស/]],
    inv: [[/invoice|inv|发票/]],
    cn: [[/container|^bl|bl$|awb|柜号|提单/]],
    tr: [[/transport|shipvia|shipmode|运输|方式/]],
    st: [[/^status|状态|ស្ថានភាព/]],
    rm: [[/remark|note|备注|comment|កំណត់ចំណាំ/]]
  };
  const nh = v => String(v == null ? '' : v).toLowerCase().replace(/[\s_\-\/\\().:：#*]+/g, '');
  const numOf = v => { if (typeof v === 'number') return v; const m = String(v == null ? '' : v).replace(/[,\s]/g, '').match(/-?\d+(\.\d+)?/); return m ? +m[0] : 0; };
  function dOf(v) {
    if (typeof v === 'number') return v > 20000 ? new Date(Math.floor(v - 25569) * 864e5).toISOString().slice(0, 10) : '';
    const t = String(v == null ? '' : v).trim(), z = x => String(x).padStart(2, '0'), ok = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= 2100;
    let m = /^(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})(?!\d)/.exec(t); if (m && ok(+m[1], +m[2], +m[3])) return m[1] + '-' + z(m[2]) + '-' + z(m[3]);
    m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})(?!\d)/.exec(t); if (m && ok(+m[3], +m[2], +m[1])) return m[3] + '-' + z(m[2]) + '-' + z(m[1]);
    return '';
  }
  function mapRow(row) {
    const map = {}, used = new Set();
    PF.forEach(([k]) => {
      for (const [yes, no] of PA[k]) {
        const c = row.findIndex((v, i) => !used.has(i) && v !== '' && yes.test(nh(v)) && !(no && no.test(nh(v))));
        if (c >= 0) { map[k] = c; used.add(c); return; }
      }
    });
    return map;
  }
  function detect(aoa) {
    let best = { hr: 0, map: {}, sc: -1 };
    for (let hr = 0; hr < Math.min(40, aoa.length); hr++) {
      const map = mapRow(aoa[hr] || []);
      const sc = Object.keys(map).length + (map.po != null && map.qty != null ? 10 : 0);
      if (sc > best.sc) best = { hr, map, sc };
    }
    return best;
  }
  const mTr = v => { const s = nh(v); return /sea|ocean|海|ទឹក/.test(s) ? 'sea' : /air|空|អាកាស/.test(s) ? 'air' : /land|truck|road|陆|គោក/.test(s) ? 'land' : null; };
  const mSt = (v, d) => { const s = nh(v); return !s ? d : /deliver|arriv|ដល់|已送达|签收/.test(s) ? 'delivered' : /ship|ដឹក|已出货|已发货/.test(s) ? 'shipped' : /plan|ផែនការ|计划|待/.test(s) ? 'planned' : d; };
  function build_rows(imp) {
    const { aoa, hr, map } = imp, out = [], seen = new Set(), used = new Set(ships.map(s => s.shipment_no)), cnt = new Map();
    const exist = new Set(ships.map(s => s.po_no + '|' + s.ship_date + '|' + n(s.qty)));
    ships.forEach(s => cnt.set(s.po_no, (cnt.get(s.po_no) || 0) + 1));
    const g = (r, k) => (map[k] == null || map[k] < 0 ? '' : r[map[k]]);
    for (let i = hr + 1; i < aoa.length; i++) {
      const r = aoa[i] || [];
      if (!r.some(v => v !== '' && v != null)) continue;
      const raw = g(r, 'po'), po = String(raw == null ? '' : raw).trim();
      if (!po) continue; /* ជួរសរុប / ជួរគ្មាន PO រំលង */
      const o = { i: i + 1, po, st: 'new', note: '' };
      const qty = numOf(g(r, 'qty'));
      if (/[\n,;，；]/.test(po) && po.split(/[\n,;，；]+/).filter(Boolean).length > 1) { o.st = 'bad'; o.note = 'PO ច្រើនក្នុងក្រឡាតែមួយ'; }
      else if (qty <= 0) { o.st = 'bad'; o.note = 'ចំនួន 0 ឬអត់មាន'; }
      let date = dOf(g(r, 'date')); if (!date) { date = today(); if (o.st === 'new') o.note = '⚠ គ្មានថ្ងៃ → ថ្ងៃនេះ'; }
      o.qty = qty; o.date = date;
      let no = String(g(r, 'no') == null ? '' : g(r, 'no')).trim();
      if (o.st !== 'bad') {
        const key = po + '|' + date + '|' + qty;
        if (exist.has(key) || seen.has(key) || (no && ships.some(s => s.shipment_no === no && s.po_no === po))) { o.st = 'dup'; o.note = exist.has(key) || (no && used.has(no)) ? 'មានរួចក្នុងប្រព័ន្ធ' : 'ស្ទួនក្នុងឯកសារ'; }
        seen.add(key);
        if (!no) { let k = cnt.get(po) || 0; do { k++; no = po + '-S' + String(k).padStart(2, '0'); } while (used.has(no)); cnt.set(po, k); }
        else if (used.has(no) && o.st !== 'dup') { let k = 1, b = no; do { k++; no = b + '-' + k; } while (used.has(no)); o.note = (o.note ? o.note + ' · ' : '') + 'ប្តូរលេខ Shipment (ស្ទួន)'; }
        used.add(no);
      }
      o.no = no || '–';
      o.rec = { shipment_no: no, po_no: po, ship_date: date, qty, cartons: g(r, 'ct') === '' ? null : n(numOf(g(r, 'ct'))), invoice_no: String(g(r, 'inv') || '').trim() || null, container_no: String(g(r, 'cn') || '').trim() || null, transport: g(r, 'tr') === '' ? null : mTr(g(r, 'tr')), destination: String(g(r, 'dest') || '').trim() || null, status: mSt(g(r, 'st'), imp.def), remark: String(g(r, 'rm') || '').trim() || null };
      out.push(o);
    }
    return out;
  }

  let imp = null, pdlg = null, pfile = null;
  function ensureImp() {
    if (pdlg) return pdlg;
    pdlg = document.createElement('dialog'); pdlg.id = 'shPoImp'; pdlg.style.cssText = 'max-width:1000px;width:96%;max-height:92vh;overflow:auto';
    document.body.appendChild(pdlg);
    pdlg.addEventListener('change', e => {
      const t = e.target, f = t.dataset.f; if (!imp || !f) return;
      if (f === 'sheet') { imp.sheet = t.value; setSheet(); }
      else if (f === 'hr') { imp.hr = +t.value; imp.map = mapRow(imp.aoa[imp.hr] || []); }
      else if (f.startsWith('m_')) { imp.map[f.slice(2)] = t.value === '' ? null : +t.value; }
      else if (f === 'def') imp.def = t.value;
      else if (f === 'skipdup') imp.skip = t.checked;
      impDraw();
    });
    pdlg.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'pcancel') pdlg.close();
      else if (b.dataset.a === 'pgo') impGo();
    });
    return pdlg;
  }
  function setSheet() {
    const ws = imp.wb.Sheets[imp.sheet];
    imp.aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
    const d = detect(imp.aoa); imp.hr = d.hr; imp.map = d.map;
  }
  function impDraw() {
    const rows = build_rows(imp), cnt = k => rows.filter(r => r.st === k).length;
    const add = rows.filter(r => r.st === 'new' || (r.st === 'dup' && !imp.skip));
    const sel = (k, cur) => '<select data-f="m_' + k + '"><option value="">– មិនប្រើ –</option>' + (imp.aoa[imp.hr] || []).map((v, i) => '<option value="' + i + '"' + (cur === i ? ' selected' : '') + '>' + E(String.fromCharCode(65 + (i % 26)) + (i > 25 ? i : '') + ' · ' + String(v).slice(0, 24)) + '</option>').join('') + '</select>';
    const tbl = rows.slice(0, 200).map(r => '<tr><td>' + r.i + '</td><td class="l"><b>' + E(r.po) + '</b></td><td>' + fdate(r.date) + '</td><td>' + (r.qty ? fmt(r.qty) : '–') + '</td><td class="l">' + E(r.no) + '</td><td class="l">' + E(r.rec ? r.rec.destination || '–' : '–') + '</td><td>' + E(r.rec ? ST[r.rec.status] : '–') + '</td><td class="l" style="color:' + (r.st === 'bad' ? 'var(--bad,#c62828)' : r.st === 'dup' ? 'var(--mut,#6b7280)' : 'var(--ok,#2e7d32)') + '">' + (r.st === 'new' ? '✔ ថ្មី' : r.st === 'dup' ? '⏭ ' : '✖ ') + E(r.note) + '</td></tr>').join('');
    pdlg.innerHTML = '<div style="font-weight:700;font-size:1.05rem;margin-bottom:8px">⬆ Upload PO → Shipment · ' + E(imp.name) + '</div>' +
      '<div class="sh-bar"><label>សន្លឹក <select data-f="sheet">' + imp.wb.SheetNames.map(s => '<option' + (s === imp.sheet ? ' selected' : '') + '>' + E(s) + '</option>').join('') + '</select></label>' +
      '<label>ជួរក្បាលតារាង <select data-f="hr">' + imp.aoa.slice(0, 40).map((r, i) => '<option value="' + i + '"' + (i === imp.hr ? ' selected' : '') + '>' + (i + 1) + ' · ' + E(r.filter(v => v !== '').slice(0, 3).join(' | ').slice(0, 40)) + '</option>').join('') + '</select></label>' +
      '<label>ស្ថានភាព (បើគ្មានជួរ) <select data-f="def"><option value="planned"' + (imp.def === 'planned' ? ' selected' : '') + '>ផែនការ</option><option value="shipped"' + (imp.def === 'shipped' ? ' selected' : '') + '>បានដឹក</option></select></label>' +
      '<label style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-f="skipdup"' + (imp.skip ? ' checked' : '') + '> រំលង Shipment ដែលមានរួច</label></div>' +
      '<div class="g" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:10px">' + PF.map(([k, t]) => '<label>' + t + sel(k, imp.map[k]) + '</label>').join('') + '</div>' +
      '<div class="sum"><div><b>' + rows.length + '</b><span>ជួរក្នុងឯកសារ</span></div><div><b style="color:var(--ok,#2e7d32)">' + cnt('new') + '</b><span>ថ្មី</span></div><div><b>' + cnt('dup') + '</b><span>មានរួច</span></div><div><b style="color:var(--bad,#c62828)">' + cnt('bad') + '</b><span>មិនត្រឹមត្រូវ</span></div><div><b>' + fmt(add.reduce((a, r) => a + r.qty, 0)) + '</b><span>ចំនួនសរុបនឹងនាំចូល</span></div></div>' +
      (imp.map.po == null || imp.map.qty == null ? '<div style="color:var(--bad,#c62828);margin:6px 0">សូមជ្រើសជួរ PO និង ចំនួន</div>' : '') +
      '<div class="wrap" style="max-height:44vh;overflow:auto"><table style="min-width:760px"><thead><tr><th>ជួរ Excel</th><th class="l">PO</th><th>ថ្ងៃដឹក</th><th>ចំនួន</th><th class="l">Shipment No</th><th class="l">គោលដៅ</th><th>ស្ថានភាព</th><th class="l">លទ្ធផល</th></tr></thead><tbody>' + (tbl || '<tr><td colspan="8" style="padding:16px;color:var(--mut)">គ្មានជួរ — ពិនិត្យ «ជួរក្បាលតារាង» និងជួរ PO/ចំនួន</td></tr>') + '</tbody></table></div>' +
      (rows.length > 200 ? '<div style="color:var(--mut);margin-top:4px">បង្ហាញ 200 ជួរដំបូង (នាំចូលទាំងអស់)</div>' : '') +
      '<div class="ft" style="margin-top:10px"><button type="button" data-a="pcancel">បោះបង់</button><button type="button" class="p" data-a="pgo"' + (add.length ? '' : ' disabled') + '>នាំចូល ' + add.length + ' Shipment</button></div>';
    imp.rows = rows; imp.add = add;
  }
  async function impGo() {
    const c = db(); if (!c) { uiAlert('សូម login ជាមុន'); return; }
    const A = imp.add; if (!A.length) return;
    if (!await uiConfirm('នាំចូល ' + A.length + ' Shipment (ចំនួនសរុប ' + fmt(A.reduce((a, r) => a + r.qty, 0)) + ') ទៅ Shipment តាម PO?', { title: 'នាំចូល PO', ok: 'នាំចូល', danger: false })) return;
    const b = pdlg.querySelector('[data-a="pgo"]'); if (b) b.disabled = true;
    for (let i = 0; i < A.length; i += 200) {
      const r = await c.from(T).insert(A.slice(i, i + 200).map(x => x.rec));
      if (r.error) { if (b) b.disabled = false; uiAlert('នាំចូលមិនបាន៖ ' + r.error.message + (i ? '\n(បាននាំចូលរួច ' + i + ' ជួរ)' : ''), { title: 'កំហុស' }); await load(); draw(); return; }
    }
    pdlg.close(); await load(); draw(); say('✔ នាំចូល ' + A.length + ' Shipment ពី Upload PO');
  }
  function pickPo() {
    if (typeof XLSX === 'undefined') { uiAlert('មិនមាន library Excel (ត្រូវការអ៊ីនធឺណិត)'); return; }
    if (!db()) { uiAlert('សូម login ជាមុន (Supabase មិនទាន់ភ្ជាប់)'); return; }
    if (!pfile) {
      pfile = document.createElement('input'); pfile.type = 'file'; pfile.accept = '.xlsx,.xls,.csv'; pfile.hidden = true;
      pfile.onchange = async () => {
        const f = pfile.files[0]; pfile.value = ''; if (!f) return;
        try {
          const wb = XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: 'array' });
          /* ជ្រើសសន្លឹកដែលមានក្បាលតារាង PO + ចំនួន ល្អបំផុត */
          let best = null;
          wb.SheetNames.forEach(sn => { const a = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' }), d = detect(a); if (!best || d.sc > best.sc) best = { sn, sc: d.sc }; });
          imp = { wb, name: f.name, sheet: best ? best.sn : wb.SheetNames[0], def: 'planned', skip: true };
          setSheet(); ensureImp(); impDraw(); pdlg.showModal();
        } catch (e) { uiAlert('អានឯកសារមិនបាន៖ ' + e.message); }
      };
      document.body.appendChild(pfile);
    }
    pfile.click();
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
      else if (a === 'info') openInfo();
      else if (a === 'edit') openForm(b.dataset.id);
      else if (a === 'del') del(b.dataset.id);
      else if (a === 'xls') xls();
      else if (a === 'upo') pickPo();
      else if (a === 'reload') load().then(draw);
    });
    dlg.addEventListener('input', e => {
      if (e.target.id === 'shQ') { q = e.target.value.trim().toLowerCase(); const p = e.target.selectionStart; draw(); const i = dlg.querySelector('#shQ'); if (i) { i.focus(); i.setSelectionRange(p, p); } }
    });
    dlg.addEventListener('change', e => { if (e.target.id === 'shF') { fil = e.target.value; draw(); } else if (e.target.id === 'shC') { cli = e.target.value; draw(); } });
    return dlg;
  }

  window.openShip = async function () {
    build(); cur = ''; draw();
    if (!dlg.open) dlg.showModal();
    say('កំពុងទាញ Shipment...');
    await load(); draw();
  };
})();
