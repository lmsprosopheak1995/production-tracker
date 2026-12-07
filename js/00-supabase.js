/* Cloud sync: localStorage (prod*) <-> Supabase table app_data */
(function () {
  const SB_URL = 'https://eodpyjfzakcelgmyinzx.supabase.co';
  const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVvZHB5amZ6YWtjZWxnbXlpbnp4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1OTU0MjQsImV4cCI6MjExMjE3MTQyNH0.DheHifmwe3eijU0lPamPYiww-GXKhwEPCCUhqxFSqzA';
  const supa = supabase.createClient(SB_URL, SB_KEY);
  const T = 'app_data';
  const synced = k => /^prod/.test(k) && !/^prod_(prev|ui|sc_v2|tg|emode|sb|cv|cols|lastbk|theme|bk_snooze|daily_prev|hist_prev)/.test(k);
  const _set = Storage.prototype.setItem, _rem = Storage.prototype.removeItem;
  const getD = () => { try { return JSON.parse(localStorage.getItem('cloud_dirty') || '[]'); } catch (e) { return []; } };
  const setD = a => _set.call(localStorage, 'cloud_dirty', JSON.stringify(a));
  let applying = false, ready = false, timer = null, pushing = false, again = false, retryT = null, tok = null, toastEl = null, toastT = null, curStatus = 'កំពុងភ្ជាប់...', lastOk = null, userName = '';

  function status(t) {
    curStatus = t;
    if (/បានរក្សាទុក|បានភ្ជាប់/.test(t)) lastOk = new Date();
    refreshSet();
  }

  function mark(k) {
    if (applying || !synced(k)) return;
    const d = getD();
    if (!d.includes(k)) { d.push(k); setD(d); }
    clearTimeout(timer); timer = setTimeout(push, 800);
  }
  Storage.prototype.setItem = function (k, v) { _set.call(this, k, v); if (this === localStorage) mark(k); };
  Storage.prototype.removeItem = function (k) { _rem.call(this, k); if (this === localStorage) mark(k); };

  function toast(text, bad) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9997;padding:8px 14px;border-radius:10px;font-size:.84rem;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.25);transition:opacity .25s;pointer-events:none;font-family:inherit';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.style.background = bad ? '#dc2626' : '#16a34a';
    toastEl.style.color = '#fff';
    toastEl.style.opacity = '1';
    clearTimeout(toastT);
    toastT = setTimeout(() => { toastEl.style.opacity = '0'; }, bad ? 4000 : 1800);
  }

  async function push() {
    if (!ready) return;
    if (pushing) { again = true; return; }
    const d = getD(); if (!d.length) return;
    pushing = true;
    const sent = {};
    const up = d.map(k => { sent[k] = localStorage.getItem(k); return { key: k, value: sent[k], updated_at: new Date().toISOString() }; });
    status('កំពុងរក្សាទុក...');
    toast('☁ កំពុងរក្សាទុក...');
    try {
      const { data, error } = await supa.from(T).upsert(up, { onConflict: 'key' }).select();
      if (error) throw error;
      data.forEach(r => _set.call(localStorage, 'cloud_t_' + r.key, r.updated_at));
      setD(getD().filter(k => !(k in sent) || localStorage.getItem(k) !== sent[k]));
      status('បានរក្សាទុក');
      toast('✔ បានរក្សាទុកទៅ Cloud');
      clearTimeout(retryT);
    } catch (e) {
      console.warn(e);
      status('រក្សាទុកមិនបាន (នឹងព្យាយាមម្តងទៀត)');
      toast('✖ រក្សាទុកទៅ Cloud មិនបាន · នឹងព្យាយាមម្តងទៀត', true);
      clearTimeout(retryT); retryT = setTimeout(push, 15000);
    }
    pushing = false;
    if (again) { again = false; push(); }
  }

  /* រក្សាទុកមុនបិទ tab / ប្តូរ app (keepalive) */
  function flush() {
    const d = getD();
    if (!ready || !tok || !d.length) return;
    const body = JSON.stringify(d.map(k => ({ key: k, value: localStorage.getItem(k), updated_at: new Date().toISOString() })));
    if (body.length > 60000) return; /* keepalive កំណត់ ~64KB */
    try {
      fetch(SB_URL + '/rest/v1/' + T + '?on_conflict=key', {
        method: 'POST', keepalive: true,
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
        body
      });
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);
  addEventListener('online', () => { clearTimeout(retryT); push(); });
  supa.auth.onAuthStateChange((ev, sess) => { tok = sess ? sess.access_token : null; });

  async function pull() {
    const { data, error } = await supa.from(T).select('*');
    if (error) throw error;
    const dirty = getD(), have = new Set(); let changed = false;
    applying = true;
    for (const r of data) {
      have.add(r.key);
      if (dirty.includes(r.key) || !synced(r.key)) continue;
      if (localStorage.getItem('cloud_t_' + r.key) === r.updated_at) continue;
      if (r.value == null) _rem.call(localStorage, r.key); else _set.call(localStorage, r.key, r.value);
      _set.call(localStorage, 'cloud_t_' + r.key, r.updated_at);
      changed = true;
    }
    applying = false;
    // ទិន្នន័យក្នុង browser ដែល cloud មិនទាន់មាន → បញ្ជូនឡើង
    const d = getD();
    for (const k of Object.keys(localStorage)) if (synced(k) && !have.has(k) && !d.includes(k)) d.push(k);
    setD(d);
    if (changed) { location.reload(); return false; }
    return true;
  }

  /* ===== ការកំណត់ (Settings) ===== */
  function setStyle() {
    if (document.getElementById('csStyle')) return;
    const st = document.createElement('style');
    st.id = 'csStyle';
    st.textContent =
      '#cloudSet{border:0;padding:0;margin:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;font-family:inherit;background:var(--bg,#f3f4f6);color:var(--tx,inherit)}' +
      '#cloudSet[open]{display:flex;flex-direction:column}' +
      '#cloudSet::backdrop{background:rgba(0,0,0,.5)}' +
      '#cloudSet .cs-h{flex:none;background:var(--card,#fff);display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid rgba(128,128,128,.25);font-weight:700;font-size:1.05rem}' +
      '#cloudSet .cs-x{border:0;background:none;font-size:20px;cursor:pointer;color:inherit}' +
      '#cloudSet .cs-b{flex:1;overflow:auto;width:100%;max-width:1200px;margin:0 auto;box-sizing:border-box;padding:20px;display:flex;flex-direction:row;flex-wrap:wrap;align-items:flex-start;align-content:flex-start;gap:16px}' +
      '#cloudSet .cs-s{flex:1 1 280px;box-sizing:border-box}' +
      '#cloudSet button.cs-d{flex:1 1 100%}' +
      '#cloudSet .cs-s{background:var(--card,#fff);border:1px solid rgba(128,128,128,.3);border-radius:12px;padding:12px 14px}' +
      '#cloudSet .cs-t{font-size:.78rem;opacity:.65;margin-bottom:6px;font-weight:600}' +
      '#cloudSet .cs-r{display:flex;justify-content:space-between;gap:8px;font-size:.9rem;margin:3px 0}' +
      '#cloudSet input{box-sizing:border-box;width:100%;padding:9px 11px;font:inherit;border:1.5px solid rgba(128,128,128,.4);border-radius:8px;background:transparent;color:inherit;margin-bottom:8px}' +
      '#cloudSet button.cs-btn{width:100%;padding:9px;font:inherit;font-weight:600;border-radius:8px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit;cursor:pointer}' +
      '#cloudSet button.cs-p{background:#2563eb;border-color:#2563eb;color:#fff}' +
      '#cloudSet button.cs-d{color:#dc2626;border-color:#dc2626}' +
      '#cloudSet button:disabled{opacity:.6;cursor:wait}' +
      '#cloudSet .cs-m{font-size:.8rem;min-height:16px;margin-top:6px}' +
      '#cloudSetFab{position:fixed;right:12px;bottom:12px;z-index:9998;width:44px;height:44px;border-radius:50%;border:1px solid #ccc;background:#fff;font-size:20px;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2)}';
    document.head.appendChild(st);
  }

  function esc2(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  function buildSet() {
    setStyle();
    let d = document.getElementById('cloudSet');
    if (d) return d;
    d = document.createElement('dialog');
    d.id = 'cloudSet';
    d.innerHTML =
      '<div class="cs-h"><span>⚙ ការកំណត់</span><button type="button" class="cs-x" id="csClose" aria-label="បិទ">✕</button></div>' +
      '<div class="cs-b">' +
        '<div class="cs-s"><div class="cs-t">គណនី</div>' +
          '<div class="cs-r"><span>អ្នកប្រើ</span><b id="csUser"></b></div></div>' +
        '<div class="cs-s"><div class="cs-t">☁ Cloud Sync (Supabase)</div>' +
          '<div class="cs-r"><span>ស្ថានភាព</span><b id="csSt"></b></div>' +
          '<div class="cs-r"><span>ជោគជ័យចុងក្រោយ</span><span id="csTime">–</span></div>' +
          '<button type="button" class="cs-btn cs-p" id="csSync" style="margin-top:10px">🔄 Sync ឥឡូវនេះ</button>' +
          '<div class="cs-m" id="csSM"></div></div>' +
        '<div class="cs-s"><div class="cs-t">ប្តូរពាក្យសម្ងាត់</div>' +
          '<input id="csP1" type="password" autocomplete="new-password" placeholder="ពាក្យសម្ងាត់ថ្មី (យ៉ាងតិច ៨ តួ)">' +
          '<input id="csP2" type="password" autocomplete="new-password" placeholder="បញ្ជាក់ពាក្យសម្ងាត់ថ្មី">' +
          '<button type="button" class="cs-btn" id="csPw">ប្តូរពាក្យសម្ងាត់</button>' +
          '<div class="cs-m" id="csPM"></div></div>' +
        '<button type="button" class="cs-btn cs-d" id="csOut">🚪 ចាកចេញ</button>' +
      '</div>';
    document.body.appendChild(d);
    const $ = id => d.querySelector('#' + id);
    $('csClose').onclick = () => d.close();
    d.addEventListener('click', e => { if (e.target === d) d.close(); });

    $('csSync').onclick = async () => {
      const b = $('csSync'), m = $('csSM');
      b.disabled = true; m.textContent = 'កំពុង sync...'; m.style.color = '';
      try {
        if (!(await pull())) return;
        const dirty = getD();
        for (const k of Object.keys(localStorage)) if (synced(k) && !dirty.includes(k)) dirty.push(k);
        setD(dirty);
        ready = true;
        await push();
        await syncImages();
        m.textContent = '✔ Sync រួចរាល់'; m.style.color = '#16a34a';
      } catch (e) { m.textContent = '✖ Sync មិនបាន'; m.style.color = '#dc2626'; console.warn(e); }
      b.disabled = false; refreshSet();
    };

    $('csPw').onclick = async () => {
      const a = $('csP1').value, b2 = $('csP2').value, m = $('csPM');
      m.style.color = '#dc2626';
      if (a.length < 8) { m.textContent = 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៨ តួ'; return; }
      if (a !== b2) { m.textContent = 'ពាក្យសម្ងាត់មិនដូចគ្នា'; return; }
      const { error } = await supa.auth.updateUser({ password: a });
      if (error) { m.textContent = 'ប្តូរមិនបាន៖ ' + error.message; return; }
      m.style.color = '#16a34a'; m.textContent = '✔ បានប្តូរពាក្យសម្ងាត់';
      $('csP1').value = ''; $('csP2').value = '';
    };

    $('csOut').onclick = async () => {
      if (!confirm('ចាកចេញពីគណនី?')) return;
      try { await push(); } catch (e) {}
      await supa.auth.signOut();
      location.reload();
    };
    return d;
  }

  function refreshSet() {
    const d = document.getElementById('cloudSet');
    if (d) {
      d.querySelector('#csUser').textContent = userName;
      const st = d.querySelector('#csSt');
      st.textContent = curStatus;
      st.style.color = /មិនបាន|Offline/.test(curStatus) ? '#dc2626' : '#16a34a';
      d.querySelector('#csTime').textContent = lastOk ? lastOk.toLocaleTimeString('en-GB') : '–';
    }
    const it = document.getElementById('cloudSetBtn');
    if (it) it.dataset.warn = /មិនបាន|Offline/.test(curStatus) ? '1' : '';
    const lab = document.getElementById('cloudSetBtn');
    if (lab) {
      const w = document.createTreeWalker(lab, NodeFilter.SHOW_TEXT);
      let n; while ((n = w.nextNode())) if (/ការកំណត់/.test(n.nodeValue)) n.nodeValue = 'ការកំណត់' + (lab.dataset.warn ? ' ⚠' : '');
    }
  }

  function openSet() { const d = buildSet(); refreshSet(); if (!d.open) d.showModal(); }

  /* បន្ថែមម៉ឺនុយ "ការកំណត់" ក្នុង sidebar (ចម្លងរចនាបថពី "Dark / Light") */
  function addMenu() {
    if (document.getElementById('cloudSetBtn')) return true;
    const sbEl = document.getElementById('sb');
    if (!sbEl) return false;
    let hit = null;
    sbEl.querySelectorAll('*').forEach(e => {
      if (/Dark\s*\/\s*Light/.test(e.textContent) && ![...e.children].some(c => /Dark\s*\/\s*Light/.test(c.textContent))) hit = e;
    });
    if (!hit) return false;
    const item = hit.closest('[onclick],button,a') || hit;
    const clone = item.cloneNode(true);
    clone.id = 'cloudSetBtn';
    clone.removeAttribute('onclick');
    clone.onclick = e => { e.preventDefault(); e.stopPropagation(); openSet(); };
    const w = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (/Dark\s*\/\s*Light/.test(n.nodeValue)) n.nodeValue = 'ការកំណត់';
      else if (n.nodeValue.trim()) n.nodeValue = '⚙';
    }
    item.parentNode.insertBefore(clone, item.nextSibling);
    const fab = document.getElementById('cloudSetFab'); if (fab) fab.remove();
    refreshSet();
    return true;
  }

  function makeSettings(email) {
    userName = String(email || '').replace('@production.local', '');
    buildSet();
    if (!addMenu()) {
      setTimeout(() => {
        if (!document.getElementById('cloudSetBtn') && !document.getElementById('cloudSetFab')) {
          setStyle();
          const f = document.createElement('button');
          f.id = 'cloudSetFab'; f.type = 'button'; f.textContent = '⚙'; f.title = 'ការកំណត់';
          f.onclick = openSet;
          document.body.appendChild(f);
        }
      }, 1500);
    }
    const sbEl = document.getElementById('sb');
    if (sbEl) new MutationObserver(() => { if (!document.getElementById('cloudSetBtn')) addMenu(); }).observe(sbEl, { childList: true, subtree: true });
    refreshSet();
  }

  function showLogin(msg) {
    if (!document.getElementById('clStyle')) {
      const st = document.createElement('style');
      st.id = 'clStyle';
      st.textContent =
        '#cloudLogin{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:"Kantumruy Pro",system-ui,sans-serif;background:linear-gradient(135deg,#1e3a8a 0%,#2563eb 55%,#38bdf8 100%)}' +
        '#cloudLogin .cl-card{width:100%;max-width:380px;background:#fff;color:#0f172a;border-radius:18px;padding:32px 28px;box-shadow:0 20px 50px rgba(0,0,0,.3);text-align:center}' +
        '#cloudLogin .cl-logo{width:68px;height:68px;margin:0 auto 12px;border-radius:50%;background:#eff6ff;display:flex;align-items:center;justify-content:center;font-size:34px}' +
        '#cloudLogin h2{margin:0 0 4px;font-size:1.25rem}' +
        '#cloudLogin .cl-sub{margin:0 0 22px;color:#64748b;font-size:.85rem}' +
        '#cloudLogin label{display:block;text-align:left;font-size:.8rem;font-weight:600;margin:0 0 5px;color:#334155}' +
        '#cloudLogin .cl-f{margin-bottom:14px;text-align:left}' +
        '#cloudLogin input{box-sizing:border-box;width:100%;padding:11px 13px;font:inherit;font-size:.95rem;border:1.5px solid #cbd5e1;border-radius:10px;background:#fff;color:#0f172a;outline:none;transition:border-color .15s,box-shadow .15s}' +
        '#cloudLogin input:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.18)}' +
        '#cloudLogin .cl-pw{position:relative}' +
        '#cloudLogin .cl-pw input{padding-right:44px}' +
        '#cloudLogin .cl-eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:none;cursor:pointer;font-size:18px;padding:6px}' +
        '#cloudLogin .cl-btn{width:100%;margin-top:6px;padding:12px;font:inherit;font-weight:700;font-size:1rem;color:#fff;background:#2563eb;border:0;border-radius:10px;cursor:pointer;transition:background .15s}' +
        '#cloudLogin .cl-btn:hover{background:#1d4ed8}' +
        '#cloudLogin .cl-btn:disabled{opacity:.6;cursor:wait}' +
        '#cloudLogin .cl-err{min-height:20px;margin-top:12px;color:#dc2626;font-size:.82rem}';
      document.head.appendChild(st);
    }
    const o = document.createElement('div');
    o.id = 'cloudLogin';
    o.innerHTML =
      '<div class="cl-card">' +
        '<div class="cl-logo">🏭</div>' +
        '<h2>ប្រព័ន្ធតាមដានផែនការផលិតកម្ម</h2>' +
        '<p class="cl-sub">សូមចូលដើម្បីបន្ត</p>' +
        '<div class="cl-f"><label for="clE">ឈ្មោះអ្នកប្រើ</label>' +
          '<input id="clE" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="បញ្ចូលឈ្មោះអ្នកប្រើ"></div>' +
        '<div class="cl-f"><label for="clP">ពាក្យសម្ងាត់</label>' +
          '<div class="cl-pw"><input id="clP" type="password" autocomplete="current-password" placeholder="បញ្ចូលពាក្យសម្ងាត់">' +
          '<button type="button" class="cl-eye" id="clV" aria-label="បង្ហាញពាក្យសម្ងាត់">👁</button></div></div>' +
        '<button type="button" class="cl-btn" id="clB">ចូល</button>' +
        '<div class="cl-err" id="clM">' + (msg || '') + '</div>' +
      '</div>';
    document.body.appendChild(o);
    const E = o.querySelector('#clE'), P = o.querySelector('#clP'), B = o.querySelector('#clB'), M = o.querySelector('#clM');
    o.querySelector('#clV').onclick = () => { P.type = P.type === 'password' ? 'text' : 'password'; };
    const go = async () => {
      const u = E.value.trim().toLowerCase();
      if (!u || !P.value) { M.textContent = 'សូមបញ្ចូលឈ្មោះអ្នកប្រើ និងពាក្យសម្ងាត់'; return; }
      B.disabled = true; B.textContent = 'កំពុងចូល...'; M.textContent = '';
      const { error } = await supa.auth.signInWithPassword({ email: u.includes('@') ? u : u + '@production.local', password: P.value });
      if (error) { M.textContent = 'ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ'; B.disabled = false; B.textContent = 'ចូល'; P.select(); }
      else { o.remove(); start(); }
    };
    B.onclick = go;
    E.onkeydown = e => { if (e.key === 'Enter') P.focus(); };
    P.onkeydown = e => { if (e.key === 'Enter') go(); };
    setTimeout(() => E.focus(), 50);
  }

  /* ===== រូប Style: IndexedDB <-> Supabase Storage (bucket: style-images) ===== */
  const BK = 'style-images';
  const enc = k => btoa(unescape(encodeURIComponent(k))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.jpg';
  const dec = n => {
    try {
      if (!/\.jpg$/.test(n)) return null;
      let b = n.slice(0, -4).replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return decodeURIComponent(escape(atob(b)));
    } catch (e) { return null; }
  };
  const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const jset = (k, v) => _set.call(localStorage, k, JSON.stringify(v));
  const getKnown = () => jget('cloud_img_known', {});
  const setKnown = o => jset('cloud_img_known', o);
  const getQ = () => jget('cloud_img_q', []);
  const setQ = a => jset('cloud_img_q', a);
  function addQ(op, k) { setQ(getQ().filter(x => x.k !== k).concat([{ op, k }])); }
  let imgHooked = false, imgSyncing = false, imgWarn = false;
  let _imgPut = null, _imgDel = null;

  async function upKey(k) {
    const blob = imgMem.get(k);
    if (!blob) return;
    const { error } = await supa.storage.from(BK).upload(enc(k), blob, { upsert: true, contentType: blob.type || 'image/jpeg' });
    if (error) throw error;
    try { /* កត់ត្រាពេលវេលា ដើម្បីកុំទាញរូបខ្លួនឯងវិញ */
      const { data } = await supa.storage.from(BK).list('', { search: enc(k), limit: 5 });
      const o = (data || []).find(x => x.name === enc(k));
      if (o) { const kn = getKnown(); kn[k] = o.updated_at || o.created_at || '1'; setKnown(kn); }
    } catch (e) {}
  }
  async function rmKey(k) {
    const { error } = await supa.storage.from(BK).remove([enc(k)]);
    if (error) throw error;
    const kn = getKnown(); delete kn[k]; setKnown(kn);
  }
  function imgFail(e) {
    console.warn('image sync', e);
    if (!imgWarn) { imgWarn = true; toast('✖ Sync រូបភាពមិនបាន (ពិនិត្យ Storage bucket)', true); }
  }

  function installImgHooks() {
    if (imgHooked || typeof window.imgPut !== 'function' || typeof window.imgDel !== 'function') return;
    imgHooked = true;
    _imgPut = window.imgPut; _imgDel = window.imgDel;
    window.imgPut = async function (k, blob) {
      await _imgPut(k, blob);
      if (!ready) { addQ('up', k); return; }
      try { await upKey(k); } catch (e) { addQ('up', k); imgFail(e); }
    };
    window.imgDel = async function (k) {
      await _imgDel(k);
      if (!ready) { addQ('del', k); return; }
      try { await rmKey(k); } catch (e) { addQ('del', k); imgFail(e); }
    };
  }

  async function listRemote() {
    const m = new Map();
    for (let off = 0; ; off += 1000) {
      const { data, error } = await supa.storage.from(BK).list('', { limit: 1000, offset: off, sortBy: { column: 'name', order: 'asc' } });
      if (error) throw error;
      (data || []).forEach(o => { const k = o.id ? dec(o.name) : null; if (k) m.set(k, o.updated_at || o.created_at || '1'); });
      if (!data || data.length < 1000) break;
    }
    return m;
  }

  async function syncImages() {
    if (imgSyncing || !ready || !installImgHooksOk()) return;
    imgSyncing = true; imgWarn = false;
    let changed = false;
    try {
      for (let i = 0; i < 30 && typeof imgDB !== 'undefined' && imgDB === null; i++) await new Promise(r => setTimeout(r, 100));
      await new Promise(r => setTimeout(r, 500));

      /* 1) ដំណើរការ queue ដែលនៅជាប់ */
      for (const it of getQ()) {
        try {
          if (it.op === 'up') { if (imgMem.has(it.k)) await upKey(it.k); }
          else await rmKey(it.k);
          setQ(getQ().filter(x => x.k !== it.k));
        } catch (e) { imgFail(e); }
      }

      /* 2) ប្រៀបធៀប */
      const remote = await listRemote();
      const known = getKnown(), q = getQ();
      const pendDel = new Set(q.filter(x => x.op === 'del').map(x => x.k));
      const pendUp = new Set(q.filter(x => x.op === 'up').map(x => x.k));
      const failed = new Set();

      const down = [];
      remote.forEach((t, k) => { if (!pendDel.has(k) && (!imgMem.has(k) || (known[k] !== t && !pendUp.has(k)))) down.push(k); });
      let n = 0;
      for (const k of down) {
        toast('☁ កំពុងទាញរូបភាព ' + (++n) + '/' + down.length + '...');
        try {
          const { data, error } = await supa.storage.from(BK).download(enc(k));
          if (error) throw error;
          await _imgPut(k, data); changed = true;
        } catch (e) { failed.add(k); imgFail(e); }
      }

      /* រូបក្នុង browser ដែល cloud គ្មាន */
      const ups = [];
      for (const k of [...imgMem.keys()]) {
        if (remote.has(k)) continue;
        if (known[k] !== undefined && !pendUp.has(k)) { await _imgDel(k); changed = true; } /* ត្រូវបានលុបពីកុំព្យូទ័រផ្សេង */
        else ups.push(k);
      }
      n = 0;
      for (const k of ups) {
        toast('☁ កំពុងបញ្ជូនរូបភាព ' + (++n) + '/' + ups.length + '...');
        try { await upKey(k); setQ(getQ().filter(x => x.k !== k)); } catch (e) { addQ('up', k); imgFail(e); }
      }

      /* 3) កត់ត្រាស្ថានភាពចុងក្រោយ */
      const r2 = await listRemote(), kn = {};
      const pd = new Set(getQ().filter(x => x.op === 'del').map(x => x.k));
      r2.forEach((t, k) => { if (imgMem.has(k) && !pd.has(k) && !failed.has(k)) kn[k] = t; });
      setKnown(kn);
      if (down.length || ups.length || changed) toast('✔ រូបភាព sync រួចរាល់');
    } catch (e) { imgFail(e); }
    imgSyncing = false;
    if (changed) {
      try { if (typeof render === 'function') render(); if (typeof imd !== 'undefined' && imd.open && typeof imgDraw === 'function') imgDraw(); } catch (e) {}
    }
  }
  const installImgHooksOk = () => { installImgHooks(); return imgHooked; };

  /* ===== Loading overlay (ទាញទិន្នន័យពី Cloud) ===== */
  let loadEl = null, slowT = null;
  function showLoad(msg) {
    if (!document.getElementById('clLoadStyle')) {
      const st = document.createElement('style');
      st.id = 'clLoadStyle';
      st.textContent =
        '#cloudLoad{position:fixed;inset:0;z-index:9990;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(15,23,42,.72);backdrop-filter:blur(4px);color:#fff;font-family:"Kantumruy Pro",system-ui,sans-serif;text-align:center;padding:20px;animation:clIn .2s}' +
        '#cloudLoad .cl-sp{width:54px;height:54px;border-radius:50%;border:5px solid rgba(255,255,255,.25);border-top-color:#fff;animation:clSpin .8s linear infinite}' +
        '#cloudLoad .cl-t{font-size:1.05rem;font-weight:600}' +
        '#cloudLoad .cl-s{font-size:.82rem;opacity:.75;min-height:18px}' +
        '#cloudLoad .cl-bar{width:220px;max-width:70vw;height:4px;border-radius:2px;background:rgba(255,255,255,.2);overflow:hidden}' +
        '#cloudLoad .cl-bar i{display:block;height:100%;width:40%;background:#60a5fa;border-radius:2px;animation:clBar 1.1s ease-in-out infinite}' +
        '@keyframes clSpin{to{transform:rotate(360deg)}}' +
        '@keyframes clBar{0%{margin-left:-40%}100%{margin-left:100%}}' +
        '@keyframes clIn{from{opacity:0}to{opacity:1}}' +
        '@media (prefers-reduced-motion:reduce){#cloudLoad .cl-sp,#cloudLoad .cl-bar i{animation-duration:2.5s}}';
      document.head.appendChild(st);
    }
    if (!loadEl) {
      loadEl = document.createElement('div');
      loadEl.id = 'cloudLoad';
      loadEl.setAttribute('role', 'status');
      loadEl.setAttribute('aria-live', 'polite');
      loadEl.innerHTML = '<div class="cl-sp"></div><div class="cl-t"></div><div class="cl-bar"><i></i></div><div class="cl-s"></div>';
      document.body.appendChild(loadEl);
    }
    loadEl.querySelector('.cl-t').textContent = msg || 'កំពុងទាញទិន្នន័យពី Cloud...';
    loadEl.querySelector('.cl-s').textContent = '';
    clearTimeout(slowT);
    slowT = setTimeout(() => { if (loadEl) loadEl.querySelector('.cl-s').textContent = 'ប្រើពេលយូរជាងធម្មតា... សូមរង់ចាំ ឬពិនិត្យអ៊ីនធឺណិត'; }, 8000);
  }
  function hideLoad() {
    clearTimeout(slowT);
    if (loadEl) { loadEl.remove(); loadEl = null; }
  }

  async function start() {
    showLoad('កំពុងពិនិត្យគណនី...');
    let session = null;
    try { session = (await supa.auth.getSession()).data.session; } catch (e) { console.warn(e); }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    /* Offline: token ចាស់ refresh មិនបាន ≠ ចេញពីគណនី — កុំបង្ខំ login ម្តងទៀត */
    if (!session && navigator.onLine === false && Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k))) { hideLoad(); status('Offline (មិនទាន់ sync)'); return; }
    if (!session) { hideLoad(); showLogin(); return; }
    if (!userName) makeSettings(session.user.email);
    installImgHooks();
    try {
      status('កំពុងទាញទិន្នន័យ...');
      showLoad('កំពុងទាញទិន្នន័យពី Cloud...');
      if (await pull()) { ready = true; status('បានភ្ជាប់'); hideLoad(); push(); syncImages(); }
      /* បើ pull() ត្រឡប់ false ទំព័រកំពុង reload — រក្សា overlay រហូតដល់ reload */
    } catch (e) { console.warn(e); status('Offline (មិនទាន់ sync)'); hideLoad(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
