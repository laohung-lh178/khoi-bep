/* Bếp Khói Nhà — màn khoá bằng mã PIN 4 số.
   Admin: toàn quyền. Staff: dùng đơn, mẻ, menu; không vào mục Dữ liệu và không đổi giờ các mẻ.
   Mã PIN KHÔNG nằm trong mã nguồn: máy chủ Supabase kiểm (bcrypt). Máy đã đăng nhập đúng một lần
   thì nhớ dấu băm của mã đó để mở lại được khi mất mạng. */
(function () {
  'use strict';
  const KEY = 'khoibep-auth';
  const DAYS = 30;
  // Băm FNV-1a 32-bit có muối — không để mã PIN dạng chữ trong mã nguồn.
  const h = (s) => { let x = 0x811c9dc5; for (const ch of 'khoibep|' + s) { x ^= ch.charCodeAt(0); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16); };
  const CKEY = 'khoibep-auth-cache';
  const salt = () => { try { let v = ls().getItem(CKEY + '-salt'); if (!v) { v = Math.random().toString(36).slice(2); ls().setItem(CKEY + '-salt', v); } return v; } catch (e) { return 'x'; } };
  const cache = () => { try { return JSON.parse(ls().getItem(CKEY) || '{}'); } catch (e) { return {}; } };
  let checking = false;
  const NAME = { admin: 'Admin', staff: 'Nhân viên' };
  const ls = () => { try { return window.localStorage; } catch (e) { return null; } };
  let pin = ''; let fails = 0; let waitUntil = 0;

  function read() {
    try { const v = JSON.parse(ls().getItem(KEY) || 'null'); if (v && (v.role === 'admin' || v.role === 'staff') && Date.now() - v.at < DAYS * 864e5 && !(window.Sync && Sync.enabled && !ls().getItem('khoibep-pin'))) return v.role; } catch (e) { /* bỏ qua */ }
    return null;
  }
  const Auth = window.Auth = {
    get role() { return Data.role; },
    name: (r) => NAME[r || Data.role] || '',
    /** Kiểm mã: hỏi máy chủ; mất mạng thì so với mã đã đăng nhập đúng trước đây trên máy này. */
    async check(code) {
      const r = window.Sync ? await Sync.checkPin(code) : undefined;
      if (r === 'admin' || r === 'staff') { const c = cache(); c[h(salt() + code)] = r; try { ls().setItem(CKEY, JSON.stringify(c)); } catch (e) { /* bỏ qua */ } return r; }
      if (r === null) return null;
      return cache()[h(salt() + code)] || (r === undefined ? undefined : null);
    },
    async login(code) {
      const r = await Auth.check(code); if (!r) return r;
      Data.role = r; try { ls().setItem(KEY, JSON.stringify({ role: r, at: Date.now() })); } catch (e) { /* bỏ qua */ }
      if (window.Sync) { Sync.setPin(code); Sync.syncNow(); }
      return r;
    },
    logout() { Data.role = null; if (window.Sync) Sync.clearPin(); try { ls().removeItem(KEY); } catch (e) { /* bỏ qua */ } pin = ''; App.dirty = false; location.hash = '#/today'; App.render(); }
  };
  Data.role = read();

  const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'];
  function lockHTML(msg = '', info = '') {
    const wait = Math.max(0, Math.ceil((waitUntil - Date.now()) / 1000));
    return `<div class="lock"><div class="lock-card">
      <img class="locklogo" src="img/logo-cream.png" alt="Bếp Khói Nhà">
      <h1 class="display" style="margin:18px 0 4px">Nhập mã PIN</h1><p class="lock-sub">Mã 4 số của admin hoặc nhân viên</p>
      <div class="pins ${msg ? 'shake' : ''}" aria-live="polite" aria-label="Đã nhập ${pin.length} trên 4 số">${[0, 1, 2, 3].map(i => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div>
      <div class="lock-msg" role="alert">${wait ? 'Sai nhiều lần. Thử lại sau ' + wait + ' giây.' : UI.esc(msg) || `<span style="color:#F7E3BD">${UI.esc(info)}</span>`}</div>
      <div class="keypad">${KEYS.map(k => k === 'clear' ? `<button class="kp ghost" data-pin="clear" aria-label="Xoá hết">Xoá</button>` : k === 'back' ? `<button class="kp ghost" data-pin="back" aria-label="Xoá một số">${UI.icon('left')}</button>` : `<button class="kp" data-pin="${k}">${k}</button>`).join('')}</div>
    </div></div>`;
  }
  function showLock(msg, info) { document.getElementById('root').innerHTML = lockHTML(msg, info); document.title = 'Đăng nhập · Bếp Khói Nhà'; }
  function press(k) {
    if (Date.now() < waitUntil) { showLock(); return; }
    if (k === 'clear') pin = ''; else if (k === 'back') pin = pin.slice(0, -1); else if (/^\d$/.test(k) && pin.length < 4) pin += k;
    if (pin.length < 4) { showLock(); return; }
    if (checking) return; checking = true; showLock('', 'Đang kiểm tra mã…');
    Auth.login(pin).then(r => { checking = false; pin = '';
      if (r) { fails = 0; App.render(); UI.toast('Xin chào ' + NAME[r]); return; }
      if (r === undefined) { showLock('Chưa kết nối được máy chủ. Lần đầu đăng nhập trên máy này cần có mạng.'); return; }
      fail(); });
  }
  function fail() {
    fails++; if (fails >= 5) { waitUntil = Date.now() + 30000; fails = 0; setTimeout(() => { if (!Data.role) showLock(); }, 30500); }
    showLock('Mã không đúng. Thử lại.');
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-pin]'); if (b && !Data.role) press(b.dataset.pin); });
  document.addEventListener('keydown', (e) => { if (Data.role || !document.querySelector('.lock')) return; if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('back'); else if (e.key === 'Escape') press('clear'); });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-act="logout"]')) { e.stopPropagation(); Auth.logout(); } }, true);

  const render = App.render;
  App.render = function () { if (!Data.role) { showLock(); return; } return render.apply(this, arguments); };
})();
