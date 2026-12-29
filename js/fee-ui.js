/* Bếp Khói Nhà — Menu → Phí gia công (biểu phí BKN-GC-DK-01, khách mang nguyên liệu tại Đồng Kho).
   Chỉ đổi phí mặc định cho đơn MỚI khi admin bấm áp dụng. Không đổi giá bán thành phẩm, công thức, đơn đã lưu. */
(function () {
  'use strict';
  const { icon, esc, money, num, toast, err, confirm, run } = UI;
  const { ACT, INP, CHG } = App;
  const fc = App.st.fee = { code: 'H02', Q: '25', P: '', h: '', runs: '1', special: false, approved: false, by: '', adv: false, o: {} };
  const D = () => Data.state;
  const k1 = (x) => num(Math.round(x * 10) / 10, 1);
  const kgUp = (x) => isFinite(x) ? Math.ceil(x - 1e-9) : null;
  const ST = { block: ['p-bad', 'Dưới hoà vốn · chặn báo tự động'], review: ['p-warn', 'Dưới biên 25% · chủ bếp duyệt'], ok: ['p-ok', 'Đạt biên 25% · vẫn kiểm tải, chi phí thực'] };
  const feeTxt = (v) => v === null ? 'Báo riêng' : money(v);

  function params() {
    const c = Data.cut(fc.code); const def = Data.feeOf(fc.code);
    const P = fc.special && Data.FEE_SPECIAL[fc.code] ? Data.FEE_SPECIAL[fc.code] : (fc.P !== '' ? Data.parseNum(fc.P).value : def);
    const h = fc.h !== '' ? Data.parseNum(fc.h).value : Data.feeHours(fc.code);
    const o = { Q: Data.parseNum(fc.Q).value, P, h, runs: Number(fc.runs) || 1, code: fc.code, approved: fc.approved };
    Object.entries(fc.o).forEach(([k, v]) => { if (v !== '') { const r = Data.parseNum(v); o[k] = r.ok ? (k === 'Y' || k === 'watch' ? r.value / (k === 'Y' ? 100 : 1) : r.value) : NaN; } });
    return { c, def, o };
  }

  App.feeTab = function () {
    const rows = Data.feeDiff(); const applied = Data.feeApplied(); const adm = Data.role !== 'staff';
    const chg = rows.filter(r => r.next !== r.old && !(r.next === null && r.applied));
    const lv = [[35000, 'Ba chỉ chia thanh, gà, ức và đùi vịt, cá đã làm sạch đúng quy cách'], [40000, 'Ba chỉ nguyên tảng, nạc vai, sườn heo, giò rút xương, vịt nguyên con, một số phần bò, bê, dê'], [45000, 'Chân giò còn xương, nạm hoặc ức bò, sườn bò dày, nhóm cần nhiều giờ máy'], [null, 'Đùi bê, dê nguyên xương và xương nấu nước dùng: báo riêng từng lô, không mượn giá mã gần nhất']];
    const codes = (v) => Object.entries(Data.FEE_TABLE).filter(([, x]) => x === v).map(([k]) => k);
    const by = applied ? rows.find(r => r.applied) : null;
    const cuts = Data.CUTS;
    return `<div class="stack">
      <div class="card"><div class="row between wrap" style="gap:10px"><div><div class="eyebrow">Biểu phí ${esc(Data.FEE_CODE)} · đề xuất thử 28/12/2026</div><h3 style="margin:2px 0 0">Phí gia công tại Đồng Kho</h3></div><span class="pill ${applied ? 'p-ok' : 'p-warn'}">${applied ? 'Đang dùng cho đơn mới' : 'Bản xem trước · chưa áp'}</span></div>
        <p class="small muted" style="margin:8px 0 0">Khách mang nguyên liệu. Tính theo <b>kg sống sạch trước ướp</b> (cân nhận, trừ bì; miếng còn xương cân cả xương nếu khách nhận lại). Gói cơ bản: một vị SM01–SM04, ướp, xông sồi, gói tiêu chuẩn; không thu thêm điện, dăm, gia vị. Báo cả cân nhận và cân trả. Lọc xương, làm cá, chia túi, giao tận nơi chỉ thu khi khách yêu cầu và đồng ý trước.</p>
        <div class="alert warn" style="margin-top:12px">${icon('info')}<div class="grow small"><b>Giữ nguyên</b>Giá bán thành phẩm Bếp tự mua nguyên liệu, 4 công thức, lịch ướp và xông, QC, lịch sử và mọi đơn đã lưu (giá nằm trên từng dòng đơn). Mức 80.000–100.000 đ/kg cũ không còn là giá sàn cho đơn mới sau khi áp; không lấy giá cao hơn giữa cũ và mới.</div></div>
        ${applied ? `<div class="small" style="margin-top:10px">Áp lúc ${esc(by.product.feeAt.replace('T', ' '))} · người duyệt <b>${esc(by.product.feeBy)}</b></div>` : ''}
        ${adm ? `<div class="row wrap" style="gap:8px;margin-top:12px;align-items:flex-end">${applied ? `<button class="btn" data-act="feeRevert">${icon('back')}Quay về phí cũ</button>` : `<div class="field" style="min-width:12em"><label for="feeBy">Người duyệt</label><input id="feeBy" class="input" value="${esc(fc.by)}" data-in="feeBy" placeholder="Tên chủ bếp"></div><button class="btn pri" data-act="feeApply">${icon('check')}Áp cho đơn mới (${chg.length} món đổi)</button>`}</div>` : '<div class="hint" style="margin-top:10px">Chỉ admin áp hoặc đổi biểu phí.</div>'}
      </div>
      <div class="split"><div class="stack"><div class="card"><h3>Kiểm một lô</h3><p class="small muted" style="margin:0 0 10px">Q là kg sống sạch <b>thực sự</b> chạy chung trong lượt, cùng chủ nguyên liệu, cùng quy cách. Không dùng kg đặt chưa xác nhận hay tải tối đa của máy; tải sấy 30–40 kg không phải tải xông mặc định.</p>
        <div class="fgrid">
          <div class="field full"><label for="feeCut">Quy cách</label><select id="feeCut" class="input" data-ch="feeCut">${cuts.map(c => `<option value="${c.code}" ${c.code === fc.code ? 'selected' : ''}>${esc(c.code)} · ${esc(c.name)} — ${feeTxt(Data.feeOf(c.code))}</option>`).join('')}</select></div>
          ${fld('Q', 'Khối lượng thực Q', fc.Q, 'kg')}
          ${fld('P', 'Phí P', fc.special ? String(Data.FEE_SPECIAL[fc.code]) : fc.P, 'đ/kg', Data.feeOf(fc.code) === null ? 'Báo riêng: nhập phí dự kiến để kiểm' : 'Mặc định ' + feeTxt(Data.feeOf(fc.code)), fc.special)}
          ${fld('h', 'Giờ máy / lượt', fc.h, 'giờ', 'Gồm 30 phút làm nóng · mặc định ' + num(Data.feeHours(fc.code) || 0, 1))}
          ${fld('runs', 'Số lượt máy', fc.runs, 'lượt', 'Lô chạy 2 lượt thì cộng chi phí cả 2')}
        </div>
        ${Data.FEE_SPECIAL[fc.code] ? `<label class="check" style="margin-top:12px"><input type="checkbox" data-ch="feeSpecial" ${fc.special ? 'checked' : ''}><span class="grow"><b>Thử giá riêng 30.000 đ/kg</b> <span class="small muted">— phương án riêng, không tự chọn</span></span></label>${fc.special ? `<label class="check" style="margin-top:6px"><input type="checkbox" data-ch="feeApproved" ${fc.approved ? 'checked' : ''}><span class="grow">Chủ bếp đã duyệt lô này, còn công suất, có dữ liệu đối chiếu</span></label>` : ''}` : ''}
        <details class="small" style="margin-top:12px" ${fc.adv ? 'open' : ''} data-feeadv><summary>Giả định chi phí (thay bằng số đo thực khi có)</summary><div class="fgrid" style="margin-top:10px">
          ${adv('G', 'Gia vị / kg đầu vào', 'đ', Data.GC_DEF.G, 'Kịch bản 6.000. Bốn vị không xương tạm 3.512–5.539. Nếu thực là 18.000 phải tính lại')}${adv('Y', 'Thu hồi', '%', Data.GC_DEF.Y * 100)}${adv('bag', 'Túi / kg trả', 'đ', Data.GC_DEF.bag)}
          ${adv('kW', 'Công suất', 'kW', Data.GC_DEF.kW)}${adv('kwh', 'Giá điện', 'đ/kWh', Data.GC_DEF.kwh)}${adv('labor', 'Công', 'đ/giờ', Data.GC_DEF.labor, 'Tính cả giờ của chủ bếp')}${adv('opH', 'Giờ thao tác / mẻ', 'giờ', Data.GC_DEF.opH)}${adv('watch', 'Hệ số trông máy', '× giờ', Data.GC_DEF.watch)}
          ${adv('wood', 'Dăm sồi / mẻ', 'đ', Data.GC_DEF.wood)}${adv('clean', 'Vệ sinh, nước / mẻ', 'đ', Data.GC_DEF.clean)}${adv('depr', 'Khấu hao, bảo trì / mẻ', 'đ', Data.GC_DEF.depr)}
        </div></details></div></div>
        <div class="stack"><div class="card" data-feeout></div></div></div>
      <div class="card"><h3>Bốn mức phí</h3>${lv.map(([v, n]) => `<div class="cutbox"><div class="row between wrap" style="gap:8px"><b class="num">${feeTxt(v)}${v ? '<span class="xs muted"> /kg</span>' : ''}</b><span class="xs muted">${codes(v).join(' · ')}</span></div><div class="small muted">${esc(n)}</div></div>`).join('')}
        <div class="cutbox"><div class="row between wrap" style="gap:8px"><b class="num">30.000 đ<span class="xs muted"> /kg</span></b><span class="xs muted">H02</span></div><div class="small muted">Chỉ thử riêng cho H02, một lô đủ điều kiện: chi phí thực dự kiến ≤ 22.500 đ/kg, còn công suất, có dữ liệu đối chiếu và chủ bếp duyệt trước khi báo khách. Không tự chọn, không gắn với mốc kg.</div></div>
        <div class="hint" style="margin-top:8px">Mốc so sánh: heo quay gia công 30.000 đ/kg tại Đồng Kho (cần xác nhận cân trước hay sau, đã gồm ướp, gói chưa). Ví dụ 3 kg ba chỉ chia thanh = 105.000 đ, nguyên tảng = 120.000 đ, quay = 90.000 đ.</div></div>
      <details class="card" data-feediff><summary><b>Chênh lệch theo món</b> <span class="small muted">· ${chg.length} món đổi phí khi áp</span></summary><p class="small muted" style="margin:0 0 8px">Phí mặc định khi lên dòng "của khách". Món có cùng quy cách thu cùng phí (ba chỉ đen hay ba chỉ thường đều theo H01 / H02), không cộng giá nguyên liệu khách mang tới.</p>
        <div class="tw"><table class="t"><thead><tr><th>Món</th><th>Mã</th><th class="r">Phí cũ</th><th class="r">Phí mới</th></tr></thead><tbody>${rows.map(r => `<tr data-feerow="${r.product.id}"><td>${esc(r.product.name)}</td><td>${esc(r.code)}</td><td class="r num">${money(r.old)}</td><td class="r num ${r.next === null ? '' : r.next < r.old ? 'down' : ''}"><b>${feeTxt(r.next)}</b></td></tr>`).join('')}</tbody></table></div></details>
      <div class="card"><h3>Quy tắc nhận đơn</h3><ol class="glist small">
        <li>Chưa có tải xông, chi phí và lịch thực được duyệt thì chỉ báo giá dự kiến. Không hạ yêu cầu kiểm soát mẻ để đạt giá.</li>
        <li>Ưu tiên lô gia đình, đám tiệc một đầu mối, cùng chủ nguyên liệu, cùng quy cách và lịch xông. Không tự ghép nguyên liệu nhiều khách hoặc với hàng bán của Bếp; chưa có quy trình riêng được duyệt thì tính mẻ riêng. Đổi ngày không hạ giá vốn nếu vẫn mở tủ riêng.</li>
        <li>Dưới hoà vốn: chặn báo tự động. Từ hoà vốn tới dưới 25%: hiện số dư, chủ bếp duyệt. Đạt 25% vẫn cần dữ liệu tin cậy và đủ điều kiện nhận lô.</li>
        <li>Đơn nhỏ không đủ điều kiện: báo trước <b>một giá trọn mẻ</b> = tổng chi phí / 0,75, làm tròn lên 5.000 đ (không cộng chồng phí/kg), hoặc đề xuất đặt cùng lô của chính khách, hoặc mua thành phẩm sẵn. Khách không chấp thuận thì không nhận chạy riêng. Không tự thêm phụ phí, không tự đổi loại đơn.</li>
        <li>Ưu tiên đo 3 mẻ thực: cân dăm trước và sau, ghi phút cân, ướp, xếp, theo dõi, đóng, vệ sinh; kWh thực; đếm túi; chi phí giữ lạnh riêng. Không xoá tiền công chủ bếp hoặc khấu hao để ép giá.</li></ol></div>
    </div>`;
  };
  function fld(k, label, val, unit, hint, dis) { return `<div class="field"><label for="fee_${k}">${label}</label><div class="unit-wrap"><input id="fee_${k}" class="input num" inputmode="decimal" value="${esc(val)}" data-in="feeIn" data-k="${k}" ${dis ? 'disabled' : ''} placeholder="${k === 'P' ? esc(Data.feeOf(fc.code) == null ? '' : String(Data.feeOf(fc.code))) : k === 'h' ? esc(String(Data.feeHours(fc.code) || '')) : ''}"><span class="u">${unit}</span></div>${hint ? `<div class="hint">${esc(hint)}</div>` : ''}</div>`; }
  function adv(k, label, unit, def, hint) { return `<div class="field"><label for="feeo_${k}">${label}</label><div class="unit-wrap"><input id="feeo_${k}" class="input num" inputmode="decimal" value="${esc(fc.o[k] || '')}" placeholder="${esc(String(def).replace('.', ','))}" data-in="feeOpt" data-k="${k}"><span class="u">${unit}</span></div>${hint ? `<div class="hint">${esc(hint)}</div>` : ''}</div>`; }

  App.feeRender = function () {
    const box = document.querySelector('[data-feeout]'); if (!box) return;
    const { c, o } = params(); const r = Data.gcCalc(o);
    if (!r.ok) { box.innerHTML = `<div class="alert bad">${icon('alert')}<div class="grow"><b>Chặn tự chốt</b>${esc(r.msg)}${Data.feeOf(fc.code) === null && !(o.P > 0) ? '<div class="small">Mã này báo riêng: nhập phí dự kiến để kiểm.</div>' : ''}</div></div>`; return; }
    const [cls, lbl] = ST[r.status];
    const qs = [5, 10, 15, 20, 25, 30, 35];
    box.innerHTML = `<div class="row between wrap" style="gap:8px"><div><div class="eyebrow">${esc(c ? c.code : fc.code)} · ${num(r.Q, 2)} kg × ${money(r.P)}</div><h3 style="margin:2px 0 0">Số dư ${r.net >= 0 ? '+' : ''}${money(r.net)}</h3></div><span class="pill ${cls}" data-feestatus="${r.status}">${lbl}</span></div>
      <div class="sum gcsum" style="margin-top:10px">
        <div><span>Doanh thu P × Q</span><b class="num">${money(r.rev)}</b></div>
        <div><span>Chi phí chung F${r.runs > 1 ? ' (' + r.runs + ' lượt)' : ''}</span><b class="num">${money(r.F)}</b></div>
        <div><span class="small muted">Điện ${money(r.power)} · công ${money(r.labor)} · dăm, vệ sinh, khấu hao ${money(r.F1 - r.power - r.labor)} / lượt</span><span></span></div>
        <div><span>Chi phí biến đổi b × Q</span><b class="num">${money(r.b)}/kg × ${num(r.Q, 2)} = ${money(r.b * r.Q)}</b></div>
        <div><span>Tổng chi</span><b class="num">${money(r.cost)}</b></div>
        <div><span>Biên sản xuất</span><b class="num">${num(Math.round(r.margin * 10000) / 100, 2)}%</b></div>
        <div><span>Vốn / kg</span><b class="num">${money(r.costKg)}</b></div>
        <div class="tot"><span>Số dư trước chi phí ngoài dự toán</span><b class="num">${money(r.net)}</b></div></div>
      ${r.status === 'ok' && r.slack >= 0 ? `<div class="hint">Còn ${money(r.slack)} cả mẻ trước khi tụt dưới 25%.</div>` : ''}
      ${r.special ? `<div class="alert ${r.specialOk ? 'ok' : 'warn'}" style="margin-top:10px">${icon('info')}<div class="grow small"><b>Giá riêng 30.000 đ/kg</b>${r.specialOk ? 'Đủ điều kiện kiểm: vốn ' + money(r.costKg) + '/kg ≤ 22.500 và đã duyệt.' : 'Chưa đủ điều kiện: cần vốn/kg ≤ 22.500 (đang ' + money(r.costKg) + ') và chủ bếp duyệt.'}</div></div>` : ''}
      <div class="tri" style="margin-top:12px"><span><small>Hoà vốn từ</small>${kgUp(r.beKg) != null ? kgUp(r.beKg) + ' kg/mẻ' : 'Không đạt'}</span><span><small>Đạt biên 25% từ</small>${kgUp(r.tKg) != null ? kgUp(r.tKg) + ' kg/mẻ' : 'Không đạt'}</span><span><small>Trần vốn/kg để đạt 25%</small>${money(r.capKg)}</span></div>
      <div class="hint">Mốc kg làm tròn lên từ mô hình, không phải mức nhận tối thiểu của khách. Cân thực dùng đúng số gam của lô.</div>
      ${r.status !== 'ok' ? `<div class="alert ${r.status === 'block' ? 'bad' : 'warn'}" style="margin-top:12px">${icon('alert')}<div class="grow small"><b>${r.status === 'block' ? 'Không báo tự động' : 'Chuyển chủ bếp duyệt'}</b>Phần tiền theo kg của khách là ${money(r.rev)}, không phải cam kết mở tủ riêng. Nếu khách muốn chạy riêng: báo trọn mẻ <b data-feesolo>${money(r.solo)}</b> (tổng chi / 0,75, làm tròn lên 5.000 đ), hoặc gợi ý đặt cùng lô của chính khách, mua thành phẩm sẵn.</div></div>` : ''}
      <div class="lbl" style="margin:14px 2px 6px">Số dư theo khối lượng lô (cùng giả định)</div>
      <div class="tw"><table class="t"><thead><tr><th class="r">Lô</th><th class="r">Vốn/kg</th><th class="r">Số dư</th><th class="r">Biên</th></tr></thead><tbody>${qs.map(q => { const x = Data.gcCalc({ ...o, Q: q }); return x.ok ? `<tr><td class="r">${q} kg</td><td class="r num">${money(x.costKg)}</td><td class="r num" style="color:var(--${x.net < 0 ? 'bad' : x.margin < 0.25 ? 'warn' : 'ok'})">${x.net >= 0 ? '+' : ''}${money(x.net)}</td><td class="r num">${k1(x.margin * 100)}%</td></tr>` : ''; }).join('')}</tbody></table></div>`;
  };

  /** Ghi chú cho dòng "của khách" trong form lên đơn. */
  App.gcNote = function (p, kgIn, price) {
    if (!p || !p.cutId) return '';
    if (p.feeQuote && !(price > 0)) return ' · Mã báo riêng: nhập phí đã báo khách.';
    if (!p.feeCode || !(kgIn > 0) || !(price > 0)) return '';
    const r = Data.gcCalc({ Q: kgIn, P: price, h: Data.feeHours(p.cutId), code: Data.cut(p.cutId) && Data.cut(p.cutId).code });
    if (!r.ok || r.status === 'ok') return '';
    return r.status === 'block' ? ` · Lô ${num(kgIn, 2)} kg chạy riêng sẽ dưới hoà vốn: chỉ nhận khi ghép lịch hợp lệ, hoặc báo trọn mẻ ${money(r.solo)}.` : ` · Lô ${num(kgIn, 2)} kg chạy riêng chưa đạt biên 25%: chủ bếp duyệt.`;
  };

  ACT.feeApply = async () => {
    const by = (fc.by || '').trim(); if (!by) { const i = document.getElementById('feeBy'); if (i) { i.classList.add('err'); i.focus(); } return err('Nhập tên người duyệt biểu phí.'); }
    const n = Data.feeDiff().filter(r => !r.applied).length;
    if (!(await confirm({ title: 'Áp biểu phí ' + Data.FEE_CODE + '?', message: `Đổi phí gia công mặc định của ${n} món cho đơn MỚI. Đơn đã lưu, giá bán thành phẩm và công thức giữ nguyên. Mã báo riêng (T06, D02, B01, B02) phải nhập phí khi lên đơn. Quay về phí cũ được.`, ok: 'Áp cho đơn mới' }))) return;
    run(null, () => { Actions.applyFeeTable(by); App.refresh(); }, 'Đã áp biểu phí cho đơn mới');
  };
  ACT.feeRevert = async () => {
    if (!(await confirm({ title: 'Quay về phí gia công cũ?', message: 'Đơn mới dùng lại phí trước khi áp biểu phí. Đơn đã lưu giữ nguyên.', ok: 'Quay về' }))) return;
    run(null, () => { Actions.revertFeeTable(); App.refresh(); }, 'Đã quay về phí cũ');
  };
  INP.feeBy = (el) => { fc.by = el.value; el.classList.remove('err'); };
  INP.feeIn = (el) => { fc[el.dataset.k] = el.value; App.feeRender(); };
  INP.feeOpt = (el) => { fc.o[el.dataset.k] = el.value; App.feeRender(); };
  CHG.feeCut = (el) => { fc.code = el.value; fc.P = ''; fc.h = ''; fc.special = false; fc.approved = false; App.refresh(); };
  CHG.feeSpecial = (el) => { fc.special = el.checked; fc.approved = false; App.refresh(); };
  CHG.feeApproved = (el) => { fc.approved = el.checked; App.feeRender(); };
  document.addEventListener('toggle', (e) => { if (e.target && e.target.matches && e.target.matches('[data-feeadv]')) fc.adv = e.target.open; }, true);
})();
