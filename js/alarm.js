/* Bếp Khói Nhà — chuông báo từng mốc của phiếu Xông thử.
   1) Trong app: tới giờ thì hiện màn báo toàn màn hình, kêu và rung liên tục tới khi bấm "Đã nhận" hoặc "Báo lại".
   2) Thông báo hệ thống của máy (cả khi đang ở tab khác).
   3) Thông báo đẩy khi đã tắt app: gửi danh sách mốc lên máy chủ, máy chủ gửi lặp lại mỗi 2 phút (tối đa 8 lần) tới mọi máy đã bật. */
(function () {
  'use strict';
  const { icon, esc, toast, err } = UI;
  const { ACT } = App;
  const S = Smoke;
  const LS = 'khoibep-alarm';
  const TZ = '+07:00';
  const RING_WINDOW = 180; // phút: mốc quá hạn lâu hơn thì không đổ chuông nữa (vẫn hiện trong phiếu)
  const ls = () => { try { return window.localStorage; } catch (e) { return null; } };
  const load = () => { try { return JSON.parse((ls() && ls().getItem(LS)) || '{}'); } catch (e) { return {}; } };
  const L = Object.assign({ lead: 10, sound: true, vibrate: true, wake: false, push: false, pushed: {}, shown: {} }, load());
  const persist = () => { try { ls() && ls().setItem(LS, JSON.stringify(L)); } catch (e) { /* bỏ qua */ } };
  const now = () => Data.nowLocal();
  const hm = (dt) => dt ? dt.slice(11, 16) : '';
  const trialOf = (a) => S.get(String(a.id).split(':')[0]);

  /* ---------- Danh sách mốc ---------- */
  const all = () => S.list().filter(S.isActive).flatMap(t => S.alarms(t, { lead: L.lead }).map(a => ({ ...a, trialId: t.id })));
  /** Mốc đang đổ chuông: mốc chính đã tới giờ (không phải báo trước), mỗi phiếu lấy mốc muộn nhất. */
  function dueMain() {
    const n = now(); const by = {};
    all().filter(a => !a.pre && a.at <= n && S.mins(a.at, n) < RING_WINDOW).forEach(a => { if (!by[a.trialId] || by[a.trialId].at < a.at) by[a.trialId] = a; });
    return Object.values(by).sort((a, b) => a.at < b.at ? -1 : 1);
  }
  const upcoming = (trialId) => all().filter(a => (!trialId || a.trialId === trialId) && !a.pre).sort((a, b) => a.at < b.at ? -1 : 1);

  /* ---------- Âm thanh, rung, giữ màn hình ---------- */
  let ctx = null; let titleBase = ''; let beepT = null; let vibT = null; let notifyT = null; let titleT = null; let wakeLock = null;
  const unlock = () => { try { if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); } if (ctx && ctx.state === 'suspended') ctx.resume(); } catch (e) { /* bỏ qua */ } };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, unlock, { passive: true }));
  function beep() {
    if (!L.sound || !ctx) return;
    try {
      const t0 = ctx.currentTime; const g = ctx.createGain(); g.connect(ctx.destination); g.gain.setValueAtTime(0.0001, t0);
      [[0, 880], [0.22, 660], [0.44, 880], [0.66, 660]].forEach(([d, f]) => {
        const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(f, t0 + d); o.connect(g); o.start(t0 + d); o.stop(t0 + d + 0.18);
        g.gain.setValueAtTime(0.22, t0 + d); g.gain.setValueAtTime(0.0001, t0 + d + 0.18);
      });
    } catch (e) { /* bỏ qua */ }
  }
  async function notify(a, again) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    const opts = { body: a.body + (again ? ' · nhắc lại' : ''), tag: String(a.id).replace(/:pre$/, ''), renotify: true, requireInteraction: !a.pre, vibrate: [400, 200, 400, 200, 800], icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png', data: { url: a.url, id: a.id } };
    try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg && reg.showNotification) { await reg.showNotification(a.title, opts); return true; } } catch (e) { /* thử cách khác */ }
    try { new Notification(a.title, opts); return true; } catch (e) { return false; }
  }
  async function keepAwake() {
    const want = L.wake && document.visibilityState === 'visible' && S.list().some(S.isActive);
    try {
      if (want && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
      if (!want && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { wakeLock = null; }
  }

  /* ---------- Màn báo ---------- */
  let ringing = null;
  function overlay() {
    let el = document.getElementById('alarmov');
    if (!ringing) { if (el) el.remove(); document.body.classList.remove('ringing'); return; }
    const a = ringing; const late = S.mins(a.at, now()); const more = dueMain().filter(x => x.id !== a.id).length;
    const html = `<div class="alarmbox" role="alertdialog" aria-modal="true" aria-labelledby="alT" aria-describedby="alB">
      <div class="abell">${icon('bell')}</div>
      <div class="small alwhen">${esc(hm(a.at))} · ${late <= 0 ? 'đúng giờ' : 'đã quá ' + esc(S.fmtM(late))}${a.test ? ' · chuông thử' : ''}</div>
      <h2 id="alT">${esc(a.title)}</h2><p id="alB">${esc(a.body)}</p>
      <button class="btn pri lg block" data-act="alAck">${icon('check')}Đã nhận${a.test ? '' : ' · mở phiếu'}</button>
      ${a.test ? '' : `<div class="alsnz"><span class="small">Báo lại sau</span>${[3, 5, 10, 15].map(m => `<button class="btn sm" data-act="alSnooze" data-m="${m}">${m} phút</button>`).join('')}</div>`}
      ${more ? `<div class="small" style="margin-top:10px">Còn ${more} phiếu khác đang báo</div>` : ''}</div>`;
    if (!el) { el = document.createElement('div'); el.id = 'alarmov'; el.className = 'alarmov'; document.body.appendChild(el); }
    el.innerHTML = html; document.body.classList.add('ringing');
    const b = el.querySelector('[data-act="alAck"]'); if (b && document.activeElement !== b && !el.contains(document.activeElement)) b.focus();
  }
  function start(a) {
    const same = ringing && ringing.id === a.id; ringing = a; overlay();
    if (same) return;
    stopLoops();
    beep(); beepT = setInterval(beep, 1200);
    if (L.vibrate && navigator.vibrate) { navigator.vibrate([500, 250, 500, 250, 900]); vibT = setInterval(() => navigator.vibrate([500, 250, 500, 250, 900]), 3000); }
    if (!L.shown[a.id]) { L.shown[a.id] = now(); persist(); if (!a.test) notify(a); }
    notifyT = setInterval(() => { if (document.visibilityState !== 'visible') notify(a, true); }, 60000);
    titleBase = document.title; let f = false; titleT = setInterval(() => { f = !f; document.title = f ? '⏰ ' + a.title : titleBase; }, 1000);
  }
  function stopLoops() {
    [beepT, vibT, notifyT].forEach(clearInterval); beepT = vibT = notifyT = null;
    if (titleT) { clearInterval(titleT); titleT = null; if (titleBase) document.title = titleBase; }
    if (navigator.vibrate) try { navigator.vibrate(0); } catch (e) { /* bỏ qua */ }
  }
  function stop() { stopLoops(); ringing = null; overlay(); }

  ACT.alAck = () => {
    const a = ringing; if (!a) return; stop();
    if (a.test) { toast('Chuông hoạt động. Nhớ để âm lượng máy đủ lớn.'); return; }
    // nhận mốc này và các mốc chính đã tới giờ trước đó của cùng phiếu
    const t = trialOf(a); if (t) { all().filter(x => x.trialId === t.id && x.at <= a.at && !x.pre).forEach(x => S.A.ack(t.id, x.id, Data.who || '')); }
    tick(); if (a.url && location.hash !== a.url) App.go(a.url); else App.refresh();
  };
  ACT.alSnooze = (el) => {
    const a = ringing; if (!a) return; const m = Number(el.dataset.m); const r = S.A.snooze(a.trialId || String(a.id).split(':')[0], a.id, m);
    if (!r.ok) return err(r.error); stop(); toast('Sẽ báo lại lúc ' + hm(r.at)); tick();
  };

  /* ---------- Vòng kiểm ---------- */
  function tick() {
    if (!Data.role) { if (ringing) stop(); return; }
    const n = now();
    // báo trước: một thông báo nhẹ, không đổ chuông liên tục
    all().filter(a => a.pre && a.at <= n && S.mins(a.at, n) < 15 && !L.shown[a.id]).forEach(a => { L.shown[a.id] = n; persist(); toast(a.title); notify(a); });
    if (ringing && ringing.test) return;
    const due = dueMain();
    if (!due.length) { if (ringing) stop(); }
    else { const cur = ringing && due.find(x => x.id === ringing.id); start(cur || due[due.length - 1]); }
    // dọn bộ nhớ đã báo
    const keep = {}; Object.keys(L.shown).forEach(k => { if (S.mins(L.shown[k], n) < 3 * 24 * 60) keep[k] = L.shown[k]; }); L.shown = keep;
    keepAwake();
    pushServer();
  }

  /* ---------- Gửi mốc lên máy chủ (để báo khi app đã tắt) ---------- */
  let pushing = false; let pushAgain = false;
  async function pushServer() {
    if (!window.Sync || !Sync.enabled || !Sync.rpc || !Sync.pin || !Sync.pin() || !Data.role) return;
    if (pushing) { pushAgain = true; return; }
    pushing = true;
    try {
      for (const t of (Data.state.trials || [])) {
        const items = !t.deleted && S.isActive(t) ? S.alarms(t, { lead: L.lead }).map(a => ({ id: a.id, at: a.at + TZ, title: a.title, body: a.body, url: a.url, pre: !!a.pre })) : [];
        const sig = JSON.stringify(items);
        if (L.pushed[t.id] === sig) continue;
        if (!items.length && L.pushed[t.id] === undefined) continue;
        await Sync.rpc('kb_alarms_set', { p_pin: Sync.pin(), p_trial: t.id, p_items: items });
        if (items.length) L.pushed[t.id] = sig; else delete L.pushed[t.id];
        persist();
      }
    } catch (e) { /* mất mạng: thử lại lần sau */ } finally { pushing = false; if (pushAgain) { pushAgain = false; setTimeout(pushServer, 500); } }
  }

  /* ---------- Bật thông báo trên máy này ---------- */
  const ub64u = (s) => { const t = String(s).replace(/-/g, '+').replace(/_/g, '/'); const b = atob(t + '='.repeat((4 - t.length % 4) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  function status() {
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    if (!pushSupported()) return { key: isIOS() && !standalone() ? 'ios' : 'unsupported', perm };
    if (perm === 'denied') return { key: 'denied', perm };
    return { key: L.push && perm === 'granted' ? 'on' : 'off', perm };
  }
  async function enablePush() {
    if (!pushSupported()) { if (isIOS() && !standalone()) return err('Trên iPhone: bấm Chia sẻ → "Thêm vào MH chính", mở app từ biểu tượng rồi bật lại.'); return err('Trình duyệt này không hỗ trợ thông báo đẩy. Chuông trong app vẫn kêu khi app đang mở.'); }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return err('Chưa được phép gửi thông báo. Mở cài đặt trình duyệt, cho phép Thông báo cho trang này.');
    if (!window.Sync || !Sync.enabled || !Sync.pin()) { L.push = false; persist(); toast('Đã bật thông báo khi app đang mở. Cần đồng bộ máy chủ để báo khi tắt app.'); return; }
    try {
      const key = await Sync.rpc('kb_vapid', {}); if (!key) throw new Error('Máy chủ chưa sẵn sàng gửi thông báo. Thử lại sau ít phút.');
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (sub && sub.options && sub.options.applicationServerKey) { const cur = new Uint8Array(sub.options.applicationServerKey); const want = ub64u(key); if (cur.length !== want.length || cur.some((x, i) => x !== want[i])) { await sub.unsubscribe(); sub = null; } }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ub64u(key) });
      const dev = (isIOS() ? 'iPhone/iPad' : /Android/.test(navigator.userAgent) ? 'Android' : /Mac/.test(navigator.userAgent) ? 'Mac' : /Win/.test(navigator.userAgent) ? 'Windows' : 'Máy khác') + ' · ' + (Data.role || '');
      const r = await Sync.rpc('kb_push_sub', { p_pin: Sync.pin(), p_sub: sub.toJSON(), p_device: dev });
      L.push = true; L.endpoint = sub.endpoint; L.pushed = {}; persist(); pushServer();
      toast('Đã bật thông báo trên máy này' + (r && r.devices ? ' · ' + r.devices + ' máy đang nhận' : ''));
    } catch (e) { err('Chưa bật được: ' + (e.message || e)); }
  }
  async function disablePush() {
    try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { if (Sync.pin()) await Sync.rpc('kb_push_unsub', { p_pin: Sync.pin(), p_endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); } } catch (e) { /* bỏ qua */ }
    L.push = false; persist(); toast('Đã tắt thông báo khi tắt app trên máy này');
  }

  /* ---------- Thẻ cài đặt + danh sách mốc ---------- */
  App.alarmCard = function (trialId) {
    const st = status(); const list = upcoming(trialId).slice(0, trialId ? 6 : 5); const n = now();
    const pushLine = {
      on: `<span class="pill ok">Đang bật</span><button class="btn sm" data-act="alPushOff">Tắt trên máy này</button>`,
      off: `<button class="btn pri sm" data-act="alPushOn">${icon('bell')}Bật thông báo trên máy này</button>`,
      denied: `<span class="small" style="color:var(--bad)">Trình duyệt đang chặn thông báo. Vào cài đặt trang, cho phép Thông báo rồi tải lại.</span>`,
      ios: `<span class="small">iPhone/iPad: bấm Chia sẻ → <b>Thêm vào MH chính</b>, mở app từ biểu tượng rồi bật ở đây (iOS 16.4 trở lên).</span>`,
      unsupported: `<span class="small">Trình duyệt này không nhận thông báo đẩy. Chuông trong app vẫn kêu khi app đang mở.</span>`
    }[st.key];
    return `<div class="card alcard"><div class="row between wrap" style="gap:8px"><h3 style="margin:0">${icon('bell', 'i')} Chuông báo từng mốc</h3><button class="btn sm" data-act="alTest">${icon('play')}Thử chuông</button></div>
      ${list.length ? `<ol class="alist">${list.map(a => { const m = S.mins(n, a.at); return `<li class="${m <= 0 ? 'due' : ''}"><b>${esc(hm(a.at))}</b><span class="grow">${esc(trialId ? a.title.replace(/^[^·]+· /, '') : a.title)}${a.snoozed ? ' <span class="small">(báo lại)</span>' : ''}</span><span class="small">${m > 0 ? 'còn ' + esc(S.fmtM(m)) : 'đang báo'}</span></li>`; }).join('')}</ol>` : `<p class="small muted" style="margin:8px 0">${trialId ? 'Bước hiện tại không có giờ hẹn. Chuông tự đặt khi anh ghi bước.' : 'Chưa có mốc nào. Tạo phiếu và bấm "Bắt đầu ướp", chuông sẽ tự đặt cho từng mốc.'}</p>`}
      <div class="alset"><div class="alrow"><span>Khi app tắt</span><div class="row wrap" style="gap:8px">${pushLine}</div></div>
      <div class="alrow"><span>Báo trước</span><div class="alseg">${[0, 5, 10, 15].map(m => `<button class="btn sm ${L.lead === m ? 'pri' : ''}" aria-pressed="${L.lead === m}" data-act="alLead" data-m="${m}">${m ? m + ' phút' : 'Không'}</button>`).join('')}</div></div>
      <div class="alrow"><label class="chk"><input type="checkbox" data-ch="alOpt" data-k="sound" ${L.sound ? 'checked' : ''}> Kêu</label><label class="chk"><input type="checkbox" data-ch="alOpt" data-k="vibrate" ${L.vibrate ? 'checked' : ''}> Rung</label>${'wakeLock' in navigator ? `<label class="chk"><input type="checkbox" data-ch="alOpt" data-k="wake" ${L.wake ? 'checked' : ''}> Giữ màn hình sáng khi có mẻ chạy</label>` : ''}</div></div>
      <p class="small muted" style="margin:8px 0 0">Tới giờ: app kêu và rung liên tục tới khi bấm "Đã nhận". Khi app tắt, máy chủ gửi thông báo mỗi 2 phút, tối đa 8 lần, tới mọi máy đã bật. Ghi xong bước thì chuông của bước đó tự tắt.</p></div>`;
  };
  ACT.alPushOn = async (el) => { el.disabled = true; await enablePush(); App.refresh(); };
  ACT.alPushOff = async () => { await disablePush(); App.refresh(); };
  ACT.alLead = (el) => { L.lead = Number(el.dataset.m); persist(); pushServer(); App.refresh(); };
  App.CHG.alOpt = (el) => { L[el.dataset.k] = el.checked; persist(); keepAwake(); };
  ACT.alTest = () => { unlock(); stop(); start({ id: 'test:' + Date.now(), test: true, at: now(), title: 'Chuông thử', body: 'Tới giờ mốc thật, app sẽ kêu và rung như thế này tới khi anh bấm Đã nhận.', url: '' }); if ('Notification' in window && Notification.permission === 'granted') notify({ id: 'test', title: 'Bếp Khói Nhà · chuông thử', body: 'Thông báo hệ thống đang hoạt động.', url: '#/trial', pre: true }); };

  /* Mở từ thông báo: service worker gửi đường dẫn phiếu */
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => { const d = e.data || {}; if (d.type === 'alarm-open' && d.url) App.go(d.url); });

  window.Alarm = { tick, all, dueMain, upcoming, status, settings: L, pushServer, ringing: () => ringing, stop };
  setInterval(tick, 10000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tick(); keepAwake(); });
  Data.onChange(() => { clearTimeout(tick._t); tick._t = setTimeout(tick, 400); });
  setTimeout(tick, 800);
})();
