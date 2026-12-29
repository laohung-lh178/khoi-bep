/* Khói Bếp Nhà — dữ liệu, phép tính, hành động. Một tài khoản chung trong nhà. */
(function (root) {
  'use strict';
  const KEY = 'khoibep-nha-v4';
  const VERSION = '5.6.0';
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
    if (!Array.isArray(state.trials)) { state.trials = []; ch = true; }
    plan();
    if (applySpec(state)) ch = true;
    if (applySop(state)) ch = true;
    if (applyPrice(state)) ch = true;
    if (applyMenu27(state)) ch = true;
    (state.batches || []).forEach(b => { const f = b.flow; if (f && f.done && !f.done.dry && (f.done.oven || f.done.cook || f.done.cool || f.done.pack)) { f.done.dry = f.done.oven || f.done.marinate || nowLocal(); ch = true; } });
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

  /* ---------- Bảng 6 vị bản cũ (chỉ còn dùng cho dữ liệu trước 27/12; v5.5 ghi đè SM01–SM04 và ẩn SM05–SM06 qua applyMenu27) ---------- */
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

  /* ---------- Hồ sơ phần cắt (SOP ướp và xông khói nóng theo phần cắt) ----------
     Tách khỏi công thức SM: SM = gia vị; hồ sơ = cách ướp, nhiệt khoang, giờ xông thử, nhiệt tâm, nghỉ, điểm đo, kết cấu.
     Mọi khung giờ và nhiệt khoang là ĐIỂM BẮT ĐẦU CHẠY THỬ cho tủ DIY 20–30 kg, chưa phải chế độ đã xác nhận.
     time: null = "Chờ xác lập bằng mẻ thử" — app không tự mượn giờ của phần cắt khác. */
  const H = 60;
  const P74_WHOLE = ['Phần dày nhất của ức', 'Phần trong đùi', 'Phần trong cánh'];
  const CUT_GROUPS = { giacam: 'Gà và vịt', thit: 'Heo nhà, bê, bò và dê', ca: 'Cá có vây' };
  const SAFE = { giacam: { core: 74, rest: 0 }, thit: { core: 63, rest: 3 }, ca: { core: 63, rest: 0 } };
  const C = (id, group, species, name, sm, o) => ({ id, group, species, name, sm, coreMin: SAFE[group].core, restMin: SAFE[group].rest, status: o.time ? 'thu' : 'cho', ...o });
  const LEGACY_CUTS = [
    C('ga_nguyen', 'giacam', 'Gà', 'Gà nguyên con 1,2–1,8 kg', ['SM01', 'SM04'], { bone: true, guide: 'ga', range: '1,2–1,8 kg', mar: [4 * H, 8 * H], cab: [135, 149], time: [2 * H, 3.5 * H], probes: P74_WHOLE, rub: 'Lấy túi lòng nếu có, thấm khô. Xoa lớp mỏng dưới da ức và đùi nếu tách da dễ, xoa phần còn lại mặt ngoài và lớp mỏng trong khoang. Để khoang thoáng, không nhồi.', texture: '', place: 'Da ức hướng lên, chừa khoảng trống xung quanh.' }),
    C('ga_bobuom', 'giacam', 'Gà', 'Gà bổ bướm', ['SM01', 'SM04'], { bone: true, mar: [4 * H, 8 * H], cab: [135, 149], time: [1.5 * H, 3 * H], probes: P74_WHOLE, rub: 'Trải phẳng, xoa hai mặt, phần dày xoa kỹ.', place: 'Đặt da hướng lên.' }),
    C('ga_canhdui', 'giacam', 'Gà', 'Cánh hoặc đùi gà', ['SM02', 'SM04'], { bone: true, mar: [2 * H, 6 * H], cab: [130, 145], time: [1 * H, 2 * H], probes: ['Miếng dày nhất'], rub: 'Xoa đều các mặt, trải riêng từng miếng. SM02 quét mỏng phần sốt sạch gần cuối nếu cần.' }),
    C('vit_uc', 'giacam', 'Vịt', 'Ức vịt có da', ['SM05', 'SM02'], { bone: false, mar: [2 * H, 4 * H], cab: [125, 140], time: [45, 90], probes: ['Tâm ức'], rub: 'Xoa mặt thịt, mặt da quét rất mỏng. Nếu khía, chỉ khía da/mỡ.', place: 'Da hướng lên.' }),
    C('vit_dui', 'giacam', 'Vịt', 'Đùi vịt', ['SM03', 'SM05'], { bone: true, mar: [4 * H, 8 * H], cab: [130, 145], time: [1.5 * H, 3 * H], probes: ['Phần thịt sát khớp (tránh chạm xương)'], rub: 'Xoa kỹ mặt thịt lộ và quanh khớp, để da ráo.' }),
    C('vit_nguyen', 'giacam', 'Vịt', 'Vịt nguyên con', ['SM05'], { bone: true, mar: [4 * H, 8 * H], cab: [135, 149], time: [2.5 * H, 4 * H], probes: P74_WHOLE, rub: 'Xoa ngoài và lớp mỏng trong khoang, để khoang thoáng, có khay hứng mỡ.' }),
    C('heo_bachi', 'thit', 'Heo nhà', 'Ba chỉ heo dày 3–5 cm', ['SM02', 'SM01'], { bone: false, range: 'dày 3–5 cm', mar: [6 * H, 10 * H], cab: [115, 125], time: [2.5 * H, 4 * H], probes: ['Tâm miếng dày nhất'], rub: 'Xoa cả hai mặt và mép, mặt da nếu có quét mỏng.', texture: 'Thử 75–82°C cho dạng xắt lát' }),
    C('heo_suon', 'thit', 'Heo nhà', 'Sườn heo nguyên dải', ['SM03'], { bone: true, mar: [4 * H, 8 * H], cab: [110, 125], time: [3 * H, 5 * H], probes: ['Thịt giữa hai xương'], rub: 'Tỉa màng mặt xương nếu cần, xoa mỏng đều hai mặt và mép.', texture: 'Khoảng 88°C bắt đầu xiên thử giữa xương' }),
    C('heo_nacvai', 'thit', 'Heo nhà', 'Nạc vai heo 0,8–1,2 kg', ['SM01', 'SM06'], { bone: false, range: '0,8–1,2 kg', mar: [6 * H, 12 * H], cab: [115, 125], time: [3 * H, 5 * H], probes: ['Tâm khối dày nhất'], rub: 'Chia khối đều, xoa quanh các mặt và nếp tự nhiên.', texture: 'Thử 72–80°C để xắt lát. Dạng xé kiểm từ 92°C và cần thêm giờ' }),
    C('heo_changio', 'thit', 'Heo nhà', 'Chân giò heo nguyên khúc', ['SM06'], { bone: true, mar: [8 * H, 12 * H], cab: [120, 135], time: [4 * H, 7 * H], probes: ['Thịt dày nhất, tránh xương'], rub: 'Cân có xương, xoa quanh hai đầu cắt, nếp da và mặt thịt lộ. Phiếu riêng cho chân giò rút xương.', texture: 'Kiểm da/gân trong khoảng 88–95°C. Có thể kết thúc bằng nấu đậy kín khi đã đủ khói' }),
    C('be_than', 'thit', 'Bê', 'Thăn bê', ['SM01', 'SM05'], { bone: false, mar: [2 * H, 4 * H], cab: [110, 120], time: [45, 2 * H], probes: ['Tâm miếng'], rub: 'Tỉa màng cứng, xoa lớp mỏng quanh miếng, kiểm sớm.', texture: '63°C và nghỉ 3 phút cho nguyên miếng' }),
    C('be_bap_khoanh', 'thit', 'Bê', 'Bắp chân bê có xương, khoanh dày 4–6 cm', ['SM06'], { bone: true, range: 'khoanh 4–6 cm', mar: [6 * H, 10 * H], cab: [120, 135], time: [3 * H, 6 * H], probes: ['Thịt dày giữa khoanh, tránh xương'], rub: 'Tách hồ sơ khỏi đùi bê. Cân nguyên khoanh, xoa cả hai mặt cắt và vòng mép. Xếp không chồng, giữ mặt cắt thoáng.', texture: 'Kiểm mềm từ 88–95°C. Nếu đủ khói mà gân còn dai, chuyển nấu đậy kín và kiểm tiếp' }),
    C('be_dui_rut', 'thit', 'Bê', 'Đùi bê rút xương (khối đã chia)', ['SM01', 'SM04'], { bone: false, mar: [6 * H, 12 * H], cab: [115, 130], time: [2.5 * H, 5 * H], probes: ['Tâm khối dày nhất'], rub: 'Mở các nếp, xoa mỏng cả mặt trong và ngoài. Ưu tiên chia khối đều khi thử tủ.', texture: '63°C và nghỉ 3 phút cho dạng cắt lát' }),
    C('be_chan_nguyen', 'thit', 'Bê', 'Chân bê nguyên xương (nguyên khối)', ['SM01', 'SM04', 'SM06'], { bone: true, guide: 'chan_be', mar: [6 * H, 12 * H], cab: [120, 130], time: null, probes: ['Phần cơ dày nhất của đùi', 'Vùng thịt dày sát khớp'], rub: 'Thấm khô, xoa một lớp mỏng đều trên mặt cắt lộ thịt, mặt trong chân và quanh bắp. Xoa dọc các nếp tự nhiên nếu mở được. Giữ nguyên hình chân, không đâm lỗ sâu hay bơm nước ướp.', texture: 'Mềm gân: tiếp tục nấu và kiểm độ mềm theo hồ sơ', place: 'Giá vững, chừa khoảng trống hai đầu và dưới chân.' }),
    C('be_dui_da', 'thit', 'Bê', 'Đùi bê nguyên da, nguyên xương', ['SM01', 'SM06'], { bone: true, skin: true, guide: 'chan_be', mar: [6 * H, 12 * H], cab: [120, 130], time: null, probes: ['Phần cơ dày nhất của đùi', 'Vùng cơ dày gần khớp hoặc bắp'], rub: 'Xoa gia vị lên mặt cắt, mặt thịt lộ và nếp tự nhiên. Mép da đã hở thì đưa lớp mỏng vào ngay mép. Giữ mặt da nguyên, áo mỏng trên da, gạt bã sả, hành, tỏi dày trước khi xông.', texture: 'Sau khi đạt ngưỡng chín, kiểm riêng độ mềm của da và gân. Đậy kín khi muốn da mềm, nhiệt khô khi muốn da ráo', place: 'Thử một đùi mỗi lượt. Vỉ chắc, da hướng lên, khay hứng mỡ.' }),
    C('be_suon_vai', 'thit', 'Bê', 'Sườn bê hoặc vai bê', ['SM04'], { bone: true, mar: [4 * H, 8 * H], cab: [115, 130], time: [2.5 * H, 5 * H], probes: ['Thịt giữa xương hoặc nếp vai'], rub: 'Xoa hai mặt, chú ý phần thịt giữa xương hoặc nếp vai.', texture: 'Sườn thăn 63°C + nghỉ 3 phút. Vai hoặc phần nhiều gân kiểm mềm từ khoảng 85°C' }),
    C('bo_than', 'thit', 'Bò', 'Thăn bò dày 4–6 cm', ['SM01', 'SM03'], { bone: false, range: 'dày 4–6 cm', mar: [3 * H, 6 * H], cab: [110, 120], time: [1 * H, 2.5 * H], probes: ['Tâm miếng'], rub: 'Xoa mỏng, kiểm sớm ở tâm miếng.', texture: '63°C và nghỉ 3 phút' }),
    C('bo_nam', 'thit', 'Bò', 'Nạm/ức bò 1–2 kg', ['SM03', 'SM06'], { bone: false, range: '1–2 kg', mar: [6 * H, 12 * H], cab: [110, 125], time: [5 * H, 9 * H], probes: ['Tâm phần nạc dày', 'Điểm dày thứ hai'], rub: 'Tỉa mỡ dư, xoa các mặt, kiểm tâm phần nạc dày.', texture: 'Kiểm độ mềm khoảng 90–96°C ở nhiều điểm' }),
    C('bo_suon', 'thit', 'Bò', 'Sườn bò dày', ['SM06'], { bone: true, mar: [6 * H, 12 * H], cab: [110, 125], time: [5 * H, 8 * H], probes: ['Thịt giữa xương'], rub: 'Xoa hai mặt và cạnh, giữ đầu dò giữa xương.', texture: 'Kiểm từ khoảng 90°C, có thể lên 96°C tùy kết cấu' }),
    C('de_dui_rut', 'thit', 'Dê', 'Đùi dê rút xương', ['SM04'], { bone: false, mar: [4 * H, 8 * H], cab: [110, 125], time: [2 * H, 4 * H], probes: ['Tâm khối dày nhất'], rub: 'Tỉa màng cứng và mỡ dư, mở theo nếp cơ, xoa mỏng mặt trong/ngoài. Chia khối đều, thái ngang thớ khi phục vụ.', texture: '63°C và nghỉ 3 phút cho dạng xắt lát' }),
    C('de_suon', 'thit', 'Dê', 'Sườn dê', ['SM03', 'SM04'], { bone: true, mar: [3 * H, 6 * H], cab: [110, 125], time: [1.5 * H, 3 * H], probes: ['Phần thịt dày nhất'], rub: 'Xoa hai mặt, giảm hệ số vị khi sườn mỏng.', texture: '63°C và nghỉ 3 phút, kiểm sớm do thịt mỏng', levelHint: 0.9 }),
    C('de_vai', 'thit', 'Dê', 'Vai dê hoặc bắp chân dê nhiều gân', ['SM06'], { bone: true, mar: [6 * H, 10 * H], cab: [115, 130], time: [3 * H, 6 * H], probes: ['Tâm khối, tránh xương'], rub: 'Xoa quanh khối và các mặt cắt, cân và ghi có xương/không xương. Dùng hồ sơ riêng với đùi.', texture: 'Kiểm mềm từ khoảng 88°C. Nấu đậy kín để hoàn thiện nếu đã đủ khói' }),
    C('de_chan_nguyen', 'thit', 'Dê', 'Chân dê nguyên xương (nguyên khối)', ['SM04', 'SM06'], { bone: true, guide: 'chan_de', mar: [6 * H, 10 * H], cab: [120, 130], time: null, probes: ['Phần dày nhất ở đùi', 'Vùng cơ dày gần khớp'], rub: 'Tỉa màng cứng và mỡ dư. Thấm ráo, xoa lớp mỏng vào mặt trong đùi, mặt cắt lộ thịt và quanh bắp. Gạt bã gia vị trước khi xông để lớp ngoài bớt cháy.', texture: 'Muốn mềm gân thì theo dõi thêm kết cấu', place: 'Chừa khoảng trống quanh chân.' }),
    C('de_dui_da', 'thit', 'Dê', 'Đùi dê nguyên da, nguyên xương', ['SM04', 'SM06'], { bone: true, skin: true, guide: 'chan_de', mar: [6 * H, 10 * H], cab: [120, 130], time: null, probes: ['Phần cơ dày nhất của đùi', 'Vùng cơ dày gần khớp hoặc bắp'], rub: 'Xoa gia vị lên mặt cắt, mặt thịt lộ và nếp tự nhiên; áo mỏng trên da, giữ mặt da nguyên, gạt bã gia vị dày trước khi xông.', texture: 'Sau khi đạt ngưỡng chín, kiểm riêng độ mềm của da và gân', place: 'Thử một đùi mỗi lượt. Vỉ chắc, da hướng lên, khay hứng mỡ.' }),
    C('ca_loc_phile', 'ca', 'Cá', 'Cá lóc phi lê', ['SM04'], { bone: false, mar: [20, 45], cab: [110, 120], time: [30, 90], probes: ['Phần dày nhất'], rub: 'Kiểm xương, thấm ráo, áo lớp mỏng ở mặt thịt. Thử 80% định lượng nếu phi lê mỏng.', levelHint: 0.8 }),
    C('ca_chem_phile', 'ca', 'Cá', 'Cá chẽm phi lê', ['SM05'], { bone: false, mar: [20, 45], cab: [110, 120], time: [30, 90], probes: ['Phần dày nhất'], rub: 'Bào quýt sát lúc pha, xoa đều trên thịt, hạn chế gia vị bã dày.' }),
    C('ca_nguyen', 'ca', 'Cá', 'Cá nguyên con đã làm sạch 0,5–1 kg', ['SM01', 'SM04'], { bone: true, range: '0,5–1 kg', mar: [30, 60], cab: [110, 125], time: [1 * H, 2 * H], probes: ['Thớ thịt dày sát lưng, tránh chạm xương'], rub: 'Xoa ngoài và lớp mỏng trong khoang bụng, để ráo rồi vào lò.' })
  ];
  /* ---------- 31 quy cách theo bản tổng hợp 27/12/2026 (nguồn chung với js/smoke.js) ----------
     Hồ sơ cũ (27 phần cắt) giữ trong LEGACY_CUTS để mở lại đơn và mẻ đã tạo trước 5.5.0. */
  const SMK = root.Smoke || (typeof require !== 'undefined' ? require('./smoke.js') : null);
  const NG = { heo: 'thit', bo: 'thit', de: 'thit', ga: 'giacam', vit: 'giacam', ca: 'ca', xuong: 'xuong' };
  const NSP = { heo: 'Heo nhà', bo: 'Bò / bê', de: 'Dê', ga: 'Gà', vit: 'Vịt', ca: 'Cá', xuong: 'Xương' };
  const NSAFE = { meat: { core: 63, rest: 3 }, poultry: { core: 74, rest: 0 }, fish: { core: 72, rest: 0, hold: 30 }, bone: { core: 74, rest: 0 } };
  const GUIDE_OF = { G05: 'ga', T06: 'chan_be', D02: 'chan_de' };
  const CUTS = SMK ? SMK.CUTS.map(c => ({
    id: c.code, code: c.code, group: NG[c.group], species: NSP[c.group], name: c.name, base: c.base,
    sm: [c.sm].concat(SMK.VIBE_KEYS.filter(k => k !== c.sm)), coreMin: NSAFE[c.safety].core, restMin: NSAFE[c.safety].rest, holdMin: NSAFE[c.safety].hold || 0,
    status: c.run ? 'thu' : 'cho', bone: ['X', 'C', 'B'].includes(c.base), skin: !!c.wholeLeg || /nguyên da/.test(c.name), guide: GUIDE_OF[c.code] || '',
    mar: c.mar || [0, 0], cab: [108, 120], setC: c.setC, time: c.run, checkFrom: c.checkFrom, wood: c.wood, simmer: c.simmer,
    probes: c.probes.length ? c.probes : ['Nước dùng sau khi đảo đều'], rub: c.rub, texture: c.target, place: '', src: '27/12/2026'
  })) : LEGACY_CUTS;
  CUT_GROUPS.xuong = 'Xương nấu nước dùng';
  const cut = (id) => CUTS.find(c => c.id === id) || LEGACY_CUTS.find(c => c.id === id) || null;
  /** Hồ sơ cũ → quy cách 27/12 gần nhất (dùng khi chuyển món). */
  const CUT_MAP = { ga_nguyen: 'G05', ga_bobuom: 'G04', ga_canhdui: 'G01', vit_uc: 'V01', vit_dui: 'V02', vit_nguyen: 'V03', heo_bachi: 'H01', heo_suon: 'H04', heo_nacvai: 'H03', heo_changio: 'H05',
    be_than: 'T01', be_bap_khoanh: 'T04', be_dui_rut: 'T05', be_chan_nguyen: 'T06', be_dui_da: 'T06', be_suon_vai: 'T07', bo_than: 'T01', bo_nam: 'T02', bo_suon: 'T03',
    de_dui_rut: 'D01', de_suon: 'D03', de_vai: 'D05', de_chan_nguyen: 'D02', de_dui_da: 'D02', ca_loc_phile: 'F01', ca_chem_phile: 'F01', ca_nguyen: 'F03' };
  /** Sản phẩm (nguyên liệu chính) theo SOP — giá 0 = chưa đặt giá, nhập ở đơn. */
  const SOP_PRODUCTS = [
    ['m_ga_nguyen', 'Gà nguyên con', 'ga_nguyen'], ['m_ga_bobuom', 'Gà bổ bướm', 'ga_bobuom'], ['m_ga_canhdui', 'Cánh hoặc đùi gà', 'ga_canhdui'],
    ['m_vit_uc', 'Ức vịt có da', 'vit_uc'], ['m_vit_dui', 'Đùi vịt', 'vit_dui'], ['m_vit_nguyen', 'Vịt nguyên con', 'vit_nguyen'],
    ['m_heo_suon', 'Sườn heo nguyên dải', 'heo_suon'], ['m_heo_changio', 'Chân giò heo nguyên khúc', 'heo_changio'],
    ['m_be_than', 'Thăn bê', 'be_than'], ['m_be_bap', 'Bắp chân bê khoanh có xương', 'be_bap_khoanh'], ['m_be_dui', 'Đùi bê rút xương', 'be_dui_rut'], ['m_be_chan', 'Chân bê nguyên xương', 'be_chan_nguyen'], ['m_be_dui_da', 'Đùi bê nguyên da, nguyên xương', 'be_dui_da'], ['m_be_suonvai', 'Sườn bê / vai bê', 'be_suon_vai'],
    ['m_bo_than', 'Thăn bò', 'bo_than'], ['m_bo_suon', 'Sườn bò', 'bo_suon'],
    ['m_de_dui', 'Đùi dê rút xương', 'de_dui_rut'], ['m_de_suon', 'Sườn dê', 'de_suon'], ['m_de_vai', 'Vai dê / bắp chân dê', 'de_vai'], ['m_de_chan', 'Chân dê nguyên xương', 'de_chan_nguyen'], ['m_de_dui_da', 'Đùi dê nguyên da, nguyên xương', 'de_dui_da'],
    ['m_ca_nguyen', 'Cá nguyên con đã làm sạch', 'ca_nguyen']
  ];
  const OLD_CUT = { m_heoden: 'heo_nacvai', m_bachi: 'heo_bachi', m_vaimo: 'heo_nacvai', m_nambo: 'bo_nam', m_caloc: 'ca_loc_phile', m_cachem: 'ca_chem_phile' };
  const SOP_V = 1;
  /** Đưa dữ liệu lên SOP phần cắt (chạy một lần; đồng bộ cho máy khác). */
  function applySop(st) {
    if ((st.sopV || 0) >= SOP_V) return false;
    const smId = (code) => 'r_' + code.toLowerCase();
    (st.recipes || []).forEach(r => { if (/^SM0[1-6]$/.test(r.code)) r.kind = 'chung'; });
    (st.products || []).forEach(p => { if (OLD_CUT[p.id] && !p.cutId) p.cutId = OLD_CUT[p.id]; if (p.id === 'm_heoden') { p.coreMin = 74; p.cutNote = 'Heo đen lai chưa phân loại rõ: giữ ngưỡng 74°C, tách hồ sơ xác nhận riêng trước khi áp dụng mức 63°C.'; } });
    SOP_PRODUCTS.forEach(([id, name, cid]) => {
      if ((st.products || []).some(p => p.id === id)) return;
      const c = cut(cid); st.products.push({ id, name, kind: c.group === 'ca' ? 'ca' : 'thit', unit: 'kg', price: 0, fee: 0, priceTBD: true, recipeId: smId(c.sm[0]), cutId: cid, note: '' });
    });
    (st.products || []).forEach(p => { const c = p.cutId && cut(p.cutId); if (!c) return; c.sm.forEach(code => { const r = (st.recipes || []).find(x => x.id === smId(code)); if (r) { r.meats = r.meats || []; if (!r.meats.includes(p.id)) r.meats.push(p.id); } }); });
    st.sopV = SOP_V; return true;
  }
  /* ---------- Bảng giá & phí gia công (dự toán 14/12/2026, mẻ 30–40 kg) ----------
     Đơn vị nghìn đồng. P = giá mua phần sạch/kg NL, loss = hao %, sell = giá bán thử/kg TP,
     fee = phí gia công/kg NL (khách mang), mar = giờ ướp, T = giờ máy/mẻ, G = gia vị/kg NL. */
  const PRICE_ROWS = [
    ['m_bachi', 'Ba chỉ heo đen', 220, 30, 490, 85, [8, 12], [4, 6], 18],
    ['m_heoden', 'Nạc vai heo đen', 220, 26, 465, 85, [8, 12], [4, 6], 18],
    ['m_vaimo', 'Thịt heo thường', 150, 26, 325, 75, [6, 10], [3, 5], 16],
    ['m_heo_suon', 'Sườn heo có thịt', 160, 25, 355, 80, [6, 10], [4, 6], 17],
    ['m_heo_changio', 'Chân giò heo còn xương', 115, 22, 265, 90, [12, 18], [5, 8], 18],
    ['m_xuong_heo', 'Xương heo nấu nước dùng', 90, 15, 175, 55, [2, 4], [2, 4], 8],
    ['m_bo_than', 'Bò thịt nguyên miếng', 220, 30, 495, 90, [8, 12], [4, 6], 20],
    ['m_nambo', 'Nạm bò', 220, 38, 565, 100, [10, 16], [6, 10], 20],
    ['m_bo_suon', 'Sườn bò nhiều thịt', 220, 30, 495, 95, [8, 14], [5, 8], 20],
    ['m_xuong_bo', 'Xương bò nấu nước dùng', 80, 15, 165, 60, [2, 4], [3, 5], 8],
    ['m_de_dui', 'Dê lọc xương', 220, 32, 510, 95, [8, 14], [4, 6], 22],
    ['m_de_dui_da', 'Đùi dê nguyên da, xương', 220, 26, 485, 110, [12, 24], [6, 10], 23],
    ['m_be_dui_da', 'Đùi bê nguyên da, xương', 220, 27, 495, 115, [12, 24], [7, 11], 23],
    ['m_ga_nguyen', 'Gà nguyên con sạch', 120, 25, 280, 80, [6, 12], [3, 5], 17],
    ['m_vit_nguyen', 'Vịt nguyên con sạch', 100, 32, 275, 90, [8, 14], [4, 6], 20],
    ['m_ca_basa', 'Cá basa cắt khúc', 92, 22, 215, 65, [0.5, 1], [1.5, 3], 13],
    ['m_caloc', 'Cá lóc phi lê', 160, 24, 335, 70, [0.5, 1], [1.5, 3], 15],
    ['m_cachem', 'Cá chẽm phi lê', 210, 22, 425, 70, [0.5, 1], [1.5, 3], 15]
  ].map(([pid, name, P, loss, sell, fee, mar, T, G]) => ({ pid, name, P, loss, sell, fee, mar, T, G, assumed: !/heo đen|Thịt heo thường|Bò thịt|Nạm|Sườn bò|Dê|dê|Gà/.test(name) }));
  /* Món file giá chưa có: giá mua suy từ giá thị trường bán lẻ (xem 14/12/2026) hoặc từ dòng gần nhất trong bảng.
     Giá bán và phí gia công KHÔNG đoán tay: lấy biên lãi và hệ số phí trung vị của 18 dòng gốc (xem estPrice). */
  const PRICE_EST = [
    ['m_ga_bobuom', 'Gà bổ bướm', 120, 25, [6, 12], [2.5, 4], 17, 'Cùng giá gà nguyên con của chủ bếp (120).'],
    ['m_ga_canhdui', 'Cánh hoặc đùi gà', 100, 25, [2, 6], [1.5, 3], 17, 'Bán lẻ: cánh gà ~123/kg, đùi tỏi ~89/kg, đùi góc tư 70–90/kg.'],
    ['m_vit_uc', 'Ức vịt có da', 180, 30, [2, 4], [1, 2], 20, 'Ước từ vịt nguyên con 100/kg; ức là phần nạc giá cao. Cần báo giá lò mổ.'],
    ['m_vit_dui', 'Đùi vịt', 130, 30, [4, 8], [2, 3.5], 20, 'Ước từ vịt nguyên con 100/kg. Cần báo giá lò mổ.'],
    ['m_be_than', 'Thăn bê', 280, 30, [2, 4], [1, 2.5], 20, 'Thăn cao hơn đùi bê (220 giả định) khoảng 25%.'],
    ['m_be_bap', 'Bắp chân bê khoanh có xương', 180, 25, [6, 10], [3, 6], 23, 'Còn xương, thấp hơn đùi bê 220.'],
    ['m_be_dui', 'Đùi bê rút xương', 240, 30, [6, 12], [3, 5], 22, 'Đùi bê 220 + phần rút xương.'],
    ['m_be_chan', 'Chân bê nguyên xương', 200, 27, [6, 12], [7, 11], 23, 'Như đùi bê nguyên da; giờ máy chỉ giữ chỗ lịch, giờ xông chờ xác lập.'],
    ['m_be_suonvai', 'Sườn bê / vai bê', 200, 28, [4, 8], [3, 5], 22, 'Có xương, thấp hơn đùi bê 220.'],
    ['m_de_suon', 'Sườn dê', 200, 30, [3, 6], [2, 3], 22, 'Dê 220 của chủ bếp, trừ phần xương.'],
    ['m_de_vai', 'Vai / bắp chân dê', 210, 30, [6, 10], [3, 6], 22, 'Dê 220 của chủ bếp, phần nhiều gân.'],
    ['m_de_chan', 'Chân dê nguyên xương', 220, 26, [6, 10], [6, 10], 23, 'Như đùi dê nguyên da; giờ xông chờ xác lập.'],
    ['m_ca_nguyen', 'Cá nguyên con làm sạch', 90, 22, [0.5, 1], [1, 2], 13, 'Bán lẻ cá basa cắt khúc ~92/kg; cá lóc nguyên con cần báo giá.'],
    ['m_trau', 'Vai trâu rút xương', 280, 35, [10, 16], [6, 10], 20, 'Trâu nội 240–330/kg, trâu nhập 165–265/kg (CafeF).']
  ];
  const PRICE_NEW = [['m_xuong_heo', 'Xương heo nấu nước dùng', 'thit'], ['m_xuong_bo', 'Xương bò nấu nước dùng', 'thit'], ['m_ca_basa', 'Cá basa cắt khúc', 'ca']];
  const COST_DEF = { kw: 2, kwh: 3.5, labor: 40, baseH: 4, watch: 0.25, chips: 60, water: 30, depr: 50, pack: 8 };
  const ceil5 = (x) => Math.ceil(x / 5 - 1e-9) * 5;
  /** Công thức mục 6. Trả { ok, error } hoặc các số (nghìn đồng). */
  function costCalc(i) {
    const o = Object.assign({}, COST_DEF, i); const err = (m) => ({ ok: false, error: m });
    const Q = Number(o.Q), Y = Number(o.Y), R = o.R == null ? 1 : Number(o.R), T = Number(o.T);
    if (!(Q > 0)) return err('Số kg sạch trước ướp (Q) phải lớn hơn 0.');
    if (!(Y > 0 && Y <= 1)) return err('Tỷ lệ thành phẩm Y phải trong khoảng (0, 1].');
    if (!(R > 0 && R <= 1)) return err('Tỷ lệ thu sạch R phải trong khoảng (0, 1].');
    if (!(T > 0)) return err('Giờ máy phải lớn hơn 0.');
    const d = o.d == null ? 1 : Number(o.d), f = Number(o.f || 0), m = o.m == null ? 0 : Number(o.m), A = Number(o.A || 0);
    if (!(d > 0 && d <= 1)) return err('Tỷ lệ bán được d phải trong khoảng (0, 1].');
    if (f < 0 || m < 0 || f + m >= 1) return err('Phí kênh + biên mục tiêu phải nhỏ hơn 100%.');
    const P = Number(o.P0 != null ? o.P0 / R : o.P); const G = Number(o.G);
    const power = o.kw * T * o.kwh; const labor = o.labor * (o.baseH + o.watch * T);
    const F = power + labor + o.chips + o.water + o.depr;
    const C = G + F / Q + o.pack * Y; const V = (P + C) / Y; const out = Q * Y;
    const sell = Number(o.sell || 0), fee = Number(o.fee || 0);
    return { ok: true, Q, Y, T, P, G, power, labor, F, C, V, out, floor20: ceil5(V / 0.8),
      profitSell: (sell - V) * out, profitPerKg: sell - V, margin: sell ? (sell - V) / sell : 0,
      profitFee: (fee - C) * Q, feeSolo: Math.max(fee, ceil5(C / 0.75)),
      target: (V + A / out) / (d * (1 - f - m)),
      cost: { meat: P * Q, spice: G * Q, labor, power, chips: o.chips, water: o.water, depr: o.depr, pack: o.pack * out } };
  }
  const med = (a) => { const x = [...a].sort((p, q) => p - q); const n = x.length; return n % 2 ? x[(n - 1) / 2] : (x[n / 2 - 1] + x[n / 2]) / 2; };
  const BASE_CALC = PRICE_ROWS.map(r => costCalc({ Q: 35, Y: 1 - r.loss / 100, T: (r.T[0] + r.T[1]) / 2, P: r.P, G: r.G, sell: r.sell, fee: r.fee }));
  /** Biên lãi trung vị (giá bán) và hệ số phí/chi phí chế biến trung vị (gia công) của 18 dòng gốc. */
  const EST_RULE = { margin: med(BASE_CALC.map(c => c.margin)), feeK: med(PRICE_ROWS.map((r, i) => r.fee / BASE_CALC[i].C)) };
  function estPrice(P, loss, T, G, Q = 35) {
    const c = costCalc({ Q, Y: 1 - loss / 100, T: (T[0] + T[1]) / 2, P, G });
    return { sell: ceil5(c.V / (1 - EST_RULE.margin)), fee: ceil5(c.C * EST_RULE.feeK) };
  }
  PRICE_EST.forEach(([pid, name, P, loss, mar, T, G, note]) => { const e = estPrice(P, loss, T, G); PRICE_ROWS.push({ pid, name, P, loss, sell: e.sell, fee: e.fee, mar, T, G, assumed: true, est: true, note }); });
  const priceRow = (pid) => PRICE_ROWS.find(r => r.pid === pid) || null;
  const PRICE_V = 2;
  /** Áp bảng giá 14/12/2026 vào món (một lần). Giá lưu bằng đồng. */
  function applyPrice(st) {
    if ((st.priceV || 0) >= PRICE_V) return false;
    PRICE_NEW.forEach(([id, name, kind]) => { if (!(st.products || []).some(p => p.id === id)) st.products.push({ id, name, kind, unit: 'kg', price: 0, fee: 0, recipeId: kind === 'ca' ? 'r_sm05' : 'r_sm01', note: '' }); });
    const v = st.priceV || 0;
    (st.products || []).forEach(p => { const r = priceRow(p.id); if (!r) return; if (r.est ? !(p.priceTBD || !p.price || p.id === 'm_trau' || v < 1) : v >= 1) return; p.price = r.sell * 1000; p.fee = r.fee * 1000; p.priceTBD = false; p.cost = { P: r.P, loss: r.loss, G: r.G, T: r.T, mar: r.mar }; });
    st.priceV = PRICE_V; return true;
  }
  /* ---------- Menu 4 vị theo bản tổng hợp 27/12/2026 (5.5.0) ----------
     SM01–SM04: nền theo phần cắt (N/X/F/C/B) + phần hương × hệ số hương của nền. Gia vị bột khô.
     SM05, SM06 không có trong bản 27/12: ẩn khỏi Menu (không xoá), đơn cũ vẫn tính được. */
  /* ---------- Phí gia công tại Đồng Kho · BKN-GC-DK-01 (đề xuất thử 28/12/2026) ----------
     Đơn vị: đồng / kg sống sạch trước ướp (cân nhận). null = báo riêng (không điền 0, không mượn giá mã gần nhất).
     Chỉ áp cho dòng "của khách" ở đơn MỚI sau khi admin bấm áp dụng; giá bán thành phẩm và đơn đã lưu giữ nguyên. */
  const FEE_CODE = 'BKN-GC-DK-01';
  const FEE_TABLE = { H01: 40000, H02: 35000, H03: 40000, H04: 40000, H05: 45000, H06: 40000, T01: 40000, T02: 45000, T03: 45000, T04: 45000, T05: 40000, T06: null, T07: 40000,
    D01: 40000, D02: null, D03: 40000, D04: 45000, D05: 45000, G01: 35000, G02: 35000, G03: 35000, G04: 35000, G05: 35000, V01: 35000, V02: 35000, V03: 40000, F01: 35000, F02: 35000, F03: 35000, B01: null, B02: null };
  const FEE_SPECIAL = { H02: 30000 }; // chỉ thử riêng một lô, chủ bếp duyệt trước; không tự chọn
  const FEE_HOURS = { H01: 4.5, H02: 3.5 }; // giờ máy dự trù theo file (đã gồm 30 phút làm nóng)
  /** Giả định của dự toán (sửa được trong máy tính). F/mẻ = điện + công + dăm + vệ sinh + khấu hao; b/kg = gia vị + túi × thu hồi. */
  const GC_DEF = { kW: 2, kwh: 3500, labor: 40000, opH: 4, watch: 0.25, wood: 60000, clean: 30000, depr: 50000, G: 6000, bag: 8000, Y: 0.7, target: 0.25, specialCap: 22500 };
  const cutKey = (cutId) => { const c = cut(cutId); return c ? (c.code || c.id) : cutId; };
  const feeOf = (cutId) => { const k = cutKey(cutId); return Object.prototype.hasOwnProperty.call(FEE_TABLE, k) ? FEE_TABLE[k] : undefined; };
  const feeHours = (cutId) => { const k = cutKey(cutId); if (FEE_HOURS[k]) return FEE_HOURS[k]; const c = cut(cutId); return c && c.time ? Math.ceil((c.time[1] / 60 + 0.5) * 2) / 2 : null; };
  const ceil5k = (x) => Math.ceil(x / 5000 - 1e-9) * 5000;
  /** Một lô gia công cùng quy cách. Q = kg sống sạch thực chạy chung trong lượt; P = phí/kg; runs = số lượt máy (cộng chi phí từng lượt).
      Doanh thu = P×Q · Chi phí = F + b×Q · Số dư = doanh thu − chi phí · Biên = số dư / doanh thu. Tính theo số chưa làm tròn. */
  function gcCalc(o) {
    const d = { ...GC_DEF }; Object.entries(o || {}).forEach(([k, v]) => { if (v !== '' && v != null) d[k] = v; });
    const Q = Number(d.Q), P = Number(d.P), h = Number(d.h), runs = Math.max(1, Math.round(Number(d.runs) || 1));
    const miss = [];
    if (!(Q > 0)) miss.push('khối lượng thực Q'); if (!(P > 0)) miss.push('phí/kg P'); if (!(h > 0)) miss.push('giờ máy');
    ['kW', 'kwh', 'labor', 'opH', 'watch', 'wood', 'clean', 'depr', 'G', 'bag'].forEach(k => { const v = Number(d[k]); if (!(v >= 0) || !isFinite(v)) miss.push(k); });
    if (!(Number(d.Y) > 0 && Number(d.Y) <= 1)) miss.push('tỷ lệ thu hồi');
    if (miss.length) return { ok: false, status: 'block', miss, msg: 'Thiếu hoặc sai: ' + miss.join(', ') + '. Chặn tự chốt.' };
    const power = d.kW * h * d.kwh, labor = d.labor * (Number(d.opH) + d.watch * h);
    const F1 = power + labor + Number(d.wood) + Number(d.clean) + Number(d.depr); const F = F1 * runs;
    const b = Number(d.G) + Number(d.bag) * Number(d.Y);
    const rev = P * Q, cost = F + b * Q, net = rev - cost, margin = rev ? net / rev : 0, T = Number(d.target);
    const beKg = P > b ? F / (P - b) : Infinity; const tKg = P * (1 - T) > b ? F / (P * (1 - T) - b) : Infinity;
    const special = !!(d.code && FEE_SPECIAL[d.code] && P === FEE_SPECIAL[d.code]); const costKg = cost / Q;
    let status = net < 0 ? 'block' : margin < T ? 'review' : 'ok';
    const specialOk = !special || (!!d.approved && costKg <= Number(d.specialCap));
    if (!specialOk && status === 'ok') status = 'review';
    return { ok: true, Q, P, h, runs, power, labor, F1, F, b, rev, cost, net, margin, costKg, beKg, tKg, capKg: P * (1 - T), special, specialOk,
      solo: ceil5k(cost / (1 - T)), slack: net - T * rev, status };
  }
  /** Món đang bán có quy cách trong biểu phí: phí hiện tại → phí đề xuất (xem chênh lệch trước khi áp). */
  function feeDiff() {
    return state.products.filter(p => !p.archived && p.cutId && feeOf(p.cutId) !== undefined)
      .map(p => ({ product: p, cut: cut(p.cutId), code: cutKey(p.cutId), old: p.feeCode === FEE_CODE ? (p.feeOld || 0) : (p.fee || 0), next: feeOf(p.cutId), applied: p.feeCode === FEE_CODE }));
  }
  const feeApplied = () => state.products.some(p => !p.archived && p.feeCode === FEE_CODE);
  const MENU_V = 1;
  const NEW_ING = [
    ['muoibien', 'Muối biển mịn', 15000], ['bottoi', 'Bột tỏi', 180000], ['bothanh', 'Bột hành tím', 250000], ['otbot', 'Ớt bột cay', 150000], ['otvay', 'Ớt vảy cay', 180000],
    ['paprika', 'Paprika ngọt (không hun khói)', 250000], ['botquyt', 'Bột vỏ quýt (lớp vỏ màu)', 400000], ['botgung', 'Bột gừng', 200000], ['botrieng', 'Bột riềng', 250000], ['botsa', 'Bột sả', 300000],
    ['lamacmat', 'Lá mắc mật khô', 600000], ['languyetque', 'Lá nguyệt quế khô (Laurus nobilis)', 400000]
  ];
  const ING_OF = { salt: 'muoibien', sugar: 'thotnot', mam: 'mam', garlic: 'bottoi', shallot: 'bothanh', mackhen: 'macken', doi: 'doi', tieuden: 'tieurung', tieudo: 'tieudo', otbot: 'otbot', otvay: 'otvay', paprika: 'paprika', mat: 'matong', quyt: 'botquyt', gung: 'botgung', rieng: 'botrieng', sa: 'botsa', macmat: 'lamacmat', nguyetque: 'languyetque' };
  const r4 = (x) => Math.round(x * 10000) / 10000;
  /** Dòng g/kg của một vị trên một nền (mức cay 1). */
  function vibeLines(sm, base) {
    if (!SMK) return [];
    const b = SMK.BASES[base]; const v = SMK.VIBES[sm]; const out = [];
    SMK.BASE_ING.forEach(([k]) => { if (b[k] > 0) out.push({ ingredientId: 'i_' + ING_OF[k], perKg: b[k], part: 'nen' }); });
    SMK.AROMA_ING.forEach(([k]) => { if (v.g[k] > 0) out.push({ ingredientId: 'i_' + ING_OF[k], perKg: r4(v.g[k] * b.k), part: 'huong' }); });
    return out;
  }
  /** Món mới sinh từ quy cách 27/12 tạm lấy giá của món gần nhất (admin duyệt lại trong Bảng giá). */
  const NEW_SIB = { H02: 'm_bachi', H06: 'm_heo_changio', D04: 'm_de_dui', G02: 'm_ga_canhdui', G03: 'm_ga_canhdui', B02: 'm_xuong_heo' };
  function applyMenu27(st) {
    if (!SMK || (st.menuV || 0) >= MENU_V) return false;
    st.ingredients = st.ingredients || [];
    NEW_ING.forEach(([k, name, price]) => { if (!st.ingredients.some(i => i.id === 'i_' + k)) st.ingredients.push({ id: 'i_' + k, name, unit: 'g', price, note: 'Giá ước tính 28/12/2026, sửa theo hoá đơn mua thật.' }); });
    SMK.VIBE_KEYS.forEach(code => {
      const rc = (st.recipes || []).find(r => r.id === 'r_' + code.toLowerCase()); if (!rc) return; const v = SMK.VIBES[code];
      const byBase = {}; Object.keys(SMK.BASES).forEach(b => { byBase[b] = vibeLines(code, b); });
      Object.assign(rc, { name: v.name, altName: rc.id === 'r_sm02' && !rc.sourceVerified ? 'Mật Rừng' : '', kind: 'chung', lines: byBase.N, byBase, layers: { dau: v.tryWith ? 'Thử với: ' + v.tryWith : '', giua: v.layer, nen: 'Muối biển, đường thốt nốt, nước mắm, bột tỏi, bột hành tím theo nền phần cắt (N, X, F, C, B).', hau: 'Khói dăm sồi theo trần gam của quy cách.' },
        desc: v.layer + '.', how: v.how, marinate: 'Theo quy cách (31 quy cách, bản 27/12/2026)', version: 'Bản tổng hợp 27/12/2026', specV: 3, hidden: false, src: '27/12/2026',
        steps: '1. Cân nguyên liệu sau sơ chế, thấm ráo. Chọn đúng nền theo quy cách.\n2. Cân phần nền (muối, đường, mắm, tỏi, hành) và phần hương theo bảng.\n3. ' + v.how + '\n4. Xoa theo cách xoa của quy cách, đậy hộp, ướp ngăn mát 0–4°C trong khung giờ.\n5. Hong lạnh trên vỉ tới khi mặt se, gỡ lá cứng trước khi xông.' });
    });
    (st.recipes || []).forEach(r => { if (/^SM0[56]$/.test(r.code) && !r.deleted) { r.hidden = true; r.hiddenNote = 'Không có trong bản tổng hợp 27/12/2026. Ẩn khỏi Menu, đơn cũ vẫn giữ.'; } });
    const visible = (id) => { const r = (st.recipes || []).find(x => x.id === id); return r && !r.deleted && !r.hidden; };
    (st.products || []).forEach(p => {
      if (p.cutId && !CUTS.some(c => c.id === p.cutId)) { p.cutOld = p.cutId; p.cutId = CUT_MAP[p.cutId] || null; }
      if (p.id === 'm_xuong_heo' || p.id === 'm_xuong_bo') p.cutId = 'B01';
      if (p.id === 'm_ca_basa') p.cutId = 'F02';
      if (p.id === 'm_trau') { p.archived = true; p.archivedNote = 'Bản 27/12/2026 không có quy cách trâu.'; }
      const c = p.cutId && cut(p.cutId);
      if (c && (p.kind === 'thit' || p.kind === 'ca') && (!p.recipeId || !visible(p.recipeId) || !c.sm.includes(((st.recipes || []).find(r => r.id === p.recipeId) || {}).code))) p.recipeId = 'r_' + c.sm[0].toLowerCase();
      if (c && p.coreMin && p.id !== 'm_heoden') delete p.coreMin;
    });
    // món cho các quy cách chưa có món (chưa đặt giá)
    CUTS.forEach(c => {
      if ((st.products || []).some(p => p.cutId === c.id && !p.archived)) return;
      const sib = (st.products || []).find(p => p.id === NEW_SIB[c.id] && p.price > 0);
      const name = c.name.replace(/\s+\d[\d,.–-]*\s*(kg|g)\b.*$/, '').replace(/,.*$/, '').trim();
      st.products.push({ id: 'm_' + c.id.toLowerCase(), name, kind: c.group === 'ca' ? 'ca' : 'thit', unit: 'kg', price: sib ? sib.price : 0, fee: sib ? sib.fee : 0, priceTBD: !sib, priceEst: sib ? sib.id : undefined, recipeId: 'r_' + c.sm[0].toLowerCase(), cutId: c.id,
        note: 'Quy cách ' + c.id + ' (bản 27/12/2026). ' + (sib ? 'Giá tạm lấy theo "' + sib.name + '", cần duyệt lại.' : 'Chưa đặt giá.') });
    });
    (st.recipes || []).forEach(r => { if (!/^SM0[1-4]$/.test(r.code)) return; r.meats = (st.products || []).filter(p => !p.archived && p.recipeId === r.id).map(p => p.id); });
    st.menuV = MENU_V; return true;
  }
  const menuRecipes = () => (state.recipes || []).filter(r => !r.deleted && !r.hidden);
  /** Chi phí gia vị theo công thức hiện hành, nghìn đồng / kg nguyên liệu sống. null nếu chưa tính được. */
  function spiceK(pid) { const p = product(pid); if (!p || !p.recipeId) return null; const c = calcRecipe(p.recipeId, 1, 'raw', p); return c && !c.missing ? Math.round(c.cost / 100) / 10 : null; }
  const kindOk = (rc, p) => !rc || !rc.kind || rc.kind === 'chung' || !p || rc.kind === p.kind;
  /** Giờ của một nhóm: ướp tối thiểu + xông tối đa theo hồ sơ phần cắt. null = chờ xác lập. */
  function timingOf(p, rc) {
    const c = p && p.cutId ? cut(p.cutId) : null;
    if (c) return { cut: c, mar: c.mar[0], smoke: c.time ? c.time[1] : null, unknown: !c.time };
    return { cut: null, mar: (rc && rc.marinateMin) || 0, smoke: Number(plan().finishMin), unknown: false };
  }

  /* ---------- Ca làm: mỗi ngày 3 mẻ cố định ---------- */
  const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const dowOf = (d) => new Date(String(d).slice(0, 10) + 'T00:00:00Z').getUTCDay();
  const DEF_SLOTS = [{ key: 's1', name: 'Mẻ sáng', time: '06:00' }, { key: 's2', name: 'Mẻ trưa', time: '11:00' }, { key: 's3', name: 'Mẻ chiều', time: '16:00' }];
  const DEF_PLAN = { capKg: 35, capMin: 30, capMax: 40, capAuto: 1, prepMin: 60, finishMin: 240, coolMin: 120, bufferMin: 30 };
  function plan() {
    const st = state.settings = state.settings || {};
    if (!Array.isArray(st.slots) || st.slots.length !== 3) st.slots = DEF_SLOTS.map(x => ({ ...x }));
    if (st.capV !== 1) { if (!(Number(st.capKg) >= 30)) st.capKg = 35; st.capV = 1; }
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
  /** Giờ xong = bắt đầu + sơ chế + ướp tối thiểu + xông (tối đa theo hồ sơ) + nguội/QC/đóng gói. null khi giờ xông chờ xác lập. */
  const readyAt = (startAt, mar, smoke) => { if (smoke == null) return null; const p = plan(); return addMinutes(startAt, Number(p.prepMin) + (mar || 0) + smoke + Number(p.coolMin)); };
  function timingMax(list) { let mar = 0, smoke = 0, unknown = false; list.forEach(t => { mar = Math.max(mar, t.mar || 0); if (t.smoke == null) unknown = true; else smoke = Math.max(smoke, t.smoke); }); return { mar, smoke: unknown ? null : smoke, unknown }; }
  function batchTiming(b) { return timingMax(breakdown(b).groups.map(g => timingOf(g.product, g.recipe))); }
  function batchMarinate(b) { return batchTiming(b).mar; }
  const batchReady = (b) => { const t = batchTiming(b); return readyAt(b.startAt, t.mar, t.smoke); };
  /* ---------- Sức chứa tủ: tải quy đổi + tự điều chỉnh 30–40 kg ----------
     Hàng cồng kềnh chiếm chỗ hơn khối lượng: gà/vịt nguyên con ×1,3; đùi, chân nguyên khối ×1,2; xương ×0,9. */
  const SPACE_CUT = { G05: 1.3, V03: 1.3, G04: 1.15, T06: 1.2, D02: 1.2, H05: 1.15, B01: 0.9, B02: 0.9, ga_nguyen: 1.3, vit_nguyen: 1.3, ga_bobuom: 1.15, be_chan_nguyen: 1.2, be_dui_da: 1.2, de_chan_nguyen: 1.2, de_dui_da: 1.2, heo_changio: 1.15 };
  const SPACE_PRODUCT = { m_xuong_heo: 0.9, m_xuong_bo: 0.9 };
  const spaceOf = (p) => !p ? 1 : (SPACE_PRODUCT[p.id] || (p.cutId && SPACE_CUT[p.cutId]) || 1);
  const lineLoad = (l, b) => (lineRawKg(l, b) || 0) * spaceOf(product(l.productId));
  function batchLoad(b, exceptOrderId) { return batchLines(b).filter(l => !exceptOrderId || l.orderId !== exceptOrderId).reduce((a, l) => a + lineLoad(l, b), 0); }
  /** Sức chứa dùng để xếp mẻ. Tự điều chỉnh theo mẻ thật: mẻ QC đạt ở tải cao hơn thì nâng (tối đa capMax);
      mẻ bị giữ vì chưa đạt nhiệt tâm thì hạ xuống dưới tải đó (tối thiểu capMin). */
  function capInfo() {
    const p = plan(); const lo = Number(p.capMin) || 30, hi = Math.max(Number(p.capMax) || 40, lo), base = Math.min(Math.max(Number(p.capKg) || 35, lo), hi);
    const r05 = (x) => Math.floor(x * 2) / 2;
    if (!Number(p.capAuto)) return { cap: base, min: lo, max: hi, base, auto: false, why: 'Đặt tay' };
    const since = addDays(today(), -60);
    const rec = (state.batches || []).filter(b => !b.deleted && b.loadKg > 0 && (b.day || '') >= since);
    const ok = rec.filter(b => b.status === 'done' && !b.cookHeld).map(b => b.loadKg);
    const bad = rec.filter(b => b.cookHeld && b.loadKg >= lo * 0.8).map(b => b.loadKg); // mẻ nhẹ chưa đạt nhiệt không phải do tải
    let cap = base, why = 'Mục tiêu ' + base + ' kg';
    const proven = ok.filter(x => x >= base * 0.9);
    if (proven.length >= 2) { const m = Math.max(...proven); if (m + 2.5 > cap) { cap = r05(Math.min(hi, m + 2.5)); why = proven.length + ' mẻ QC đạt ở ~' + num1(m) + ' kg → nâng thử ' + cap + ' kg'; } }
    const lowBad = bad.length ? Math.min(...bad) : null;
    if (lowBad != null && lowBad <= cap) { cap = r05(Math.max(lo, lowBad - 2.5)); why = 'Mẻ ~' + num1(lowBad) + ' kg chưa đạt nhiệt tâm → hạ còn ' + cap + ' kg'; }
    return { cap, min: lo, max: hi, base, auto: true, why, okN: ok.length, badN: bad.length };
  }
  const num1 = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  function batchKg(b, exceptOrderId) { return batchLines(b).filter(l => !exceptOrderId || l.orderId !== exceptOrderId).reduce((a, l) => a + (lineRawKg(l, b) || 0), 0); }
  /**
   * Gợi ý mẻ cho một đơn: mẻ MUỘN NHẤT vẫn xong trước giờ giao (trừ khoảng đệm), sau giờ nhận nguyên liệu khách,
   * còn chỗ (≤ sức chứa). Hết chỗ thì lấy mẻ kịp giờ dù vượt sức chứa; không mẻ nào kịp thì lấy mẻ sớm nhất (báo trễ).
   */
  function suggestSlot(d) {
    const p = plan(); const now = nowLocal();
    const bl = (d.lines || []).filter(l => needsBatch(product(l.productId)));
    if (!bl.length) return null;
    const tNew = timingMax(bl.map(l => timingOf(product(l.productId), lineRecipe(l)))); const mm = tNew.mar;
    const kgNew = bl.reduce((a, l) => a + lineLoad(l), 0); const CAP = capInfo().cap;
    const from = d.receiveAt && bl.some(l => l.owner === 'CUSTOMER') && d.receiveAt > now ? d.receiveAt : now;
    const cands = [];
    for (let i = -1; i < 15; i++) {
      const day = addDays(today(), i);
      slots().forEach(sl => {
        const start = slotStart(day, sl.key); const b = batchAt(day, sl.key);
        if (b && !isOpen(b)) return;
        // mẻ đã tới giờ nhưng chưa bắt đầu sơ chế vẫn nhận thêm trong 90 phút
        if (start < from && !(from === now && b && flowIndex(b) === 0 && start >= addMinutes(now, -90))) return;
        const load = b ? batchLoad(b, d.orderId) : 0;
        const tAll = b ? timingMax([tNew, batchTiming(b)]) : tNew; const ready = readyAt(start, tAll.mar, tAll.smoke);
        const keys = new Set(bl.map(l => l.productId + '|' + ((lineRecipe(l) || {}).id || '')));
        const mates = b ? [...new Set(batchLines(b).filter(x => !x.extra && x.orderId !== d.orderId && keys.has(x.productId + '|' + ((lineRecipe(x, b) || {}).id || ''))).map(x => x.orderId))] : [];
        cands.push({ day, slot: sl.key, label: slotLabel(day, sl.key), startAt: start, readyAt: ready, load, kg: kgNew, batchId: b ? b.id : null, mates, full: load + kgNew > CAP + 1e-9, unknown: ready == null, fits: ready != null && (!d.dueAt || ready <= addMinutes(d.dueAt, -Number(p.bufferMin))) });
      });
    }
    if (!cands.length) return null;
    let pick, why;
    if (tNew.unknown) { pick = cands.find(c => !c.full) || cands[0]; why = 'unknown'; }
    else if (d.dueAt) {
      const fit = cands.filter(c => c.fits); const room = fit.filter(c => !c.full);
      // Tự gom: ưu tiên mẻ kịp giờ đã có khách cùng nguyên liệu + cùng vị (trùng ngày, ca, nguyên liệu, vị)
      const grouped = room.filter(c => c.mates.length);
      if (grouped.length) { pick = grouped[grouped.length - 1]; why = 'ok'; }
      else if (room.length) { pick = room[room.length - 1]; why = 'ok'; } else if (fit.length) { pick = fit.reduce((a, c) => c.load < a.load ? c : a); why = 'full'; } else { pick = cands[0]; why = 'late'; }
    } else { pick = cands.find(c => !c.full) || cands[0]; why = pick.full ? 'full' : 'ok'; }
    return { ...pick, why, marinateMin: mm, unknownTime: tNew.unknown, cands };
  }
  const KIND = { thit: 'Thịt', ca: 'Cá', khac: 'Món kèm' };

  /* ---------- Quy trình làm mẻ (8 bước, xác nhận tuần tự) ---------- */
  /* Phiếu mẻ theo SOP: Nhận → Sơ chế → Cân gia vị → Ướp mát → Làm ráo → Xông/nấu → Đo chín/nghỉ → Làm nguội → QC/đóng gói.
     Mỗi bước ghi giờ thật và người thực hiện. QC là người duyệt độc lập (khác người đo chín và người làm nguội). */
  const FLOW = [
    { key: 'check', title: 'Nhận & chốt mẻ', short: 'Nhận', why: 'Đối chiếu từng khách theo mã: đúng nguyên liệu, đúng vị, đủ kg. Ghi chủ nguyên liệu, nguồn, mã lô, đông/mát.', roster: true,
      checks: ['Thịt, cá còn lạnh 0–4°C, không mùi lạ, bao gói nguyên vẹn', 'Đồ đông: rã trong tủ mát, không rã ngoài nhiệt độ phòng', 'Tách dụng cụ sống và chín; khu cá để riêng'],
      notes: ['Nguyên liệu ấm, có mùi hoặc nhớt: để riêng, không đưa vào mẻ.', 'Heo rừng / heo đen lai chưa phân loại rõ: dùng hồ sơ xác nhận riêng.'] },
    { key: 'prep', title: 'Sơ chế', short: 'Sơ chế', why: 'Tỉa, thấm khô và cân lại. Phần có xương ghi rõ cơ sở cân và giữ cùng cơ sở giữa các lần thử.', input: 'prepKg',
      checks: ['Rửa tay, đeo găng sạch', 'Tỉa màng cứng, mỡ dư; chia khối đều độ dày', 'Lau khô bề mặt. Không rửa gà sống dưới vòi', 'Cá: kiểm và nhổ hết xương, thấm ráo'],
      notes: ['Số kg sau sơ chế là căn cứ cân gia vị.', 'Phần tỉa của khách gia công: gói riêng trả khách nếu đã hẹn.'] },
    { key: 'weigh', title: 'Cân gia vị', short: 'Cân gia vị', why: 'Gram từng gia vị = kg đã sơ chế × g/kg × hệ số vị. Định lượng được chốt theo phiên bản trên mẻ này.', input: 'spices',
      checks: ['Hoà muối, đường, mật ong (nếu có) vào nước mắm; trộn gia vị thơm rồi thêm dầu', 'Nếu cần quét sốt: tách phần sốt sạch TRƯỚC khi phần còn lại chạm thịt sống'],
      notes: ['Gia vị dưới 1 g dùng cân đủ độ chia.', 'Dịch ướp sống không dùng để quét lên đồ chín.'] },
    { key: 'marinate', title: 'Ướp mát 0–4°C', short: 'Ướp mát', why: 'Xoa theo quy cách từng phần cắt, đựng hộp có nắp, ghi giờ, giữ tủ mát 0–4°C.', input: 'marinate',
      checks: ['Xoa đúng quy cách phần cắt (xem hồ sơ bên dưới)', 'Đựng hộp có nắp, dán tên khách + mã vị + giờ ướp', 'Cất tủ mát 0–4°C; trở mặt nhanh nếu cần rồi cất lại'],
      notes: ['Bấm xác nhận ngay khi cất tủ — app ghi giờ bắt đầu ướp và giờ sớm nhất được vào lò theo hồ sơ phần cắt.'] },
    { key: 'dry', title: 'Làm ráo', short: 'Làm ráo', why: 'Làm ráo trong tủ mát để khói bám đều, lớp ngoài không cháy đắng.',
      checks: ['Gạt sả, tỏi, hành bám dày; thấm dịch đọng', 'Làm ráo trong tủ mát (không để ngoài)', 'Gà/vịt: để da ráo trước khi vào lò'], notes: [] },
    { key: 'oven', title: 'Xông / nấu', short: 'Xông / nấu', why: 'Làm nóng trước, đo nhiệt khoang ngang vỉ, xếp một lớp, kiểm soát mỡ nhỏ xuống nguồn nhiệt.', input: 'oven',
      checks: ['Làm nóng lò, đo nhiệt khoang ngang vỉ', 'Xếp một lớp, để hở quanh miếng, kích cỡ tương đồng mỗi lượt', 'Khay hứng mỡ, mỡ không nhỏ thẳng xuống nguồn nhiệt'],
      notes: ['Khi khói đã đủ mà tâm còn thấp: ngừng cấp dăm và nấu tiếp.', 'Bộ đếm giờ chỉ để nhắc đo — chín hay chưa do nhiệt tâm quyết định.'] },
    { key: 'cook', title: 'Đo chín / nghỉ', short: 'Đo chín', why: 'Đo phần dày nhất, tránh chạm xương hoặc túi mỡ. Đủ mọi điểm bắt buộc, đủ thời gian nghỉ mới qua.', input: 'probes',
      checks: ['Đo miếng dày nhất và vị trí nguội nhất trong tải', 'Hết giờ dự kiến mà chưa đạt: nấu tiếp và đo lại'],
      notes: ['Ngưỡng an toàn: heo, bê, bò, dê nguyên miếng 63°C + nghỉ 3 phút · gà, vịt 74°C · cá có vây 63°C.', 'Nhiệt cao hơn trong "mục tiêu kết cấu" chỉ để thử độ mềm, không thay ngưỡng an toàn.'] },
    { key: 'cool', title: 'Làm nguội', short: 'Làm nguội', why: 'Mốc FDA Food Code: 57°C xuống 21°C trong 2 giờ, tiếp tục xuống ≤5°C trong tổng 6 giờ từ mốc 57°C.', input: 'cool',
      checks: ['Chuyển sang khu chín, chia phần / khay nông', 'Ghi nhiệt và thời điểm theo từng mốc bên dưới'],
      notes: ['Thiếu số đo hoặc vượt giới hạn: mẻ bị giữ để QC xử lý.', 'Không hút chân không cá, không tự đặt hạn dùng từ thời gian xông.'] },
    { key: 'pack', title: 'QC / đóng gói', short: 'QC', why: 'QC là người duyệt độc lập trước khi mở xuất: xem lại nhiệt tâm, thời gian nghỉ, log làm nguội rồi mới đóng gói.', input: 'pack',
      checks: ['QC đã xem lại nhiệt tâm từng điểm và thời gian nghỉ', 'QC đã xem log làm nguội', 'Dán nhãn: tên khách, món, mã vị, ngày làm, "Bảo quản lạnh 0–4°C", "có nước mắm (cá)"', 'Cất tủ mát chờ giao'],
      notes: ['Xác nhận bước này là mẻ hoàn thành, các đơn chuyển sang "Xong · chờ giao".'] }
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
  /** Dòng gia vị theo nền: nền N (hoặc công thức không chia nền) dùng rc.lines — bản admin sửa được; nền khác lấy bảng theo nền của file 27/12. */
  function baseLines(rc, base) { return rc.byBase && base && base !== 'N' && rc.byBase[base] && rc.byBase[base].length ? rc.byBase[base] : (rc.lines || []); }
  function calc(productId, kgIn, basis = 'raw') { const p = product(productId); if (!p) return null; return calcRecipe(p.recipeId, kgIn, basis, p); }
  /** level: hệ số vị (1 = 100%, 0,8 = mức thử 80%). Gram cần cân = g/kg × kg đã sơ chế × hệ số vị. */
  function calcRecipe(recipeIdOrObj, kgIn, basis = 'raw', p = null, level = 1, baseCode = null) {
    const rc = typeof recipeIdOrObj === 'object' && recipeIdOrObj ? recipeIdOrObj : live(recipe(recipeIdOrObj));
    if (!rc || !(rc.lines || []).length) return { product: p, recipe: null, missing: true };
    const pc = p && p.cutId ? cut(p.cutId) : null; const base = baseCode || (pc && pc.base) || null;
    const lines = baseLines(rc, base);
    const prep = rc.prep || 1, cook = rc.cook || 1;
    const raw = basis === 'finished' ? kgIn / (prep * cook) : basis === 'prepped' ? kgIn / prep : kgIn;
    const prepped = raw * prep;
    const spices = lines.map(l => { const ing = ingredient(l.ingredientId); return { ingredientId: l.ingredientId, name: ing ? ing.name : '?', unit: ing ? ing.unit : 'g', perKg: l.perKg, need: prepped * l.perKg * level, price: ing ? ing.price : 0 }; }).filter(x => x.perKg > 0);
    const total = spices.reduce((a, x) => a + x.need, 0);
    const cost = spices.reduce((a, x) => a + (x.price ? x.need / 1000 * x.price : 0), 0);
    return { product: p, recipe: rc, base: rc.byBase ? (base && rc.byBase[base] ? base : 'N') : null, raw, prepped, finished: prepped * cook, level, spices, total, cost: Math.round(cost), coreTemp: rc.coreTemp || 63, marinate: rc.marinate, marinateMin: rc.marinateMin || 0 };
  }
  function lineCalc(l) { return calcRecipe(l.recipeId, l.gram / 1000, l.owner === 'CUSTOMER' ? 'raw' : 'finished', product(l.productId)); }
  function ensureFlow(b) {
    if (!b.flow) b.flow = { done: {}, checks: {}, prepKg: {}, core: {}, marinateAt: null };
    const f = b.flow; ['by', 'probe', 'rest', 'level', 'basis', 'thick', 'oven', 'cool'].forEach(k => { if (!f[k] || typeof f[k] !== 'object') f[k] = {}; });
    return f;
  }
  const minsBetween = (a, c) => Math.round((new Date(c) - new Date(a)) / 60000);
  /** Kiểm log làm nguội: 57→21°C ≤ 120 phút; 57→≤5°C ≤ 360 phút. */
  function coolCheck(f) {
    const c = f.cool || {}; const miss = ['t57', 't21', 't5'].filter(k => !validDT(c[k] || ''));
    if (miss.length) return { ok: false, missing: miss };
    const a = minsBetween(c.t57, c.t21), z = minsBetween(c.t57, c.t5);
    if (a < 0 || z < a) return { ok: false, order: true };
    return { ok: a <= 120 && z <= 360, a, z, over: a > 120 ? '57→21°C mất ' + fmtMin(a) + ' (giới hạn 2 giờ)' : z > 360 ? '57→5°C mất ' + fmtMin(z) + ' (giới hạn 6 giờ)' : '' };
  }
  /** Điểm đo chưa đạt / còn thiếu của bước Đo chín. */
  function probeCheck(b) {
    const f = ensureFlow(b); const bd = breakdown(b); const missing = [], low = [], rest = [];
    bd.groups.forEach(g => {
      g.probes.forEach((pt, i) => { const v = f.probe[g.key + '|' + i]; if (v == null || isNaN(v)) missing.push(g.label + ' · ' + pt); else if (v < g.coreTemp) low.push(g.label + ' · ' + pt + ': ' + v + '°C (cần ≥ ' + g.coreTemp + '°C)'); });
      if (g.restMin > 0) { const r = f.rest[g.key]; if (!(r >= g.restMin)) rest.push(g.label + ' (nghỉ ≥ ' + g.restMin + ' phút)'); }
    });
    return { missing, low, rest };
  }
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
      const tm = timingOf(g.product, g.recipe); const c = tm.cut;
      g.cut = c; g.marinateMin = tm.mar; g.smokeMax = tm.smoke; g.timeUnknown = tm.unknown;
      g.coreTemp = Math.max(c ? c.coreMin : (g.recipe.coreTemp || 63), g.product.coreMin || 0);
      g.restMin = c ? c.restMin : (g.product.kind === 'thit' ? 3 : 0);
      g.probes = c ? c.probes : ['Tâm miếng dày nhất'];
      g.cab = c ? c.cab : null; g.time = c ? c.time : null; g.texture = c ? (c.texture || '') : '';
      g.level = (b.flow && b.flow.level && b.flow.level[g.key]) || 1;
      g.base = g.recipe.byBase ? ((c && c.base && g.recipe.byBase[c.base]) ? c.base : 'N') : null;
      g.spices = baseLines(g.recipe, g.base).map(rl => { const ing = ingredient(rl.ingredientId); const need = g.prepped * rl.perKg * g.level; return { ingredientId: rl.ingredientId, name: ing ? ing.name : '(nguyên liệu đã xoá)', unit: ing ? ing.unit : 'g', perKg: rl.perKg, need }; }).filter(s => s.perKg > 0);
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
    const ready = batchReady(b);
    const by = {}; batchLines(b).forEach(l => { const k = l.extra ? '_extra' : l.orderId; (by[k] = by[k] || []).push(l); });
    return Object.entries(by).map(([k, ls]) => {
      const o = k === '_extra' ? null : order(k); const c = o ? customer(o.customerId) : null;
      return { key: k, order: o, customer: c, code: c && c.code ? c.code : '', name: o ? customerName(o) : 'Làm sẵn để bán', orderCode: o ? o.code : '', dueAt: o ? o.dueAt : '', late: !!(o && o.dueAt && ready && ready > o.dueAt),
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
        if (rid) { const rc = live(recipe(rid)); need(rc, 'Mã vị đã chọn cho "' + p.name + '" không còn.'); need(kindOk(rc, p), `Vị ${rc.code || rc.name} dành cho ${rc.kind === 'ca' ? 'cá' : 'thịt'}, không dùng cho "${p.name}".`); line.recipeId = rc.id; }
      }
      if (unit === 'kg') { const g = Math.round(Number(r.gram)); need(g > 0, `Nhập số kg cho "${p.name}".`); line.gram = g; }
      else { const q = Math.round(Number(r.qty)); need(q > 0, `Nhập số lượng cho "${p.name}".`); line.qty = q; }
      if (owner === 'CUSTOMER') need(needsBatch(p), `"${p.name}" không nhận nguyên liệu khách.`);
      const def = owner === 'CUSTOMER' ? p.fee : p.price;
      line.price = r.price != null && r.price !== '' ? Number(r.price) : (def || 0);
      need(line.price >= 0, 'Giá không hợp lệ.');
      if (owner === 'CUSTOMER' && p.feeQuote && !r.keepPrice) need(line.price > 0, `"${p.name}" là mã báo riêng: nhập phí đã báo và khách đồng ý (không để 0).`);
      if (owner === 'CUSTOMER' && p.feeCode) line.feeCode = r.feeCode || (line.price === p.fee ? p.feeCode : 'tay'); else if (r.feeCode) line.feeCode = r.feeCode;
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
        ['capKg', 'capMin', 'capMax', 'capAuto', 'prepMin', 'finishMin', 'coolMin', 'bufferMin'].forEach(k => { if (d[k] !== undefined) { const v = Number(d[k]); need(v >= 0 && v < 10000, 'Giá trị không hợp lệ.'); p[k] = v; } });
        need(p.capKg > 0, 'Sức chứa mỗi mẻ phải lớn hơn 0.');
        need(p.capMin > 0 && p.capMin <= p.capKg && p.capKg <= p.capMax, 'Sức chứa: tối thiểu ≤ mục tiêu ≤ tối đa.');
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
      if (key === 'weigh') return st.checks.length + bd.groups.filter(g => g.recipe).reduce((a, g) => a + g.spices.length, 0);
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
      const STEP = { prepKg: 'prep', basis: 'prep', thick: 'prep', level: 'weigh', oven: 'oven', probe: 'cook', rest: 'cook', cool: 'cool', core: 'cook' };
      need(STEP[field], 'Trường không hợp lệ.');
      const cur = FLOW[flowIndex(b)]; need(cur && cur.key === STEP[field], 'Chỉ nhập được ở bước đang làm.');
      const TEXT = ['basis', 'cool'];
      if (field === 'level') need(value === '' || (Number(value) >= 0.5 && Number(value) <= 1.5), 'Hệ số vị từ 50% đến 150%.');
      if (field === 'cool' && value) need(validDT(value), 'Thời điểm không hợp lệ.');
      if (value === '' || value == null) delete f[field][productId]; else f[field][productId] = TEXT.includes(field) ? String(value) : Number(value);
      save(); return b;
    },
    /** Xác nhận bước. Đo chín có điểm dưới ngưỡng → mẻ bị GIỮ (ghi lại, không qua bước). */
    confirmStep(id, key, opts = {}) {
      try { return Actions._confirmStep(id, key, opts); } catch (e) {
        if (/^GIỮ MẺ/.test(e.message)) { tx(() => { const b = batch(id); b.cookHeld = true; b.hold = { type: 'cook', reason: e.message.replace(/^GIỮ MẺ — /, ''), at: nowLocal() }; b.history.push({ at: nowLocal(), text: 'Giữ mẻ: ' + b.hold.reason }); }); }
        throw e;
      }
    },
    /** QC không duyệt: huỷ mẻ, các món trở về "chờ xếp mẻ" để làm lại. */
    qcReject(id, by, note) {
      return tx(() => { const b = batch(id); need(b && !b.deleted, 'Không tìm thấy mẻ.'); need(String(by || '').trim(), 'Nhập tên QC.');
        b.qc = { decision: 'reject', by: String(by).trim(), note: String(note || ''), at: nowLocal() }; b.status = 'cancelled';
        liveOrders().forEach(o => o.lines.forEach(l => { if (l.batchId === b.id) l.batchId = null; }));
        b.history.push({ at: nowLocal(), text: 'QC không duyệt xuất (' + b.qc.by + '): ' + (note || b.hold && b.hold.reason || '') }); return b; });
    },
    _confirmStep(id, key, opts = {}) {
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
        if (key === 'check') b.loadKg = Math.round(batchLoad(b) * 100) / 100;
        if (key === 'check') b.roster = batchRoster(b).map(r => ({ key: r.key, code: r.code, name: r.name, orderCode: r.orderCode, items: r.items.map(it => ({ productId: it.product && it.product.id, recipeId: it.recipe && it.recipe.id, kg: it.kg, owner: it.owner })) }));
        if (key === 'prep') bd.groups.forEach(g => need(f.prepKg[g.key] > 0, 'Nhập kg sau sơ chế cho ' + g.label + '.'));
        if (key === 'weigh') need(!bd.missing.length, 'Chưa có công thức cho: ' + bd.missing.map(p => p.name).join(', ') + '. Tạo công thức trước khi cân gia vị.');
        if (key === 'oven') need(f.oven.cab > 0, 'Nhập nhiệt khoang đo ngang vỉ.');
        if (key === 'oven' && f.marinateAt && !opts.force) {
          const early = bd.groups.filter(g => g.recipe && g.marinateMin && minutesSince(f.marinateAt) < g.marinateMin);
          need(!early.length, 'EARLY:' + early.map(g => g.label + ' (cần ' + fmtMin(g.marinateMin) + ', mới ' + fmtMin(minutesSince(f.marinateAt)) + ')').join(', '));
        }
        if (key === 'prep') bd.groups.forEach(g => { if (g.cut && g.cut.bone) need(f.basis[g.key], 'Chọn cơ sở cân (còn xương / đã rút xương) cho ' + g.label + '.'); });
        if (key === 'cook') { const pc = probeCheck(b); need(!pc.missing.length, 'Thiếu điểm đo bắt buộc: ' + pc.missing.join('; ') + '.'); need(!pc.low.length, 'GIỮ MẺ — chưa đạt nhiệt tâm: ' + pc.low.join('; ') + '. Nấu tiếp và đo lại.'); need(!pc.rest.length, 'Chưa đủ thời gian nghỉ: ' + pc.rest.join('; ') + '.'); }
        if (key === 'cool') { const cc = coolCheck(f); need(!cc.missing, 'Ghi đủ 3 mốc làm nguội: 57°C, 21°C và ≤5°C.'); need(!cc.order, 'Các mốc làm nguội phải theo thứ tự thời gian.'); }
        if (key === 'pack') {
          b.qc = { decision: 'release', by: String(opts.by || '').trim(), at: nowLocal() };
          need(!b.hold, 'Mẻ đang bị giữ: ' + (b.hold && b.hold.reason) + ' QC không duyệt xuất được.');
          const qc = String(opts.by || '').trim().toLowerCase(); const doers = ['cook', 'cool'].map(k => f.by[k] && String(f.by[k].name).trim().toLowerCase()).filter(Boolean);
          need(!doers.includes(qc), 'QC phải là người duyệt độc lập — khác người đo chín và người làm nguội.');
        }
        if (key === 'prep') { b.recipeSnap = {}; bd.groups.forEach(g => { if (g.recipe) b.recipeSnap[g.recipe.id] = JSON.parse(JSON.stringify({ ...g.recipe, snapAt: nowLocal() })); }); }
        need(String(opts.by || '').trim(), 'Nhập tên người thực hiện bước này.');
        f.by[key] = { name: String(opts.by).trim().slice(0, 40), at: nowLocal() };
        f.done[key] = nowLocal();
        if (key === 'marinate') f.marinateAt = nowLocal();
        if (key === 'oven') f.oven.inAt = nowLocal();
        if (key === 'cook' && b.hold && b.hold.type === 'cook') delete b.hold;
        if (key === 'cool') { const cc = coolCheck(f); if (!cc.ok) { b.hold = { type: 'cool', reason: 'Làm nguội vượt giới hạn — ' + cc.over + '.', at: nowLocal() }; b.history.push({ at: nowLocal(), text: 'Giữ mẻ: ' + b.hold.reason }); } }
        b.history.push({ at: nowLocal(), text: 'Xong bước ' + (idx + 1) + ': ' + st.title + ' · ' + f.by[key].name + (opts.force ? ' (chưa đủ giờ ướp)' : '') });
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
        need(['thit', 'ca', 'chung'].includes(d.kind || 'thit'), 'Chọn công thức cho thịt, cá hay dùng chung.');
        const layers = { dau: String((d.layers || {}).dau || ''), giua: String((d.layers || {}).giua || ''), nen: String((d.layers || {}).nen || ''), hau: String((d.layers || {}).hau || '') };
        const fields = { code, name, altName: String(d.altName || '').trim(), kind: d.kind || 'thit', meatHint: String(d.meatHint || ''), desc: String(d.desc || ''), layers, status: d.status === 'duyet' ? 'duyet' : 'thu', sourceVerified: !!d.sourceVerified, group: d.group || 'nen', prep, cook, lines, marinate: String(d.marinate || ''), marinateMin, coreTemp, steps: String(d.steps || ''), note: String(d.note || '') };
        if (d.photo !== undefined) fields.photo = d.photo;
        if (Array.isArray(d.meats)) { d.meats.forEach(pid => { const p = product(pid); need(p && (fields.kind === 'chung' || p.kind === fields.kind), `"${p ? p.name : pid}" không cùng loại ${fields.kind === 'ca' ? 'cá' : 'thịt'}.`); }); fields.meats = d.meats.slice(); }
        let rc;
        if (d.id) { rc = recipe(d.id); need(rc && !rc.deleted, 'Không tìm thấy công thức.'); Object.assign(rc, fields); if (rc.byBase) rc.byBase.N = lines.map(l => ({ ...l })); rc.updatedAt = nowLocal(); }
        else { rc = { id: uid('r'), ...fields, createdAt: nowLocal() }; state.recipes.push(rc); }
        if (Array.isArray(d.meats)) {
          state.products.forEach(p => { if (d.meats.includes(p.id) && !live(recipe(p.recipeId))) p.recipeId = rc.id; if (!d.meats.includes(p.id) && p.recipeId === rc.id) { const alt = state.recipes.find(r => !r.deleted && r.id !== rc.id && (r.meats || []).includes(p.id)); p.recipeId = alt ? alt.id : null; } });
          liveOrders().filter(o => !o.cancelled && !o.deliveredAt).forEach(o => o.lines.forEach(l => { const bb = l.batchId ? batch(l.batchId) : null; if (d.meats.includes(l.productId) && !lineRecipe(l) && (!bb || !locked(bb))) l.recipeId = rc.id; }));
          liveBatches().filter(bb => !locked(bb) && bb.status !== 'done').forEach(bb => (bb.extras || []).forEach(x => { if (d.meats.includes(x.productId) && !lineRecipe(x)) x.recipeId = rc.id; }));
        } else if (Array.isArray(d.productIds)) {
          state.products.forEach(p => { if (d.productIds.includes(p.id)) { need(kindOk(rc, p), `"${p.name}" là ${KIND[p.kind]}, không đặt vị ${rc.kind === 'ca' ? 'cá' : 'thịt'} làm mặc định.`); p.recipeId = rc.id; } else if (p.recipeId === rc.id) p.recipeId = null; });
          // Dòng đơn / làm thêm đang mở của các món này mà chưa có vị → gán vị mới
          const open = (bid) => { const bb = bid ? batch(bid) : null; return !bb || bb.deleted || bb.status === 'cancelled' || !locked(bb); };
          liveOrders().filter(o => !o.cancelled && !o.deliveredAt).forEach(o => o.lines.forEach(l => { if (d.productIds.includes(l.productId) && !lineRecipe(l) && open(l.batchId)) l.recipeId = rc.id; }));
          liveBatches().filter(bb => !locked(bb) && bb.status !== 'done').forEach(bb => (bb.extras || []).forEach(x => { if (d.productIds.includes(x.productId) && !lineRecipe(x)) x.recipeId = rc.id; }));
        }
        return rc;
      });
    },
    /** Áp biểu phí BKN-GC-DK-01 cho đơn MỚI: chỉ đổi phí mặc định của món (dòng "của khách"). Đơn đã lưu giữ giá từng dòng. Chỉ admin, ghi người duyệt. */
    applyFeeTable(by) {
      return tx(() => {
        need(Data.role !== 'staff', 'Chỉ admin được áp biểu phí gia công.'); const who = String(by || '').trim(); need(who, 'Nhập tên người duyệt biểu phí.');
        let n = 0; feeDiff().forEach(r => { const p = r.product; if (p.feeCode === FEE_CODE) return; p.feeOld = p.fee || 0; p.fee = r.next === null ? 0 : r.next; p.feeQuote = r.next === null; p.feeCode = FEE_CODE; p.feeBy = who; p.feeAt = nowLocal(); n++; });
        return n;
      });
    },
    /** Quay về phí gia công trước khi áp biểu phí (chỉ ảnh hưởng đơn mới). */
    revertFeeTable() {
      return tx(() => { need(Data.role !== 'staff', 'Chỉ admin được đổi biểu phí.'); let n = 0; state.products.forEach(p => { if (p.feeCode !== FEE_CODE) return; p.fee = p.feeOld || 0; ['feeOld', 'feeQuote', 'feeCode', 'feeBy', 'feeAt'].forEach(k => delete p[k]); n++; }); return n; });
    },
    /** Ẩn / hiện vị trên Menu (không xoá: đơn cũ, mẻ cũ vẫn tính được). Chỉ admin. */
    hideRecipe(id, hidden = true) {
      return tx(() => { need(Data.role !== 'staff', 'Chỉ admin được ẩn / hiện vị trên Menu.'); const rc = recipe(id); need(rc && !rc.deleted, 'Không tìm thấy công thức.'); rc.hidden = !!hidden; rc.updatedAt = nowLocal(); return rc; });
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
        if (fields.recipeId) { const rc = live(recipe(fields.recipeId)); need(rc, 'Công thức không còn.'); need(kindOk(rc, fields), 'Vị mặc định phải cùng loại (thịt/cá) với món.'); }
        if (d.id) { const p = product(d.id); need(p, 'Không tìm thấy món.'); Object.assign(p, fields); if (price > 0) p.priceTBD = false; return p; }
        const p = { id: uid('m'), ...fields, archived: false }; state.products.push(p); return p;
      });
    },
    /** Áp giá bán (đồng/kg TP) và phí gia công (đồng/kg NL) từ bảng giá. Chỉ admin. */
    setPrice(id, price, fee) {
      need(Data.role !== 'staff', 'Chỉ admin được đổi giá.');
      return tx(() => { const p = product(id); need(p && !p.archived, 'Không tìm thấy món.'); price = Math.round(Number(price)); fee = Math.round(Number(fee)); need(price > 0 && fee >= 0, 'Giá phải lớn hơn 0.'); p.price = price; p.fee = fee; p.priceTBD = false; return p; });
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
    tick(b2.id, 'check'); Actions.confirmStep(b2.id, 'check', { by: 'Chị Hai' });
    tick(b2.id, 'prep'); breakdown(batch(b2.id)).groups.forEach(g => Actions.setStepValue(b2.id, 'prepKg', g.key, +(g.prepEst - 0.03).toFixed(2))); Actions.confirmStep(b2.id, 'prep', { by: 'Chị Hai' });
    Actions.setCheck(b2.id, 'weigh', 0, true); Actions.setCheck(b2.id, 'weigh', 1, true);
    void o3; void o4; void B;
    return state;
  }

  const Data = {
    VERSION, KEY, KIND, ORDER_TONE, FLOW, migrate, calc, calcRecipe, lineCalc, lineRecipe, rDisplay, rLabel, flowIndex, locked, minutesSince, fmtMin, addMinutes, get state() { return state; }, load, save, onChange: (f) => listeners.push(f), setClock: (c) => { clock = c; },
    nowLocal, today, addDays, dayOf, timeOf, validDT, parseNum, parseMoney, r2,
    product, recipe, ingredient, customer, order, batch, liveOrders, liveBatches, needsBatch, recipeOf, customerName,
    lineRawKg, lineFinishedKg, lineMoney, orderSum, orderStatus, batchLines, breakdown, missingRecipes, unassignedLines, events,
    batchRoster, EST_RULE, estPrice, capInfo, batchLoad, spaceOf, SPEC, PRICE_ROWS, COST_DEF, costCalc, priceRow, ceil5, CUTS, CUT_GROUPS, cut, timingOf, batchTiming, probeCheck, coolCheck, kindOk, FEE_CODE, FEE_TABLE, FEE_SPECIAL, GC_DEF, feeOf, feeHours, gcCalc, feeDiff, feeApplied, ceil5k, calcLevel: (rid, kg, basis, level, base) => calcRecipe(rid, kg, basis, null, level, base), menuRecipes, spiceK, vibeLines, CUT_MAP, LEGACY_CUTS,
    DOW, dowOf, plan, slots, slotDef, slotStart, slotLabel, batchAt, isOpen, readyAt, batchReady, batchKg, batchMarinate, suggestSlot, orderBatches, lastOrderOf, resolveCustomerPreview: (name, phone) => { const live = state.customers.filter(c => !c.deleted); const ph = digits(phone); return (ph.length >= 9 && live.find(x => x.phone && digits(x.phone).slice(-9) === ph.slice(-9))) || (name && live.find(x => normName(x.name) === normName(name))) || null; },
    role: null
  };
  root.Data = Data; root.Actions = Actions;
  if (typeof module !== 'undefined' && module.exports) module.exports = { Data, Actions };
})(typeof window !== 'undefined' ? window : globalThis);
