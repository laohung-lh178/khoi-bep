/* Bếp Khói Nhà — màn Xông thử: tính gia vị + dăm + lịch, phiếu mẻ thử theo thời gian thực, 31 quy cách, hướng dẫn. */
(function () {
  'use strict';
  const { icon, esc, num, toast, err, confirm } = UI;
  const { ACT, INP, CHG, screens } = App;
  const S = Smoke;
  const now = () => Data.nowLocal();
  const hm = (dt) => dt ? dt.slice(11, 16) + ' ' + dt.slice(8, 10) + '/' + dt.slice(5, 7) : '—';
  const g3 = (x) => x > 0 && x < 0.0005 ? '< 0,001' : num(x, 3);
  const vibeName = (k) => S.VIBES[k] ? S.VIBES[k].name : k;
  const left = (at) => { if (!at) return ''; const m = S.mins(now(), at); return m >= 0 ? 'còn ' + S.fmtM(m) : 'đã quá ' + S.fmtM(-m); };
  const ts = App.st.trial = { tab: 'run', cut: 'H01', sm: 'SM01', kg: '1', heat: 1, start: '', plan: null, showDel: false };
  const dtInput = (id, val, label) => `<div class="field"><label for="${id}">${label}</label><input id="${id}" class="input" type="datetime-local" value="${esc(val || now())}"></div>`;
  const val = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
  const chk = (id) => { const el = document.getElementById(id); return !!(el && el.checked); };

  /* ---------- Thẻ ở Hôm nay ---------- */
  App.trialToday = function () {
    const act = S.list().filter(S.isActive);
    if (!act.length) return `<button class="trialcta" data-go="#/trial">${icon('clock')}<span class="grow"><b>Xông thử 1 kg</b><span class="small">Ướp lạnh → hong se → xông sồi → nghỉ. Tính gia vị, dăm và lịch theo 31 quy cách.</span></span>${icon('right')}</button>`;
    return `<div class="card trialnow"><div class="row between wrap" style="gap:8px"><h3 style="margin:0">${icon('clock', 'i')} Mẻ thử đang chạy</h3><a href="#/trial">Xem tất cả</a></div>${act.slice(0, 3).map(t => { const n = S.next(t); const cu = S.current(t); const step = cu.steps[cu.i]; return `<button class="trow" data-go="#/trial/${t.id}"><span class="tcode">${esc(t.code)}</span><span class="grow"><b>${esc(t.cut)} × ${esc(t.sm)} · ${num(t.kg, 3)} kg</b><span class="small">${esc(step ? step.title : '')}: ${esc(n.text)}</span></span>${n.at ? `<span class="tdue ${n.at <= now() ? 'late' : ''}">${esc(n.at.slice(11, 16))}<small>${esc(left(n.at))}</small></span>` : ''}</button>`; }).join('')}</div>`;
  };

  /* ---------- Màn danh sách ---------- */
  screens.trial = function () {
    const T = [['run', 'Phiếu mẻ thử'], ['calc', 'Tính & lên lịch'], ['cuts', '31 quy cách'], ['guide', 'Hướng dẫn']];
    const body = { run: runTab, calc: calcTab, cuts: cutsTab, guide: guideTab }[ts.tab]();
    return App.top('Xông thử 1 kg', 'Ướp lạnh, hong se, xông sồi và nghỉ thịt · bản tổng hợp 27/12/2026. Bộ thử tại bếp, tách riêng với mẻ bán; công thức dùng chung với Menu 4 vị.', '', `<button class="btn pri" data-act="tNewTab">${icon('plus')}Phiếu mới</button>`, 'MẺ THỬ · TỦ ĐIỆN 35–120°C') +
      `<div class="seg" style="margin-bottom:16px" role="tablist">${T.map(([k, n]) => `<button role="tab" aria-selected="${ts.tab === k}" class="${ts.tab === k ? 'on' : ''}" data-act="tTab" data-k="${k}">${n}</button>`).join('')}</div>${body}`;
  };
  ACT.tTab = (el) => { ts.tab = el.dataset.k; App.refresh(); };
  ACT.tNewTab = () => { ts.tab = 'calc'; App.refresh(); setTimeout(() => { const x = document.getElementById('tCut'); if (x) x.focus(); }, 30); };

  function runTab() {
    const all = S.list(); const act = all.filter(S.isActive); const done = all.filter(t => !S.isActive(t)); const del = Data.state.trials.filter(t => t.deleted);
    const row = (t) => { const cu = S.current(t); const n = S.next(t); const c = S.cut(t.cut); const step = cu.steps[cu.i]; return `<button class="trow" data-go="#/trial/${t.id}"><span class="tcode">${esc(t.code)}</span><span class="grow"><b>${esc(c ? c.name : t.cut)}</b><span class="small">${esc(t.cut)} × ${esc(t.sm)} ${esc(vibeName(t.sm))} · ${num(t.kg, 3)} kg${t.who ? ' · ' + esc(t.who) : ''}</span><span class="small">${cu.key === 'done' ? (t.coolHold ? '<b style="color:var(--bad)">Giữ lại, không xuất</b> · ' : 'Đã xong · ') + 'tạo ' + esc(hm(t.createdAt)) : esc((step ? step.title + ': ' : '') + n.text)}</span></span>${n.at && cu.key !== 'done' ? `<span class="tdue ${n.at <= now() ? 'late' : ''}">${esc(n.at.slice(11, 16))}<small>${esc(left(n.at))}</small></span>` : ''}</button>`; };
    return `<div class="stack">${App.alarmCard ? App.alarmCard() : ''}${act.length ? `<div class="card"><h3>Đang chạy · ${act.length}</h3>${act.map(row).join('')}</div>` : `<div class="card">${App.empty('Chưa có phiếu mẻ thử nào đang chạy.', 'clock', `<button class="btn pri" style="margin-top:12px" data-act="tNewTab">${icon('plus')}Tính gia vị và tạo phiếu</button>`)}</div>`}
      ${done.length ? `<div class="card"><h3>Đã xong · ${done.length}</h3>${done.map(row).join('')}</div>` : ''}
      ${del.length ? `<details class="card"><summary class="bold">Đã xoá · ${del.length}</summary>${del.map(t => `<div class="row between wrap" style="gap:8px;margin-top:8px"><span>${esc(t.code)} · ${esc(t.cut)} × ${esc(t.sm)}</span><button class="btn sm" data-act="tRestore" data-id="${t.id}">${icon('undo')}Khôi phục</button></div>`).join('')}</details>` : ''}
      <div class="alert warn">${icon('alert')}<div class="grow small"><b>Trước khi xông thịt</b>Chỉ vận hành ngoài trời, nơi khô thoáng. Cần đo nhiệt không khí ngang vỉ và nhiệt tâm thịt: màn hình tủ không cho biết nhiệt tâm. Chưa có đầu dò thì chỉ thử máy trống theo hướng dẫn hãng. Lượng dăm và thời gian là thông số thử cảm quan của Bếp.</div></div></div>`;
  }
  ACT.tRestore = (el) => { const r = S.A.restore(el.dataset.id); if (!r.ok) return err(r.error); toast('Đã khôi phục phiếu'); App.refresh(); };

  /* ---------- Tính & lên lịch ---------- */
  const cutOptions = (sel) => Object.entries(S.GROUPS).map(([g, gn]) => `<optgroup label="${esc(gn)}">${S.CUTS.filter(c => c.group === g).map(c => `<option value="${c.code}" ${c.code === sel ? 'selected' : ''}>${c.code} · ${esc(c.name)}</option>`).join('')}</optgroup>`).join('');
  function planOf() { const c = S.cut(ts.cut); if (!ts.plan || ts.plan.cut !== ts.cut) ts.plan = { cut: ts.cut, ...S.defaultPlan(ts.cut) }; return c ? ts.plan : null; }
  function calcTab() {
    const c = S.cut(ts.cut); const p = planOf(); if (!ts.start) ts.start = now(); const ed = ts.editing && S.get(ts.editing);
    const hrs = (m) => String(Math.round(m / 6) / 10).replace('.', ',');
    const pf = (k, label, r) => r ? `<div class="field"><label for="tp_${k}">${label} <span class="xs muted">khung ${esc(S.fmtR(r))}</span></label><div class="unit-wrap"><input id="tp_${k}" class="input num" inputmode="decimal" value="${esc(hrs(p[k]))}" data-in="tPlan" data-k="${k}"><span class="u">giờ</span></div></div>` : '';
    return `<div class="split"><div class="stack"><div class="card"><h3>Chọn quy cách và vị</h3>
        <div class="field"><label for="tCut">Phần cắt (mục 4)</label><select id="tCut" class="input" data-ch="tCut">${cutOptions(ts.cut)}</select><div class="hint">${esc(c.rub)} Nền <b>${c.base}</b> · ưu tiên ${c.sm} · cài ${c.setC}°C.</div></div>
        <span class="lbl" style="display:block;margin-top:14px">Vị (mục 2.2)</span><div class="vpick">${S.VIBE_KEYS.map(k => { const v = S.VIBES[k]; const w = S.woodFor(ts.cut, k); return `<button class="vopt ${ts.sm === k ? 'on' : ''}" data-act="tSm" data-v="${k}" aria-pressed="${ts.sm === k}"><b class="code">${k}${c.sm === k ? ' · ưu tiên' : ''}</b><b>${esc(v.name)}</b><span class="xs">${esc(v.layer)}</span><span class="xs muted">Dăm tối đa ${w.max} g/lượt</span></button>`; }).join('')}</div>
        <div class="fgrid" style="margin-top:14px"><div class="field"><label for="tKg">Kg sau sơ chế, thấm ráo</label><div class="unit-wrap"><input id="tKg" class="input big num" inputmode="decimal" value="${esc(ts.kg)}" data-in="tKg"><span class="u">kg</span></div><div class="err-msg" data-tkerr></div></div>
          <div class="field"><span class="lbl">Mức cay (chỉ ớt bột, ớt vảy)</span><div class="seg wrapseg">${S.HEAT.map(h => `<button class="${ts.heat === h ? 'on' : ''}" data-act="tHeat" data-v="${h}">${String(h).replace('.', ',')}×</button>`).join('')}</div></div></div>
        <div class="chips" style="margin-top:8px">${['0,25', '0,5', '0,75', '1', '1,2', '1,5', '2'].map(v => `<button class="chip plain" data-act="tKgQ" data-v="${v}">${v} kg</button>`).join('')}</div></div>
      <div class="card" data-tout></div></div>
      <div class="stack"><div class="card"><h3>Lịch thao tác</h3>${c.base === 'B' ? '<p class="small muted" style="margin:0 0 8px">Xương bỏ qua ướp và hong.</p>' : ''}
        <div class="fgrid">${pf('baseMin', c.twoStage ? 'Ướp nền' : 'Ướp lạnh', S.stageRange(c, 'base'))}${pf('aromaMin', 'Thêm hương', S.stageRange(c, 'aroma'))}${pf('hongMin', 'Hong lạnh', S.stageRange(c, 'hong'))}</div>
        ${dtInput('tStart', ts.start, c.base === 'B' ? 'Giờ khởi động tủ' : 'Giờ bắt đầu ướp')}<div class="err-msg" data-tperr></div><div data-tsched style="margin-top:10px"></div></div>
        <div class="card"><h3>Tạo phiếu mẻ thử</h3><div class="fgrid"><div class="field"><label for="tWho">Người đứng bếp</label><input id="tWho" class="input" value="${esc(ed ? ed.who : App.who())}" placeholder="Tên"></div><div class="field"><label for="tThick">Dày nhất</label><div class="unit-wrap"><input id="tThick" class="input num" inputmode="decimal" placeholder="vd. 4" value="${esc(ed ? ed.thick : '')}"><span class="u">cm</span></div></div><div class="field"><label for="tSet">Nhiệt cài</label><div class="unit-wrap"><input id="tSet" class="input num" inputmode="numeric" value="${ed ? ed.setC : c.setC}"><span class="u">°C</span></div><div class="hint">Không cài trên 120°C</div></div></div>
          <div class="field" style="margin-top:8px"><label for="tNote">Ghi chú</label><input id="tNote" class="input" placeholder="Nguồn, mã lô, có bì…" value="${esc(ed ? ed.note : '')}"></div>
          ${ts.editing && S.get(ts.editing) ? `<div class="alert warn" style="margin-top:10px">${icon('edit')}<div class="grow small">Đang sửa phiếu <b>${esc(S.get(ts.editing).code)}</b>. <button class="btn sm ghost" data-act="tEditCancel">Thôi sửa</button></div></div>` : ''}<button class="btn pri lg block" style="margin-top:12px" data-act="tCreate">${icon('check')}${ts.editing && S.get(ts.editing) ? 'Lưu thay đổi ' + esc(S.get(ts.editing).code) : 'Tạo phiếu ' + esc(ts.cut) + ' × ' + esc(ts.sm)}</button><div class="hint" style="margin-top:6px">Tạo xong, bấm "Bắt đầu ướp" trong phiếu khi thật sự xoa gia vị.</div></div></div></div>`;
  }
  function calcRender() {
    const out = document.querySelector('[data-tout]'); if (!out) return;
    const k = S.parseNum(ts.kg); const e = document.querySelector('[data-tkerr]'); const inp = document.getElementById('tKg');
    if (!k.ok || !(k.value > 0)) { if (e) e.textContent = k.ok ? 'Nhập kg lớn hơn 0' : k.error; if (inp) inp.classList.add('err'); out.innerHTML = App.empty('Nhập kg để xem gia vị.', 'scale'); }
    else {
      if (e) e.textContent = k.value > 5 ? 'Mẻ thử tối đa 5 kg một lượt tủ.' : ''; if (inp) inp.classList.toggle('err', k.value > 5);
      out.innerHTML = spiceBlock(S.spice(ts.cut, ts.sm, k.value, ts.heat));
    }
    const sc = document.querySelector('[data-tsched]'); const pe = document.querySelector('[data-tperr]'); const p = planOf();
    const issues = S.planCheck(ts.cut, p); if (pe) pe.textContent = issues[0] || '';
    const start = val('tStart') || ts.start; const s = !issues.length && S.schedule(ts.cut, start, p, ts.sm);
    if (sc) sc.innerHTML = s ? `${s.prepMin ? `<div class="flowrow tflow"><div><span>Chuẩn bị lạnh</span><b>${S.fmtM(s.prepMin)}</b></div><div><span>Vào tủ (phút 0)</span><b>${esc(hm(s.inAt))}</b></div><div><span>Lấy ra khoảng</span><b>${s.outLo ? esc(hm(s.outLo).slice(0, 5)) + '–' + esc(hm(s.outHi)) : 'Chưa chốt'}</b></div></div>` : ''}<ol class="tsched">${s.events.map(x => `<li><b>${esc(hm(x.at))}</b><span>${esc(x.text)}</span></li>`).join('')}</ol><div class="hint">Lấy ra theo nhiệt tâm, không theo giờ hẹn. Không chờ đủ giờ khi thịt đã đạt.</div>` : '';
  }
  /** Bảng gia vị. H01 tách lần 1 (muối, đường, mắm) và lần 2 (tỏi, hành + hương). part: 'all' | 'base' | 'aroma'. */
  function spiceBlock(r, part = 'all') {
    if (!r.ok) return `<div class="alert bad">${icon('alert')}<div class="grow">${esc(r.error)}</div></div>`;
    const c = r.cut; const two = c.twoStage; const isB1 = (x) => ['salt', 'sugar', 'mam'].includes(x.key);
    let A1 = r.base, A2 = r.aroma;
    if (two) { A1 = r.base.filter(isB1); A2 = r.base.filter(x => !isB1(x)).concat(r.aroma); }
    if (part === 'base') A2 = []; if (part === 'aroma') A1 = [];
    const tb = (rows, title, sub) => rows.length ? `<div class="lbl" style="margin:12px 2px 4px">${title}</div>${sub ? `<div class="xs muted" style="margin:0 2px 6px">${sub}</div>` : ''}<div class="tw"><table class="t big"><thead><tr><th>Gia vị</th><th class="r hide-m">g/kg</th><th class="r">Cần cân</th></tr></thead><tbody>${rows.map(x => `<tr><td>${esc(x.name)}${x.kind === 'leaf' ? ' <span class="pill p-warn xs">gỡ trước khi xông</span>' : ''}<div class="xs muted hide-d">${num(x.perKg, 3)} g/kg${x.factor != null && x.factor !== 1 ? ' × ' + num(x.factor, 3) : ''}</div></td><td class="r small muted hide-m">${num(x.perKg, 3)}${x.factor != null && x.factor !== 1 ? ' × ' + num(x.factor, 3) : ''}</td><td class="r bold" style="font-size:18px">${g3(x.need)} g</td></tr>`).join('')}</tbody><tfoot><tr><td>Cộng</td><td class="hide-m"></td><td class="r">${g3(rows.reduce((a, x) => a + x.need, 0))} g</td></tr></tfoot></table></div>` : '';
    const w = r.wood; const shown = A1.concat(A2).reduce((a, x) => a + x.need, 0);
    return `<div class="row between wrap" style="gap:8px"><div><div class="eyebrow">${esc(c.code)} · NỀN ${esc(c.base)} · ${esc(r.vibe.code)}</div><h3 style="margin:0">${esc(r.vibe.name)}</h3><div class="small muted">${esc(r.vibe.layer)}</div></div><span class="pill p-warn">Bản thử</span></div>
      <div class="flowrow"><div><span>${part === 'all' ? 'Tổng gia vị' : 'Cân ở bước này'}</span><b>${g3(shown)} g</b></div><div><span>Dăm sồi cả lượt</span><b>${w.max} g</b></div><div><span>Nạp đầu · dự phòng</span><b>${w.first} g · ${w.reserve} g</b></div></div>
      ${r.toPot ? `<div class="alert warn" style="margin-top:10px">${icon('info')}<div class="grow small">Xương: không muối, mắm, đường. Phần hương 25% giữ lại cho vào nồi hầm, không xoa lên xương trần.${r.honeyLater ? ' Mật cho vào lúc nêm khi nồi còn đun.' : ''}</div></div>` : ''}
      ${tb(A1, two ? 'Lần 1 · ướp nền 18–24 giờ' : 'Nền ' + c.base, two ? 'Xoa kỹ mặt nạc và cạnh cắt, áo rất mỏng lên bì. Đậy hộp kín, ngăn mát 0–4°C.' : '')}
      ${tb(A2, two ? 'Lần 2 · thêm hương 4–6 giờ' : r.toPot ? 'Phần hương cho nồi hầm' : 'Phần hương (trộn cùng nền, áo một lần)', 'Hệ số hương ' + num(r.baseDef.k, 2) + (r.heat !== 1 ? ' · mức cay ' + num(r.heat, 1) + '× cho ớt' : '') + (two ? ' · không rửa bỏ nền, không cân lại muối' : ''))}
      ${r.tiny.length ? `<div class="alert warn" style="margin-top:10px">${icon('scale')}<div class="grow small"><b>${r.tiny.length} lượng dưới 0,1 g</b>Dùng cân 0,01 g. Không cân được thì pha hỗn hợp bột khô cho lượng gấp 10 lần rồi lấy đúng 1/10. Không tự làm tròn thành 1 g.</div></div>` : ''}
      <details class="small" style="margin-top:10px"><summary class="bold">Cách xử lý ${esc(r.vibe.code)}</summary><p style="margin:6px 0 0">${esc(r.vibe.how)}</p></details>
      <div class="hint" style="margin-top:8px">Lượng nền = kg × g/kg. Lượng hương = kg × g/kg × hệ số hương${r.aroma.some(x => x.kind === 'chili') ? ' (× mức cay cho ớt)' : ''}. Dăm tính cho cả lượt tủ, không nhân theo kg, số miếng hay số vỉ. Nền N, X, F, C có nước mắm từ cá.</div>`;
  }
  CHG.tCut = (el) => { ts.cut = el.value; const c = S.cut(ts.cut); ts.sm = c.sm; ts.plan = null; App.refresh(); };
  ACT.tSm = (el) => { ts.sm = el.dataset.v; App.refresh(); };
  ACT.tHeat = (el) => { ts.heat = Number(el.dataset.v); App.refresh(); };
  ACT.tKgQ = (el) => { ts.kg = el.dataset.v; App.refresh(); };
  INP.tKg = (el) => { ts.kg = el.value; calcRender(); };
  INP.tPlan = (el) => { const x = S.parseNum(el.value); const p = planOf(); p[el.dataset.k] = x.ok ? Math.round(x.value * 60) : NaN; el.classList.toggle('err', !x.ok); calcRender(); };
  document.addEventListener('input', (e) => { if (e.target && e.target.id === 'tStart') { ts.start = e.target.value; calcRender(); } });
  ACT.tCreate = (el) => {
    const p = planOf(); const who = val('tWho').trim(); if (who) App.who(who);
    const f = { cut: ts.cut, sm: ts.sm, kg: ts.kg, heat: ts.heat, setC: Number(val('tSet')), plan: { baseMin: p.baseMin, aromaMin: p.aromaMin, hongMin: p.hongMin }, who, thick: val('tThick'), note: val('tNote') };
    const ed = ts.editing && S.get(ts.editing);
    const r = ed ? S.A.update(ed.id, f) : S.A.create(f);
    if (!r.ok) return err(r.error);
    el.disabled = true; ts.editing = null; ts.tab = 'run'; toast(ed ? 'Đã lưu phiếu ' + r.trial.code : 'Đã tạo phiếu ' + r.trial.code); App.go('#/trial/' + r.trial.id);
  };

  /* ---------- 31 quy cách ---------- */
  function cutsTab() {
    return `<div class="stack"><div class="card"><p class="small muted" style="margin:0">Cột dăm là gam tối đa cho <b>một lượt tủ</b> tương ứng SM01–SM04. Mức 30/35/40 g chia nạp đầu + dự phòng. Phút kiểm tính từ lúc đưa vào tủ. Khoảng chạy chỉ để xếp lịch, chưa đo trên tủ của Bếp.</p></div>
      ${Object.entries(S.GROUPS).map(([g, gn]) => `<div class="lbl" style="margin:6px 2px 0">${esc(gn)}</div>` + S.CUTS.filter(c => c.group === g).map(c => `<div class="card cutcard"><div class="row between wrap" style="gap:8px"><div><b>${c.code} · ${esc(c.name)}</b><div class="xs muted">Nền ${c.base} · ưu tiên ${c.sm} · cài ${c.setC}°C · ${esc(S.SAFETY[c.safety].label)}</div></div><button class="btn sm" data-act="tUseCut" data-v="${c.code}">Tính</button></div>
        <div class="tri"><span><small>Ướp lạnh</small>${c.mar ? (c.twoStage ? '18–24 giờ + 4–6 giờ' : esc(S.fmtR(c.mar))) : 'Bỏ qua'}</span><span><small>Hong lạnh</small>${c.hong ? esc(S.fmtR(c.hong)) : 'Bỏ qua'}</span><span><small>Kiểm từ phút</small>${c.checkFrom}</span><span><small>Khoảng chạy</small>${c.run ? esc(S.fmtR(c.run)) : 'Chưa chốt'}</span><span class="safe"><small>Đích thử</small>${esc(c.target)}</span><span><small>Dăm 01 · 02 · 03 · 04</small>${c.wood.join(' · ')} g</span></div>
        <div class="small" style="margin-top:8px">${esc(c.rub)}${c.probes.length ? ' <b>Đo:</b> ' + c.probes.map(esc).join(' · ') : ''}</div></div>`).join('')).join('')}
      <div class="card"><h3>Đùi nguyên da, nguyên xương T06 và D02</h3><p class="small" style="margin:0">Chỉ dùng da đã sơ chế sạch lông. Tách rõ đùi trên, bắp chân và đùi kèm bắp. Thử một phần vừa vỉ, còn khe thoáng. Đặt da lên, đo đa điểm từ đầu, kiểm tra chéo từ phút 90. Không đủ thiết bị theo dõi phần dày thì chia nhỏ, chọn T05/D01. Không suy ra thời gian từ trọng lượng chân. Bê, dê hoặc heo nguyên con vượt phạm vi mẻ thử.</p></div></div>`;
  }
  ACT.tEditCancel = () => { ts.editing = null; App.refresh(); };
  ACT.tUseCut = (el) => { ts.cut = el.dataset.v; ts.sm = S.cut(ts.cut).sm; ts.plan = null; ts.tab = 'calc'; App.refresh(); };

  /* ---------- Hướng dẫn ---------- */
  function guideTab() {
    const rows = [['Ướp lạnh', 'Thịt sống trong hộp ở 0–4°C', 'Đậy kín', 'Đủ giờ ướp, thịt vẫn lạnh. Không nếm sống.'], ['Hong se', 'Trên vỉ kê cao khỏi khay, ở 0–4°C', 'Thoáng trong ngăn riêng sạch', 'Hết giọt nước, mặt hơi ẩm dính, còn mềm và lạnh'], ['Xông nóng', 'Tủ đã nóng, đầu dò trong nạc', 'Cửa đóng', 'Điểm thấp nhất đạt đích thử'], ['Nghỉ thịt', 'Đã chín, lấy hẳn ra khỏi tủ, khay sạch', 'Để nguyên, có thể phủ lỏng', 'Hết giờ nghỉ mới thái; phần để dành làm lạnh sớm']];
    const sec = (t, items) => `<div class="card"><h3>${t}</h3><ul class="glist">${items.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
    return `<div class="stack"><div class="card"><h3>Bốn thao tác, đừng nhầm</h3><div class="tw"><table class="t"><thead><tr><th>Bước</th><th>Ở đâu</th><th class="hide-m">Đậy hay mở</th><th>Chuyển bước khi</th></tr></thead><tbody>${rows.map(r => `<tr><td class="bold">${r[0]}</td><td>${r[1]}</td><td class="hide-m">${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table></div><p class="small" style="margin:10px 0 0"><b>Không có bước để thịt sống ngoài bàn cho hết lạnh.</b> Ướp nền + thêm hương + hong cộng thành giờ chuẩn bị lạnh. Làm nóng máy trong 20–30 phút cuối lúc thịt vẫn ở ngăn mát. Giờ xông tính từ lúc đưa thịt vào; nghỉ tính từ lúc lấy ra.</p></div>
      ${sec('Hong trong tủ mát', ['Gỡ hết lá nguyệt quế, lá mắc mật, cuống cứng, bã dày. Chấm nhẹ chỗ đọng nước, không chà sạch gia vị.', 'Vỉ inox sạch trên khay có thành, mặt nạc lên, bì dưới, không xếp chồng, không ngâm trong dịch.', 'Tầng thấp, riêng rau, đồ chín và đồ ăn ngay. Không quấn màng sát thịt.', 'Tủ dùng chung: cho vỉ vào hộp lớn có nắp. Không có chỗ tách riêng thì bỏ hong mở. Không hong trên bàn hay dùng quạt.', 'Kiểm từ giờ thứ 2. Mép bắt đầu khô cứng thì dừng, đậy hộp. Không kéo dài chỉ để đủ 4 giờ.'])}
      ${sec('Nạp dăm sồi', ['<b>Nạp ngay 0–10 phút sau khi đóng cửa</b>: thịt còn mát, hơi ẩm giúp khói bám. Bỏ bước chờ thịt săn 20 phút.', 'Lỡ cho thịt vào 20 phút chưa nạp: vẫn nạp lượt đầu nếu máy cho phép, giữ nguyên lượng, không bù gấp đôi.', 'Máy bắt buộc nạp nguội: theo quy trình hãng, không lặp lượt đầu khi cho thịt vào.', 'Lượt hai chỉ với mức 30/35/40 g, xem ở phút 60 hoặc kiểm lại lần cuối ở phút 75, khi dăm trước đã hết khói, máy cho phép, nhiệt tâm còn xa đích, không khét hay bùng lửa. Đã tiếp ở phút 60 thì không tiếp ở phút 75. Không có lần thứ ba.', 'Không thấy khói: không bồi gỗ, không chỉnh vượt 120°C. Không ghé mặt sát miệng xả. Không dùng lượng khói để đoán nhiệt tâm.'])}
      ${sec('Máy và nhiệt', ['Đặt tủ ngoài trời, khô thoáng, xa vật dễ cháy. Dùng đúng nguồn, nối đất. Lau mỡ cũ, dọn tro đã nguội.', 'Khay mỡ đúng vị trí. Chén nước chỉ khi hãng cho phép: thử 300 ml nước nóng dưới vạch tối đa.', 'Cài: POWER sang I, đặt hẹn giờ đủ dài, giữ ▼ tới khi nhấp nháy, ▲/▼ chọn nhiệt rồi thả để lưu.', 'Kẹp cảm biến khoang ngang vỉ, không chạm kim loại hay thịt. Giới hạn thử của Bếp 108–120°C ngang vỉ. Không cài trên 120°C.', 'Tủ mất nhiệt khi đang nấu: chuyển ngay sang lò khác đã nóng ≥163°C để nấu tiếp. Mất dấu thời gian thì cách ly, loại bỏ. Không cất lạnh đồ nấu dở.'])}
      <div class="card"><h3>Điểm dừng</h3><div class="stack">${Object.values(S.SAFETY).map(s => `<div class="tri" style="margin:0"><span class="safe"><small>${esc(s.label)}</small>${esc(s.rule)}</span></div>`).join('')}</div><p class="small" style="margin:10px 0 0">Đo phần dày nhất, tránh xương, sụn, túi mỡ, đáy khay. Ghi <b>giá trị thấp nhất</b>, không lấy trung bình. Màu bì, sắc hồng của nạc, độ trong của dịch đều không xác nhận được nhiệt tâm.</p></div>
      ${sec('Ra tủ và bảo quản', ['Nghỉ: heo, bò, bê, dê ≥ 3 phút (ba chỉ nguyên tảng 10–15 phút). Gà, vịt 5–10 phút cho dễ chặt. Cá dùng nóng ngay. Xương chuyển thẳng sang nồi hầm.', 'Dùng kẹp sạch, đặt lên khay đồ chín. Không đặt lại khay hong sống. Không để thịt trong tủ nóng đã tắt để tính giờ nghỉ.', 'Thái ngang thớ. Ba chỉ thử lát 2–4 mm lúc ấm, không chấm trước. Miếng sau: Mật Rừng cho heo/gà, Chấm Rừng cho bò/dê, Quýt Khói cho cá/vịt.', 'Để dành: chia nhỏ, khay nông, làm lạnh sớm. Ngoài trời tối đa 2 giờ, trên 32°C còn 1 giờ, tính cả lúc nghỉ, thái, phục vụ.', 'Làm lạnh chủ động: 57°C → ≤21°C trong 2 giờ, → ≤5°C trong tổng 6 giờ. Quá hạn thì cách ly, không xuất.', 'Ở nhà dùng trong 3–4 ngày ở ≤4°C hoặc cấp đông ≤−18°C. Hâm ≥74°C. Không hút chân không, không tự gán hạn dùng thương mại.'])}
      <div class="card"><h3>Chỉnh vị: chỉ thay một yếu tố ở mẻ sau</h3><div class="tw"><table class="t"><tbody>${S.FIX.map(f => `<tr><td class="bold">${esc(f[0])}</td><td>${esc(f[1])}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="alert warn">${icon('info')}<div class="grow small">Phạm vi: thịt gia súc nuôi nguyên miếng, gà/vịt không nhồi, cá có vây làm sạch. Không dùng cho xông lạnh, thịt xay, tiêm nước ướp, cuộn, nhồi, heo rừng, thịt đã ngâm muối sẵn. Chưa xác nhận cho mẻ 30–40 kg, hàng hút chân không hay bán ăn liền. Bán hàng tại Việt Nam cần đánh giá quy trình riêng.</div></div></div>`;
  }

  /* ---------- Phiếu mẻ thử ---------- */
  screens.trialrun = function (r) {
    const t = S.get(r.id); if (!t || t.deleted) return App.top('Không tìm thấy phiếu', '', '#/trial');
    const c = S.cut(t.cut); const cu = S.current(t); const n = S.next(t); const ws = S.woodState(t); const tsx = t.ts;
    const done = cu.key === 'done';
    const stepper = cu.steps.map((s, i) => { const k = { rest: 'slice', review: 'closed' }[s.key] || s.key; const at = tsx[k]; return `<li class="${at ? 'ok' : i === cu.i ? 'cur' : ''}"><span class="gnum">${at ? icon('check', 'i') : i + 1}</span><span class="grow"><b>${esc(s.title)}</b>${at ? `<span class="xs muted">${esc(hm(at))}</span>` : ''}</span></li>`; }).join('');
    const inMin = tsx.in && !tsx.out ? S.mins(tsx.in, now()) : null;
    const head = `<div class="card trialhead"><div class="row between wrap" style="gap:8px"><div><div class="eyebrow">${esc(t.code)} · ${esc(t.cut)} · NỀN ${esc(c.base)}</div><h3 style="margin:0">${esc(c.name)}</h3><div class="small muted">${esc(t.sm)} ${esc(vibeName(t.sm))} · ${num(t.kg, 3)} kg · cay ${num(t.heat, 1)}× · cài ${t.setC}°C${t.thick ? ' · dày ' + esc(t.thick) + ' cm' : ''}${t.who ? ' · ' + esc(t.who) : ''}</div></div>${done ? (t.coolHold ? '<span class="pill p-bad">Giữ lại · không xuất</span>' : '<span class="pill p-ok">Đã xong</span>') : `<span class="pill p-info">${esc(cu.steps[cu.i].title)}</span>`}</div>
      ${inMin != null ? `<div class="bigmin"><span>Phút</span><b>${inMin}</b><small>từ lúc vào tủ ${esc(tsx.in.slice(11))}</small></div>` : ''}
      ${!done ? `<div class="nextbox ${n.urgent || (n.at && n.at <= now()) ? 'late' : ''}">${icon('clock')}<div class="grow"><b>${esc(n.text)}</b>${n.at ? `<span class="small">${esc(hm(n.at))} · ${esc(left(n.at))}</span>` : ''}</div></div>` : ''}</div>`;
    return App.top(t.code + ' · mẻ thử', '', '#/trial') + `<div class="split"><div class="stack">${head}${done ? summary(t, c) : panel(t, c, cu, ws)}</div>
      <div class="stack"><div class="card"><h3>Các bước</h3><ol class="tsteps">${stepper}</ol>${cu.i > 0 ? `<button class="btn sm ghost" data-act="tUndo" data-id="${t.id}">${icon('undo')}Mở lại bước vừa ghi</button>` : ''}</div>
        ${App.alarmCard && cu.key !== 'done' ? App.alarmCard(t.id) : ''}${woodCard(t, ws)}${probeHistory(t, c)}
        <div class="card"><h3>Ghi chú</h3><textarea id="tNoteBox" class="input" rows="3" placeholder="Nguồn, mùi khói, bất thường…">${esc(t.note || '')}</textarea><button class="btn sm" style="margin-top:8px" data-act="tNoteSave" data-id="${t.id}">Lưu ghi chú</button></div>
        <div class="card"><h3>Nhật ký</h3><div class="tlog">${(t.log || []).slice().reverse().map(l => `<div><b>${esc(hm(l.at))}</b> ${esc(l.text)}${l.by ? ' <span class="xs muted">· ' + esc(l.by) + '</span>' : ''}</div>`).join('')}</div></div>
        <div class="acts">${!tsx.in ? `<button class="btn" data-act="tEdit" data-id="${t.id}">${icon('edit')}Sửa phiếu</button>` : ''}<button class="btn danger" data-act="tDel" data-id="${t.id}">${icon('trash')}Xoá phiếu</button></div></div></div>`;
  };
  const whoField = (t) => `<div class="field"><label for="tBy">Người làm</label><input id="tBy" class="input" value="${esc(t.who || App.who())}"></div>`;
  const stepBtn = (t, key, label) => `<div class="fgrid" style="margin-top:12px">${dtInput('tAt', now(), 'Giờ thực tế')}${whoField(t)}</div><button class="btn pri lg block" style="margin-top:12px" data-act="tMark" data-id="${t.id}" data-k="${key}">${icon('check')}${label}</button>`;
  function panel(t, c, cu, ws) {
    const sp = S.spice(t.cut, t.sm, t.kg, t.heat); const p = t.plan; const key = cu.key; const tsx = t.ts;
    const ck = (id, text) => `<label class="check"><input type="checkbox" id="${id}"><span class="grow">${text}</span></label>`;
    if (key === 'base') return `<div class="card"><h3>${c.twoStage ? 'Lần 1 · ướp nền' : 'Ướp lạnh'}</h3><p class="small muted" style="margin:0 0 6px">Rã đông hoàn toàn trong ngăn mát. Không rửa thịt dưới vòi. Thấm khô, cân đúng ${num(t.kg * 1000)} g. ${esc(c.rub)}</p>${spiceBlock(sp, c.twoStage ? 'base' : 'all')}<p class="small" style="margin:10px 0 0">Hộp sạch, kín, không rò dịch, tầng thấp. Ghi giờ, ${c.twoStage ? 'trở mặt một lần giữa kỳ (khoảng ' + S.fmtM(p.baseMin / 2) + '). Không châm thêm mắm khi thịt tiết dịch.' : 'cá chỉ xoa mỏng.'} Dự kiến ${S.fmtM(p.baseMin)}.</p>${stepBtn(t, 'base', c.twoStage ? 'Bắt đầu ướp nền' : 'Bắt đầu ướp')}</div>`;
    if (key === 'aroma') { const m = S.mins(tsx.base, now()); return `<div class="card"><h3>Lần 2 · thêm hương</h3><div class="flowrow"><div><span>Đã ướp nền</span><b>${S.fmtM(m)}</b></div><div><span>Khung</span><b>18–24 giờ</b></div></div><p class="small muted" style="margin:8px 0">Không rửa bỏ nền, không cân lại muối. Trộn với lượng ẩm bám trên thịt, xoa đều, đưa ngay lại ngăn mát.</p>${spiceBlock(sp, 'aroma')}${stepBtn(t, 'aroma', 'Đã thêm hương')}</div>`; }
    if (key === 'hong') { const from = c.twoStage ? tsx.aroma : tsx.base; return `<div class="card"><h3>Chuyển sang hong lạnh</h3><div class="flowrow"><div><span>Đã ướp${c.twoStage ? ' hương' : ''}</span><b>${S.fmtM(S.mins(from, now()))}</b></div><div><span>Hong dự kiến</span><b>${S.fmtM(p.hongMin)}</b></div></div>
      <div class="stack" style="margin-top:10px">${ck('hk1', 'Gỡ hết lá cứng, cuống, bã dày; chấm chỗ đọng nước')}${ck('hk2', 'Mặt nạc hướng lên, một lớp, vỉ inox sạch nâng khỏi nước')}${ck('hk3', 'Khay hứng có thành, tầng thấp dành cho đồ sống')}</div><p class="small muted" style="margin:8px 0 0">Bỏ dịch đã chạm thịt sống, không dùng làm nước chấm. Rửa tay, vệ sinh khay trước khi chuyển bước.</p>${stepBtn(t, 'hong', 'Bắt đầu hong')}</div>`; }
    if (key === 'preheat') return `<div class="card"><h3>Làm nóng tủ</h3><ul class="glist"><li>Tủ ngoài trời, khô thoáng. Khay mỡ đúng chỗ${c.code === 'H01' ? ', chén nước 300 ml nếu hãng cho phép' : ''}.</li><li>Cài <b>${t.setC}°C</b>, hẹn giờ đủ dài. Kẹp cảm biến khoang ngang vỉ.</li><li>${c.base === 'B' ? 'Chuẩn bị sẵn nồi nước đang sôi trước khi lấy xương ra.' : 'Thịt vẫn trong ngăn mát cho tới khi tủ ổn định.'}</li></ul>${stepBtn(t, 'preheat', 'Bắt đầu làm nóng tủ')}</div>`;
    if (key === 'in') { const air = (t.air || []).filter(a => a.at >= tsx.preheat); const last = air[air.length - 1]; return `<div class="card"><h3>Đưa vào tủ · phút 0</h3><div class="row wrap" style="gap:8px;align-items:flex-end"><div class="field grow"><label for="tAir">Nhiệt không khí ngang vỉ</label><div class="unit-wrap"><input id="tAir" class="input num" inputmode="decimal" placeholder="vd. 115"><span class="u">°C</span></div></div><button class="btn" data-act="tAir" data-id="${t.id}">Ghi</button></div>
      ${last ? `<div class="small" style="margin-top:6px">Lần đo gần nhất: <b style="color:${last.c >= 108 && last.c <= 120 ? 'var(--ok)' : 'var(--bad)'}">${num(last.c, 1)}°C</b> lúc ${esc(last.at.slice(11))} ${last.c >= 108 && last.c <= 120 ? '· đạt 108–120°C' : '· ngoài 108–120°C, chờ ổn định'}</div>` : '<div class="hint">Chưa đo. Màn hình tủ không thay được nhiệt kế.</div>'}
      ${c.base !== 'B' ? `<div class="stack" style="margin-top:10px">${ck('tSurf', 'Mặt thịt ráo, không nhỏ giọt, thịt còn lạnh')}${sp.leaves.length ? ck('tLeaf', 'Đã gỡ hết lá ' + sp.leaves.map(x => x.name.toLowerCase()).join(', ')) : ''}</div><p class="small muted" style="margin:8px 0 0">Đưa thẳng từ ngăn mát vào vỉ giữa${c.group === 'heo' ? ', bì lên' : ''}. Đầu dò cắm ngang từ cạnh tới tâm phần nạc dày nhất, tránh vỉ và mỡ.</p>` : ''}
      ${stepBtn(t, 'in', 'Đã đưa vào, đóng cửa · bắt đầu phút 0')}<div class="hint" style="margin-top:6px">Ngay sau đó nạp ${ws.first_g} g dăm qua hộc ngoài (0–10 phút).</div></div>`; }
    if (key === 'out') {
      if (c.base === 'B') return `<div class="card"><h3>Lấy hương ${esc(S.fmtR(c.run))}</h3><p class="small muted" style="margin:0">Đây chỉ là thời gian lấy mùi. Xương còn nhiều thịt dùng hồ sơ sườn hoặc bắp.</p><div class="stack" style="margin-top:10px">${ck('tPot', 'Nồi nước đang sôi sẵn để chuyển xương ngay')}</div>${stepBtn(t, 'out', 'Chuyển xương vào nồi')}</div>`;
      const d = S.doneness(c, t.probes); const last = d.last;
      return `<div class="card"><h3>Đo nhiệt tâm · ${c.probes.length} điểm</h3><p class="small muted" style="margin:0 0 8px">Kiểm chéo từ phút ${c.checkFrom}, gần đích đo lại mỗi 10–15 phút. Đích thử: <b>${esc(c.target)}</b>. ${esc(S.SAFETY[c.safety].rule)}</p>
        <div class="fgrid">${c.probes.map((pt, i) => `<div class="field"><label for="tPr${i}">${esc(pt)}</label><div class="unit-wrap"><input id="tPr${i}" class="input num" inputmode="decimal" data-pt="${esc(pt)}" value="${last && last.v[pt] != null ? esc(String(last.v[pt]).replace('.', ',')) : ''}"><span class="u">°C</span></div></div>`).join('')}</div>
        <button class="btn" style="margin-top:10px" data-act="tProbe" data-id="${t.id}">${icon('check')}Ghi số đo lúc này</button>
        <div class="alert ${d.ok ? (d.atTarget ? 'ok' : 'warn') : 'bad'}" style="margin-top:12px">${icon(d.ok ? 'check' : 'alert')}<div class="grow"><b>${d.ok ? (d.atTarget ? 'Đạt đích, lấy ra ngay' : 'Đủ an toàn, chưa tới đích kết cấu') : 'Chưa được lấy ra'}</b><span class="small">${d.ok ? 'Thấp nhất ' + d.lowest + '°C' + (d.lowPt ? ' ở ' + esc(d.lowPt) : '') + (c.safety === 'fish' ? ' · đã giữ ' + d.held + ' phút' : '') : esc(d.reason)}</span>${c.safety === 'fish' && d.holdStart && !d.ok ? `<span class="small">Giữ từ ${esc(d.holdStart.slice(11))}, đủ 30 phút lúc ${esc(S.addM(d.holdStart, 30).slice(11))}. Đo lại để xác nhận.</span>` : ''}</div></div>
        <button class="btn pri lg block" style="margin-top:12px" data-act="tMark" data-id="${t.id}" data-k="out" ${d.ok ? '' : 'disabled'} title="${d.ok ? '' : 'Cần số đo đạt ngưỡng an toàn'}">${icon('check')}Lấy ra khỏi tủ · bắt đầu nghỉ</button>${d.ok ? '' : '<div class="hint" style="margin-top:6px">Nút mở khi số đo mới nhất đủ điểm và đạt ngưỡng. Hết giờ hẹn không có nghĩa là chín.</div>'}</div>`;
    }
    if (key === 'rest') { const m = S.mins(tsx.out, now()); const S0 = S.SAFETY[c.safety]; const goal = c.code === 'H01' ? '10–15 phút' : c.safety === 'poultry' ? '5–10 phút cho dễ chặt' : 'ít nhất 3 phút (miếng nhỏ 5–10 phút)'; return `<div class="card"><h3>Nghỉ thịt</h3><div class="bigmin"><span>Đã nghỉ</span><b>${m}</b><small>phút · nên ${goal}</small></div><ul class="glist"><li>Kẹp sạch, khay sạch dành cho đồ chín. Không đặt lại khay hong sống.</li><li>Có thể phủ giấy bạc lỏng, không bọc chặt. Không để trong tủ nóng đã tắt.</li><li>Nghỉ không bù cho thịt chưa đạt nhiệt${S0.restMin ? '. Tối thiểu ' + S0.restMin + ' phút' : ''}.</li></ul>${stepBtn(t, 'rest', 'Hết nghỉ · thái hoặc chia phần')}</div>`; }
    if (key === 'finish') {
      const sc = S.sauceFor(c); const sn = sc && window.Sauce && Sauce.sauce(sc);
      if (c.base === 'B') return `<div class="card"><h3>Hầm nước dùng</h3><p class="small" style="margin:0">Đun sôi trở lại rồi hạ sôi nhẹ. Dự trù ${esc(S.fmtR(c.simmer))} từ khi sôi lại. Chỉ nêm sau khi đã kiểm chín. Không bán xương sau xông, không cất xương xông dở.</p><div class="field" style="margin-top:10px"><label for="tBroth">Nước dùng đã đảo đều</label><div class="unit-wrap"><input id="tBroth" class="input num" inputmode="decimal" placeholder="≥ 74"><span class="u">°C</span></div></div><input type="hidden" id="tFin" value="simmer">${stepBtn(t, 'finish', 'Xác nhận nước dùng ≥ 74°C')}</div>`;
      return `<div class="card"><h3>${c.safety === 'fish' ? 'Dùng nóng ngay' : 'Ăn ngay hoặc làm lạnh'}</h3>${sn ? `<div class="alert ok">${icon('info')}<div class="grow small">Thử miếng đầu không chấm. Miếng sau dùng <b>${esc(sc)} ${esc(sn.name)}</b>. <a href="#/kitchen" data-act="tSauce">Mở Sốt chấm</a></div></div>` : ''}
        <div class="seg wrapseg" style="margin-top:12px">${[['eat', 'Ăn ngay'], ['chill', 'Làm lạnh để dành']].map(([k, n]) => `<button class="${(ts.fin || 'eat') === k ? 'on' : ''}" data-act="tFin" data-v="${k}">${n}</button>`).join('')}</div><input type="hidden" id="tFin" value="${ts.fin || 'eat'}">
        ${(ts.fin || 'eat') === 'chill' ? `<p class="small muted" style="margin:10px 0 0">Chia nhỏ, khay nông, không chồng nóng. Đo điểm nguội chậm nhất.</p><div class="fgrid">${dtInput('tC57', tsx.slice, 'Đạt 57°C')}${dtInput('tC21', '', 'Đạt ≤ 21°C (≤ 2 giờ)')}${dtInput('tC5', '', 'Đạt ≤ 5°C (≤ 6 giờ)')}</div>` : '<p class="small muted" style="margin:10px 0 0">Thái ngang thớ 2–4 mm lúc còn ấm. Thử lát giữa và lát đầu. Phần ăn không hết phải vào lạnh trong 2 giờ (1 giờ nếu trời trên 32°C).</p>'}
        ${stepBtn(t, 'finish', (ts.fin || 'eat') === 'chill' ? 'Lưu mốc làm lạnh' : 'Đã dùng / đã thái')}</div>`;
    }
    if (key === 'review') { const sc = t.sense || {}; return `<div class="card"><h3>Cảm quan & hiệu suất</h3><p class="small muted" style="margin:0 0 8px">Chấm 0–5 từng mục. Mời người thử gọi tên vị khi chưa xem mã.</p><div class="fgrid">${S.SENSE.map(([k, n]) => `<div class="field"><label for="tS_${k}">${n}</label><select id="tS_${k}" class="input">${['', 0, 1, 2, 3, 4, 5].map(v => `<option value="${v}" ${String(sc[k] ?? '') === String(v) ? 'selected' : ''}>${v === '' ? '—' : v}</option>`).join('')}</select></div>`).join('')}</div>
      <div class="fgrid" style="margin-top:10px"><div class="field"><label for="tYield">Kg thành phẩm</label><div class="unit-wrap"><input id="tYield" class="input num" inputmode="decimal" value="${t.yieldKg != null ? esc(String(t.yieldKg).replace('.', ',')) : ''}"><span class="u">kg</span></div><div class="hint">Hiệu suất = 100 × kg thành phẩm / ${num(t.kg, 3)} kg sau sơ chế</div></div><div class="field"><label for="tLesson">Lần sau đổi một yếu tố</label><input id="tLesson" class="input" value="${esc(t.lesson || '')}" placeholder="vd. ướp nền thêm 2 giờ"></div></div>
      <button class="btn pri lg block" style="margin-top:12px" data-act="tReview" data-id="${t.id}">${icon('check')}Lưu và đóng phiếu</button></div>`; }
    return '';
  }
  function woodCard(t, ws) {
    if (!t.ts.in) return `<div class="card"><h3>Dăm sồi cả lượt</h3><div class="flowrow"><div><span>Tối đa</span><b>${ws.max} g</b></div><div><span>Nạp đầu</span><b>${ws.first_g} g</b></div><div><span>Dự phòng</span><b>${ws.reserve} g</b></div></div><div class="hint">Không nhân theo kg, số miếng, số vỉ hay số mã vị.</div></div>`;
    const m = ws.minute; const sm = t.smoke || {}; const out = !!t.ts.out;
    const loads = (t.wood || []).map(w => `<div><b>Lượt ${w.n}</b> ${num(w.g, 1)} g · phút ${w.min} (${esc(w.at.slice(11))})</div>`).join('');
    const ck = (id, text) => `<label class="check"><input type="checkbox" id="${id}"><span class="grow">${text}</span></label>`;
    let act = '';
    if (!out && !ws.first) act = `<div class="row wrap" style="gap:8px;align-items:flex-end;margin-top:8px"><div class="field grow"><label for="tW1">Nạp lượt đầu (0–10 phút)</label><div class="unit-wrap"><input id="tW1" class="input num" inputmode="decimal" value="${ws.first_g}"><span class="u">g</span></div></div><button class="btn pri" data-act="tWood" data-id="${t.id}" data-n="1">Đã nạp</button></div>`;
    else if (!out && ws.reserve > 0 && !ws.second && !ws.closed) {
      act = m < 60 ? `<div class="hint" style="margin-top:8px">Phút 60 (lúc ${esc(S.addM(t.ts.in, 60).slice(11))}) mới xem xét tiếp tối đa ${ws.reserve} g.</div>` : `<div class="lbl" style="margin:10px 0 6px">${t.check60 === 'wait' ? 'Phút 75 · kiểm lại lần cuối' : 'Phút 60 · có cần tiếp dăm?'}</div><div class="stack">${ck('wc1', 'Dăm trước đã hết tạo khói')}${ck('wc2', 'Máy cho phép nạp nóng qua hộc ngoài')}${ck('wc3', 'Nhiệt tâm còn cách xa mức dự kiến lấy ra')}${ck('wc4', 'Không mùi khét, không bùng lửa')}</div>
        <div class="row wrap" style="gap:8px;align-items:flex-end;margin-top:8px"><div class="field grow"><label for="tW2">Tiếp tối đa</label><div class="unit-wrap"><input id="tW2" class="input num" inputmode="decimal" value="${ws.reserve}"><span class="u">g</span></div></div><button class="btn" data-act="tWood" data-id="${t.id}" data-n="2">Tiếp dăm</button></div>
        <div class="row wrap" style="gap:8px;margin-top:8px">${t.check60 !== 'wait' ? `<button class="btn sm" data-act="tWCheck" data-id="${t.id}" data-w="60" data-v="wait">Dăm còn khói · chờ phút 75</button>` : ''}<button class="btn sm ghost" data-act="tWCheck" data-id="${t.id}" data-w="${t.check60 === 'wait' ? 75 : 60}" data-v="skip">Bỏ lượt hai</button></div>`;
    }
    return `<div class="card"><h3>Dăm sồi · ${num(ws.used, 1)}/${ws.max} g</h3>${loads || '<div class="hint">Chưa nạp.</div>'}${ws.closed && ws.reserve > 0 && !ws.second ? '<div class="small muted">Đã bỏ lượt hai.</div>' : ''}${act}
      <div class="row wrap" style="gap:8px;margin-top:10px">${!out ? `<button class="btn sm" data-act="tSmoke" data-id="${t.id}" data-v="seen">${sm.seen ? 'Thấy khói ' + esc(sm.seen.slice(11)) : 'Thấy khói đầu'}</button><button class="btn sm" data-act="tSmoke" data-id="${t.id}" data-v="end">${sm.end ? 'Hết khói ' + esc(sm.end.slice(11)) : 'Hết khói'}</button>` : ''}</div>
      ${sm.seen && ws.first ? `<div class="xs muted" style="margin-top:6px">Lên khói sau ${S.mins(ws.first.at, sm.seen)} phút${sm.end ? ' · khói quan sát ' + S.mins(sm.seen, sm.end) + ' phút' : ''}.</div>` : ''}<div class="hint" style="margin-top:6px">Không thấy khói thì không bồi gỗ, không chỉnh vượt 120°C. Không có lần thứ ba.</div></div>`;
  }
  function probeHistory(t, c) {
    if (!(t.probes || []).length) return '';
    return `<div class="card"><h3>Số đo nhiệt tâm</h3><div class="tw"><table class="t"><thead><tr><th>Giờ</th><th class="r">Phút</th><th class="r">Thấp nhất</th></tr></thead><tbody>${t.probes.slice().reverse().map(p => { const vs = Object.values(p.v); const lo = Math.min(...vs); return `<tr><td>${esc(p.at.slice(11))}<div class="xs muted">${c.probes.filter(n => p.v[n] != null).map(n => esc(n) + ' ' + num(p.v[n], 1)).join(' · ')}</div></td><td class="r">${t.ts.in ? S.mins(t.ts.in, p.at) : ''}</td><td class="r bold" style="color:${lo >= S.SAFETY[c.safety].min ? 'var(--ok)' : 'var(--bad)'}">${num(lo, 1)}°C</td></tr>`; }).join('')}</tbody></table></div></div>`;
  }
  function summary(t, c) {
    const adv = S.advise(t); const sc = t.sense || {};
    return `<div class="card"><h3>Kết quả</h3><div class="flowrow tflow"><div><span>Chuẩn bị lạnh</span><b>${t.ts.base && t.ts.in ? S.fmtM(S.mins(t.ts.base, t.ts.in)) : '—'}</b></div><div><span>Thời gian xông</span><b>${t.ts.in && t.ts.out ? S.fmtM(S.mins(t.ts.in, t.ts.out)) : '—'}</b></div><div><span>Hiệu suất</span><b>${t.yieldPct != null ? num(t.yieldPct, 1) + '%' : '—'}</b></div></div>
      ${t.finish === 'chill' ? `<div class="alert ${t.coolHold ? 'bad' : 'ok'}" style="margin-top:10px">${icon(t.coolHold ? 'alert' : 'check')}<div class="grow"><b>${t.coolHold ? 'Làm lạnh quá giới hạn: cách ly, không xuất' : 'Làm lạnh đạt'}</b><span class="small">${esc(t.coolMsg || '')}</span></div></div>` : ''}${t.broth ? `<div class="small" style="margin-top:8px">Nước dùng ${num(t.broth, 1)}°C.</div>` : ''}
      ${Object.keys(sc).length ? `<div class="tri" style="margin-top:10px">${S.SENSE.filter(([k]) => sc[k] != null).map(([k, n]) => `<span><small>${n}</small>${sc[k]}/5</span>`).join('')}</div>` : ''}
      ${adv.length ? `<div class="lbl" style="margin:12px 0 4px">Gợi ý cho mẻ sau (chỉ thay một yếu tố)</div>${adv.map(a => `<div class="small"><b>${esc(a[0])}:</b> ${esc(a[1])}</div>`).join('')}` : ''}${t.lesson ? `<div class="small" style="margin-top:8px"><b>Ghi lại:</b> ${esc(t.lesson)}</div>` : ''}
      <button class="btn" style="margin-top:12px" data-act="tAgain" data-id="${t.id}">${icon('copy')}Làm lại mẻ giống vậy</button></div>`;
  }
  /* ---------- Hành động trên phiếu ---------- */
  async function doMark(el, force) {
    const id = el.dataset.id; const key = el.dataset.k; const by = val('tBy').trim(); if (by) App.who(by);
    const opts = { at: val('tAt') || now(), by, force, surfaceOk: chk('tSurf'), leavesOff: chk('tLeaf'), potReady: chk('tPot'), choice: val('tFin') || undefined, broth: val('tBroth') };
    if (key === 'hong' && !(chk('hk1') && chk('hk2') && chk('hk3'))) return err('Đánh dấu đủ 3 mục chuẩn bị hong');
    if (key === 'finish' && opts.choice === 'chill') opts.cool = { t57: val('tC57'), t21: val('tC21'), t5: val('tC5') };
    const r = S.A.mark(id, key, opts);
    if (r.warn) { if (await confirm({ title: 'Kiểm tra lại', message: r.warn, ok: 'Vẫn tiếp tục', cancel: 'Quay lại' })) return doMark(el, true); return; }
    if (!r.ok) return err(r.error);
    if (key === 'finish') ts.fin = 'eat';
    const t = S.get(id); toast(key === 'finish' && t.coolHold ? 'Đã lưu · làm lạnh quá giới hạn, giữ lại' : 'Đã ghi'); App.refresh();
  }
  ACT.tMark = (el) => doMark(el, false);
  ACT.tFin = (el) => { ts.fin = el.dataset.v; App.refresh(); };
  ACT.tSauce = () => { App.st.kitchen.tab = 'sauce'; };
  ACT.tAir = (el) => { const r = S.A.air(el.dataset.id, val('tAir')); if (!r.ok) return err(r.error); if (r.warn) err(r.warn); else toast('Đã ghi ' + num(r.air.c, 1) + '°C'); App.refresh(); };
  ACT.tWood = async (el, force) => {
    const n = Number(el.dataset.n); const opts = { force: force === true, checks: { smokeOut: chk('wc1'), allowed: chk('wc2'), farFromTarget: chk('wc3'), noBurn: chk('wc4') } };
    const r = S.A.wood(el.dataset.id, n, val(n === 1 ? 'tW1' : 'tW2'), opts);
    if (r.warn) { if (await confirm({ title: 'Nạp lượt đầu muộn', message: r.warn, ok: 'Nạp', cancel: 'Thôi' })) return ACT.tWood(el, true); return; }
    if (!r.ok) return err(r.error); toast('Đã ghi dăm lượt ' + n); App.refresh();
  };
  ACT.tWCheck = (el) => { const r = S.A.woodCheck(el.dataset.id, Number(el.dataset.w), el.dataset.v); if (!r.ok) return err(r.error); toast(el.dataset.v === 'wait' ? 'Chờ phút 75' : 'Đã bỏ lượt hai'); App.refresh(); };
  ACT.tSmoke = (el) => { const r = S.A.smoke(el.dataset.id, el.dataset.v); if (!r.ok) return err(r.error); App.refresh(); };
  ACT.tProbe = (el) => {
    const v = {}; document.querySelectorAll('[data-pt]').forEach(i => { v[i.dataset.pt] = i.value; });
    const r = S.A.probe(el.dataset.id, v); if (!r.ok) return err(r.error);
    toast(r.done.ok ? 'Đạt ngưỡng an toàn' : 'Đã ghi · chưa đạt'); App.refresh();
  };
  ACT.tReview = (el) => {
    const sense = {}; S.SENSE.forEach(([k]) => { sense[k] = val('tS_' + k); });
    const r = S.A.review(el.dataset.id, { sense, yieldKg: val('tYield'), lesson: val('tLesson') }); if (!r.ok) return err(r.error);
    const m = S.A.mark(el.dataset.id, 'review', {}); if (!m.ok) return err(m.error); toast('Đã đóng phiếu'); App.refresh();
  };
  ACT.tUndo = async (el) => { if (!(await confirm({ title: 'Mở lại bước vừa ghi?', message: 'Giờ đã ghi của bước đó sẽ bị bỏ để ghi lại.', ok: 'Mở lại' }))) return; const r = S.A.undo(el.dataset.id); if (!r.ok) return err(r.error); toast('Đã mở lại'); App.refresh(); };
  ACT.tNoteSave = (el) => { const r = S.A.note(el.dataset.id, val('tNoteBox')); if (!r.ok) return err(r.error); toast('Đã lưu ghi chú'); };
  ACT.tDel = async (el) => {
    const t = S.get(el.dataset.id); if (!(await confirm({ title: 'Xoá phiếu ' + t.code + '?', message: 'Phiếu chuyển vào mục Đã xoá, khôi phục được.', ok: 'Xoá', danger: true }))) return;
    S.A.remove(t.id); ts.tab = 'run'; App.go('#/trial'); toast('Đã xoá ' + t.code, { action: 'Hoàn tác', onAction: () => { S.A.restore(t.id); App.refresh(); } });
  };
  ACT.tEdit = (el) => { const t = S.get(el.dataset.id); Object.assign(ts, { cut: t.cut, sm: t.sm, kg: String(t.kg).replace('.', ','), heat: t.heat, plan: { cut: t.cut, ...t.plan }, tab: 'calc', editing: t.id }); App.go('#/trial'); };
  ACT.tAgain = (el) => { const t = S.get(el.dataset.id); Object.assign(ts, { cut: t.cut, sm: t.sm, kg: String(t.kg).replace('.', ','), heat: t.heat, plan: { cut: t.cut, ...t.plan }, tab: 'calc', editing: null, start: '' }); App.go('#/trial'); };

  App.after.trial = () => { if (ts.tab === 'calc') calcRender(); };
  // tự cập nhật đồng hồ phút trên phiếu khi không nhập dở
  document.addEventListener('input', () => { ts.typing = Date.now(); }, true);
  document.addEventListener('change', () => { ts.typing = Date.now(); }, true);
  setInterval(() => { if (App.cur && App.cur.name === 'trialrun' && !UI.sheets.length && Date.now() - (ts.typing || 0) > 120000 && !(document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) App.refresh(); }, 30000);
})();
