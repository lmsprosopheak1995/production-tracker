/* Cloud sync: localStorage (prod*) <-> Supabase table app_data */
(function () {
  const supa = supabase.createClient(
    'https://eodpyjfzakcelgmyinzx.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVvZHB5amZ6YWtjZWxnbXlpbnp4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1OTU0MjQsImV4cCI6MjExMjE3MTQyNH0.DheHifmwe3eijU0lPamPYiww-GXKhwEPCCUhqxFSqzA'
  );
  const T = 'app_data';
  const synced = k => /^prod/.test(k) && !/^prod_(prev|ui|sc_v2|tg|emode)/.test(k);
  const _set = Storage.prototype.setItem, _rem = Storage.prototype.removeItem;
  const getD = () => { try { return JSON.parse(localStorage.getItem('cloud_dirty') || '[]'); } catch (e) { return []; } };
  const setD = a => _set.call(localStorage, 'cloud_dirty', JSON.stringify(a));
  let applying = false, ready = false, timer = null, badge = null;

  function status(t) { if (badge) badge.firstChild.textContent = '☁ ' + t; }

  function mark(k) {
    if (applying || !synced(k)) return;
    const d = getD();
    if (!d.includes(k)) { d.push(k); setD(d); }
    clearTimeout(timer); timer = setTimeout(push, 1500);
  }
  Storage.prototype.setItem = function (k, v) { _set.call(this, k, v); if (this === localStorage) mark(k); };
  Storage.prototype.removeItem = function (k) { _rem.call(this, k); if (this === localStorage) mark(k); };

  async function push() {
    if (!ready) return;
    const d = getD(); if (!d.length) return;
    const sent = {};
    const up = d.map(k => { sent[k] = localStorage.getItem(k); return { key: k, value: sent[k], updated_at: new Date().toISOString() }; });
    status('កំពុងរក្សាទុក...');
    const { data, error } = await supa.from(T).upsert(up, { onConflict: 'key' }).select();
    if (error) { console.warn(error); status('រក្សាទុកមិនបាន'); return; }
    data.forEach(r => _set.call(localStorage, 'cloud_t_' + r.key, r.updated_at));
    setD(getD().filter(k => !(k in sent) || localStorage.getItem(k) !== sent[k]));
    status('បានរក្សាទុក');
  }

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

  function makeBadge(email) {
    const name = String(email || '').replace('@production.local', '');
    badge = document.createElement('div');
    badge.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:9998;display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #ccc;border-radius:8px;padding:6px 10px;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.15)';
    badge.innerHTML = '<span>☁</span><b>👤 ' + name.replace(/</g, '&lt;') + '</b><button type="button" style="padding:4px 10px;cursor:pointer">🚪 ចាកចេញ</button>';
    badge.lastChild.onclick = async () => {
      if (!confirm('ចាកចេញពីគណនី?')) return;
      await push();
      await supa.auth.signOut();
      location.reload();
    };
    document.body.appendChild(badge);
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

  async function start() {
    const { data } = await supa.auth.getSession();
    if (!data.session) { showLogin(); return; }
    if (!badge) makeBadge(data.session.user.email);
    try {
      status('កំពុងទាញទិន្នន័យ...');
      if (await pull()) { ready = true; status('បានភ្ជាប់'); push(); }
    } catch (e) { console.warn(e); status('Offline (មិនទាន់ sync)'); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
