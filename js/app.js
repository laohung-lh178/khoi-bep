/* Khói Bếp Nhà — khung, điều hướng, Hôm nay, Đơn hàng */
(function () {
  'use strict';
  const { icon, esc, money, num, kg, when, soon, dayWords, toast, err, sheet, confirm, run, dish, ownerPill } = UI;
  const App = window.App = { ACT: {}, INP: {}, CHG: {}, screens: {}, after: {}, st: {} };
  const { ACT, INP, CHG, screens } = App;
  const D = () => Data.state;

  /* ---------- Điều hướng ---------- */
  const NAV = [['today', 'Hôm nay', 'home'], ['orders', 'Đơn hàng', 'doc'], ['batches', 'Mẻ', 'flame'], ['trial', 'Xông thử', 'clock'], ['calendar', 'Lịch', 'cal'], ['kitchen', 'Menu', 'book']];
  const TABS = NAV.filter(n => n[0] !== 'trial');
  App.dirty = false; let lastHash = '#/today'; let _hash = null;
  App.route = function () {
    const raw = /^#\//.test(location.hash) ? location.hash : (_hash || '#/today');
    const [a, b] = raw.replace(/^#\//, '').split('/');
    const map = { order: 'order', batch: 'batch', recipe: 'recipe', 'order-edit': 'orderform' };
    if (a === 'order-new') return { name: 'orderform' };
    if (a === 'trial') return b ? { name: 'trialrun', id: b } : { name: 'trial' };
    if (a === 'recipe' && b === 'new') return { name: 'recipe', id: null };
    if (map[a] && b) return { name: map[a], id: b };
    return { name: screens[a] && !map[a] ? a : 'today' };
  };
  App.go = async function (hash) {
    if (App.dirty && hash !== location.hash) { const ok = await confirm({ title: 'Bỏ phần đang nhập?', message: 'Bạn chưa lưu thay đổi trên trang này.', ok: 'Bỏ thay đổi', cancel: 'Ở lại', danger: true }); if (!ok) return; App.dirty = false; }
    UI.sheets.slice().forEach(s => s.close(true));
    _hash = hash;
    if (location.hash === hash) { App.render(); return; }
    try { location.hash = hash; } catch (e) { /* khung nhúng */ }
    setTimeout(() => { if (location.hash !== hash) App.render(); }, 0);
  };
  window.addEventListener('hashchange', async () => {
    if (App.dirty && location.hash !== lastHash) {
      const target = location.hash; history.replaceState(null, '', lastHash);
      const ok = await confirm({ title: 'Bỏ phần đang nhập?', message: 'Bạn chưa lưu thay đổi trên trang này.', ok: 'Bỏ thay đổi', cancel: 'Ở lại', danger: true });
      if (!ok) return; App.dirty = false; location.hash = target; return;
    }
    App.render();
  });
  window.addEventListener('beforeunload', e => { if (App.dirty) { e.preventDefault(); e.returnValue = ''; } });

  function badge(r) {
    if (r === 'orders') return Data.unassignedLines().length;
    if (r === 'today') return Data.missingRecipes().length;
    if (r === 'trial') return window.Smoke ? Smoke.list().filter(Smoke.isActive).length : 0;
    return 0;
  }
  function shell(content, route) {
    const active = { order: 'orders', orderform: 'orders', batch: 'batches', recipe: 'kitchen', trialrun: 'trial' }[route.name] || route.name;
    const nav = NAV.map(([r, n, ic]) => { const b = badge(r); return `<a class="nav ${active === r ? 'on' : ''}" href="#/${r}" ${active === r ? 'aria-current="page"' : ''}>${icon(ic)}<span>${n}</span>${b ? `<span class="cnt">${b}</span>` : ''}</a>`; }).join('');
    const tabs = TABS.map(([r, n, ic]) => { const b = badge(r); return `<a href="#/${r}" class="${active === r ? 'on' : ''}" ${active === r ? 'aria-current="page"' : ''}>${icon(ic)}<span>${n}</span>${b ? `<span class="cnt">${b}</span>` : ''}</a>`; }).join('');
    return `<div class="app"><aside class="side" aria-label="Điều hướng"><div class="brand"><img class="brandlogo" src="img/logo-red.png" alt="Bếp Khói Nhà" width="168"></div>${nav}
      <button class="btn pri block" style="margin-top:14px" data-go="#/order-new">${icon('plus')}Đơn mới</button>
      <div class="foot"><div class="bold">${icon('lock', 'i')} Đang dùng: ${esc(window.Auth ? Auth.name() : '')}</div><div style="margin:6px 0 8px"><span data-sync class="syncpill t-${window.Sync ? Sync.tone() : 'muted'}">${esc(window.Sync ? Sync.label() : 'Lưu trên máy này')}</span></div><button class="btn sm block" data-act="logout">Khoá máy</button></div></aside>
      <main id="main">${content}</main>
      ${!['orderform', 'recipe', 'batch', 'today', 'trialrun', 'trial'].includes(route.name) ? `<button class="fab" data-go="#/order-new" aria-label="Tạo đơn mới">${icon('plus')}</button>` : ''}
      <nav class="tabbar" aria-label="Thanh điều hướng">${tabs}</nav></div>`;
  }
  /** Ảnh món theo mã vị; không có ảnh thì dùng biểu tượng. */
  App.pic = (rc, p, cls = 'thumb') => rc && rc.photo ? `<img class="${cls}" src="${esc(rc.photo)}" alt="${esc((rc.code || '') + ' ' + Data.rDisplay(rc))}" loading="lazy">` : dish(p || { kind: rc ? rc.kind : 'thit' });
  App.priceFrom = (rc) => { const ps = (rc.meats || []).map(id => Data.product(id)).filter(p => p && !p.archived && p.price > 0 && !p.priceTBD); return ps.length ? Math.min(...ps.map(p => p.price || 0)) : null; };
  /** Thẻ món kiểu menu ảnh (ref: ảnh + tên trên nền tối + nút tròn). */
  App.dishCard = (rc, opts = {}) => { const pf = App.priceFrom(rc); return `<div class="dcard ${opts.small ? 'sm' : ''}"><button class="dcard-hit" data-go="#/recipe/${rc.id}" aria-label="Xem ${esc(rc.code)} ${esc(Data.rDisplay(rc))}"></button>${App.pic(rc, null, 'dcard-img')}<span class="dcode">${esc(rc.code)}</span><div class="dcap"><div class="dname">${esc(Data.rDisplay(rc))}</div>${pf != null ? `<div class="dprice">từ ${money(pf)}/kg</div>` : ''}</div>${opts.add !== false ? `<button class="dplus" data-act="${opts.addAct || 'menuOrder'}" data-id="${rc.id}" aria-label="Lên đơn ${esc(rc.code)}">${icon('plus')}</button>` : ''}</div>`; };
  App.top = (title, sub = '', back = '', right = '', eyebrow = '') => `<div class="top"><div class="grow">${back ? `<button class="back" data-go="${esc(back)}">${icon('back')}Quay lại</button>` : ''}${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}<h1>${esc(title)}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div>${right ? `<div class="acts">${right}</div>` : ''}</div>`;
  App.empty = (t, ic = 'doc', extra = '') => `<div class="empty">${icon(ic)}<div>${esc(t)}</div>${extra}</div>`;
  App.pill = (status) => `<span class="pill dot p-${Data.ORDER_TONE[status] || 'muted'}">${esc(status)}</span>`;
  /** Giờ ngắn kèm thứ: "03:00 T3 08/12". */
  App.hmDay = (dt) => dt ? dt.slice(11, 16) + ' ' + Data.DOW[Data.dowOf(dt)] + ' ' + dt.slice(8, 10) + '/' + dt.slice(5, 7) : '';
  /** Danh sách lựa chọn mẻ cho đơn. value: 'auto' | 'keep' | 'YYYY-MM-DD|s1' | '' */
  App.slotOptions = function (sg, value, keepLabel) {
    const cap = Data.capInfo().cap; const opts = [];
    if (keepLabel) opts.push(['keep', 'Giữ mẻ hiện tại · ' + keepLabel]);
    if (sg) opts.push(['auto', 'Tự xếp: ' + sg.label + ' (đề xuất)']);
    (sg ? sg.cands.slice(0, 15) : []).forEach(c => opts.push([c.day + '|' + c.slot, c.label + ' · ' + num(c.load, 1) + '/' + num(cap) + ' kg' + (c.fits ? '' : ' · không kịp giờ giao')]));
    if (value && value.includes('|') && !opts.some(o => o[0] === value)) opts.push([value, Data.slotLabel(...value.split('|'))]);
    opts.push(['', 'Để chờ, xếp sau']);
    return opts.map(([v, n]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(n)}</option>`).join('');
  };
  /** Ô thông tin mẻ đã chọn: bắt đầu, xong khoảng, kịp giao, còn chỗ. */
  App.slotInfo = function (c, why) {
    if (!c) return '';
    const cap = Data.capInfo().cap; const after = c.load + c.kg;
    if (c.readyAt == null || why === 'unknown') return `<div class="slotinfo warn"><div class="row" style="gap:10px">${icon('flame', 'i')}<div class="grow"><b>${esc(c.label)}</b><div class="small">Bắt đầu ${esc(c.startAt.slice(11))} · chưa ước được giờ xong</div></div></div><div class="small" style="margin-top:6px">Phần cắt này giờ xông còn "chờ xác lập bằng mẻ thử" — xếp vào mẻ sớm nhất còn chỗ, giao theo nhiệt tâm thực đo, nên hẹn giao rộng.</div></div>`;
    const tone = why === 'late' || !c.fits ? 'bad' : (after > cap ? 'warn' : 'ok');
    const mates = (c.mates || []).length;
    const msg = !c.fits ? 'Không kịp giờ giao — xong khoảng ' + App.hmDay(c.readyAt) + '. Nên hẹn giao muộn hơn.' : after > cap ? 'Mẻ sẽ vượt sức chứa (' + num(after, 1) + '/' + num(cap) + ' kg tải).' : 'Kịp giờ giao · mẻ còn chỗ (' + num(after, 1) + '/' + num(cap) + ' kg tải).';
    const group = mates && c.fits ? `<div class="small" style="margin-top:4px">${icon('check', 'i')} Tự gom chung với ${mates} đơn cùng nguyên liệu, cùng vị trong mẻ này.</div>` : '';
    return `<div class="slotinfo ${tone}"><div class="row" style="gap:10px">${icon('flame', 'i')}<div class="grow"><b>${esc(c.label)}</b><div class="small">Bắt đầu ${esc(c.startAt.slice(11))} · xong khoảng ${esc(App.hmDay(c.readyAt))}</div></div></div><div class="small" style="margin-top:6px">${esc(msg)}</div>${group}</div>`;
  };
  /** Tên người đang làm trên máy này (nhớ để điền sẵn ở phiếu mẻ). */
  App.who = (v) => { try { if (v !== undefined) localStorage.setItem('khoibep-who', v); return localStorage.getItem('khoibep-who') || ''; } catch (e) { return v || ''; } };
  App.render = function () {
    const route = App.route(); App.cur = route; lastHash = location.hash || lastHash;
    if (route.name !== 'orderform' && App.resetForm) App.resetForm();
    if (route.name !== 'recipe' && App.resetRecipe) App.resetRecipe();
    let html;
    try { html = (screens[route.name] || screens.today)(route); }
    catch (e) { console.error(e); html = App.top('Có lỗi') + `<div class="alert bad">${icon('alert')}<div class="grow">${esc(e.message)}</div></div>`; }
    document.getElementById('root').innerHTML = shell(html, route);
    App.dirty = false;
    if (App.after[route.name]) App.after[route.name](route);
    if (!App._keep) window.scrollTo(0, 0); App._keep = false;
    const h = document.querySelector('h1'); document.title = (h ? h.textContent + ' · ' : '') + 'Bếp Khói Nhà';
  };
  App.refresh = () => { App._keep = true; App.render(); };

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#/"]'); if (a) { e.preventDefault(); App.go(a.getAttribute('href')); return; }
    const g = e.target.closest('[data-go]'); if (g && !g.closest('[data-act]')) { e.preventDefault(); App.go(g.dataset.go); return; }
    const t = e.target.closest('[data-act]'); if (t && !t.disabled && ACT[t.dataset.act]) { e.preventDefault(); ACT[t.dataset.act](t, e); }
  });
  document.addEventListener('input', e => { const t = e.target.closest('[data-in]'); if (t && INP[t.dataset.in]) INP[t.dataset.in](t, e); if (e.target.closest('[data-dirty]')) App.dirty = true; });
  document.addEventListener('change', e => { const t = e.target.closest('[data-ch]'); if (t && CHG[t.dataset.ch]) CHG[t.dataset.ch](t, e); if (e.target.closest('[data-dirty]')) App.dirty = true; });

  /* ================= Hôm nay ================= */
  screens.today = function () {
    const t = Data.today(); const st = D();
    const open = Data.liveOrders().filter(o => !o.cancelled && !o.deliveredAt);
    const todayBatches = Data.liveBatches().filter(b => b.status !== 'cancelled' && Data.dayOf(b.startAt) === t);
    const dueToday = open.filter(o => Data.dayOf(o.dueAt) === t);
    const dueAll = Data.liveOrders().filter(o => !o.cancelled).reduce((a, o) => a + Data.orderSum(o).due, 0);
    const missing = Data.missingRecipes(); const un = Data.unassignedLines();
    const ev = Data.events(t, t);
    const week = Array.from({ length: 7 }, (_, i) => Data.addDays(t, i));
    const wev = Data.events(week[0], week[6]);
    const h = Number(Data.nowLocal().slice(11, 13));
    const hi = h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
    const S = (k, v, d, ic, tone, go) => `<button class="stat" data-go="${go}"><div class="k"><span class="ic" style="background:var(--${tone}-soft);color:var(--${tone})">${icon(ic)}</span>${k}</div><div class="v">${v}</div><div class="d">${d}</div></button>`;
    const kgOpen = open.reduce((a, o) => { const s = Data.orderSum(o); return a + s.kgMine + s.kgCust; }, 0);
    const rs = Data.menuRecipes();
    const heroImg = (rs[0] && rs[0].photo ? rs[0].photo.replace('.webp', '-wide.webp') : '');
    return `<section class="phero" style="${heroImg ? `background-image:linear-gradient(100deg, rgb(74 14 9 / 94%) 0%, rgb(110 23 15 / 72%) 48%, rgb(110 23 15 / 6%) 100%), url('${esc(heroImg)}')` : ''}"><button class="who" data-act="logout" aria-label="Khoá máy (đang dùng: ${esc(window.Auth ? Auth.name() : '')})">${icon('lock', 'i')}<span>${esc(window.Auth ? Auth.name() : '')}</span><span class="hide-d">· Khoá</span></button><div class="phero-in"><img class="herologo" src="img/logo-cream.png" alt="Bếp Khói Nhà">
        <div class="eyebrow light">${esc(UI.DOWL[UI.dow(t)])} · ${t.slice(8)}/${t.slice(5, 7)}/${t.slice(0, 4)}</div><h1 class="display">${hi}</h1>
        <p>${todayBatches.length ? `Hôm nay có <b>${todayBatches.length} mẻ</b>` : 'Hôm nay chưa có mẻ nào'}${dueToday.length ? ` và <b>${dueToday.length} đơn cần giao</b>` : ''}.</p>
        <button class="btn cta" data-go="#/order-new">Lên đơn mới <span class="arrow">${icon('right')}</span></button></div></section>
      <div class="qa">${[['#/order-new', 'doc', 'Lên đơn', ''], ['#/batches', 'flame', 'Mẻ hôm nay', ''], ['', 'scale', 'Tính gia vị', 'openCalc'], ['#/trial', 'clock', 'Xông thử', '']].map(([g, ic, n, a], i) => `<button class="qa-b" ${a ? `data-act="${a}"` : `data-go="${g}"`}><span class="qa-i ${i === 0 ? 'on' : ''}">${icon(ic)}</span><span>${n}</span></button>`).join('')}</div>
      ${App.trialToday ? App.trialToday() : ''}
      <div class="syncrow hide-d"><span data-sync class="syncpill t-${window.Sync ? Sync.tone() : 'muted'}">${esc(window.Sync ? Sync.label() : '')}</span></div>
      <div class="grid g4">${S('Đơn đang mở', open.length, num(kgOpen) + ' kg thịt cá', 'doc', 'ember', '#/orders')}${S('Mẻ hôm nay', todayBatches.length, todayBatches.map(b => Data.timeOf(b.startAt)).join(' · ') || 'Chưa có đơn', 'flame', 'gold', '#/batches')}${S('Giao hôm nay', dueToday.length, dueToday.filter(o => Data.orderStatus(o) === 'Xong · chờ giao').length + ' đơn đã xong', 'truck', 'info', '#/orders')}${S('Còn phải thu', money(dueAll), 'Tất cả đơn', 'cash', 'ok', '#/orders')}</div>
      ${missing.length ? `<div class="alert bad" style="margin-top:18px">${icon('alert')}<div class="grow"><b>${missing.length} món trong đơn chưa chọn vị / chưa có công thức</b>${missing.map(m => `<div class="row wrap" style="margin-top:8px"><span>${esc(m.product.name)} <span class="small">· đơn ${esc(m.orders.join(', '))}</span></span><button class="btn sm" data-act="recipeFor" data-id="${m.product.id}">${icon('plus')}Tạo công thức</button></div>`).join('')}</div></div>` : ''}
      ${un.length ? `<div class="alert warn" style="margin-top:12px">${icon('info')}<div class="grow"><b>${un.length} món chưa xếp vào mẻ</b><span class="small">${un.slice(0, 4).map(l => esc(l.name) + ' ' + num(l.gram / 1000) + ' kg (' + esc(l.customerName) + ')').join(' · ')}${un.length > 4 ? '…' : ''}</span></div><button class="btn pri sm" data-act="bAuto">Xếp tự động</button></div>` : ''}
      <div class="sec"><h2>Mẻ hôm nay</h2><a href="#/batches">Xem 7 ngày</a></div>
      <div class="grid g3 slots">${Data.slots().map(x => App.slotCard(t, x.key, true)).join('')}</div>
      <div class="sec"><h2>Menu ${rs.length} vị hương rừng</h2><a href="#/kitchen" data-act="openMenu">Xem tất cả</a></div>
      <div class="hscroll">${rs.map(r => App.dishCard(r, { small: true })).join('')}</div>
      <div class="sec"><h2>7 ngày tới</h2><a href="#/calendar">Mở lịch</a></div>
      <div class="week">${week.map((d, i) => { const e = wev.filter(x => x.day === d); const c = (ty) => e.filter(x => x.type === ty).length; return `<button class="wd ${i === 0 ? 'today' : ''}" data-act="openDay" data-d="${d}"><span class="w">${i === 0 ? 'Nay' : UI.DOW[UI.dow(d)]}</span><span class="n">${Number(d.slice(8))}</span><span class="row" style="gap:3px;justify-content:center;min-height:8px">${c('batch') ? '<i style="width:8px;height:8px;border-radius:50%;background:var(--ember2)"></i>' : ''}${c('due') ? '<i style="width:8px;height:8px;border-radius:50%;background:var(--info)"></i>' : ''}${c('receive') ? '<i style="width:8px;height:8px;border-radius:50%;background:var(--gold)"></i>' : ''}</span></button>`; }).join('')}</div>
      <div class="sec"><h2>Lịch hôm nay</h2><span class="muted small">${ev.length} việc</span></div>
      <div class="card">${ev.length ? `<div class="tl">${ev.map(evRow).join('')}</div>` : App.empty('Hôm nay chưa có lịch. Lên mẻ hoặc hẹn giao để thấy ở đây.', 'cal')}</div>`;
  };
  function evRow(e) {
    const color = { batch: 'var(--ember2)', due: 'var(--info)', receive: 'var(--gold)' }[e.type];
    const go = e.type === 'batch' ? '#/batch/' + e.id : '#/order/' + e.id;
    const sub = e.type === 'batch' ? batchSub(Data.batch(e.id)) : (() => { const o = Data.order(e.id); const s = Data.orderSum(o); return (e.type === 'receive' ? 'Khách mang ' + num(s.kgCust) + ' kg' : [s.kgMine + s.kgCust ? num(s.kgMine + s.kgCust) + ' kg' : '', s.units ? s.units + ' món kèm' : ''].filter(Boolean).join(' + ')) + ' · ' + Data.orderStatus(o); })();
    return `<button class="tli" data-go="${go}"><span class="tm">${e.time || '—'}</span><span class="dt" style="color:${color};background:${color}"></span><span><span class="bold ${e.done ? 'faint' : ''}">${esc(e.title)}${e.done ? ' ✓' : ''}</span><br><span class="small muted">${esc(sub)}</span></span></button>`;
  }
  App.evRow = evRow;
  function batchSub(b) { const bd = Data.breakdown(b); const fi = Data.flowIndex(b); const st = b.status === 'done' ? 'Xong' : b.status === 'cancelled' ? 'Đã huỷ' : 'Bước ' + (fi + 1) + '/8: ' + Data.FLOW[fi].title; return `${num(bd.totalRaw)} kg sống · ${bd.groups.length} món · ${st}${bd.missing.length ? ' · thiếu công thức' : ''}`; }
  App.batchSub = batchSub;
  ACT.openCalc = (el) => { App.st.kitchen.tab = 'calc'; if (el && el.dataset.id) App.st.calc.productId = el.dataset.id; App.go('#/kitchen'); };
  ACT.openMenu = () => { App.st.kitchen.tab = 'recipes'; };
  ACT.openDay = (el) => { App.st.cal = App.st.cal || {}; App.st.cal.sel = el.dataset.d; App.st.cal.month = el.dataset.d.slice(0, 7); App.go('#/calendar'); };
  ACT.recipeFor = (el) => { App.st.recipeFor = el.dataset.id; App.go('#/recipe/new'); };

  /* ================= Danh sách đơn ================= */
  const os = App.st.orders = { f: 'open', q: '' };
  function filtered() {
    const q = os.q.trim().toLowerCase();
    return Data.liveOrders().filter(o => {
      const s = Data.orderStatus(o);
      if (os.f === 'open' && (o.cancelled || o.deliveredAt)) return false;
      if (os.f === 'unassigned' && s !== 'Chờ xếp mẻ') return false;
      if (os.f === 'ready' && !['Xong · chờ giao', 'Chờ giao'].includes(s)) return false;
      if (os.f === 'delivered' && s !== 'Đã giao') return false;
      if (os.f === 'debt' && !(Data.orderSum(o).due > 0 && !o.cancelled)) return false;
      if (os.f === 'cancelled' && !o.cancelled) return false;
      if (q && !(o.code + ' ' + ((Data.customer(o.customerId) || {}).code || '') + ' ' + Data.customerName(o) + ' ' + o.lines.map(l => l.name).join(' ') + ' ' + o.note).toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => os.f === 'delivered' ? (b.deliveredAt || '').localeCompare(a.deliveredAt || '') : (a.dueAt || '9').localeCompare(b.dueAt || '9'));
  }
  function orderCard(o) {
    const s = Data.orderSum(o); const st = Data.orderStatus(o);
    const late = o.dueAt && !o.deliveredAt && !o.cancelled && o.dueAt < Data.nowLocal();
    return `<button class="li" data-go="#/order/${o.id}" style="align-items:flex-start">
      ${(() => { const r0 = o.lines.map(l => Data.lineRecipe(l)).find(Boolean); return r0 ? App.pic(r0, null, 'thumb lg') : ''; })()}
      <div class="when hide-m" style="padding-top:2px;display:none"><div class="cal"><b>${o.dueAt ? UI.DOW[UI.dow(o.dueAt.slice(0, 10))] : '—'}</b><span>${o.dueAt ? Number(o.dueAt.slice(8, 10)) : '?'}</span></div></div>
      <div class="grow"><div class="row wrap" style="gap:8px"><span class="t">${(Data.customer(o.customerId) || {}).code ? `<span class="kcode">${esc(Data.customer(o.customerId).code)}</span> ` : ''}${esc(Data.customerName(o))}</span>${App.pill(st)}</div>
        <div class="s">${icon('truck', 'i')} <span style="vertical-align:3px">${esc(when(o.dueAt))}${late ? ' · <b style="color:var(--bad)">trễ hẹn</b>' : (o.dueAt && !o.deliveredAt && !o.cancelled ? ' · ' + soon(o.dueAt) : '')}</span></div>
        ${(() => { const bs = Data.orderBatches(o); return bs.length && !o.deliveredAt && !o.cancelled ? `<div class="s">${icon('flame', 'i')} <span style="vertical-align:3px">${bs.map(b => esc(b.name)).join(' + ')}</span></div>` : ''; })()}
        <div class="chips" style="margin-top:8px;gap:6px">${o.lines.map(l => `<span class="tag" style="${l.owner === 'CUSTOMER' ? 'background:var(--cust-soft);color:var(--cust)' : ''}">${esc(l.name)}${l.recipeId && Data.recipe(l.recipeId) ? ' · ' + esc(Data.recipe(l.recipeId).code) : ''} · ${l.unit === 'kg' ? num(l.gram / 1000) + ' kg' : l.qty + ' ' + esc(l.unit)}</span>`).join('')}</div></div>
      <div style="text-align:right;display:grid;gap:4px;justify-items:end"><b class="num">${money(s.total)}</b>${s.due > 0 && !o.cancelled ? `<span class="xs" style="color:var(--bad)">còn ${money(s.due)}</span>` : '<span class="xs faint">' + esc(o.code) + '</span>'}</div></button>`;
  }
  App.orderCard = orderCard;
  screens.orders = function () {
    const F = [['open', 'Đang mở'], ['unassigned', 'Chờ xếp mẻ'], ['ready', 'Chờ giao'], ['debt', 'Còn nợ'], ['delivered', 'Đã giao'], ['cancelled', 'Đã huỷ'], ['all', 'Tất cả']];
    const list = filtered();
    return App.top('Đơn hàng', 'Sắp theo giờ hẹn giao gần nhất', '', `<button class="btn pri" data-go="#/order-new">${icon('plus')}Đơn mới</button>`) +
      `<div class="row wrap" style="margin-bottom:14px"><div class="seg" role="tablist">${F.map(([k, n]) => `<button role="tab" aria-selected="${os.f === k}" class="${os.f === k ? 'on' : ''}" data-act="oF" data-k="${k}">${n}</button>`).join('')}</div><div class="search grow" style="min-width:200px">${icon('search')}<input class="input" type="search" placeholder="Tên khách, món, mã đơn…" value="${esc(os.q)}" data-in="oQ" aria-label="Tìm đơn"></div></div>
      <div class="list" data-olist>${list.length ? list.map(orderCard).join('') : App.empty('Không có đơn ở mục này.', 'doc')}</div>`;
  };
  ACT.oF = (el) => { os.f = el.dataset.k; App.refresh(); };
  INP.oQ = (el) => { os.q = el.value; const l = filtered(); document.querySelector('[data-olist]').innerHTML = l.length ? l.map(orderCard).join('') : App.empty('Không tìm thấy đơn.', 'search'); };

  /* ================= Chi tiết đơn ================= */
  screens.order = function (r) {
    const o = Data.order(r.id); if (!o || o.deleted) return App.top('Không tìm thấy đơn', '', '#/orders');
    const s = Data.orderSum(o); const st = Data.orderStatus(o); const c = Data.customer(o.customerId);
    const batches = Data.liveBatches().filter(b => ['planned', 'doing'].includes(b.status)).sort((a, b) => a.startAt.localeCompare(b.startAt));
    const hasCust = o.lines.some(l => l.owner === 'CUSTOMER');
    const miss = o.lines.filter(l => { const p = Data.product(l.productId); return Data.needsBatch(p) && !Data.lineRecipe(l); });
    const acts = [];
    if (!o.cancelled && !o.deliveredAt) acts.push(`<button class="btn pri" data-act="oDeliver" data-id="${o.id}">${icon('truck')}Đã giao</button>`, `<button class="btn" data-go="#/order-edit/${o.id}">${icon('edit')}Sửa</button>`);
    if (o.deliveredAt) acts.push(`<button class="btn" data-act="oUndeliver" data-id="${o.id}">${icon('undo')}Mở lại (chưa giao)</button>`);
    if (!o.cancelled && s.due > 0) acts.push(`<button class="btn" data-act="oPay" data-id="${o.id}">${icon('cash')}Thu tiền</button>`);
    if (!o.deliveredAt) acts.push(o.cancelled ? `<button class="btn" data-act="oCancel" data-id="${o.id}" data-v="0">${icon('undo')}Mở lại đơn</button>` : `<button class="btn danger" data-act="oCancel" data-id="${o.id}" data-v="1">${icon('x')}Huỷ đơn</button>`);
    acts.push(`<button class="btn danger" data-act="oDelete" data-id="${o.id}">${icon('trash')}Xoá</button>`);
    return App.top(Data.customerName(o), `${App.pill(st)} <span class="muted">· ${(Data.customer(o.customerId) || {}).code ? esc(Data.customer(o.customerId).code) + ' · ' : ''}<span class="nowrap">${esc(o.code)}</span> · tạo ${esc(when(o.createdAt))}</span>`, '#/orders', '', 'Đơn hàng') +
      `<div class="acts" style="margin-bottom:18px">${acts.join('')}</div>
      ${miss.length ? `<div class="alert bad" style="margin-bottom:14px">${icon('alert')}<div class="grow"><b>Chưa có công thức</b>${miss.map(l => `<div class="row wrap" style="margin-top:6px">${esc(l.name)} chưa chọn vị<button class="btn sm" data-go="#/order-edit/${o.id}">Chọn vị</button><button class="btn sm" data-act="recipeFor" data-id="${l.productId}">Tạo công thức</button></div>`).join('')}</div></div>` : ''}
      <div class="split"><div class="stack">
        <div class="card pad0"><div style="padding:16px 18px 4px"><h3>Món trong đơn</h3></div>
        ${o.lines.map(l => { const p = Data.product(l.productId); const nb = Data.needsBatch(p); const b = l.batchId ? Data.batch(l.batchId) : null; const raw = nb ? Data.lineRawKg(l) : null; const fin = nb ? Data.lineFinishedKg(l) : null;
          const lrc = Data.lineRecipe(l);
          return `<div class="li" style="align-items:flex-start;flex-wrap:wrap">${nb ? App.pic(lrc, p, 'thumb lg') : dish(p)}<div class="grow" style="min-width:180px">${nb && lrc ? `<div class="eyebrow">${esc(lrc.code)}</div><div class="row wrap" style="gap:8px"><span class="t serif" style="font-size:17px">${esc(Data.rDisplay(lrc))}</span>${ownerPill(l.owner)}</div><div class="s">${esc(l.name)}</div>` : `<div class="row wrap" style="gap:8px"><span class="t">${esc(l.name)}</span>${nb ? `<span class="pill p-bad">Chưa chọn vị</span>` + ownerPill(l.owner) : ''}</div>`}
            <div class="s">${l.unit === 'kg' ? (l.owner === 'CUSTOMER' ? `Khách mang ${num(l.gram / 1000, 3)} kg sống${fin != null ? ' → ra khoảng ' + num(fin) + ' kg' : ''}` : `${num(l.gram / 1000, 3)} kg thành phẩm${raw != null && Data.lineRecipe(l) ? ' · cần ~' + num(raw) + ' kg sống' : ''}`) : l.qty + ' ' + esc(l.unit)} · ${money(l.price)}/${l.unit === 'kg' ? 'kg' : esc(l.unit)}${l.owner === 'CUSTOMER' ? ' (công làm)' : ''}</div>
            ${l.note ? `<div class="s">“${esc(l.note)}”</div>` : ''}
            ${nb ? `<div class="lbd" style="margin-top:8px">${lineBdHTML(l).replace('<details open>', '<details>')}</div>` : ''}
            ${nb && !o.cancelled && !o.deliveredAt ? `<div class="row" style="margin-top:8px"><select class="input" style="max-width:340px;min-height:40px" data-ch="lineBatch" data-o="${o.id}" data-l="${l.id}" aria-label="Xếp vào mẻ"><option value="">— Chưa xếp mẻ —</option>${batches.filter(x => Data.isOpen(x) || x.id === l.batchId).map(x => `<option value="${x.id}" ${x.id === l.batchId ? 'selected' : ''}>${esc(x.name)} · ${esc(x.startAt.slice(11))}</option>`).join('')}${b && !batches.includes(b) ? `<option value="${b.id}" selected>${esc(b.name)}</option>` : ''}</select></div>` : (b ? `<div class="s">Mẻ: <a href="#/batch/${b.id}">${esc(b.name)}</a></div>` : '')}</div>
            <b class="num">${money(Data.lineMoney(l))}</b></div>`; }).join('')}</div>
        ${o.note ? `<div class="card"><h3>Ghi chú</h3><div style="white-space:pre-wrap">${esc(o.note)}</div></div>` : ''}
      </div><div class="stack">
        <div class="card"><h3>Thời gian</h3><div class="sum">
          ${hasCust ? `<div><span>${icon('box', 'i')} Nhận nguyên liệu khách</span><span class="bold">${esc(when(o.receiveAt))}</span></div><div><span class="muted">${o.receivedAt ? '✓ Đã nhận lúc ' + esc(when(o.receivedAt)) : 'Chưa nhận'}</span><button class="btn sm" data-act="oReceived" data-id="${o.id}" data-v="${o.receivedAt ? 0 : 1}">${o.receivedAt ? 'Bỏ đánh dấu' : 'Đã nhận'}</button></div>` : ''}
          <div><span>${icon('truck', 'i')} Hẹn giao</span><span class="bold">${esc(when(o.dueAt))}</span></div>
          ${(() => { const bs = Data.orderBatches(o); if (!o.lines.some(l => Data.needsBatch(Data.product(l.productId)))) return ''; return bs.map(b => { const rd = Data.batchReady(b); const okT = !rd || !o.dueAt || rd <= o.dueAt; return `<div><span>${icon('flame', 'i')} <a href="#/batch/${b.id}">${esc(b.name)}</a></span><span class="bold" style="${okT ? '' : 'color:var(--bad)'}">${rd ? 'xong ~' + esc(App.hmDay(rd)) : 'giờ xong chờ xác lập'}</span></div>`; }).join('') || `<div><span style="color:var(--warn)">${icon('flame', 'i')} Chưa xếp mẻ</span><span></span></div>`; })()}
          ${!o.cancelled && !o.deliveredAt && o.lines.some(l => Data.needsBatch(Data.product(l.productId))) ? (() => { const sg = Data.suggestSlot({ dueAt: o.dueAt, receiveAt: o.receiveAt, lines: o.lines, orderId: o.id }); return `<div style="display:block"><label class="lbl" for="oMove">Chuyển cả đơn sang mẻ</label><select id="oMove" class="input" style="margin-top:6px" data-ch="oMove" data-id="${o.id}"><option value="-">— Giữ nguyên —</option>${App.slotOptions(sg, '-')}</select></div>`; })() : ''}
          ${o.deliveredAt ? `<div><span class="muted">Đã giao</span><span style="color:var(--ok)" class="bold">${esc(when(o.deliveredAt))}</span></div>` : ''}</div></div>
        <div class="card"><h3>Tiền</h3><div class="ringrow"><div class="ring" style="--p:${s.total ? Math.round(s.paid / s.total * 100) : 0}"><div><b class="num">${money(s.total)}</b><span>${s.due ? 'còn ' + money(s.due) : 'đã thu đủ'}</span></div></div><div class="small muted">Đã thu ${money(s.paid)}<br>${s.total ? Math.round(s.paid / s.total * 100) : 0}% tổng đơn</div></div><div class="sum">${o.lines.map(l => `<div><span class="muted">${esc(l.name)}</span><span>${money(Data.lineMoney(l))}</span></div>`).join('')}${o.discount ? `<div><span class="muted">Giảm giá</span><span>−${money(o.discount)}</span></div>` : ''}<div class="big"><span>Tổng</span><span>${money(s.total)}</span></div>
          ${(o.payments || []).map(p => `<div><span class="muted">${esc(p.note || 'Đã thu')} · ${esc(when(p.at))}</span><span class="row" style="gap:6px"><span style="color:var(--ok)">−${money(p.amount)}</span><button class="icon-btn" style="width:36px;height:36px" data-act="oPayDel" data-id="${o.id}" data-p="${p.id}" aria-label="Xoá khoản thu">${icon('x')}</button></span></div>`).join('')}
          <div class="big" style="color:${s.due ? 'var(--bad)' : 'var(--ok)'}"><span>Còn lại</span><span>${money(s.due)}</span></div></div></div>
        ${c ? `<div class="card"><h3>Khách</h3><div class="bold">${esc(c.name)}</div><div class="muted small">${esc(c.phone)} ${esc(c.address)}</div>${c.note ? `<div class="small" style="margin-top:6px">${esc(c.note)}</div>` : ''}</div>` : ''}
        <div class="card"><h3>Lịch sử</h3><div class="sum">${o.history.slice().reverse().map(h => `<div><span>${esc(h.text)}</span><span class="small muted">${esc(when(h.at))}</span></div>`).join('')}</div></div>
      </div></div>`;
  };
  CHG.oMove = (el) => { if (el.value === '-') return; run(null, () => { const b = Actions.moveOrder(el.dataset.id, el.value); App.refresh(); return b; }, (b) => b ? 'Đã xếp vào ' + b.name : 'Đơn để chờ xếp mẻ'); };
  CHG.lineBatch = (el) => run(null, () => { Actions.assignLine(el.dataset.o, el.dataset.l, el.value || null); App.refresh(); }, el.value ? 'Đã xếp vào mẻ' : 'Đã gỡ khỏi mẻ');
  ACT.lineNewBatch = (el) => App.batchForm(null, { assign: [{ orderId: el.dataset.o, lineId: el.dataset.l }] });
  ACT.oDeliver = (el) => run(el, () => { Actions.setOrderFlag(el.dataset.id, 'delivered', true); App.refresh(); }, 'Đã đánh dấu giao');
  ACT.oUndeliver = (el) => run(el, () => { Actions.setOrderFlag(el.dataset.id, 'delivered', false); App.refresh(); }, 'Đơn mở lại');
  ACT.oReceived = (el) => run(el, () => { Actions.setOrderFlag(el.dataset.id, 'received', el.dataset.v === '1'); App.refresh(); }, el.dataset.v === '1' ? 'Đã nhận nguyên liệu khách' : 'Đã bỏ đánh dấu');
  ACT.oCancel = async (el) => { const v = el.dataset.v === '1'; if (v && !(await confirm({ title: 'Huỷ đơn này?', message: 'Đơn được gỡ khỏi mẻ. Có thể mở lại sau.', ok: 'Huỷ đơn', danger: true }))) return; run(el, () => { Actions.setOrderFlag(el.dataset.id, 'cancelled', v); App.refresh(); }, v ? 'Đã huỷ đơn' : 'Đã mở lại đơn'); };
  ACT.oDelete = async (el) => {
    const id = el.dataset.id; const o = Data.order(id);
    if (!(await confirm({ title: 'Xoá đơn của ' + Data.customerName(o) + '?', message: 'Đơn biến mất khỏi danh sách, mẻ và lịch.', ok: 'Xoá', danger: true }))) return;
    const keep = o.lines.map(l => [l.id, l.batchId]);
    try { Actions.deleteOrder(id); } catch (e) { return err(e.message); }
    App.go('#/orders');
    toast('Đã xoá đơn', { action: 'Hoàn tác', onAction: () => { Actions.deleteOrder(id, true); keep.forEach(([lid, bid]) => { if (bid) { try { Actions.assignLine(id, lid, bid); } catch (e) { /* mẻ không còn */ } } }); App.refresh(); } });
  };
  ACT.oPayDel = async (el) => { if (await confirm({ title: 'Xoá khoản thu này?', ok: 'Xoá', danger: true })) run(null, () => { Actions.removePayment(el.dataset.id, el.dataset.p); App.refresh(); }, 'Đã xoá khoản thu'); };
  ACT.oPay = (el) => {
    const o = Data.order(el.dataset.id); const s = Data.orderSum(o);
    const ctx = sheet({ title: 'Thu tiền', id: 'pay', body: `<div class="sum"><div><span>Tổng đơn</span><span>${money(s.total)}</span></div><div><span>Đã thu</span><span>${money(s.paid)}</span></div><div class="big"><span>Còn lại</span><span>${money(s.due)}</span></div></div>
      <div class="field"><label for="payA">Số tiền thu</label><div class="unit-wrap"><input id="payA" class="input big" inputmode="numeric" value="${s.due.toLocaleString('vi-VN')}" autofocus><span class="u">đ</span></div></div>
      <div class="chips">${['Tiền mặt', 'Chuyển khoản', 'Đặt cọc'].map((n, i) => `<button class="chip plain ${i === 0 ? 'on' : ''}" data-act="payNote" data-v="${n}">${n}</button>`).join('')}</div>`, foot: `<button class="btn pri" data-act="paySave" data-id="${o.id}">Ghi nhận</button>`, guard: false });
    App.st.pay = { ctx, note: 'Tiền mặt' };
  };
  ACT.payNote = (el) => { App.st.pay.note = el.dataset.v; el.parentNode.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === el)); };
  ACT.paySave = (el) => run(el, () => { const P = App.st.pay; const inp = P.ctx.el.querySelector('#payA'); const r = Data.parseMoney(inp.value); if (!r.ok || !r.value) { UI.fieldErr(inp, r.error || 'Nhập số tiền.'); throw new Error(r.error || 'Nhập số tiền.'); } Actions.addPayment(el.dataset.id, r.value, P.note); P.ctx.close(true); App.refresh(); }, 'Đã ghi nhận thu tiền');

  /* ================= Form đơn (tạo / sửa) ================= */
  let F = null; // trạng thái form
  function blankForm() { return { id: null, customerId: '', customerName: '', phone: '', lines: [], dueDate: '', dueTime: '', recDate: '', recTime: '', note: '', discount: 0, deposit: 0, slot: 'auto' }; }
  screens.orderform = function (r) {
    if (!F || F.forId !== (r.id || 'new')) {
      F = blankForm(); F.forId = r.id || 'new';
      if (r.id) { const o = Data.order(r.id); if (!o || o.deleted) return App.top('Không tìm thấy đơn', '', '#/orders'); if (o.deliveredAt) return App.top('Đơn đã giao', 'Bấm "Mở lại" ở trang đơn trước khi sửa.', '#/order/' + o.id);
        Object.assign(F, { id: o.id, slot: Data.orderBatches(o).length ? 'keep' : 'auto', customerId: o.customerId || '', customerName: o.customerName || '', lines: o.lines.map(l => ({ ...l, kgText: l.unit === 'kg' ? num(l.gram / 1000, 3) : '', priceText: String(l.price) })), dueDate: Data.dayOf(o.dueAt), dueTime: Data.timeOf(o.dueAt), recDate: Data.dayOf(o.receiveAt), recTime: Data.timeOf(o.receiveAt), note: o.note, discount: o.discount || 0 }); }
      else if (App.st.prefill) { Object.assign(F, App.st.prefill); App.st.prefill = null; }
    }
    const prods = D().products.filter(p => !p.archived);
    return App.top(F.id ? 'Sửa đơn' : 'Đơn mới', 'Chọn món, nhập kg, ghi giờ hẹn. Món nguyên liệu của khách chọn "Của khách".', F.id ? '#/order/' + F.id : '#/orders') +
      `<div class="split" data-dirty><div class="stack">
        <div class="card"><h3>Khách hàng</h3><div data-cust>${custBox()}</div></div>
        <div class="card"><div class="row between" style="margin-bottom:12px"><h3 style="margin:0">Món</h3><span class="muted small">${F.lines.length} món</span></div>
          <div class="stack" data-lines>${F.lines.map(lineEditor).join('') || `<div class="hint">Chạm món bên dưới để thêm.</div>`}</div>
          <div class="lbl" style="margin:18px 0 10px">Chọn vị khách muốn</div>
          <div class="pickgrid">${Data.menuRecipes().map(r => App.dishCard(r, { small: true, addAct: 'fAddRec' }).replace('data-go="#/recipe/' + r.id + '"', 'data-act="fAddRec" data-id="' + r.id + '"')).join('')}</div>
          ${prods.some(p => p.kind === 'khac') ? `<div class="lbl" style="margin:16px 0 8px">Món kèm</div><div class="chips">${prods.filter(p => p.kind === 'khac').map(p => `<button class="chip" data-act="fAdd" data-id="${p.id}">${dish(p)}${esc(p.name)}</button>`).join('')}</div>` : ''}
        </div>
      </div><div class="stack">
        <div class="card"><h3>Giờ giao & mẻ</h3>
          <div class="fgrid"><div class="field"><label for="fDueD">Ngày giao</label><input id="fDueD" type="date" class="input" value="${esc(F.dueDate)}" data-in="fText" data-k="dueDate"></div><div class="field"><label for="fDueT">Giờ giao</label><input id="fDueT" type="time" class="input" value="${esc(F.dueTime)}" data-in="fText" data-k="dueTime"></div></div>
          <div class="chips" style="margin-top:10px">${[['Hôm nay', 0], ['Ngày mai', 1], ['Ngày kia', 2]].map(([n, d]) => `<button class="chip plain" data-act="fQuickDay" data-d="${d}">${n}</button>`).join('')}${['10:00', '16:00', '18:00'].map(t => `<button class="chip plain" data-act="fQuickTime" data-t="${t}">${t}</button>`).join('')}</div>
          <div data-recv class="${F.lines.some(l => l.owner === 'CUSTOMER') ? '' : 'hidden'}" style="margin-top:14px"><div class="fgrid"><div class="field"><label for="fRecD">Ngày nhận nguyên liệu khách</label><input id="fRecD" type="date" class="input" value="${esc(F.recDate)}" data-in="fText" data-k="recDate"></div><div class="field"><label for="fRecT">Giờ nhận</label><input id="fRecT" type="time" class="input" value="${esc(F.recTime)}" data-in="fText" data-k="recTime"></div></div></div>
          <div class="field" style="margin-top:14px" data-slotwrap><label for="fSlot">Làm ở mẻ</label><select id="fSlot" class="input" data-ch="fSlot"></select><div data-slotinfo style="margin-top:8px"></div></div>
          <div class="field" style="margin-top:14px"><label for="fNote">Ghi chú</label><textarea id="fNote" class="input" rows="3" data-in="fText" data-k="note" placeholder="Ví dụ: gọi trước khi giao, thái lát sẵn…">${esc(F.note)}</textarea></div>
        </div>
        <div class="card"><h3>Tiền</h3><div class="fgrid"><div class="field"><label for="fDisc">Giảm giá</label><div class="unit-wrap"><input id="fDisc" class="input" inputmode="numeric" value="${F.discount ? F.discount.toLocaleString('vi-VN') : ''}" data-in="fMoney" data-k="discount" placeholder="0"><span class="u">đ</span></div></div>${!F.id ? `<div class="field"><label for="fDep">Khách đặt cọc</label><div class="unit-wrap"><input id="fDep" class="input" inputmode="numeric" value="${F.deposit ? F.deposit.toLocaleString('vi-VN') : ''}" data-in="fMoney" data-k="deposit" placeholder="0"><span class="u">đ</span></div></div>` : ''}</div><div class="sum" style="margin-top:12px" data-fsum></div></div>
      </div></div>
      <div class="sumbar"><div class="grow"><div class="small muted" data-fsumline></div><div class="bold num" style="font-size:22px" data-ftotal></div></div><button class="btn hide-m" data-go="${F.id ? '#/order/' + F.id : '#/orders'}">Huỷ</button><button class="btn pri lg" data-act="fSave">${icon('check')}${F.id ? 'Lưu thay đổi' : 'Lưu đơn'}</button></div>`;
  };
  App.after.orderform = () => fSum();
  function recipeOptions(kind, sel) {
    const rs = Data.menuRecipes().filter(r => r.kind === kind || r.kind === 'chung');
    const grp = (g, n) => { const x = rs.filter(r => (r.group || 'nen') === g); return x.length ? `<optgroup label="${n}">${x.map(r => `<option value="${r.id}" ${r.id === sel ? 'selected' : ''}>${esc(Data.rLabel(r))}${r.status === 'duyet' ? '' : ' (thử)'}</option>`).join('')}</optgroup>` : ''; };
    const old = sel && !rs.some(r => r.id === sel) ? Data.recipe(sel) : null; // đơn cũ đang dùng vị đã ẩn (SM05/SM06) vẫn giữ được
    return `<option value="">— Chưa chọn vị / chưa có công thức —</option>` + grp('sm', 'Vị hương rừng SM') + grp('nen', 'Công thức nền') + grp('khac', 'Khác') + (old && !old.deleted ? `<optgroup label="Vị cũ đã ẩn khỏi Menu"><option value="${old.id}" selected>${esc(Data.rLabel(old))} (đã ẩn)</option></optgroup>` : '');
  }
  App.recipeOptions = recipeOptions;
  function lineEditor(l, i) {
    const p = Data.product(l.productId); const nb = Data.needsBatch(p); const rc = l.recipeId ? Data.recipe(l.recipeId) : null;
    return `<div class="oline ${l.owner === 'CUSTOMER' ? 'cust' : 'mine'}" data-line="${i}">
      <div class="head">${nb ? App.pic(rc, p, 'thumb lg') : dish(p)}<div class="grow">${nb && rc ? `<div class="eyebrow">${esc(rc.code)}</div><div class="bold serif" style="font-size:18px">${esc(Data.rDisplay(rc))}</div>` : `<div class="bold">${esc(p ? p.name : l.name)}</div>`}<div class="small muted" data-hint="${i}"></div></div><button class="icon-btn" data-act="fRm" data-i="${i}" aria-label="Bỏ món ${esc(p ? p.name : '')}">${icon('trash')}</button></div>
      ${nb ? (() => { const opts = rc ? (rc.meats || []).map(id => Data.product(id)).filter(x => x && (!x.archived || x.id === p.id)) : []; if (rc && !opts.some(x => x.id === p.id)) opts.push(p); return rc ? `<div class="field"><label for="fM${i}">Nguyên liệu chính</label>${opts.length > 1 ? `<select id="fM${i}" class="input" data-ch="fMeat" data-i="${i}">${opts.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : `<div class="input readonly" id="fM${i}">${esc(p.name)}</div>`}</div>` : `<div class="field"><label for="fR${i}">Vị / mã công thức</label><select id="fR${i}" class="input" data-ch="fRecipe" data-i="${i}">${recipeOptions(p.kind, l.recipeId)}</select><div class="small" style="color:var(--bad)">Chưa chọn vị — chưa rã được nguyên liệu.</div></div>`; })() : ''}
      ${nb ? `<div class="seg owner full" style="width:100%"><button style="flex:1" class="${l.owner !== 'CUSTOMER' ? 'on' : ''}" data-act="fOwner" data-i="${i}" data-v="MINE">Của mình (bán)</button><button style="flex:1" class="${l.owner === 'CUSTOMER' ? 'on' : ''}" data-act="fOwner" data-i="${i}" data-v="CUSTOMER">Của khách (gia công)</button></div>` : ''}
      <div class="grid4">
        ${l.unit === 'kg' ? `<div class="field"><label for="fKg${i}">${l.owner === 'CUSTOMER' ? 'Kg khách mang' : 'Kg thành phẩm'}</label><div class="unit-wrap"><input id="fKg${i}" class="input" inputmode="decimal" value="${esc(l.kgText || '')}" data-in="fKg" data-i="${i}" placeholder="0,75"><span class="u">kg</span></div></div>`
        : `<div class="field"><label for="fQty${i}">Số lượng</label><div class="unit-wrap"><input id="fQty${i}" class="input" inputmode="numeric" value="${l.qty || 1}" data-in="fQty" data-i="${i}"><span class="u">${esc(l.unit)}</span></div></div>`}
        <div class="field"><label for="fPr${i}">${l.owner === 'CUSTOMER' ? 'Công làm /kg' : 'Giá /' + (l.unit === 'kg' ? 'kg' : esc(l.unit))}</label><div class="unit-wrap"><input id="fPr${i}" class="input" inputmode="numeric" value="${Number(l.priceText || 0).toLocaleString('vi-VN')}" data-in="fPrice" data-i="${i}"><span class="u">đ</span></div></div>
        <div class="field noteF"><label for="fLn${i}">Ghi chú món</label><input id="fLn${i}" class="input" value="${esc(l.note || '')}" data-in="fLineNote" data-i="${i}" placeholder="Thái lát, ít cay…"></div>
      </div>
      ${nb ? `<div class="lbd" data-lbd="${i}"></div>` : ''}
    </div>`;
  }
  function redrawLines() { document.querySelector('[data-lines]').innerHTML = F.lines.map(lineEditor).join('') || `<div class="hint">Chạm món bên dưới để thêm.</div>`; document.querySelector('[data-recv]').classList.toggle('hidden', !F.lines.some(l => l.owner === 'CUSTOMER')); fSum(); App.dirty = true; }
  function lineBdHTML(l) {
    if (!l.gram) return '';
    const c = Data.lineCalc(l); if (!c) return '';
    if (c.missing) return `<div class="small" style="color:var(--bad)">${icon('alert', 'i')} Chưa chọn vị / chưa có công thức — chưa tính được nguyên liệu</div>`;
    return `<details open><summary><b>Nguyên liệu cần · ${esc(c.recipe.code || '')}</b> <span class="muted small">· ${num(c.raw)} kg sống → ${num(c.prepped)} kg sơ chế · ướp ${esc(c.marinate || '')}</span></summary><div class="lbd-grid">${c.spices.map(x => `<span>${esc(x.name)}</span><b class="num">${num(x.need, 1)} ${esc(x.unit)}</b>`).join('')}</div></details>`;
  }
  App.lineBdHTML = lineBdHTML;
  function lineGram(l) { if (l.unit !== 'kg') return 0; const r = Data.parseNum(l.kgText); return r.ok ? Math.round(r.value * 1000) : NaN; }
  function fSum() {
    let total = 0, kgM = 0, kgC = 0, units = 0;
    F.lines.forEach((l, i) => {
      const g = lineGram(l); const price = Number(l.priceText) || 0;
      if (l.unit === 'kg') { if (!isNaN(g)) { total += g / 1000 * price; if (l.owner === 'CUSTOMER') kgC += g / 1000; else kgM += g / 1000; } } else { total += (Number(l.qty) || 0) * price; units += Number(l.qty) || 0; }
      const h = document.querySelector(`[data-hint="${i}"]`); const p = Data.product(l.productId);
      if (h && l.unit === 'kg') { if (isNaN(g) || !g) h.textContent = l.owner === 'CUSTOMER' ? 'Nhập kg nguyên liệu khách mang tới' : 'Nhập kg thành phẩm khách đặt'; else { const raw = Data.lineRawKg({ ...l, gram: g }); const fin = Data.lineFinishedKg({ ...l, gram: g }); h.textContent = l.owner === 'CUSTOMER' ? `Ra khoảng ${num(fin)} kg thành phẩm · ${money(g / 1000 * price)}${p.feeCode ? ' (' + p.feeCode + ', theo cân nhận)' : ''}${App.gcNote ? App.gcNote(p, g / 1000, price) : ''}` : `Cần ~${num(raw)} kg ${p.kind === 'ca' ? 'cá' : 'thịt'} sống · ${money(g / 1000 * price)}`; } }
      else if (h) h.textContent = money((Number(l.qty) || 0) * price);
      const box = document.querySelector(`[data-lbd="${i}"]`);
      if (box) box.innerHTML = lineBdHTML({ ...l, gram: isNaN(g) ? 0 : g });
    });
    total = Math.round(total); const t = Math.max(0, total - (F.discount || 0));
    const s = document.querySelector('[data-fsum]');
    if (s) s.innerHTML = `<div><span class="muted">Tiền hàng</span><span>${money(total)}</span></div>${F.discount ? `<div><span class="muted">Giảm giá</span><span>−${money(F.discount)}</span></div>` : ''}<div class="big"><span>Tổng</span><span>${money(t)}</span></div>${F.deposit ? `<div><span class="muted">Đặt cọc</span><span>−${money(F.deposit)}</span></div><div><span>Còn lại</span><span class="bold">${money(t - F.deposit)}</span></div>` : ''}`;
    const sl = document.querySelector('[data-fsumline]'); if (sl) sl.textContent = [kgM ? num(kgM) + ' kg của mình' : '', kgC ? num(kgC) + ' kg của khách' : '', units ? units + ' món kèm' : ''].filter(Boolean).join(' · ') || 'Chưa có món';
    const ft = document.querySelector('[data-ftotal]'); if (ft) ft.textContent = money(t);
    fSlot();
  }
  /* ---- Khách: một ô tìm theo tên hoặc SĐT; không thấy thì tự lưu khách mới ---- */
  function recentCustomers() {
    const last = {}; Data.liveOrders().forEach(o => { if (o.customerId && (!last[o.customerId] || o.createdAt > last[o.customerId])) last[o.customerId] = o.createdAt || ''; });
    return D().customers.filter(c => !c.deleted).sort((a, b) => (last[b.id] || '').localeCompare(last[a.id] || '')).slice(0, 6);
  }
  function custMatches(q) {
    const n = q.trim().toLowerCase(); const d = q.replace(/\D/g, '');
    if (!n) return [];
    return D().customers.filter(c => !c.deleted && (c.name.toLowerCase().includes(n) || (c.code || '').toLowerCase() === n || (d.length >= 3 && (c.phone || '').replace(/\D/g, '').includes(d)))).slice(0, 6);
  }
  function custBox() {
    const c = F.customerId ? Data.customer(F.customerId) : null;
    if (c) {
      const lo = Data.lastOrderOf(c.id); const n = Data.liveOrders().filter(o => o.customerId === c.id && !o.cancelled).length;
      return `<div class="custsel"><span class="avatar">${esc(c.name.replace(/^(anh|chị|cô|chú|bác|em|quán)\s+/i, '').slice(0, 1).toUpperCase())}</span><div class="grow"><b>${c.code ? `<span class="kcode">${esc(c.code)}</span> ` : ''}${esc(c.name)}</b><div class="small muted">${esc(c.phone || 'Chưa có SĐT')}${n ? ' · ' + n + ' đơn' : ' · khách mới'}</div></div><button class="btn sm" data-act="fCustClear">Đổi khách</button></div>
        ${c.note ? `<div class="hint" style="margin-top:8px">${icon('info', 'i')} ${esc(c.note)}</div>` : ''}
        ${lo && !F.id ? `<div class="repeat"><div class="grow small"><b>Lần trước</b> (${esc(when(lo.createdAt))}): ${esc(lo.lines.map(l => (l.recipeId && Data.recipe(l.recipeId) ? Data.recipe(l.recipeId).code + ' ' : '') + (l.unit === 'kg' ? num(l.gram / 1000) + ' kg' : l.qty + ' ' + l.unit + ' ' + l.name)).join(' · '))}</div><button class="btn sm" data-act="fRepeat" data-id="${lo.id}">${icon('copy')}Đặt lại y vậy</button></div>` : ''}`;
    }
    const m = custMatches(F.customerName); const exact = Data.resolveCustomerPreview(F.customerName, F.phone);
    return `<div class="fgrid"><div class="field"><label for="fName">Tên khách *</label><input id="fName" class="input" autocomplete="off" value="${esc(F.customerName)}" data-in="fCustQ" data-k="customerName" placeholder="Gõ tên, SĐT hoặc mã KH để tìm"></div><div class="field"><label for="fPhone">Số điện thoại</label><input id="fPhone" class="input" inputmode="tel" value="${esc(F.phone)}" data-in="fCustQ" data-k="phone" placeholder="Không bắt buộc"></div></div>
      <div data-custres>${custResults(m, exact)}</div>`;
  }
  function custResults(m, exact) {
    const q = F.customerName.trim() || F.phone.trim();
    if (!q) { const r = recentCustomers(); return `<div class="lbl" style="margin:12px 0 8px">Khách gần đây</div><div class="chips">${r.map(c => `<button class="chip" data-act="fCustPick" data-id="${c.id}">${esc(c.name)}</button>`).join('')}<button class="chip plain" data-act="fCustWalk">Khách lẻ</button></div>`; }
    return `${m.length ? `<div class="custres">${m.map(c => `<button class="custopt" data-act="fCustPick" data-id="${c.id}"><b>${c.code ? `<span class="kcode">${esc(c.code)}</span> ` : ''}${esc(c.name)}</b><span class="small muted">${esc(c.phone || '')}</span></button>`).join('')}</div>` : ''}
      <div class="hint" style="margin-top:8px">${exact ? `${icon('check', 'i')} Đã có "${esc(exact.name)}" trong danh bạ — chạm tên ở trên để chọn (lưu đơn cũng tự gắn đúng khách này).` : `${icon('plus', 'i')} Khách mới — sẽ tự lưu vào danh bạ khi lưu đơn.`}</div>`;
  }
  INP.fCustQ = (el) => { F[el.dataset.k] = el.value; App.dirty = true; const box = document.querySelector('[data-custres]'); if (box) box.innerHTML = custResults(custMatches(F.customerName || F.phone), Data.resolveCustomerPreview(F.customerName, F.phone)); };
  function redrawCust() { const box = document.querySelector('[data-cust]'); if (box) box.innerHTML = custBox(); }
  ACT.fCustPick = (el) => { F.customerId = el.dataset.id; F.customerName = ''; F.phone = ''; App.dirty = true; redrawCust(); };
  ACT.fCustClear = () => { F.customerId = ''; redrawCust(); const i = document.getElementById('fName'); if (i) i.focus(); };
  ACT.fCustWalk = () => { const c = Data.resolveCustomerPreview('Khách lẻ', ''); if (c) { F.customerId = c.id; } else { F.customerName = 'Khách lẻ'; } redrawCust(); };
  ACT.fRepeat = (el) => { const o = Data.order(el.dataset.id); F.lines = o.lines.filter(l => { const p = Data.product(l.productId); return p && !p.archived; }).map(l => { const p = Data.product(l.productId); return { productId: p.id, name: p.name, unit: l.unit, owner: l.owner, kgText: l.unit === 'kg' ? num(l.gram / 1000, 3) : '', qty: l.qty || 1, priceText: String(l.owner === 'CUSTOMER' ? p.fee || 0 : p.price || 0), note: l.note || '', recipeId: l.recipeId && Data.recipe(l.recipeId) && !Data.recipe(l.recipeId).deleted ? l.recipeId : (Data.needsBatch(p) ? p.recipeId : null) }; }); redrawLines(); toast('Đã chép ' + F.lines.length + ' món từ đơn ' + o.code + ' (giá theo bảng giá hiện tại)'); };
  /* ---- Mẻ cho đơn ---- */
  function formLines() { return F.lines.map(l => ({ ...l, gram: lineGram(l) || 0 })); }
  function fSlot() {
    const sel = document.getElementById('fSlot'); if (!sel) return;
    const wrap = document.querySelector('[data-slotwrap]'); const info = document.querySelector('[data-slotinfo]');
    const nbLines = formLines().filter(l => Data.needsBatch(Data.product(l.productId)));
    if (!nbLines.length) { wrap.classList.add('hidden'); return; }
    wrap.classList.remove('hidden');
    const dueAt = F.dueDate && F.dueTime ? F.dueDate + 'T' + F.dueTime : '';
    const receiveAt = F.recDate ? F.recDate + 'T' + (F.recTime || '08:00') : '';
    const sg = Data.suggestSlot({ dueAt, receiveAt, lines: nbLines, orderId: F.id });
    const o = F.id ? Data.order(F.id) : null; const keep = o ? Data.orderBatches(o).map(b => b.name).join(' + ') : '';
    sel.innerHTML = App.slotOptions(sg, F.slot, keep);
    let c = null, why = null;
    if (F.slot === 'auto' && sg) { c = sg; why = sg.why; }
    else if (F.slot && F.slot.includes('|') && sg) { c = sg.cands.find(x => x.day + '|' + x.slot === F.slot); }
    info.innerHTML = c ? App.slotInfo(c, why) : F.slot === 'keep' ? `<div class="hint">Giữ nguyên mẻ đang xếp. Món mới thêm sẽ vào cùng mẻ.</div>` : F.slot === '' ? `<div class="hint">Đơn sẽ nằm ở "Chờ xếp mẻ". Vào Mẻ → "Xếp tự động" khi cần.</div>` : (!sg ? `<div class="hint">Chưa có mẻ trống nào trong 2 tuần tới.</div>` : '');
  }
  CHG.fSlot = (el) => { F.slot = el.value; App.dirty = true; fSlot(); };
  INP.fText = (el) => { F[el.dataset.k] = el.value; if (/^(due|rec)/.test(el.dataset.k)) fSlot(); };
  INP.fMoney = (el) => { const r = Data.parseMoney(el.value); el.classList.toggle('err', !r.ok); if (r.ok) { F[el.dataset.k] = r.value; fSum(); } };
  ACT.fAdd = (el) => {
    const p = Data.product(el.dataset.id); const ex = F.lines.find(l => l.productId === p.id && l.owner !== 'CUSTOMER');
    if (ex && p.unit !== 'kg') { ex.qty = (Number(ex.qty) || 0) + 1; redrawLines(); return; }
    F.lines.push({ productId: p.id, name: p.name, unit: p.unit, owner: 'MINE', kgText: '', qty: 1, priceText: String(p.price || 0), note: '', recipeId: Data.needsBatch(p) ? (p.recipeId || null) : null });
    redrawLines(); const inp = document.getElementById('fKg' + (F.lines.length - 1)); if (inp) inp.focus();
  };
  ACT.fAddRec = (el) => {
    const rc = Data.recipe(el.dataset.id); const opts = (rc.meats || []).map(id => Data.product(id)).filter(p => p && !p.archived);
    const p = opts[0] || D().products.find(x => !x.archived && Data.kindOk(rc, x));
    if (!p) return err('Chưa có nguyên liệu chính cho vị này. Thêm ở Menu → Nguyên liệu chính.');
    F.lines.push({ productId: p.id, name: p.name, unit: 'kg', owner: 'MINE', kgText: '', qty: 1, priceText: String(p.price || 0), note: '', recipeId: rc.id });
    redrawLines(); const inp = document.getElementById('fKg' + (F.lines.length - 1)); if (inp) inp.focus(); toast(p.priceTBD ? `Đã thêm ${rc.code} · ${p.name} — món chưa có giá, nhập giá tay hoặc đặt ở Menu → Bảng giá` : 'Đã thêm ' + rc.code + ' · ' + Data.rDisplay(rc));
  };
  CHG.fMeat = (el) => { const l = F.lines[Number(el.dataset.i)]; const p = Data.product(el.value); l.productId = p.id; l.name = p.name; l.priceText = String(l.owner === 'CUSTOMER' ? p.fee || 0 : p.price || 0); redrawLines(); };
  ACT.fRm = (el) => { F.lines.splice(Number(el.dataset.i), 1); redrawLines(); };
  ACT.fOwner = (el) => { const l = F.lines[Number(el.dataset.i)]; const p = Data.product(l.productId); l.owner = el.dataset.v; l.priceText = String(l.owner === 'CUSTOMER' ? p.fee || 0 : p.price || 0); redrawLines(); };
  INP.fKg = (el) => { const l = F.lines[Number(el.dataset.i)]; l.kgText = el.value; const r = Data.parseNum(el.value); el.classList.toggle('err', !!el.value && !r.ok); fSum(); };
  INP.fQty = (el) => { F.lines[Number(el.dataset.i)].qty = el.value; fSum(); };
  INP.fPrice = (el) => { const r = Data.parseMoney(el.value); el.classList.toggle('err', !r.ok); if (r.ok) { F.lines[Number(el.dataset.i)].priceText = String(r.value); fSum(); } };
  INP.fLineNote = (el) => { F.lines[Number(el.dataset.i)].note = el.value; };
  CHG.fRecipe = (el) => { F.lines[Number(el.dataset.i)].recipeId = el.value || null; redrawLines(); };
  ACT.fQuickDay = (el) => { F.dueDate = Data.addDays(Data.today(), Number(el.dataset.d)); document.getElementById('fDueD').value = F.dueDate; App.dirty = true; fSlot(); };
  ACT.fQuickTime = (el) => { F.dueTime = el.dataset.t; document.getElementById('fDueT').value = F.dueTime; if (!F.dueDate) { F.dueDate = Data.today(); document.getElementById('fDueD').value = F.dueDate; } App.dirty = true; fSlot(); };
  ACT.fSave = (btn) => run(btn, () => {
    const main = document.getElementById('main'); UI.clearErr(main);
    if (!F.customerId && !F.customerName.trim() && !F.phone.trim()) { UI.fieldErr(document.getElementById('fName'), 'Nhập tên khách hoặc chọn khách gần đây.'); throw new Error('Nhập tên khách.'); }
    if (!F.lines.length) throw new Error('Thêm ít nhất một món.');
    F.lines.forEach((l, i) => { if (l.unit === 'kg') { const g = lineGram(l); if (isNaN(g) || g <= 0) { UI.fieldErr(document.getElementById('fKg' + i), isNaN(g) ? Data.parseNum(l.kgText).error : 'Nhập số kg.'); throw new Error('Kiểm tra số kg của ' + l.name + '.'); } } });
    if ((F.dueDate && !F.dueTime) || (!F.dueDate && F.dueTime)) { UI.fieldErr(document.getElementById(F.dueDate ? 'fDueT' : 'fDueD'), 'Nhập đủ ngày và giờ.'); throw new Error('Nhập đủ ngày và giờ giao.'); }
    const dueAt = F.dueDate && F.dueTime ? F.dueDate + 'T' + F.dueTime : '';
    const hasC = F.lines.some(l => l.owner === 'CUSTOMER');
    const receiveAt = hasC && F.recDate ? F.recDate + 'T' + (F.recTime || '08:00') : '';
    const payload = { id: F.id, dueAt, receiveAt, note: F.note, discount: F.discount, deposit: F.deposit, lines: F.lines.map(l => ({ id: l.id, productId: l.productId, recipeId: l.recipeId || null, owner: l.owner, gram: lineGram(l), qty: Number(l.qty), price: Number(l.priceText) || 0, note: l.note, batchId: l.batchId || null })), slot: F.slot };
    if (F.customerId) payload.customerId = F.customerId; else { payload.customerName = F.customerName; payload.phone = F.phone; }
    const o = Actions.saveOrder(payload);
    F = null; App.dirty = false; App.go('#/order/' + o.id); return o;
  }, (o) => { const bs = Data.orderBatches(o); return 'Đã lưu đơn ' + o.code + (bs.length ? ' · xếp vào ' + bs.map(b => b.name).join(' + ') : ''); });
  App.resetForm = () => { F = null; };
})();
