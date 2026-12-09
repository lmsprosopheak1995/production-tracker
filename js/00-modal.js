/* 🪟 Modal ផ្ទាល់ខ្លួន ជំនួស confirm() / alert() របស់ browser
   - uiConfirm(សារ, {title, ok, cancel, danger}) → Promise<boolean>  (ប្រើ: if(!await uiConfirm("...")) return;)
   - uiAlert(សារ, {title, ok})                    → Promise<void>
   - ស្ទីលតាម <dialog> ដែលមានស្រាប់ (ពណ៌ light/dark, .ft, button.p) · Esc / ចុចខាងក្រៅ = បោះបង់
   - ត្រូវផ្ទុកមុនគេ (មុន 00-supabase.js) */
(function () {
  function css() {
    if (document.getElementById('uiMdStyle')) return;
    const s = document.createElement('style'); s.id = 'uiMdStyle';
    s.textContent =
      'dialog.ui-md{max-width:440px;width:92%;padding:0;overflow:hidden}' +
      'dialog.ui-md .ui-h{display:flex;align-items:center;gap:10px;padding:16px 20px 4px;font-weight:700;font-size:1.02rem}' +
      'dialog.ui-md .ui-i{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:1.1rem;background:color-mix(in srgb,var(--ac,#1d6fd8) 16%,transparent)}' +
      'dialog.ui-md.danger .ui-i{background:color-mix(in srgb,var(--bad,#c62828) 16%,transparent)}' +
      'dialog.ui-md .ui-b{padding:8px 20px 4px;white-space:pre-wrap;word-break:break-word;line-height:1.65;font-size:.94rem;max-height:56vh;overflow:auto}' +
      'dialog.ui-md .ft{margin:0;padding:12px 20px 16px;border-top:0}' +
      'dialog.ui-md button{min-height:38px;min-width:92px;border-radius:9px}' +
      'dialog.ui-md button.ui-danger{background:var(--bad,#c62828);border-color:var(--bad,#c62828);color:#fff}' +
      'dialog.ui-md.wide{max-width:680px}' +
      'dialog.ui-md .ui-d{margin:8px 20px 0;max-height:46vh;overflow:auto;border:1px solid var(--bd,#d9dde3);border-radius:10px;padding:8px 10px;font-size:.84rem;line-height:1.5}' +
      'dialog.ui-md .ui-d table{width:100%;border-collapse:collapse;margin-bottom:6px}' +
      'dialog.ui-md .ui-d th,dialog.ui-md .ui-d td{padding:4px 6px;text-align:right;border-bottom:1px solid var(--bd,#d9dde3);vertical-align:top}' +
      'dialog.ui-md .ui-d th:first-child,dialog.ui-md .ui-d td:first-child{text-align:left}' +
      'dialog.ui-md .ui-d thead th{position:sticky;top:-8px;background:var(--card,#fff);font-size:.78rem;color:var(--mut,#6b7280)}' +
      'dialog.ui-md .ui-d h5{margin:12px 0 4px;font-size:.82rem}' +
      'dialog.ui-md button:focus-visible{outline:2px solid var(--ac,#1d6fd8);outline-offset:2px}';
    document.head.appendChild(s);
  }
  let seq = 0;
  function open(msg, o, withCancel) {
    css();
    o = o || {};
    const text = String(msg == null ? '' : msg);
    const danger = o.danger != null ? !!o.danger : withCancel && /លុប|ចាកចេញ|ជំនួស/.test(text);
    const id = 'uiMd' + (++seq);
    const title = o.title || (withCancel ? (danger ? 'បញ្ជាក់ការលុប / ផ្លាស់ប្តូរ' : 'សូមបញ្ជាក់') : 'សេចក្តីជូនដំណឹង');
    const icon = withCancel ? (danger ? '🗑' : '❓') : (/^\s*⚠/.test(text) ? '⚠' : 'ℹ');
    const dlg = document.createElement('dialog');
    dlg.className = 'ui-md' + (danger ? ' danger' : '') + (o.html ? ' wide' : '');
    dlg.setAttribute('role', withCancel ? 'alertdialog' : 'dialog');
    dlg.setAttribute('aria-labelledby', id + 't');
    dlg.setAttribute('aria-describedby', id + 'b');
    const bx = s => { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
    dlg.innerHTML = '<div class="ui-h"><span class="ui-i" aria-hidden="true">' + icon + '</span><span id="' + id + 't">' + bx(title) + '</span></div>' +
      '<div class="ui-b" id="' + id + 'b">' + bx(text.replace(/^\s*⚠\s*/, (m) => (icon === '⚠' ? '' : m))) + '</div>' +
      (o.html ? '<div class="ui-d" tabindex="0">' + o.html + '</div>' : '') +
      '<div class="ft">' + (withCancel ? '<button type="button" data-r="0">' + bx(o.cancel || 'បោះបង់') + '</button>' : '') +
      '<button type="button" data-r="1" class="p' + (danger ? ' ui-danger' : '') + '">' + bx(o.ok || (withCancel ? 'យល់ព្រម' : 'យល់ហើយ')) + '</button></div>';
    document.body.appendChild(dlg);
    return new Promise(res => {
      let done = false;
      const fin = v => { if (done) return; done = true; try { dlg.close(); } catch (e) { } dlg.remove(); res(v); };
      dlg.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('button[data-r]');
        if (b) fin(b.dataset.r === '1');
        else if (e.target === dlg) fin(false);
      });
      dlg.addEventListener('cancel', e => { e.preventDefault(); fin(false); });
      dlg.addEventListener('close', () => fin(false));
      dlg.showModal();
      /* ការលុប: focus លើ «បោះបង់» ដើម្បីការពារចុចខុស */
      const f = dlg.querySelector(danger && withCancel ? 'button[data-r="0"]' : 'button[data-r="1"]');
      if (f) f.focus();
    });
  }
  /* uiPick(សារ, [{id,label,sub,hint}], {title, current, none}) → Promise<id | '' (ដកការជ្រើស) | undefined (បោះបង់)> */
  window.uiPick = function (msg, items, o) {
    css(); o = o || {};
    const bx = s => { const d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
    const id = 'uiMd' + (++seq), dlg = document.createElement('dialog');
    dlg.className = 'ui-md wide';
    dlg.setAttribute('aria-labelledby', id + 't');
    dlg.innerHTML = '<div class="ui-h"><span class="ui-i" aria-hidden="true">🔗</span><span id="' + id + 't">' + bx(o.title || 'ជ្រើសរើស') + '</span></div>' +
      '<div class="ui-b">' + bx(msg) + '</div>' +
      '<div style="padding:8px 20px 0"><input type="search" data-q placeholder="ស្វែងរក..." style="width:100%"></div>' +
      '<div class="ui-d ui-pk" tabindex="0"></div>' +
      '<div class="ft"><button type="button" data-r="x">បោះបង់</button>' + (o.current ? '<button type="button" data-r="n">' + bx(o.none || 'ដកការភ្ជាប់') + '</button>' : '') + '</div>';
    document.body.appendChild(dlg);
    const box = dlg.querySelector('.ui-pk'), qi = dlg.querySelector('[data-q]');
    const draw = () => {
      const q = qi.value.trim().toLowerCase();
      const L = items.filter(x => !q || (String(x.label) + ' ' + String(x.sub || '')).toLowerCase().includes(q));
      box.innerHTML = L.length ? L.map(x => '<button type="button" data-id="' + bx(x.id).replace(/"/g, '&quot;') + '" style="display:block;width:100%;text-align:left;margin:0 0 6px;padding:8px 10px;border-radius:9px' + (x.id === o.current ? ';border-color:var(--ac,#1d6fd8);background:color-mix(in srgb,var(--ac,#1d6fd8) 12%,transparent)' : '') + '">' +
        (x.hint ? '<span style="float:right;font-size:.72rem;color:var(--ok,#2e7d32)">' + bx(x.hint) + '</span>' : '') +
        '<b style="font-weight:600">' + bx(x.label) + '</b>' + (x.sub ? '<br><span style="font-size:.78rem;color:var(--mut,#6b7280)">' + bx(x.sub) + '</span>' : '') + '</button>').join('') : '<div style="text-align:center;color:var(--mut,#6b7280);padding:10px">រកមិនឃើញ</div>';
    };
    draw();
    return new Promise(res => {
      let done = false;
      const fin = v => { if (done) return; done = true; try { dlg.close(); } catch (e) { } dlg.remove(); res(v); };
      qi.addEventListener('input', draw);
      dlg.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('button');
        if (b) { if (b.dataset.id != null) fin(b.dataset.id); else if (b.dataset.r === 'n') fin(''); else if (b.dataset.r === 'x') fin(undefined); }
        else if (e.target === dlg) fin(undefined);
      });
      dlg.addEventListener('cancel', e => { e.preventDefault(); fin(undefined); });
      dlg.addEventListener('close', () => fin(undefined));
      dlg.showModal();
      qi.focus();
    });
  };
  /* uiPrompt(សារ, {title, value, placeholder, ok, max}) → Promise<string | null> */
  window.uiPrompt = function (msg, o) {
    css(); o = o || {};
    const bx = s => { const d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
    const id = 'uiMd' + (++seq), dlg = document.createElement('dialog');
    dlg.className = 'ui-md';
    dlg.setAttribute('aria-labelledby', id + 't');
    dlg.innerHTML = '<div class="ui-h"><span class="ui-i" aria-hidden="true">✎</span><span id="' + id + 't">' + bx(o.title || 'បញ្ចូលព័ត៌មាន') + '</span></div>' +
      '<div class="ui-b">' + bx(msg) + '</div>' +
      '<div style="padding:8px 20px 0"><input type="text" data-q maxlength="' + (o.max || 80) + '" placeholder="' + bx(o.placeholder || '').replace(/"/g, '&quot;') + '" style="width:100%"></div>' +
      '<div class="ft"><button type="button" data-r="0">បោះបង់</button><button type="button" data-r="1" class="p">' + bx(o.ok || 'យល់ព្រម') + '</button></div>';
    document.body.appendChild(dlg);
    const qi = dlg.querySelector('[data-q]'); qi.value = o.value == null ? '' : String(o.value);
    return new Promise(res => {
      let done = false;
      const fin = v => { if (done) return; done = true; try { dlg.close(); } catch (e) { } dlg.remove(); res(v); };
      qi.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fin(qi.value); } });
      dlg.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('button[data-r]');
        if (b) fin(b.dataset.r === '1' ? qi.value : null); else if (e.target === dlg) fin(null);
      });
      dlg.addEventListener('cancel', e => { e.preventDefault(); fin(null); });
      dlg.addEventListener('close', () => fin(null));
      dlg.showModal(); qi.focus(); qi.select();
    });
  };
  window.uiConfirm = (msg, o) => open(msg, o, true);
  window.uiAlert = (msg, o) => open(msg, o, false).then(() => undefined);
})();
