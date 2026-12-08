/* Khói Bếp Nhà — dữ liệu, phép tính, hành động. Một tài khoản chung trong nhà. */
(function (root) {
  'use strict';
  const KEY = 'khoibep-nha-v4';
  const VERSION = '4.3.0';
  const TZ = 'Asia/Ho_Chi_Minh';

  /* ---------- Thời gian (lưu dạng giờ địa phương 'YYYY-MM-DDTHH:mm') ---------- */
  let clock = null;
  const nowD = () => clock ? new Date(clock) : new Date();
  function localParts(d) {
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d);
    const o = {}; f.forEach(p => o[p.type] = p.value); if (o.hour === '24') o.hour = '00'; return o;
  }
  const nowLocal = () => { const o = localParts(nowD()); return `${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}`; };
  const today = () => nowLocal().slice(0, 10);
  function addDays(dateStr, n) { const d = new Date(dateStr.slice(0, 10) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  const dayOf = (dt) => dt ? String(dt).slice(0, 10) : '';
  const timeOf = (dt) => dt && dt.length > 10 ? dt.slice(11, 16) : '';
  const minutesSince = (dt) => Math.round((new Date(nowLocal() + ':00Z') - new Date(dt + ':00Z')) / 60000);
  const fmtMin = (m) => m >= 60 ? (Math.floor(m / 60) + ' giờ' + (m % 60 ? ' ' + (m % 60) + ' phút' : '')) : m + ' phút';
  const addMinutes = (dt, m) => { const d = new Date(dt + ':00Z'); d.setUTCMinutes(d.getUTCMinutes() + m); return d.toISOString().slice(0, 16); };
  const validDT = (s) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s || '');

  /* ---------- Số ---------- */
  function parseNum(input) {
    let s = String(input == null ? '' : input).trim().replace(/\s+/g, '');
    if (!s) return { ok: false, error: 'Chưa nhập số' };
    if (!/^[0-9.,]+$/.test(s)) return { ok: false, error: 'Chỉ nhập số, dấu phẩy hoặc dấu chấm' };
    const c = (s.match(/,/g) || []).length, d = (s.match(/\./g) || []).length;
    if ((c && d) || c > 1 || d > 1) return { ok: false, error: 'Số chưa rõ: dùng 0,75 hoặc 0.75' };
    const v = Number(s.replace(',', '.'));
    return isFinite(v) ? { ok: true, value: v } : { ok: false, error: 'Số không hợp lệ' };
  }
  function parseMoney(input) {
    const s = String(input == null ? '' : input).trim().replace(/[\s.,đ₫]/g, '');
    if (!s) return { ok: true, value: 0 };
    if (!/^\d+$/.test(s)) return { ok: false, error: 'Số tiền chỉ gồm chữ số' };
    return { ok: true, value: Number(s) };
  }
  const r2 = (x, d = 4) => { const f = 10 ** d; return Math.round((x + Number.EPSILON) * f) / f; };

  /* ---------- Trạng thái ---------- */
  let state = null;
  const listeners = [];
  const uid = (p) => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const ls = () => { try { return root.localStorage || null; } catch (e) { return null; } };
  function save() {
    state.savedAt = nowLocal();
    const s = ls(); if (s) { try { s.setItem(KEY, JSON.stringify(state)); } catch (e) { /* đầy bộ nhớ */ } }
    listeners.forEach(fn => { try { fn(); } catch (e) { console.warn(e); } });
  }
  function load() {
    const s = ls(); let raw = null;
    if (s) { try { raw = s.getItem(KEY); } catch (e) { raw = null; } }
    if (raw) { try { state = JSON.parse(raw); } catch (e) { state = null; } }
    if (!state || !Array.isArray(state.orders)) { state = seed(); save(); }
    migrate();
    return state;
  }
  function migrate() {
    let ch = false;
    (state.orders || []).forEach(o => o.lines.forEach(l => { if (l.recipeId === undefined) { const p = product(l.productId); l.recipeId = p && needsBatch(p) ? p.recipeId || null : null; ch = true; } }));
    (state.batches || []).forEach(b => { if (!b.flow) { ensureFlow(b); if (b.status === 'done') FLOW.forEach(st => { b.flow.done[st.key] = b.doneAt || nowLocal(); }); delete b.steps; delete b.weighed; ch = true; } });
    (state.recipes || []).forEach(r => { if (r.coreTemp == null) { r.coreTemp = r.id === 'r_hrsa' ? 74 : 63; ch = true; } if (r.marinateMin == null) { const m = String(r.marinate || '').match(/(\d+)\s*(?:[–-]\s*\d+\s*)?(giờ|phút)/); r.marinateMin = m ? (m[2] === 'giờ' ? Number(m[1]) * 60 : Number(m[1])) : 0; ch = true; } });
    plan();
    if (applySpec(state)) ch = true;
    // mã khách KH001, KH002… (theo thứ tự tạo)
    (state.customers || []).forEach(c => { if (!c.code) { c.code = 'KH' + String(nextSeq('KH')).padStart(3, '0'); ch = true; } });
    (state.batches || []).forEach(b => { if (!b.slot || !b.day) { b.day = dayOf(b.startAt); b.slot = slotFor(timeOf(b.startAt)); b.startAt = slotStart(b.day, b.slot); ch = true; } });
    (state.orders || []).forEach(o => { if (!o.customerId && o.customerName) { o.customerId = resolveCustomer(o.customerName, '').id; o.customerName = ''; ch = true; } });
    if (ch) save();
  }
  const normName = (x) => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const digits = (x) => String(x || '').replace(/\D/g, '');
  /** Tìm khách theo SĐT rồi theo tên (không phân biệt hoa thường); chưa có thì tạo mới vào danh bạ. */
  function resolveCustomer(name, phone) {
    const nm = String(name || '').trim().replace(/\s+/g, ' '); const ph = String(phone || '').replace(/\s/g, '');
    if (!nm && !ph) throw new Error('Nhập tên khách.');
    const live = state.customers.filter(c => !c.deleted);
    let c = ph ? live.find(x => x.phone && digits(x.phone).slice(-9) === digits(ph).slice(-9)) : null;
    if (!c && nm) c = live.find(x => normName(x.name) === normName(nm));
    if (c) { if (ph && !c.phone) c.phone = ph; return c; }
    return Actions._addCustomer({ name: nm || ph, phone: ph });
  }
  function lastOrderOf(cid) { return liveOrders().filter(o => o.customerId === cid && !o.cancelled).sort((a, c) => (c.createdAt || '').localeCompare(a.createdAt || ''))[0] || null; }
  function tx(fn) { const snap = JSON.stringify(state); try { const r = fn(); save(); return r; } catch (e) { state = JSON.parse(snap); throw e; } }
  function nextSeq(k) {
    state.seq = state.seq || {};
    if (k === 'KH') { const mx = Math.max(0, ...(state.customers || []).map(c => Number(String(c.code || '').replace(/^KH/, '')) || 0)); state.seq.KH = Math.max(state.seq.KH || 0, mx); }
    state.seq[k] = (state.seq[k] || 0) + 1; return state.seq[k];
  }
  function nextCode(prefix, dateStr) {
    const d = (dateStr || today()).slice(2, 10).replace(/-/g, '');
    state.seq = state.seq || {}; const k = prefix + d; state.seq[k] = (state.seq[k] || 0) + 1;
    return `${prefix}${d}-${state.seq[k]}`;
  }

  /* ---------- Tra cứu ---------- */
  const find = (arr, id) => (arr || []).find(x => x.id === id);
  const product = (id) => find(state.products, id);
  const recipe = (id) => find(state.recipes, id);
  const ingredient = (id) => find(state.ingredients, id);
  const customer = (id) => find(state.customers, id);
  const order = (id) => find(state.orders, id);
  const batch = (id) => find(state.batches, id);
  const liveOrders = () => state.orders.filter(o => !o.deleted);
  const liveBatches = () => state.batches.filter(b => !b.deleted);

  /* ---------- Bảng 6 vị chính thức (bản thử nội bộ, g/kg đã sơ chế) ---------- */
  const SPEC_V = 2;
  const ING_NAMES = { mam: 'Nước mắm', muoi: 'Muối mịn', thotnot: 'Đường thốt nốt', matong: 'Mật ong', sa: 'Sả băm', rieng: 'Riềng tươi băm', hanh: 'Hành tím băm', toi: 'Tỏi băm', tieurung: 'Tiêu đen giã', tieudo: 'Tiêu đỏ khô giã', macken: 'Mắc khén giã', doi: 'Hạt dổi ăn giã', quyt: 'Vỏ quýt bào (phần vỏ màu)', dau: 'Dầu trung tính' };
  const SPEC = {
    r_sm01: { name: 'Hương Rừng Nguyên Bản', altName: '', verified: true, vals: { mam: 20, muoi: 4, thotnot: 13, sa: 14, rieng: 3, hanh: 10, toi: 9, tieurung: 1.2, macken: 0.6, doi: 0.25, quyt: 1, dau: 3 },
      layers: { dau: 'Dổi và mắc khén thơm vừa, vỏ quýt thoảng nhẹ.', giua: 'Sả dẫn, hành tím và tỏi làm vị đầy hơn, tiêu đen chỉ hơi ấm.', nen: 'Mắm đậm vừa, đường thốt nốt làm vị tròn, vẫn nhận ra vị ngọt tự nhiên.', hau: 'Khói sồi nhẹ, chút ấm từ tiêu và mắc khén.' } },
    r_sm02: { name: 'Mật Rừng Tây Nguyên', altName: 'Mật Rừng', verified: false, vals: { mam: 20, muoi: 4, thotnot: 8, matong: 14, sa: 12, rieng: 2, hanh: 10, toi: 8, tieurung: 1, macken: 0.3, doi: 0.15, quyt: 0.6 },
      layers: { dau: 'Thoảng vỏ quýt và hạt dổi, mắc khén rất nhẹ.', giua: 'Sả, hành tím và riềng cho hương ấm dịu.', nen: 'Mật ong và đường thốt nốt cho vị ngọt tròn, nước mắm giữ độ đậm.', hau: 'Khói dịu, đọng chút ngọt và hương riềng.' } },
    r_sm03: { name: 'Hương Rừng Tiêu Đỏ', altName: '', verified: true, vals: { mam: 20, muoi: 4, thotnot: 11, sa: 10, rieng: 3, hanh: 10, toi: 9, tieudo: 3.5, macken: 0.65, doi: 0.2, quyt: 0.6, dau: 3 },
      layers: { dau: 'Mắc khén và vỏ quýt thoảng trước, hạt dổi ở nền hương.', giua: 'Tiêu đỏ nổi rõ khi nhai, tỏi, riềng và hành tím bổ sung độ ấm.', nen: 'Mắm đậm vừa, đường thốt nốt giữ hậu ngọt nhẹ.', hau: 'Tiêu cay ấm kéo dài, khói sồi theo sau.' } },
    r_sm04: { name: 'Hương Rừng Sả Riềng', altName: '', verified: true, vals: { mam: 19, muoi: 4, thotnot: 11, sa: 20, rieng: 6, hanh: 9, toi: 8, tieurung: 0.8, macken: 0.3, doi: 0.15, quyt: 0.5, dau: 3 },
      layers: { dau: 'Dổi, mắc khén và vỏ quýt thoảng nhẹ.', giua: 'Sả thơm rõ, riềng ấm sau một nhịp nhai, hành tỏi ở nền.', nen: 'Mắm và đường thốt nốt cân bằng, vị ngọt tự nhiên còn rõ.', hau: 'Riềng hơi ấm, khói sồi thoảng ở cuối.' } },
    r_sm05: { name: 'Hương Quýt Rừng', altName: '', verified: true, vals: { mam: 18, muoi: 3.5, thotnot: 10, sa: 8, rieng: 1.5, hanh: 8, toi: 7, tieurung: 0.5, macken: 0.2, doi: 0.1, quyt: 1.8, dau: 3 },
      layers: { dau: 'Vỏ quýt rõ nhất trong bộ sáu vị, dổi và mắc khén ở mức gợi hương.', giua: 'Sả và tỏi nhẹ, tiêu đen chỉ để lại chút ấm.', nen: 'Mặn dịu, ngọt nhẹ, dễ nhận ra vị riêng của nguyên liệu chính.', hau: 'Vỏ quýt còn thoảng, khói sồi rất nhẹ, tránh vị đắng từ cùi quýt.' } },
    r_sm06: { name: 'Hương Rừng Sồi Trầm', altName: '', verified: true, vals: { mam: 21, muoi: 4, thotnot: 10, sa: 9, rieng: 5, hanh: 11, toi: 10, tieurung: 2.5, macken: 0.7, doi: 0.4, quyt: 0.4, dau: 3 },
      layers: { dau: 'Hạt dổi và mắc khén rõ hơn, vỏ quýt thoảng.', giua: 'Riềng và tiêu đen cho vị ấm sâu, hành tỏi làm hương đầy hơn.', nen: 'Mắm đậm, đường thốt nốt vừa đủ để làm tròn vị.', hau: 'Khói sồi ấm và trầm, kết thúc sạch vị, tránh hậu đắng hoặc khét.' } }
  };
  const specLines = (v) => Object.entries(v).filter(([, x]) => x > 0).map(([k, x]) => ({ ingredientId: 'i_' + k, perKg: x }));
  /** Đưa 6 vị về đúng bảng chính thức (chạy một lần cho dữ liệu cũ; máy chạy trước đồng bộ cho máy khác). */
  function applySpec(st) {
    let ch = false;
    Object.keys(ING_NAMES).forEach(k => { const ing = (st.ingredients || []).find(i => i.id === 'i_' + k); if (ing && ing.name !== ING_NAMES[k] && !ing.renamed) { ing.name = ING_NAMES[k]; ch = true; } });
    Object.entries(SPEC).forEach(([id, sp]) => {
      const rc = (st.recipes || []).find(r => r.id === id); if (!rc || (rc.specV || 1) >= SPEC_V) return;
      Object.assign(rc, { name: sp.name, altName: sp.altName, sourceVerified: sp.verified, lines: specLines(sp.vals), layers: { ...sp.layers }, desc: sp.layers.giua + ' ' + sp.layers.nen, version: 'Bản thử nội bộ 2', specV: SPEC_V });
      ch = true;
    });
    return ch;
  }

  /* ---------- Ca làm: mỗi ngày 3 mẻ cố định ---------- */
  const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const dowOf = (d) => new Date(String(d).slice(0, 10) + 'T00:00:00Z').getUTCDay();
  const DEF_SLOTS = [{ key: 's1', name: 'Mẻ sáng', time: '06:00' }, { key: 's2', name: 'Mẻ trưa', time: '11:00' }, { key: 's3', name: 'Mẻ chiều', time: '16:00' }];
  const DEF_PLAN = { capKg: 15, prepMin: 60, finishMin: 240, bufferMin: 30 };
  function plan() {
    const st = state.settings = state.settings || {};
    if (!Array.isArray(st.slots) || st.slots.length !== 3) st.slots = DEF_SLOTS.map(x => ({ ...x }));
    Object.keys(DEF_PLAN).forEach(k => { if (!(Number(st[k]) >= 0)) st[k] = DEF_PLAN[k]; });
    return st;
  }
  const slots = () => plan().slots;
  const slotDef = (key) => slots().find(x => x.key === key) || null;
  const hm = (t) => Number(String(t).slice(0, 2)) * 60 + Number(String(t).slice(3, 5));
  /** Ca gần nhất với một giờ bất kỳ (dùng khi chuyển dữ liệu cũ). */
  const slotFor = (time) => slots().reduce((best, x) => Math.abs(hm(x.time) - hm(time || '06:00')) < Math.abs(hm(best.time) - hm(time || '06:00')) ? x : best).key;
  const slotStart = (day, key) => day + 'T' + slotDef(key).time;
  const dm = (day) => day.slice(8, 10) + '/' + day.slice(5, 7);
  const slotLabel = (day, key) => (slotDef(key) ? slotDef(key).name : 'Mẻ') + ' · ' + DOW[dowOf(day)] + ' ' + dm(day);
  const batchAt = (day, key) => liveBatches().find(b => b.status !== 'cancelled' && b.day === day && b.slot === key) || null;
  /** Mẻ còn nhận thêm món: chưa qua sơ chế, chưa xong, chưa huỷ. */
  const isOpen = (b) => !!b && !b.deleted && b.status !== 'done' && b.status !== 'cancelled' && flowIndex(b) < 2;
  const readyAt = (startAt, marinateMin) => { const p = plan(); return addMinutes(startAt, Number(p.prepMin) + (marinateMin || 0) + Number(p.finishMin)); };
  function batchMarinate(b) { return Math.max(0, ...breakdown(b).groups.map(g => (g.recipe && g.recipe.marinateMin) || 0)); }
  const batchReady = (b) => readyAt(b.startAt, batchMarinate(b));
  function batchKg(b, exceptOrderId) { return batchLines(b).filter(l => !exceptOrderId || l.orderId !== exceptOrderId).reduce((a, l) => a + (lineRawKg(l, b) || 0), 0); }
  /**
   * Gợi ý mẻ cho một đơn: mẻ MUỘN NHẤT vẫn xong trước giờ giao (trừ khoảng đệm), sau giờ nhận nguyên liệu khách,
   * còn chỗ (≤ sức chứa). Hết chỗ thì lấy mẻ kịp giờ dù vượt sức chứa; không mẻ nào kịp thì lấy mẻ sớm nhất (báo trễ).
   */
  function suggestSlot(d) {
    const p = plan(); const now = nowLocal();
    const bl = (d.lines || []).filter(l => needsBatch(product(l.productId)));
    if (!bl.length) return null;
    const mm = Math.max(0, ...bl.map(l => { const rc = lineRecipe(l); return (rc && rc.marinateMin) || 0; }));
    const kgNew = bl.reduce((a, l) => a + (lineRawKg(l) || 0), 0);
    const from = d.receiveAt && bl.some(l => l.owner === 'CUSTOMER') && d.receiveAt > now ? d.receiveAt : now;
    const cands = [];
    for (let i = -1; i < 15; i++) {
      const day = addDays(today(), i);
      slots().forEach(sl => {
        const start = slotStart(day, sl.key); const b = batchAt(day, sl.key);
        if (b && !isOpen(b)) return;
        // mẻ đã tới giờ nhưng chưa bắt đầu sơ chế vẫn nhận thêm trong 90 phút
        if (start < from && !(from === now && b && flowIndex(b) === 0 && start >= addMinutes(now, -90))) return;
        const load = b ? batchKg(b, d.orderId) : 0;
        const ready = readyAt(start, Math.max(mm, b ? batchMarinate(b) : 0));
        const keys = new Set(bl.map(l => l.productId + '|' + ((lineRecipe(l) || {}).id || '')));
        const mates = b ? [...new Set(batchLines(b).filter(x => !x.extra && x.orderId !== d.orderId && keys.has(x.productId + '|' + ((lineRecipe(x, b) || {}).id || ''))).map(x => x.orderId))] : [];
        cands.push({ day, slot: sl.key, label: slotLabel(day, sl.key), startAt: start, readyAt: ready, load, kg: kgNew, batchId: b ? b.id : null, mates, full: load + kgNew > Number(p.capKg) + 1e-9, fits: !d.dueAt || ready <= addMinutes(d.dueAt, -Number(p.bufferMin)) });
      });
    }
    if (!cands.length) return null;
    let pick, why;
    if (d.dueAt) {
      const fit = cands.filter(c => c.fits); const room = fit.filter(c => !c.full);
      // Tự gom: ưu tiên mẻ kịp giờ đã có khách cùng nguyên liệu + cùng vị (trùng ngày, ca, nguyên liệu, vị)
      const grouped = room.filter(c => c.mates.length);
      if (grouped.length) { pick = grouped[grouped.length - 1]; why = 'ok'; }
      else if (room.length) { pick = room[room.length - 1]; why = 'ok'; } else if (fit.length) { pick = fit.reduce((a, c) => c.load < a.load ? c : a); why = 'full'; } else { pick = cands[0]; why = 'late'; }
    } else { pick = cands.find(c => !c.full) || cands[0]; why = pick.full ? 'full' : 'ok'; }
    return { ...pick, why, marinateMin: mm, cands };
  }
  const KIND = { thit: 'Thịt', ca: 'Cá', khac: 'Món kèm' };

  /* ---------- Quy trình làm mẻ (8 bước, xác nhận tuần tự) ---------- */
  const FLOW = [
    { key: 'check', title: 'Chốt mẻ: đủ hàng từng khách', short: 'Chốt mẻ', why: 'Đối chiếu từng khách theo mã: đúng nguyên liệu, đúng vị, đủ kg. Đủ hết thì xác nhận đủ mẻ và bắt đầu làm.', roster: true,
      checks: ['Thịt, cá còn lạnh 0–4°C, không mùi lạ, bao gói nguyên vẹn', 'Bàn, dao, thớt, khay đã rửa sạch; khu cá để riêng'],
      notes: ['Nguyên liệu ấm, có mùi hoặc nhớt: để riêng, báo người nhà quyết định, không đưa vào mẻ.', 'Đồ đông lạnh: rã đông trong tủ mát từ hôm trước, không rã ngoài nhiệt độ phòng.'] },
    { key: 'prep', title: 'Sơ chế', short: 'Sơ chế', why: 'Tỉa sạch, để ráo và cân lại để app tính gia vị theo số kg thật.', input: 'prepKg',
      checks: ['Rửa tay bằng xà phòng, đeo găng tay sạch', 'Tỉa gân, mỡ dư, mô cứng; cắt miếng đều độ dày', 'Cá: phi lê ở khu riêng, kiểm và nhổ hết xương', 'Không rửa thịt dưới vòi nước mạnh (tránh văng bẩn); dùng khăn giấy thấm', 'Để ráo, cân lại phần đã tỉa và nhập số kg bên dưới'],
      notes: ['Số kg sau sơ chế nhập vào là căn cứ để cân gia vị ở bước sau.', 'Phần tỉa của khách gia công: gói riêng trả khách nếu đã hẹn.'] },
    { key: 'weigh', title: 'Cân gia vị', short: 'Cân gia vị', why: 'Cân đúng định lượng theo công thức cho từng món. Đánh dấu từng dòng khi đã cân xong.', input: 'spices',
      checks: [],
      notes: ['Cân từng món ra tô riêng, ghi tên món lên tô.', 'Gia vị nhẹ (tiêu, ớt, nghệ) dùng cân tiểu ly chia 0,1 g.', 'Món nào chưa có công thức thì không qua được bước này — tạo công thức trước.'] },
    { key: 'marinate', title: 'Ướp', short: 'Ướp', why: 'Ướp đúng cách và đủ giờ trong tủ mát để thịt thấm vị mà vẫn an toàn.', input: 'marinate',
      checks: ['Hoà tan đường và muối vào nước mắm', 'Trộn sả, tỏi, hành, gừng, tiêu, ớt, nghệ; cuối cùng cho dầu', 'Cho thịt cá vào, trộn đều, xoa kỹ từng miếng', 'Đậy kín hoặc cho vào túi; dán tên mẻ, tên khách, giờ bắt đầu ướp', 'Cất ngay vào tủ mát 0–4°C'],
      notes: ['Bấm xác nhận ngay khi cất tủ — app ghi giờ bắt đầu ướp và báo giờ sớm nhất được nướng cho từng món.', 'Không ướp ở nhiệt độ phòng.'] },
    { key: 'oven', title: 'Chuẩn bị lò', short: 'Chuẩn bị lò', why: 'Lò đủ nóng, khay thoáng thì chín đều, khói đẹp, không đắng.',
      checks: ['Gạt bớt sả, tỏi bám trên mặt thịt (dễ cháy, gây đắng)', 'Đổ bỏ nước ướp đã tiếp xúc thịt sống, không dùng lại', 'Làm nóng lò / khoang xông khoảng 107–149°C', 'Cân dăm gỗ sồi cho mẻ xông (bỏ qua nếu chỉ nướng)', 'Xếp khay thoáng, miếng không chồng lên nhau', 'Đầu đo nhiệt sạch và hoạt động bình thường'],
      notes: ['Nếu chưa đủ giờ ướp tối thiểu, app sẽ hỏi lại trước khi cho qua bước.'] },
    { key: 'cook', title: 'Nướng / xông & đo nhiệt tâm', short: 'Nướng / xông', why: 'Đo nhiệt ở tâm miếng dày nhất là cách duy nhất biết chắc thịt đã chín an toàn.', input: 'core',
      checks: ['Ghi nhớ giờ cho vào lò, theo dõi màu và khói', 'Đảo / xoay khay nếu lò nóng không đều', 'Đo ở phần dày nhất của miếng to nhất, không chạm xương', 'Lấy ra nghỉ 3 phút rồi đo lại cho chắc', 'Nhập nhiệt tâm đo được của từng món bên dưới'],
      notes: ['Heo rừng / heo lai: tâm ≥ 74°C. Heo nhà, bò, dê, gà, cá: tâm ≥ 63°C (mức tối thiểu ghi trong từng công thức).', 'Chưa đạt thì nướng tiếp rồi đo lại — app không cho qua bước khi nhiệt chưa đủ.'] },
    { key: 'cool', title: 'Làm nguội', short: 'Làm nguội', why: 'Làm nguội nhanh để vi khuẩn không kịp phát triển.',
      checks: ['Chia ra khay nông, không đậy kín khi còn nóng', 'Trong 2 giờ kể từ lúc ra lò: phải xuống dưới 21°C', 'Trong 6 giờ kể từ lúc ra lò: phải xuống dưới 5°C', 'Đã nguội thì cất ngay tủ mát 0–4°C'],
      notes: ['Mẻ lớn: chia nhỏ, dùng quạt hoặc khay đặt trên đá để nguội nhanh.', 'Quá giờ mà chưa nguội đủ: để riêng, cả nhà cùng quyết định có bán hay không.'] },
    { key: 'pack', title: 'Đóng gói & chia đơn', short: 'Đóng gói', why: 'Chia đúng phần cho từng khách, dán nhãn rõ ràng, giữ lạnh chờ giao.', input: 'pack',
      checks: ['Dán nhãn: tên khách, tên món, ngày làm, "Bảo quản lạnh 0–4°C"', 'Món có nước mắm: ghi "có cá" cho người dị ứng', 'Cất tủ mát chờ giao'],
      notes: ['Đánh dấu từng phần đã cân, đóng gói ở danh sách bên dưới.', 'Xác nhận bước này là mẻ hoàn thành, các đơn chuyển sang "Xong · chờ giao".'] }
  ];
  const needsBatch = (p) => p && (p.kind === 'thit' || p.kind === 'ca');
  const live = (rc) => rc && !rc.deleted ? rc : null;
  const recipeOf = (p) => p && p.recipeId ? live(recipe(p.recipeId)) : null;
  const lineRecipe = (l, b) => (b && b.recipeSnap && l.recipeId && b.recipeSnap[l.recipeId]) || (l.recipeId ? live(recipe(l.recipeId)) : null);
  const rDisplay = (rc) => !rc ? '' : (rc.altName && !rc.sourceVerified ? rc.altName : rc.name);
  const rLabel = (rc) => !rc ? 'Chưa có công thức' : (rc.code ? rc.code + ' · ' : '') + rDisplay(rc);

  /* ---------- Phép tính ---------- */
  /** kg nguyên liệu sống cần cho 1 dòng đơn (gram → kg). */
  function lineRawKg(line, b) {
    const rc = lineRecipe(line, b);
    const kg = line.gram / 1000;
    if (line.owner === 'CUSTOMER') return kg;
    if (!rc) return kg;
    const chain = (rc.prep || 1) * (rc.cook || 1);
    return chain > 0 ? kg / chain : kg;
  }
  /** kg thành phẩm dự kiến của dòng. */
  function lineFinishedKg(line, b) {
    const rc = lineRecipe(line, b);
    const kg = line.gram / 1000;
    if (line.owner !== 'CUSTOMER') return kg;
    return rc ? kg * (rc.prep || 1) * (rc.cook || 1) : null;
  }
  const lineMoney = (l) => Math.round(l.gram / 1000 * (l.unit === 'kg' ? l.price : 0) + (l.unit !== 'kg' ? l.qty * l.price : 0));
  function orderSum(o) {
    const total = o.lines.reduce((a, l) => a + lineMoney(l), 0) - (Number(o.discount) || 0);
    const paid = (o.payments || []).reduce((a, p) => a + p.amount, 0);
    const kgMine = o.lines.filter(l => l.unit === 'kg' && l.owner !== 'CUSTOMER').reduce((a, l) => a + l.gram, 0) / 1000;
    const kgCust = o.lines.filter(l => l.unit === 'kg' && l.owner === 'CUSTOMER').reduce((a, l) => a + l.gram, 0) / 1000;
    const units = o.lines.filter(l => l.unit !== 'kg').reduce((a, l) => a + l.qty, 0);
    return { total: Math.max(0, total), paid, due: Math.max(0, total - paid), kgMine, kgCust, units };
  }
  const ORDER_TONE = { 'Chờ xếp mẻ': 'warn', 'Đã lên lịch': 'info', 'Đang làm': 'ember', 'Xong · chờ giao': 'ok', 'Chờ giao': 'ok', 'Đã giao': 'muted', 'Đã huỷ': 'muted' };
  function orderStatus(o) {
    if (o.cancelled) return 'Đã huỷ';
    if (o.deliveredAt) return 'Đã giao';
    const bl = o.lines.filter(l => needsBatch(product(l.productId)));
    if (!bl.length) return 'Chờ giao';
    if (bl.some(l => !l.batchId || !batch(l.batchId) || batch(l.batchId).deleted || batch(l.batchId).status === 'cancelled')) return 'Chờ xếp mẻ';
    const st = bl.map(l => batch(l.batchId).status);
    if (st.every(s => s === 'done')) return 'Xong · chờ giao';
    if (st.some(s => s === 'doing' || s === 'done')) return 'Đang làm';
    return 'Đã lên lịch';
  }

  /** Rã nguyên liệu cho một món theo kg. basis 'raw' = kg thịt/cá sống, 'finished' = kg thành phẩm muốn có. */
  function calc(productId, kgIn, basis = 'raw') { const p = product(productId); if (!p) return null; return calcRecipe(p.recipeId, kgIn, basis, p); }
  /** level: hệ số vị (1 = 100%, 0,8 = mức thử 80%). Gram cần cân = g/kg × kg đã sơ chế × hệ số vị. */
  function calcRecipe(recipeIdOrObj, kgIn, basis = 'raw', p = null, level = 1) {
    const rc = typeof recipeIdOrObj === 'object' && recipeIdOrObj ? recipeIdOrObj : live(recipe(recipeIdOrObj));
    if (!rc || !(rc.lines || []).length) return { product: p, recipe: null, missing: true };
    const prep = rc.prep || 1, cook = rc.cook || 1;
    const raw = basis === 'finished' ? kgIn / (prep * cook) : basis === 'prepped' ? kgIn / prep : kgIn;
    const prepped = raw * prep;
    const spices = rc.lines.map(l => { const ing = ingredient(l.ingredientId); return { ingredientId: l.ingredientId, name: ing ? ing.name : '?', unit: ing ? ing.unit : 'g', perKg: l.perKg, need: prepped * l.perKg * level, price: ing ? ing.price : 0 }; }).filter(x => x.perKg > 0);
    const total = spices.reduce((a, x) => a + x.need, 0);
    const cost = spices.reduce((a, x) => a + (x.price ? x.need / 1000 * x.price : 0), 0);
    return { product: p, recipe: rc, raw, prepped, finished: prepped * cook, level, spices, total, cost: Math.round(cost), coreTemp: rc.coreTemp || 63, marinate: rc.marinate, marinateMin: rc.marinateMin || 0 };
  }
  function lineCalc(l) { return calcRecipe(l.recipeId, l.gram / 1000, l.owner === 'CUSTOMER' ? 'raw' : 'finished', product(l.productId)); }
  function ensureFlow(b) { if (!b.flow) b.flow = { done: {}, checks: {}, prepKg: {}, core: {}, marinateAt: null }; return b.flow; }
  function flowIndex(b) { const f = ensureFlow(b); let i = 0; while (i < FLOW.length && f.done[FLOW[i].key]) i++; return i; }
  const locked = (b) => flowIndex(b) >= 2; // đã xác nhận sơ chế
  /** Các dòng (đơn + làm thêm) thuộc mẻ. */
  function batchLines(b) {
    const out = [];
    liveOrders().filter(o => !o.cancelled).forEach(o => o.lines.forEach(l => { if (l.batchId === b.id) out.push({ ...l, orderId: o.id, orderCode: o.code, customerName: customerName(o) }); }));
    (b.extras || []).forEach(x => out.push({ ...x, extra: true, customerName: 'Làm thêm bán sẵn' }));
    return out;
  }
  function customerName(o) { const c = customer(o.customerId); return c ? c.name : (o.customerName || 'Khách lẻ'); }
  /** Mẻ của đơn (các mẻ khác nhau mà các dòng đang nằm). */
  function orderBatches(o) { const ids = [...new Set(o.lines.map(l => l.batchId).filter(Boolean))]; return ids.map(batch).filter(b => b && !b.deleted && b.status !== 'cancelled'); }
  /** Rã nguyên liệu cho mẻ, nhóm theo món + mã vị. Mẻ đã sơ chế dùng bản chụp công thức. */
  function breakdown(b) {
    const lines = batchLines(b);
    const byKey = {}; const missing = {}; const ingTotals = {};
    lines.forEach(l => {
      const p = product(l.productId); if (!p || !needsBatch(p)) return;
      const rc = lineRecipe(l, b); const key = p.id + '|' + (rc ? rc.id : 'none');
      const g = byKey[key] = byKey[key] || { key, product: p, recipe: rc, label: p.name + (rc ? ' · ' + (rc.code || rc.name) : ''), rawMine: 0, rawCust: 0, finished: 0, lines: [] };
      const raw = lineRawKg(l, b); const fin = lineFinishedKg(l, b);
      if (l.owner === 'CUSTOMER') g.rawCust += raw; else g.rawMine += raw;
      if (fin != null) g.finished += fin;
      g.lines.push(l);
      if (!rc || !(rc.lines || []).length) missing[p.id] = p;
    });
    Object.values(byKey).forEach(g => {
      g.raw = g.rawMine + g.rawCust;
      if (!g.recipe) return;
      const act = b.flow && b.flow.prepKg && b.flow.prepKg[g.key];
      g.prepEst = g.raw * (g.recipe.prep || 1);
      g.prepActual = act > 0 ? act : null;
      g.prepped = g.prepActual || g.prepEst;
      g.finished = g.prepped * (g.recipe.cook || 1);
      g.coreTemp = g.recipe.coreTemp || 63; g.marinateMin = g.recipe.marinateMin || 0;
      g.spices = (g.recipe.lines || []).map(rl => { const ing = ingredient(rl.ingredientId); const need = g.prepped * rl.perKg; return { ingredientId: rl.ingredientId, name: ing ? ing.name : '(nguyên liệu đã xoá)', unit: ing ? ing.unit : 'g', perKg: rl.perKg, need }; }).filter(s => s.perKg > 0);
      g.spices.forEach(s => { const t = ingTotals[s.ingredientId] = ingTotals[s.ingredientId] || { ingredientId: s.ingredientId, name: s.name, unit: s.unit, need: 0, from: [] }; t.need += s.need; t.from.push({ product: g.label, need: s.need }); });
    });
    const ings = Object.values(ingTotals).sort((a, c) => c.need - a.need);
    const spiceCost = ings.reduce((a, t) => { const ing = ingredient(t.ingredientId); return a + (ing && ing.price ? t.need / 1000 * ing.price : 0); }, 0);
    const groups = Object.values(byKey);
    return { lines, groups, missing: Object.values(missing), ingredients: ings, spiceCost: Math.round(spiceCost), totalRaw: groups.reduce((a, g) => a + g.raw, 0) };
  }
  /** Món thịt/cá trong đơn đang mở mà thiếu công thức. */
  /** Danh sách chốt mẻ: mỗi đơn (mã khách + mã đơn) một dòng, kèm các món, kg, vị, giờ giao. */
  function batchRoster(b) {
    const ready = readyAt(b.startAt, Math.max(0, ...breakdown(b).groups.map(g => (g.recipe && g.recipe.marinateMin) || 0)));
    const by = {}; batchLines(b).forEach(l => { const k = l.extra ? '_extra' : l.orderId; (by[k] = by[k] || []).push(l); });
    return Object.entries(by).map(([k, ls]) => {
      const o = k === '_extra' ? null : order(k); const c = o ? customer(o.customerId) : null;
      return { key: k, order: o, customer: c, code: c && c.code ? c.code : '', name: o ? customerName(o) : 'Làm sẵn để bán', orderCode: o ? o.code : '', dueAt: o ? o.dueAt : '', late: !!(o && o.dueAt && ready > o.dueAt),
        items: ls.map(l => ({ line: l, product: product(l.productId), recipe: lineRecipe(l, b), kg: (l.gram || 0) / 1000, owner: l.owner })) };
    }).sort((a, c) => (a.key === '_extra') - (c.key === '_extra') || (a.dueAt || '9').localeCompare(c.dueAt || '9'));
  }
  function missingRecipes() {
    const m = {};
    liveOrders().filter(o => !o.cancelled && !o.deliveredAt).forEach(o => o.lines.forEach(l => { const p = product(l.productId); const rc = lineRecipe(l); if (needsBatch(p) && (!rc || !(rc.lines || []).length)) { m[p.id] = m[p.id] || { product: p, orders: [] }; if (!m[p.id].orders.includes(o.code)) m[p.id].orders.push(o.code); } }));
    return Object.values(m);
  }
  function unassignedLines() {
    const out = [];
    liveOrders().filter(o => !o.cancelled && !o.deliveredAt).forEach(o => o.lines.forEach(l => { if (needsBatch(product(l.productId)) && (!l.batchId || !batch(l.batchId) || batch(l.batchId).deleted || batch(l.batchId).status === 'cancelled')) out.push({ ...l, orderId: o.id, orderCode: o.code, customerName: customerName(o), dueAt: o.dueAt }); }));
    return out.sort((a, c) => (a.dueAt || '9').localeCompare(c.dueAt || '9'));
  }
  /** Sự kiện lịch trong khoảng ngày. */
  function events(from, to) {
    const ev = [];
    const inR = (d) => d && d >= from && d <= to;
    liveBatches().forEach(b => { if (b.status !== 'cancelled' && inR(dayOf(b.startAt))) ev.push({ type: 'batch', day: dayOf(b.startAt), time: timeOf(b.startAt), id: b.id, title: b.name, status: b.status }); });
    liveOrders().filter(o => !o.cancelled).forEach(o => {
      if (inR(dayOf(o.dueAt))) ev.push({ type: 'due', day: dayOf(o.dueAt), time: timeOf(o.dueAt), id: o.id, title: 'Giao ' + customerName(o), done: !!o.deliveredAt });
      if (o.receiveAt && o.lines.some(l => l.owner === 'CUSTOMER') && inR(dayOf(o.receiveAt))) ev.push({ type: 'receive', day: dayOf(o.receiveAt), time: timeOf(o.receiveAt), id: o.id, title: 'Nhận nguyên liệu ' + customerName(o), done: !!o.receivedAt });
    });
    return ev.sort((a, c) => (a.day + a.time).localeCompare(c.day + c.time));
  }

  /* ---------- Hành động ---------- */
  const need = (cond, msg) => { if (!cond) throw new Error(msg); };
  function buildLines(raw) {
    need(Array.isArray(raw) && raw.length, 'Đơn cần ít nhất một món.');
    return raw.map(r => {
      const p = product(r.productId); need(p, 'Chọn món cho mỗi dòng.');
      const owner = r.owner === 'CUSTOMER' ? 'CUSTOMER' : 'MINE';
      const unit = p.unit === 'kg' ? 'kg' : p.unit;
      const line = { id: r.id || uid('l'), productId: p.id, name: p.name, unit, owner, note: String(r.note || '').slice(0, 200), batchId: r.batchId || null, gram: 0, qty: 0, recipeId: null };
      if (needsBatch(p)) {
        const rid = r.recipeId !== undefined ? r.recipeId : p.recipeId;
        if (rid) { const rc = live(recipe(rid)); need(rc, 'Mã vị đã chọn cho "' + p.name + '" không còn.'); need(!rc.kind || rc.kind === p.kind, `Vị ${rc.code || rc.name} dành cho ${rc.kind === 'ca' ? 'cá' : 'thịt'}, không dùng cho "${p.name}".`); line.recipeId = rc.id; }
      }
      if (unit === 'kg') { const g = Math.round(Number(r.gram)); need(g > 0, `Nhập số kg cho "${p.name}".`); line.gram = g; }
      else { const q = Math.round(Number(r.qty)); need(q > 0, `Nhập số lượng cho "${p.name}".`); line.qty = q; }
      if (owner === 'CUSTOMER') need(needsBatch(p), `"${p.name}" không nhận nguyên liệu khách.`);
      const def = owner === 'CUSTOMER' ? p.fee : p.price;
      line.price = r.price != null && r.price !== '' ? Number(r.price) : (def || 0);
      need(line.price >= 0, 'Giá không hợp lệ.');
      if (line.batchId) { const b = batch(line.batchId); need(b && !b.deleted && b.status !== 'cancelled', 'Mẻ được chọn không còn.'); need(needsBatch(p), `"${p.name}" không cần xếp mẻ.`); if (b.status === 'done' && !r.batchId_keep) { /* cho phép nhưng giữ nguyên */ } }
      return line;
    });
  }
  function ensureBatch(day, key, auto = true) {
    need(/^\d{4}-\d{2}-\d{2}$/.test(day || '') && slotDef(key), 'Mẻ chọn không hợp lệ.');
    let b = batchAt(day, key); if (b) return b;
    b = { id: uid('b'), code: nextCode('ME', day), day, slot: key, name: slotLabel(day, key), customName: false, startAt: slotStart(day, key), note: '', extras: [], status: 'planned', auto, flow: { done: {}, checks: {}, prepKg: {}, core: {}, marinateAt: null }, createdAt: nowLocal(), history: [{ at: nowLocal(), text: auto ? 'Tự mở khi xếp đơn' : 'Mở mẻ' }] };
    state.batches.push(b); return b;
  }
  /** Mẻ tự mở mà không còn món nào thì xoá (không để mẻ rỗng rác lịch). */
  function pruneBatches() { state.batches.forEach(b => { if (b.auto && !b.deleted && b.status === 'planned' && flowIndex(b) === 0 && !(b.extras || []).length && !batchLines(b).length) b.deleted = true; }); }
  /**
   * Xếp các dòng thịt/cá của đơn vào một mẻ.
   * slot: 'auto' = theo gợi ý · 'YYYY-MM-DD|s1' = mẻ chỉ định · 'keep' = giữ mẻ cũ, chỉ xếp dòng chưa có mẻ · null/'' = để chờ.
   */
  function applySlot(o, slot) {
    if (o.cancelled || o.deliveredAt) return null;
    const bl = o.lines.filter(l => needsBatch(product(l.productId)));
    const movable = bl.filter(l => { const cb = l.batchId ? batch(l.batchId) : null; return !cb || cb.deleted || cb.status === 'cancelled' || isOpen(cb); });
    if (!movable.length) return null;
    if (!slot) { movable.forEach(l => { l.batchId = null; }); pruneBatches(); return null; }
    let target = null; let lines = movable;
    if (slot === 'keep') {
      lines = movable.filter(l => { const cb = l.batchId ? batch(l.batchId) : null; return !cb || cb.deleted || cb.status === 'cancelled'; });
      if (!lines.length) return null;
      target = orderBatches(o).find(isOpen) || null;
    }
    if (!target) {
      let day, key;
      if (slot === 'auto' || slot === 'keep') { const sg = suggestSlot({ dueAt: o.dueAt, receiveAt: o.receiveAt, lines, orderId: o.id }); if (!sg) return null; day = sg.day; key = sg.slot; }
      else { [day, key] = String(slot).split('|'); }
      target = ensureBatch(day, key);
    }
    need(isOpen(target), target.name + ' đã qua bước sơ chế hoặc đã xong. Chọn mẻ khác.');
    lines.forEach(l => { l.batchId = target.id; });
    pruneBatches();
    return target;
  }
  const Actions = {
    saveOrder(d) {
      return tx(() => {
        let cid = d.customerId || null;
        if (cid) need(customer(cid) && !customer(cid).deleted, 'Khách đã bị xoá. Chọn lại khách.');
        if (!cid && d.newCustomer && String(d.newCustomer.name || '').trim()) cid = resolveCustomer(d.newCustomer.name, d.newCustomer.phone).id;
        if (!cid && (String(d.customerName || '').trim() || String(d.phone || '').trim())) cid = resolveCustomer(d.customerName, d.phone).id;
        need(cid, 'Nhập tên khách.');
        const lines = buildLines(d.lines);
        if (d.dueAt) need(validDT(d.dueAt), 'Giờ hẹn giao chưa đúng.');
        if (d.receiveAt) need(validDT(d.receiveAt), 'Giờ nhận nguyên liệu chưa đúng.');
        if (d.dueAt && d.receiveAt) need(d.receiveAt <= d.dueAt, 'Giờ nhận nguyên liệu phải trước giờ giao.');
        const discount = Number(d.discount) || 0; need(discount >= 0, 'Giảm giá không âm.');
        const fields = { customerId: cid, customerName: cid ? '' : String(d.customerName || '').trim(), lines, dueAt: d.dueAt || '', receiveAt: lines.some(l => l.owner === 'CUSTOMER') ? (d.receiveAt || '') : '', note: String(d.note || '').slice(0, 500), discount };
        need(fields.discount <= lines.reduce((a, l) => a + lineMoney(l), 0), 'Giảm giá lớn hơn tiền hàng.');
        if (d.id) {
          const o = order(d.id); need(o && !o.deleted, 'Không tìm thấy đơn.');
          need(!o.deliveredAt, 'Đơn đã giao. Bấm "Mở lại" trước khi sửa.');
          Object.assign(o, fields); o.updatedAt = nowLocal();
          need(orderSum(o).paid <= orderSum(o).total, 'Tổng mới nhỏ hơn số đã thu. Xoá bớt khoản thu trước.');
          o.history.push({ at: nowLocal(), text: 'Sửa đơn' });
          if (d.slot !== undefined) applySlot(o, d.slot);
          pruneBatches();
          return o;
        }
        const o = { id: uid('o'), code: nextCode('DH'), ...fields, payments: [], createdAt: nowLocal(), history: [{ at: nowLocal(), text: 'Tạo đơn' }] };
        if (Number(d.deposit) > 0) { need(Number(d.deposit) <= orderSum(o).total, 'Tiền cọc lớn hơn tổng đơn.'); o.payments.push({ id: uid('p'), amount: Number(d.deposit), note: 'Đặt cọc', at: nowLocal() }); }
        state.orders.unshift(o);
        if (d.slot !== undefined) applySlot(o, d.slot);
        return o;
      });
    },
    setOrderFlag(id, flag, val) {
      return tx(() => {
        const o = order(id); need(o && !o.deleted, 'Không tìm thấy đơn.');
        if (flag === 'cancelled') { need(!o.deliveredAt || !val, 'Đơn đã giao, không huỷ được.'); o.cancelled = !!val; if (val) { o.lines.forEach(l => { l.batchId = null; }); pruneBatches(); } o.history.push({ at: nowLocal(), text: val ? 'Huỷ đơn' : 'Mở lại đơn' }); }
        else if (flag === 'delivered') { need(!o.cancelled, 'Đơn đã huỷ.'); o.deliveredAt = val ? nowLocal() : null; o.history.push({ at: nowLocal(), text: val ? 'Đã giao' : 'Mở lại (chưa giao)' }); }
        else if (flag === 'received') { o.receivedAt = val ? nowLocal() : null; o.history.push({ at: nowLocal(), text: val ? 'Đã nhận nguyên liệu khách' : 'Bỏ đánh dấu nhận nguyên liệu' }); }
        return o;
      });
    },
    deleteOrder(id, undo = false) { return tx(() => { const o = order(id); need(o, 'Không tìm thấy đơn.'); o.deleted = !undo; return o; }); },
    addPayment(id, amount, note) {
      return tx(() => {
        const o = order(id); need(o && !o.deleted && !o.cancelled, 'Đơn không thu tiền được.');
        const a = Math.round(Number(amount)); need(a > 0, 'Số tiền phải lớn hơn 0.');
        need(a <= orderSum(o).due, 'Vượt số còn lại (' + orderSum(o).due.toLocaleString('vi-VN') + ' đ).');
        o.payments.push({ id: uid('p'), amount: a, note: String(note || ''), at: nowLocal() }); o.history.push({ at: nowLocal(), text: 'Thu ' + a.toLocaleString('vi-VN') + ' đ' });
        return o;
      });
    },
    removePayment(id, pid) { return tx(() => { const o = order(id); need(o, 'Không tìm thấy đơn.'); const p = o.payments.find(x => x.id === pid); need(p, 'Không tìm thấy khoản thu.'); o.payments = o.payments.filter(x => x !== p); o.history.push({ at: nowLocal(), text: 'Xoá khoản thu ' + p.amount.toLocaleString('vi-VN') + ' đ' }); return o; }); },
    assignLine(orderId, lineId, batchId) {
      return tx(() => {
        const o = order(orderId); need(o, 'Không tìm thấy đơn.'); const l = o.lines.find(x => x.id === lineId); need(l, 'Không tìm thấy dòng.');
        need(needsBatch(product(l.productId)), 'Món này không cần xếp mẻ.');
        if (batchId) { const b = batch(batchId); need(b && !b.deleted && b.status !== 'cancelled', 'Mẻ không còn.'); need(b.status !== 'done', 'Mẻ đã xong, chọn mẻ khác.'); need(!locked(b), 'Mẻ "' + b.name + '" đã qua bước sơ chế, không thêm món được. Lên mẻ khác.'); }
        if (l.batchId && l.batchId !== batchId) { const ob = batch(l.batchId); need(!ob || ob.deleted || ob.status === 'cancelled' || !locked(ob), 'Mẻ đã qua bước sơ chế, không gỡ món được.'); }
        need(!o.cancelled, 'Đơn đã huỷ.');
        l.batchId = batchId || null; pruneBatches(); return o;
      });
    },
    /** Xếp tự động mọi món đang chờ (theo giờ giao). */
    autoAssign() {
      return tx(() => {
        let n = 0;
        liveOrders().filter(o => !o.cancelled && !o.deliveredAt).sort((a, c) => (a.dueAt || '9').localeCompare(c.dueAt || '9')).forEach(o => {
          const before = o.lines.filter(l => needsBatch(product(l.productId)) && (!l.batchId || !batch(l.batchId) || batch(l.batchId).deleted || batch(l.batchId).status === 'cancelled')).length;
          if (before && applySlot(o, 'keep')) n += before;
        });
        return n;
      });
    },
    /** Chuyển cả đơn sang mẻ khác. */
    moveOrder(orderId, slot) { return tx(() => { const o = order(orderId); need(o && !o.deleted, 'Không tìm thấy đơn.'); need(!o.cancelled && !o.deliveredAt, 'Đơn đã huỷ hoặc đã giao.'); const b = applySlot(o, slot); o.history.push({ at: nowLocal(), text: b ? 'Xếp vào ' + b.name : 'Để chờ xếp mẻ' }); return b; }); },
    openSlot(day, key) { return tx(() => { const b = ensureBatch(day, key, false); b.auto = false; return b; }); },
    savePlan(d) {
      return tx(() => {
        need(Data.role !== 'staff', 'Chỉ admin được đổi cài đặt mẻ.');
        const p = plan();
        const sl = (d.slots || p.slots).map((x, i) => ({ key: p.slots[i].key, name: String(x.name || p.slots[i].name).trim().slice(0, 24) || p.slots[i].name, time: x.time }));
        sl.forEach(x => need(/^\d{2}:\d{2}$/.test(x.time), 'Giờ bắt đầu mẻ chưa đúng.'));
        need(sl[0].time < sl[1].time && sl[1].time < sl[2].time, 'Giờ 3 mẻ phải tăng dần: sáng < trưa < chiều.');
        ['capKg', 'prepMin', 'finishMin', 'bufferMin'].forEach(k => { if (d[k] !== undefined) { const v = Number(d[k]); need(v >= 0 && v < 10000, 'Giá trị không hợp lệ.'); p[k] = v; } });
        need(p.capKg > 0, 'Sức chứa mỗi mẻ phải lớn hơn 0.');
        p.slots = sl;
        liveBatches().forEach(b => { if (flowIndex(b) === 0 && b.status === 'planned') { b.startAt = slotStart(b.day, b.slot); if (!b.customName) b.name = slotLabel(b.day, b.slot); } });
        return p;
      });
    },
    /** Bắt đầu dùng thật: xoá đơn, mẻ mẫu; giữ vị, nguyên liệu, khách. */
    startFresh() { return tx(() => { need(Data.role !== 'staff', 'Chỉ admin được xoá dữ liệu.'); state.orders = []; state.batches = []; state.seq = {}; state.demo = false; return true; }); },
    saveBatch(d) {
      return tx(() => {
        let day = d.day, key = d.slot;
        if (!day && d.startAt) { need(validDT(d.startAt), 'Chọn ngày làm mẻ.'); day = dayOf(d.startAt); key = slotFor(timeOf(d.startAt)); }
        need(/^\d{4}-\d{2}-\d{2}$/.test(day || ''), 'Chọn ngày làm mẻ.'); need(slotDef(key), 'Chọn ca (sáng, trưa hoặc chiều).');
        const extras = (d.extras || []).map(x => { const p = product(x.productId); need(p && needsBatch(p), 'Món làm thêm phải là thịt hoặc cá.'); const g = Math.round(Number(x.gram)); need(g > 0, 'Nhập kg cho món làm thêm.'); const rid = x.recipeId !== undefined ? x.recipeId : p.recipeId; if (rid) { const rc = live(recipe(rid)); need(rc && rc.kind === p.kind, 'Mã vị không hợp với món làm thêm.'); } return { id: x.id || uid('x'), productId: p.id, name: p.name, unit: 'kg', owner: 'MINE', gram: g, note: x.note || '', recipeId: rid || null }; });
        const name = String(d.name || '').trim();
        const other = batchAt(day, key);
        let b;
        if (d.id) {
          b = batch(d.id); need(b && !b.deleted, 'Không tìm thấy mẻ.');
          if (locked(b)) need(JSON.stringify((b.extras || []).map(x => [x.productId, x.gram, x.recipeId || null])) === JSON.stringify(extras.map(x => [x.productId, x.gram, x.recipeId || null])), 'Mẻ đã qua bước sơ chế, không đổi món làm thêm.');
          const moved = b.day !== day || b.slot !== key;
          if (moved) { need(flowIndex(b) === 0, 'Mẻ đã bắt đầu làm, không dời được.'); need(!other || other.id === b.id, slotLabel(day, key) + ' đã có mẻ. Mở mẻ đó để gom món, hoặc chọn ca khác.'); }
          Object.assign(b, { day, slot: key, startAt: slotStart(day, key), note: d.note || '', extras, auto: false });
          if (name && name !== b.name) { b.name = name; b.customName = true; } else if (!name) b.customName = false;
          if (!b.customName) b.name = slotLabel(day, key);
          if (moved) b.history.push({ at: nowLocal(), text: 'Dời sang ' + slotLabel(day, key) });
        } else {
          if (other) { b = other; b.auto = false; if (extras.length) b.extras = [...(b.extras || []), ...extras]; if (d.note) b.note = d.note; if (name) { b.name = name; b.customName = true; } }
          else { b = ensureBatch(day, key, false); Object.assign(b, { note: d.note || '', extras }); if (name) { b.name = name; b.customName = true; } }
        }
        (d.assign || []).forEach(x => { const o = order(x.orderId); const l = o && o.lines.find(y => y.id === x.lineId); if (l && needsBatch(product(l.productId)) && !o.cancelled) l.batchId = b.id; });
        pruneBatches();
        return b;
      });
    },
    setBatchStatus(id, status) {
      return tx(() => {
        const b = batch(id); need(b && !b.deleted, 'Không tìm thấy mẻ.');
        const ok = { planned: ['doing', 'cancelled'], doing: ['done', 'planned', 'cancelled'], done: ['doing'], cancelled: ['planned'] };
        need((ok[b.status] || []).includes(status), 'Không chuyển được trạng thái này.');
        if (b.status === 'cancelled' && status === 'planned') { const o2 = batchAt(b.day, b.slot); need(!o2, slotLabel(b.day, b.slot) + ' đã có mẻ khác. Dời mẻ này sang ca trống trước.'); }
        if (status === 'cancelled') liveOrders().forEach(o => o.lines.forEach(l => { if (l.batchId === b.id) l.batchId = null; }));
        if (status === 'doing') need(batchLines(b).length > 0, 'Mẻ chưa có món nào.');
        b.status = status; b.history.push({ at: nowLocal(), text: { doing: 'Bắt đầu làm', done: 'Hoàn thành', planned: 'Lên lịch lại', cancelled: 'Huỷ mẻ' }[status] });
        if (status === 'done') { b.doneAt = nowLocal(); const f = ensureFlow(b); FLOW.forEach(st => { if (!f.done[st.key]) f.done[st.key] = nowLocal(); }); }
        if (status === 'doing' && b.doneAt) { const f = ensureFlow(b); delete f.done.pack; b.doneAt = null; }
        return b;
      });
    },
    /** Số mục cần đánh dấu của một bước (bước động: cân gia vị, đóng gói). */
    checkCount(b, key) {
      const st = FLOW.find(x => x.key === key); const bd = breakdown(b);
      if (key === 'weigh') return bd.groups.filter(g => g.recipe).reduce((a, g) => a + g.spices.length, 0);
      if (key === 'pack') return st.checks.length + bd.lines.length;
      if (key === 'check') return st.checks.length + batchRoster(b).length;
      return st.checks.length;
    },
    setCheck(id, key, i, val) {
      const b = batch(id); need(b && !b.deleted, 'Không tìm thấy mẻ.');
      const f = ensureFlow(b); need(FLOW[flowIndex(b)] && FLOW[flowIndex(b)].key === key, 'Chỉ đánh dấu được bước đang làm.');
      f.checks[key] = f.checks[key] || {}; f.checks[key][i] = !!val; save(); return b;
    },
    setStepValue(id, field, productId, value) {
      const b = batch(id); need(b && !b.deleted, 'Không tìm thấy mẻ.'); const f = ensureFlow(b);
      need(['prepKg', 'core'].includes(field), 'Trường không hợp lệ.');
      const cur = FLOW[flowIndex(b)]; need(cur && cur.input === field, 'Chỉ nhập được ở bước đang làm.');
      if (value === '' || value == null) delete f[field][productId]; else f[field][productId] = Number(value);
      save(); return b;
    },
    confirmStep(id, key, opts = {}) {
      return tx(() => {
        const b = batch(id); need(b && !b.deleted, 'Không tìm thấy mẻ.');
        need(!['cancelled'].includes(b.status), 'Mẻ đã huỷ.');
        const f = ensureFlow(b); const idx = flowIndex(b); const st = FLOW[idx];
        need(st, 'Mẻ đã hoàn thành tất cả các bước.');
        need(st.key === key, 'Cần xác nhận bước ' + (idx + 1) + ' "' + st.title + '" trước.');
        const bd = breakdown(b);
        need(bd.lines.length > 0, 'Mẻ chưa có món nào.');
        const n = Actions.checkCount(b, key); const ch = f.checks[key] || {};
        if (key === 'check') {
          const rs = batchRoster(b); const miss = rs.filter(r => !ch['r:' + r.key]);
          const leftC = st.checks.map((_, i) => i).filter(i => !ch[i]).length;
          need(!miss.length, 'Chưa xác nhận đủ hàng: ' + miss.map(r => (r.code ? r.code + ' ' : '') + r.name).join(', ') + '.');
          need(leftC === 0, 'Còn ' + leftC + ' mục kiểm tra chung chưa đánh dấu.');
        } else {
        const left = Array.from({ length: n }, (_, i) => i).filter(i => !ch[i]).length;
        need(left === 0, 'Còn ' + left + ' mục chưa đánh dấu ở bước "' + st.title + '".');
        }
        if (key === 'check') b.roster = batchRoster(b).map(r => ({ key: r.key, code: r.code, name: r.name, orderCode: r.orderCode, items: r.items.map(it => ({ productId: it.product && it.product.id, recipeId: it.recipe && it.recipe.id, kg: it.kg, owner: it.owner })) }));
        if (key === 'prep') bd.groups.forEach(g => need(f.prepKg[g.key] > 0, 'Nhập kg sau sơ chế cho ' + g.label + '.'));
        if (key === 'weigh') need(!bd.missing.length, 'Chưa có công thức cho: ' + bd.missing.map(p => p.name).join(', ') + '. Tạo công thức trước khi cân gia vị.');
        if (key === 'oven' && f.marinateAt && !opts.force) {
          const early = bd.groups.filter(g => g.recipe && g.marinateMin && minutesSince(f.marinateAt) < g.marinateMin);
          need(!early.length, 'EARLY:' + early.map(g => g.label + ' (cần ' + fmtMin(g.marinateMin) + ', mới ' + fmtMin(minutesSince(f.marinateAt)) + ')').join(', '));
        }
        if (key === 'cook') bd.groups.forEach(g => { const t = f.core[g.key]; need(t != null && !isNaN(t), 'Nhập nhiệt tâm đo được cho ' + g.label + '.'); need(t >= (g.coreTemp || 63), g.label + ' mới ' + t + '°C, cần ≥ ' + (g.coreTemp || 63) + '°C. Nướng tiếp rồi đo lại.'); });
        if (key === 'prep') { b.recipeSnap = {}; bd.groups.forEach(g => { if (g.recipe) b.recipeSnap[g.recipe.id] = JSON.parse(JSON.stringify({ ...g.recipe, snapAt: nowLocal() })); }); }
        f.done[key] = nowLocal();
        if (key === 'marinate') f.marinateAt = nowLocal();
        b.history.push({ at: nowLocal(), text: 'Xong bước ' + (idx + 1) + ': ' + st.title + (opts.force ? ' (chưa đủ giờ ướp)' : '') });
        if (b.status === 'planned') b.status = 'doing';
        if (idx === FLOW.length - 1) { b.status = 'done'; b.doneAt = nowLocal(); b.history.push({ at: nowLocal(), text: 'Hoàn thành mẻ' }); }
        return b;
      });
    },
    undoStep(id) {
      return tx(() => {
        const b = batch(id); need(b && !b.deleted, 'Không tìm thấy mẻ.'); const f = ensureFlow(b); const idx = flowIndex(b);
        need(idx > 0, 'Chưa có bước nào để làm lại.');
        const st = FLOW[idx - 1]; delete f.done[st.key];
        if (st.key === 'marinate') f.marinateAt = null;
        if (st.key === 'prep') delete b.recipeSnap;
        if (b.status === 'done') { b.status = 'doing'; b.doneAt = null; }
        if (idx - 1 === 0 && b.status === 'doing') b.status = 'planned';
        b.history.push({ at: nowLocal(), text: 'Mở lại bước ' + idx + ': ' + st.title });
        return b;
      });
    },
    deleteBatch(id, undo = false) {
      return tx(() => {
        const b = batch(id); need(b, 'Không tìm thấy mẻ.');
        if (!undo) { b.deleted = true; b.removedLines = []; liveOrders().forEach(o => o.lines.forEach(l => { if (l.batchId === b.id) { b.removedLines.push([o.id, l.id]); l.batchId = null; } })); }
        else { b.deleted = false; (b.removedLines || []).forEach(([oid, lid]) => { const o = order(oid); const l = o && o.lines.find(x => x.id === lid); if (l && !l.batchId && !o.cancelled) l.batchId = b.id; }); b.removedLines = []; }
        return b;
      });
    },
    saveRecipe(d) {
      return tx(() => {
        const name = String(d.name || '').trim(); need(name, 'Nhập tên công thức.');
        const prep = Number(d.prep), cook = Number(d.cook);
        need(prep > 0 && prep <= 1 && cook > 0 && cook <= 1, 'Tỷ lệ sơ chế và nướng từ 1% đến 100%.');
        const lines = (d.lines || []).filter(l => l.ingredientId || l.newName).map(l => {
          let ingId = l.ingredientId;
          if (!ingId) ingId = Actions._addIngredient({ name: l.newName, unit: 'g' }).id;
          need(ingredient(ingId), 'Nguyên liệu không tồn tại.');
          const v = Number(l.perKg); need(v > 0, `Nhập định lượng cho "${ingredient(ingId).name}".`);
          return { ingredientId: ingId, perKg: v };
        });
        need(lines.length, 'Công thức cần ít nhất một nguyên liệu.');
        const ids = lines.map(l => l.ingredientId); need(new Set(ids).size === ids.length, 'Một nguyên liệu bị lặp trong công thức.');
        const coreTemp = d.coreTemp === '' || d.coreTemp == null ? 63 : Number(d.coreTemp); need(coreTemp >= 50 && coreTemp <= 95, 'Nhiệt tâm tối thiểu từ 50 đến 95°C.');
        const marinateMin = Math.round(Number(d.marinateMin) || 0); need(marinateMin >= 0 && marinateMin <= 48 * 60, 'Giờ ướp tối thiểu không hợp lệ.');
        const code = String(d.code || '').trim().toUpperCase(); need(code, 'Nhập mã công thức (ví dụ SM07).');
        need(/^[A-Z0-9-]{2,12}$/.test(code), 'Mã chỉ gồm chữ không dấu, số và gạch ngang (2–12 ký tự).');
        need(!state.recipes.some(r => !r.deleted && r.code === code && r.id !== d.id), 'Mã ' + code + ' đã có.');
        need(['thit', 'ca'].includes(d.kind || 'thit'), 'Chọn công thức cho thịt hay cá.');
        const layers = { dau: String((d.layers || {}).dau || ''), giua: String((d.layers || {}).giua || ''), nen: String((d.layers || {}).nen || ''), hau: String((d.layers || {}).hau || '') };
        const fields = { code, name, altName: String(d.altName || '').trim(), kind: d.kind || 'thit', meatHint: String(d.meatHint || ''), desc: String(d.desc || ''), layers, status: d.status === 'duyet' ? 'duyet' : 'thu', sourceVerified: !!d.sourceVerified, group: d.group || 'nen', prep, cook, lines, marinate: String(d.marinate || ''), marinateMin, coreTemp, steps: String(d.steps || ''), note: String(d.note || '') };
        if (d.photo !== undefined) fields.photo = d.photo;
        if (Array.isArray(d.meats)) { d.meats.forEach(pid => { const p = product(pid); need(p && p.kind === fields.kind, `"${p ? p.name : pid}" không cùng loại ${fields.kind === 'ca' ? 'cá' : 'thịt'}.`); }); fields.meats = d.meats.slice(); }
        let rc;
        if (d.id) { rc = recipe(d.id); need(rc && !rc.deleted, 'Không tìm thấy công thức.'); Object.assign(rc, fields); rc.updatedAt = nowLocal(); }
        else { rc = { id: uid('r'), ...fields, createdAt: nowLocal() }; state.recipes.push(rc); }
        if (Array.isArray(d.meats)) {
          state.products.forEach(p => { if (d.meats.includes(p.id) && !live(recipe(p.recipeId))) p.recipeId = rc.id; if (!d.meats.includes(p.id) && p.recipeId === rc.id) { const alt = state.recipes.find(r => !r.deleted && r.id !== rc.id && (r.meats || []).includes(p.id)); p.recipeId = alt ? alt.id : null; } });
          liveOrders().filter(o => !o.cancelled && !o.deliveredAt).forEach(o => o.lines.forEach(l => { const bb = l.batchId ? batch(l.batchId) : null; if (d.meats.includes(l.productId) && !lineRecipe(l) && (!bb || !locked(bb))) l.recipeId = rc.id; }));
          liveBatches().filter(bb => !locked(bb) && bb.status !== 'done').forEach(bb => (bb.extras || []).forEach(x => { if (d.meats.includes(x.productId) && !lineRecipe(x)) x.recipeId = rc.id; }));
        } else if (Array.isArray(d.productIds)) {
          state.products.forEach(p => { if (d.productIds.includes(p.id)) { need(p.kind === rc.kind, `"${p.name}" là ${KIND[p.kind]}, không đặt vị ${rc.kind === 'ca' ? 'cá' : 'thịt'} làm mặc định.`); p.recipeId = rc.id; } else if (p.recipeId === rc.id) p.recipeId = null; });
          // Dòng đơn / làm thêm đang mở của các món này mà chưa có vị → gán vị mới
          const open = (bid) => { const bb = bid ? batch(bid) : null; return !bb || bb.deleted || bb.status === 'cancelled' || !locked(bb); };
          liveOrders().filter(o => !o.cancelled && !o.deliveredAt).forEach(o => o.lines.forEach(l => { if (d.productIds.includes(l.productId) && !lineRecipe(l) && open(l.batchId)) l.recipeId = rc.id; }));
          liveBatches().filter(bb => !locked(bb) && bb.status !== 'done').forEach(bb => (bb.extras || []).forEach(x => { if (d.productIds.includes(x.productId) && !lineRecipe(x)) x.recipeId = rc.id; }));
        }
        return rc;
      });
    },
    deleteRecipe(id, undo = false) {
      return tx(() => { const rc = recipe(id); need(rc, 'Không tìm thấy công thức.'); rc.deleted = !undo; if (!undo) { rc.usedBy = state.products.filter(p => p.recipeId === id).map(p => p.id); state.products.forEach(p => { if (p.recipeId === id) p.recipeId = null; }); } else { (rc.usedBy || []).forEach(pid => { const p = product(pid); if (p && !p.recipeId) p.recipeId = id; }); } return rc; });
    },
    duplicateRecipe(id) { return tx(() => { const rc = recipe(id); need(rc, 'Không tìm thấy công thức.'); const c = JSON.parse(JSON.stringify(rc)); c.id = uid('r'); c.name = rc.name + ' (bản sao)'; let n = 2; while (state.recipes.some(r => !r.deleted && r.code === (rc.code || 'CT') + '-' + n)) n++; c.code = ((rc.code || 'CT') + '-' + n).slice(0, 12); c.status = 'thu'; c.meats = (rc.meats || []).slice(); c.createdAt = nowLocal(); delete c.usedBy; state.recipes.push(c); return c; }); },
    _addIngredient(d) {
      const name = String(d.name || '').trim(); need(name, 'Nhập tên nguyên liệu.');
      need(!state.ingredients.some(i => !i.deleted && i.name.toLowerCase() === name.toLowerCase() && i.id !== d.id), `Đã có nguyên liệu "${name}".`);
      const i = { id: uid('i'), name, unit: d.unit || 'g', price: Number(d.price) || 0, note: d.note || '' }; state.ingredients.push(i); return i;
    },
    saveIngredient(d) {
      return tx(() => {
        if (!d.id) return Actions._addIngredient(d);
        const i = ingredient(d.id); need(i && !i.deleted, 'Không tìm thấy nguyên liệu.');
        const name = String(d.name || '').trim(); need(name, 'Nhập tên nguyên liệu.');
        need(!state.ingredients.some(x => !x.deleted && x.id !== i.id && x.name.toLowerCase() === name.toLowerCase()), `Đã có nguyên liệu "${name}".`);
        const price = Number(d.price) || 0; need(price >= 0, 'Giá không âm.');
        Object.assign(i, { name, unit: d.unit || 'g', price, note: d.note || '' }); return i;
      });
    },
    deleteIngredient(id, undo = false) {
      return tx(() => { const i = ingredient(id); need(i, 'Không tìm thấy nguyên liệu.'); if (!undo) { const used = state.recipes.filter(r => !r.deleted && r.lines.some(l => l.ingredientId === id)); need(!used.length, `Đang dùng trong: ${used.map(r => r.name).join(', ')}. Bỏ khỏi công thức trước.`); } i.deleted = !undo; return i; });
    },
    saveProduct(d) {
      return tx(() => {
        const name = String(d.name || '').trim(); need(name, 'Nhập tên món.');
        need(['thit', 'ca', 'khac'].includes(d.kind), 'Chọn loại món.');
        need(!state.products.some(p => p.id !== d.id && !p.archived && p.name.toLowerCase() === name.toLowerCase()), `Đã có món "${name}".`);
        const price = Number(d.price) || 0, fee = Number(d.fee) || 0; need(price >= 0 && fee >= 0, 'Giá không âm.');
        const fields = { name, kind: d.kind, unit: d.kind === 'khac' ? (d.unit || 'chai') : 'kg', price, fee: d.kind === 'khac' ? 0 : fee, recipeId: d.kind === 'khac' ? null : (d.recipeId || null), note: String(d.note || '') };
        if (fields.recipeId) { const rc = live(recipe(fields.recipeId)); need(rc, 'Công thức không còn.'); need(rc.kind === fields.kind, 'Vị mặc định phải cùng loại (thịt/cá) với món.'); }
        if (d.id) { const p = product(d.id); need(p, 'Không tìm thấy món.'); Object.assign(p, fields); return p; }
        const p = { id: uid('m'), ...fields, archived: false }; state.products.push(p); return p;
      });
    },
    archiveProduct(id, val = true) { return tx(() => { const p = product(id); need(p, 'Không tìm thấy món.'); p.archived = !!val; return p; }); },
    _addCustomer(d) {
      const name = String(d.name || '').trim(); need(name, 'Nhập tên khách.');
      const phone = String(d.phone || '').replace(/\s/g, ''); if (phone) need(/^(\+?84|0)\d{8,10}$/.test(phone), 'Số điện thoại chưa đúng (ví dụ 0909123456).');
      const c = { id: uid('c'), code: 'KH' + String(nextSeq('KH')).padStart(3, '0'), name, phone, address: String(d.address || ''), note: String(d.note || '') }; state.customers.push(c); return c;
    },
    saveCustomer(d) {
      return tx(() => {
        if (!d.id) return Actions._addCustomer(d);
        const c = customer(d.id); need(c && !c.deleted, 'Không tìm thấy khách.');
        const name = String(d.name || '').trim(); need(name, 'Nhập tên khách.');
        const phone = String(d.phone || '').replace(/\s/g, ''); if (phone) need(/^(\+?84|0)\d{8,10}$/.test(phone), 'Số điện thoại chưa đúng (ví dụ 0909123456).');
        Object.assign(c, { name, phone, address: String(d.address || ''), note: String(d.note || '') }); return c;
      });
    },
    deleteCustomer(id, undo = false) { return tx(() => { const c = customer(id); need(c, 'Không tìm thấy khách.'); c.deleted = !undo; if (!undo) liveOrders().forEach(o => { if (o.customerId === id) o.customerName = c.name; }); return c; }); },
    importData(text) {
      need(Data.role !== 'staff', 'Chỉ admin được khôi phục dữ liệu.');
      let d; try { d = JSON.parse(text); } catch (e) { throw new Error('Dữ liệu dán vào không đọc được.'); }
      need(d && Array.isArray(d.orders) && Array.isArray(d.recipes) && Array.isArray(d.products), 'Không phải bản sao lưu Bếp Khói Nhà.');
      state = d; migrate(); save(); return true;
    },
    resetDemo() { need(Data.role !== 'staff', 'Chỉ admin được nạp lại dữ liệu mẫu.'); state = seed(); save(); return true; }
  };

  /* ---------- Dữ liệu mẫu ---------- */
  function seed() {
    const t = today();
    const at = (n, hm) => addDays(t, n) + 'T' + hm;
    const PRICE = { mam: 90000, muoi: 12000, thotnot: 75000, matong: 250000, sa: 30000, rieng: 45000, toi: 70000, hanh: 60000, tieurung: 600000, tieudo: 700000, macken: 900000, doi: 2500000, quyt: 150000, dau: 50000 };
    const ING = Object.keys(PRICE).map(k => [k, ING_NAMES[k], PRICE[k]]);
    const ingredients = ING.map(([k, n, p]) => ({ id: 'i_' + k, name: n, unit: 'g', price: p, note: k === 'mam' ? 'Ghi nhãn nước mắm đã dùng (thành phần, dị ứng)' : k === 'quyt' ? 'Lấy phần vỏ màu, bỏ cùi trắng' : k === 'doi' ? 'Loại ăn được; cân cùng mắc khén sau khi làm thơm và giã' : '' }));
    const R = (o) => ({ status: 'thu', sourceVerified: false, altName: '', layers: { dau: '', giua: '', nen: '', hau: '' }, note: 'Định lượng theo 1 kg đã sơ chế, để ráo, trước khi ướp. Bản chạy thử.', createdAt: t + 'T08:00', ...o, lines: Object.entries(o.vals).filter(([, v]) => v > 0).map(([k, v]) => ({ ingredientId: 'i_' + k, perKg: v })), vals: undefined });
    const SM_STEP = '1. Pha nền: hoà muối, đường thốt nốt vào nước mắm (SM02 cho mật ong vào hỗn hợp). Trộn sả, riềng, hành, tỏi.\n2. Hương đầu: rang mắc khén, nướng hạt dổi riêng tới thơm, để nguội, giã rồi cân. Trộn tiêu, dổi, mắc khén, vỏ quýt. Lượng dưới 1 g dùng cân 0,01 g.\n3. Ướp lạnh theo thời gian của mã. Trước khi xông gạt gia vị thô bám dày (nhất là SM02 có mật ong). Bỏ dịch ướp.\n4. Xông nóng bằng dăm sồi. Mẻ đầu để khói nhẹ.\n5. Chấm vị theo thứ tự: hương đầu → giữa → nền → hậu. Gắt thì chỉ chỉnh một thành phần ở mẻ sau.';
    const L_SM = { dau: 'Hạt dổi, mắc khén, vỏ quýt — thoảng tinh dầu tự nhiên', giua: 'Tiêu rừng, sả, riềng, hành tím, tỏi — cay thơm ấm', nen: 'Nước mắm, đường thốt nốt — đậm đà, mặn ngọt vừa', hau: 'Khói dăm sồi — ấm, trầm nhẹ, không đắng' };
    const recipes = [
      R({ id: 'r_sm01', code: 'SM01', group: 'sm', kind: 'thit', name: 'Hương rừng nguyên bản (Signature)', meatHint: 'Nạc vai heo đen lai có ít mỡ', desc: 'Miếng thịt thơm dổi và sả, thoảng vỏ quýt. Vị mắm đường vừa, cuối miếng còn khói sồi nhẹ.', layers: L_SM, prep: 0.92, cook: 0.72, marinate: '6–10 giờ ở 0–4°C', marinateMin: 360, coreTemp: 74, vals: { mam: 22, muoi: 4, thotnot: 15, sa: 16, rieng: 4, hanh: 12, toi: 10, tieurung: 2, macken: 0.8, doi: 0.35, quyt: 1.2, dau: 3 }, steps: SM_STEP }),
      R({ id: 'r_sm02', code: 'SM02', group: 'sm', kind: 'thit', name: 'Mật rừng Tây Nguyên', altName: 'Heo xông khói vị mật ong', meatHint: 'Ba chỉ heo rút xương hoặc nạc vai có mỡ (chạy thử riêng theo phần cắt)', desc: 'Mật ong và đường thốt nốt cho vị ngọt tròn. Mắm, sả và chút riềng cân lại vị béo của heo.', layers: { ...L_SM, nen: 'Nước mắm, đường thốt nốt, mật ong — tròn vị hơn' }, prep: 0.95, cook: 0.76, marinate: '6–10 giờ ở 0–4°C', marinateMin: 360, coreTemp: 63, vals: { mam: 22, muoi: 4, thotnot: 9, matong: 15, sa: 14, rieng: 3, hanh: 12, toi: 10, tieurung: 1.5, macken: 0.5, doi: 0.25, quyt: 0.8 }, steps: SM_STEP }),
      R({ id: 'r_sm03', code: 'SM03', group: 'sm', kind: 'thit', name: 'Hương rừng tiêu đỏ', meatHint: 'Nạm bò rút xương', desc: 'Tiêu đỏ thơm rõ ngay khi nhai. Vị bò đậm, thoảng mắc khén và ấm nhẹ ở cuối.', layers: { ...L_SM, giua: 'Tiêu đỏ khô, sả, riềng, hành tím, tỏi' }, prep: 0.90, cook: 0.70, marinate: '4–8 giờ ở 0–4°C', marinateMin: 240, coreTemp: 63, vals: { mam: 21, muoi: 5, thotnot: 12, sa: 12, rieng: 5, hanh: 12, toi: 11, tieudo: 4, macken: 1, doi: 0.35, quyt: 0.8, dau: 4 }, steps: SM_STEP }),
      R({ id: 'r_sm04', code: 'SM04', group: 'sm', kind: 'ca', name: 'Cá sông La Ngà hương rừng', altName: 'Cá lóc hương rừng', meatHint: 'Cá lóc phi lê đã kiểm xương, để ráo', desc: 'Cá ngọt dịu, sả và chút riềng nâng mùi cá. Dổi và khói sồi chỉ thoảng cuối miếng.', layers: L_SM, prep: 0.94, cook: 0.79, marinate: '30–60 phút ở 0–4°C', marinateMin: 30, coreTemp: 63, vals: { mam: 17, muoi: 3, thotnot: 10, sa: 10, rieng: 3, hanh: 8, toi: 7, tieurung: 0.8, macken: 0.4, doi: 0.15, quyt: 0.6, dau: 3 }, steps: SM_STEP }),
      R({ id: 'r_sm05', code: 'SM05', group: 'sm', kind: 'ca', name: 'Cá biển hương quýt rừng', meatHint: 'Cá chẽm phi lê đã kiểm xương, để ráo', desc: 'Mùi vỏ quýt lên trước, theo sau là vị ngọt của cá và chút tiêu ấm. Khói sồi rất nhẹ.', layers: { ...L_SM, dau: 'Vỏ quýt lên trước, dổi và mắc khén thoảng' }, prep: 0.94, cook: 0.80, marinate: '30–60 phút ở 0–4°C', marinateMin: 30, coreTemp: 63, vals: { mam: 17, muoi: 3, thotnot: 10, sa: 8, rieng: 2, hanh: 8, toi: 7, tieurung: 0.8, macken: 0.3, doi: 0.12, quyt: 1.8, dau: 4 }, steps: SM_STEP + '\nGhi đúng loại quýt và loài cá trên phiếu.' }),
      R({ id: 'r_sm06', code: 'SM06', group: 'sm', kind: 'thit', name: 'Thịt bò, trâu hương trầm', meatHint: 'Nạm bò hoặc vai trâu rút xương — tách món theo loài và phần cắt', desc: 'Vị thịt đậm, riềng và tiêu thơm ấm, dổi thoảng. Hậu khói sồi trầm hơn dòng cá.', layers: { ...L_SM, hau: 'Khói sồi trầm hơn dòng cá' }, prep: 0.90, cook: 0.70, marinate: '4–8 giờ ở 0–4°C', marinateMin: 240, coreTemp: 63, vals: { mam: 22, muoi: 5, thotnot: 12, sa: 12, rieng: 6, hanh: 12, toi: 11, tieurung: 3, macken: 0.8, doi: 0.4, quyt: 0.7, dau: 5 }, steps: SM_STEP })
    ];
    const MEATS = { r_sm01: ['m_heoden'], r_sm02: ['m_bachi', 'm_vaimo'], r_sm03: ['m_nambo'], r_sm04: ['m_caloc'], r_sm05: ['m_cachem'], r_sm06: ['m_nambo', 'm_trau'] };
    recipes.forEach(r => { r.photo = 'img/' + r.code.toLowerCase() + '.webp'; r.meats = MEATS[r.id] || []; });
    applySpec({ recipes, ingredients });
    const products = [
      { id: 'm_heoden', name: 'Nạc vai heo đen lai', kind: 'thit', unit: 'kg', price: 520000, fee: 60000, recipeId: 'r_sm01' },
      { id: 'm_bachi', name: 'Ba chỉ heo rút xương', kind: 'thit', unit: 'kg', price: 450000, fee: 60000, recipeId: 'r_sm02' },
      { id: 'm_vaimo', name: 'Nạc vai heo có mỡ', kind: 'thit', unit: 'kg', price: 460000, fee: 60000, recipeId: 'r_sm02' },
      { id: 'm_nambo', name: 'Nạm bò rút xương', kind: 'thit', unit: 'kg', price: 690000, fee: 70000, recipeId: 'r_sm03' },
      { id: 'm_trau', name: 'Vai trâu rút xương', kind: 'thit', unit: 'kg', price: 720000, fee: 70000, recipeId: 'r_sm06' },
      { id: 'm_caloc', name: 'Cá lóc phi lê', kind: 'ca', unit: 'kg', price: 460000, fee: 50000, recipeId: 'r_sm04' },
      { id: 'm_cachem', name: 'Cá chẽm phi lê', kind: 'ca', unit: 'kg', price: 580000, fee: 55000, recipeId: 'r_sm05' },
      { id: 'm_goden', name: 'Rượu đế Gò Đen 500 ml', kind: 'khac', unit: 'chai', price: 120000, fee: 0, recipeId: null },
      { id: 'm_nep', name: 'Rượu nếp cái hoa vàng 500 ml', kind: 'khac', unit: 'chai', price: 160000, fee: 0, recipeId: null }
    ].map(p => ({ archived: false, note: '', ...p }));
    const customers = [
      { id: 'c_bakhia', name: 'Quán Ba Khía', phone: '0912345678', address: '45 Huỳnh Tấn Phát, Q.7', note: 'Lấy thứ 3 và thứ 6' },
      { id: 'c_hanh', name: 'Chị Hạnh', phone: '0938765432', address: 'Sunrise City, Q.7', note: 'Thích ba chỉ ít mỡ' },
      { id: 'c_tuan', name: 'Anh Tuấn', phone: '0977111222', address: 'Nhà Bè', note: 'Hay mang heo rừng nhà nuôi tới làm' },
      { id: 'c_mai', name: 'Cô Mai tổ 5', phone: '0903555666', address: 'Hẻm 12, Q.7', note: '' }
    ];
    state = { version: VERSION, seq: {}, settings: { name: 'Bếp Khói Nhà', slots: DEF_SLOTS.map(x => ({ ...x })), ...DEF_PLAN }, ingredients, recipes, products, customers, orders: [], batches: [], demo: true };
    const L = (productId, kg, owner = 'MINE', note = '', recipeId) => ({ productId, gram: Math.round(kg * 1000), owner, note, ...(recipeId !== undefined ? { recipeId } : {}) });
    const C = (productId, qty) => ({ productId, qty });
    const B = (n, key) => Actions.saveBatch({ day: addDays(t, n), slot: key });
    const b1 = B(-2, 's1');
    const b2 = B(0, 's1');
    const b3 = B(1, 's3');
    const b4 = B(3, 's1');
    const O = (d, assign) => { const o = Actions.saveOrder(d); (assign || []).forEach(([i, bid]) => Actions.assignLine(o.id, o.lines[i].id, bid)); return o; };
    const o1 = O({ customerId: 'c_bakhia', lines: [L('m_heoden', 2, 'MINE', '', 'r_sm01'), L('m_nambo', 1, 'MINE', 'Thái lát mỏng', 'r_sm03'), C('m_goden', 4)], dueAt: at(-1, '16:00'), deposit: 500000 }, [[0, b1.id], [1, b1.id]]);
    const o2 = O({ customerId: 'c_tuan', lines: [L('m_heoden', 6, 'CUSTOMER', 'Heo rừng nhà nuôi, 2 miếng vai', 'r_sm01')], receiveAt: at(-1, '17:00'), dueAt: at(0, '17:00'), note: 'Phần tỉa trả khách' }, [[0, b2.id]]);
    const o3 = O({ customerId: 'c_hanh', lines: [L('m_bachi', 1.5, 'MINE', 'Ít mỡ', 'r_sm02'), L('m_caloc', 0.75, 'MINE', '', 'r_sm04')], dueAt: at(0, '11:30'), deposit: 200000 }, [[0, b2.id], [1, b2.id]]);
    const o4 = O({ customerId: 'c_bakhia', lines: [L('m_heoden', 1.5, 'MINE', '', 'r_sm01'), L('m_bachi', 2, 'MINE', '', 'r_sm02'), L('m_nambo', 1, 'MINE', '', 'r_sm06'), C('m_nep', 2)], dueAt: at(1, '18:00') }, [[0, b3.id], [1, b3.id], [2, b3.id]]);
    O({ customerId: 'c_mai', lines: [L('m_trau', 2, 'CUSTOMER', 'Trâu nhà nuôi', 'r_sm06'), L('m_cachem', 1, 'MINE', '', 'r_sm05')], receiveAt: at(2, '08:00'), dueAt: at(3, '15:00'), note: 'Gọi trước khi giao' });
    O({ customerName: 'Anh Long (khách lẻ)', lines: [L('m_cachem', 1, 'MINE', '', 'r_sm05'), L('m_nambo', 0.5, 'MINE', '', 'r_sm03')], dueAt: at(3, '10:00') }, [[0, b4.id], [1, b4.id]]);
    Actions.saveBatch({ id: b4.id, day: b4.day, slot: b4.slot, extras: [{ productId: 'm_trau', gram: 2000, recipeId: 'r_sm06' }] });
    // mẻ hôm kia đã xong và giao
    Actions.setBatchStatus(b1.id, 'doing'); Actions.setBatchStatus(b1.id, 'done');
    Actions.setOrderFlag(o1.id, 'delivered', true); Actions.addPayment(o1.id, 1080000, 'Chuyển khoản');
    Actions.setOrderFlag(o2.id, 'received', true);
    // mẻ sáng nay: đã kiểm, đã sơ chế (cân thực), đang ở bước cân gia vị
    const tick = (bid, key) => { const bb = batch(bid); const n = Actions.checkCount(bb, key); for (let i = 0; i < n; i++) Actions.setCheck(bid, key, i, true); if (key === 'check') batchRoster(bb).forEach(r => Actions.setCheck(bid, 'check', 'r:' + r.key, true)); };
    tick(b2.id, 'check'); Actions.confirmStep(b2.id, 'check');
    tick(b2.id, 'prep'); breakdown(batch(b2.id)).groups.forEach(g => Actions.setStepValue(b2.id, 'prepKg', g.key, +(g.prepEst - 0.03).toFixed(2))); Actions.confirmStep(b2.id, 'prep');
    Actions.setCheck(b2.id, 'weigh', 0, true); Actions.setCheck(b2.id, 'weigh', 1, true);
    void o3; void o4; void B;
    return state;
  }

  const Data = {
    VERSION, KEY, KIND, ORDER_TONE, FLOW, migrate, calc, calcRecipe, lineCalc, lineRecipe, rDisplay, rLabel, flowIndex, locked, minutesSince, fmtMin, addMinutes, get state() { return state; }, load, save, onChange: (f) => listeners.push(f), setClock: (c) => { clock = c; },
    nowLocal, today, addDays, dayOf, timeOf, validDT, parseNum, parseMoney, r2,
    product, recipe, ingredient, customer, order, batch, liveOrders, liveBatches, needsBatch, recipeOf, customerName,
    lineRawKg, lineFinishedKg, lineMoney, orderSum, orderStatus, batchLines, breakdown, missingRecipes, unassignedLines, events,
    batchRoster, SPEC, calcLevel: (rid, kg, basis, level) => calcRecipe(rid, kg, basis, null, level),
    DOW, dowOf, plan, slots, slotDef, slotStart, slotLabel, batchAt, isOpen, readyAt, batchReady, batchKg, batchMarinate, suggestSlot, orderBatches, lastOrderOf, resolveCustomerPreview: (name, phone) => { const live = state.customers.filter(c => !c.deleted); const ph = digits(phone); return (ph.length >= 9 && live.find(x => x.phone && digits(x.phone).slice(-9) === ph.slice(-9))) || (name && live.find(x => normName(x.name) === normName(name))) || null; },
    role: null
  };
  root.Data = Data; root.Actions = Actions;
  if (typeof module !== 'undefined' && module.exports) module.exports = { Data, Actions };
})(typeof window !== 'undefined' ? window : globalThis);
