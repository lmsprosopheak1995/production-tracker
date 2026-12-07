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
    const o = document.createElement('div');
    o.id = 'cloudLogin';
    o.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center';
    o.innerHTML = '<div style="background:#fff;padding:24px;border-radius:10px;width:300px;display:flex;flex-direction:column;gap:10px">' +
      '<b style="font-size:16px">ចូលប្រើប្រាស់</b>' +
      '<input id="clE" type="text" autocapitalize="none" placeholder="ឈ្មោះអ្នកប្រើ" style="padding:8px">' +
      '<input id="clP" type="password" placeholder="ពាក្យសម្ងាត់" style="padding:8px">' +
      '<button id="clB" style="padding:8px">ចូល</button>' +
      '<div id="clM" style="color:#c00;font-size:12px">' + (msg || '') + '</div></div>';
    document.body.appendChild(o);
    const go = async () => {
      const { error } = await supa.auth.signInWithPassword({ email: (v => v.includes('@') ? v : v + '@production.local')(o.querySelector('#clE').value.trim().toLowerCase()), password: o.querySelector('#clP').value });
      if (error) o.querySelector('#clM').textContent = 'ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ';
      else { o.remove(); start(); }
    };
    o.querySelector('#clB').onclick = go;
    o.querySelector('#clP').onkeydown = e => { if (e.key === 'Enter') go(); };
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
