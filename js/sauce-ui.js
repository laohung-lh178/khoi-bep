/* Bếp Khói Nhà — màn Sốt chấm (Menu → Sốt chấm). Không đụng dữ liệu và chức năng ướp thịt. */
(function () {
  'use strict';
  const { icon, esc, num } = UI;
  const { ACT, INP } = App;
  const sc = App.st.sauce = { sel: ['SC01'], step: 1, f: {} };
  const F = (id) => sc.f[id] || (sc.f[id] = { mode: 'mass', value: '300', unit: 'g', jars: '10', jarG: '30', jarCustom: false, pot: '', actual: '' });
  /** Hiển thị tối đa 3 chữ số thập phân; lượng rất nhỏ không bị hiện thành 0. */
  const g3 = (x) => x > 0 && x < 0.0005 ? '< 0,001' : num(x, 3);
  const stepTxt = (v) => num(v, 2) + ' g';

  function jarPicker(id) {
    const f = F(id); const preset = !f.jarCustom && Sauce.JAR_PRESETS.map(String).includes(String(f.jarG));
    return `<div class="chips" style="margin-top:8px">${Sauce.JAR_PRESETS.map(v => `<button class="chip plain ${preset && String(f.jarG) === String(v) ? 'on' : ''}" data-act="scJar" data-id="${id}" data-v="${v}" aria-pressed="${preset && String(f.jarG) === String(v)}">${v} g</button>`).join('')}<button class="chip plain ${preset ? '' : 'on'}" data-act="scJar" data-id="${id}" data-v="custom" aria-pressed="${!preset}">Tùy chỉnh</button></div>
      ${preset ? '' : `<div class="field" style="margin-top:8px"><label for="scjg_${id}">Gam mỗi hũ</label><div class="unit-wrap"><input id="scjg_${id}" class="input num" inputmode="decimal" value="${esc(f.jarG)}" data-in="scIn" data-id="${id}" data-k="jarG"><span class="u">g</span></div></div>`}`;
  }

  function flavorCard(s) {
    const f = F(s.id);
    const inputs = f.mode === 'jar'
      ? `<div class="field" style="margin-top:12px"><label for="scn_${s.id}">Số hũ</label><div class="unit-wrap"><input id="scn_${s.id}" class="input big num" inputmode="numeric" value="${esc(f.jars)}" data-in="scIn" data-id="${s.id}" data-k="jars"><span class="u">hũ</span></div></div>
         <span class="lbl" style="display:block;margin-top:10px">Gam mỗi hũ</span>${jarPicker(s.id)}`
      : `<div class="field" style="margin-top:12px"><label for="scm_${s.id}">Khối lượng sốt muốn pha</label><div class="row" style="gap:8px;align-items:stretch"><input id="scm_${s.id}" class="input big num grow" inputmode="decimal" value="${esc(f.value)}" data-in="scIn" data-id="${s.id}" data-k="value"><div class="seg">${['g', 'kg'].map(u => `<button class="${f.unit === u ? 'on' : ''}" data-act="scUnit" data-id="${s.id}" data-v="${u}">${u}</button>`).join('')}</div></div></div>
         <div class="chips" style="margin-top:8px">${[['100', 'g'], ['300', 'g'], ['500', 'g'], ['1', 'kg'], ['2', 'kg']].map(([v, u]) => `<button class="chip plain" data-act="scQuick" data-id="${s.id}" data-v="${v}" data-u="${u}">${v} ${u}</button>`).join('')}</div>`;
    const steps = `<ol class="scsteps">${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol><div class="hint">Thời gian pha giữ nguyên theo công thức, không nhân theo khối lượng${s.evap ? '. Mẻ lớn hơn 100 g: đun đến khi bột chín, sốt sánh nhẹ' : ''}.</div>`;
    const evap = s.evap ? `<div class="scbox"><b>Bù nước bay hơi</b><div class="small muted">Cân ngay trong nồi đã trừ bì. Chỉ bù phần bay hơi bằng nước đun sôi để nguội, rồi cân lại trước khi chia hũ.</div>
        <div class="field" style="margin-top:8px"><label for="scp_${s.id}">Khối lượng sốt trong nồi sau đun</label><div class="unit-wrap"><input id="scp_${s.id}" class="input num" inputmode="decimal" value="${esc(f.pot)}" data-in="scIn" data-id="${s.id}" data-k="pot" placeholder="vd. 976"><span class="u">g</span></div></div><div data-scev="${s.id}"></div></div>` : '';
    const yieldBox = `<div class="scbox"><b>Thực thu sau pha và chia hũ</b><div class="small muted">Cân phần sốt thực có sau khi pha${s.evap ? ' và bù nước' : ''}. Không tự bù hao hụt do bám dụng cụ.</div>
        <div class="field" style="margin-top:8px"><label for="sca_${s.id}">Khối lượng thực thu</label><div class="unit-wrap"><input id="sca_${s.id}" class="input num" inputmode="decimal" value="${esc(f.actual)}" data-in="scIn" data-id="${s.id}" data-k="actual" placeholder="vd. 291"><span class="u">g</span></div></div>
        ${f.mode === 'jar' ? '' : `<span class="lbl" style="display:block;margin-top:10px">Hũ dùng để chia</span>${jarPicker(s.id)}`}<div data-scy="${s.id}"></div></div>`;
    return `<div class="card sccard" data-sc="${s.id}"><div class="row between wrap" style="gap:8px"><div><div class="eyebrow">${esc(s.id)}</div><h3 style="margin:0;font-size:21px">${esc(s.name)}</h3></div><span class="pill p-warn">Bản thử vị</span></div>
      <p style="margin:8px 0 2px">${esc(s.flavor)}.</p><div class="small muted">Dùng với: ${esc(s.pairing)}</div>
      <div class="field" style="margin-top:14px"><span class="lbl">Nhập theo</span><div class="seg wrapseg">${[['mass', 'Khối lượng sốt (g / kg)'], ['jar', 'Số hũ × gam mỗi hũ']].map(([k, n]) => `<button class="${f.mode === k ? 'on' : ''}" data-act="scMode" data-id="${s.id}" data-v="${k}">${n}</button>`).join('')}</div></div>
      ${inputs}<div class="err-msg" data-scerr="${s.id}" role="alert"></div>
      <div data-scout="${s.id}" style="margin-top:12px"></div>
      <details class="scdet" open><summary><b>Cách pha từng bước</b></summary>${steps}</details>
      ${evap}${yieldBox}</div>`;
  }

  App.sauceTab = function () {
    const list = Sauce.SAUCES; sc.sel = sc.sel.filter(id => Sauce.sauce(id));
    const pick = `<div class="scpick">${list.map(s => { const on = sc.sel.includes(s.id); return `<button class="scopt ${on ? 'on' : ''}" data-act="scPick" data-id="${s.id}" aria-pressed="${on}"><span class="row between" style="gap:8px"><b class="code">${esc(s.id)}</b>${on ? icon('check', 'i') : ''}</span><b class="scname">${esc(s.name)}</b><span class="small">${esc(s.flavor)}</span><span class="xs muted">Hợp: ${esc(s.pairing)}</span></button>`; }).join('')}</div>`;
    const chosen = list.filter(s => sc.sel.includes(s.id));
    return `<div class="stack"><div class="card"><h3>Ba Chấm Nhà · chọn vị sốt</h3><p class="small muted" style="margin:0 0 12px">Cân nguyên liệu đã sơ chế, phần ăn được, bằng gam. Mỗi công thức gốc tổng 100 g. Chọn được nhiều vị cùng lúc. Công thức là bản thử vị, <b>chưa xác lập hạn sử dụng</b>.</p>${pick}
        <div class="field" style="margin-top:14px"><span class="lbl">Độ chia của cân</span><div class="seg wrapseg">${Sauce.SCALE_STEPS.map(v => `<button class="${sc.step === v ? 'on' : ''}" data-act="scStep" data-v="${v}">${num(v, 2)} g</button>`).join('')}</div><div class="hint">Lượng nhỏ hơn độ chia sẽ được đánh dấu để dùng cân tiểu ly.</div></div></div>
      ${chosen.length ? chosen.map(flavorCard).join('') : App.empty('Chọn ít nhất một vị sốt ở trên.', 'scale')}
      ${chosen.length > 1 ? `<div class="card" data-scbuy></div>` : ''}</div>`;
  };

  App.sauceRender = function () {
    const items = [];
    sc.sel.forEach(id => {
      const f = F(id); const out = document.querySelector(`[data-scout="${id}"]`); const er = document.querySelector(`[data-scerr="${id}"]`); if (!out) return;
      const t = Sauce.targetG(f);
      const bad = { value: !t.ok && f.mode !== 'jar', jars: !t.ok && /^Số hũ/.test(t.error), jarG: !t.ok && /^Gam mỗi hũ/.test(t.error) };
      Object.keys(bad).forEach(k => { const el = document.querySelector(`[data-sc="${id}"] [data-k="${k}"]`); if (el) el.classList.toggle('err', bad[k]); });
      if (!t.ok) { if (er) er.textContent = t.error; out.innerHTML = ''; ['scev', 'scy'].forEach(a => { const x = document.querySelector(`[data-${a}="${id}"]`); if (x) x.innerHTML = ''; }); return; }
      if (er) er.textContent = '';
      items.push({ id, g: t.g });
      const sh = Sauce.sheet(id, t.g, sc.step);
      out.innerHTML = `<div class="flowrow"><div><span>Sốt theo công thức</span><b>${g3(t.g)} g</b></div>${t.jars ? `<div><span>Theo lý thuyết</span><b>${num(t.jars)} hũ × ${g3(t.jarG)} g</b></div>` : ''}<div><span>Hệ số so với mẻ 100 g</span><b>× ${num(t.g / 100, 4)}</b></div></div>
        <div class="tw"><table class="t big"><thead><tr><th>Nguyên liệu</th><th class="r hide-m">Gốc / 100 g</th><th class="r">Cần cân</th></tr></thead><tbody>${sh.rows.map(r => `<tr class="${r.small ? 'scsmall' : ''}"><td>${esc(r.name)}<div class="xs muted hide-d">${num(r.base, 3)} g / 100 g</div>${r.small ? `<div class="xs" style="color:var(--warn)">${icon('alert', 'i')} Nhỏ hơn độ chia cân ${stepTxt(sc.step)}</div>` : ''}</td><td class="r small muted hide-m">${num(r.base, 3)} g</td><td class="r bold" style="font-size:18px">${g3(r.need)} g</td></tr>`).join('')}</tbody><tfoot><tr><td>Tổng</td><td class="r hide-m">${num(sh.sauce.base, 3)} g</td><td class="r">${g3(sh.total)} g</td></tr></tfoot></table></div>
        ${sh.small ? `<div class="alert warn" style="margin-top:10px">${icon('alert')}<div class="grow small"><b>${sh.small} nguyên liệu nhỏ hơn độ chia của cân (${stepTxt(sc.step)}).</b>Dùng cân tiểu ly hoặc pha mẻ lớn hơn. App không làm tròn các lượng này về 0.</div></div>` : ''}
        <div class="hint" style="margin-top:6px">Gam cần cân = gam gốc × ${g3(t.g)} ÷ 100. Số hiển thị tối đa 3 chữ số thập phân, tính bằng số gốc.</div>`;
      const ev = document.querySelector(`[data-scev="${id}"]`);
      if (ev) { if (!f.pot) ev.innerHTML = ''; else { const e = Sauce.evapFix(id, t.g, f.pot); ev.innerHTML = !e.ok ? `<div class="err-msg">${esc(e.error)}</div>` : e.add > 0 ? `<div class="alert ok" style="margin-top:8px">${icon('info')}<div class="grow"><b>Bù ${g3(e.add)} g nước đun sôi để nguội</b><span class="small">Mục tiêu ${g3(t.g)} g, trong nồi còn ${g3(e.pot)} g. Bù xong cân lại trước khi chia hũ.</span></div></div>` : `<div class="alert warn" style="margin-top:8px">${icon('info')}<div class="grow small">Không cần bù nước${e.over > 0 ? ` (đang dư ${g3(e.over)} g so với mục tiêu)` : ''}.</div></div>`; } }
      const y = document.querySelector(`[data-scy="${id}"]`);
      if (y) { if (!f.actual) y.innerHTML = ''; else { const j = Sauce.jars(f.actual, f.jarG); y.innerHTML = !j.ok ? `<div class="err-msg" style="margin-top:6px">${esc(j.error)}</div>` : `<div class="flowrow" style="margin-top:10px"><div><span>Thực thu</span><b>${g3(j.actual)} g</b></div><div><span>Hũ đầy ${g3(j.jarG)} g</span><b>${num(j.full)} hũ</b></div><div><span>Dư</span><b>${g3(j.rest)} g</b></div></div>${j.actual < t.g ? `<div class="xs muted" style="margin-top:4px">Ít hơn ${g3(t.g - j.actual)} g so với lượng theo công thức (hao do bám dụng cụ, không tự bù).</div>` : ''}`; } }
    });
    const buy = document.querySelector('[data-scbuy]');
    if (buy) {
      if (items.length < 2) { buy.innerHTML = `<h3>Danh sách mua chung</h3>${App.empty('Nhập đúng khối lượng cho các vị đã chọn để cộng danh sách mua.', 'scale')}`; return; }
      const L = Sauce.buyList(items); const tot = items.reduce((a, x) => a + x.g, 0);
      buy.innerHTML = `<h3>Danh sách mua chung</h3><p class="small muted" style="margin:0 0 8px">${items.map(x => esc(x.id) + ' ' + g3(x.g) + ' g').join(' · ')} · tổng ${g3(tot)} g sốt. Cộng theo tên nguyên liệu trùng khớp.</p>
        <div class="tw"><table class="t big"><thead><tr><th>Nguyên liệu</th><th class="r hide-m">Dùng cho</th><th class="r">Tổng cần</th></tr></thead><tbody>${L.map(r => `<tr><td>${esc(r.name)}<div class="xs muted hide-d">${esc(r.from.join(', '))}</div></td><td class="r small muted hide-m">${esc(r.from.join(', '))}</td><td class="r bold">${g3(r.need)} g</td></tr>`).join('')}</tbody></table></div>`;
    }
  };

  const refresh = () => App.refresh();
  ACT.scPick = (el) => { const id = el.dataset.id; const i = sc.sel.indexOf(id); if (i >= 0) sc.sel.splice(i, 1); else { sc.sel.push(id); sc.sel.sort(); } refresh(); };
  ACT.scStep = (el) => { sc.step = Number(el.dataset.v); refresh(); };
  ACT.scMode = (el) => { F(el.dataset.id).mode = el.dataset.v; refresh(); };
  ACT.scUnit = (el) => { F(el.dataset.id).unit = el.dataset.v; refresh(); };
  ACT.scQuick = (el) => { const f = F(el.dataset.id); f.value = el.dataset.v; f.unit = el.dataset.u; refresh(); };
  ACT.scJar = (el) => { const f = F(el.dataset.id); if (el.dataset.v === 'custom') { f.jarCustom = true; } else { f.jarCustom = false; f.jarG = el.dataset.v; } refresh(); };
  INP.scIn = (el) => { F(el.dataset.id)[el.dataset.k] = el.value; App.sauceRender(); };
})();
