/* Khói Bếp Nhà — Mẻ, Lịch, Công thức & nguyên liệu, Món, Khách, Dữ liệu */
(function () {
  'use strict';
  const { icon, esc, money, num, kg, when, dayWords, toast, err, sheet, confirm, run, dish, ownerPill } = UI;
  const { ACT, INP, CHG, screens } = App;
  const D = () => Data.state;
  const BST = { planned: ['Đã lên lịch', 'info'], doing: ['Đang làm', 'ember'], done: ['Xong', 'ok'], cancelled: ['Đã huỷ', 'muted'] };
  const bpill = (b) => `<span class="pill dot p-${BST[b.status][1]}">${BST[b.status][0]}</span>`;

  /* ================= Danh sách mẻ ================= */
  const bs = App.st.batches = { f: 'upcoming' };
  function batchCard(b) {
    const bd = Data.breakdown(b); const d = Data.dayOf(b.startAt);
    const fi = Data.flowIndex(b); const FLW = Data.FLOW;
    const prods = bd.groups.map(g => `<span class="tag">${esc(g.label)} · ${num(g.raw)} kg</span>`).join('');
    return `<button class="card bcard" data-go="#/batch/${b.id}"><div class="when"><div class="cal"><b>${UI.DOW[UI.dow(d)]}</b><span>${Number(d.slice(8))}</span></div><div class="grow"><div class="row wrap" style="gap:8px"><span class="bold" style="font-size:17px">${esc(b.name)}</span>${bpill(b)}</div><div class="small muted">${esc(when(b.startAt))} · ${bd.lines.length} dòng · ${num(bd.totalRaw)} kg sống</div></div></div>
      ${prods ? `<div class="chips" style="gap:6px">${prods}</div>` : '<div class="small faint">Chưa có món — bấm để thêm đơn vào mẻ</div>'}
      ${bd.missing.length ? `<div class="small" style="color:var(--bad)">${icon('alert', 'i')} Thiếu công thức: ${esc(bd.missing.map(p => p.name).join(', '))}</div>` : ''}
      <div><div class="prog" aria-label="Tiến độ ${fi}/${FLW.length} bước">${FLW.map(st => `<i class="${b.flow && b.flow.done[st.key] ? 'on' : ''}"></i>`).join('')}</div><div class="xs muted" style="margin-top:6px">${b.status === 'done' ? 'Đã xong 8/8 bước' : b.status === 'cancelled' ? '' : 'Bước ' + (fi + 1) + '/' + FLW.length + ': ' + esc(FLW[fi].title)}</div></div></button>`;
  }
  /** Thẻ một ca trong ngày: ai, món gì, bao nhiêu kg, xong lúc nào. */
  App.slotCard = function (day, key, compact = false) {
    const sd = Data.slotDef(key); const b = Data.batchAt(day, key); const cap = Data.capInfo().cap;
    const past = Data.slotStart(day, key) < Data.nowLocal();
    if (!b) return `<div class="card slotcard is-empty ${past ? 'past' : ''}"><div class="sc-h"><div class="grow"><div class="eyebrow">${esc(sd.time)}</div><h3 class="serif">${esc(sd.name)}</h3></div><span class="pill p-muted">Trống</span></div>
      ${compact ? '' : `<div class="small muted">${past ? 'Ca đã qua.' : 'Chưa có đơn. Đơn mới kịp giờ sẽ tự xếp vào đây.'}</div>`}
      ${!past && !compact ? `<div class="acts"><button class="btn sm" data-act="bOpenSlot" data-d="${day}" data-k="${key}">${icon('plus')}Làm thêm bán sẵn</button></div>` : ''}</div>`;
    const bd = Data.breakdown(b); const kg = bd.totalRaw; const fi = Data.flowIndex(b); const FLW = Data.FLOW;
    const byOrder = {}; bd.lines.forEach(l => { const k = l.extra ? '_extra' : l.orderId; (byOrder[k] = byOrder[k] || []).push(l); });
    const rows = Object.entries(byOrder).map(([k, ls]) => { const o = k === '_extra' ? null : Data.order(k); const items = ls.map(l => { const rc = Data.lineRecipe(l, b); return `<span class="tag ${l.owner === 'CUSTOMER' ? 'cust' : ''}">${esc(rc ? rc.code : l.name)} ${num(l.gram / 1000)} kg</span>`; }).join('');
      const cu = o ? Data.customer(o.customerId) : null;
      return `<div class="sc-row">${o ? `<a class="bold" href="#/order/${o.id}">${cu && cu.code ? `<span class="kcode">${esc(cu.code)}</span> ` : ''}${esc(Data.customerName(o))}</a><span class="xs muted">giao ${esc(o.dueAt ? App.hmDay(o.dueAt) : 'chưa hẹn')}</span>` : `<span class="bold">Làm sẵn để bán</span><span></span>`}<div class="chips" style="gap:4px;grid-column:1/-1">${items}</div></div>`; }).join('');
    const ld = Data.batchLoad(b); const pct = Math.min(100, Math.round(ld / cap * 100));
    return `<div class="card slotcard st-${b.status}"><div class="sc-h"><div class="grow"><div class="eyebrow">${esc(sd.time)} → ${(() => { const r = Data.batchReady(b); return r ? 'xong ~' + esc(r.slice(11)) + (r.slice(0, 10) !== day ? ' hôm sau' : '') : 'giờ xong chờ xác lập'; })()}</div><h3 class="serif"><a href="#/batch/${b.id}">${esc(b.customName ? b.name : sd.name)}</a></h3></div>${bpill(b)}</div>
      <div class="load ${ld > cap ? 'over' : ''}" aria-label="Tải ${num(ld, 1)} trên ${num(cap)} kg"><i style="width:${pct}%"></i></div><div class="xs muted" style="margin-top:4px">${num(kg)} kg sống${Math.abs(ld - kg) > 0.05 ? ' · tải quy đổi ' + num(ld, 1) : ''} / ${num(cap)} kg · ${Object.keys(byOrder).filter(k => k !== '_extra').length} khách${bd.missing.length ? ' · <b style="color:var(--bad)">thiếu công thức</b>' : ''}</div>
      ${compact ? '' : `<div class="sc-list">${rows || '<div class="small muted">Chưa có món.</div>'}</div>`}
      ${b.status === 'doing' || b.status === 'done' ? `<div class="prog" style="margin-top:10px">${FLW.map(st => `<i class="${b.flow.done[st.key] ? 'on' : ''}"></i>`).join('')}</div><div class="xs muted" style="margin-top:4px">${b.status === 'done' ? 'Đã xong 8/8 bước' : 'Bước ' + (fi + 1) + '/8: ' + esc(FLW[fi].title)}</div>` : ''}
      <a class="btn sm ${compact ? 'ghost' : ''}" style="margin-top:10px" href="#/batch/${b.id}">${b.status === 'planned' ? 'Mở mẻ' : b.status === 'doing' ? 'Làm tiếp' : 'Xem'} ${icon('right')}</a></div>`;
  };
  screens.batches = function () {
    const t = Data.today(); bs.day = bs.day || t;
    const days = Array.from({ length: 7 }, (_, i) => Data.addDays(t, i));
    const SL = Data.slots(); const cap = Data.capInfo().cap;
    const un = Data.unassignedLines();
    const cell = (d, sl) => { const b = Data.batchAt(d, sl.key); if (!b) return `<button class="ov-c empty" data-act="bDay" data-d="${d}" aria-label="${esc(Data.slotLabel(d, sl.key))}: trống">—</button>`; const kg = Data.breakdown(b).totalRaw; const ld = Data.batchLoad(b); const n = new Set(Data.batchLines(b).filter(l => !l.extra).map(l => l.orderId)).size; return `<a class="ov-c st-${b.status} ${ld > cap ? 'over' : ''}" href="#/batch/${b.id}" aria-label="${esc(b.name)}"><b>${num(kg)} kg</b><span>${n ? n + ' khách' : 'làm sẵn'}</span><i style="width:${Math.min(100, kg / cap * 100)}%"></i></a>`; };
    const done = Data.liveBatches().filter(b => b.status === 'done' || b.status === 'cancelled').sort((a, b) => b.startAt.localeCompare(a.startAt)).slice(0, 6);
    return App.top('Mẻ', `Mỗi ngày 3 mẻ: ${SL.map(x => x.name.replace(/^Mẻ /, '') + ' ' + x.time).join(' · ')}. Đơn mới tự xếp vào mẻ muộn nhất còn kịp giờ giao.`, '', `${Data.role !== 'staff' ? `<button class="btn" data-act="bPlan">${icon('cal')}Giờ các mẻ</button>` : ''}`) +
      (un.length ? `<div class="alert warn" style="margin-bottom:14px">${icon('info')}<div class="grow"><b>${un.length} món đang chờ xếp mẻ</b><span class="small">${un.slice(0, 4).map(l => esc(l.customerName) + ': ' + esc(l.name) + ' ' + num(l.gram / 1000) + ' kg').join(' · ')}${un.length > 4 ? '…' : ''}</span></div><button class="btn pri sm" data-act="bAuto">${icon('check')}Xếp tự động</button></div>` : '') +
      `<div class="card ov"><div class="ov-g"><div class="ov-h"></div>${SL.map(x => `<div class="ov-h"><b>${esc(x.name)}</b><span>${esc(x.time)}</span></div>`).join('')}
        ${days.map(d => `<button class="ov-d ${d === bs.day ? 'sel' : ''}" data-act="bDay" data-d="${d}"><b>${d === t ? 'Nay' : Data.DOW[Data.dowOf(d)]}</b><span>${d.slice(8)}/${d.slice(5, 7)}</span></button>${SL.map(x => cell(d, x)).join('')}`).join('')}</div>
        <div class="legend" style="margin-top:12px"><span><i style="background:var(--info)"></i>Đã lên lịch</span><span><i style="background:var(--ember)"></i>Đang làm</span><span><i style="background:var(--ok)"></i>Xong</span><span><i style="background:var(--bad)"></i>Vượt ${num(cap)} kg</span></div></div>
      <div class="sec"><div class="row" style="gap:8px"><button class="icon-btn" data-act="bDayNav" data-n="-1" aria-label="Ngày trước">${icon('left')}</button><h2 style="margin:0">${bs.day === t ? 'Hôm nay' : esc(UI.DOWL[UI.dow(bs.day)])}, ${bs.day.slice(8)}/${bs.day.slice(5, 7)}</h2><button class="icon-btn" data-act="bDayNav" data-n="1" aria-label="Ngày sau">${icon('right')}</button></div>${bs.day !== t ? `<button class="btn sm ghost" data-act="bDay" data-d="${t}">Về hôm nay</button>` : ''}</div>
      <div class="grid g3 slots">${SL.map(x => App.slotCard(bs.day, x.key)).join('')}</div>
      ${done.length ? `<div class="sec"><h2>Mẻ gần đây</h2></div><div class="list">${done.map(b => `<a class="li" href="#/batch/${b.id}"><div class="grow"><span class="t">${esc(b.name)}</span><div class="s">${num(Data.breakdown(b).totalRaw)} kg sống · ${Data.breakdown(b).groups.map(g => esc(g.recipe ? g.recipe.code : g.product.name)).join(', ')}</div></div>${bpill(b)}</a>`).join('')}</div>` : ''}`;
  };
  ACT.bDay = (el) => { bs.day = el.dataset.d; App.refresh(); };
  ACT.bDayNav = (el) => { bs.day = Data.addDays(bs.day || Data.today(), Number(el.dataset.n)); App.refresh(); };
  ACT.bAuto = (el) => run(el, () => { const n = Actions.autoAssign(); App.refresh(); return n; }, (n) => n ? 'Đã xếp ' + n + ' món vào mẻ kịp giờ giao' : 'Không còn mẻ trống phù hợp');
  ACT.bOpenSlot = (el) => run(el, () => { const b = Actions.openSlot(el.dataset.d, el.dataset.k); App.go('#/batch/' + b.id); setTimeout(() => ACT.bAddExtra(), 80); return b; }, (b) => 'Đã mở ' + b.name);
  ACT.newBatch = () => App.go('#/batches');
  ACT.bPlan = () => {
    const p = Data.plan();
    const ctx = sheet({ title: 'Giờ các mẻ trong ngày', id: 'plan', body: `<div class="stack" style="gap:10px">${p.slots.map((x, i) => `<div class="fgrid"><div class="field"><label for="plN${i}">Tên mẻ ${i + 1}</label><input id="plN${i}" class="input" value="${esc(x.name)}"></div><div class="field"><label for="plT${i}">Giờ bắt đầu</label><input id="plT${i}" type="time" class="input" value="${esc(x.time)}"></div></div>`).join('')}
      <div class="fgrid"><div class="field"><label for="plCap">Sức chứa mục tiêu</label><div class="unit-wrap"><input id="plCap" class="input" inputmode="decimal" value="${num(p.capKg)}"><span class="u">kg</span></div></div><div class="field"><label for="plCapMin">Tối thiểu</label><div class="unit-wrap"><input id="plCapMin" class="input" inputmode="decimal" value="${num(p.capMin)}"><span class="u">kg</span></div></div><div class="field"><label for="plCapMax">Tối đa</label><div class="unit-wrap"><input id="plCapMax" class="input" inputmode="decimal" value="${num(p.capMax)}"><span class="u">kg</span></div></div>
      <label class="check full" style="grid-column:1/-1"><input type="checkbox" id="plCapAuto" ${Number(p.capAuto) ? 'checked' : ''}><span class="grow"><b>Tự điều chỉnh sức chứa</b><span class="small muted" style="display:block">Hiện dùng ${num(Data.capInfo().cap)} kg — ${esc(Data.capInfo().why)}. Mẻ QC đạt ở tải cao thì nâng dần tới tối đa; mẻ chưa đạt nhiệt tâm thì hạ xuống dưới tải đó.</span></span></label><div class="field"><label for="plBuf">Xong trước giờ giao ít nhất</label><div class="unit-wrap"><input id="plBuf" class="input" inputmode="numeric" value="${p.bufferMin}"><span class="u">phút</span></div></div>
      <div class="field"><label for="plPrep">Kiểm, sơ chế, cân gia vị</label><div class="unit-wrap"><input id="plPrep" class="input" inputmode="numeric" value="${p.prepMin}"><span class="u">phút</span></div></div><div class="field"><label for="plFin">Giờ xông dự phòng (món chưa có hồ sơ)</label><div class="unit-wrap"><input id="plFin" class="input" inputmode="numeric" value="${p.finishMin}"><span class="u">phút</span></div></div><div class="field"><label for="plCool">Làm nguội, QC, đóng gói</label><div class="unit-wrap"><input id="plCool" class="input" inputmode="numeric" value="${p.coolMin != null ? p.coolMin : 120}"><span class="u">phút</span></div></div></div>
      <div class="hint">Giờ xong của mẻ = giờ bắt đầu + sơ chế + ướp tối thiểu + giờ xông lâu nhất theo hồ sơ phần cắt + làm nguội. Phần cắt "chờ xác lập" không có giờ xong ước tính. App dùng giờ xong này để tự chọn mẻ cho đơn.</div></div>`, foot: `<button class="btn pri" data-act="planSave">Lưu</button>` });
    App.st.plan = ctx;
  };
  ACT.planSave = (btn) => run(btn, () => { const ctx = App.st.plan; const $ = (q) => ctx.el.querySelector(q); const P = Data.plan(); const n = (q) => { const r = Data.parseNum($(q).value); if (!r.ok) throw new Error(r.error); return r.value; };
    Actions.savePlan({ slots: P.slots.map((x, i) => ({ name: $('#plN' + i).value, time: $('#plT' + i).value })), capKg: n('#plCap'), capMin: n('#plCapMin'), capMax: n('#plCapMax'), capAuto: $('#plCapAuto').checked ? 1 : 0, bufferMin: n('#plBuf'), prepMin: n('#plPrep'), finishMin: n('#plFin'), coolMin: n('#plCool') }); ctx.close(true); App.refresh(); }, 'Đã lưu giờ các mẻ');

  /* Form mẻ (tạo / dời lịch / gán đơn) */
  App.batchForm = function (b, opt = {}) {
    const def = opt.date || Data.today();
    const un = Data.unassignedLines();
    const pre = new Set((opt.assign || []).map(a => a.lineId));
    const showAssign = !b;
    const cur = b ? b.slot : (opt.slot || 's1');
    App.st.bfSlot = cur;
    const ctx = sheet({ title: b ? 'Dời mẻ / sửa' : 'Mở mẻ', id: 'batch', wide: showAssign && un.length > 0, body: `<div class="fgrid">
        <div class="field"><label for="bDate">Ngày làm *</label><input id="bDate" type="date" class="input" value="${esc(b ? b.day : def)}"></div>
        <div class="field"><span class="lbl">Ca *</span><div class="seg full" style="margin-top:6px" data-bfslot>${Data.slots().map(x => `<button style="flex:1" class="${x.key === cur ? 'on' : ''}" data-act="bfSlot" data-k="${x.key}">${esc(x.name.replace(/^Mẻ /, ''))} ${esc(x.time)}</button>`).join('')}</div></div>
        <div class="field full"><label for="bName">Tên riêng (không bắt buộc)</label><input id="bName" class="input" value="${esc(b && b.customName ? b.name : '')}" placeholder="Để trống: tự đặt theo ca, ví dụ “Mẻ sáng · T3 08/12”"></div>
        <div class="field full"><label for="bNote">Ghi chú</label><input id="bNote" class="input" value="${esc(b ? b.note : '')}" placeholder="Ví dụ: dùng lò lớn, dăm sồi"></div></div>
        ${showAssign ? (un.length ? `<div><div class="row between"><span class="lbl">Xếp món chờ vào mẻ này</span><button class="btn sm ghost" data-act="bfAll">Chọn hết</button></div><div class="stack" style="gap:8px;margin-top:8px">${un.map(l => { const p = Data.product(l.productId); return `<label class="check"><input type="checkbox" name="bfl" value="${l.orderId}|${l.id}" ${pre.has(l.id) ? 'checked' : ''}>${dish(p)}<span class="grow"><b>${esc(l.customerName)}</b> · ${esc(Data.rLabel(Data.lineRecipe(l)))} · ${num(l.gram / 1000)} kg ${l.owner === 'CUSTOMER' ? '<span class="pill p-cust">Của khách</span>' : ''}<br><span class="small muted">giao ${esc(when(l.dueAt))}</span></span></label>`; }).join('')}</div></div>` : '') : ''}`,
      foot: `<button class="btn" data-act="bfCancel">Thôi</button><button class="btn pri" data-act="bfSave" data-id="${b ? b.id : ''}">${b ? 'Lưu' : 'Mở mẻ'}</button>` });
    App.st.bf = { ctx, b };
  };
  ACT.bfSlot = (el) => { App.st.bfSlot = el.dataset.k; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); };
  ACT.bfAll = () => App.st.bf.ctx.el.querySelectorAll('input[name=bfl]').forEach(c => { c.checked = true; });
  ACT.bfCancel = () => App.st.bf.ctx.close();
  ACT.bfSave = (btn) => run(btn, () => {
    const { ctx, b } = App.st.bf; const $ = s => ctx.el.querySelector(s); UI.clearErr(ctx.el);
    if (!$('#bDate').value) { UI.fieldErr($('#bDate'), 'Chọn ngày.'); throw new Error('Chọn ngày làm mẻ.'); }

    const assign = [...ctx.el.querySelectorAll('input[name=bfl]:checked')].map(c => { const [orderId, lineId] = c.value.split('|'); return { orderId, lineId }; });
    const nb = Actions.saveBatch({ id: b && b.id, name: $('#bName').value, day: $('#bDate').value, slot: App.st.bfSlot, note: $('#bNote').value, extras: b ? b.extras : [], assign });
    ctx.close(true);
    if (b) App.refresh(); else App.go('#/batch/' + nb.id);
    return nb;
  }, (x) => App.st.bf.b ? 'Đã lưu mẻ' : 'Đã mở ' + x.name);

  /* ================= Chi tiết mẻ (quy trình có xác nhận) ================= */
  const bv = App.st.bview = { mode: 'total', view: null, forId: null };
  const FL = Data.FLOW;
  function stepCard(b, bd, key) {
    const idx = FL.findIndex(s => s.key === key); const st = FL[idx]; const f = b.flow; const cur = Data.flowIndex(b);
    const isCur = idx === cur && b.status !== 'cancelled'; const isDone = !!f.done[key];
    const ch = (f.checks && f.checks[key]) || {};
    const box = (i, label, extra = '') => `<label class="check fcheck ${isDone || ch[i] ? 'ticked' : ''}"><input type="checkbox" data-ch="fcheck" data-k="${key}" data-i="${i}" ${isDone || ch[i] ? 'checked' : ''} ${isCur ? '' : 'disabled'}><span class="grow">${label}</span>${extra}</label>`;
    let items = ''; let n = 0;
    if (key === 'weigh') {
      const gs = bd.groups.filter(g => g.recipe);
      items = st.checks.map(c => box(n++, esc(c))).join('') + gs.map(g => `<div class="row wrap between" style="margin:14px 2px 6px;gap:8px"><span class="lbl" style="margin:0">${esc(g.label)} · ${num(g.prepped, 3)} kg ${g.prepActual ? 'sơ chế thực' : 'sơ chế dự kiến'} · “${esc(Data.rDisplay(g.recipe))}”${g.recipe.version ? ` · ${esc(g.recipe.version)}` : ''}</span><label class="row" style="gap:6px"><span class="small muted">Hệ số vị</span><select class="input sm" style="width:auto;min-height:36px" data-ch="fvalt" data-f="level" data-p="${esc(g.key)}" ${isCur ? '' : 'disabled'}>${[0.8, 0.9, 1, 1.1, 1.2].map(v => `<option value="${v}" ${Math.abs((g.level || 1) - v) < 1e-9 ? 'selected' : ''}>${Math.round(v * 100)}%</option>`).join('')}</select></label></div>${g.cut && g.cut.levelHint && (g.level || 1) === 1 ? `<div class="hint" style="margin:0 2px 6px">Hồ sơ "${esc(g.cut.name)}" gợi ý thử ${Math.round(g.cut.levelHint * 100)}% định lượng.</div>` : ''}` + g.spices.map(sp => box(n++, esc(sp.name), `<b class="num" style="font-size:18px">${num(sp.need, 1)} ${esc(sp.unit)}</b>`)).join('')).join('');
      if (bd.missing.length) items += `<div class="alert bad" style="margin-top:10px">${icon('alert')}<div class="grow"><b>Chưa có công thức — chưa cân được:</b>${bd.missing.map(p => `<div class="row wrap" style="margin-top:6px">${esc(p.name)}<button class="btn sm" data-act="recipeFor" data-id="${p.id}">Tạo công thức</button></div>`).join('')}</div></div>`;
    } else if (key === 'check') {
      const rs = Data.batchRoster(b); const rd = Data.batchReady(b);
      const kg = rs.reduce((a, r) => a + r.items.reduce((x, it) => x + it.kg, 0), 0);
      const rbox = (r) => { const k = 'r:' + r.key; const on = isDone || ch[k]; return `<label class="check fcheck roster ${on ? 'ticked' : ''}"><input type="checkbox" data-ch="fcheck" data-k="check" data-i="${esc(k)}" ${on ? 'checked' : ''} ${isCur ? '' : 'disabled'}><span class="grow"><span class="row wrap" style="gap:6px">${r.code ? `<span class="kcode">${esc(r.code)}</span>` : ''}<b>${esc(r.name)}</b>${r.orderCode ? `<span class="xs muted">${esc(r.orderCode)}</span>` : ''}${r.dueAt ? `<span class="xs ${r.late ? '' : 'muted'}" style="${r.late ? 'color:var(--bad);font-weight:600' : ''}">· giao ${esc(App.hmDay(r.dueAt))}${r.late ? ' — mẻ xong trễ' : ''}</span>` : ''}</span>
        <span class="chips" style="gap:4px;margin-top:6px">${r.items.map(it => `<span class="tag ${it.owner === 'CUSTOMER' ? 'cust' : ''}">${esc(it.recipe ? it.recipe.code : '?')} · ${esc(it.product ? it.product.name : '')} · ${num(it.kg)} kg${it.owner === 'CUSTOMER' ? ' (khách mang)' : ''}</span>`).join('')}</span></span></label>`; };
      items = `<div class="rosterhead"><div><b>${rs.filter(r => r.order).length}</b><span>khách</span></div><div><b>${num(kg)}</b><span>kg</span></div><div><b>${rd ? '~' + esc(rd.slice(11)) : '—'}</b><span>${rd ? 'xong ' + (rd.slice(0, 10) === b.day ? 'trong ngày' : 'hôm sau') : 'giờ xông chờ xác lập'}</span></div></div>
        <div class="lbl" style="margin:12px 2px 6px">Đánh dấu khi hàng của khách đã đủ, đúng nguyên liệu và vị</div>${rs.map(rbox).join('')}
        <div class="lbl" style="margin:12px 2px 6px">Kiểm tra chung</div>` + st.checks.map(c => box(n++, esc(c))).join('');
      n += rs.length;
    } else {
      items = st.checks.map(c => box(n++, esc(c))).join('');
      if (key === 'pack') items += `<div class="lbl" style="margin:12px 2px 6px">Từng phần cần đóng gói</div>` + bd.lines.map(l => box(n++, `<b>${esc(l.customerName)}</b> · ${esc(l.name)}`, `<span class="num bold">${l.owner === 'CUSTOMER' ? '~' + num(Data.lineFinishedKg(l) || 0) + ' kg' : num(l.gram / 1000) + ' kg'}</span>`)).join('');
    }
    let inputs = '';
    if (st.input === 'prepKg') inputs = `<div class="lbl" style="margin:14px 2px 6px">Kg sau sơ chế (cân thực)</div>` + bd.groups.map(g => `<div class="row fval">${App.pic(g.recipe, g.product)}<div class="grow"><b>${esc(g.label)}</b><div class="small muted">${num(g.raw)} kg sống · dự kiến ${num(g.prepEst || g.raw, 3)} kg</div></div><div class="unit-wrap" style="width:130px"><input class="input num" style="text-align:right" inputmode="decimal" value="${f.prepKg[g.key] != null ? num(f.prepKg[g.key], 3) : ''}" placeholder="${num(g.prepEst || g.raw, 2)}" data-in="fval" data-ch="fvalc" data-f="prepKg" data-p="${g.key}" ${isCur ? '' : 'disabled'} aria-label="Kg sau sơ chế ${esc(g.label)}"><span class="u">kg</span></div></div>`).join('');
    const cutLine = (g) => g.cut ? `<div class="xs muted">Hồ sơ: ${esc(g.cut.name)}${g.cut.status === 'cho' ? ' · <b style="color:var(--warn)">giờ xông chờ xác lập</b>' : ''}</div>` : `<div class="xs" style="color:var(--warn)">Chưa có hồ sơ phần cắt — dùng ngưỡng chung</div>`;
    if (st.input === 'prepKg') inputs += bd.groups.filter(g => g.cut && g.cut.bone).map(g => `<div class="fval sub"><div class="grow"><b>${esc(g.label)}</b> <span class="small muted">· phần có xương</span></div><select class="input" style="max-width:15em" data-ch="fvalt" data-f="basis" data-p="${esc(g.key)}" ${isCur ? '' : 'disabled'} aria-label="Cơ sở cân ${esc(g.label)}"><option value="">— Cơ sở cân —</option><option value="co" ${f.basis[g.key] === 'co' ? 'selected' : ''}>Cân nguyên phần còn xương</option><option value="rut" ${f.basis[g.key] === 'rut' ? 'selected' : ''}>Cân đã rút xương</option></select><div class="unit-wrap" style="width:8em"><input class="input num" style="text-align:right" inputmode="decimal" value="${f.thick[g.key] != null ? num(f.thick[g.key], 1) : ''}" placeholder="dày" data-in="fval" data-f="thick" data-p="${esc(g.key)}" ${isCur ? '' : 'disabled'} aria-label="Độ dày lớn nhất ${esc(g.label)}"><span class="u">cm</span></div></div>`).join('');
    if (key === 'marinate' || key === 'dry') inputs += `<div class="lbl" style="margin:14px 2px 6px">Quy cách xoa và ướp theo phần cắt</div>` + bd.groups.map(g => `<div class="cutbox"><b>${esc(g.label)}</b>${cutLine(g)}${g.cut ? `<div class="small" style="margin-top:4px">${esc(g.cut.rub)}</div><div class="small muted" style="margin-top:4px">Ướp mát ${Data.fmtMin(g.cut.mar[0])}–${Data.fmtMin(g.cut.mar[1])}${g.cut.place ? ' · ' + esc(g.cut.place) : ''}</div>` : ''}</div>`).join('');
    if (st.input === 'oven') {
      const ov = f.oven || {};
      inputs = `<div class="lbl" style="margin:14px 2px 6px">Khung thử theo phần cắt</div>` + bd.groups.map(g => `<div class="cutbox"><b>${esc(g.label)}</b>${cutLine(g)}<div class="tri"><span><small>Nhiệt khoang</small>${g.cab ? g.cab[0] + '–' + g.cab[1] + '°C' : '—'}</span><span><small>Giờ xông thử</small>${g.time ? Data.fmtMin(g.time[0]) + '–' + Data.fmtMin(g.time[1]) : 'Chờ xác lập bằng mẻ thử'}</span></div></div>`).join('') +
        `<div class="fgrid" style="margin-top:12px"><div class="field"><label>Nhiệt khoang đo ngang vỉ *</label><div class="unit-wrap"><input class="input num" inputmode="decimal" value="${ov.cab != null ? num(ov.cab, 0) : ''}" data-in="fval" data-f="oven" data-p="cab" ${isCur ? '' : 'disabled'}><span class="u">°C</span></div></div><div class="field"><label>Dăm sồi lượt này</label><div class="unit-wrap"><input class="input num" inputmode="decimal" value="${ov.chips != null ? num(ov.chips, 0) : ''}" data-in="fval" data-f="oven" data-p="chips" ${isCur ? '' : 'disabled'}><span class="u">g</span></div></div><div class="field"><label>Số lượt lò</label><input class="input num" inputmode="numeric" value="${ov.runs != null ? num(ov.runs, 0) : ''}" placeholder="1" data-in="fval" data-f="oven" data-p="runs" ${isCur ? '' : 'disabled'}></div></div>`;
    }
    if (st.input === 'probes') {
      const inAt = f.oven && f.oven.inAt;
      inputs = (b.hold && b.hold.type === 'cook' ? `<div class="alert bad" style="margin:12px 0 0">${icon('alert')}<div class="grow"><b>Mẻ đang bị giữ</b><span class="small">${esc(b.hold.reason)}</span></div></div>` : '') + bd.groups.map(g => {
        const remind = inAt && g.time ? Data.addMinutes(inAt, g.time[0]) : null;
        return `<div class="cutbox"><b>${esc(g.label)}</b>${cutLine(g)}
          <div class="tri"><span><small>Nhiệt khoang</small>${g.cab ? g.cab[0] + '–' + g.cab[1] + '°C' : '—'}</span><span class="safe"><small>Ngưỡng an toàn</small>≥ ${g.coreTemp}°C${g.restMin ? ' + nghỉ ' + g.restMin + ' phút' : ''}</span><span><small>Mục tiêu kết cấu</small>${esc(g.texture || '—')}</span></div>
          ${remind ? `<div class="xs muted" style="margin-top:6px">${icon('clock', 'i')} Nhắc đo từ ${esc(App.hmDay(remind))} — chỉ là nhắc, chín hay chưa do nhiệt tâm quyết định.</div>` : g.timeUnknown ? `<div class="xs" style="margin-top:6px;color:var(--warn)">Giờ xông chờ xác lập bằng mẻ thử — đo nhiều vị trí, ghi giờ đạt nhiệt.</div>` : ''}
          ${g.probes.map((pt, i2) => { const k = g.key + '|' + i2; const t = f.probe[k]; const bad = t != null && t < g.coreTemp; return `<div class="row fval"><div class="grow"><span>${esc(pt)}</span><div class="small" data-hint style="${bad ? 'color:var(--bad)' : ''}">${t == null ? 'Bắt buộc' : bad ? 'Chưa đạt — nấu tiếp, đo lại' : 'Đạt'}</div></div><div class="unit-wrap" style="width:7.5em"><input class="input num ${bad ? 'err' : ''}" style="text-align:right" inputmode="decimal" value="${t != null ? num(t, 1) : ''}" placeholder="°C" data-in="fval" data-f="probe" data-p="${esc(k)}" data-min="${g.coreTemp}" ${isCur ? '' : 'disabled'} aria-label="${esc(g.label + ' · ' + pt)}"><span class="u">°C</span></div></div>`; }).join('')}
          ${g.restMin ? `<div class="row fval"><div class="grow"><span>Thời gian nghỉ sau khi đạt nhiệt</span><div class="small muted">Tối thiểu ${g.restMin} phút</div></div><div class="unit-wrap" style="width:7.5em"><input class="input num" style="text-align:right" inputmode="numeric" value="${f.rest[g.key] != null ? num(f.rest[g.key], 0) : ''}" placeholder="phút" data-in="fval" data-f="rest" data-p="${esc(g.key)}" ${isCur ? '' : 'disabled'} aria-label="Thời gian nghỉ ${esc(g.label)}"><span class="u">ph</span></div></div>` : ''}</div>`; }).join('');
    }
    if (st.input === 'cool') {
      const c = f.cool || {}; const cc = Data.coolCheck(f); const v = (k) => c[k] ? esc(c[k]) : '';
      inputs = `<div class="fgrid" style="margin-top:12px">${[['t57', 'Lúc tâm còn 57°C (bắt đầu tính)'], ['t21', 'Lúc xuống 21°C (≤ 2 giờ)'], ['t5', 'Lúc xuống ≤ 5°C (≤ 6 giờ tổng)']].map(([k, l]) => `<div class="field"><label>${l}</label><input type="datetime-local" class="input" value="${v(k)}" data-ch="fvalt" data-f="cool" data-p="${k}" ${isCur ? '' : 'disabled'}></div>`).join('')}</div>
        <div class="hint" style="margin-top:8px" data-coolres>${cc.missing ? 'Ghi đủ 3 mốc.' : cc.order ? 'Các mốc phải theo thứ tự thời gian.' : cc.ok ? `✓ Trong giới hạn: 57→21°C ${Data.fmtMin(cc.a)}, 57→5°C ${Data.fmtMin(cc.z)}.` : `<b style="color:var(--bad)">Vượt giới hạn: ${esc(cc.over)}. Xác nhận bước này sẽ giữ mẻ để QC xử lý.</b>`}</div>`;
    }
    if (key === 'pack' && b.hold) inputs = `<div class="alert bad" style="margin:12px 0 0">${icon('alert')}<div class="grow"><b>Mẻ đang bị giữ — QC không duyệt xuất được</b><span class="small">${esc(b.hold.reason)}</span></div>${isCur ? `<button class="btn sm" data-act="qcReject">QC: không xuất</button>` : ''}</div>`;

    if (key === 'marinate' || key === 'oven') {
      const at = f.marinateAt;
      inputs += `<div class="lbl" style="margin:14px 2px 6px">Thời gian ướp từng món</div><div class="sum">` + bd.groups.filter(g => g.recipe).map(g => { const ready = at ? Data.addMinutes(at, g.marinateMin || 0) : null; const left = at ? (g.marinateMin || 0) - Data.minutesSince(at) : null; return `<div><span>${esc(g.label)} <span class="small muted">(${esc(g.recipe.marinate || Data.fmtMin(g.marinateMin))})</span></span><span class="bold">${at ? (left > 0 ? 'nướng được lúc ' + ready.slice(11) + ' · còn ' + Data.fmtMin(left) : '<span style="color:var(--ok)">đủ giờ ướp ✓</span>') : 'tối thiểu ' + Data.fmtMin(g.marinateMin || 0)}</span></div>`; }).join('') + `</div>${at ? `<div class="hint" style="margin-top:6px">Bắt đầu ướp lúc ${esc(when(at))}</div>` : ''}`;
    }
    const done = isDone ? n : key === 'check' ? st.checks.filter((_, i) => ch[i]).length + Data.batchRoster(b).filter(r => ch['r:' + r.key]).length : Object.keys(ch).filter(i => ch[i] && Number(i) < n).length;
    const canUndo = isDone && idx === cur - 1;
    const whoLabel = key === 'pack' ? 'Tên QC (người duyệt độc lập)' : 'Người thực hiện';
    const whoVal = key === 'pack' ? '' : (App.who() || '');
    const byInfo = isDone && f.by && f.by[key] ? ' · ' + esc(f.by[key].name) : '';
    const foot = isCur ? `<div class="field" style="margin-top:14px"><label for="fBy">${whoLabel} *</label><input id="fBy" class="input" value="${esc(whoVal)}" autocomplete="name" placeholder="${key === 'pack' ? 'Khác người đo chín và làm nguội' : 'Tên người làm bước này'}"></div><div class="stepfoot"><div class="grow"><div class="bold" data-fcount>${done}/${n} mục đã đánh dấu</div><div class="small muted" data-fwhy>${done < n ? 'Đánh dấu đủ các mục để mở nút xác nhận.' : 'Kiểm tra lại rồi bấm xác nhận.'}</div></div><button class="btn ${idx === FL.length - 1 ? 'ok' : 'pri'} lg" data-act="fConfirm" data-k="${key}" ${done < n ? 'disabled' : ''}>${icon('check')}${idx === FL.length - 1 ? 'Xong đóng gói — hoàn thành mẻ' : key === 'check' ? 'Xác nhận đủ mẻ' : 'Xác nhận xong bước ' + (idx + 1)}</button></div>`
      : isDone ? `<div class="stepfoot"><div class="grow" style="color:var(--ok)"><b>✓ Đã xong lúc ${esc(when(f.done[key]))}${byInfo}</b></div>${canUndo && b.status !== 'cancelled' ? `<button class="btn" data-act="fUndo">${icon('undo')}Mở lại bước này</button>` : ''}</div>` : `<div class="stepfoot"><span class="muted">${icon('clock', 'i')} Bước này mở sau khi xong bước ${idx}.</span></div>`;
    return `<div class="card stepcard ${isCur ? 'cur' : ''}" id="stepcard" data-n="${n}"><div class="eyebrow">Bước ${idx + 1}/${FL.length}${isCur ? ' · đang làm' : isDone ? ' · đã xong' : ''}</div><h2 style="font-size:24px;margin:2px 0 6px">${esc(st.title)}</h2><p class="muted" style="margin:0 0 12px">${esc(st.why)}</p>
      ${st.notes.length ? `<div class="notes">${st.notes.map(x => `<div>${icon('info', 'i')}<span>${esc(x)}</span></div>`).join('')}</div>` : ''}
      <div class="stack" style="gap:8px;margin-top:12px">${items}</div>${inputs}${foot}</div>`;
  }
  screens.batch = function (r) {
    const b = Data.batch(r.id); if (!b || b.deleted) return App.top('Không tìm thấy mẻ', '', '#/batches');
    const bd = Data.breakdown(b); const cur = Data.flowIndex(b);
    if (bv.forId !== b.id) { bv.forId = b.id; bv.view = null; }
    const viewKey = bv.view && (b.flow.done[bv.view] || FL.findIndex(s => s.key === bv.view) === cur) ? bv.view : (FL[Math.min(cur, FL.length - 1)].key);
    const acts = [];
    if (b.status === 'cancelled') acts.push(`<button class="btn pri" data-act="bSt" data-v="planned">${icon('undo')}Lên lịch lại</button>`);
    if (b.status !== 'done' && b.status !== 'cancelled') acts.push(`<button class="btn" data-act="bEdit">${icon('cal')}${Data.flowIndex(b) === 0 ? 'Dời ca / sửa' : 'Sửa ghi chú'}</button>`);
    if (b.status !== 'done' && b.status !== 'cancelled' && !Data.locked(b)) acts.push(`<button class="btn" data-act="bAddOrders">${icon('plus')}Thêm đơn</button>`);
    if (['planned', 'doing'].includes(b.status)) acts.push(`<button class="btn danger" data-act="bSt" data-v="cancelled">${icon('x')}Huỷ mẻ</button>`);
    acts.push(`<button class="btn danger" data-act="bDel">${icon('trash')}Xoá</button>`);
    const editable = ['planned', 'doing'].includes(b.status) && !Data.locked(b);
    const groups = bd.groups;
    const totalSpice = bd.ingredients.reduce((a, i) => a + i.need, 0);
    const stepList = FL.map((s, i) => { const d = b.flow.done[s.key]; const isC = i === cur && b.status !== 'cancelled'; const open = d || isC; return `<button class="sli ${d ? 'done' : isC ? 'cur' : 'lock'} ${s.key === viewKey ? 'sel' : ''}" ${open ? `data-act="fView" data-k="${s.key}"` : 'aria-disabled="true"'}><span class="c">${d ? icon('check') : isC ? i + 1 : icon('lock')}</span><span class="grow"><b>${i + 1}. ${esc(s.title)}</b><span class="small muted">${d ? 'Xong ' + esc(when(d)) : isC ? 'Đang làm' : 'Chưa mở'}</span></span></button>`; }).join('');
    return App.top(b.name, `${bpill(b)} <span class="muted">· bắt đầu ${esc(App.hmDay(b.startAt))} · ${Data.batchReady(b) ? 'xong ~' + esc(App.hmDay(Data.batchReady(b))) : 'giờ xong chờ xác lập'}${b.note ? ' · ' + esc(b.note) : ''}</span>`, '#/batches', '', esc(Data.slotDef(b.slot) ? Data.slotDef(b.slot).name + ' · ' + Data.slotDef(b.slot).time : 'Mẻ') + ' · <span class="nowrap">' + esc(b.code) + '</span>') +
      `<div class="acts" style="margin-bottom:16px">${acts.join('')}</div>
      <div class="card" style="margin-bottom:16px;padding:14px 18px"><div class="row between wrap"><b>${b.status === 'done' ? '✓ Mẻ đã hoàn thành' : b.status === 'cancelled' ? 'Mẻ đã huỷ' : `Bước ${cur + 1}/${FL.length}: ${esc(FL[cur].title)}`}</b><span class="small muted">${Object.keys(b.flow.done).length}/${FL.length} bước</span></div><div class="prog big" style="margin-top:10px">${FL.map(s => `<i class="${b.flow.done[s.key] ? 'on' : ''}"></i>`).join('')}</div></div>
      ${bd.missing.length ? `<div class="alert bad" style="margin-bottom:14px">${icon('alert')}<div class="grow"><b>Chưa có công thức — chưa rã được nguyên liệu cho:</b>${bd.missing.map(p => `<div class="row wrap" style="margin-top:8px"><span>${esc(p.name)}</span><button class="btn sm" data-act="recipeFor" data-id="${p.id}">${icon('plus')}Tạo công thức</button></div>`).join('')}</div></div>` : ''}
      <div class="split"><div class="stack">
        ${b.status === 'cancelled' ? `<div class="alert warn">${icon('info')}<div class="grow">Mẻ đã huỷ. Bấm "Lên lịch lại" để tiếp tục.</div></div>` : bd.lines.length ? stepCard(b, bd, viewKey) : `<div class="card">${App.empty('Mẻ chưa có món. Thêm đơn vào mẻ để bắt đầu quy trình.', 'flame', '<button class="btn pri" style="margin-top:12px" data-act="bAddOrders">Thêm đơn</button>')}</div>`}
        <div class="card pad0"><div style="padding:16px 18px 6px" class="row between wrap"><h3 style="margin:0">${icon('scale', 'i')} Rã nguyên liệu cả mẻ</h3><div class="seg"><button class="${bv.mode === 'total' ? 'on' : ''}" data-act="bvMode" data-v="total">Tổng hợp</button><button class="${bv.mode === 'dish' ? 'on' : ''}" data-act="bvMode" data-v="dish">Theo món</button></div></div>
          ${!bd.ingredients.length ? `<div style="padding:0 18px 18px">${App.empty(groups.length ? 'Các món trong mẻ chưa có công thức.' : 'Chưa có món.', 'scale')}</div>` :
          bv.mode === 'total' ? `<div class="tw"><table class="t"><thead><tr><th>Nguyên liệu</th><th class="r">Tổng cần</th><th class="hide-m">Dùng cho</th></tr></thead><tbody>${bd.ingredients.map(i => `<tr class="ingrow"><td>${esc(i.name)}</td><td class="r bold">${num(i.need, 1)} ${esc(i.unit)}</td><td class="hide-m small muted">${i.from.map(x => esc(x.product) + ' ' + num(x.need, 1)).join(' · ')}</td></tr>`).join('')}</tbody><tfoot><tr><td>Tổng gia vị</td><td class="r">${num(totalSpice, 1)}</td><td class="hide-m small muted">${bd.spiceCost ? 'ước ' + money(bd.spiceCost) : ''}</td></tr></tfoot></table></div>`
          : groups.filter(g => g.recipe).map(g => `<div style="padding:4px 18px 14px"><div class="row" style="margin:8px 0">${App.pic(g.recipe, g.product)}<div class="grow"><b>${esc(g.label)}</b><div class="small muted">“${esc(Data.rDisplay(g.recipe))}” · ${num(g.raw)} kg sống → ${num(g.prepped)} kg sơ chế${g.prepActual ? ' (cân thực)' : ''}</div></div><a class="btn sm" href="#/recipe/${g.recipe.id}">Công thức</a></div><div class="tw"><table class="t"><tbody>${g.spices.map(s => `<tr><td>${esc(s.name)}</td><td class="r small muted">${num(s.perKg, 2)} ${esc(s.unit)}/kg</td><td class="r bold">${num(s.need, 1)} ${esc(s.unit)}</td></tr>`).join('')}</tbody></table></div></div>`).join('')}
          ${bd.ingredients.length ? `<div class="hint" style="padding:0 18px 16px">${groups.some(g => g.prepActual) ? 'Đã tính theo kg sơ chế cân thực ở bước 2.' : 'Đang tính theo kg sơ chế dự kiến. Sau bước 2 (cân thực) app tự tính lại.'}</div>` : ''}
        </div>
        <div class="card pad0"><div style="padding:16px 18px 6px"><h3 style="margin:0">Đơn trong mẻ</h3></div>
          ${bd.lines.map(l => { const p = Data.product(l.productId); return `<div class="li">${App.pic(Data.lineRecipe(l, b), p)}<div class="grow"><div class="row wrap" style="gap:8px"><span class="t">${esc(l.name)}</span><span class="pill p-gold">${esc(Data.rLabel(Data.lineRecipe(l, b)))}</span>${ownerPill(l.owner)}</div><div class="s">${l.extra ? 'Làm thêm bán sẵn' : `<a href="#/order/${l.orderId}">${esc(l.customerName)}</a>`} · ${l.owner === 'CUSTOMER' ? 'khách mang ' + num(l.gram / 1000) + ' kg' : num(l.gram / 1000) + ' kg thành phẩm'}${l.note ? ' · “' + esc(l.note) + '”' : ''}</div></div>${editable ? `<button class="icon-btn" data-act="${l.extra ? 'bRmExtra' : 'bRmLine'}" data-o="${l.orderId || ''}" data-l="${l.id}" aria-label="Gỡ ${esc(l.name)} khỏi mẻ">${icon('x')}</button>` : ''}</div>`; }).join('') || `<div style="padding:0 18px 18px">${App.empty('Chưa có đơn nào.', 'doc')}</div>`}
          ${editable ? `<div class="row wrap" style="padding:12px 18px 16px;gap:8px"><button class="btn sm" data-act="bAddOrders">${icon('plus')}Thêm đơn chờ</button><button class="btn sm" data-act="bAddExtra">${icon('plus')}Làm thêm bán sẵn</button></div>` : (Data.locked(b) && b.status !== 'done' ? '<div class="hint" style="padding:10px 18px 16px">Đã qua bước sơ chế nên không thêm, gỡ món nữa.</div>' : '')}
        </div>
      </div><div class="stack">
        <div class="card"><h3>Quy trình 8 bước</h3><div class="slist">${stepList}</div><a class="btn sm ghost" href="#/kitchen" data-act="openFlowGuide" style="margin-top:8px">Đọc hướng dẫn đầy đủ</a></div>
        <div class="card"><h3>${icon('meat', 'i')} Chuẩn bị thịt cá</h3>${groups.length ? `<div class="stack" style="gap:12px">${groups.map(g => `<div><div class="row">${App.pic(g.recipe, g.product)}<div class="grow"><b>${esc(g.label)}</b><div class="small muted">${g.recipe ? 'Ra khoảng ' + num(g.finished) + ' kg thành phẩm' : 'Chưa có công thức'}</div></div><b class="num">${num(g.raw)} kg</b></div>
            <div class="row wrap small" style="margin-top:6px;gap:6px">${g.rawMine ? `<span class="pill p-ember">Của mình: ${num(g.rawMine)} kg sống</span>` : ''}${g.rawCust ? `<span class="pill p-cust">Của khách: ${num(g.rawCust)} kg</span>` : ''}</div></div>`).join('')}<div class="sum"><div class="big"><span>Tổng thịt cá sống</span><span>${num(bd.totalRaw)} kg</span></div></div></div>` : App.empty('Chưa có món.', 'meat')}</div>
        <div class="card"><h3>Lịch sử mẻ</h3><div class="sum">${b.history.slice().reverse().map(h => `<div><span>${esc(h.text)}</span><span class="small muted">${esc(when(h.at))}</span></div>`).join('')}</div></div>
      </div></div>`;
  };
  const curB = () => Data.batch(App.cur.id);
  ACT.bvMode = (el) => { bv.mode = el.dataset.v; App.refresh(); };
  ACT.fView = (el) => { bv.view = el.dataset.k; App.refresh(); const c = document.getElementById('stepcard'); if (c && window.innerWidth < 861) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  ACT.openFlowGuide = () => { App.st.kitchen.tab = 'flow'; };
  function stepFoot() {
    const card = document.getElementById('stepcard'); if (!card) return;
    const n = Number(card.dataset.n); const d = card.querySelectorAll('input[data-ch="fcheck"]:checked').length;
    const c = card.querySelector('[data-fcount]'); if (c) c.textContent = `${d}/${n} mục đã đánh dấu`;
    const w = card.querySelector('[data-fwhy]'); if (w) w.textContent = d < n ? 'Đánh dấu đủ các mục để mở nút xác nhận.' : 'Kiểm tra lại rồi bấm xác nhận.';
    const btn = card.querySelector('[data-act="fConfirm"]'); if (btn) btn.disabled = d < n;
  }
  CHG.fcheck = (el) => { try { Actions.setCheck(curB().id, el.dataset.k, /^\d+$/.test(el.dataset.i) ? Number(el.dataset.i) : el.dataset.i, el.checked); el.closest('.check').classList.toggle('ticked', el.checked); stepFoot(); } catch (e) { el.checked = !el.checked; err(e.message); } };
  INP.fval = (el) => {
    const r = Data.parseNum(el.value); const okv = !el.value || (r.ok && r.value > 0); el.classList.toggle('err', !okv);
    if (!okv) return;
    try { Actions.setStepValue(curB().id, el.dataset.f, el.dataset.p, el.value ? r.value : ''); } catch (e) { return err(e.message); }
    if (el.dataset.f === 'probe') {
      const min = Number(el.dataset.min); const t = el.value ? r.value : null; const good = t != null && t >= min; el.classList.toggle('err', t != null && !good);
      const hint = el.closest('.fval').querySelector('[data-hint]'); if (hint) { hint.textContent = t == null ? 'Bắt buộc' : good ? 'Đạt' : 'Chưa đạt — nấu tiếp, đo lại'; hint.style.color = t != null && !good ? 'var(--bad)' : ''; }
    }
    if (el.dataset.f === 'core') {
      const g = Data.breakdown(curB()).groups.find(x => x.key === el.dataset.p); const min = (g && g.coreTemp) || 63;
      const hint = el.closest('.fval').querySelector('.small'); const t = el.value ? r.value : null; const good = t != null && t >= min;
      el.classList.toggle('err', t != null && !good);
      if (hint) { hint.textContent = 'Cần ≥ ' + min + '°C' + (t != null ? (good ? ' · đạt' : ' · chưa đạt, nướng tiếp') : ''); hint.style.color = t != null && !good ? 'var(--bad)' : ''; }
    }
  };
  CHG.fvalc = () => { };
  CHG.fvalt = (el) => { try { Actions.setStepValue(curB().id, el.dataset.f, el.dataset.p, el.value); if (['level', 'cool'].includes(el.dataset.f)) App.refresh(); } catch (e) { err(e.message); } };
  ACT.qcReject = async () => { const by = (document.getElementById('fBy') || {}).value || ''; if (!by.trim()) return err('Nhập tên QC trước.'); if (!(await confirm({ title: 'QC không duyệt xuất mẻ này?', message: 'Mẻ bị huỷ, các món quay về "Chờ xếp mẻ" để làm lại.', ok: 'Không xuất', danger: true }))) return; run(null, () => { Actions.qcReject(curB().id, by, curB().hold && curB().hold.reason); App.refresh(); }, 'QC đã không duyệt — mẻ bị huỷ'); };
  ACT.fConfirm = async (btn) => {
    const b = curB(); const key = btn.dataset.k; const idx = FL.findIndex(s => s.key === key);
    const byEl = document.getElementById('fBy'); const by = byEl ? byEl.value.trim() : '';
    if (!by) { if (byEl) UI.fieldErr(byEl, 'Nhập tên người thực hiện.'); return err(key === 'pack' ? 'Nhập tên QC.' : 'Nhập tên người thực hiện bước này.'); }
    if (key !== 'pack') App.who(by);
    const doIt = (force) => { Actions.confirmStep(b.id, key, { force, by }); bv.view = null; App.refresh(); const next = FL[idx + 1]; toast(next ? `Xong bước ${idx + 1}. Tiếp: ${next.title}` : 'Mẻ đã hoàn thành — các đơn chờ giao'); const c = document.getElementById('stepcard'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    try { doIt(false); }
    catch (e) {
      if (/^EARLY:/.test(e.message)) { if (await confirm({ title: 'Chưa đủ giờ ướp', message: e.message.slice(6) + '. Vẫn chuyển sang chuẩn bị lò?', ok: 'Vẫn tiếp tục', cancel: 'Chờ thêm' })) { try { doIt(true); } catch (e2) { err(e2.message); } } }
      else { err(e.message); if (/^GIỮ MẺ/.test(e.message)) App.refresh(); }
    }
  };
  ACT.fUndo = async () => { if (!(await confirm({ title: 'Mở lại bước này?', message: 'Bước này và các bước sau sẽ phải xác nhận lại.', ok: 'Mở lại' }))) return; run(null, () => { Actions.undoStep(curB().id); bv.view = null; App.refresh(); }, 'Đã mở lại bước'); };
  ACT.bSt = async (el) => {
    const v = el.dataset.v; const b = curB();
    if (v === 'cancelled' && !(await confirm({ title: 'Huỷ mẻ?', message: 'Các đơn trong mẻ quay về "Chờ xếp mẻ".', ok: 'Huỷ mẻ', danger: true }))) return;
    run(el, () => { Actions.setBatchStatus(b.id, v); App.refresh(); }, { planned: 'Đã lên lịch lại', cancelled: 'Đã huỷ mẻ' }[v]);
  };
  ACT.bEdit = () => App.batchForm(curB());
  ACT.bDel = async () => {
    const b = curB(); if (!(await confirm({ title: 'Xoá mẻ "' + b.name + '"?', message: 'Các đơn trong mẻ quay về "Chờ xếp mẻ".', ok: 'Xoá', danger: true }))) return;
    Actions.deleteBatch(b.id); App.go('#/batches');
    toast('Đã xoá mẻ', { action: 'Hoàn tác', onAction: () => { Actions.deleteBatch(b.id, true); App.refresh(); } });
  };
  ACT.bRmLine = (el) => run(null, () => { Actions.assignLine(el.dataset.o, el.dataset.l, null); App.refresh(); }, 'Đã gỡ món khỏi mẻ');
  ACT.bRmExtra = (el) => run(null, () => { const b = curB(); Actions.saveBatch({ id: b.id, name: b.customName ? b.name : '', day: b.day, slot: b.slot, note: b.note, extras: b.extras.filter(x => x.id !== el.dataset.l) }); App.refresh(); }, 'Đã bỏ món làm thêm');
  ACT.bAddOrders = () => {
    const un = Data.unassignedLines(); const b = curB();
    const ctx = sheet({ title: 'Thêm đơn vào ' + b.name, id: 'addorders', guard: false, body: un.length ? `<div class="stack" style="gap:8px">${un.map(l => `<label class="check"><input type="checkbox" name="ao" value="${l.orderId}|${l.id}">${dish(Data.product(l.productId))}<span class="grow"><b>${esc(l.name)}</b> · ${esc(Data.rLabel(Data.lineRecipe(l)))} · ${num(l.gram / 1000)} kg ${l.owner === 'CUSTOMER' ? '<span class="pill p-cust">Của khách</span>' : ''}<br><span class="small muted">${esc(l.customerName)} · giao ${esc(when(l.dueAt))}</span></span></label>`).join('')}</div>` : App.empty('Không có món nào đang chờ xếp mẻ.', 'checkc'), foot: un.length ? `<button class="btn pri" data-act="aoSave">Thêm vào mẻ</button>` : '' });
    App.st.ao = ctx;
  };
  ACT.aoSave = (btn) => run(btn, () => { const ctx = App.st.ao; const sel = [...ctx.el.querySelectorAll('input[name=ao]:checked')]; if (!sel.length) throw new Error('Chọn ít nhất một món.'); sel.forEach(c => { const [o, l] = c.value.split('|'); Actions.assignLine(o, l, curB().id); }); ctx.close(true); App.refresh(); return sel.length; }, (n) => 'Đã thêm ' + n + ' món vào mẻ');
  ACT.bAddExtra = () => {
    const prods = D().products.filter(p => !p.archived && Data.needsBatch(p));
    const ctx = sheet({ title: 'Làm thêm bán sẵn', id: 'extra', body: `<div class="field"><label for="exP">Món</label><select id="exP" class="input" data-ch="exP">${prods.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div><div class="field"><label for="exR">Vị / mã công thức</label><select id="exR" class="input">${App.recipeOptions(prods[0].kind, prods[0].recipeId)}</select></div><div class="field"><label for="exKg">Kg thành phẩm muốn có</label><div class="unit-wrap"><input id="exKg" class="input big" inputmode="decimal" placeholder="2" autofocus><span class="u">kg</span></div></div>`, foot: `<button class="btn pri" data-act="exSave">Thêm</button>` });
    App.st.ex = ctx;
  };
  CHG.exP = (el) => { const p = Data.product(el.value); App.st.ex.el.querySelector('#exR').innerHTML = App.recipeOptions(p.kind, p.recipeId); };
  ACT.exSave = (btn) => run(btn, () => { const ctx = App.st.ex; const inp = ctx.el.querySelector('#exKg'); const r = Data.parseNum(inp.value); if (!r.ok || !(r.value > 0)) { UI.fieldErr(inp, r.ok ? 'Nhập số kg.' : r.error); throw new Error('Kiểm tra số kg.'); } const b = curB(); Actions.saveBatch({ id: b.id, name: b.customName ? b.name : '', day: b.day, slot: b.slot, note: b.note, extras: [...(b.extras || []), { productId: ctx.el.querySelector('#exP').value, recipeId: ctx.el.querySelector('#exR').value || null, gram: Math.round(r.value * 1000) }] }); ctx.close(true); App.refresh(); }, 'Đã thêm món làm thêm');

  /* ================= Lịch ================= */
  const cs = App.st.cal = App.st.cal || {};
  screens.calendar = function () {
    const t = Data.today(); cs.month = cs.month || t.slice(0, 7); cs.sel = cs.sel || t;
    const [y, m] = cs.month.split('-').map(Number);
    const first = cs.month + '-01'; const startDow = (UI.dow(first) + 6) % 7; // T2 đầu tuần
    const gridStart = Data.addDays(first, -startDow);
    const days = Array.from({ length: 42 }, (_, i) => Data.addDays(gridStart, i));
    const ev = Data.events(days[0], days[41]);
    const selEv = ev.filter(e => e.day === cs.sel);
    const agenda = Data.events(t, Data.addDays(t, 13));
    const monthName = `Tháng ${m}/${y}`;
    return App.top('Lịch', 'Mẻ, giờ giao và giờ nhận nguyên liệu của khách', '', `<button class="btn pri" data-act="calNewBatch">${icon('flame')}Xem mẻ ngày ${cs.sel.slice(8)}/${cs.sel.slice(5, 7)}</button>`) +
      `<div class="stack"><div class="card"><div class="calhead"><button class="icon-btn" data-act="calNav" data-d="-1" aria-label="Tháng trước">${icon('left')}</button><h2 class="grow" style="text-align:center">${monthName}</h2><button class="icon-btn" data-act="calNav" data-d="1" aria-label="Tháng sau">${icon('right')}</button><button class="btn sm" data-act="calToday">Hôm nay</button></div>
        <div class="month" role="grid">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => `<div class="dow">${d}</div>`).join('')}
        ${days.map(d => { const e = ev.filter(x => x.day === d); const out = d.slice(0, 7) !== cs.month; return `<button class="day ${out ? 'out' : ''} ${d === t ? 'today' : ''} ${d === cs.sel ? 'sel' : ''}" data-act="calSel" data-d="${d}" aria-label="Ngày ${Number(d.slice(8))}, ${e.length} việc"><span class="dn">${Number(d.slice(8))}</span>${e.slice(0, 3).map(x => `<span class="ev ${x.type} ${x.done ? 'done' : ''}" title="${esc(x.title)}">${x.time} ${esc(x.type === 'batch' ? x.title : x.title.replace(/^Nhận nguyên liệu /, 'Nhận ').replace(/^Giao /, ''))}</span>`).join('')}${e.length > 3 ? `<span class="xs faint">+${e.length - 3} việc</span>` : ''}<span class="dots">${['batch', 'due', 'receive'].filter(ty => e.some(x => x.type === ty)).map(ty => `<i style="background:${{ batch: 'var(--ember2)', due: 'var(--info)', receive: 'var(--gold)' }[ty]}"></i>`).join('')}</span></button>`; }).join('')}</div>
        <div class="legend" style="margin-top:14px"><span><i style="background:var(--ember2)"></i>Mẻ</span><span><i style="background:var(--info)"></i>Giao hàng</span><span><i style="background:var(--gold)"></i>Nhận nguyên liệu khách</span></div></div>
      <div class="grid g2" style="align-items:start"><div class="card"><div class="row between"><h3 style="margin:0">${esc(dayWords(cs.sel))}${['Hôm nay', 'Ngày mai', 'Ngày kia', 'Hôm qua'].includes(dayWords(cs.sel)) ? ' · ' + cs.sel.slice(8) + '/' + cs.sel.slice(5, 7) : ''}</h3><span class="muted small">${selEv.length} việc</span></div>
        ${selEv.length ? `<div class="tl" style="margin-top:6px">${selEv.map(App.evRow).join('')}</div>` : App.empty('Ngày này trống.', 'cal')}
        <div class="acts" style="margin-top:12px"><button class="btn sm" data-act="calNewBatch">${icon('flame')}Lên mẻ</button><button class="btn sm" data-act="calNewOrder">${icon('doc')}Đơn giao ngày này</button></div></div>
        <div class="card"><h3>14 ngày tới</h3>${agenda.length ? agenda.map(e => `<div class="agrow" data-go="${e.type === 'batch' ? '#/batch/' : '#/order/'}${e.id}"><span class="ad">${esc(dayWords(e.day))}</span><span class="at">${e.time}</span><span class="ev ${e.type} ${e.done ? 'done' : ''}" style="font-size:13px">${esc(e.title)}</span></div>`).join('') : App.empty('Chưa có lịch.', 'cal')}</div></div></div>`;
  };
  ACT.calNav = (el) => { const [y, m] = cs.month.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + Number(el.dataset.d), 1)); cs.month = d.toISOString().slice(0, 7); App.refresh(); };
  ACT.calToday = () => { cs.month = Data.today().slice(0, 7); cs.sel = Data.today(); App.refresh(); };
  ACT.calSel = (el) => { cs.sel = el.dataset.d; if (el.dataset.d.slice(0, 7) !== cs.month) cs.month = el.dataset.d.slice(0, 7); App.refresh(); };
  ACT.calNewBatch = () => { bs.day = cs.sel || Data.today(); App.go('#/batches'); };
  ACT.calNewOrder = () => { App.st.prefill = { dueDate: cs.sel, dueTime: '17:00' }; App.go('#/order-new'); };

  /* ================= Công thức & danh mục ================= */
  const ks = App.st.kitchen = { tab: 'recipes', q: '' };
  const cc = App.st.calc = { recipeId: 'r_sm01', kgText: '1', basis: 'prepped', level: 100, base: 'N' };
  screens.kitchen = function () {
    const T = [['recipes', 'Menu ' + Data.menuRecipes().length + ' vị'], ['calc', 'Tính gia vị'], ['sauce', 'Sốt chấm'], ['guide', 'Ướp nguyên phần'], ['cuts', 'Hồ sơ phần cắt'], ['price', 'Bảng giá'], ['fee', 'Phí gia công'], ['flow', 'Quy trình'], ['ingredients', 'Gia vị'], ['products', 'Nguyên liệu chính'], ['customers', 'Khách hàng'], ['data', 'Dữ liệu']];
    const body = { sauce: () => App.sauceTab(), fee: () => App.feeTab(), price: priceTab, guide: guideTab, cuts: cutsTab, calc: calcTab, flow: flowTab, recipes: recipesTab, ingredients: ingTab, products: prodTab, customers: custTab, data: dataTab }[ks.tab]();
    return App.top('Menu & công thức', 'Bốn vị xông khói hương rừng theo bản tổng hợp 27/12/2026. Chọn vị theo mã, app tự rã gia vị theo nền của phần cắt.', '', '', 'HƯƠNG RỪNG · KHÓI SỒI') +
      `<div class="seg" style="margin-bottom:16px" role="tablist">${T.map(([k, n]) => `<button role="tab" aria-selected="${ks.tab === k}" class="${ks.tab === k ? 'on' : ''}" data-act="kTab" data-k="${k}">${n}</button>`).join('')}</div>${body}`;
  };
  ACT.kTab = (el) => { ks.tab = el.dataset.k; App.refresh(); };
  /* ---------- Bảng giá & gia công (nghìn đồng) ---------- */
  const pc = App.st.price = { pid: 'm_bachi', Q: '35', loss: '', T: '', P: '', G: '', sell: '', fee: '', f: '', d: '', m: '', A: '', adv: false };
  const k1 = (x, d = 1) => num(Math.round(x * Math.pow(10, d)) / Math.pow(10, d), d);
  function priceTab() {
    const rows = Data.PRICE_ROWS; const fill = (r) => { const Y = 1 - r.loss / 100; const T = (r.T[0] + r.T[1]) / 2; return Data.costCalc({ Q: 35, Y, T, P: r.P, G: r.G, sell: r.sell, fee: r.fee }); };
    const hr = (a) => a[0] === a[1] ? num(a[0], 1) : num(a[0], 1) + '–' + num(a[1], 1);
    const cards = rows.map(r => { const c = fill(r); const p = Data.product(r.pid); const cur = p && (p.price !== r.sell * 1000 || p.fee !== r.fee * 1000);
      return `<div class="card cutcard"><div class="row between wrap" style="gap:8px"><div><b>${esc(r.name)}</b><div class="xs muted">Mua ${r.P}/kg NL · hao ${r.loss}% · ướp ${hr(r.mar)} giờ · máy ${hr(r.T)} giờ/mẻ · gia vị ${r.G}/kg NL${(() => { const k = Data.spiceK(r.pid); return k != null ? ` · <span title="Chi phí gia vị theo công thức 27/12 và giá gia vị hiện tại">theo công thức mới ≈ ${num(k, 1)}</span>` : ''; })()}</div></div>${r.est ? '<span class="pill p-info">Suy từ thị trường</span>' : r.assumed ? '<span class="pill p-warn">Giá mua giả định</span>' : '<span class="pill p-muted">Giá mua chủ bếp</span>'}</div>${r.note ? `<div class="xs muted" style="margin-top:4px">${esc(r.note)}</div>` : ''}
        <div class="tri"><span><small>Vốn / kg TP</small>${k1(c.V)}</span><span><small>Sàn 20%</small>${c.floor20}</span><span class="safe"><small>Bán thử / kg TP</small>${r.sell} · lãi ${k1(c.profitPerKg)} (${k1(c.margin * 100)}%)</span><span><small>Gia công / kg NL</small>${r.fee} · lãi mẻ 35 kg ${num(Math.round(c.profitFee))}</span></div>
        <div class="row wrap between" style="margin-top:8px;gap:8px"><span class="xs muted">Mẻ 30 / 35 / 40 kg → TP ${[30, 35, 40].map(q => num(q * (1 - r.loss / 100), 2)).join(' / ')} kg</span><span class="row" style="gap:6px">${cur ? `<span class="xs" style="color:var(--warn)">Món đang để ${num((p.price || 0) / 1000)} / ${num((p.fee || 0) / 1000)}</span>` : ''}<button class="btn sm" data-act="pcPick" data-id="${r.pid}">Tính lại</button></span></div></div>`; }).join('');
    const r = Data.priceRow(pc.pid) || rows[0];
    const v = (k, def) => pc[k] !== '' ? pc[k] : String(def).replace('.', ',');
    const fld = (k, lbl, def, unit, hint) => `<div class="field"><label for="pc_${k}">${lbl}</label><div class="unit-wrap"><input id="pc_${k}" class="input num" inputmode="decimal" value="${esc(v(k, def))}" data-in="pcIn" data-k="${k}"><span class="u">${unit}</span></div>${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;
    return `<div class="stack"><div class="card"><h3>Giá bán và phí gia công · mẻ 30–40 kg</h3><p class="small muted" style="margin:0">Dự toán 14/12/2026, đơn vị <b>nghìn đồng</b>. Bếp mua nguyên liệu → bán theo <b>kg thành phẩm</b> thực cân sau nguội, trừ bì. Khách mang nguyên liệu → thu theo <b>kg sống sạch trước ướp</b>, gồm gia vị, công, xông, đóng gói tiêu chuẩn. Lãi là sau chi phí sản xuất, giả sử bán hết — chưa trừ mặt bằng, kênh bán, giao hàng, thuế, hàng hỏng. Hao, giờ máy và giá thử là giả định, chưa đo trên tủ của bếp.</p><p class="small" style="margin:8px 0 0"><b>${Data.PRICE_ROWS.filter(x => x.est).length} món suy thêm</b> (file giá chưa có): giá mua lấy từ giá bán lẻ thị trường hoặc dòng gần nhất; giá bán = giá vốn ÷ (1 − ${k1(Data.EST_RULE.margin * 100)}%) và phí gia công = ${num(Math.round(Data.EST_RULE.feeK * 100) / 100, 2)} × chi phí chế biến — đúng biên lãi và hệ số trung vị của 18 món gốc, làm tròn lên bội 5. Thay giá mua bằng báo giá thật rồi bấm Áp giá.</p></div>
      <div class="card"><h3>Tính giá theo mẻ thật</h3>
        <div class="field"><label for="pcRow">Món</label><select id="pcRow" class="input" data-ch="pcRow">${rows.map(x => `<option value="${x.pid}" ${x.pid === r.pid ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
        <div class="chips" style="margin-top:10px">${['30', '35', '40', '5'].map(q => `<button class="chip plain ${pc.Q === q ? 'on' : ''}" data-act="pcQ" data-v="${q}">${q} kg NL</button>`).join('')}</div>
        <div class="fgrid" style="margin-top:12px">${fld('Q', 'Kg sạch trước ướp (Q)', 35, 'kg')}${fld('loss', 'Hao hụt', r.loss, '%', 'Y = 1 − hao. Sau 3 mẻ tương đồng thay bằng tổng TP ÷ tổng NL.')}${fld('T', 'Giờ máy thực', (r.T[0] + r.T[1]) / 2, 'giờ', 'Khung ' + hr(r.T) + ' giờ')}${fld('P', 'Giá mua phần sạch', r.P, '/kg')}${fld('G', 'Gia vị', r.G, '/kg NL')}${fld('sell', 'Giá bán thử', r.sell, '/kg TP')}${fld('fee', 'Phí gia công', r.fee, '/kg NL')}</div>
        <label class="check" style="margin-top:12px"><input type="checkbox" data-ch="pcAdv" ${pc.adv ? 'checked' : ''}><span class="grow">Tính giá cần bán theo phí kênh, tỷ lệ bán được và lãi mục tiêu</span></label>
        ${pc.adv ? `<div class="fgrid" style="margin-top:10px">${fld('f', 'Phí kênh f', 0, '%')}${fld('d', 'Tỷ lệ bán được d', 100, '%')}${fld('m', 'Lãi mục tiêu m', 20, '%')}${fld('A', 'Chi phí khác / mẻ', 0, 'nghìn')}</div>` : ''}
        <div data-pcout style="margin-top:14px"></div></div>
      <div class="lbl" style="margin:6px 2px 0">Bảng giá ở tải 35 kg (giờ máy lấy giữa khoảng)</div>${cards}
      <div class="card"><h3>Giới hạn tải và kiểm tra chín</h3><p class="small" style="margin:0">Tủ 30–40 kg là sức chứa để sấy; tải xông chín của tủ 2 kW còn phải thử: bắt đầu tải thấp, đo nhiệt các tầng và tâm miếng dày nhất, ghi thời gian hồi nhiệt, chỉ tăng tải khi nhiệt và độ chín đồng đều. Gà, vịt, đùi lớn có thể hết chỗ trước 30 kg. Giờ trong bảng chỉ để xếp lịch — chín hay chưa do nhiệt tâm ở phiếu mẻ quyết định, không dùng để tự xác định hạn dùng hàng hút chân không.</p></div></div>`;
  }
  function pcRender() {
    const out = document.querySelector('[data-pcout]'); if (!out) return;
    const r = Data.priceRow(pc.pid); const g = (k, def) => { if (pc[k] === '') return def; const x = Data.parseNum(pc[k]); return x.ok ? x.value : NaN; };
    const loss = g('loss', r.loss); const c = Data.costCalc({ Q: g('Q', 35), Y: 1 - loss / 100, T: g('T', (r.T[0] + r.T[1]) / 2), P: g('P', r.P), G: g('G', r.G), sell: g('sell', r.sell), fee: g('fee', r.fee), f: pc.adv ? g('f', 0) / 100 : 0, d: pc.adv ? g('d', 100) / 100 : 1, m: pc.adv ? g('m', 20) / 100 : 0, A: pc.adv ? g('A', 0) : 0 });
    if ([loss].some(isNaN) || !c.ok) { out.innerHTML = `<div class="alert bad">${icon('alert')}<div class="grow">${esc(c.ok ? 'Số nhập chưa đúng.' : c.error)}</div></div>`; return; }
    const sell = g('sell', r.sell), fee = g('fee', r.fee); const cost = c.cost; const tot = cost.meat + cost.spice + cost.labor + cost.power + cost.chips + cost.water + cost.depr + cost.pack;
    const solo = c.Q < 30;
    out.innerHTML = `<div class="tri"><span><small>Thành phẩm</small>${num(c.out, 2)} kg</span><span><small>Chi phí chế biến C</small>${k1(c.C)} /kg NL</span><span><small>Giá vốn V</small>${k1(c.V)} /kg TP</span><span><small>Giá sàn 20%</small>${c.floor20} /kg TP</span></div>
      <div class="sum" style="margin-top:12px"><div><span>Tiền thịt</span><b class="num">${num(Math.round(cost.meat))}</b></div><div><span>Gia vị</span><b class="num">${num(Math.round(cost.spice))}</b></div><div><span>Công 40 × (4 + 0,25 × giờ)</span><b class="num">${k1(cost.labor)}</b></div><div><span>Điện 2 kW × giờ × 3,5</span><b class="num">${k1(cost.power)}</b></div><div><span>Dăm sồi · nước, vệ sinh · khấu hao</span><b class="num">${cost.chips} · ${cost.water} · ${cost.depr}</b></div><div><span>Túi 8 /kg TP</span><b class="num">${k1(cost.pack)}</b></div><div class="tot"><span>Tổng chi phí mẻ (bếp tự bán)</span><b class="num">${num(Math.round(tot * 10) / 10, 1)}</b></div></div>
      <div class="tri" style="margin-top:12px"><span class="${c.profitSell >= 0 ? 'safe' : 'warnbox'}"><small>Bếp tự bán ở ${num(sell)}/kg TP</small>Doanh thu ${num(Math.round(sell * c.out))} · lãi ${num(Math.round(c.profitSell * 10) / 10, 1)} (${k1(c.margin * 100)}%)</span><span class="${c.profitFee >= 0 ? 'safe' : 'warnbox'}"><small>Gia công ở ${num(fee)}/kg NL</small>Thu ${num(Math.round(fee * c.Q))} · lãi ${num(Math.round(c.profitFee * 10) / 10, 1)}</span><span class="${solo ? 'warnbox' : ''}"><small>Phí chạy riêng (đủ 25% biên)</small>${c.feeSolo} /kg NL${solo ? ' — mẻ nhỏ, nên thu mức này' : ''}</span>${pc.adv ? `<span><small>Giá cần bán theo kênh</small>${k1(c.target)} /kg TP</span>` : ''}</div>
      ${Data.role !== 'staff' ? `<div class="row wrap" style="margin-top:12px;gap:8px"><button class="btn" data-act="pcApply">Áp ${num(sell)} /kg TP và ${num(fee)} /kg NL cho món</button><span class="xs muted">Đổi giá món dùng khi lên đơn mới; đơn cũ giữ giá đã chốt.</span></div>` : ''}`;
  }
  ACT.pcPick = (el) => { Object.assign(pc, { pid: el.dataset.id, loss: '', T: '', P: '', G: '', sell: '', fee: '' }); App.refresh(); setTimeout(() => { const x = document.getElementById('pcRow'); if (x) x.scrollIntoView({ block: 'center' }); }, 30); };
  CHG.pcRow = (el) => { Object.assign(pc, { pid: el.value, loss: '', T: '', P: '', G: '', sell: '', fee: '' }); App.refresh(); };
  ACT.pcQ = (el) => { pc.Q = el.dataset.v; App.refresh(); };
  CHG.pcAdv = (el) => { pc.adv = el.checked; App.refresh(); };
  INP.pcIn = (el) => { pc[el.dataset.k] = el.value; const x = Data.parseNum(el.value); el.classList.toggle('err', !!el.value && !x.ok); pcRender(); };
  ACT.pcApply = () => {
    const r = Data.priceRow(pc.pid); const n = (k, d) => { if (pc[k] === '') return d; const x = Data.parseNum(pc[k]); return x.ok ? x.value : NaN; };
    const sell = n('sell', r.sell), fee = n('fee', r.fee); if (!(sell > 0) || isNaN(fee)) return err('Giá bán / phí gia công chưa đúng.');
    run(null, () => { Actions.setPrice(pc.pid, sell * 1000, fee * 1000); App.refresh(); }, 'Đã áp giá cho ' + r.name);
  };

  /* ---------- Hướng dẫn ướp nguyên phần (tập huấn) ---------- */
  const GT = [['ga', 'Gà nguyên con', 'Trái'], ['be', 'Chân bê', 'Giữa'], ['de', 'Chân dê', 'Phải']];
  const gd = App.st.guide = { tab: 'ga', skin: false, sm: {}, kgText: '', level: 100, t: {} };
  // Bản 27/12/2026: gà nguyên con G05, đùi/chân bê liền xương T06, đùi/chân dê liền xương D02 (có thể còn da)
  const gCut = () => Data.cut(gd.tab === 'ga' ? 'G05' : (gd.tab === 'be' ? 'T06' : 'D02'));
  const gRec = (code) => Data.menuRecipes().find(r => r.code === code) || D().recipes.find(r => !r.deleted && r.code === code);
  const gT = () => { const c = gCut(); return gd.t[c.id] || (gd.t[c.id] = { bone: 'co', thick: '', arrange: '', marH: '', probe: {}, rest: '', texture: '', note: '' }); };
  const gTrials = { get: () => { try { return JSON.parse(localStorage.getItem('khoibep-trials') || '[]'); } catch (e) { return []; } }, set: (l) => { try { localStorage.setItem('khoibep-trials', JSON.stringify(l.slice(0, 50))); } catch (e) { } } };
  function guideTab() {
    const c = gCut(); const t = gT(); const smCode = gd.sm[c.id] || c.sm[0];
    const sec = (n, title, body) => `<div class="card gsec"><div class="gnum">${n}</div><div class="grow"><h3>${title}</h3>${body}</div></div>`;
    const tabs = `<div class="seg" role="tablist" aria-label="Phần cắt">${GT.map(([k, n, pos]) => `<button role="tab" aria-selected="${gd.tab === k}" class="${gd.tab === k ? 'on' : ''}" data-act="gTab" data-k="${k}">${n}<small class="xs muted" style="margin-left:4px">· ${pos}</small></button>`).join('')}</div>`;
    const skin = ''; // T06 / D02 bản 27/12 đã gồm trường hợp còn da: cách xoa nằm trong mục "Cách xoa"
    const fig = `<figure class="gfig"><img src="img/uop-${gd.tab}.webp" width="560" height="864" alt="${esc(GT.find(x => x[0] === gd.tab)[1])}: mũi tên xanh chỉ vùng xoa gia vị" loading="lazy"><figcaption><b>${esc(GT.find(x => x[0] === gd.tab)[2])}</b> trong hình tổng · mũi tên chỉ <b>vùng xoa</b> (thao tác bề mặt), không phải điểm đo tâm.</figcaption></figure>
      <details class="small" style="margin-top:8px"><summary>Xem hình tổng (trái → giữa → phải)</summary><img src="img/uop-nguyen-phan.webp" width="1200" height="614" alt="Từ trái sang phải: gà nguyên con, chân bê, chân dê; mũi tên chỉ vùng xoa" loading="lazy" style="width:100%;height:auto;border-radius:12px;margin-top:8px"><div class="xs muted" style="margin-top:4px">Trái: gà nguyên con · Giữa: chân bê · Phải: chân dê. Mũi tên là vùng xoa.</div></details>`;
    const smChips = `<div class="chips">${c.sm.map(code => { const r = gRec(code); return r ? `<button class="chip pchip ${code === smCode ? 'on' : ''}" aria-pressed="${code === smCode}" data-act="gSm" data-v="${code}">${App.pic(r, null, 'chipimg')}<b class="code">${code}</b> ${esc(Data.rDisplay(r))}</button>` : ''; }).join('')}</div>`;
    const inp = (k, ph, unit, mode) => `<div class="unit-wrap"><input class="input ${unit ? 'num' : ''}" ${mode ? `inputmode="${mode}"` : ''} value="${esc(t[k] || '')}" placeholder="${esc(ph)}" data-in="gT" data-k="${k}">${unit ? `<span class="u">${unit}</span>` : ''}</div>`;
    const timeTxt = c.time ? Data.fmtMin(c.time[0]) + '–' + Data.fmtMin(c.time[1]) : 'Chờ xác lập bằng mẻ thử';
    return `<div class="stack">
      <div class="card"><div class="row between wrap" style="gap:10px"><div><div class="eyebrow">Tập huấn · ướp nguyên phần</div><h3 style="margin:2px 0 0">${esc(c.name)}</h3></div><span class="pill ${c.status === 'cho' ? 'p-warn' : 'p-ok'}">${c.status === 'cho' ? 'Giờ xông chờ xác lập' : 'Khung thử'}</span></div><div style="margin-top:12px">${tabs}</div>${skin}</div>
      ${sec(1, 'Xem hình', fig)}
      ${sec(2, 'Cân và xoa', `<div class="field"><span class="lbl">Mã vị</span>${smChips}</div>
        <div class="fgrid" style="margin-top:12px"><div class="field"><label for="gKg">Kg thực sau sơ chế</label><div class="unit-wrap"><input id="gKg" class="input num big" inputmode="decimal" value="${esc(gd.kgText)}" data-in="gKg" placeholder="vd 1,5"><span class="u">kg</span></div></div>
        <div class="field"><label for="gBone">Cơ sở cân</label><select id="gBone" class="input" data-ch="gTs" data-k="bone"><option value="co" ${t.bone === 'co' ? 'selected' : ''}>Còn xương${c.skin ? ', cả da' : ''}</option><option value="rut" ${t.bone === 'rut' ? 'selected' : ''}>Đã rút xương</option></select></div>
        <div class="field"><label>Độ dày lớn nhất</label>${inp('thick', 'vd 8', 'cm', 'decimal')}</div></div>
        <div class="field" style="margin-top:12px"><span class="lbl">Hệ số vị</span><div class="seg wrapseg">${[80, 90, 100, 110, 120].map(v => `<button class="${gd.level === v ? 'on' : ''}" data-act="gLevel" data-v="${v}">${v}%</button>`).join('')}</div></div>
        <div data-gcalc style="margin-top:12px"></div>
        <div class="alert" style="margin-top:12px">${icon('leaf', 'i')}<div class="grow"><b>Cách xoa</b><span class="small">${esc(c.rub)}</span></div></div>`)}
      ${sec(3, 'Ướp mát', `<div class="tri"><span><small>Tủ mát</small>0–4°C</span><span><small>Khung thử</small>${Data.fmtMin(c.mar[0])}–${Data.fmtMin(c.mar[1])}</span></div><div class="field" style="margin-top:12px"><label>Giờ ướp thực tế</label>${inp('marH', 'vd 8', 'giờ', 'decimal')}</div>`)}
      ${sec(4, 'Xếp lò', `<div class="tri"><span><small>Nhiệt khoang ngang vỉ</small>${c.cab[0]}–${c.cab[1]}°C</span><span class="${c.time ? '' : 'warnbox'}"><small>Giờ xông</small>${timeTxt}</span></div><div class="small" style="margin-top:8px">${esc(c.place || '')}</div><div class="field" style="margin-top:12px"><label>Cách xếp thực tế</label>${inp('arrange', 'vd da hướng lên, tầng giữa, 1 đùi/lượt')}</div>`)}
      ${sec(5, 'Ghi nhiệt', `<div class="tri"><span class="safe"><small>Ngưỡng an toàn</small>≥ ${c.coreMin}°C tại mọi điểm${c.restMin ? ' + nghỉ ' + c.restMin + ' phút' : ''}</span><span><small>Mục tiêu kết cấu</small>${esc(c.texture)}</span></div>
        ${c.probes.map((p, i) => { const v = t.probe[i]; const bad = v !== undefined && v !== '' && Number(v) < c.coreMin; return `<div class="row fval"><div class="grow"><span>${esc(p)}</span><div class="small" data-gph="${i}" style="${bad ? 'color:var(--bad)' : ''}">${v === undefined || v === '' ? 'Tránh chạm xương' : bad ? 'Chưa đạt — nấu tiếp, đo lại' : 'Đạt'}</div></div><div class="unit-wrap" style="width:7.5em"><input class="input num ${bad ? 'err' : ''}" style="text-align:right" inputmode="decimal" value="${esc(v || '')}" placeholder="°C" data-in="gProbe" data-i="${i}" aria-label="${esc(p)}"><span class="u">°C</span></div></div>`; }).join('')}
        ${c.restMin ? `<div class="field" style="margin-top:10px"><label>Nghỉ sau khi đạt nhiệt</label>${inp('rest', c.restMin + '', 'phút', 'numeric')}</div>` : ''}
        <div class="field" style="margin-top:10px"><label>Độ mềm${c.skin ? ' da và gân' : ''} sau nghỉ</label>${inp('texture', 'vd gân mềm, da còn dai')}</div>`)}
      ${sec(6, 'QC', `<div class="stack" style="gap:6px">${['Mọi điểm đo đạt ngưỡng an toàn, ghi đủ thời gian nghỉ', 'Độ mềm, màu khói, độ đậm vị đã ghi', 'Làm nguội 57→21°C ≤ 2 giờ, ≤ 5°C trong 6 giờ', 'QC là người khác người đo chín'].map(x => `<div class="row small">${icon('check', 'i')}<span>${x}</span></div>`).join('')}</div>
        <div class="field" style="margin-top:12px"><label>Ghi chú mẻ thử</label><input class="input" value="${esc(t.note || '')}" data-in="gT" data-k="note" placeholder="vd vị còn dịu, lần sau 110%"></div>
        <div class="row wrap" style="margin-top:12px;gap:8px"><button class="btn pri" data-act="gSave">${icon('check')}Lưu mẻ thử trên máy này</button><a class="btn" href="#/batches">Mở phiếu mẻ thật</a></div>
        <div class="hint" style="margin-top:8px">Dữ liệu mẻ thật (người làm, giờ, nhiệt từng điểm, QC) ghi trong phiếu mẻ theo SOP. Ghi chép ở đây dùng để tập huấn và lập hồ sơ thử.</div>${gTrialList()}`)}
    </div>`;
  }
  function gTrialList() {
    const l = gTrials.get(); if (!l.length) return '';
    return `<div class="lbl" style="margin:16px 2px 6px">Mẻ thử đã ghi (${l.length})</div>` + l.map((x, i) => `<div class="cutbox"><div class="row between wrap"><b>${esc(x.cut)} · ${esc(x.sm)} · ${num(x.kg, 2)} kg · ${x.level}%</b><button class="btn sm ghost" data-act="gDel" data-i="${i}" aria-label="Xoá mẻ thử">${icon('trash', 'i')}</button></div><div class="xs muted">${esc(App.hmDay(x.at))} · ${x.bone === 'rut' ? 'rút xương' : 'còn xương'}${x.thick ? ' · dày ' + esc(x.thick) + ' cm' : ''}${x.marH ? ' · ướp ' + esc(x.marH) + ' giờ' : ''}${x.arrange ? ' · ' + esc(x.arrange) : ''}</div><div class="small">${x.probes.map(p => esc(p.name) + ': ' + (p.t === '' || p.t == null ? '—' : esc(p.t) + '°C')).join(' · ')}${x.rest ? ' · nghỉ ' + esc(x.rest) + ' ph' : ''}${x.texture ? ' · ' + esc(x.texture) : ''}${x.note ? ' · ' + esc(x.note) : ''}</div><span class="pill ${x.ok ? 'p-ok' : 'p-bad'}" style="margin-top:6px">${x.ok ? 'Đạt nhiệt tâm' : 'Chưa đạt / thiếu điểm'}</span></div>`).join('');
  }
  function gCalc() {
    const box = document.querySelector('[data-gcalc]'); if (!box) return;
    const c = gCut(); const rc = gRec(gd.sm[c.id] || c.sm[0]); const r = Data.parseNum(gd.kgText); const inp = document.getElementById('gKg');
    if (!gd.kgText) { box.innerHTML = `<div class="hint">Nhập kg thực sau sơ chế để tính gia vị.</div>`; if (inp) inp.classList.remove('err'); return; }
    if (!r.ok || !(r.value > 0)) { box.innerHTML = `<div class="err-msg">${esc(r.ok ? 'Nhập số kg lớn hơn 0' : r.error)}</div>`; if (inp) inp.classList.add('err'); return; }
    if (inp) inp.classList.remove('err');
    if (!rc) { box.innerHTML = `<div class="alert bad">${icon('alert')}<div class="grow">Chưa có công thức ${esc(gd.sm[c.id] || c.sm[0])}.</div></div>`; return; }
    const k = Data.calcLevel(rc.id, r.value, 'prepped', gd.level / 100, c.base);
    box.innerHTML = `<div class="hint" style="margin-bottom:6px">Nền ${esc(c.base)} · ${esc(BASE_N(c.base))}</div><div class="sum">${(k.spices || []).map(s => `<div><span>${esc(s.name)}</span><b class="num">${num(s.need, s.need < 10 ? 2 : 1)} ${esc(s.unit || 'g')}</b></div>`).join('')}<div class="tot"><span>Tổng gia vị · ${esc(rc.code)} · ${gd.level}%</span><b class="num">${num(k.total, 1)} g</b></div></div>`;
  }
  ACT.gTab = (el) => { gd.tab = el.dataset.k; App.refresh(); };
  CHG.gSkin = (el) => { gd.skin = el.checked; App.refresh(); };
  ACT.gSm = (el) => { gd.sm[gCut().id] = el.dataset.v; App.refresh(); };
  ACT.gLevel = (el) => { gd.level = Number(el.dataset.v); App.refresh(); };
  INP.gKg = (el) => { gd.kgText = el.value; gCalc(); };
  INP.gT = (el) => { gT()[el.dataset.k] = el.value; };
  CHG.gTs = (el) => { gT()[el.dataset.k] = el.value; };
  INP.gProbe = (el) => {
    const c = gCut(); const i = Number(el.dataset.i); gT().probe[i] = el.value; const r = Data.parseNum(el.value);
    const bad = !!el.value && (!r.ok || r.value < c.coreMin); el.classList.toggle('err', bad);
    const h = document.querySelector(`[data-gph="${i}"]`); if (h) { h.textContent = !el.value ? 'Tránh chạm xương' : !r.ok ? r.error : bad ? 'Chưa đạt — nấu tiếp, đo lại' : 'Đạt'; h.style.color = bad ? 'var(--bad)' : ''; }
  };
  ACT.gSave = () => {
    const c = gCut(); const t = gT(); const r = Data.parseNum(gd.kgText);
    if (!r.ok || !(r.value > 0)) { const i = document.getElementById('gKg'); if (i) { i.classList.add('err'); i.focus(); } return err('Nhập kg thực sau sơ chế trước khi lưu mẻ thử.'); }
    const probes = c.probes.map((p, i) => ({ name: p, t: t.probe[i] || '' }));
    const ok = probes.every(p => p.t !== '' && Number(String(p.t).replace(',', '.')) >= c.coreMin) && (!c.restMin || Number(t.rest) >= c.restMin);
    const l = gTrials.get(); l.unshift({ at: Data.nowLocal(), cut: c.name, cutId: c.id, sm: gd.sm[c.id] || c.sm[0], kg: r.value, level: gd.level, bone: t.bone, thick: t.thick, marH: t.marH, arrange: t.arrange, probes, rest: t.rest, texture: t.texture, note: t.note, ok });
    gTrials.set(l); toast(ok ? 'Đã lưu mẻ thử — đạt nhiệt tâm' : 'Đã lưu mẻ thử — chưa đạt hoặc thiếu điểm đo'); App.refresh();
  };
  ACT.gDel = async (el) => { if (!(await confirm({ title: 'Xoá ghi chép mẻ thử này?', message: 'Chỉ xoá trên máy này, không ảnh hưởng mẻ thật.', ok: 'Xoá', danger: true }))) return; const l = gTrials.get(); l.splice(Number(el.dataset.i), 1); gTrials.set(l); App.refresh(); };

  /* ---------- Hồ sơ phần cắt ---------- */
  function cutsTab() {
    return `<div class="stack"><div class="card"><h3>Hồ sơ loài và phần cắt</h3><p class="small muted" style="margin:0">Tách riêng: <b>nhiệt khoang</b> (vận hành tủ), <b>ngưỡng an toàn</b> (nhiệt tâm tối thiểu, bắt buộc) và <b>mục tiêu kết cấu</b> (mềm, ráo). Giờ xông chỉ là khung thử để nhắc đo — chín hay chưa do nhiệt tâm quyết định. Heo rừng hoặc heo đen lai chưa phân loại dùng ngưỡng 74°C cho đến khi có hồ sơ xác nhận riêng.</p></div>
      ${Object.entries(Data.CUT_GROUPS).map(([g, gn]) => `<div class="lbl" style="margin:6px 2px 0">${esc(gn)}</div>` + Data.CUTS.filter(c => c.group === g).map(c => `<div class="card cutcard"><div class="row between wrap" style="gap:8px"><div><b>${esc(c.name)}</b><div class="xs muted">${esc(c.code || c.id)} · ${esc(c.species)} · ${c.bone ? 'có xương' : 'không xương'}${c.skin ? ' · có thể còn da' : ''} · nền ${esc(c.base || '—')} · vị gợi ý ${c.sm.join(', ')}${c.setC ? ' · tủ đặt ' + c.setC + '°C' : ''}${c.holdMin ? ' · giữ ' + c.holdMin + ' phút' : ''}</div></div><span class="pill ${c.status === 'cho' ? 'p-warn' : 'p-muted'}">${c.status === 'cho' ? 'Chờ xác lập' : 'Khung thử'}</span></div>
        <div class="tri"><span><small>Nhiệt khoang</small>${c.cab[0]}–${c.cab[1]}°C</span><span><small>Giờ xông thử</small>${c.time ? Data.fmtMin(c.time[0]) + '–' + Data.fmtMin(c.time[1]) : 'Chờ xác lập bằng mẻ thử'}</span><span class="safe"><small>Ngưỡng an toàn</small>≥ ${c.coreMin}°C${c.restMin ? ' + nghỉ ' + c.restMin + ' ph' : ''}</span><span><small>Ướp mát 0–4°C</small>${Data.fmtMin(c.mar[0])}–${Data.fmtMin(c.mar[1])}</span></div>
        <div class="small" style="margin-top:8px"><b>Điểm đo:</b> ${c.probes.map(esc).join(' · ')}</div><div class="small muted" style="margin-top:4px"><b>Kết cấu:</b> ${esc(c.texture)}</div></div>`).join('')).join('')}</div>`;
  }


  /* Tính nhanh nguyên liệu */
  const recipeChips = (sel, act) => { const rs = Data.menuRecipes(); return `<div class="chips">${rs.map(r => `<button class="chip pchip ${r.id === sel ? 'on' : ''}" data-act="${act}" data-id="${r.id}" aria-pressed="${r.id === sel}">${App.pic(r, null, 'chipimg')}<b class="code">${esc(r.code)}</b> ${esc(Data.rDisplay(r))}</button>`).join('')}</div>`; };
  const BASE_N = (k) => (window.Smoke && Smoke.BASES[k] ? Smoke.BASES[k].name : k);
  function calcTab() {
    const rs = Data.menuRecipes();
    if (!rs.some(r => r.id === cc.recipeId) && rs[0]) cc.recipeId = rs[0].id;
    const B = [['prepped', 'Kg đã sơ chế (đúng định mức)'], ['raw', 'Kg thịt/cá sống'], ['finished', 'Kg thành phẩm muốn có']];
    return `<div class="split"><div class="stack"><div class="card"><h3>Chọn vị</h3>${recipeChips(cc.recipeId, 'ccRec')}
        <div class="field" style="margin-top:16px"><span class="lbl">Nhập theo</span><div class="seg wrapseg">${B.map(([k, n]) => `<button class="${cc.basis === k ? 'on' : ''}" data-act="ccBasis" data-v="${k}">${n}</button>`).join('')}</div></div>
        <div class="field" style="margin-top:14px"><label for="ccKg">Số kg</label><div class="unit-wrap"><input id="ccKg" class="input big" inputmode="decimal" value="${esc(cc.kgText)}" data-in="ccKg" aria-describedby="ccErr"><span class="u">kg</span></div><div class="err-msg" id="ccErr" data-ccerr></div></div>
        <div class="chips" style="margin-top:10px">${['0,5', '0,75', '1', '2', '5', '10', '20', '30'].map(v => `<button class="chip plain" data-act="ccQuick" data-v="${v}">${v} kg</button>`).join('')}</div>
        ${Data.recipe(cc.recipeId) && Data.recipe(cc.recipeId).byBase ? `<div class="field" style="margin-top:16px"><span class="lbl">Nền theo phần cắt</span><div class="seg wrapseg" data-ccbase>${['N', 'X', 'F', 'C', 'B'].map(k => `<button class="${cc.base === k ? 'on' : ''}" data-act="ccBase" data-v="${k}" title="${esc(BASE_N(k))}">${k} · ${esc(BASE_N(k))}</button>`).join('')}</div><div class="hint" data-ccbasehint>${esc((window.Smoke && Smoke.BASES[cc.base] && Smoke.BASES[cc.base].hint) || '')}</div></div>` : ''}
        <div class="field" style="margin-top:16px"><span class="lbl">Hệ số vị (mức thử)</span><div class="seg wrapseg" data-cclevel>${[80, 90, 100, 110, 120].map(v => `<button class="${cc.level === v ? 'on' : ''}" data-act="ccLevel" data-v="${v}">${v}%</button>`).join('')}</div></div></div>
      <div class="card" data-ccout></div></div><div class="stack" data-ccside></div></div>`;
  }
  function ccRender() {
    const out = document.querySelector('[data-ccout]'); const side = document.querySelector('[data-ccside]'); if (!out) return;
    const r = Data.parseNum(cc.kgText); const e = document.querySelector('[data-ccerr]'); const inp = document.getElementById('ccKg');
    if (!r.ok || !(r.value > 0)) { if (e) e.textContent = r.ok ? 'Nhập số kg lớn hơn 0' : r.error; if (inp) inp.classList.add('err'); out.innerHTML = App.empty('Nhập số kg để xem nguyên liệu.', 'scale'); side.innerHTML = ''; return; }
    if (e) e.textContent = ''; if (inp) inp.classList.remove('err');
    const c = Data.calcLevel(cc.recipeId, r.value, cc.basis, cc.level / 100, cc.base);
    if (c.missing) { out.innerHTML = `<div class="alert bad">${icon('alert')}<div class="grow"><b>Công thức chưa có nguyên liệu</b></div></div>`; side.innerHTML = ''; return; }
    const rc = c.recipe;
    out.innerHTML = `<div class="row between wrap"><div class="row">${App.pic(rc, null, 'thumb lg')}<div><div class="eyebrow">${esc(rc.code)}</div><h3 class="serif" style="margin:0;font-size:21px">${esc(Data.rDisplay(rc))}</h3></div></div><span class="pill ${rc.status === 'duyet' ? 'p-ok' : 'p-warn'}">${rc.status === 'duyet' ? 'Đã duyệt' : 'Bản thử'}</span></div>
      <div class="flowrow"><div><span>Thịt/cá sống</span><b>${num(c.raw, 3)} kg</b></div><div><span>Sau sơ chế ${Math.round(rc.prep * 100)}%</span><b>${num(c.prepped, 4)} kg</b></div><div><span>Thành phẩm ${Math.round(rc.cook * 100)}%</span><b>${num(c.finished, 3)} kg</b></div></div>
      <div class="tw"><table class="t big"><thead><tr><th>Gia vị</th><th class="r hide-m">Định mức</th><th class="r">Cần cân</th><th class="r hide-m">Đề xuất cân</th></tr></thead><tbody>${c.spices.map(x => `<tr><td>${esc(x.name)}<div class="xs muted hide-d">${num(x.perKg, 2)} g/kg</div></td><td class="r small muted hide-m">${num(x.perKg, 2)} g/kg</td><td class="r bold" style="font-size:18px">${num(x.need, 4)} g</td><td class="r hide-m">${num(x.need < 1 ? Math.round(x.need * 100) / 100 : Math.round(x.need * 10) / 10, 2)} g${x.need < 1 ? ' <span class="xs muted">(cân 0,01 g)</span>' : ''}</td></tr>`).join('')}</tbody><tfoot><tr><td>Tổng gia vị<div class="xs muted hide-d">${num(c.spices.reduce((a, l) => a + l.perKg, 0), 2)} g/kg</div></td><td class="r hide-m">${num(c.spices.reduce((a, l) => a + l.perKg, 0), 2)} g/kg</td><td class="r">${num(c.total, 4)} g</td><td class="hide-m"></td></tr></tfoot></table></div>
      <div class="hint" style="margin-top:8px">Gram cần cân = gram/kg × kg sau sơ chế × hệ số vị${cc.level !== 100 ? ` (đang tính ở mức ${cc.level}%)` : ''}. Dăm sồi ghi riêng theo lò, không cộng vào gia vị.${c.cost ? ' Chi phí gia vị ước ' + money(c.cost) + '.' : ''}</div>`;
    side.innerHTML = `<div class="card"><h3>Nguyên liệu chính</h3><p style="margin:0">${esc(rc.meatHint || '—')}</p>${rc.altName && !rc.sourceVerified ? `<div class="alert warn" style="margin-top:10px">${icon('info')}<div class="grow small">Chưa xác minh nguồn: tên bán hiển thị là “${esc(rc.altName)}”.</div></div>` : ''}</div>
      ${rc.desc ? `<div class="card"><h3>Lời trên menu</h3><p style="margin:0">${esc(rc.desc)}</p></div>` : ''}
      ${layersCard(rc)}
      <div class="card"><h3>Lưu ý khi làm</h3><div class="sum"><div><span>Thời gian ướp</span><b>${esc(rc.marinate || Data.fmtMin(rc.marinateMin))}</b></div><div><span>Nhiệt tâm tối thiểu</span><b>≥ ${rc.coreTemp}°C</b></div><div><span>Làm nguội</span><b>&lt;21°C trong 2 giờ</b></div></div></div>
      <div class="acts"><a class="btn" href="#/recipe/${rc.id}">${icon('book')}Xem / sửa công thức</a><button class="btn pri" data-act="ccOrder">${icon('doc')}Lên đơn theo mã này</button></div>`;
  }
  /** Bảng gram/kg theo 5 nền của file 27/12/2026: N thịt không xương · X còn xương · F phi lê cá · C cá còn xương · B xương nấu nước dùng. */
  function baseTable(rc) {
    const K = ['N', 'X', 'F', 'C', 'B']; const ids = []; K.forEach(k => (k === 'N' ? rc.lines : (rc.byBase[k] || [])).forEach(l => { if (!ids.includes(l.ingredientId)) ids.push(l.ingredientId); }));
    const v = (k, id) => { const l = (k === 'N' ? rc.lines : (rc.byBase[k] || [])).find(x => x.ingredientId === id); return l && l.perKg > 0 ? num(l.perKg, 2) : '—'; };
    const tot = (k) => (k === 'N' ? rc.lines : (rc.byBase[k] || [])).reduce((a, l) => a + (l.perKg || 0), 0);
    return `<div class="card"><h3>Gram / kg theo nền phần cắt</h3><p class="small muted" style="margin:0 0 8px">App tự chọn nền theo quy cách của món (Hồ sơ phần cắt). ${K.map(k => '<b>' + k + '</b> ' + esc(BASE_N(k))).join(' · ')}</p>
      <div class="tw"><table class="t"><thead><tr><th>Gia vị</th>${K.map(k => `<th class="r">${k}</th>`).join('')}</tr></thead><tbody>${ids.map(id => { const ing = Data.ingredient(id); return `<tr><td>${esc(ing ? ing.name : id)}</td>${K.map(k => `<td class="r num">${v(k, id)}</td>`).join('')}</tr>`; }).join('')}<tr class="tot"><td><b>Tổng</b></td>${K.map(k => `<td class="r num"><b>${num(tot(k), 2)}</b></td>`).join('')}</tr></tbody></table></div></div>`;
  }
  ACT.rHide = async (el) => { const rc = Data.recipe(el.dataset.id); if (!(await confirm({ title: 'Ẩn ' + rc.code + ' khỏi Menu?', message: 'Vị không còn hiện ở Menu, Tính gia vị và khi lên đơn mới. Đơn, mẻ cũ vẫn giữ vị này. Hiện lại được bất cứ lúc nào.', ok: 'Ẩn khỏi Menu' }))) return; run(null, () => { Actions.hideRecipe(rc.id, true); App.refresh(); }, 'Đã ẩn ' + rc.code + ' khỏi Menu'); };
  ACT.rUnhide = (el) => run(null, () => { Actions.hideRecipe(el.dataset.id, false); App.refresh(); }, 'Đã hiện lại vị trên Menu');
  function layersCard(rc) { const L = rc.layers || {}; if (!(L.dau || L.giua || L.nen || L.hau)) return ''; return `<div class="card"><h3>Bốn tầng vị</h3><div class="sum">${[['dau', 'Hương đầu'], ['giua', 'Hương giữa'], ['nen', 'Hương nền'], ['hau', 'Hậu vị']].filter(([k]) => L[k]).map(([k, n]) => `<div style="display:grid;gap:2px;justify-content:stretch"><b>${n}</b><span class="muted small">${esc(L[k])}</span></div>`).join('')}</div></div>`; }
  App.after.kitchen = () => { if (ks.tab === 'calc') ccRender(); if (ks.tab === 'sauce') App.sauceRender(); if (ks.tab === 'guide') gCalc(); if (ks.tab === 'price') pcRender(); if (ks.tab === 'fee') App.feeRender(); };
  ACT.ccRec = (el) => { cc.recipeId = el.dataset.id; document.querySelectorAll('[data-act="ccRec"]').forEach(x => { x.classList.toggle('on', x === el); x.setAttribute('aria-pressed', x === el); }); ccRender(); };
  ACT.ccBase = (el) => { cc.base = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); const h = document.querySelector('[data-ccbasehint]'); if (h) h.textContent = (window.Smoke && Smoke.BASES[cc.base] && Smoke.BASES[cc.base].hint) || ''; ccRender(); };
  ACT.ccBasis = (el) => { cc.basis = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); ccRender(); };
  INP.ccKg = (el) => { cc.kgText = el.value; ccRender(); };
  ACT.ccLevel = (el) => { cc.level = Number(el.dataset.v); el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); ccRender(); };
  ACT.ccQuick = (el) => { cc.kgText = el.dataset.v; document.getElementById('ccKg').value = cc.kgText; ccRender(); };
  function productForRecipe(rc) { return D().products.find(p => !p.archived && p.recipeId === rc.id) || D().products.find(p => !p.archived && p.kind === rc.kind); }
  App.orderWithRecipe = (rid, kgFinished) => { const rc = Data.recipe(rid); const p = productForRecipe(rc); if (!p) return err('Chưa có món ' + (rc.kind === 'ca' ? 'cá' : rc.kind === 'chung' ? 'thịt/cá' : 'thịt') + ' nào để lên đơn.'); App.st.prefill = { lines: [{ productId: p.id, name: p.name, unit: 'kg', owner: 'MINE', kgText: kgFinished ? num(kgFinished, 3) : '', qty: 1, priceText: String(p.price || 0), note: '', batchId: '', recipeId: rc.id }] }; App.go('#/order-new'); };
  ACT.ccOrder = () => { const r = Data.parseNum(cc.kgText); const c = Data.calcLevel(cc.recipeId, r.value, cc.basis, 1, cc.base); App.orderWithRecipe(cc.recipeId, c.finished); };
  ACT.menuOrder = (el) => App.orderWithRecipe(el.dataset.id);
  ACT.menuCalc = (el) => { cc.recipeId = el.dataset.id; ks.tab = 'calc'; App.refresh(); };

  /* Quy trình viết đầy đủ */
  function flowTab() {
    return `<div class="card" style="margin-bottom:14px"><h3>Quy trình làm một mẻ</h3><p class="muted" style="margin:0">8 bước, làm lần lượt. Trong app, mỗi bước phải <b>đánh dấu đủ các mục</b> rồi bấm <b>"Xác nhận xong bước"</b> thì bước sau mới mở. Bước 2 nhập kg sau sơ chế để app tính lại gia vị; bước 6 nhập nhiệt tâm, chưa đạt thì không qua được.</p></div>
      <div class="stack">${Data.FLOW.map((st, i) => `<div class="card guide"><div class="row" style="align-items:flex-start;gap:14px"><span class="gnum">${i + 1}</span><div class="grow"><h3 style="margin:2px 0 4px;font-size:19px">${esc(st.title)}</h3><p class="muted" style="margin:0 0 10px">${esc(st.why)}</p>
        ${st.checks.length ? `<ol class="glist">${st.checks.map(c => `<li>${esc(c)}</li>`).join('')}</ol>` : ''}
        ${st.key === 'weigh' ? '<ol class="glist"><li>Mở bảng "Cân gia vị" của mẻ: app đã tính sẵn từng gia vị cho từng món theo kg sơ chế thực</li><li>Cân từng dòng ra tô riêng của món, đánh dấu ngay khi cân xong</li></ol>' : ''}
        ${st.key === 'pack' ? '<ol class="glist" start="4"><li>Cân, đóng gói từng phần theo đơn, đánh dấu từng phần trong danh sách</li></ol>' : ''}
        <div class="notes">${st.notes.map(x => `<div>${icon('info', 'i')}<span>${esc(x)}</span></div>`).join('')}</div></div></div></div>`).join('')}</div>`;
  }

  function recipesTab() {
    const rs = Data.menuRecipes(); const hid = D().recipes.filter(r => !r.deleted && r.hidden);
    return `<div class="card intro"><p class="serif" style="font-size:18px;line-height:28px;margin:0">Mỗi miếng gồm phần nền (muối, đường thốt nốt, nước mắm, bột tỏi, bột hành) tính theo phần cắt và phần hương riêng của từng vị: mắc khén hạt dổi, mật ong rừng, tiêu đỏ, lá mắc mật. Ướp lạnh, hong se rồi xông nóng bằng dăm sồi.</p></div>
      <div class="menugrid">${rs.map(r => App.dishCard(r)).join('')}</div>
      <div class="row between wrap" style="margin-top:18px"><span class="muted small">${rs.length} vị · bấm ảnh để xem công thức, dấu + để lên đơn</span><a class="btn sm" href="#/recipe/new">${icon('plus')}Thêm vị mới</a></div>
      ${hid.length ? `<details class="card" style="margin-top:18px"><summary><b>${hid.length} vị đã ẩn khỏi Menu</b> <span class="small muted">· không xoá, đơn và mẻ cũ vẫn tính được</span></summary><div class="list" style="margin-top:10px">${hid.map(r => `<div class="li"><span class="grow"><b class="code">${esc(r.code)}</b> ${esc(Data.rDisplay(r))}<div class="xs muted">${esc(r.hiddenNote || 'Đã ẩn khỏi Menu')}</div></span><a class="btn sm ghost" href="#/recipe/${r.id}">Xem</a>${Data.role !== 'staff' ? `<button class="btn sm" data-act="rUnhide" data-id="${r.id}">Hiện lại</button>` : ''}</div>`).join('')}</div></details>` : ''}`;
  }

  /* Trình sửa công thức */
  let RF = null;
  App.resetRecipe = () => { RF = null; };
  screens.recipe = function (r) {
    if (!RF || RF.forId !== (r.id || 'new')) {
      if (r.id) { const rc = Data.recipe(r.id); if (!rc || rc.deleted) return App.top('Không tìm thấy công thức', '', '#/kitchen'); RF = JSON.parse(JSON.stringify(rc)); RF.productIds = D().products.filter(p => p.recipeId === rc.id).map(p => p.id); }
      else { const pf = App.st.recipeFor ? Data.product(App.st.recipeFor) : null; App.st.recipeFor = null; RF = { id: null, code: '', group: 'sm', meats: pf ? [pf.id] : [], kind: pf ? pf.kind : 'thit', altName: '', meatHint: '', desc: '', layers: { dau: '', giua: '', nen: '', hau: '' }, status: 'thu', sourceVerified: false, name: pf ? pf.name + ' xông khói' : '', prep: 0.92, cook: 0.72, marinate: '', marinateMin: 240, coreTemp: 63, steps: '', note: '', lines: [{ ingredientId: 'i_mam', perKg: '' }, { ingredientId: 'i_muoi', perKg: '' }, { ingredientId: 'i_thotnot', perKg: '' }], productIds: pf ? [pf.id] : [] }; }
      RF.forId = r.id || 'new'; RF.tryKg = RF.tryKg || '1';
    }
    const ings = D().ingredients.filter(i => !i.deleted);
    const prods = D().products.filter(p => !p.archived && Data.needsBatch(p));
    const live = RF.id ? Data.recipe(RF.id) : null;
    const view = live ? (() => { const c1 = Data.calcRecipe(live, 1, 'prepped'); const pf = App.priceFrom(live); const meats = (live.meats || []).map(id => Data.product(id)).filter(Boolean);
      return `<section class="rhero">${App.pic(live, null, 'rhero-img')}<button class="rback" data-go="#/kitchen" aria-label="Quay lại">${icon('back')}</button><span class="dcode big">${esc(live.code)}</span></section>
        <div class="rhead"><div class="grow"><h1 class="display">${esc(Data.rDisplay(live))}</h1><div class="eyebrow">${esc((live.meatHint || '').toUpperCase())}</div></div>${pf != null ? `<div class="rprice num">${money(pf)}<span>/kg</span></div>` : ''}</div>
        <div class="row wrap small muted" style="gap:16px;margin:6px 0 14px"><span>${icon('clock', 'i')} Ướp ${esc(live.marinate || Data.fmtMin(live.marinateMin))}</span><span>${icon('flame', 'i')} Tâm ≥ ${live.coreTemp}°C</span><span>${icon('scale', 'i')} ${num(c1.total, 2)} g gia vị / kg</span><span class="pill ${live.status === 'duyet' ? 'p-ok' : 'p-warn'}">${live.status === 'duyet' ? 'Đã duyệt vị' : 'Bản thử'}</span></div>
        ${live.desc ? `<p class="lead">${esc(live.desc)}</p>` : ''}
        ${live.altName && !live.sourceVerified ? `<div class="alert warn" style="margin:10px 0">${icon('info')}<div class="grow small">Chưa xác minh nguồn: menu đang hiện “${esc(live.altName)}”. Tên gốc “${esc(live.name)}” dùng khi đã có hồ sơ nguồn.</div></div>` : ''}
        ${live.hidden ? `<div class="alert warn" style="margin:10px 0">${icon('info')}<div class="grow small"><b>Vị này đã ẩn khỏi Menu.</b> ${esc(live.hiddenNote || '')} Đơn và mẻ cũ dùng vị này vẫn tính đủ gia vị.</div>${Data.role !== 'staff' ? `<button class="btn sm" data-act="rUnhide" data-id="${live.id}">Hiện lại</button>` : ''}</div>` : ''}
        <div class="lbl" style="margin:18px 0 10px">Gia vị cho 1 kg đã sơ chế${live.byBase ? ' · nền N (thịt nguyên miếng)' : ''}</div>
        <div class="ingrow-c">${c1.spices.map(x => `<div class="ingc"><span class="ingc-v num">${num(x.need, 2)}<small>g</small></span><span class="ingc-n">${esc(x.name.replace(/ \(.*\)/, ''))}</span></div>`).join('')}</div>
        ${live.byBase ? baseTable(live) : ''}
        ${live.how ? `<div class="card"><h3>Cách dùng vị</h3><p style="margin:0">${esc(live.how)}</p></div>` : ''}
        ${layersCard(live)}
        <div class="acts" style="margin:16px 0 22px">${live.hidden ? '' : `<button class="btn pri lg" data-act="menuOrder" data-id="${live.id}">${icon('doc')}Lên đơn vị này</button>`}<button class="btn lg" data-act="menuCalc" data-id="${live.id}">${icon('scale')}Tính theo kg</button>${meats.length ? `<span class="small muted" style="align-self:center">Dùng cho: ${esc(meats.map(m => m.name).join(', '))}</span>` : ''}</div>`; })() : '';
    return (live ? '' : App.top('Vị mới', 'Định lượng gram theo 1 kg thịt/cá đã sơ chế, để ráo. Mọi gia vị cân bằng gram.', '#/kitchen')) + view + (live ? `<details class="editbox" ${App.st.recipeOpen ? 'open' : ''}><summary>${icon('edit', 'i')} Chỉnh công thức, định lượng và thông tin</summary><div class="acts" style="margin:12px 0"><button class="btn" data-act="rDup">${icon('copy')}Nhân bản</button>${Data.role !== 'staff' ? (live.hidden ? `<button class="btn" data-act="rUnhide" data-id="${live.id}">Hiện lại trên Menu</button>` : `<button class="btn" data-act="rHide" data-id="${live.id}">Ẩn khỏi Menu</button>`) : ''}<button class="btn danger" data-act="rDel">${icon('trash')}Xoá vị</button></div>` : '') +
      `<div class="split" data-dirty><div class="stack">
        <div class="card"><div class="fgrid"><div class="field"><label for="rCode">Mã *</label><input id="rCode" class="input" style="text-transform:uppercase" value="${esc(RF.code || '')}" data-in="rText" data-k="code" placeholder="Ví dụ: SM07"></div>
          <div class="field"><span class="lbl">Dùng cho</span><div class="seg"><button class="${RF.kind === 'thit' || !RF.kind ? 'on' : ''}" data-act="rKind" data-v="thit">Thịt</button><button class="${RF.kind === 'ca' ? 'on' : ''}" data-act="rKind" data-v="ca">Cá</button><button class="${RF.kind === 'chung' ? 'on' : ''}" data-act="rKind" data-v="chung">Thịt & cá</button></div></div>
          <div class="field full"><label for="rName">Tên trên menu *</label><input id="rName" class="input" value="${esc(RF.name)}" data-in="rText" data-k="name" placeholder="Ví dụ: Gà xông lá chanh"></div>
          <div class="field"><label for="rAlt">Tên thay thế khi chưa xác minh nguồn</label><input id="rAlt" class="input" value="${esc(RF.altName || '')}" data-in="rText" data-k="altName" placeholder="Không bắt buộc"></div>
          <div class="field"><span class="lbl">Tình trạng</span><div class="seg"><button class="${RF.status !== 'duyet' ? 'on' : ''}" data-act="rStatus" data-v="thu">Bản thử</button><button class="${RF.status === 'duyet' ? 'on' : ''}" data-act="rStatus" data-v="duyet">Đã duyệt vị</button></div></div>
          <label class="check full"><input type="checkbox" data-ch="rVerified" ${RF.sourceVerified ? 'checked' : ''}><span>Đã xác minh nguồn hàng (dùng tên gốc trên menu)</span></label>
          <div class="field full"><label for="rMeat">Nguyên liệu chính</label><input id="rMeat" class="input" value="${esc(RF.meatHint || '')}" data-in="rText" data-k="meatHint" placeholder="Ví dụ: nạc vai heo đen lai có ít mỡ"></div>
          <div class="field full"><label for="rDesc">Lời trên menu</label><textarea id="rDesc" class="input" rows="2" data-in="rText" data-k="desc">${esc(RF.desc || '')}</textarea></div>
          <div class="field"><label for="rPrep">Tỷ lệ sau sơ chế</label><div class="unit-wrap"><input id="rPrep" class="input" inputmode="decimal" value="${Math.round(RF.prep * 1000) / 10}" data-in="rPct" data-k="prep"><span class="u">%</span></div><div class="hint">kg đã tỉa, ráo / kg sống</div></div>
          <div class="field"><label for="rCook">Tỷ lệ sau nướng</label><div class="unit-wrap"><input id="rCook" class="input" inputmode="decimal" value="${Math.round(RF.cook * 1000) / 10}" data-in="rPct" data-k="cook"><span class="u">%</span></div><div class="hint">kg chín, nguội / kg sơ chế</div></div>
          <div class="field full"><label for="rMar">Thời gian ướp (ghi chú)</label><input id="rMar" class="input" value="${esc(RF.marinate)}" data-in="rText" data-k="marinate" placeholder="Ví dụ: 6–10 giờ ở 0–4°C"></div>
          <div class="field"><label for="rMarMin">Ướp tối thiểu</label><div class="unit-wrap"><input id="rMarMin" class="input" inputmode="numeric" value="${RF.marinateMin || 0}" data-in="rNum" data-k="marinateMin"><span class="u">phút</span></div><div class="hint">App nhắc nếu nướng sớm hơn</div></div>
          <div class="field"><label for="rCore">Nhiệt tâm tối thiểu</label><div class="unit-wrap"><input id="rCore" class="input" inputmode="decimal" value="${RF.coreTemp || 63}" data-in="rNum" data-k="coreTemp"><span class="u">°C</span></div><div class="hint">Heo rừng 74, còn lại 63</div></div></div></div>
        <div class="card"><div class="row between" style="margin-bottom:10px"><h3 style="margin:0">Nguyên liệu (g hoặc ml / 1 kg)</h3><span class="small muted" data-rtot></span></div>
          <div class="stack" style="gap:10px" data-rlines>${rLines(ings)}</div>
          <div class="acts" style="margin-top:12px"><button class="btn sm" data-act="rAdd">${icon('plus')}Thêm nguyên liệu</button><button class="btn sm" data-act="rAddNew">${icon('leaf')}Nguyên liệu mới</button></div></div>
        <div class="card"><h3>Bốn tầng vị</h3><div class="fgrid">${[['dau', 'Hương đầu'], ['giua', 'Hương giữa'], ['nen', 'Hương nền'], ['hau', 'Hậu vị']].map(([k, n]) => `<div class="field"><label for="rL${k}">${n}</label><input id="rL${k}" class="input" value="${esc((RF.layers || {})[k] || '')}" data-in="rLayer" data-k="${k}"></div>`).join('')}</div></div>
        <div class="card"><div class="field"><label for="rSteps">Cách làm</label><textarea id="rSteps" class="input" rows="5" data-in="rText" data-k="steps" placeholder="Các bước, lưu ý nhiệt độ…">${esc(RF.steps)}</textarea></div></div>
      </div><div class="stack">
        <div class="card"><h3>Nguyên liệu chính dùng cho vị này</h3><p class="small muted" style="margin:0 0 10px">Khi lên đơn vị này, chọn được trong các loại sau.</p><div class="stack" style="gap:8px">${prods.filter(p => Data.kindOk({ kind: RF.kind || 'thit' }, p)).map(p => { const other = p.recipeId && p.recipeId !== RF.id ? Data.recipe(p.recipeId) : null; return `<label class="check"><input type="checkbox" data-ch="rProd" value="${p.id}" ${(RF.meats || []).includes(p.id) ? 'checked' : ''}>${dish(p)}<span class="grow">${esc(p.name)}</span></label>`; }).join('')}</div></div>
        <div class="card"><h3>Thử tính</h3><div class="field"><label for="rTry">Cho bao nhiêu kg thịt/cá sống?</label><div class="unit-wrap"><input id="rTry" class="input big" inputmode="decimal" value="${esc(RF.tryKg)}" data-in="rTry"><span class="u">kg</span></div></div><div class="sum" style="margin-top:10px" data-rtry></div></div>
      </div></div>
      <div class="sumbar"><div class="grow small muted">Lưu xong, đơn và mẻ chưa sơ chế tự rã lại theo định lượng mới.</div><button class="btn hide-m" data-go="#/kitchen">Huỷ</button><button class="btn pri lg" data-act="rSave">${icon('check')}Lưu công thức</button></div>${live ? '</details>' : ''}`;
  };
  App.after.recipe = () => rCalc();
  function rLines(ings) {
    return RF.lines.map((l, i) => `<div class="row" style="gap:8px">${l.newName != null ? `<input class="input grow" value="${esc(l.newName)}" placeholder="Tên nguyên liệu mới" data-in="rLineName" data-i="${i}" aria-label="Tên nguyên liệu mới">` : `<select class="input grow" data-ch="rLineIng" data-i="${i}" aria-label="Nguyên liệu dòng ${i + 1}">${ings.map(g => `<option value="${g.id}" ${g.id === l.ingredientId ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>`}
      <div class="unit-wrap" style="width:130px;flex:none"><input class="input num" style="text-align:right" inputmode="decimal" value="${l.perKg === '' ? '' : num(l.perKg, 3)}" placeholder="0" data-in="rLineQty" data-i="${i}" aria-label="Định lượng dòng ${i + 1}"><span class="u">${esc(l.newName != null ? 'g' : (Data.ingredient(l.ingredientId) || {}).unit || 'g')}</span></div>
      <button class="icon-btn" data-act="rRm" data-i="${i}" aria-label="Bỏ dòng">${icon('x')}</button></div>`).join('');
  }
  function rRedraw() { document.querySelector('[data-rlines]').innerHTML = rLines(D().ingredients.filter(i => !i.deleted)); rCalc(); App.dirty = true; }
  function rCalc() {
    const tot = RF.lines.reduce((a, l) => a + (Number(l.perKg) || 0), 0);
    const t = document.querySelector('[data-rtot]'); if (t) t.textContent = 'Tổng ' + num(tot, 2) + ' / kg';
    const box = document.querySelector('[data-rtry]'); if (!box) return;
    const r = Data.parseNum(RF.tryKg); if (!r.ok) { box.innerHTML = `<div class="err-msg">${esc(r.error)}</div>`; return; }
    const prepped = r.value * RF.prep;
    box.innerHTML = `<div><span class="muted">Sau sơ chế</span><span>${num(prepped, 3)} kg</span></div><div><span class="muted">Thành phẩm dự kiến</span><span class="bold">${num(prepped * RF.cook, 3)} kg</span></div>` + RF.lines.filter(l => Number(l.perKg) > 0).map(l => { const i = Data.ingredient(l.ingredientId); return `<div><span>${esc(l.newName != null ? l.newName || 'Nguyên liệu mới' : i ? i.name : '?')}</span><span class="bold">${num(prepped * l.perKg, 1)} ${esc(i ? i.unit : 'g')}</span></div>`; }).join('');
  }
  document.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('editbox')) App.st.recipeOpen = e.target.open; }, true);
  INP.rText = (el) => { RF[el.dataset.k] = el.value; };
  INP.rLayer = (el) => { RF.layers = RF.layers || {}; RF.layers[el.dataset.k] = el.value; };
  ACT.rKind = (el) => { RF.kind = el.dataset.v; RF.meats = (RF.meats || []).filter(id => Data.kindOk(RF, Data.product(id))); App._keep = true; const keep = App.dirty; App.render(); App.dirty = true || keep; };
  ACT.rStatus = (el) => { RF.status = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); App.dirty = true; };
  CHG.rVerified = (el) => { RF.sourceVerified = el.checked; };
  INP.rNum = (el) => { const r = Data.parseNum(el.value); el.classList.toggle('err', !r.ok); if (r.ok) RF[el.dataset.k] = r.value; };
  INP.rPct = (el) => { const r = Data.parseNum(el.value); const ok = r.ok && r.value > 0 && r.value <= 100; el.classList.toggle('err', !ok); if (ok) { RF[el.dataset.k] = r.value / 100; rCalc(); } };
  INP.rTry = (el) => { RF.tryKg = el.value; rCalc(); };
  INP.rLineQty = (el) => { const r = Data.parseNum(el.value); el.classList.toggle('err', !!el.value && !r.ok); RF.lines[Number(el.dataset.i)].perKg = r.ok ? r.value : ''; rCalc(); };
  INP.rLineName = (el) => { RF.lines[Number(el.dataset.i)].newName = el.value; };
  CHG.rLineIng = (el) => { RF.lines[Number(el.dataset.i)].ingredientId = el.value; rRedraw(); };
  CHG.rProd = (el) => { RF.meats = el.checked ? [...new Set([...(RF.meats || []), el.value])] : (RF.meats || []).filter(x => x !== el.value); };
  ACT.rAdd = () => { const used = new Set(RF.lines.map(l => l.ingredientId)); const free = D().ingredients.find(i => !i.deleted && !used.has(i.id)); RF.lines.push({ ingredientId: free ? free.id : D().ingredients[0].id, perKg: '' }); rRedraw(); };
  ACT.rAddNew = () => { RF.lines.push({ ingredientId: null, newName: '', perKg: '' }); rRedraw(); const ins = document.querySelectorAll('[data-in="rLineName"]'); if (ins.length) ins[ins.length - 1].focus(); };
  ACT.rRm = (el) => { RF.lines.splice(Number(el.dataset.i), 1); rRedraw(); };
  ACT.rSave = (btn) => run(btn, () => {
    UI.clearErr(document.getElementById('main'));
    if (!String(RF.name).trim()) { UI.fieldErr(document.getElementById('rName'), 'Nhập tên công thức.'); throw new Error('Nhập tên công thức.'); }
    if (!String(RF.code || '').trim()) { UI.fieldErr(document.getElementById('rCode'), 'Nhập mã công thức.'); throw new Error('Nhập mã công thức.'); }
    const rc = Actions.saveRecipe({ id: RF.id, code: RF.code, kind: RF.kind || 'thit', group: RF.group || 'khac', altName: RF.altName, meatHint: RF.meatHint, desc: RF.desc, layers: RF.layers, status: RF.status, sourceVerified: RF.sourceVerified, meats: RF.meats || [], name: RF.name, prep: RF.prep, cook: RF.cook, marinate: RF.marinate, marinateMin: RF.marinateMin, coreTemp: RF.coreTemp, steps: RF.steps, note: RF.note, lines: RF.lines.filter(l => l.ingredientId || (l.newName && l.newName.trim())).map(l => ({ ingredientId: l.ingredientId, newName: l.newName, perKg: Number(l.perKg) })) });
    RF = null; App.dirty = false; App.go('#/recipe/' + rc.id); return rc;
  }, (rc) => 'Đã lưu công thức ' + rc.name);
  ACT.rDup = (btn) => run(btn, () => { const c = Actions.duplicateRecipe(RF.id); RF = null; App.dirty = false; App.go('#/recipe/' + c.id); return c; }, 'Đã nhân bản — sửa tên rồi lưu');
  ACT.rDel = async () => {
    const id = RF.id; const ps = D().products.filter(p => p.recipeId === id);
    if (!(await confirm({ title: 'Xoá công thức "' + RF.name + '"?', message: ps.length ? 'Các món sẽ thành "chưa có công thức": ' + ps.map(p => p.name).join(', ') + '.' : 'Không món nào đang dùng.', ok: 'Xoá', danger: true }))) return;
    Actions.deleteRecipe(id); App.dirty = false; ks.tab = 'recipes'; App.go('#/kitchen');
    toast('Đã xoá công thức', { action: 'Hoàn tác', onAction: () => { Actions.deleteRecipe(id, true); App.refresh(); } });
  };

  /* Nguyên liệu */
  function ingTab() {
    const list = D().ingredients.filter(i => !i.deleted);
    return `<div class="row between" style="margin-bottom:12px"><span class="muted">${list.length} nguyên liệu</span><button class="btn pri" data-act="ingEdit">${icon('plus')}Thêm nguyên liệu</button></div>
      <div class="list">${list.map(i => { const used = D().recipes.filter(r => !r.deleted && r.lines.some(l => l.ingredientId === i.id)); return `<button class="li" data-act="ingEdit" data-id="${i.id}"><span class="dish d-khac">${icon('leaf')}</span><div class="grow"><div class="t">${esc(i.name)}</div><div class="s">Đơn vị ${esc(i.unit)}${i.price ? ' · ' + money(i.price) + '/' + (i.unit === 'ml' ? 'lít' : 'kg') : ''} · ${used.length ? 'dùng trong ' + used.length + ' công thức' : 'chưa dùng'}</div></div>${icon('chev', 'chev')}</button>`; }).join('')}</div>`;
  }
  ACT.ingEdit = (el) => {
    const i = el.dataset.id ? Data.ingredient(el.dataset.id) : null;
    const ctx = sheet({ title: i ? 'Sửa nguyên liệu' : 'Nguyên liệu mới', id: 'ing', body: `<div class="fgrid"><div class="field full"><label for="iName">Tên *</label><input id="iName" class="input" value="${esc(i ? i.name : '')}" autofocus></div><div class="field"><label for="iUnit">Đơn vị cân</label><select id="iUnit" class="input">${['g', 'ml'].map(u => `<option ${i && i.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div><div class="field"><label for="iPrice">Giá mua (đ / kg hoặc lít)</label><input id="iPrice" class="input" inputmode="numeric" value="${i && i.price ? i.price.toLocaleString('vi-VN') : ''}" placeholder="Không bắt buộc"></div><div class="field full"><label for="iNote">Ghi chú</label><input id="iNote" class="input" value="${esc(i ? i.note : '')}" placeholder="Nhãn hiệu, nơi mua…"></div></div>`,
      foot: `${i ? `<button class="btn danger" data-act="ingDel" data-id="${i.id}">${icon('trash')}Xoá</button>` : ''}<button class="btn pri" data-act="ingSave" data-id="${i ? i.id : ''}">Lưu</button>` });
    App.st.ing = ctx;
  };
  ACT.ingSave = (btn) => run(btn, () => { const ctx = App.st.ing; const $ = s => ctx.el.querySelector(s); const pr = Data.parseMoney($('#iPrice').value); if (!pr.ok) { UI.fieldErr($('#iPrice'), pr.error); throw new Error(pr.error); } if (!$('#iName').value.trim()) { UI.fieldErr($('#iName'), 'Nhập tên.'); throw new Error('Nhập tên nguyên liệu.'); } const x = Actions.saveIngredient({ id: btn.dataset.id || null, name: $('#iName').value, unit: $('#iUnit').value, price: pr.value, note: $('#iNote').value }); ctx.close(true); App.refresh(); return x; }, 'Đã lưu nguyên liệu');
  ACT.ingDel = async (btn) => { const id = btn.dataset.id; try { Actions.deleteIngredient(id); } catch (e) { return err(e.message); } App.st.ing.close(true); App.refresh(); toast('Đã xoá nguyên liệu', { action: 'Hoàn tác', onAction: () => { Actions.deleteIngredient(id, true); App.refresh(); } }); };

  /* Món bán */
  function prodTab() {
    const groups = [['thit', 'Thịt'], ['ca', 'Cá'], ['khac', 'Món kèm (rượu, đồ uống…)']];
    return `<div class="row between" style="margin-bottom:12px"><span class="muted">Nguyên liệu chính · giá bếp lo đ/kg thành phẩm · khách mang đ/kg lúc nhận</span><button class="btn pri" data-act="pEdit">${icon('plus')}Thêm món</button></div>` +
      groups.map(([k, n]) => { const l = D().products.filter(p => p.kind === k); if (!l.length) return ''; return `<div class="lbl" style="margin:16px 4px 8px">${n}</div><div class="list">${l.map(p => { const rc = Data.recipeOf(p); return `<button class="li" data-act="pEdit" data-id="${p.id}" style="${p.archived ? 'opacity:.55' : ''}">${dish(p)}<div class="grow"><div class="t">${esc(p.name)}${p.archived ? ' · <span class="pill p-muted">Ngừng bán</span>' : ''}</div><div class="s">${money(p.price)}/${esc(p.unit)}${Data.needsBatch(p) ? ' · công làm ' + money(p.fee) + '/kg' : ''}</div></div>${Data.needsBatch(p) ? (rc ? `<span class="pill p-ok">${esc(D().recipes.filter(r => !r.deleted && (r.meats || []).includes(p.id)).map(r => r.code).join(' · ') || rc.code)}</span>` : '<span class="pill p-warn">Chưa có vị mặc định</span>') : ''}${icon('chev', 'chev')}</button>`; }).join('')}</div>`; }).join('');
  }
  ACT.pEdit = (el) => {
    const p = el.dataset.id ? Data.product(el.dataset.id) : null; const rs = D().recipes.filter(r => !r.deleted && (!r.hidden || (p && p.recipeId === r.id)));
    const kind = p ? p.kind : 'thit';
    const ctx = sheet({ title: p ? 'Sửa món' : 'Món mới', id: 'prod', body: `<div class="fgrid"><div class="field full"><label for="pName">Tên món *</label><input id="pName" class="input" value="${esc(p ? p.name : '')}" autofocus></div>
      <div class="field full"><span class="lbl">Loại</span><div class="seg" data-pkind>${[['thit', 'Thịt'], ['ca', 'Cá'], ['khac', 'Món kèm']].map(([k, n]) => `<button class="${kind === k ? 'on' : ''}" data-act="pKind" data-v="${k}">${n}</button>`).join('')}</div></div>
      <div class="field"><label for="pPrice" data-plbl>Giá bán (đ/${kind === 'khac' ? 'đơn vị' : 'kg'})</label><input id="pPrice" class="input" inputmode="numeric" value="${p && p.price ? p.price.toLocaleString('vi-VN') : ''}"></div>
      <div class="field" data-pmeat><label for="pFee">Công làm nguyên liệu khách (đ/kg)</label><input id="pFee" class="input" inputmode="numeric" value="${p && p.fee ? p.fee.toLocaleString('vi-VN') : ''}"></div>
      <div class="field hidden" data-pother><label for="pUnit">Đơn vị</label><input id="pUnit" class="input" value="${esc(p && p.kind === 'khac' ? p.unit : 'chai')}"></div>
      <div class="field full" data-pmeat><label for="pRc">Vị mặc định khi lên đơn</label><select id="pRc" class="input"><option value="">— Chưa có vị mặc định —</option>${rs.map(r => `<option value="${r.id}" ${p && p.recipeId === r.id ? 'selected' : ''}>${esc(Data.rLabel(r))} (${r.kind === 'ca' ? 'cá' : r.kind === 'chung' ? 'thịt & cá' : 'thịt'})</option>`).join('')}</select><div class="hint">Khi lên đơn vẫn chọn được mã vị khác cùng loại thịt/cá.</div></div></div>`,
      foot: `${p ? `<button class="btn ${p.archived ? '' : 'danger'}" data-act="pArch" data-id="${p.id}">${p.archived ? 'Bán lại' : 'Ngừng bán'}</button>` : ''}<button class="btn pri" data-act="pSave" data-id="${p ? p.id : ''}">Lưu</button>` });
    App.st.prod = { ctx, kind }; pKindUpd();
  };
  function pKindUpd() { const { ctx, kind } = App.st.prod; ctx.el.querySelectorAll('[data-pmeat]').forEach(e => e.classList.toggle('hidden', kind === 'khac')); ctx.el.querySelector('[data-pother]').classList.toggle('hidden', kind !== 'khac'); ctx.el.querySelector('[data-plbl]').textContent = `Giá bán (đ/${kind === 'khac' ? 'đơn vị' : 'kg'})`; }
  ACT.pKind = (el) => { App.st.prod.kind = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); App.st.prod.ctx.dirty = true; pKindUpd(); };
  ACT.pSave = (btn) => run(btn, () => { const { ctx, kind } = App.st.prod; const $ = s => ctx.el.querySelector(s); const pr = Data.parseMoney($('#pPrice').value), fe = Data.parseMoney($('#pFee').value); if (!pr.ok) { UI.fieldErr($('#pPrice'), pr.error); throw new Error(pr.error); } if (!fe.ok) { UI.fieldErr($('#pFee'), fe.error); throw new Error(fe.error); } if (!$('#pName').value.trim()) { UI.fieldErr($('#pName'), 'Nhập tên món.'); throw new Error('Nhập tên món.'); } const x = Actions.saveProduct({ id: btn.dataset.id || null, name: $('#pName').value, kind, price: pr.value, fee: fe.value, unit: $('#pUnit').value, recipeId: $('#pRc').value }); ctx.close(true); App.refresh(); return x; }, (x) => Data.needsBatch(x) && !x.recipeId ? 'Đã lưu. Món này chưa có vị mặc định.' : 'Đã lưu món');
  ACT.pArch = (btn) => run(btn, () => { const p = Data.product(btn.dataset.id); Actions.archiveProduct(p.id, !p.archived); App.st.prod.ctx.close(true); App.refresh(); }, 'Đã cập nhật');

  /* Khách hàng */
  function custTab() {
    const q = ks.q.trim().toLowerCase();
    const list = D().customers.filter(c => !c.deleted && (!q || ((c.code || '') + ' ' + c.name + ' ' + c.phone + ' ' + c.address).toLowerCase().includes(q)));
    return `<div class="row wrap" style="margin-bottom:12px"><div class="search grow">${icon('search')}<input class="input" type="search" placeholder="Mã KH, tên, số điện thoại…" value="${esc(ks.q)}" data-in="kQ" aria-label="Tìm khách"></div><button class="btn pri" data-act="cEdit">${icon('plus')}Thêm khách</button></div>
      <div class="list" data-clist>${list.map(custRow).join('') || App.empty('Không có khách.', 'user')}</div>`;
  }
  function custRow(c) { const os = Data.liveOrders().filter(o => o.customerId === c.id && !o.cancelled); const due = os.reduce((a, o) => a + Data.orderSum(o).due, 0); return `<button class="li" data-act="cEdit" data-id="${c.id}"><span class="dish d-thit" style="border-radius:50%">${icon('user')}</span><div class="grow"><div class="t">${c.code ? `<span class="kcode">${esc(c.code)}</span> ` : ""}${esc(c.name)}</div><div class="s">${esc(c.phone || 'Chưa có số')} · ${os.length} đơn${c.note ? ' · ' + esc(c.note) : ''}</div></div>${due ? `<span class="pill p-bad">Còn ${money(due)}</span>` : ''}${icon('chev', 'chev')}</button>`; }
  INP.kQ = (el) => { ks.q = el.value; const q = ks.q.trim().toLowerCase(); document.querySelector('[data-clist]').innerHTML = D().customers.filter(c => !c.deleted && (!q || ((c.code || '') + ' ' + c.name + ' ' + c.phone + ' ' + c.address).toLowerCase().includes(q))).map(custRow).join('') || App.empty('Không có khách.', 'user'); };
  ACT.cEdit = (el) => {
    const c = el.dataset.id ? Data.customer(el.dataset.id) : null;
    const os = c ? Data.liveOrders().filter(o => o.customerId === c.id) : [];
    const ctx = sheet({ title: c ? c.name : 'Khách mới', id: 'cust', body: `<div class="fgrid"><div class="field full"><label for="cName">Tên *</label><input id="cName" class="input" value="${esc(c ? c.name : '')}" autofocus></div><div class="field"><label for="cPhone">Số điện thoại</label><input id="cPhone" class="input" inputmode="tel" value="${esc(c ? c.phone : '')}"></div><div class="field"><label for="cAddr">Địa chỉ</label><input id="cAddr" class="input" value="${esc(c ? c.address : '')}"></div><div class="field full"><label for="cNote">Ghi chú</label><input id="cNote" class="input" value="${esc(c ? c.note : '')}" placeholder="Khẩu vị, ngày hay lấy…"></div></div>
      ${os.length ? `<div><div class="lbl" style="margin-bottom:8px">Đơn của khách</div><div class="list">${os.slice(0, 6).map(App.orderCard).join('')}</div></div>` : ''}`,
      foot: `${c ? `<button class="btn danger" data-act="cDel" data-id="${c.id}">${icon('trash')}Xoá</button><button class="btn" data-act="cOrder" data-id="${c.id}">${icon('doc')}Lên đơn</button>` : ''}<button class="btn pri" data-act="cSave" data-id="${c ? c.id : ''}">Lưu</button>`, wide: os.length > 0 });
    App.st.cust = ctx;
  };
  ACT.cSave = (btn) => run(btn, () => { const ctx = App.st.cust; const $ = s => ctx.el.querySelector(s); UI.clearErr(ctx.el); if (!$('#cName').value.trim()) { UI.fieldErr($('#cName'), 'Nhập tên.'); throw new Error('Nhập tên khách.'); } let x; try { x = Actions.saveCustomer({ id: btn.dataset.id || null, name: $('#cName').value, phone: $('#cPhone').value, address: $('#cAddr').value, note: $('#cNote').value }); } catch (e) { if (/điện thoại/.test(e.message)) UI.fieldErr($('#cPhone'), e.message); throw e; } ctx.close(true); App.refresh(); return x; }, 'Đã lưu khách');
  ACT.cDel = async (btn) => { const id = btn.dataset.id; const c = Data.customer(id); if (!(await confirm({ title: 'Xoá khách ' + c.name + '?', message: 'Các đơn cũ vẫn giữ tên khách.', ok: 'Xoá', danger: true }))) return; Actions.deleteCustomer(id); App.st.cust.close(true); App.refresh(); toast('Đã xoá khách', { action: 'Hoàn tác', onAction: () => { Actions.deleteCustomer(id, true); App.refresh(); } }); };
  ACT.cOrder = (btn) => { App.st.prefill = { customerId: btn.dataset.id }; App.st.cust.close(true); App.go('#/order-new'); };

  /* Dữ liệu */
  function dataTab() {
    const s = D();
    if (Data.role === 'staff') return `<div class="card">${App.empty('Mục Dữ liệu (sao lưu, khôi phục, xoá dữ liệu) chỉ dành cho admin. Đăng nhập bằng mã admin để dùng.', 'lock')}</div>`;
    return `<div class="grid g2">
      ${s.demo !== false ? `<div class="card" style="grid-column:1/-1;border:2px solid var(--c-terra)"><h3>Bắt đầu dùng thật</h3><p class="muted small" style="margin-top:0">Đang có đơn và mẻ mẫu để thử. Bấm để xoá toàn bộ đơn, mẻ mẫu. Giữ nguyên Menu, công thức, nguyên liệu, giá và danh bạ khách.</p><button class="btn pri" data-act="dFresh">Xoá đơn & mẻ mẫu, bắt đầu</button></div>` : ''}
      <div class="card"><h3>${icon('db', 'i')} Đồng bộ nhiều máy</h3><p class="muted small" style="margin-top:0">${window.Sync && Sync.enabled ? 'Dữ liệu dùng chung qua máy chủ Supabase. Mọi máy đăng nhập bằng mã PIN đều thấy cùng đơn, mẻ, khách. Tự đồng bộ mỗi 20 giây và khi mở app; mất mạng vẫn dùng được, có mạng lại tự gửi.' : 'Chưa nối máy chủ — dữ liệu chỉ nằm trên máy này.'}</p>
        <div class="row wrap" style="gap:10px"><span data-sync class="syncpill t-${window.Sync ? Sync.tone() : 'muted'}">${esc(window.Sync ? Sync.label() : '')}</span>${window.Sync && Sync.enabled ? `<button class="btn sm" data-act="dSync">${icon('undo')}Đồng bộ ngay</button>` : ''}</div></div>
      <div class="card"><h3>${icon('db', 'i')} Sao lưu</h3><p class="muted small" style="margin-top:0">Dữ liệu đang lưu trên trình duyệt của máy này (lưu lần cuối ${esc(when(s.savedAt))}). Nên sao lưu mỗi cuối tuần, gửi qua Zalo cho chính mình.</p>
        <div class="acts"><button class="btn pri" data-act="dCopy">${icon('copy')}Sao chép dữ liệu</button><button class="btn" data-act="dDown">${icon('download')}Tải tệp sao lưu</button></div></div>
      <div class="card"><h3>${icon('undo', 'i')} Khôi phục</h3><div class="field"><label for="dPaste">Dán nội dung sao lưu</label><textarea id="dPaste" class="input" rows="3" placeholder="Dán đoạn đã sao chép vào đây"></textarea></div><div class="acts" style="margin-top:10px"><button class="btn" data-act="dImport">Khôi phục từ nội dung dán</button><button class="btn danger" data-act="dReset">Nạp lại dữ liệu mẫu</button></div></div>
      <div class="card"><h3>Tổng quan</h3><div class="sum"><div><span>Đơn</span><span>${Data.liveOrders().length}</span></div><div><span>Mẻ</span><span>${Data.liveBatches().length}</span></div><div><span>Công thức</span><span>${s.recipes.filter(r => !r.deleted).length}</span></div><div><span>Nguyên liệu</span><span>${s.ingredients.filter(i => !i.deleted).length}</span></div><div><span>Khách</span><span>${s.customers.filter(c => !c.deleted).length}</span></div></div></div>
      <div class="card"><h3>Cài lên điện thoại</h3><p class="muted small" style="margin:0">iPhone: mở bằng Safari → Chia sẻ → Thêm vào MH chính. Android: Chrome → ⋮ → Cài đặt ứng dụng. Dùng được cả khi mất mạng.</p></div></div>`;
  }
  ACT.dFresh = async () => { if (!(await confirm({ title: 'Xoá đơn & mẻ mẫu?', message: 'Toàn bộ đơn và mẻ bị xoá trên MỌI máy dùng chung. Vị, nguyên liệu, khách giữ nguyên. Nên sao lưu trước nếu đã nhập đơn thật.', ok: 'Xoá và bắt đầu', danger: true }))) return; try { Actions.startFresh(); toast('Đã xoá dữ liệu mẫu. Bắt đầu lên đơn thật!'); App.refresh(); } catch (e) { err(e.message); } };
  ACT.dSync = async (el) => { el.disabled = true; await Sync.syncNow(); el.disabled = false; toast(Sync.state.status === 'ok' ? 'Đã đồng bộ' : Sync.label()); };
  ACT.dCopy = async () => { const t = JSON.stringify(D()); try { await navigator.clipboard.writeText(t); toast('Đã sao chép ' + Math.round(t.length / 1024) + ' KB dữ liệu'); } catch (e) { const ta = document.getElementById('dPaste'); ta.value = t; ta.select(); toast('Đã đưa dữ liệu vào ô bên cạnh — bấm giữ để sao chép'); } };
  ACT.dDown = () => { if (!UI.download('khoi-bep-nha-' + Data.today() + '.json', JSON.stringify(D(), null, 1))) err('Trình duyệt chặn tải tệp. Dùng "Sao chép dữ liệu".'); else toast('Đã tạo tệp sao lưu'); };
  ACT.dImport = async () => { const v = document.getElementById('dPaste').value.trim(); if (!v) return err('Dán nội dung sao lưu trước.'); if (!(await confirm({ title: 'Thay toàn bộ dữ liệu?', message: 'Dữ liệu trên mọi máy dùng chung sẽ bị thay bằng bản dán vào.', ok: 'Khôi phục', danger: true }))) return; try { Actions.importData(v); toast('Đã khôi phục dữ liệu'); App.refresh(); } catch (e) { err(e.message); } };
  ACT.dReset = async () => { if (!(await confirm({ title: 'Nạp lại dữ liệu mẫu?', message: 'Mọi đơn, mẻ, công thức hiện tại sẽ bị xoá trên mọi máy dùng chung.', ok: 'Nạp lại', danger: true }))) return; Actions.resetDemo(); toast('Đã nạp dữ liệu mẫu'); App.refresh(); };
})();
