/* Khói Bếp Nhà — tiện ích giao diện */
(function (root) {
  'use strict';
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    flame: '<path d="M12 21c4 0 7-2.8 7-6.8 0-3.7-2.7-6.2-4.4-9.2-.6 2.4-1.8 3.6-3.1 4.3C11.6 6.6 10 4.5 8.4 3 8.6 6.6 5 9.4 5 14.2 5 18.2 8 21 12 21z"/><path d="M12 21c-1.8 0-3-1.3-3-3 0-2 1.7-3 2.4-4.6.9 1.3 3.6 2.4 3.6 4.6 0 1.7-1.2 3-3 3z"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 7.5h6M9 11h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    chev: '<path d="m9 6 6 6-6 6"/>', back: '<path d="m15 5-7 7 7 7"/>', left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="m14 6 4 4"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    meat: '<path d="M14.5 4.5c3 0 5 2.4 5 5.5 0 4.2-3.8 9-8.5 9C7 19 4.5 16.5 4.5 13c0-4.6 5-8.5 10-8.5z"/><circle cx="14" cy="10" r="2"/>',
    fish: '<path d="M3 12c3-4.5 7-6 10.5-6 3 0 5.5 2.5 7.5 6-2 3.5-4.5 6-7.5 6C10 18 6 16.5 3 12z"/><path d="M3 12 1.5 8.5M3 12l-1.5 3.5"/><circle cx="16" cy="10.5" r="1"/>',
    bottle: '<path d="M10 2h4v4l1.5 3v12a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V9L10 6z"/><path d="M8.5 13h7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>',
    leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19c3-4 6-6.5 10-8.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    truck: '<path d="M2 6h11v10H2zM13 10h4l3 3v3h-7z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>', phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    scale: '<path d="M12 3v18M5 21h14M6 7h12M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.6 2.2H4.4z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>', sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>', db: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'
  };
  const icon = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => (n == null || isNaN(n)) ? '—' : Math.round(n).toLocaleString('vi-VN') + ' đ';
  const num = (n, d = 2) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: d });
  const kg = (k, d = 3) => num(k, d) + ' kg';
  const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const DOWL = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const dow = (d) => new Date(d + 'T00:00:00Z').getUTCDay();
  function dayWords(d) {
    if (!d) return '';
    const diff = Math.round((new Date(d + 'T00:00:00Z') - new Date(Data.today() + 'T00:00:00Z')) / 864e5);
    const base = `${d.slice(8, 10)}/${d.slice(5, 7)}`;
    if (diff === 0) return 'Hôm nay'; if (diff === 1) return 'Ngày mai'; if (diff === 2) return 'Ngày kia'; if (diff === -1) return 'Hôm qua';
    if (diff > 2 && diff < 7) return DOWL[dow(d)] + ' ' + base;
    return base;
  }
  function when(dt) { if (!dt) return 'Chưa hẹn giờ'; const t = Data.timeOf(dt); return dayWords(Data.dayOf(dt)) + (t ? ' · ' + t : ''); }
  function soon(dt) {
    if (!dt) return '';
    const now = Data.nowLocal(); if (dt < now) return 'đã qua';
    const mins = Math.round((new Date(dt + ':00Z') - new Date(now + ':00Z')) / 60000);
    if (mins < 60) return 'còn ' + mins + ' phút'; if (mins < 24 * 60) return 'còn ' + Math.round(mins / 60) + ' giờ'; return 'còn ' + Math.round(mins / 1440) + ' ngày';
  }

  function toast(msg, opts = {}) {
    let hud = document.querySelector('.hud');
    if (!hud) { hud = document.createElement('div'); hud.className = 'hud'; hud.setAttribute('role', 'status'); hud.setAttribute('aria-live', 'polite'); document.body.appendChild(hud); }
    const el = document.createElement('div'); el.className = 'toast' + (opts.err ? ' err' : '');
    el.innerHTML = icon(opts.err ? 'alert' : 'check') + `<span>${esc(msg)}</span>` + (opts.action ? `<button type="button">${esc(opts.action)}</button>` : '');
    hud.appendChild(el);
    let done = false; const kill = () => { if (done) return; done = true; el.style.transition = 'opacity .25s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 260); };
    if (opts.action) el.querySelector('button').onclick = () => { kill(); try { opts.onAction(); } catch (e) { toast(e.message, { err: true }); } };
    setTimeout(kill, opts.action ? 6500 : (opts.err ? 4200 : 2400));
  }
  const err = (m) => toast(m, { err: true });

  const stack = [];
  function sheet({ title, body, foot = '', wide = false, id = '', onMount, guard = true }) {
    const scrim = document.createElement('div'); scrim.className = 'scrim';
    scrim.innerHTML = `<div class="sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}" data-sheet="${esc(id)}"><div class="sheet-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close aria-label="Đóng">${icon('x')}</button></div><div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}</div>`;
    document.body.appendChild(scrim);
    const el = scrim.querySelector('.sheet'); const ctx = { el, dirty: false };
    if (guard) el.addEventListener('input', () => { ctx.dirty = true; });
    ctx.close = (force) => new Promise(async res => {
      if (!force && ctx.dirty) { const r = await confirm({ title: 'Bỏ phần đang nhập?', message: 'Thông tin vừa nhập chưa được lưu.', ok: 'Bỏ', cancel: 'Nhập tiếp', danger: true }); if (!r) return res(false); }
      scrim.remove(); const i = stack.indexOf(ctx); if (i >= 0) stack.splice(i, 1); res(true);
    });
    scrim.addEventListener('mousedown', e => { if (e.target === scrim) ctx.close(); });
    el.querySelector('[data-close]').onclick = () => ctx.close();
    stack.push(ctx); if (onMount) onMount(ctx);
    setTimeout(() => { const f = el.querySelector('[autofocus]'); if (f) f.focus(); }, 60);
    return ctx;
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length && !document.querySelector('.dlg')) stack[stack.length - 1].close(); });
  function confirm({ title, message = '', ok = 'Đồng ý', cancel = 'Thôi', danger = false }) {
    return new Promise(resolve => {
      const s = document.createElement('div'); s.className = 'scrim'; s.style.alignItems = 'center'; s.style.zIndex = 200;
      s.innerHTML = `<div class="dlg" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><h4>${esc(title)}</h4>${message ? `<p>${esc(message)}</p>` : ''}<div class="acts"><button class="btn" data-c>${esc(cancel)}</button><button class="btn ${danger ? 'dark' : 'pri'}" data-ok>${esc(ok)}</button></div></div>`;
      document.body.appendChild(s);
      const done = v => { s.remove(); resolve(v); };
      s.querySelector('[data-c]').onclick = () => done(false); s.querySelector('[data-ok]').onclick = () => done(true);
      s.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } });
      setTimeout(() => s.querySelector('[data-ok]').focus(), 40);
    });
  }
  async function run(btn, fn, okMsg) {
    if (btn && (btn.disabled || btn.classList.contains('busy'))) return;
    if (btn) { btn.classList.add('busy'); btn.disabled = true; }
    try { const r = await fn(); if (okMsg) toast(typeof okMsg === 'function' ? okMsg(r) : okMsg); return r; }
    catch (e) { err(e.message || String(e)); return undefined; }
    finally { if (btn && btn.isConnected) { btn.classList.remove('busy'); btn.disabled = false; } }
  }
  function fieldErr(input, msg) { if (!input) return; input.classList.add('err'); input.setAttribute('aria-invalid', 'true'); const f = input.closest('.field'); if (f) { let m = f.querySelector('.err-msg'); if (!m) { m = document.createElement('div'); m.className = 'err-msg'; f.appendChild(m); } m.textContent = msg; } input.focus(); }
  function clearErr(scope) { scope.querySelectorAll('.err').forEach(i => { i.classList.remove('err'); i.removeAttribute('aria-invalid'); }); scope.querySelectorAll('.field .err-msg').forEach(m => m.remove()); }
  const dish = (p, cls = '') => `<span class="dish d-${p ? p.kind : 'khac'} ${cls}">${icon(p && p.kind === 'ca' ? 'fish' : p && p.kind === 'khac' ? 'bottle' : 'meat')}</span>`;
  const ownerPill = (o) => o === 'CUSTOMER' ? '<span class="pill p-cust">Của khách</span>' : '<span class="pill p-ember">Của mình</span>';
  function download(name, text, type = 'application/json') { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400); return true; } catch (e) { return false; } }

  root.UI = { icon, esc, money, num, kg, DOW, DOWL, dow, dayWords, when, soon, toast, err, sheet, confirm, run, fieldErr, clearErr, dish, ownerPill, download, sheets: stack };
})(window);
