// Kiểm thử đầu-cuối Khói Bếp Nhà. Chạy máy chủ tĩnh cổng 8766 rồi: node tests/e2e.test.js
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8766/index.html';
const R = []; let fails = 0; const errors = [];
const ok = (n, c, i = '') => { if (!c) fails++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); };

/* Máy chủ Supabase giả (giống hàm kb_login / kb_pull / kb_push thật) để thử đồng bộ nhiều máy */
const SRV = { items: new Map(), tick: 0, calls: 0 };
const ADMIN_PIN = process.env.KB_ADMIN_PIN || '1111'; const STAFF_PIN = process.env.KB_STAFF_PIN || '2222';
const PINS = { [ADMIN_PIN]: 'admin', [STAFF_PIN]: 'staff' };
async function mockSupabase(ctx) {
  await ctx.route('https://wcpqfcqceewybftiedcb.supabase.co/**', async (r) => {
    SRV.calls++; const fn = r.request().url().split('/rpc/')[1];
    if (SRV.down || (SRV.downData && fn !== 'kb_login')) return r.abort('internetdisconnected'); const body = JSON.parse(r.request().postData() || '{}');
    const role = PINS[body.p_pin] || null; const now = () => new Date(Date.now() + (++SRV.tick)).toISOString();
    if (fn === 'kb_login') return r.fulfill({ json: role });
    if (!role) return r.fulfill({ status: 401, json: { code: '28000', message: 'Mã PIN không đúng.' } });
    if (fn === 'kb_pull') { const t = now(); const items = [...SRV.items.values()].filter(x => !body.p_since || x.at > body.p_since); return r.fulfill({ json: { now: t, role, items } }); }
    if (fn === 'kb_push') { let n = 0; for (const it of body.p_items) { if (role === 'staff' && it.kind === 'meta' && it.id === 'settings') continue; SRV.items.set(it.kind + '|' + it.id, { kind: it.kind, id: it.id, data: it.deleted ? null : it.data, deleted: !!it.deleted, at: now() }); n++; } return r.fulfill({ json: { now: now(), saved: n, role } }); }
    return r.fulfill({ status: 404, json: {} });
  });
}
async function open(b, w, h, mobile, pin = ADMIN_PIN) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route('**/*', r => r.request().url().startsWith('http://localhost') ? r.continue() : r.abort());
  await mockSupabase(ctx);
  await ctx.clock.setFixedTime(new Date('2026-12-07T08:00:00+07:00'));
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errors.push('console: ' + m.text()); });
  await p.addInitScript(() => { window.__rf = []; const t = setInterval(() => { if (window.App && App.render && !App.__w) { App.__w = 1; const r = App.render; App.render = function () { window.__rf.push((location.hash) + ' ' + (new Error().stack.split('\n').slice(2, 5).map(x => x.trim().replace(/http:\/\/localhost:8766\//, '')).join(' < '))); if (window.__rf.length > 30) window.__rf.shift(); return r.apply(this, arguments); }; clearInterval(t); } }, 5); });
  await p.goto(BASE); await p.waitForSelector('h1');
  if (pin) { for (const k of pin) await p.click(`[data-pin="${k}"]`); await p.waitForSelector('.phero'); }
  return p;
}
const noSheet = async (p) => { for (let i = 0; i < 3 && await p.$('.sheet'); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); if (await p.$('.dlg [data-ok]')) await p.click('.dlg [data-ok]'); } };
const go = async (p, r) => { try { const a = await p.evaluate(() => (window.Sync && Sync.state.applied || []).splice(0)); if (a.length) (SRV.applied = SRV.applied || []).push(r + ':' + a.join(',')); } catch (e) { /* bỏ qua */ } await p.evaluate(() => { App.dirty = false; }); await p.goto(BASE + '#/' + r); await p.waitForSelector('main h1'); await p.waitForTimeout(200); };
const ev = (p, fn, a) => p.evaluate(fn, a);
const toast = (p) => p.evaluate(() => { const t = [...document.querySelectorAll('.toast')]; return t.length ? t[t.length - 1].textContent : ''; });
const clearToasts = (p) => p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
const yes = async (p) => { await p.waitForSelector('.dlg'); await p.click('.dlg [data-ok]'); await p.waitForTimeout(120); };

(async () => {
  const b = await chromium.launch();
  const p = await open(b, 1440, 900, false, ''); globalThis.__P = p;

  /* 1. Khoá PIN: kiểm trên máy chủ */
  ok('Mở app → màn nhập mã PIN, chưa thấy dữ liệu', !!(await p.$('.lock')) && !(await p.$('main')));
  for (const k of '9999') await p.click(`[data-pin="${k}"]`); await p.waitForFunction(() => /không đúng/.test(document.querySelector('.lock-msg').textContent));
  ok('Sai mã → báo lỗi, vẫn khoá', (await p.textContent('.lock-msg')).includes('không đúng') && !(await p.$('main')));
  for (const k of STAFF_PIN) await p.click(`[data-pin="${k}"]`); await p.waitForSelector('.phero');
  ok('Mã nhân viên → vào với quyền nhân viên', (await ev(p, () => Data.role)) === 'staff' && (await p.textContent('.side .foot')).includes('Nhân viên'));
  await go(p, 'kitchen'); await p.click('[data-act="kTab"][data-k="data"]'); await p.waitForTimeout(80);
  ok('Nhân viên không vào được mục Dữ liệu', (await p.textContent('main')).includes('chỉ dành cho admin') && !(await p.$('[data-act="dReset"]')));
  await go(p, 'batches'); ok('Nhân viên không thấy nút đổi giờ các mẻ', !(await p.$('[data-act="bPlan"]')));
  await p.click('.side [data-act="logout"]'); await p.waitForSelector('.lock');
  ok('Khoá máy → về màn PIN', (await ev(p, () => Data.role)) === null);
  await p.keyboard.type(ADMIN_PIN); await p.waitForSelector('.phero');
  ok('Gõ phím mã admin → vào quyền admin, nhớ trên máy', (await ev(p, () => Data.role)) === 'admin' && (await ev(p, () => JSON.parse(localStorage.getItem('khoibep-auth')).role)) === 'admin');
  ok('Mã PIN không nằm trong mã nguồn app', !/ROLES|['"]\d{4}['"]\s*\]?\s*:\s*['"](admin|staff)/.test(await p.evaluate(async () => (await Promise.all(['js/auth.js', 'js/app.js', 'js/data.js', 'js/sync.js', 'js/config.js'].map(u => fetch(u).then(r => r.text())))).join(''))));
  await p.reload(); await p.waitForSelector('h1');
  ok('Tải lại trang không phải nhập lại mã', !(await p.$('.lock')) && (await p.textContent('h1')).startsWith('Chào'));
  ok('Không có in hoá đơn / bill ở đâu', !(await p.evaluate(() => /hoá đơn|In bill|print/i.test(document.body.innerText))));
  ok('Hôm nay: không báo thiếu công thức (mọi đơn đều có vị SM)', !(await p.textContent('main')).includes('chưa chọn vị / chưa có công thức'));
  ok('Hôm nay: hero ảnh + nút Lên đơn mới + 4 lối tắt', !!(await p.$('.phero .btn.cta')) && (await p.$$('.qa .qa-b')).length === 4);
  ok('Hôm nay: dải menu đủ 4 vị (file 27/12) có ảnh', (await p.$$('.hscroll .dcard')).length === 4 && /Menu 4 vị/.test(await p.textContent('main')));
  ok('Ảnh 4 vị tải được', await ev(p, async () => { const im = [...document.querySelectorAll('.hscroll img')]; await Promise.all(im.map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))); return im.length === 4 && im.every(i => i.naturalWidth > 0); }));

  /* 2. Lên đơn: khách mới, thịt của mình + cá của khách, ghi giờ */
  await go(p, 'order-new');
  await p.fill('#fName', 'Hạ'); await p.waitForTimeout(40);
  ok('Gõ tên → gợi ý khách có sẵn (Chị Hạnh)', (await p.textContent('[data-custres]')).includes('Chị Hạnh'));
  await p.click('[data-act="fCustPick"][data-id="c_hanh"]');
  ok('Chọn khách → hiện lần đặt trước + nút đặt lại', !!(await p.$('[data-act="fRepeat"]')) && (await p.textContent('[data-cust]')).includes('Lần trước'));
  await p.click('[data-act="fCustClear"]');
  await p.fill('#fName', 'Chú Bảy'); await p.fill('#fPhone', '0909888777'); await p.waitForTimeout(40);
  ok('Tên chưa có → báo khách mới sẽ tự lưu danh bạ', (await p.textContent('[data-custres]')).includes('Khách mới'));
  ok('Form chọn vị bằng 4 thẻ ảnh, không còn SM05/SM06 và công thức nền', (await p.$$('.pickgrid [data-act="fAddRec"].dplus')).length === 4 && !(await p.$('.pickgrid [data-id="r_sm05"]')));
  await p.click('.dplus[data-act="fAddRec"][data-id="r_sm02"]');
  ok('Chọn SM02 → dòng ba chỉ heo, chọn được nạc vai có mỡ', (await p.inputValue('#fM0')) === 'm_bachi' && (await p.$$('#fM0 option[value="m_vaimo"]')).length === 1);
  await p.selectOption('#fM0', 'm_vaimo'); await p.waitForTimeout(50);
  ok('Đổi nguyên liệu → giá đổi theo bảng giá (325.000)', (await p.inputValue('#fPr0')) === '325.000');
  // giữ nạc vai có mỡ (H03, ướp 10–16 giờ): ba chỉ H01 theo file 27/12 cần ướp 22–30 giờ, không kịp giao mai
  await p.fill('#fKg0', '1,5'); await p.waitForTimeout(50);
  ok('Nhập kg → tự rã nguyên liệu ngay dưới món theo nền N (mắm 11,8 · mật ong)', (await p.textContent('[data-lbd="0"]')).includes('Nước mắm') && (await p.textContent('[data-lbd="0"]')).includes('11,8') && (await p.textContent('[data-lbd="0"]')).includes('Mật ong'));
  ok('Dòng của mình: hiện cần ~2,08 kg sống', (await p.textContent('[data-hint="0"]')).includes('2,08'), await p.textContent('[data-hint="0"]'));
  await p.click('.dplus[data-act="fAddRec"][data-id="r_sm04"]');
  ok('SM04 chỉ một nguyên liệu → hiện cố định cá lóc', (await p.textContent('#fM1')).includes('Cá lóc'));
  await p.click('[data-act="fOwner"][data-i="1"][data-v="CUSTOMER"]');
  ok('Chọn "Của khách" đổi sang phí gia công 70.000/kg NL', (await p.inputValue('#fPr1')) === '70.000');
  ok('Hiện ô ngày nhận nguyên liệu khách', await p.isVisible('#fRecD'));
  await p.fill('#fKg1', '2'); await p.fill('#fLn1', 'Cá nhà nuôi, đã đánh vảy');
  await p.click('.dplus[data-act="fAddRec"][data-id="r_sm03"]'); await p.fill('#fKg2', '1'); await p.waitForTimeout(60);
  ok('Thêm SM03 → rã ra tiêu đỏ', (await p.textContent('[data-lbd="2"]')).includes('Tiêu đỏ'));
  await p.click('[data-act="fRm"][data-i="2"]'); await p.waitForTimeout(50);
  ok('Gỡ dòng SM03', !(await p.$('#fKg2')));
  await p.click('[data-act="fAdd"][data-id="m_goden"]');
  await p.click('[data-act="fQuickDay"][data-d="1"]'); await p.click('[data-act="fQuickTime"][data-t="16:00"]');
  await p.fill('#fRecD', await ev(p, () => Data.today())); await p.fill('#fRecT', '09:00');
  await p.fill('#fNote', 'Gọi trước 30 phút');
  await p.fill('#fDep', '200000'); await p.waitForTimeout(50);
  await p.waitForTimeout(60);
  ok('Tự đề xuất mẻ chiều nay (muộn nhất còn kịp giao mai 16:00)', (await p.inputValue('#fSlot')) === 'auto' && (await p.textContent('[data-slotinfo]')).includes('Mẻ chiều · T2 07/12') && (await p.textContent('[data-slotinfo]')).includes('Kịp giờ giao'), await p.textContent('[data-slotinfo]'));
  ok('Danh sách mẻ có lựa chọn "Để chờ" và các ca khác', (await p.$$('#fSlot option')).length >= 5);
  ok('Tổng = 487.500 + 140.000 + 120.000 = 747.500', (await p.textContent('[data-ftotal]')).includes('747.500'), await p.textContent('[data-ftotal]'));
  // thử rời trang khi chưa lưu
  await p.click('.side a[href="#/batches"]');
  ok('Rời form chưa lưu thì hỏi lại', !!(await p.$('.dlg')));
  await p.click('.dlg [data-c]'); await p.waitForTimeout(80);
  await p.fill('#fKg0', '1.234,5'); await p.click('[data-act="fSave"]'); await p.waitForTimeout(100);
  ok('Số kg mơ hồ bị báo cạnh ô', !!(await p.$('#fKg0.err')) && /chưa rõ/.test(await p.textContent('main')));
  await p.fill('#fKg0', '1,5');
  await p.click('[data-act="fSave"]'); await p.waitForSelector('h1:has-text("Chú Bảy")');
  const o1 = await ev(p, () => Data.state.orders[0]);
  ok('Lưu đơn: khách mới vào danh sách khách quen', !!o1.customerId && (await ev(p, (id) => !!Data.customer(id), o1.customerId)));
  ok('Đơn lưu giờ giao và giờ nhận', o1.dueAt.endsWith('T16:00') && o1.receiveAt.endsWith('T09:00'), o1.dueAt + ' ' + o1.receiveAt);
  ok('Đơn có cọc 200.000, còn 547.500', (await ev(p, (id) => Data.orderSum(Data.order(id)).due, o1.id)) === 547500);
  ok('Đơn lưu đúng mã vị từng dòng', o1.lines[0].recipeId === 'r_sm02' && o1.lines[1].recipeId === 'r_sm04');
  ok('Lưu đơn → tự xếp vào Mẻ chiều hôm nay, trạng thái Đã lên lịch', (await ev(p, (id) => { const o = Data.order(id); const b = Data.batch(o.lines[0].batchId); return Data.orderStatus(o) === 'Đã lên lịch' && b.slot === 's3' && b.day === Data.today() && o.lines[1].batchId === b.id; }, o1.id)));
  ok('Trang đơn hiện mẻ + giờ xong', (await p.textContent('main')).includes('Mẻ chiều · T2 07/12') && (await p.textContent('main')).includes('xong ~' + (await ev(p, (id) => App.hmDay(Data.batchReady(Data.batch(Data.order(id).lines[0].batchId))), o1.id))));

  /* 3. Sửa đơn */
  await p.click(`[data-go="#/order-edit/${o1.id}"]`); await p.waitForSelector('#fKg0');
  await p.fill('#fKg0', '2'); await p.click('[data-act="fSave"]'); await p.waitForSelector('h1:has-text("Chú Bảy")');
  ok('Sửa đơn lưu kg mới 2 kg, giữ nguyên mẻ', (await ev(p, (id) => Data.order(id).lines[0].gram === 2000 && Data.batch(Data.order(id).lines[0].batchId).slot === 's3', o1.id)));

  /* 4. Lên mẻ từ đơn, rã nguyên liệu */
  const oldB = await ev(p, (id) => Data.order(id).lines[0].batchId, o1.id);
  await p.selectOption('#oMove', await ev(p, () => Data.today() + '|s2')); await p.waitForTimeout(120);
  ok('Chuyển cả đơn sang Mẻ trưa; mẻ chiều tự mở mà trống thì tự dọn', (await ev(p, ([id, ob]) => Data.batch(Data.order(id).lines[0].batchId).slot === 's2' && Data.batch(ob).deleted, [o1.id, oldB])));
  const bid = await ev(p, (id) => Data.order(id).lines[0].batchId, o1.id);
  await go(p, 'batch/' + bid); await p.waitForSelector('h1:has-text("Mẻ trưa")');
  const bd = await ev(p, (id) => { const x = Data.breakdown(Data.batch(id)); return { groups: x.groups.length, ings: x.ingredients.length, mam: x.ingredients.find(i => i.ingredientId === 'i_mam').need, raw: x.totalRaw }; }, bid);
  const expMam = await ev(p, () => Data.calc('m_vaimo', 2, 'finished').spices.find(s => s.ingredientId === 'i_mam').need + Data.calc('m_caloc', 2, 'raw').spices.find(s => s.ingredientId === 'i_mam').need);
  ok('Mẻ có 2 món, rã đủ nguyên liệu', bd.groups === 2 && bd.ings >= 10, JSON.stringify(bd));
  ok('Nước mắm = nạc vai nền N (của mình) + cá nền F (của khách) đúng công thức', Math.abs(bd.mam - expMam) < 1e-6, bd.mam + ' vs ' + expMam);
  ok('Trang mẻ hiện bảng rã nguyên liệu', (await p.textContent('main')).includes('Rã nguyên liệu cả mẻ') && (await p.textContent('main')).includes(expMam.toLocaleString('vi-VN', { maximumFractionDigits: 1 })));
  await p.click('[data-act="bvMode"][data-v="dish"]'); await p.waitForTimeout(80);
  ok('Xem theo món: hiện từng công thức', (await p.textContent('main')).includes('“Mật Rừng” ·') && (await p.textContent('main')).includes('“Mắc Mật Hương Núi” ·'));
  await p.click('[data-act="bvMode"][data-v="total"]'); await p.waitForTimeout(60);
  ok('Đơn chuyển sang Đã lên lịch', (await ev(p, (id) => Data.orderStatus(Data.order(id)), o1.id)) === 'Đã lên lịch');
  ok('Mẻ nằm trên lịch hôm nay lúc 11:00', (await ev(p, (id) => Data.events(Data.today(), Data.today()).some(e => e.id === id && e.time === '11:00'), bid)));

  /* 5. Thiếu công thức → báo, tạo công thức ngay */
  const gaId = await ev(p, () => Actions.saveProduct({ name: 'Gà ta', kind: 'thit', price: 420000, fee: 60000 }).id); await go(p, 'batch/' + bid);
  await p.click('[data-act="bAddExtra"]'); await p.selectOption('#exP', gaId); await p.waitForTimeout(40); await p.fill('#exKg', '1'); await p.click('[data-act="exSave"]'); await p.waitForTimeout(120);
  ok('Thêm gà (chưa có công thức) → báo đỏ trên mẻ', (await p.textContent('main')).includes('Chưa có công thức — chưa rã được nguyên liệu'));
  await p.click(`.alert.bad [data-act="recipeFor"][data-id="${gaId}"]`); await p.waitForSelector('#rName');
  ok('Mở công thức mới, điền sẵn tên và món', (await p.inputValue('#rName')) === 'Gà ta xông khói' && (await p.isChecked(`[data-ch="rProd"][value="${gaId}"]`)));
  await p.fill('#rCode', 'SM07'); await p.fill('#rName', 'Gà xông lá chanh');
  const rows = await p.$$('[data-in="rLineQty"]'); await rows[0].fill('20'); await rows[1].fill('6'); await rows[2].fill('12');
  await p.click('[data-act="rAddNew"]'); await p.fill('[data-in="rLineName"]', 'Lá chanh thái chỉ'); const q = await p.$$('[data-in="rLineQty"]'); await q[3].fill('5');
  await p.fill('#rTry', '2'); await p.waitForTimeout(50);
  ok('Thử tính 2 kg: hiện lượng từng nguyên liệu', (await p.textContent('[data-rtry]')).includes('Lá chanh thái chỉ'));
  await p.click('[data-act="rSave"]'); await p.waitForSelector('h1:has-text("Gà xông lá chanh")');
  ok('Lưu công thức, gà có công thức, có nguyên liệu mới', await ev(p, (g) => !!Data.recipeOf(Data.product(g)) && Data.state.ingredients.some(i => i.name === 'Lá chanh thái chỉ'), gaId));
  await go(p, 'batch/' + bid);
  ok('Mẻ hết báo thiếu công thức, có lá chanh trong bảng rã', !(await p.textContent('main')).includes('chưa rã được') && (await p.textContent('main')).includes('Lá chanh thái chỉ'));

  /* 6. Quy trình 9 bước SOP: đánh dấu đủ, ghi người làm, xác nhận theo thứ tự */
  const tickCard = async () => { for (const c of await p.$$('#stepcard input[data-ch="fcheck"]:not(:checked)')) { await c.check(); } await p.waitForTimeout(40); };
  const confirmBtn = () => p.$('#stepcard [data-act="fConfirm"]');
  const h2 = async () => (await p.textContent('#stepcard h2')).trim();
  const who = async (name) => { const el = await p.$('#fBy'); if (el && name != null) await el.fill(name); };
  const step = async (name) => { await tickCard(); await who(name); await (await confirmBtn()).click(); await p.waitForTimeout(150); };
  ok('Bước 1 đang mở, nút xác nhận khoá khi chưa đánh dấu', (await h2()) === 'Nhận & chốt mẻ' && await (await confirmBtn()).isDisabled(), await h2());
  ok('Bước sau bị khoá (không bấm được)', (await p.getAttribute('.sli.lock', 'aria-disabled')) === 'true');
  ok('Phiếu mẻ có 9 bước SOP', (await p.$$('.sli')).length === 9);
  const firstBox = await p.$('#stepcard input[data-ch="fcheck"]'); await firstBox.check(); await p.waitForTimeout(40);
  ok('Chốt mẻ: từng khách hiện theo mã KH + mã đơn, kèm vị và kg', /KH\d{3}/.test(await p.textContent('#stepcard .roster')) && (await p.textContent('#stepcard .roster')).includes('Chú Bảy') && (await p.textContent('#stepcard .roster')).includes('SM02'));
  const nRo = 3 + await ev(p, (id) => Data.batchRoster(Data.batch(id)).length, bid);
  ok('Đánh dấu 1 mục → đếm 1/' + nRo + ' (mỗi khách 1 dòng + 3 mục chung), vẫn khoá', (await p.textContent('[data-fcount]')).startsWith('1/' + nRo) && await (await confirmBtn()).isDisabled(), await p.textContent('[data-fcount]'));
  await tickCard(); ok('Đủ hết → mở nút xác nhận', !(await (await confirmBtn()).isDisabled()));
  await who(''); await (await confirmBtn()).click(); await p.waitForTimeout(120);
  ok('Chưa ghi tên người thực hiện → không qua', /tên người thực hiện/.test(await toast(p)) && (await h2()) === 'Nhận & chốt mẻ');
  await who('Chị Hai'); await (await confirmBtn()).click(); await p.waitForTimeout(150);
  ok('Xác nhận bước 1 → mở bước 2 Sơ chế, mẻ Đang làm, ghi người làm', (await h2()) === 'Sơ chế' && (await ev(p, (id) => Data.batch(id).status + '|' + Data.batch(id).flow.by.check.name, bid)) === 'doing|Chị Hai');
  ok('Tên người làm được nhớ trên máy cho bước sau', (await p.inputValue('#fBy')) === 'Chị Hai');
  await step();
  ok('Sơ chế chưa nhập kg thực → không qua', /kg sau sơ chế/.test(await toast(p)) && (await h2()) === 'Sơ chế');
  const prepIns = await p.$$('#stepcard input[data-f="prepKg"]');
  for (const [i, inp] of prepIns.entries()) { await inp.fill(['1,9', '1,85', '0,95'][i] || '1'); await inp.dispatchEvent('change'); await p.waitForTimeout(80); }
  for (const sel of await p.$$('#stepcard select[data-f="basis"]')) { await sel.selectOption('co'); await p.waitForTimeout(60); }
  await step();
  ok('Bước 3 Cân gia vị: mỗi dòng gia vị là một mục + mục chung', (await h2()) === 'Cân gia vị' && (await p.$$('#stepcard input[data-ch="fcheck"]')).length === (await ev(p, (id) => Actions.checkCount(Data.batch(id), 'weigh'), bid)));
  ok('Gia vị tính theo kg sơ chế thực đã nhập', (await ev(p, (id) => Data.breakdown(Data.batch(id)).groups.every(g => g.prepActual > 0), bid)));
  ok('Có chọn hệ số vị cho từng nhóm', (await p.$$('#stepcard select[data-f="level"]')).length >= 1);
  ok('Đã qua sơ chế → khoá thêm đơn vào mẻ', !(await p.$('.acts [data-act="bAddOrders"]')) && /sơ chế/.test(await ev(p, ({ o, l, b }) => { try { Actions.assignLine(o, l, null); return 'ok'; } catch (e) { return e.message; } }, { o: o1.id, l: o1.lines[0].id, b: bid })));
  await step(); ok('Bước 4 Ướp mát: hiện cách xoa theo phần cắt', (await h2()).startsWith('Ướp mát') && (await p.$$('#stepcard .cutbox')).length >= 1);
  await step(); ok('Xác nhận ướp → sang Làm ráo', (await h2()) === 'Làm ráo');
  await step(); ok('Bước 6 Xông: hiện khung nhiệt khoang theo phần cắt', (await h2()) === 'Xông / nấu' && /Nhiệt khoang/.test(await p.textContent('#stepcard')));
  await step();
  ok('Chưa ghi nhiệt khoang → không vào lò', /nhiệt khoang/i.test(await toast(p)) && (await h2()) === 'Xông / nấu');
  await p.fill('#stepcard input[data-f="oven"][data-p="cab"]', '125'); await p.dispatchEvent('#stepcard input[data-f="oven"][data-p="cab"]', 'change'); await p.waitForTimeout(80);
  await step();
  ok('Chưa đủ giờ ướp → hỏi lại', !!(await p.$('.dlg')) && /Chưa đủ giờ ướp/.test(await p.textContent('.dlg')));
  await p.click('.dlg [data-ok]'); await p.waitForTimeout(150);
  ok('Đồng ý vẫn tiếp → bước 7 Đo chín / nghỉ', (await h2()) === 'Đo chín / nghỉ');
  ok('Tách riêng nhiệt khoang · ngưỡng an toàn · mục tiêu kết cấu', /Ngưỡng an toàn/.test(await p.textContent('#stepcard')) && /Mục tiêu kết cấu/.test(await p.textContent('#stepcard')));
  await step('Anh Ba');
  ok('Thiếu điểm đo bắt buộc → không qua', /Thiếu điểm đo/.test(await toast(p)));
  for (const inp of await p.$$('#stepcard input[data-f="probe"]')) { await inp.fill('62'); await inp.dispatchEvent('input'); await p.waitForTimeout(60); }
  ok('Nhập 62°C → ô báo chưa đạt ngay', /Chưa đạt/.test(await p.textContent('#stepcard')));
  await step('Anh Ba');
  ok('Một điểm dưới ngưỡng → GIỮ MẺ, hiện cảnh báo trên phiếu', /GIỮ MẺ/.test(await toast(p)) && /Mẻ đang bị giữ/.test(await p.textContent('#stepcard')) && (await h2()) === 'Đo chín / nghỉ');
  for (const inp of await p.$$('#stepcard input[data-f="probe"]')) { await inp.fill('75'); await inp.dispatchEvent('input'); await p.waitForTimeout(60); }
  for (const inp of await p.$$('#stepcard input[data-f="rest"]')) { await inp.fill('5'); await inp.dispatchEvent('input'); await p.waitForTimeout(60); }
  await step('Anh Ba');
  ok('Đạt nhiệt + nghỉ → sang Làm nguội, bỏ giữ mẻ', (await h2()) === 'Làm nguội' && !(await ev(p, (id) => Data.batch(id).hold, bid)));
  const T0 = await ev(p, () => Data.today());
  const setDT = async (k, v) => { await p.fill(`#stepcard input[data-p="${k}"]`, v); await p.dispatchEvent(`#stepcard input[data-p="${k}"]`, 'change'); await p.waitForTimeout(150); };
  await setDT('t57', T0 + 'T14:00'); await setDT('t21', T0 + 'T15:30'); await setDT('t5', T0 + 'T19:00');
  ok('Làm nguội: báo trong giới hạn 2 giờ / 6 giờ', /Trong giới hạn/.test(await p.textContent('[data-coolres]')));
  await step('Anh Ba');
  ok('Bước 9 QC / đóng gói: có từng phần theo đơn', (await h2()) === 'QC / đóng gói' && (await p.textContent('#stepcard')).includes('Chú Bảy'));
  await p.click('.sli.done'); await p.waitForTimeout(100);
  ok('Xem lại bước đã xong (chỉ đọc, có tên người làm)', /Đã xong lúc .*Chị Hai/.test(await p.textContent('#stepcard')));
  await p.click('.sli.cur'); await p.waitForTimeout(100);
  await step('Anh Ba');
  ok('QC trùng người đo chín → không duyệt (QC độc lập)', /khác|độc lập/.test(await toast(p)) && (await ev(p, (id) => Data.batch(id).status, bid)) === 'doing');
  await who('Cô Tư'); await (await confirmBtn()).click(); await p.waitForTimeout(150);
  ok('QC duyệt → mẻ hoàn thành, đơn Xong · chờ giao', (await ev(p, (id) => Data.batch(id).status, bid)) === 'done' && (await ev(p, (id) => Data.orderStatus(Data.order(id)), o1.id)) === 'Xong · chờ giao');
  await p.click('[data-act="fUndo"]'); await yes(p);
  ok('Mở lại bước cuối → mẻ Đang làm', (await ev(p, (id) => Data.batch(id).status, bid)) === 'doing');
  await step('Cô Tư');
  ok('Lịch sử ghi đủ 9 bước kèm tên người làm', (await ev(p, (id) => Data.batch(id).history.filter(h => /^Xong bước/.test(h.text)).length, bid)) >= 9);
  await go(p, 'order/' + o1.id);
  await p.click('[data-act="oReceived"]'); await p.waitForTimeout(80);
  ok('Đánh dấu đã nhận nguyên liệu khách', !!(await ev(p, (id) => Data.order(id).receivedAt, o1.id)));
  await p.click('[data-act="oPay"]'); await p.fill('#payA', '999.999.999'); await p.click('[data-act="paySave"]'); await p.waitForTimeout(80);
  ok('Thu vượt số còn lại bị chặn', /Vượt/.test(await toast(p)));
  await p.fill('#payA', (await ev(p, (id) => Data.orderSum(Data.order(id)).due, o1.id)).toLocaleString('vi-VN')); await p.click('[data-act="payNote"][data-v="Chuyển khoản"]'); await p.click('[data-act="paySave"]'); await p.waitForTimeout(100);
  ok('Thu đủ → còn 0', (await ev(p, (id) => Data.orderSum(Data.order(id)).due, o1.id)) === 0);
  await p.click('[data-act="oDeliver"]'); await p.waitForTimeout(100);
  ok('Đã giao', (await ev(p, (id) => Data.orderStatus(Data.order(id)), o1.id)) === 'Đã giao');
  await go(p, 'order-edit/' + o1.id);
  ok('Đơn đã giao không sửa trực tiếp', (await p.textContent('h1')) === 'Đơn đã giao');
  await go(p, 'order/' + o1.id); await p.click('[data-act="oUndeliver"]'); await p.waitForTimeout(80);
  ok('Mở lại đơn đã giao', (await ev(p, (id) => !Data.order(id).deliveredAt, o1.id)));

  /* 7. Huỷ / xoá có hoàn tác */
  await p.click('[data-act="oCancel"][data-v="1"]'); await yes(p);
  ok('Huỷ đơn → gỡ khỏi mẻ', (await ev(p, (id) => Data.order(id).cancelled && Data.order(id).lines.every(l => !l.batchId), o1.id)));
  await p.click('[data-act="oCancel"][data-v="0"]'); await p.waitForTimeout(80);
  ok('Mở lại đơn đã huỷ', (await ev(p, (id) => !Data.order(id).cancelled, o1.id)));
  await p.click('[data-act="oDelete"]'); await yes(p);
  ok('Xoá đơn → về danh sách, đơn ẩn', (await p.textContent('h1')) === 'Đơn hàng' && (await ev(p, (id) => Data.order(id).deleted, o1.id)));
  await p.click('.toast button'); await p.waitForTimeout(100);
  ok('Hoàn tác xoá đơn', (await ev(p, (id) => !Data.order(id).deleted, o1.id)));

  /* 8. Mẻ: dời lịch, gán đơn chờ, xoá + hoàn tác */
  await go(p, 'batches');
  ok('Mẻ: bảng 7 ngày × 3 ca', (await p.$$('.ov-c')).length === 21 && (await p.$$('.slots .slotcard')).length === 3);
  ok('Thẻ ca hôm nay hiện tên khách và giờ giao', (await p.textContent('.slots')).includes('Chị Hạnh') && (await p.textContent('.slots')).includes('giao 11:30'));
  await p.click('[data-act="bAuto"]'); await p.waitForTimeout(150);
  ok('Xếp tự động: hết món chờ (vai trâu, cá chẽm của cô Mai)', (await ev(p, () => Data.unassignedLines().length)) === 0);
  const b2 = await ev(p, () => { const o = Data.state.orders.find(x => x.customerId === 'c_mai'); return o.lines[0].batchId; });
  ok('Đơn cô Mai (nhận nguyên liệu ngày kia 08:00, giao ngày kìa 15:00) → Mẻ chiều ngày kia', (await ev(p, (id) => { const b = Data.batch(id); return b.slot === 's3' && b.day === Data.addDays(Data.today(), 2); }, b2)));
  await go(p, 'batch/' + b2);
  ok('Mẻ mới không báo thiếu công thức, có ảnh từng vị', !(await p.textContent('main')).includes('chưa rã được') && (await p.$$('main img.thumb')).length >= 2);
  await p.click('[data-act="bEdit"]'); await p.click('[data-act="bfSlot"][data-k="s2"]'); await p.click('[data-act="bfSave"]'); await p.waitForTimeout(100);
  ok('Dời mẻ sang ca trưa, ghi lịch sử', (await ev(p, (id) => Data.batch(id).startAt.endsWith('11:00') && Data.batch(id).history.some(h => h.text.startsWith('Dời sang')), b2)));
  await clearToasts(p); await p.click('[data-act="bEdit"]'); await p.fill('#bDate', await ev(p, () => Data.addDays(Data.today(), 3))); await p.click('[data-act="bfSlot"][data-k="s1"]'); await p.click('[data-act="bfSave"]'); await p.waitForTimeout(100);
  ok('Dời vào ca đã có mẻ → bị chặn, báo rõ', /đã có mẻ/.test(await toast(p)) && (await ev(p, (id) => Data.batch(id).slot, b2)) === 's2');
  await p.click('[data-act="bfCancel"]'); await p.waitForTimeout(80); if (await p.$('.dlg [data-ok]')) await yes(p); await clearToasts(p);
  await p.click('[data-act="bDel"]'); await yes(p);
  ok('Xoá mẻ → các món về chờ xếp', (await ev(p, () => Data.unassignedLines().length)) > 0);
  await p.click('.toast button'); await p.waitForTimeout(100);
  ok('Hoàn tác xoá mẻ → món về lại mẻ', (await ev(p, () => Data.unassignedLines().length)) === 0);

  /* 9. Lịch */
  await go(p, 'calendar');
  const d2 = await ev(p, () => Data.addDays(Data.today(), 2));
  await p.click(`[data-act="calSel"][data-d="${d2}"]`); await p.waitForTimeout(80);
  ok('Chọn ngày trên lịch thấy mẻ ngày đó', (await p.textContent('main')).includes('Mẻ trưa · T4 09/12'));
  await p.click('.card [data-act="calNewOrder"]'); await p.waitForSelector('#fDueD');
  ok('Tạo đơn từ lịch điền sẵn ngày giao', (await p.inputValue('#fDueD')) === d2);
  await go(p, 'calendar'); await p.click('[data-act="calNav"][data-d="1"]'); await p.waitForTimeout(60);
  ok('Chuyển tháng sau', /Tháng/.test(await p.textContent('.calhead h2')));

  /* 10. Nguyên liệu, món, khách, công thức: thêm/sửa/xoá */
  await go(p, 'kitchen'); await p.click('[data-act="kTab"][data-k="ingredients"]');
  await noSheet(p); await p.click('.row [data-act="ingEdit"]'); await p.waitForSelector('.sheet input'); await p.waitForTimeout(250); await p.fill('#iName', 'Lá mắc mật'); await p.fill('#iPrice', '250.000'); await p.click('[data-act="ingSave"]'); await p.waitForTimeout(100);
  ok('Thêm nguyên liệu', (await ev(p, () => Data.state.ingredients.some(i => i.name === 'Lá mắc mật' && i.price === 250000))), JSON.stringify(await ev(p, () => [Sync.state.applied, Data.state.ingredients.length, Sync._meta().since])) + ' | ' + (await p.textContent('h1')) + ' | ' + !!(await p.$('#iName')));
  await p.click('.row [data-act="ingEdit"]'); await p.fill('#iName', 'lá mắc mật'); await p.click('[data-act="ingSave"]'); await p.waitForTimeout(80);
  ok('Trùng tên nguyên liệu bị chặn', /Đã có/.test(await toast(p))); await p.click('[data-sheet="ing"] [data-close]'); await p.waitForTimeout(50); if (await p.$('.dlg')) await yes(p);
  await p.click('[data-act="ingEdit"][data-id="i_mam"]'); await p.click('[data-act="ingDel"]'); await p.waitForTimeout(80);
  ok('Xoá nguyên liệu đang dùng bị chặn và nêu công thức', /Đang dùng trong/.test(await toast(p))); await p.click('[data-sheet="ing"] [data-close]');
  const honey = await ev(p, () => Data.state.ingredients.find(i => i.name === 'Lá mắc mật').id);
  await p.click(`[data-act="ingEdit"][data-id="${honey}"]`); await p.click('[data-act="ingDel"]'); await p.waitForTimeout(80);
  ok('Xoá nguyên liệu chưa dùng', (await ev(p, (id) => Data.ingredient(id).deleted, honey)));
  await p.click('[data-act="kTab"][data-k="products"]');
  await noSheet(p); await p.click('.row [data-act="pEdit"]'); await p.waitForSelector('.sheet input'); await p.waitForTimeout(250); await p.fill('#pName', 'Vịt xông khói'); await p.fill('#pPrice', '350000'); await p.fill('#pFee', '55000'); await p.click('[data-act="pSave"]'); await p.waitForTimeout(100);
  ok('Thêm món mới, báo chưa có công thức', (await ev(p, () => Data.state.products.some(x => x.name === 'Vịt xông khói' && !x.recipeId))) && /chưa có vị mặc định/.test(await toast(p)), JSON.stringify(await ev(p, () => [Data.state.products.map(x => x.name).slice(-3), document.querySelector('.sheet') && document.querySelector('.sheet').innerText.slice(0, 200), [...document.querySelectorAll('.toast')].map(t => t.textContent)])));
  const duck = await ev(p, () => Data.state.products.find(x => x.name === 'Vịt xông khói').id);
  await p.click(`[data-act="pEdit"][data-id="${duck}"]`); await p.click('[data-act="pArch"]'); await p.waitForTimeout(80);
  await go(p, 'order-new');
  ok('Ngừng bán → không hiện khi lên đơn', !(await p.$(`[data-id="${duck}"]`)));
  await go(p, 'kitchen'); await p.click('[data-act="kTab"][data-k="customers"]');
  await noSheet(p); await p.click('.row [data-act="cEdit"]'); await p.waitForSelector('.sheet input'); await p.waitForTimeout(250); await p.fill('#cName', '<img src=x onerror=window.__x=1>Bà Tư'); await p.fill('#cPhone', '123'); await p.click('[data-act="cSave"]'); await p.waitForTimeout(80);
  ok('Số điện thoại sai báo cạnh ô', !!(await p.$('#cPhone.err')));
  await p.fill('#cPhone', '0911222333'); await p.click('[data-act="cSave"]'); await p.waitForTimeout(100);
  ok('Tên có mã HTML hiển thị an toàn', !(await ev(p, () => window.__x)) && !(await p.$('main img[src="x"]')) && (await p.textContent('main')).includes('Bà Tư'));
  const cid = await ev(p, () => Data.state.customers.find(c => c.name.includes('Bà Tư')).id);
  await clearToasts(p); await p.click(`[data-act="cEdit"][data-id="${cid}"]`); await p.click('[data-act="cDel"]'); await yes(p);
  ok('Xoá khách', (await ev(p, (id) => Data.customer(id).deleted, cid)));
  await p.click('.toast button'); await p.waitForTimeout(80);
  ok('Hoàn tác xoá khách', (await ev(p, (id) => !Data.customer(id).deleted, cid)));
  await go(p, 'recipe/r_sm03');
  ok('Trang vị: ảnh lớn, mã, giá, gia vị cho 1 kg', !!(await p.$('.rhero img.rhero-img')) && (await p.textContent('.rhero .dcode')) === 'SM03' && (await p.$$('.ingc')).length >= 8 && (await p.textContent('.rprice')).includes('325.000'));
  ok('Phần chỉnh công thức gập sẵn', !(await p.isVisible('#rCode')));
  await p.evaluate(() => { const d = document.querySelector('details.editbox'); if (d) d.open = true; }); await p.waitForTimeout(60); await p.click('[data-act="rDup"]'); await p.waitForTimeout(150);
  const dup = await ev(p, () => App.cur.id);
  ok('Nhân bản vị (mã SM03-2)', (await ev(p, (id) => Data.recipe(id).code, dup)) === 'SM03-2');
  await p.evaluate(() => { const d = document.querySelector('details.editbox'); if (d) d.open = true; }); await p.waitForTimeout(60); await p.click('[data-act="rDel"]'); await yes(p);
  ok('Xoá công thức bản sao', (await ev(p, (id) => Data.recipe(id).deleted, dup)));
  await clearToasts(p); await go(p, 'recipe/r_sm06');
  ok('SM06 đã ẩn khỏi Menu (bản 27/12): trang vị báo ẩn, còn nút Hiện lại', /đã ẩn khỏi Menu/.test(await p.textContent('main')) && !!(await p.$('[data-act="rUnhide"]')));
  ok('SM06 ẩn nhưng không xoá: vai trâu (lưu trữ) vẫn giữ vị cũ', (await ev(p, () => !Data.recipe('r_sm06').deleted && Data.product('m_trau').recipeId === 'r_sm06' && Data.product('m_trau').archived)));
  await go(p, 'recipe/r_sm04'); await p.evaluate(() => { const d = document.querySelector('details.editbox'); if (d) d.open = true; }); await p.waitForTimeout(60); await p.click('[data-act="rHide"]'); await yes(p); await p.waitForTimeout(80);
  ok('Ẩn SM04 khỏi Menu (có hỏi lại) → không còn trong danh sách Menu', (await ev(p, () => Data.recipe('r_sm04').hidden && !Data.menuRecipes().some(r => r.id === 'r_sm04'))));
  await p.click('[data-act="rUnhide"]'); await p.waitForTimeout(80);
  ok('Hiện lại SM04 → về Menu', (await ev(p, () => !Data.recipe('r_sm04').hidden && Data.menuRecipes().some(r => r.id === 'r_sm04'))));

  /* 10b. Tính nhanh & trang quy trình */
  await go(p, 'today'); await p.click('[data-act="openCalc"]'); await p.waitForSelector('#ccKg');
  const out0 = await p.textContent('main');
  ok('Chọn mã: đủ SM01–SM04 (+ SM07 vừa tạo), không còn SM05/SM06, vị có ảnh hiện ảnh', (await p.$$('[data-act="ccRec"]')).length === 5 && (await p.$$('[data-act="ccRec"] img.chipimg')).length >= 4 && ['SM01', 'SM04', 'SM07'].every(c => out0.includes(c)) && !(await p.$('[data-act="ccRec"][data-id="r_sm05"]')));
  await p.click('[data-act="ccRec"][data-id="r_sm01"]'); await p.click('[data-act="ccBasis"][data-v="raw"]'); await p.fill('#ccKg', '1'); await p.waitForTimeout(60);
  let out = await p.textContent('[data-ccout]');
  ok('Tính nhanh SM01 nền N 1 kg sống (sơ chế 92%) → mắm 5,52 g, tổng 27,6 g', out.includes('5,52 g') && out.includes('27,6'), out.slice(0, 160));
  await p.click('[data-act="ccQuick"][data-v="10"]'); await p.waitForTimeout(60); out = await p.textContent('[data-ccout]');
  ok('10 kg → mắm 55,2 g, tổng 276 g', out.includes('55,2 g') && out.includes('276'));
  await p.click('[data-act="ccBasis"][data-v="prepped"]'); await p.fill('#ccKg', '1'); await p.waitForTimeout(60); out = await p.textContent('[data-ccout]');
  ok('1 kg đã sơ chế → đúng file 27/12 mục 1.3 (muối 12 g, mắm 6 g, tổng 30 g)', out.includes('12 g') && out.includes('6 g') && out.includes('30 g'), out.slice(0, 200));
  await p.click('[data-act="ccQuick"][data-v="0,75"]'); await p.waitForTimeout(60); out = await p.textContent('[data-ccout]');
  ok('0,75 kg → mắm 4,5 g, tổng 22,5 g', out.includes('4,5 g') && out.includes('22,5'), out.slice(0, 200));
  await p.click('[data-act="ccRec"][data-id="r_sm04"]'); await p.click('[data-act="ccBase"][data-v="F"]'); await p.click('[data-act="ccLevel"][data-v="80"]'); await p.waitForTimeout(60); out = await p.textContent('[data-ccout]');
  ok('Nền F (phi lê cá) · SM04 mức 80%: 0,75 kg → mắm 2,4 g, lá mắc mật 0,72 g', out.includes('2,4 g') && out.includes('0,72 g') && out.includes('mức 80%'), out.slice(0, 300));
  await p.click('[data-act="ccLevel"][data-v="100"]'); await p.click('[data-act="ccBase"][data-v="N"]'); await p.click('[data-act="ccRec"][data-id="r_sm01"]'); await p.waitForTimeout(60);
  await p.click('[data-act="ccOrder"]'); await p.waitForSelector('#fM0');
  ok('Lên đơn từ mã SM01 → dòng heo đen SM01', (await p.textContent('#fM0')).includes('Nạc vai heo đen') && (await p.textContent('main')).includes('SM01'));
  await go(p, 'kitchen'); await p.click('[data-act="kTab"][data-k="recipes"]'); await p.waitForTimeout(80);
  ok('Menu 4 vị theo file 27/12 + SM07 vừa thêm, SM05/SM06 nằm trong mục đã ẩn, không còn "Công thức nền"', (await p.$$('.menugrid .dcard')).length === 5 && /2 vị đã ẩn khỏi Menu/.test(await p.textContent('main')) && (await p.textContent('[data-act="kTab"][data-k="recipes"]')).includes('Menu 5 vị') && !(await p.textContent('main')).includes('Công thức nền') && (await ev(p, () => Data.state.recipes.filter(r => !r.deleted).every(r => /^SM\d\d$/.test(r.code)))));
  await p.click('.menugrid .dplus[data-id="r_sm04"]'); await p.waitForSelector('#fM0');
  ok('Dấu + trên thẻ menu → lên đơn ngay vị SM04 (cá lóc phi lê)', (await p.textContent('#fM0')).includes('Cá lóc'));
  await go(p, 'kitchen'); await p.click('[data-act="kTab"][data-k="recipes"]'); await p.waitForTimeout(80);
  ok('Tên chưa xác minh nguồn mật hiện tên dự phòng "Mật Rừng"', (await p.$$eval('.menugrid .dname', a => a.map(x => x.textContent))).includes('Mật Rừng'));
  ok('Toàn app một font Be Vietnam Pro, không còn chữ có chân', await p.evaluate(() => [...document.querySelectorAll('h1,h2,h3,.dname,.serif,.display,body')].every(e => /Be Vietnam Pro/.test(getComputedStyle(e).fontFamily) && !/Playfair|serif"?$/.test(getComputedStyle(e).fontFamily.split(',')[0]))));
  await p.click('[data-act="kTab"][data-k="flow"]'); await p.waitForTimeout(80);
  ok('Trang Quy trình viết đủ 9 bước SOP', (await p.$$('.guide')).length === 9 && (await p.textContent('main')).includes('Đo chín / nghỉ') && (await p.textContent('main')).includes('QC / đóng gói'));

  /* 10b. Hướng dẫn ướp nguyên phần · hồ sơ phần cắt · bảng giá */
  await p.click('[data-act="kTab"][data-k="guide"]'); await p.waitForTimeout(120);
  ok('Hướng dẫn: 3 tab Gà nguyên con / Chân bê / Chân dê, ảnh có chú thích vùng xoa', (await p.$$('[data-act="gTab"]')).length === 3 && !!(await p.$('.gfig img[src="img/uop-ga.webp"]')) && /vùng xoa/.test(await p.textContent('.gfig figcaption')));
  ok('Mở theo thứ tự: xem hình → cân và xoa → ướp mát → xếp lò → ghi nhiệt → QC', (await p.$$eval('.gsec h3', a => a.map(x => x.textContent).join('|'))) === 'Xem hình|Cân và xoa|Ướp mát|Xếp lò|Ghi nhiệt|QC');
  ok('Ảnh hướng dẫn tải được', await p.evaluate(() => new Promise(r => { const i = document.querySelector('.gfig img'); i.loading = 'eager'; if (i.complete && i.naturalWidth) return r(true); i.onload = () => r(i.naturalWidth > 0); i.onerror = () => r(false); setTimeout(() => r(i.naturalWidth > 0), 3000); })));
  await p.fill('#gKg', '1,5'); await p.waitForTimeout(80);
  ok('Gà: nhập kg thực → tính gia vị theo vị gợi ý đầu của G05 (SM04), nền X (còn xương)', /Nước mắm/.test(await p.textContent('[data-gcalc]')) && /SM04/.test(await p.textContent('[data-gcalc]')) && /Nền X/.test(await p.textContent('[data-gcalc]')));
  const gp = await p.$$('[data-in="gProbe"]'); await gp[0].fill('72'); await p.waitForTimeout(40);
  ok('Gà nguyên con G05: 6 điểm đo theo file 27/12, 72°C báo chưa đạt (cần 74)', gp.length === 6 && /Chưa đạt/.test(await p.textContent('[data-gph="0"]')));
  await p.click('[data-act="gSave"]'); await p.waitForTimeout(120);
  ok('Lưu mẻ thử → ghi "chưa đạt / thiếu điểm"', /Chưa đạt \/ thiếu điểm/.test(await p.textContent('main')));
  await p.click('[data-act="gTab"][data-k="be"]'); await p.waitForTimeout(100);
  ok('Chân bê: giờ xông "Chờ xác lập bằng mẻ thử", ảnh giữa', /Chờ xác lập bằng mẻ thử/.test(await p.textContent('main')) && !!(await p.$('.gfig img[src="img/uop-be.webp"]')));
  ok('Tab bê dùng quy cách T06 đùi bê liền xương, có thể còn da', (await p.textContent('main')).includes('Đùi bê liền xương, có thể còn da'));
  await p.click('[data-act="kTab"][data-k="cuts"]'); await p.waitForTimeout(100);
  ok('Hồ sơ phần cắt: đủ 31 quy cách 27/12 (có nhóm xương nấu nước dùng), tách nhiệt khoang / ngưỡng an toàn', (await p.$$('.cutcard')).length === 31 && (await ev(p, () => Data.CUTS.length)) === 31 && /Ngưỡng an toàn/.test(await p.textContent('main')) && /Xương nấu nước dùng/.test(await p.textContent('main')) && /tủ đặt/.test(await p.textContent('main')));
  await p.click('[data-act="kTab"][data-k="price"]'); await p.waitForTimeout(150);
  ok('Bảng giá: 18 món theo file + 14 món suy từ thị trường, đơn vị nghìn đồng', (await p.$$('.cutcard')).length === 32 && (await p.$$('.cutcard .pill.p-info')).length === 14 && /nghìn đồng/.test(await p.textContent('main')));
  const pcOut = async () => p.textContent('[data-pcout]');
  ok('Máy tính mặc định ba chỉ đen 35 kg: TP 24,5 kg, giá vốn 363,7, lãi bán 3.094', /24,5 kg/.test(await pcOut()) && /363,7/.test(await pcOut()) && /3\.094/.test(await pcOut()), (await pcOut()).slice(0, 200));
  await p.click('[data-act="pcQ"][data-v="5"]'); await p.waitForTimeout(120);
  ok('Chạy riêng 5 kg → đề xuất phí 135 /kg NL', /135 \/kg NL/.test(await pcOut()));
  await p.fill('#pc_loss', '120'); await p.waitForTimeout(80);
  ok('Hao 120% → báo lỗi Y ngoài (0,1]', /Tỷ lệ thành phẩm/.test(await pcOut()));
  await p.click('[data-act="kTab"][data-k="flow"]'); await p.waitForTimeout(60);

  /* 11. Sao lưu / khôi phục */
  await go(p, 'kitchen'); await p.click('[data-act="kTab"][data-k="data"]');
  await p.click('[data-act="dCopy"]'); await p.waitForTimeout(150);
  const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  ok('Sao chép dữ liệu ra bộ nhớ tạm', clip.length > 1000 && JSON.parse(clip).orders.length > 5);
  const nOrders = await ev(p, () => Data.liveOrders().length);
  await p.click('[data-act="dReset"]'); await yes(p);
  await p.click('[data-act="kTab"][data-k="data"]'); await p.fill('#dPaste', clip); await p.click('[data-act="dImport"]'); await yes(p);
  ok('Khôi phục từ nội dung dán', (await ev(p, () => Data.liveOrders().length)) === nOrders);
  await p.reload(); await p.waitForSelector('h1');
  ok('Tải lại trang vẫn còn dữ liệu', (await ev(p, () => Data.liveOrders().length)) === nOrders);
  const integ = await ev(p, () => Data.liveOrders().every(o => o.lines.every(l => !l.batchId || Data.batch(l.batchId))));
  ok('Toàn vẹn: mọi dòng xếp mẻ đều trỏ tới mẻ có thật', integ);
  await p.close();

  /* 12. Điện thoại 390 px */
  const m = await open(b, 390, 844, true);
  for (const r of ['today', 'orders', 'batches', 'calendar', 'kitchen', 'order-new', 'recipe/r_sm01']) {
    await go(m, r);
    const o = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, W: innerWidth }));
    ok('Điện thoại không tràn ngang: ' + r, o.sw <= o.W, o.sw);
  }
  await go(m, 'today'); ok('Điện thoại: Hôm nay không có nút + nổi che nội dung (đã có nút Lên đơn mới)', !(await m.$('.fab')));
  await go(m, 'orders'); await m.click('.fab'); await m.waitForSelector('#fName');
  await m.click('[data-act="fCustPick"][data-id="c_hanh"]'); await m.click('.dplus[data-act="fAddRec"][data-id="r_sm02"]'); await m.fill('#fKg0', '0,75');
  await m.click('[data-act="fSave"]'); await m.waitForSelector('h1:has-text("Chị Hạnh")');
  ok('Điện thoại: nút + lên đơn nhanh 0,75 kg', (await ev(m, () => Data.state.orders[0].lines[0].gram)) === 750);
  ok('Máy thứ hai đăng nhập → lấy dữ liệu chung (thấy đơn chú Bảy tạo ở máy 1)', await ev(m, () => Data.state.orders.some(o => Data.customerName(o) === 'Chú Bảy')));
  const tap = await m.evaluate(() => [...document.querySelectorAll('.tabbar a, .btn:not(.sm), .fab, .icon-btn')].filter(e => e.offsetParent).every(e => e.getBoundingClientRect().height >= 44));
  ok('Điện thoại: nút chính, tab, nút tròn cao ≥ 44 px', tap);
  await m.close();

  /* 13. Đồng bộ hai máy qua Supabase */
  const A = await open(b, 1280, 800, false, ADMIN_PIN);
  const B = await open(b, 390, 844, true, STAFF_PIN);
  await ev(A, () => Sync.syncNow()); await ev(B, () => Sync.syncNow());
  ok('Hai máy cùng thấy một bộ dữ liệu', (await ev(A, () => Data.liveOrders().length)) === (await ev(B, () => Data.liveOrders().length)) && ['ok', 'syncing'].includes(await ev(A, () => Sync.state.status)), JSON.stringify([await ev(A, () => [Data.liveOrders().length, Sync.state.status, Sync.state.error]), await ev(B, () => [Data.liveOrders().length, Sync.state.status, Sync.state.error])]));
  const oid = await ev(A, () => Actions.saveOrder({ customerName: 'Khách đồng bộ', phone: '0911999888', lines: [{ productId: 'm_bachi', recipeId: 'r_sm02', gram: 1000 }], dueAt: Data.addDays(Data.today(), 2) + 'T10:00', slot: 'auto' }).id);
  await ev(A, () => Sync.syncNow()); await ev(B, () => Sync.syncNow()); await B.waitForTimeout(100);
  ok('Máy A lên đơn → máy B thấy đơn, khách mới và mẻ tự mở', await ev(B, (id) => { const o = Data.order(id); return !!o && Data.customerName(o) === 'Khách đồng bộ' && !!Data.batch(o.lines[0].batchId); }, oid), JSON.stringify(await ev(B, (id) => { const o = Data.order(id); return [Data.customerName(o), o.customerId, !!Data.customer(o.customerId), o.lines[0].batchId, !!Data.batch(o.lines[0].batchId), Data.state.batches.length]; }, oid)) + ' A:' + JSON.stringify(await ev(A, () => [Sync.state.status, Sync.state.error])) + ' srv:' + SRV.items.has('orders|' + oid));
  await ev(B, (id) => Actions.addPayment(id, 100000, 'Tiền mặt'), oid);
  await ev(B, () => Sync.syncNow()); await ev(A, () => Sync.syncNow());
  ok('Máy B thu tiền → máy A thấy số đã thu', (await ev(A, (id) => Data.orderSum(Data.order(id)).paid, oid)) === 100000);
  await B.context().setOffline(true); SRV.down = true;
  await ev(B, () => Actions.saveOrder({ customerId: 'c_hanh', lines: [{ productId: 'm_caloc', recipeId: 'r_sm04', gram: 500 }], dueAt: Data.addDays(Data.today(), 3) + 'T10:00', slot: 'auto' }));
  await ev(B, () => Sync.syncNow());
  ok('Mất mạng: vẫn lưu đơn trên máy, báo chưa gửi được', ['offline', 'error'].includes(await ev(B, () => Sync.state.status)) && (await ev(B, () => Data.state.orders[0].lines[0].gram)) === 500, JSON.stringify(await ev(B, () => [Sync.state.status, Sync.state.error, Data.state.orders[0].lines[0].gram])));
  await B.context().setOffline(false); SRV.down = false; await ev(B, () => Sync.syncNow()); await ev(A, () => Sync.syncNow());
  ok('Có mạng lại: tự gửi, máy A nhận đơn làm lúc mất mạng', (await ev(A, () => Data.state.orders.some(o => o.customerId === 'c_hanh' && o.lines[0].gram === 500))));
  await ev(B, () => Actions.savePlan({ capKg: 39 })).catch(() => {});
  await ev(A, async () => { Data.role = 'admin'; Actions.savePlan({ capKg: 38 }); await Sync.syncNow(); }); await ev(B, () => Sync.syncNow());
  ok('Admin đổi sức chứa mẻ → nhân viên nhận cài đặt mới', (await ev(B, () => Data.plan().capKg)) === 38);
  ok('Nhân viên không đẩy được cài đặt mẻ lên máy chủ', SRV.items.get('meta|settings').data.capKg === 38);
  await ev(A, (id) => Actions.deleteOrder(id), oid); await ev(A, () => Sync.syncNow()); await ev(B, () => Sync.syncNow());
  ok('Xoá đơn ở máy A → máy B cũng ẩn đơn', await ev(B, (id) => Data.order(id).deleted === true, oid));
  ok('Thanh trạng thái hiện "Đã đồng bộ"', (await A.textContent('[data-sync]')).includes('Đã đồng bộ'));
  const C = await open(b, 390, 844, true, '');
  SRV.downData = true; // đăng nhập được, nhưng chưa đồng bộ được dữ liệu
  for (const k of STAFF_PIN) await C.click(`[data-pin="${k}"]`); await C.waitForSelector('.phero');
  const cnew = await ev(C, () => Actions.saveOrder({ customerName: 'Khách máy mới', lines: [{ productId: 'm_cachem', recipeId: 'r_sm04', gram: 800 }], dueAt: Data.addDays(Data.today(), 4) + 'T09:00', slot: 'auto' }).id);
  SRV.downData = false; await ev(C, () => Sync.syncNow()); await ev(A, () => Sync.syncNow());
  ok('Máy mới nhập đơn khi chưa từng đồng bộ → lần đầu nối mạng: bỏ dữ liệu mẫu, GIỮ đơn vừa nhập và gửi lên', (await ev(C, (id) => !!Data.order(id) && Data.state.orders.some(o => Data.customerName(o) === 'Khách đồng bộ'), cnew)) && (await ev(A, (id) => !!Data.order(id), cnew)));
  await ev(C, () => Auth.logout()); await C.waitForSelector('.lock'); SRV.down = true;
  for (const k of STAFF_PIN) await C.click(`[data-pin="${k}"]`); await C.waitForSelector('.phero', { timeout: 5000 }).catch(() => {});
  ok('Mất mạng vẫn mở lại được bằng mã đã đăng nhập đúng trên máy này', (await ev(C, () => Data.role)) === 'staff');
  await ev(C, () => Auth.logout()); await C.waitForSelector('.lock');
  for (const k of ADMIN_PIN) await C.click(`[data-pin="${k}"]`); await C.waitForTimeout(400);
  ok('Mất mạng + mã chưa từng dùng trên máy → không vào, báo cần mạng', !(await ev(C, () => Data.role)) && /cần có mạng/.test(await C.textContent('.lock-msg')));
  SRV.down = false;
  await C.close();
  await A.close(); await B.close();

  console.log('APPLIED', (SRV.applied || []).map(x => x.slice(0, 300)).join('\n'));
  console.log(R.join('\n'));
  ok('Không có lỗi JavaScript', errors.length === 0, errors.slice(0, 3).join(' | '));
  console.log(R[R.length - 1]); console.log(`\n${R.length - fails}/${R.length} PASS`);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(async e => { try { console.log('RENDERS\n' + (await globalThis.__P.evaluate(() => window.__rf.slice(-8).join('\n')))); } catch (x) { console.log('no renders', x.message); } console.log('APPLIED', (SRV.applied || []).map(x => x.slice(0, 200)).join('\n')); console.log(R.join('\n')); console.error('TEST CRASH', e.message.split('\n')[0]); process.exit(2); });
