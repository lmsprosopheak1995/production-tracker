/* 📥 Upload Excel របាយការណ៍ផលិតកម្មប្រចាំថ្ងៃ (Daily Report) — មុខងារដាច់ដោយឡែក
   - អាន Excel ទ្រង់ទ្រាយ «生产汇总 / 裁剪 / 领裁片 / 缝纫 / 整烫 / 包装 / 次品 / 剩余 / 绣花»
   - មិនប៉ះពាល់ rows / daily / Archive ចាស់ទេ · រក្សាទុកដោយឡែកក្នុង localStorage key: prod_rpt
   - បើកពីម៉ឺនុយចំហៀង «Upload Daily Report» (openRpt()) */
(function () {
  const KEY = 'prod_rpt';
  const PR = [['cut', 'Cutting កាត់'], ['tcp', 'Take Cutting Piece'], ['sew', 'Sewing ដេរ'], ['iron', 'Ironing អ៊ុត'], ['pack', 'Packing វេចខ្ចប់'], ['rej', 'Reject ខូច'], ['rem', 'Remaining សល់']];
  const PN = Object.fromEntries(PR);
  const SZMAX = 9;
  let ap = { sew: true, cut: false, size: true }, szRow = -1, szP = 'sew', szDlg = null, list = [], cur = null, saved = false, view = 'sum', fp = 'sew', fc = '', fl = '', sg = '', gm = 'line', dlg = null, fileEl = null, mTxt = '', mBad = false, mT = null;

  const N = v => +v || 0;
  const F = v => N(v).toLocaleString();
  const E = s => esc(s);
  const pctS = (a, b) => (b ? Math.round(a / b * 100) + '%' : '–');
  const short = c => String(c || '').replace(/\s*[\u4e00-\u9fff]+\s*$/, '') || String(c || '');
  const S = v => (v == null ? '' : String(v)).trim();

  function iso(v) {
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
    if (v instanceof Date && !isNaN(v)) return ymd(v);
    const t = S(v), z = x => String(x).padStart(2, '0'), ok = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= 2100;
    let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
    if (m) return m[0];
    /* កាលបរិច្ឆេទជាអក្សរ (Text) ក្នុង Excel: 2026/9/25 · 2026.9.25 · 25/9/2026 (ថ្ងៃមុន) */
    m = /^(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})(?!\d)/.exec(t);
    if (m && ok(+m[1], +m[2], +m[3])) return m[1] + '-' + z(m[2]) + '-' + z(m[3]);
    m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})(?!\d)/.exec(t);
    if (m && ok(+m[3], +m[2], +m[1])) return m[3] + '-' + z(m[2]) + '-' + z(m[1]);
    return '';
  }

  /* ---------- ស្គាល់ប្រភេទសន្លឹក ---------- */
  function kind(n) {
    const s = S(n);
    if (/领裁片|cutting\s*piece/i.test(s)) return 'tcp';
    if (/裁剪|^cutting/i.test(s)) return 'cut';
    if (/缝纫|sewing/i.test(s)) return 'sew';
    if (/整烫|ironing/i.test(s)) return 'iron';
    if (/包装|packing/i.test(s)) return 'pack';
    if (/次品|inferior|reject/i.test(s)) return 'rej';
    if (/剩余|remain/i.test(s)) return 'rem';
    if (/绣花|emb|print/i.test(s)) return 'emb';
    if (/汇总|total/i.test(s)) return 'tot';
    return '';
  }

  /* ---------- អានសន្លឹកដំណើរការ (ជាប្លុកៗ ម្ដងមួយ Color, ទទឹង 12 ជួរឈរ) ---------- */
  /* សរុបនៅក្បាលសន្លឹក (ជួរ «缝制数量 Sewing QTY» ល។ ក្រឡា TOTAL) — ប្រើជាសរុបផ្លូវការរបស់ពណ៌នោះ */
  const SQ = { cut: /裁剪数量|cutting\s*qty/i, tcp: /领裁片|take\s*cutting/i, sew: /缝制数量|sewing\s*qty/i, iron: /整烫数量|ironing\s*qty/i, pack: /包装数量|packing\s*qty/i };
  function parseProc(a, kind) {
    const res = { blocks: [] };
    const sr = a.findIndex(r => r && r.some(c => S(c).includes('SIZE')));
    if (sr < 1) return res;
    const hr = a.findIndex((r, i) => i > sr && r && /Date/.test(S(r[0])));
    if (hr < 0) return res;
    const pr = a.findIndex((r, i) => i > sr && i < hr && r && /PLAN|PALN/i.test(S(r[0])));
    const starts = [];
    a[sr].forEach((v, c) => { if (S(v).includes('SIZE')) starts.push(c); });
    const info = a[sr - 1] || [];
    starts.forEach(c => {
      const color = S(info[c + 8]);
      const ct = S(info[c + 2]);
      if (!color || !ct || ct === '0') return; /* រំលងប្លុកទទេ (Template មាន 22 ប្លុក) */
      const idx = [], lab = [];
      for (let k = 0; k < SZMAX; k++) {
        const v = a[sr][c + 2 + k];
        if (v != null && S(v) !== '' && S(v) !== '0') { idx.push(k); lab.push(S(v)); }
      }
      const plan = idx.map(k => (pr >= 0 ? N(a[pr][c + 2 + k]) : 0));
      let sheetTot = null;
      if (SQ[kind]) {
        for (let i = sr + 1; i < hr; i++) {
          const r = a[i]; if (!r) continue;
          const lb = S(r[c]);
          if (SQ[kind].test(lb) && !/balance|差|对比/i.test(lb)) {
            let v = N(r[c + 11]);
            if (!v) v = idx.reduce((x, kk) => x + N(r[c + 2 + kk]), 0);
            if (v > 0) sheetTot = v;
            break;
          }
        }
      }
      const data = [];
      for (let i = hr + 1; i < a.length; i++) {
        const r = a[i]; if (!r) continue;
        const d = iso(r[c]); if (!d) continue;
        const q = idx.map(k => N(r[c + 2 + k])), t = q.reduce((x, y) => x + y, 0);
        if (!t) continue;
        data.push({ d, l: S(r[c + 1]), q, t });
      }
      res.blocks.push({ color, factory: S(info[c]), contract: S(info[c + 2]), style: S(info[c + 4]), po: S(info[c + 6]), desc: S(info[c + 11]), lab, plan, data, sheetTot });
    });
    return res;
  }

  /* ---------- អានសន្លឹក ប៉ាក់ & ព្រីន (ផ្ញើចេញ / ទទួលមកវិញ) ---------- */
  function parseEmb(a) {
    const out = { send: [], recv: [] };
    const hr = a.findIndex(r => r && r.some(c => S(c) === 'ITEM'));
    if (hr < 0) return out;
    a[hr].forEach((v, c) => {
      if (S(v) !== 'ITEM') return;
      const idx = [], lab = [];
      for (let k = 0; k < SZMAX; k++) {
        const x = a[hr][c + 4 + k];
        if (x != null && S(x) !== '' && S(x) !== '0' && S(x) !== 'TOTAL') { idx.push(k); lab.push(S(x)); }
      }
      const title = S((a[hr - 1] || [])[c + 12]);
      for (let i = hr + 1; i < a.length; i++) {
        const r = a[i]; if (!r) continue;
        const d = iso(r[c + 2]); if (!d) continue;
        const q = {}; let t = 0;
        idx.forEach((k, j) => { const n = N(r[c + 4 + k]); q[lab[j]] = n; t += n; });
        if (!t) continue;
        const recv = /收回|recv|receiv/i.test(title) || /收回/.test(S(r[c]));
        out[recv ? 'recv' : 'send'].push({ c: S(r[c + 1]), d, o: S(r[c + 3]), q, t });
      }
    });
    return out;
  }

  /* ---------- សង់ report ពី Workbook ---------- */
  function build(wb, fname) {
    const rp = { id: '', contract: '', style: '', po: '', factory: '', desc: '', file: fname, at: Date.now(), upd: '', sz: [], col: [], proc: {}, tot: {}, emb: { send: [], recv: [] } };
    const addSz = l => l.forEach(x => { if (!rp.sz.includes(x)) rp.sz.push(x); });
    const cm = new Map();
    let found = 0;
    wb.SheetNames.forEach(n => {
      const k = kind(n); if (!k) return;
      const a = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null });
      if (k === 'tot') { const f = (a[0] || []).find(v => typeof v === 'number' && v > 20000); if (f) rp.upd = iso(f); return; }
      if (k === 'emb') {
        const e = parseEmb(a); rp.emb.send = e.send; rp.emb.recv = e.recv;
        [...e.send, ...e.recv].forEach(x => addSz(Object.keys(x.q)));
        return;
      }
      const pr = parseProc(a, k);
      if (!pr.blocks.length) return;
      found++;
      rp.proc[k] = [];
      pr.blocks.forEach(b => {
        if (!rp.contract && b.contract) { rp.contract = b.contract; rp.style = b.style; rp.po = b.po; rp.factory = b.factory; rp.desc = b.desc; }
        addSz(b.lab);
        if (!cm.has(b.color)) cm.set(b.color, { color: b.color, plan: {}, planT: 0 });
        const c = cm.get(b.color);
        if (!c.planT) { b.lab.forEach((l, i) => { c.plan[l] = b.plan[i]; }); c.planT = b.plan.reduce((x, y) => x + y, 0); }
        if (b.sheetTot != null) { rp.tot[k] = rp.tot[k] || {}; rp.tot[k][b.color] = (rp.tot[k][b.color] || 0) + b.sheetTot; }
        b.data.forEach(e => {
          const q = {}; b.lab.forEach((l, i) => { q[l] = e.q[i]; });
          rp.proc[k].push({ c: b.color, f: b.factory, d: e.d, l: e.l, q, t: e.t });
        });
      });
      rp.proc[k].sort((x, y) => x.d.localeCompare(y.d) || String(x.l).localeCompare(String(y.l), undefined, { numeric: true }));
    });
    if (!found) return null;
    rp.col = [...cm.values()];
    rp.id = (rp.contract || fname) + '|' + rp.style;
    return rp;
  }

  /* ---------- ផលបូក ---------- */
  const sumP = (rp, p, c) => (rp.proc[p] || []).reduce((s, e) => s + (!c || e.c === c ? e.t : 0), 0);
  const sumE = (rp, d, c) => (rp.emb[d] || []).reduce((s, e) => s + (!c || e.c === c ? e.t : 0), 0);
  /* 👁 មើលថ្ងៃ: TCP / Sew / Iron ធ្វើថ្ងៃណាខ្លះ (តាមពណ៌ និងក្រុម) */
  const eyeB = (k, c, l) => `<button type="button" class="rp-eye" data-a="eye" data-k="${k}" data-c="${E(c || '')}" data-l="${E(l || '')}" title="មើលថ្ងៃ ${E(PN[k])}" style="border:0;background:transparent;cursor:pointer;padding:0 0 0 4px;opacity:.75;font-size:.85em;min-height:0">👁</button>`;
  function eyeDates(k, c, l, rpA) {
    const rp = rpA || cur; if (!rp) return;
    const K3 = ['tcp', 'sew', 'iron'], lb = e => String(e.l == null ? '' : e.l).trim();
    let pred = () => true, scope = 'គ្រប់ក្រុម';
    if (l) { const x = nlL(l); pred = e => nlL(e.l) === x; scope = 'ក្រុម ' + l; }
    else if (!rpA && sg.trim()) {
      const q = sg.trim().toLowerCase(), lines = [...new Set(K3.flatMap(st => (rp.proc[st] || []).map(lb)))].filter(Boolean), ex = lines.some(x => nlL(x) === nlL(q));
      pred = e => (ex ? nlL(e.l) === nlL(q) : lines.includes(lb(e)) && lb(e).toLowerCase().includes(q));
      scope = 'ក្រុម ' + sg.trim();
    }
    const A = (rp.proc[k] || []).filter(e => (!c || e.c === c) && pred(e) && e.d);
    const multi = new Set(A.map(e => nlL(e.l) + '|' + e.c)).size > 1;
    const m = new Map();
    A.forEach(e => { const o = m.get(e.d) || { q: 0, p: new Map() }; o.q += N(e.t); const pk = (lb(e) || '–') + '|' + (e.c || '–'); o.p.set(pk, (o.p.get(pk) || 0) + N(e.t)); m.set(e.d, o); });
    const D = [...m.keys()].sort(), tot = D.reduce((s2, d) => s2 + m.get(d).q, 0);
    const title = (rpA ? (rp.contract || '') + ' · ' + (rp.style || '') + ' · ' : '') + PN[k] + ' · ' + (c ? short(c) : 'គ្រប់ពណ៌') + ' · ' + scope;
    if (!D.length) { uiAlert('គ្មានថ្ងៃដែលបានធ្វើ ' + PN[k] + ' សម្រាប់ជម្រើសនេះ', { title }); return; }
    const rowsH = D.map(d => { const o = m.get(d); return `<tr><td class="l">${E(fd(d))}</td><td><b>${F(o.q)}</b></td><td class="l" style="color:var(--mut,#6b7280)">${multi ? [...o.p.entries()].map(([pk, q]) => { const [ll, cc] = pk.split('|'); return E('Line ' + ll + ' · ' + short(cc) + ' ' + F(q)); }).join('<br>') : '–'}</td></tr>`; }).join('');
    const shT = !l && !c && rp.tot && rp.tot[k] ? Object.values(rp.tot[k]).reduce((s2, x) => s2 + N(x), 0) : 0;
    const html = `<div style="margin-bottom:6px">សរុប <b>${F(tot)}</b>${shT && shT !== tot ? ` <span style="color:var(--mut,#6b7280)">(សរុបក្បាលសន្លឹក ${F(shT)})</span>` : ''} · <b>${D.length}</b> ថ្ងៃ · ពី <b>${E(fd(D[0]))}</b> ដល់ <b>${E(fd(D[D.length - 1]))}</b></div><table><thead><tr><th class="l">ថ្ងៃ</th><th>ចំនួន</th><th class="l">${multi ? 'ក្រុម · ពណ៌' : ''}</th></tr></thead><tbody>${rowsH}</tbody></table>`;
    uiAlert('ថ្ងៃដែលបានធ្វើ ' + PN[k] + ':', { title, html, ok: 'បិទ' });
  }
  /* 👁 លើកាតផលិតកម្ម (ហៅពី 14-feature-filters-cards.js) */
  window.rptEye = (k, rid, l) => {
    let a = []; try { a = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { a = []; }
    const id = decodeURIComponent(rid || ''), rp = (Array.isArray(a) ? a : []).find(x => x && x.id === id);
    if (!rp) { uiAlert('រកមិនឃើញរបាយការណ៍ (ប្រហែលត្រូវបានលុប)'); return; }
    eyeDates(k, '', decodeURIComponent(l || ''), rp);
  };
  /* សរុបតាមសន្លឹក (បើមាន) ជំនួសការបូកជួរ · បើអត់មានប្រើការបូកជួរ */
  const sumT = (rp, k, c) => {
    const t = rp.tot && rp.tot[k];
    if (!t) return sumP(rp, k, c);
    if (c) return c in t ? Math.max(N(t[c]), sumP(rp, k, c)) : sumP(rp, k, c);
    const cs = [...new Set([...(rp.col || []).map(x => x.color), ...(rp.proc[k] || []).map(e => e.c), ...Object.keys(t)])];
    return cs.reduce((s, x) => s + sumT(rp, k, x), 0);
  };
  const planT = (rp, c) => rp.col.reduce((s, x) => s + (!c || x.color === c ? x.planT : 0), 0);

  /* ---------- សង្ខេបអ្វីដែលប្តូរ ពេលជំនួសរបាយការណ៍ចាស់ (បង្ហាញក្នុង modal បញ្ជាក់) ---------- */
  function diffHtml(o, nw) {
    const ST = ['cut', 'tcp', 'sew', 'iron', 'pack', 'rej'];
    const sg = v => '<b style="color:var(' + (v > 0 ? '--ok,#2e7d32' : '--bad,#c62828') + ')">' + (v > 0 ? '+' : '−') + F(Math.abs(v)) + '</b>';
    const tot = (rp, k) => sumP(rp, k), has = (rp, k) => !!(rp.proc && rp.proc[k]);
    const pO = planT(o), pN = planT(nw);
    let h = '<div style="margin-bottom:6px;color:var(--mut)">Update (Excel)៖ <b>' + E(o.upd ? fd(o.upd) : '–') + '</b> → <b>' + E(nw.upd ? fd(nw.upd) : '–') + '</b></div>';
    const rows = [];
    if (pO !== pN) rows.push(['Order Plan', pO, pN]);
    PR.forEach(([k, nm]) => { if (!has(o, k) && !has(nw, k)) return; const a = tot(o, k), b = tot(nw, k); rows.push([nm, a, b]); });
    h += '<table><thead><tr><th>សរុប</th><th>ចាស់</th><th>ថ្មី</th><th>ប្តូរ</th></tr></thead><tbody>' +
      rows.map(r => '<tr><td>' + E(r[0]) + '</td><td>' + F(r[1]) + '</td><td>' + F(r[2]) + '</td><td>' + (r[2] === r[1] ? '<span style="color:var(--mut)">–</span>' : sg(r[2] - r[1])) + '</td></tr>').join('') + '</tbody></table>';
    /* តាមថ្ងៃ */
    const dm = new Map();
    ST.forEach(k => {
      (nw.proc[k] || []).forEach(e => { const x = dm.get(e.d) || {}; x[k] = (x[k] || 0) + N(e.t); dm.set(e.d, x); });
      (o.proc[k] || []).forEach(e => { const x = dm.get(e.d) || {}; x[k] = (x[k] || 0) - N(e.t); dm.set(e.d, x); });
    });
    const dd = [...dm.entries()].map(([d, x]) => [d, ST.filter(k => x[k]).map(k => [k, x[k]])]).filter(a => a[1].length).sort((a, b) => b[0].localeCompare(a[0]));
    if (dd.length) h += '<h5>ថ្ងៃដែលមានការប្តូរ / ថ្មី (' + dd.length + ' ថ្ងៃ · ថ្មីបំផុតនៅលើ)</h5><table><thead><tr><th>ថ្ងៃ</th><th style="text-align:left">ការប្តូរ</th></tr></thead><tbody>' +
      dd.map(([d, a]) => '<tr><td>' + E(fd(d)) + '</td><td style="text-align:left">' + a.map(([k, v]) => E(PN[k].split(' ')[0]) + ' ' + sg(v)).join(' · ') + '</td></tr>').join('') + '</tbody></table>';
    /* តាមពណ៌ */
    const cs = [...new Set([...(o.col || []).map(x => x.color), ...(nw.col || []).map(x => x.color), ...ST.flatMap(k => [...(o.proc[k] || []), ...(nw.proc[k] || [])].map(e => e.c))])];
    const cr = cs.map(c => [c, ST.map(k => [k, sumP(nw, k, c) - sumP(o, k, c)]).filter(a => a[1])]).filter(a => a[1].length);
    if (cr.length) h += '<h5>តាមពណ៌ (' + cr.length + ')</h5><table><thead><tr><th>ពណ៌</th><th style="text-align:left">ការប្តូរ</th></tr></thead><tbody>' +
      cr.map(([c, a]) => '<tr><td title="' + E(c) + '">' + E(short(c)) + '</td><td style="text-align:left">' + a.map(([k, v]) => E(PN[k].split(' ')[0]) + ' ' + sg(v)).join(' · ') + '</td></tr>').join('') + '</tbody></table>';
    if (!rows.some(r => r[1] !== r[2]) && !dd.length && !cr.length) h += '<div style="color:var(--mut);margin-top:6px">គ្មានការប្តូរលេខ (ទិន្នន័យដូចគ្នា)</div>';
    return h;
  }

  /* ---------- រក្សាទុក ---------- */
  function load() { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); list = Array.isArray(a) ? a : []; } catch (e) { list = []; } }
  async function save() {
    if (!cur) return;
    const i = list.findIndex(x => x.id === cur.id);
    if (i >= 0 && !await uiConfirm('មានរបាយការណ៍ ' + cur.contract + ' / ' + cur.style + ' ក្នុងប្រព័ន្ធរួចហើយ។ ជំនួសដោយថ្មី?\nអ្វីដែលនឹងប្តូរ (ស្រូលមើលបាន)៖', { html: diffHtml(list[i], cur), title: 'ជំនួសរបាយការណ៍ចាស់?', ok: 'ជំនួស', danger: false })) return;
    const nl = list.slice(); if (i >= 0) nl[i] = cur; else nl.push(cur);
    try { localStorage.setItem(KEY, JSON.stringify(nl)); } catch (e) { say('រក្សាទុកមិនបាន (browser ពេញ) — សូមលុបរបាយការណ៍ចាស់ៗ', 1); return; }
    list = nl; saved = true; window.rptBust && window.rptBust(); draw(); say('រក្សាទុករួច · ' + cur.contract + ' / ' + cur.style);
  }
  async function del() {
    if (!cur || !saved) return;
    if (!await uiConfirm('លុបរបាយការណ៍ ' + cur.contract + ' / ' + cur.style + ' ចេញពីប្រព័ន្ធ? (ទិន្នន័យ Contract ក្នុងតារាងមិនប៉ះពាល់)')) return;
    const nl = list.filter(x => x.id !== cur.id), did = cur.id;
    try { localStorage.setItem(KEY, JSON.stringify(nl)); } catch (e) { say('លុបមិនបាន', 1); return; }
    loadF(); if (FD.m[did]) { delete FD.m[did]; saveF(); }
    list = nl; cur = nl[0] || null; saved = !!cur; window.rptBust && window.rptBust(); draw(); say('លុបរួច');
  }

  /* ---------- អាន File ---------- */
  function readFile(f) {
    if (!f) return;
    if (typeof XLSX === 'undefined') { say('Library Excel (SheetJS) មិនទាន់ផ្ទុក — ត្រូវការអ៊ីនធឺណិត', 1); return; }
    const rd = new FileReader();
    rd.onerror = () => say('អាន File មិនបាន', 1);
    rd.onload = () => {
      try {
        const wb = XLSX.read(new Uint8Array(rd.result), { type: 'array' });
        const rp = build(wb, f.name);
        if (!rp) { say('មិនឃើញសន្លឹក Daily Report (Cutting / Sewing / Ironing ...) ក្នុង File នេះ', 1); return; }
        cur = rp; saved = false; view = 'sum'; fc = ''; fl = ''; sg = '';
        fp = rp.proc.sew ? 'sew' : Object.keys(rp.proc)[0];
        draw();
        const n = Object.values(rp.proc).reduce((s, a) => s + a.length, 0);
        say('អានរួច · ' + rp.col.length + ' Color · ' + n + ' ជួរទិន្នន័យ — ចុច 💾 រក្សាទុក ដើម្បីរក្សា');
      } catch (err) { console.error(err); say('អាន File មិនបាន៖ ' + err.message, 1); }
    };
    rd.readAsArrayBuffer(f);
  }

  /* ---------- UI ---------- */
  function css() {
    if (document.getElementById('rpStyle')) return;
    const s = document.createElement('style'); s.id = 'rpStyle';
    s.textContent =
      '#rptDlg{border:0;padding:0;margin:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;background:var(--bg,#f3f4f6);color:var(--tx,inherit)}' +
      '#rptDlg[open]{display:flex;flex-direction:column}' +
      '#rptDlg .rp-h{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 20px;background:var(--card,#fff);border-bottom:1px solid var(--bd,#ddd);font-weight:700;font-size:1.05rem}' +
      '#rptDlg .rp-b{flex:1;overflow:auto;padding:16px 20px}' +
      '#rptDlg .rp-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}' +
      '#rptDlg .rp-bar select{height:34px}' +
      '#rptDlg .rp-msg{min-height:20px;margin-bottom:8px;font-size:.85rem}' +
      '#rptDlg .rp-p{color:var(--mut);font-size:.72rem}' +
      '#rptDlg .rp-hint{color:var(--mut);font-size:.78rem}' +
      '#rptDlg .rp-empty{border:2px dashed var(--bd,#ccc);border-radius:12px;padding:46px 20px;text-align:center;color:var(--mut)}' +
      '#rptDlg td.l,#rptDlg th.l,#rptSz td.l,#rptSz th.l{text-align:left}' +
      '#rptDlg table,#rptSz table{min-width:0}' +
      '#rptDlg .rp-w,#rptSz .rp-w{overflow:auto;max-height:62vh}' +
      '#rptSz .rp-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}' +
      '#rptSz .rp-empty{border:2px dashed var(--bd,#ccc);border-radius:12px;padding:30px 16px;text-align:center;color:var(--mut)}' +
      '#rptSz .rp-hint{color:var(--mut);font-size:.78rem}';
    document.head.appendChild(s);
  }
  function mk() {
    if (dlg) return;
    css();
    dlg = document.createElement('dialog'); dlg.id = 'rptDlg';
    dlg.innerHTML = '<div class="rp-h"><span>📥 Upload Excel · Daily Report ផលិតកម្ម</span><button type="button" data-a="close">បិទ</button></div><div class="rp-b"></div>' +
      '<input type="file" accept=".xlsx,.xls" hidden>';
    document.body.appendChild(dlg);
    fileEl = dlg.querySelector('input[type=file]');
    fileEl.addEventListener('change', () => { readFile(fileEl.files[0]); fileEl.value = ''; });
    dlg.addEventListener('dragover', e => e.preventDefault());
    dlg.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) readFile(f); });
    dlg.addEventListener('click', e => {
      const t = e.target.closest('[data-a]'); if (!t) return;
      const a = t.dataset.a;
      if (a === 'close') dlg.close();
      else if (a === 'pick') fileEl.click();
      else if (a === 'save') save();
      else if (a === 'del') del();
      else if (a === 'sgx') { sg = ''; draw(); }
      else if (a === 'sgset') { sg = t.dataset.v; draw(); }
      else if (a === 'eye') eyeDates(t.dataset.k, t.dataset.c, t.dataset.l);
      else if (a === 'fnew') fNew();
      else if (a === 'fmove') fMove();
      else if (a === 'fren') fRen();
      else if (a === 'fdel') fDel();
      else if (a === 'funset') fUnset();
      else if (a === 'apply') applyRows();
      else if (a === 'sz') window.rptSize(+t.dataset.i);
      else if (a === 'v') { view = t.dataset.v; draw(); }
      else if (a === 'gm') { gm = t.dataset.v; draw(); }
    });
    dlg.addEventListener('change', e => {
      const t = e.target, f = t.dataset && t.dataset.f; if (!f) return;
      if (f === 'open') { const x = list.find(r => r.id === t.value); if (x) { cur = x; saved = true; view = 'sum'; fc = fl = ''; sg = ''; fp = x.proc.sew ? 'sew' : Object.keys(x.proc)[0]; draw(); } }
      else if (f === 'folder') { ff = t.value; draw(); }
      else if (f === 'apsew') { ap.sew = t.checked; draw(); }
      else if (f === 'apcut') { ap.cut = t.checked; draw(); }
      else if (f === 'apsize') { ap.size = t.checked; draw(); }
      else if (f === 'col') { fc = t.value; draw(); }
      else if (f === 'line') { fl = t.value; draw(); }
      else if (f === 'sg') { sg = t.value; draw(); }
      else if (f === 'proc') { fp = t.value; fl = ''; draw(); }
    });
  }
  function say(t, bad) {
    mTxt = t || ''; mBad = !!bad;
    const el = dlg && dlg.querySelector('.rp-msg'); if (!el) return;
    el.textContent = mTxt; el.style.color = bad ? 'var(--bad,#c00)' : 'var(--ok,#157f5b)';
    clearTimeout(mT); if (t && !bad) mT = setTimeout(() => { mTxt = ''; el.textContent = ''; }, 6000);
  }

  /* ---------- Folder សម្រាប់រៀបចំរបាយការណ៍ (prod_rptfolders) ---------- */
  const FK = 'prod_rptfolders';
  let FD = { f: [], m: {} }, ff = '';
  function loadF() {
    try { const o = JSON.parse(localStorage.getItem(FK) || 'null'); FD = { f: Array.isArray(o && o.f) ? o.f.filter(x => x && x.id && x.name) : [], m: o && o.m && typeof o.m === 'object' && !Array.isArray(o.m) ? o.m : {} }; } catch (e) { FD = { f: [], m: {} }; }
  }
  function saveF() { try { localStorage.setItem(FK, JSON.stringify(FD)); return true; } catch (e) { say('រក្សាទុក Folder មិនបាន (browser ពេញ)', 1); return false; } }
  const fOf = x => (FD.m[x.id] && FD.f.some(f => f.id === FD.m[x.id]) ? FD.m[x.id] : '');
  const fName = id => (FD.f.find(f => f.id === id) || {}).name || '';
  /* Folder គោលដៅនៃប៊ូតុងប្តូរឈ្មោះ/លុប: Folder ក្នុងតម្រង ឬ Folder របស់របាយការណ៍ដែលកំពុងបើក */
  const fTarget = () => (ff && ff !== '_' ? ff : (cur && saved ? fOf(cur) : ''));
  async function fUnset() {
    if (!cur || !saved) return; loadF();
    if (!FD.m[cur.id]) return;
    const n = fName(FD.m[cur.id]); delete FD.m[cur.id];
    if (saveF()) { draw(); say('ដកចេញពី Folder «' + n + '» រួច'); }
  }
  async function fNew() {
    loadF();
    const v = await uiPrompt('ឈ្មោះ Folder (ឧ. ឈ្មោះ Buyer ឬរដូវកាល)', { title: 'បង្កើត Folder ថ្មី', placeholder: 'ឈ្មោះ Folder', max: 40, ok: 'បង្កើត' });
    if (v == null) return;
    const name = v.trim(); if (!name) { uiAlert('សូមបញ្ចូលឈ្មោះ Folder'); return; }
    if (FD.f.some(f => f.name.toLowerCase() === name.toLowerCase())) { uiAlert('មាន Folder ឈ្មោះ «' + name + '» រួចហើយ'); return; }
    const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
    FD.f.push({ id, name });
    if (cur && saved && await uiConfirm('ដាក់របាយការណ៍ ' + cur.contract + ' / ' + cur.style + ' ចូល Folder «' + name + '» ភ្លាមៗ?', { ok: 'ដាក់ចូល', danger: false })) FD.m[cur.id] = id;
    if (saveF()) { draw(); say('បង្កើត Folder «' + name + '» រួច'); }
  }
  async function fMove() {
    if (!cur || !saved) return; loadF();
    if (!FD.f.length) { fNew(); return; }
    const c = fOf(cur);
    const v = await uiPick('របាយការណ៍៖ ' + cur.contract + ' · ' + cur.style, FD.f.map(f => ({ id: f.id, label: '📁 ' + f.name, sub: list.filter(x => fOf(x) === f.id).length + ' របាយការណ៍' })), { title: 'ផ្លាស់ទីទៅ Folder', current: c, none: 'ដកចេញពី Folder' });
    if (v === undefined) return;
    if (v) FD.m[cur.id] = v; else delete FD.m[cur.id];
    if (saveF()) { draw(); say(v ? 'ដាក់ចូល Folder «' + fName(v) + '» រួច' : 'ដកចេញពី Folder រួច'); }
  }
  async function fRen() {
    loadF(); const f = FD.f.find(x => x.id === fTarget()); if (!f) return;
    const v = await uiPrompt('ឈ្មោះថ្មីសម្រាប់ Folder', { title: 'ប្តូរឈ្មោះ Folder', value: f.name, max: 40, ok: 'រក្សាទុក' });
    if (v == null) return;
    const name = v.trim(); if (!name || name === f.name) return;
    if (FD.f.some(x => x.id !== f.id && x.name.toLowerCase() === name.toLowerCase())) { uiAlert('មាន Folder ឈ្មោះ «' + name + '» រួចហើយ'); return; }
    f.name = name; if (saveF()) { draw(); say('ប្តូរឈ្មោះរួច'); }
  }
  async function fDel() {
    loadF(); const f = FD.f.find(x => x.id === fTarget()); if (!f) return;
    const n = list.filter(x => fOf(x) === f.id).length;
    if (!await uiConfirm('លុប Folder «' + f.name + '»? របាយការណ៍ ' + n + ' ក្នុង Folder នេះមិនត្រូវលុបទេ គ្រាន់តែចេញពី Folder (ទៅ «គ្មាន Folder»)')) return;
    FD.f = FD.f.filter(x => x.id !== f.id); Object.keys(FD.m).forEach(k => { if (FD.m[k] === f.id) delete FD.m[k]; });
    if (ff === f.id) ff = ''; if (saveF()) { draw(); say('លុប Folder រួច'); }
  }

  function bar() {
    loadF();
    if (ff && ff !== '_' && !FD.f.some(f => f.id === ff)) ff = '';
    const mk = x => `<option value="${E(x.id)}"${saved && cur && cur.id === x.id ? ' selected' : ''}>${E(x.contract)} · ${E(x.style)}</option>`;
    const L = list.filter(x => !ff || (ff === '_' ? !fOf(x) : fOf(x) === ff));
    let opts;
    if (ff || !FD.f.length) opts = L.map(mk).join('');
    else {
      opts = FD.f.map(f => { const g = list.filter(x => fOf(x) === f.id); return g.length ? `<optgroup label="📁 ${E(f.name)} (${g.length})">${g.map(mk).join('')}</optgroup>` : ''; }).join('');
      const u = list.filter(x => !fOf(x)); if (u.length) opts += `<optgroup label="(គ្មាន Folder) (${u.length})">${u.map(mk).join('')}</optgroup>`;
    }
    const cnt = id => list.filter(x => (id === '_' ? !fOf(x) : fOf(x) === id)).length;
    const fSel = FD.f.length ? `<select data-f="folder"><option value="">📁 គ្រប់ Folder (${list.length})</option>${FD.f.map(f => `<option value="${E(f.id)}"${ff === f.id ? ' selected' : ''}>📁 ${E(f.name)} (${cnt(f.id)})</option>`).join('')}<option value="_"${ff === '_' ? ' selected' : ''}>(គ្មាន Folder) (${cnt('_')})</option></select>` : '';
    const tg = fTarget(), rf = cur && saved && fOf(cur) ? `<span class="pill oth" title="Folder របស់របាយការណ៍នេះ">📁 ${E(fName(fOf(cur)))}</span>` : '';
    return '<div class="rp-bar"><button type="button" class="p" data-a="pick">⬆ Upload Excel</button>' + fSel +
      (list.length ? `<select data-f="open"><option value="">📂 របាយការណ៍ដែលបានរក្សាទុក (${L.length}${ff ? '/' + list.length : ''})</option>${opts}</select>` : '') +
      (cur && !saved ? '<button type="button" class="p" data-a="save">💾 រក្សាទុក</button><span class="pill oth">មិនទាន់រក្សាទុក</span>' : '') +
      (cur && saved ? rf + (fOf(cur) ? '<button type="button" data-a="funset">↩ ដកចេញពី Folder</button>' : '') + '<button type="button" data-a="fmove">📂 ផ្លាស់ទីទៅ Folder</button><button type="button" data-a="del">🗑 លុបរបាយការណ៍នេះ</button>' : '') +
      '<button type="button" data-a="fnew">📁+ Folder ថ្មី</button>' +
      (tg ? `<button type="button" data-a="fren">✎ ប្តូរឈ្មោះ Folder «${E(fName(tg))}»</button><button type="button" data-a="fdel">🗑 លុប Folder «${E(fName(tg))}»</button>` : '') +
      '<span class="rp-hint">ឬអូស File .xlsx មកទីនេះ · ទិន្នន័យនេះដាច់ដោយឡែកពីតារាង Contract</span></div>';
  }
  function head(rp) {
    const ds = []; Object.values(rp.proc).forEach(a => a.forEach(e => ds.push(e.d))); ds.sort();
    const card = (v, t) => `<div><b style="font-size:.95rem;word-break:break-all">${E(v || '–')}</b><span>${t}</span></div>`;
    return '<div class="sum">' + card(rp.contract, 'Contract') + card(rp.style, 'Style') + card(rp.po, 'PO / Country') + card(rp.factory, 'Factory') +
      card(ds.length ? fd(ds[0]) + ' → ' + fd(ds[ds.length - 1]) : '', 'ថ្ងៃទិន្នន័យ') + card(rp.upd ? fd(rp.upd) : '', 'Update (Excel)') + card(rp.file, 'File') + '</div>';
  }
  function tabs(rp) {
    const T = [['sum', 'សង្ខេប'], ['daily', 'តាមថ្ងៃ'], ['line', 'តាម Line'], ['grp', 'ក្រុម × ពណ៌'], ['det', 'រាយលម្អិត'], ['size', 'តាម Size']];
    if (rp.emb.send.length || rp.emb.recv.length) T.push(['emb', 'ប៉ាក់ / ព្រីន']);
    T.push(['cmp', 'ប្រៀបធៀបតារាង Contract']);
    return '<div class="rp-bar">' + T.map(([k, n]) => `<button type="button" class="${view === k ? 'p' : ''}" data-a="v" data-v="${k}">${n}</button>`).join('') + '</div>';
  }
  function filt(rp, o) {
    let h = '';
    if (o.p) h += '<select data-f="proc">' + PR.filter(([k]) => rp.proc[k]).map(([k, n]) => `<option value="${k}"${fp === k ? ' selected' : ''}>${E(n)}</option>`).join('') + '</select>';
    if (o.c) h += '<select data-f="col"><option value="">Color ទាំងអស់</option>' + rp.col.map(c => `<option value="${E(c.color)}"${fc === c.color ? ' selected' : ''}>${E(short(c.color))}</option>`).join('') + '</select>';
    if (o.l) {
      const ls = [...new Set((rp.proc[fp] || []).map(e => e.l))].sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
      h += '<select data-f="line"><option value="">' + (fp === 'cut' ? 'Table' : 'Line') + ' ទាំងអស់</option>' + ls.map(l => `<option value="${E(l)}"${fl === l ? ' selected' : ''}>${E(l)}</option>`).join('') + '</select>';
    }
    return h ? '<div class="rp-bar">' + h + '</div>' : '';
  }
  const tbl = (hd, bd) => `<div class="wrap rp-w"><table><thead><tr>${hd}</tr></thead><tbody>${bd}</tbody></table></div>`;

  /* ---------- ទិដ្ឋភាព ---------- */
  function vSum(rp) {
    const P = ['cut', 'tcp', 'sew', 'iron', 'pack', 'rej', 'rem'].filter(k => rp.proc[k]);
    const BK = ['tcp', 'sew', 'iron'];
    /* ស្វែងរកក្រុម (Line) តែមួយ: បូកតែជួរដែល Line ត្រូវគ្នា · Plan យកពីតារាងចម្បង (Contract + Line) */
    const ln = e => String(e.l == null ? '' : e.l).trim();
    /* Line ត្រូវគ្នា ទោះសរសេរ «7» · «07» · «Line 7» · «L7» · «7线» */
    const nl = v => { const s = String(v == null ? '' : v).trim().toLowerCase(), m = /^(?:line|l|线|组|no\.?|#)?\s*0*(\d+(?:\.\d+)?)\s*(?:线|号|组)?$/.exec(s); return m ? String(+m[1]) : s; };
    const SS = {}, SN = { cut: 'Cut', tcp: 'TCP', sew: 'Sew', iron: 'Iron', pack: 'Pack' };
    /* យកសំខាន់តែ Take Cutting Piece · Sewing · Ironing (Cut/Pack មិនរាប់ជាក្រុម) */
    const KEY3 = ['tcp', 'sew', 'iron'];
    KEY3.forEach(k => (rp.proc[k] || []).forEach(e => { const l = ln(e); if (!l) return; (SS[l] = SS[l] || {})[k] = (SS[l][k] || 0) + N(e.t); }));
    const prodL = l => !!(SS[l].tcp || SS[l].sew || SS[l].iron), nSort = (a, b) => a.localeCompare(b, undefined, { numeric: true });
    /* បញ្ជីក្រុមក្នុងប្រអប់ស្វែងរក: ក្រុមដែលមាន TCP/Sew/Iron មុន · បន្ទាប់មកក្រុមដែលមានតែ Cut (តុកាត់) · បង្ហាញចំនួនក្បែរលេខ */
    const allLines = Object.keys(SS), allL = allLines.filter(prodL).sort(nSort);
    const cntG = k => allL.filter(l => SS[l][k]).length;
    const lblL = l => KEY3.filter(k => SS[l][k]).map(k => SN[k] + ' ' + F(SS[l][k])).join(' · ');
    const q = sg.trim().toLowerCase(), act = !!q;
    const eqL = (l, x) => { const a = nl(l); return a !== '' && a === nl(x); };
    const exact = act && allLines.some(l => eqL(l, q));
    const mt = e => !act || (exact ? eqL(e.l, q) : allLines.includes(ln(e)) && ln(e).toLowerCase().includes(q));
    const sv = (k, c) => act ? (rp.proc[k] || []).filter(e => mt(e) && (!c || e.c === c)).reduce((s, e) => s + N(e.t), 0) : sumT(rp, k, c);
    const lp = act && exact ? (typeof rows !== 'undefined' ? rows : []).filter(r => String(r.ut || '').trim().toLowerCase() === String(rp.contract || '').trim().toLowerCase() && eqL(r.line, q)).reduce((s, r) => s + (N(r.inq) > 0 ? N(r.inq) : N(r.plan)), 0) : 0;
    const hasE = !act && (rp.emb.send.length || rp.emb.recv.length);
    const pT = act ? lp : planT(rp), card = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
    /* Balance = Plan − ចំនួនពិត: វិជ្ជមាន (ក្រហម) = នៅខ្វះ · 0 ✓ = គ្រប់ · អវិជ្ជមាន (បៃតង) = លើស Plan */
    const balS = (v, plan) => { if (!plan) return '–'; const b = plan - v; return `<span style="font-weight:600;color:${b > 0 ? 'var(--bad,#c62828)' : 'var(--ok,#2e7d32)'}"${b < 0 ? ' title="លើស Plan"' : b > 0 ? ' title="នៅខ្វះ"' : ''}>${F(b)}${b === 0 ? ' ✓' : ''}</span>`; };
    const bar = '<div class="rp-bar"><label>ក្រុម / Line <input type="search" data-f="sg" list="rp_sgl" value="' + E(sg) + '" placeholder="ស្វែងរកក្រុម..." style="width:170px"></label><datalist id="rp_sgl">' + allL.map(l => `<option value="${E(l)}">${E(lblL(l))}</option>`).join('') + '</datalist>' +
      (allL.length ? '<span class="rp-hint">ក្រុមដែលបានធ្វើ <b>' + allL.length + '</b> · TCP <b>' + cntG('tcp') + '</b> ក្រុម · Sew <b>' + cntG('sew') + '</b> ក្រុម · Iron <b>' + cntG('iron') + '</b> ក្រុម</span>' : '<span class="rp-hint">មិនទាន់មានក្រុមណាធ្វើ (TCP/Sew/Iron)</span>') +
      (allL.length ? '<div style="flex:1 1 100%;display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">' + allL.map(l => `<button type="button" data-a="sgset" data-v="${E(l)}" class="${act && exact && eqL(l, q) ? 'p' : ''}" title="${E(lblL(l) + (SS[l].tcp || SS[l].sew ? '' : ' — មាន Iron តែគ្មាន TCP/Sew ក្នុងក្រុមនេះ (ឈ្មោះក្រុមក្នុងសន្លឹកអាចខុសគ្នា)'))}" style="padding:3px 10px;min-height:0">${SS[l].tcp || SS[l].sew ? '' : '⚠ '}<b>${E(l)}</b>${['tcp', 'sew', 'iron'].filter(k => SS[l][k]).map(k => ' · ' + SN[k] + ' ' + F(SS[l][k])).join('')}</button>`).join('') + '</div>' : '') +
      (act ? '<button type="button" data-a="sgx">✕ បង្ហាញទាំងអស់</button><span class="rp-hint">កំពុងបង្ហាញតែ ' + (exact ? 'ក្រុម <b>' + E(sg.trim()) + '</b>' : 'ក្រុមដែលមាន «' + E(sg.trim()) + '»') + ' · ចំនួនបូកពីជួរ Line នោះ' + (exact ? (lp ? ' · Input QTY ក្រុមនេះពីតារាងចម្បង' : ' · រកមិនឃើញ Input QTY ក្នុងតារាងចម្បង') : '') + '</span>' : '') + '</div>';
    const cards = '<div class="sum">' + card(pT ? F(pT) : '–', act ? 'Input QTY · ក្រុមនេះ' : 'Order Plan សរុប') + (act ? KEY3 : ['cut', 'tcp', 'sew', 'iron', 'pack']).filter(k => rp.proc[k]).map(k => { const v = sv(k); return card(F(v) + (pT ? ' · ' + pctS(v, pT) : ''), PN[k] + (BK.includes(k) && pT ? ' · Balance ' + balS(v, pT) : '') + (KEY3.includes(k) && v > 0 ? eyeB(k, '') : '')); }).join('') + '</div>';
    const line = (label, c, plan, tot) => { const pl = act && !tot ? 0 : plan; return `<tr${tot ? ' style="font-weight:700"' : ''}><td class="l" title="${E(c || '')}">${E(label)}</td><td>${pl ? F(pl) : (act ? '–' : F(pl))}</td>` +
      P.map(k => { if (act && !KEY3.includes(k)) return '<td class="rp-p">–</td>'; const v = sv(k, c), rv = act ? v : sumP(rp, k, c), mis = !act && c && rp.tot && rp.tot[k] && c in rp.tot[k] && N(rp.tot[k][c]) !== rv; const pc = ['rej', 'rem'].includes(k) || (act && !pl) ? '' : `<small class="rp-p"> ${pctS(v, pl)}</small>`; return `<td${mis ? ` title="${E('ផលបូកជួរ ' + F(rv) + ' ≠ សរុបសន្លឹក ' + F(rp.tot[k][c]) + (rp.tot[k][c] < rv ? ' (សរុបសន្លឹកតូចជាងជួរ → ប្រើផលបូកជួរ)' : ''))}"` : ''}>${F(v)}${pc}${mis ? ' <span style="color:var(--bad)">⚠</span>' : ''}${KEY3.includes(k) && v > 0 ? eyeB(k, c) : ''}</td>` + (BK.includes(k) ? `<td>${balS(v, pl)}</td>` : ''); }).join('') +
      (hasE ? `<td>${F(sumE(rp, 'send', c))}</td><td>${F(sumE(rp, 'recv', c))}</td>` : '') + '</tr>'; };
    const hd = '<th class="l">Color</th><th>' + (act ? 'Input' : 'Plan') + '</th>' + P.map(k => `<th>${E(PN[k])}</th>` + (BK.includes(k) ? '<th>Balance</th>' : '')).join('') + (hasE ? '<th>ប៉ាក់/ព្រីន ផ្ញើ</th><th>ទទួល</th>' : '');
    const cs = act ? rp.col.filter(c => KEY3.some(k => sv(k, c.color))) : rp.col;
    const body = cs.length || !act ? cs.map(c => line(short(c.color), c.color, c.planT)).join('') + line('សរុប', null, pT, 1) : '<tr><td colspan="30" class="rp-empty">រកមិនឃើញក្រុម «' + E(sg.trim()) + '» ក្នុងរបាយការណ៍នេះ</td></tr>';
    return bar + cards + tbl(hd, body);
  }

  function vDaily(rp) {
    const P = ['cut', 'tcp', 'sew', 'iron', 'pack', 'rej'].filter(k => rp.proc[k]);
    const m = new Map();
    P.forEach(k => rp.proc[k].forEach(e => { if (fc && e.c !== fc) return; if (!m.has(e.d)) m.set(e.d, {}); m.get(e.d)[k] = (m.get(e.d)[k] || 0) + e.t; }));
    const ds = [...m.keys()].sort(), tot = {};
    const bd = ds.map(d => `<tr><td class="l">${fd(d)}</td>${P.map(k => { const v = m.get(d)[k] || 0; tot[k] = (tot[k] || 0) + v; return `<td>${v ? F(v) : '–'}</td>`; }).join('')}</tr>`).join('');
    return filt(rp, { c: 1 }) + tbl('<th class="l">ថ្ងៃ</th>' + P.map(k => `<th>${E(PN[k])}</th>`).join(''), bd + `<tr style="font-weight:700"><td class="l">សរុប</td>${P.map(k => `<td>${F(tot[k])}</td>`).join('')}</tr>`) +
      '<div class="rp-hint" style="margin-top:6px">ចំណាំ៖ Cutting រាប់តាមថ្ងៃកាត់ · ផ្សេងទៀតរាប់តាមថ្ងៃកត់ត្រា</div>';
  }
  function vLine(rp) {
    const P = ['tcp', 'sew', 'iron', 'pack', 'rej'].filter(k => rp.proc[k]);
    const m = new Map();
    P.forEach(k => rp.proc[k].forEach(e => { if (fc && e.c !== fc) return; if (!m.has(e.l)) m.set(e.l, {}); m.get(e.l)[k] = (m.get(e.l)[k] || 0) + e.t; }));
    const ls = [...m.keys()].sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true })), tot = {};
    const bd = ls.map(l => `<tr><td class="l">Line ${E(l)}</td>${P.map(k => { const v = m.get(l)[k] || 0; tot[k] = (tot[k] || 0) + v; return `<td>${v ? F(v) : '–'}</td>`; }).join('')}</tr>`).join('');
    return filt(rp, { c: 1 }) + tbl('<th class="l">Line</th>' + P.map(k => `<th>${E(PN[k])}</th>`).join(''), bd + `<tr style="font-weight:700"><td class="l">សរុប</td>${P.map(k => `<td>${F(tot[k])}</td>`).join('')}</tr>`);
  }
  /* ក្រុម (Line) × ពណ៌: Contract មួយធ្វើច្រើនក្រុម · ពណ៌មួយធ្វើច្រើនក្រុម → ឃើញថាក្រុមណា TCP / Sew / Iron បានប៉ុន្មាន */
  const nlL = v => { const s = String(v == null ? '' : v).trim().toLowerCase(), m = /^(?:line|l|线|组|no\.?|#)?\s*0*(\d+(?:\.\d+)?)\s*(?:线|号|组)?$/.exec(s); return m ? String(+m[1]) : s; };
  const balX = (v, plan) => { if (!plan) return '–'; const b = plan - v; return `<span style="font-weight:600;color:${b > 0 ? 'var(--bad,#c62828)' : 'var(--ok,#2e7d32)'}"${b < 0 ? ' title="លើស Plan"' : b > 0 ? ' title="នៅខ្វះ"' : ''}>${F(b)}${b === 0 ? ' ✓' : ''}</span>`; };
  function vGrp(rp) {
    const S3 = ['tcp', 'sew', 'iron'].filter(k => rp.proc[k] && rp.proc[k].length);
    const lab = e => String(e.l == null ? '' : e.l).trim() || '–', key = e => nlL(lab(e));
    const q = sg.trim().toLowerCase(), act = !!q;
    /* line -> color -> {tcp,sew,iron} */
    const M = new Map(), names = new Map();
    S3.forEach(k => rp.proc[k].forEach(e => {
      const lk = key(e); if (!names.has(lk)) names.set(lk, lab(e));
      if (!M.has(lk)) M.set(lk, new Map());
      const cm = M.get(lk), c = e.c || '–'; if (!cm.has(c)) cm.set(c, {});
      cm.get(c)[k] = (cm.get(c)[k] || 0) + N(e.t);
    }));
    const sortL = (a, b) => String(names.get(a)).localeCompare(String(names.get(b)), undefined, { numeric: true });
    let LK = [...M.keys()].sort(sortL);
    const exact = act && LK.some(l => l === nlL(q));
    if (act) LK = LK.filter(l => (exact ? l === nlL(q) : String(names.get(l)).toLowerCase().includes(q)));
    const lPlan = lk => (typeof rows !== 'undefined' ? rows : []).filter(r => String(r.ut || '').trim().toLowerCase() === String(rp.contract || '').trim().toLowerCase() && nlL(r.line) === lk).reduce((s, r) => s + (N(r.inq) > 0 ? N(r.inq) : N(r.plan)), 0);
    const cPlan = c => (rp.col.find(x => x.color === c) || {}).planT || 0;
    const sumC = (cm, k) => [...cm.values()].reduce((s, o) => s + (o[k] || 0), 0);
    const hd = `<th class="l">${gm === 'line' ? 'ក្រុម / ពណ៌' : 'ពណ៌ / ក្រុម'}</th><th>${gm === 'line' ? 'Input QTY' : 'Plan'}</th>` + S3.map(k => `<th>${E(PN[k])}</th><th>Balance</th>`).join('');
    const hrow = (label, plan, get, l, c) => `<tr style="background:rgba(37,99,235,.09);font-weight:700"><td class="l">${label}</td><td>${plan ? F(plan) : '–'}</td>` + S3.map(k => { const v = get(k); return `<td>${F(v)}${v > 0 ? eyeB(k, c, l) : ''}</td><td>${balX(v, plan)}</td>`; }).join('') + '</tr>';
    const crow = (label, get, title, l, c) => `<tr><td class="l" style="padding-left:20px" title="${E(title || label)}">${E(label)}</td><td>–</td>` + S3.map(k => `<td>${get(k) ? F(get(k)) + eyeB(k, c, l) : '–'}</td><td>–</td>`).join('') + '</tr>';
    const tot = {}; S3.forEach(k => { tot[k] = 0; });
    let body = '';
    if (gm === 'line') {
      LK.forEach(lk => {
        const cm = M.get(lk), cs = [...cm.keys()].sort((a, b) => ((cm.get(b).tcp || 0) + (cm.get(b).sew || 0)) - ((cm.get(a).tcp || 0) + (cm.get(a).sew || 0)));
        S3.forEach(k => { tot[k] += sumC(cm, k); });
        body += hrow('ក្រុម / Line ' + E(names.get(lk)) + ' · ' + cm.size + ' ពណ៌', lPlan(lk), k => sumC(cm, k), names.get(lk), '');
        cs.forEach(c => { body += crow(short(c), k => cm.get(c)[k] || 0, c, names.get(lk), c); });
      });
    } else {
      const byC = new Map();
      LK.forEach(lk => M.get(lk).forEach((o, c) => { if (!byC.has(c)) byC.set(c, new Map()); byC.get(c).set(lk, o); }));
      [...byC.keys()].sort((a, b) => String(a).localeCompare(String(b))).forEach(c => {
        const lm = byC.get(c), ls = [...lm.keys()].sort(sortL);
        S3.forEach(k => { tot[k] += ls.reduce((s, l) => s + (lm.get(l)[k] || 0), 0); });
        body += hrow(E(short(c)) + ' · ' + ls.length + ' ក្រុម', act ? 0 : cPlan(c), k => ls.reduce((s, l) => s + (lm.get(l)[k] || 0), 0), '', c);
        ls.forEach(l => { body += crow('ក្រុម ' + names.get(l), k => lm.get(l)[k] || 0, null, names.get(l), c); });
      });
    }
    const tp = act ? (gm === 'line' ? LK.reduce((s, l) => s + lPlan(l), 0) : 0) : planT(rp);
    body += `<tr style="font-weight:700"><td class="l">សរុប</td><td>${tp ? F(tp) : '–'}</td>` + S3.map(k => `<td>${F(tot[k])}</td><td>${balX(tot[k], tp)}</td>`).join('') + '</tr>';
    const allL = [...M.keys()].sort(sortL).map(l => ({ n: names.get(l), t: S3.map(k => [...M.get(l).values()].reduce((s, o) => s + (o[k] || 0), 0)).map((v, j) => ({ tcp: 'TCP', sew: 'Sew', iron: 'Iron' }[S3[j]]) + ' ' + F(v)).join(' · ') }));
    const btn = (v, t) => `<button type="button" class="${gm === v ? 'p' : ''}" data-a="gm" data-v="${v}">${t}</button>`;
    const bar = '<div class="rp-bar">' + btn('line', 'ក្រុមជាមេ') + btn('color', 'ពណ៌ជាមេ') + '<label>ក្រុម <input type="search" data-f="sg" list="rp_sgl2" value="' + E(sg) + '" placeholder="ស្វែងរកក្រុម..." style="width:150px"></label><datalist id="rp_sgl2">' + allL.map(l => `<option value="${E(l.n)}">${E(l.t)}</option>`).join('') + '</datalist>' +
      (act ? '<button type="button" data-a="sgx">✕ បង្ហាញទាំងអស់</button>' : '') +
      '<span class="rp-hint">Input QTY របស់ក្រុមយកពីតារាងចម្បង (Contract + Line) · ជួរពណ៌បង្ហាញតែចំនួន</span></div>';
    return bar + (LK.length ? tbl(hd, body) : '<div class="rp-empty">' + (act ? 'រកមិនឃើញក្រុម «' + E(sg.trim()) + '»' : 'គ្មានទិន្នន័យ TCP / Sewing / Ironing') + '</div>');
  }
  function vDet(rp) {
    const a = (rp.proc[fp] || []).filter(e => (!fc || e.c === fc) && (!fl || e.l === fl));
    const tot = a.reduce((s, e) => s + e.t, 0), sz = rp.sz;
    const bd = a.map(e => `<tr><td class="l">${fd(e.d)}</td><td>${E(e.l)}</td><td class="l" title="${E(e.c)}">${E(short(e.c))}</td>${sz.map(z => `<td>${e.q[z] ? F(e.q[z]) : '–'}</td>`).join('')}<td><b>${F(e.t)}</b></td></tr>`).join('');
    const sums = sz.map(z => `<td>${F(a.reduce((s, e) => s + N(e.q[z]), 0))}</td>`).join('');
    return filt(rp, { p: 1, c: 1, l: 1 }) + tbl(`<th class="l">ថ្ងៃ</th><th>${fp === 'cut' ? 'Table' : 'Line'}</th><th class="l">Color</th>${sz.map(z => `<th>${E(z)}</th>`).join('')}<th>Total</th>`,
      bd + `<tr style="font-weight:700"><td class="l" colspan="3">សរុប (${a.length} ជួរ)</td>${sums}<td>${F(tot)}</td></tr>`);
  }
  function sizeTbl(rp, p, fcol) {
    const sz = rp.sz, cols = rp.col.filter(c => !fcol || c.color === fcol);
    let bd = '';
    cols.forEach(c => {
      const act = {}; sz.forEach(z => { act[z] = 0; });
      (rp.proc[p] || []).forEach(e => { if (e.c === c.color) sz.forEach(z => { act[z] += N(e.q[z]); }); });
      const aT = sz.reduce((s, z) => s + act[z], 0), nm = `<td class="l" rowspan="3" title="${E(c.color)}">${E(short(c.color))}</td>`;
      bd += `<tr>${nm}<td class="l">Plan</td>${sz.map(z => `<td>${F(c.plan[z])}</td>`).join('')}<td>${F(c.planT)}</td></tr>` +
        `<tr><td class="l">${E(PN[p])}</td>${sz.map(z => `<td>${F(act[z])}</td>`).join('')}<td><b>${F(aT)}</b></td></tr>` +
        `<tr><td class="l">ខ្វះ-លើស</td>${sz.map(z => { const d = act[z] - N(c.plan[z]); return `<td class="${d < 0 ? 'neg' : 'ok'}">${d > 0 ? '+' : ''}${F(d)}</td>`; }).join('')}<td class="${aT - c.planT < 0 ? 'neg' : 'ok'}">${aT - c.planT > 0 ? '+' : ''}${F(aT - c.planT)}</td></tr>`;
    });
    return tbl(`<th class="l">Color</th><th class="l"></th>${sz.map(z => `<th>${E(z)}</th>`).join('')}<th>Total</th>`, bd);
  }
  function vSize(rp) { return filt(rp, { p: 1, c: 1 }) + sizeTbl(rp, fp, fc); }
  function vEmb(rp) {
    const cs = rp.col.map(c => c.color);
    [...rp.emb.send, ...rp.emb.recv].forEach(e => { if (!cs.includes(e.c)) cs.push(e.c); });
    const sum = cs.map(c => { const s = sumE(rp, 'send', c), r = sumE(rp, 'recv', c); return `<tr><td class="l" title="${E(c)}">${E(short(c))}</td><td>${F(s)}</td><td>${F(r)}</td><td class="${s - r > 0 ? 'neg' : 'ok'}">${F(s - r)}</td></tr>`; }).join('');
    const S1 = sumE(rp, 'send'), R1 = sumE(rp, 'recv');
    const recs = [...rp.emb.send.map(e => ['ផ្ញើ', e]), ...rp.emb.recv.map(e => ['ទទួល', e])].sort((x, y) => x[1].d.localeCompare(y[1].d));
    const det = recs.map(([t, e]) => `<tr><td class="l">${t}</td><td class="l">${fd(e.d)}</td><td>${E(e.o)}</td><td class="l" title="${E(e.c)}">${E(short(e.c))}</td><td>${F(e.t)}</td></tr>`).join('');
    return tbl('<th class="l">Color</th><th>ផ្ញើចេញ</th><th>ទទួលមកវិញ</th><th>នៅសល់ខាងក្រៅ</th>', sum + `<tr style="font-weight:700"><td class="l">សរុប</td><td>${F(S1)}</td><td>${F(R1)}</td><td>${F(S1 - R1)}</td></tr>`) +
      '<div style="font-weight:600;margin:14px 0 6px">កំណត់ត្រា</div>' + tbl('<th class="l">ប្រភេទ</th><th class="l">ថ្ងៃ</th><th>D/O</th><th class="l">Color</th><th>Total</th>', det);
  }
  /* ---------- Apply ទៅតារាង Contract ---------- */
  const lineSum = (rp, p, l) => { const a = (rp.proc[p] || []).filter(e => S(e.l) === l); return { has: a.length > 0, v: a.reduce((s, e) => s + e.t, 0) }; };
  const szOf = (rp, p, l) => { const o = {}; (rp.proc[p] || []).forEach(e => { if (S(e.l) !== l) return; Object.keys(e.q).forEach(z => { o[z] = (o[z] || 0) + N(e.q[z]); }); }); return o; };
  function cmpPlan(rp) {
    const k = S(rp.contract).toLowerCase(), idx = [];
    (typeof rows !== 'undefined' ? rows : []).forEach((r, i) => { if (k && S(r.ut).toLowerCase() === k) idx.push(i); });
    const cnt = {}; idx.forEach(i => { const l = S(rows[i].line); cnt[l] = (cnt[l] || 0) + 1; });
    const items = idx.map(i => { const l = S(rows[i].line); return { i, l, dup: cnt[l] > 1, s: lineSum(rp, 'sew', l), c: lineSum(rp, 'tcp', l) }; });
    const used = new Set(items.map(x => x.l));
    const orphan = [...new Set((rp.proc.sew || []).map(e => e.l))].filter(l => !used.has(l)).map(l => [l, lineSum(rp, 'sew', l).v]);
    return { items, orphan };
  }
  function vCmp(rp) {
    const P = cmpPlan(rp);
    if (!P.items.length) return `<div class="rp-empty">មិនមាន Contract «${E(rp.contract)}» ក្នុងតារាងចម្បងទេ<br><small>Apply/ប្រៀបធៀប បានតែពេល UT/Contract No ក្នុងតារាង ដូចលេខ Contract ក្នុង Excel</small></div>`;
    const dif = (a, b) => `<td class="${a - b < 0 ? 'neg' : a - b > 0 ? 'ok' : ''}">${a - b > 0 ? '+' : ''}${F(a - b)}</td>`;
    const bd = P.items.map(x => {
      const r = rows[x.i], hasCut = r.cut !== '' && r.cut != null;
      const note = x.dup ? '<span class="neg">⚠ Line ជាន់គ្នា — រំលង</span>' : !x.s.has && !x.c.has ? '<span class="rp-p">គ្មានទិន្នន័យ Line នេះ</span>' : (r.al ? '<span class="rp-p">មានកំណត់ត្រាចែក Sewing</span>' : '✓');
      return `<tr><td>${E(r.line)}</td><td class="l">${E(r.style)}</td><td>${hasCut ? F(r.cut) : '–'}</td><td>${x.c.has ? F(x.c.v) : '–'}</td><td>${F(r.sew)}</td><td>${x.s.has ? F(x.s.v) : '–'}</td>${x.s.has ? dif(x.s.v, N(r.sew)) : '<td>–</td>'}<td class="l">${note} <button type="button" data-a="sz" data-i="${x.i}" title="មើល Size">📐</button></td></tr>`;
    }).join('');
    const orph = P.orphan.length ? `<div class="rp-hint" style="margin-top:6px;color:var(--warn,#b45309)">⚠ Line ក្នុង Excel ដែលគ្មានជួរ Contract នេះក្នុងតារាង (នឹងមិន Apply)៖ ${P.orphan.map(([l, v]) => 'Line ' + E(l) + ' (' + F(v) + ')').join(' · ')}</div>` : '';
    return '<div style="font-weight:600;margin-bottom:6px">ជួរក្នុងតារាងចម្បង ធៀបនឹង Excel (តាម Line)</div>' +
      tbl('<th>Line</th><th class="l">Style</th><th>Cuttable ក្នុងតារាង</th><th>Take Cutting Piece (Excel)</th><th>Sewing ក្នុងតារាង</th><th>Sewing (Excel)</th><th>ខុសគ្នា</th><th class="l">ស្ថានភាព</th>', bd) + orph +
      '<div class="rp-bar" style="margin-top:12px;padding:10px 12px;border:1px solid var(--bd);border-radius:10px;background:var(--card)">' +
      '<b>✅ Apply ទៅតារាង៖</b>' +
      `<label style="display:flex;align-items:center;gap:5px"><input type="checkbox" data-f="apsew"${ap.sew ? ' checked' : ''}> Sewing ← Sewing របស់ Line នោះ</label>` +
      `<label style="display:flex;align-items:center;gap:5px"><input type="checkbox" data-f="apcut"${ap.cut ? ' checked' : ''}> Cuttable ← Take Cutting Piece របស់ Line នោះ</label>` +
      `<label style="display:flex;align-items:center;gap:5px"><input type="checkbox" data-f="apsize"${ap.size ? ' checked' : ''}> 📐 រក្សា Size ក្នុងជួរ</label>` +
      '<button type="button" class="p" data-a="apply">Apply</button></div>' +
      '<div class="rp-hint" style="margin-top:6px">ជួរណាមាន Line ជាន់គ្នា ឬគ្មានទិន្នន័យ Line នោះក្នុង Excel នឹងត្រូវរំលង (មិនសរសេរជាន់ 0) · អាចចុច ↩ ត្រឡប់ ក្នុងទំព័រចម្បង</div>';
  }
  async function applyRows() {
    if (!cur) return;
    const P = cmpPlan(cur), ch = [];
    if (!ap.sew && !ap.cut) { say('សូមជ្រើស Sewing ឬ Cuttable យ៉ាងហោចណាស់មួយ', 1); return; }
    P.items.forEach(x => {
      if (x.dup) return;
      const r = rows[x.i], o = { i: x.i };
      if (ap.sew && x.s.has && N(r.sew) !== x.s.v) o.sew = x.s.v;
      if (ap.cut && x.c.has && N(r.cut) !== x.c.v) o.cut = x.c.v;
      if (ap.size) {
        const nz = {};
        if (ap.sew && x.s.has) nz.sew = szOf(cur, 'sew', x.l);
        if (ap.cut && x.c.has) nz.tcp = szOf(cur, 'tcp', x.l);
        const od = r.sz || {};
        if (Object.keys(nz).some(k => JSON.stringify(nz[k]) !== JSON.stringify(od[k]))) o.sz = nz;
      }
      if ('sew' in o || 'cut' in o || 'sz' in o) ch.push(o);
    });
    if (!ch.length) { say('គ្មានអ្វីត្រូវ Apply ទេ (តម្លៃដូចគ្នារួចហើយ ឬគ្មានទិន្នន័យ Line)', 1); return; }
    const al = ch.filter(o => 'sew' in o && rows[o.i].al).length;
    const over = ch.filter(o => { const r = rows[o.i], c = 'cut' in o ? o.cut : r.cut, s = 'sew' in o ? o.sew : N(r.sew); return c !== '' && c != null && s > N(c); }).length;
    let t = 'Apply ទៅ ' + ch.length + ' ជួរ (Contract ' + cur.contract + ')?';
    if (al) t += '\n⚠ ' + al + ' ជួរមានកំណត់ត្រាចែក Sewing — Sewing នឹងជំនួសដោយតម្លៃ Excel ហើយកំណត់ត្រាចែកមិនត្រូវកែ';
    if (over) t += '\n⚠ ' + over + ' ជួរ Sewing លើស Cuttable';
    const nsz = ch.filter(o => 'sz' in o).length;
    if (nsz) t += '\n📐 រក្សា Size ក្នុង ' + nsz + ' ជួរ';
    if (!await uiConfirm(t)) return;
    setPrev();
    ch.forEach(o => { const r = rows[o.i]; if ('sew' in o) r.sew = o.sew; if ('cut' in o) r.cut = o.cut; if ('sz' in o) r.sz = { ...(r.sz || {}), ...o.sz, at: tod() }; });
    persist(); render();
    draw(); say('Apply រួច ' + ch.length + ' ជួរ · ចុច ↩ ត្រឡប់ ក្នុងទំព័រចម្បង ប្រសិនបើចង់យកមកវិញ');
  }

  function draw() {
    if (!dlg) return;
    const b = dlg.querySelector('.rp-b');
    let h = '<div class="rp-msg"></div>' + bar();
    if (!cur) h += '<div class="rp-empty"><div style="font-size:2rem">📥</div><b>ចុច «⬆ Upload Excel» ឬអូស File មកទីនេះ</b><br>File Daily Report ដែលមានសន្លឹក Cutting · Take Cutting Piece · Sewing · Ironing · Packing<br><small>ទិន្នន័យនឹងមិនជាន់ទិន្នន័យ Contract ក្នុងតារាងទេ</small></div>';
    else {
      h += head(cur) + tabs(cur);
      const V = { sum: vSum, daily: vDaily, line: vLine, grp: vGrp, det: vDet, size: vSize, emb: vEmb, cmp: vCmp };
      h += (V[view] || vSum)(cur);
    }
    b.innerHTML = h;
    say(mTxt, mBad);
  }


  /* ---------- មើល Size របស់ជួរ Contract (ចុចលើ Contract ក្នុងតារាងចម្បង) · មិនកែទិន្នន័យ ---------- */
  function szHtml() {
    const r = rows[szRow]; if (!r) return '<div class="rp-empty">រកមិនឃើញជួរ</div>';
    load();
    const k = S(r.ut).toLowerCase(), l = S(r.line);
    const rp = cur && S(cur.contract).toLowerCase() === k ? cur : list.find(x => S(x.contract).toLowerCase() === k);
    let h = '';
    if (rp) {
      const sz = rp.sz, PS = ['tcp', 'sew', 'iron', 'pack', 'rej'].filter(p => rp.proc[p]);
      const bd = PS.map(p => { const o = szOf(rp, p, l), t = sz.reduce((s, z) => s + N(o[z]), 0); return `<tr><td class="l">${E(PN[p])}</td>${sz.map(z => `<td>${o[z] ? F(o[z]) : '–'}</td>`).join('')}<td><b>${F(t)}</b></td></tr>`; }).join('');
      h += `<div style="font-weight:600;margin-bottom:6px">Line ${E(l)} · ${E(r.ut)} (ពី Excel${cur === rp && !saved ? ' · មិនទាន់រក្សាទុក' : ''})</div>` + tbl(`<th class="l"></th>${sz.map(z => `<th>${E(z)}</th>`).join('')}<th>Total</th>`, bd);
      h += '<div style="font-weight:600;margin:14px 0 6px">Contract ទាំងមូល (គ្រប់ Line) ធៀបនឹង Plan</div><div class="rp-bar"><select data-f="szp">' + PR.filter(([p]) => rp.proc[p]).map(([p, n]) => `<option value="${p}"${szP === p ? ' selected' : ''}>${E(n)}</option>`).join('') + '</select></div>' + sizeTbl(rp, szP, '');
    } else if (r.sz && (r.sz.sew || r.sz.tcp)) {
      const labs = [...new Set([...Object.keys(r.sz.sew || {}), ...Object.keys(r.sz.tcp || {})])];
      const row = (n, o) => o ? `<tr><td class="l">${n}</td>${labs.map(z => `<td>${o[z] ? F(o[z]) : '–'}</td>`).join('')}<td><b>${F(labs.reduce((s, z) => s + N(o[z]), 0))}</b></td></tr>` : '';
      h += `<div style="font-weight:600;margin-bottom:6px">Line ${E(l)} · ${E(r.ut)} (Size ដែលបានរក្សាទុក${r.sz.at ? ' · ' + fd(r.sz.at) : ''})</div>` + tbl(`<th class="l"></th>${labs.map(z => `<th>${E(z)}</th>`).join('')}<th>Total</th>`, row('Take Cutting Piece', r.sz.tcp) + row('Sewing', r.sz.sew));
      h += '<div class="rp-hint" style="margin-top:6px">មិនមាន Daily Report នៃ Contract នេះក្នុងប្រព័ន្ធ — បង្ហាញតែ Size ដែលបាន Apply ពីមុន</div>';
    } else h = `<div class="rp-empty">មិនទាន់មានទិន្នន័យ Size សម្រាប់ Contract «${E(r.ut)}»<br><small>Upload Daily Report នៃ Contract នេះ រួច Apply ដើម្បីរក្សា Size</small></div>`;
    return h;
  }
  window.rptSize = function (i) {
    css(); szRow = i;
    if (!szDlg) {
      szDlg = document.createElement('dialog'); szDlg.id = 'rptSz'; szDlg.style.cssText = 'max-width:920px;width:96%';
      szDlg.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b>📐 Size ពី Daily Report</b><button type="button" data-a="x">បិទ</button></div><div class="rp-b2"></div>';
      document.body.appendChild(szDlg);
      szDlg.addEventListener('click', e => { if (e.target.closest('[data-a="x"]')) szDlg.close(); });
      szDlg.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.f === 'szp') { szP = e.target.value; szDlg.querySelector('.rp-b2').innerHTML = szHtml(); } });
    }
    szDlg.querySelector('.rp-b2').innerHTML = szHtml();
    if (!szDlg.open) szDlg.showModal();
  };

  window.openRpt = function () {
    mk(); load();
    if (!cur && list.length) { cur = list[0]; saved = true; fp = cur.proc.sew ? 'sew' : Object.keys(cur.proc)[0]; }
    else if (cur && saved) { const x = list.find(r => r.id === cur.id); if (!x) { cur = list[0] || null; saved = !!cur; } }
    draw();
    if (!dlg.open) dlg.showModal();
  };
  window.rptBuild = build; /* សម្រាប់តេស្ត */
})();
