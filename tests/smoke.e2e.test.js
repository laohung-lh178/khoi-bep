// Kiểm thử chạy thật màn Xông thử. Chạy máy chủ tĩnh cổng 8766 rồi: node tests/smoke.e2e.test.js [shots]
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8766/index.html';
const R = []; let fails = 0; const errors = [];
const ok = (n, c, i = '') => { if (!c) fails++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); };
const shots = process.argv[2] === 'shots';
const SRV = new Map();
async function open(b, w, h, mobile, t0) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN' });
  await ctx.route('**/*', r => r.request().url().startsWith('http://localhost') ? r.continue() : r.abort());
  await ctx.route('https://wcpqfcqceewybftiedcb.supabase.co/**', r => {
    const fn = r.request().url().split('/rpc/')[1]; const body = JSON.parse(r.request().postData() || '{}');
    if (fn === 'kb_login') return r.fulfill({ json: 'admin' });
    if (fn === 'kb_push') { body.p_items.forEach(it => SRV.set(it.kind + '|' + it.id, it)); return r.fulfill({ json: { now: new Date().toISOString(), saved: body.p_items.length, role: 'admin' } }); }
    return r.fulfill({ json: { now: new Date().toISOString(), role: 'admin', items: [] } });
  });
  await ctx.clock.install({ time: new Date(t0) });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errors.push('console: ' + m.text()); });
  await p.goto(BASE); await p.waitForSelector('h1');
  for (const k of '1111') await p.click(`[data-pin="${k}"]`); await p.waitForSelector('.phero');
  return p;
}
const setT = async (p, local) => { await p.evaluate((v) => { const el = document.getElementById('tAt'); if (el) el.value = v; }, local); };
const mark = async (p) => { await p.click('[data-act="tMark"]'); await p.waitForTimeout(150); };
const yes = async (p) => { await p.waitForSelector('.dlg'); await p.click('.dlg [data-ok]'); await p.waitForTimeout(150); };
const lastToast = (p) => p.evaluate(() => { const t = [...document.querySelectorAll('.toast')]; return t.length ? t[t.length - 1].textContent : ''; });
const curStep = (p) => p.evaluate(() => { const t = Smoke.list()[0]; return Smoke.current(t).key; });
// tới giờ thì chuông báo hiện: bấm Đã nhận như người dùng
const calm = (p) => p.evaluate(() => { App.refresh(); Alarm.tick(); for (let i = 0; i < 5 && Alarm.ringing(); i++) document.querySelector('[data-act="alAck"]').click(); App.refresh(); });
const tick = async (p, id) => { await p.check('#' + id); };

(async () => {
  const b = await chromium.launch();
  try {
  for (const [w, h, mob] of [[1440, 900, false], [390, 844, true]]) {
    const tag = w + 'px'; SRV.clear();
    const p = await open(b, w, h, mob, '2026-12-28T12:00:00+07:00');
    const before = await p.evaluate(() => JSON.stringify([Data.state.recipes, Data.state.batches.length, Data.state.orders.length]));
    ok(`[${tag}] Hôm nay có lối vào Xông thử 1 kg`, !!(await p.$('.trialcta')) && !!(await p.$('.qa-b[data-go="#/trial"]')));
    if (!mob) ok(`[${tag}] Thanh bên có mục Xông thử`, !!(await p.$('.side a[href="#/trial"]')));
    else ok(`[${tag}] Thanh tab dưới giữ 5 mục`, (await p.$$('.tabbar a')).length === 5);
    await p.click('.trialcta'); await p.waitForSelector('[data-act="tTab"]');
    ok(`[${tag}] Màn Xông thử: chưa có phiếu → nút tạo`, (await p.textContent('main')).includes('Chưa có phiếu mẻ thử'));
    await p.click('[data-act="tTab"][data-k="cuts"]'); ok(`[${tag}] Tab 31 quy cách đủ 31 thẻ`, (await p.$$('.cutcard')).length === 31);
    await p.click('[data-act="tTab"][data-k="guide"]'); ok(`[${tag}] Tab hướng dẫn có bốn thao tác và điểm dừng`, /Bốn thao tác/.test(await p.textContent('main')) && /Điểm dừng/.test(await p.textContent('main')));
    await p.click('[data-act="tTab"][data-k="calc"]'); await p.waitForSelector('[data-tout] table');
    const out = await p.textContent('[data-tout]');
    ok(`[${tag}] Mặc định H01 × SM01 1 kg: tổng 30 g, dăm 40 g = 25 + 15`, /Tổng gia vị\s*30 g/.test(out) && /40 g/.test(out) && /25 g · 15 g/.test(out), out.slice(0, 120));
    ok(`[${tag}] H01 tách lần 1 và lần 2`, /Lần 1 · ướp nền/.test(out) && /Lần 2 · thêm hương/.test(out));
    const sch = await p.textContent('[data-tsched]');
    ok(`[${tag}] Lịch: 27 giờ chuẩn bị lạnh, có phút 60 và 75`, /27 giờ/.test(sch) && /Phút 60/.test(sch) && /Phút 75/.test(sch), sch.slice(0, 80));
    await p.selectOption('#tCut', 'F01'); await p.waitForTimeout(100); await p.fill('#tKg', '0,75'); await p.waitForTimeout(80);
    const f1 = await p.textContent('[data-tout]');
    ok(`[${tag}] F01 tự chọn SM04, 0,75 kg: lá mắc mật 0,9 g, dăm 10 g không dự phòng`, /SM04/.test(f1) && /0,9 g/.test(f1) && /10 g · 0 g/.test(f1));
    await p.fill('#tKg', 'abc'); await p.waitForTimeout(60); ok(`[${tag}] Kg sai → báo lỗi`, (await p.textContent('[data-tkerr]')).length > 3);
    await p.selectOption('#tCut', 'H01'); await p.waitForTimeout(100); await p.fill('#tKg', '1');
    await p.fill('#tp_baseMin', '17'); await p.waitForTimeout(60); ok(`[${tag}] Ướp nền 17 giờ ngoài khung → báo`, /khung/.test(await p.textContent('[data-tperr]')));
    await p.fill('#tp_baseMin', '20'); await p.waitForTimeout(60);
    await p.fill('#tWho', 'Hùng'); await p.click('[data-act="tCreate"]'); await p.waitForSelector('.trialhead');
    ok(`[${tag}] Tạo phiếu MT001 và mở phiếu`, (await p.textContent('.trialhead')).includes('MT001'));
    // ướp nền
    await setT(p, '2026-12-28T12:00'); await mark(p); ok(`[${tag}] Bắt đầu ướp nền → bước Thêm hương`, (await curStep(p)) === 'aroma');
    await p.clock.setFixedTime(new Date('2026-12-29T08:00:00+07:00')); await calm(p);
    await setT(p, '2026-12-29T08:00'); await mark(p); ok(`[${tag}] Thêm hương sau 20 giờ`, (await curStep(p)) === 'hong');
    await setT(p, '2026-12-29T12:00'); await mark(p); ok(`[${tag}] Hong khi chưa đủ 3 mục → báo lỗi, chưa chuyển`, (await curStep(p)) === 'hong' && /3 mục/.test(await lastToast(p)));
    for (const id of ['hk1', 'hk2', 'hk3']) await tick(p, id); await setT(p, '2026-12-29T12:00'); await mark(p);
    ok(`[${tag}] Bắt đầu hong`, (await curStep(p)) === 'preheat');
    await p.clock.setFixedTime(new Date('2026-12-29T14:30:00+07:00')); await calm(p);
    ok(`[${tag}] Hôm nay hiện mẻ thử đang chạy`, await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = App.trialToday(); return /MT001/.test(d.textContent) && /Làm nóng tủ/.test(d.textContent); }));
    await setT(p, '2026-12-29T14:30'); await mark(p); ok(`[${tag}] Làm nóng tủ`, (await curStep(p)) === 'in');
    await p.clock.setFixedTime(new Date('2026-12-29T15:00:00+07:00')); await calm(p);
    await p.fill('#tAir', '100'); await p.click('[data-act="tAir"]'); await p.waitForTimeout(100);
    await tick(p, 'tSurf'); await setT(p, '2026-12-29T15:00'); await mark(p);
    ok(`[${tag}] Nhiệt ngang vỉ 100°C → không cho vào tủ`, (await curStep(p)) === 'in' && /108–120/.test(await lastToast(p)));
    await p.fill('#tAir', '115'); await p.click('[data-act="tAir"]'); await p.waitForTimeout(100);
    await tick(p, 'tSurf'); await setT(p, '2026-12-29T15:00'); await mark(p);
    ok(`[${tag}] 115°C + mặt ráo → vào tủ, hiện phút 0`, (await curStep(p)) === 'out' && /Phút\s*0/.test(await p.textContent('.bigmin')));
    ok(`[${tag}] Việc kế tiếp: nạp dăm lượt đầu`, /Nạp dăm lượt đầu 25 g/.test(await p.textContent('.nextbox')));
    await p.fill('#tW1', '25'); await p.click('[data-act="tWood"][data-n="1"]'); await p.waitForTimeout(100);
    ok(`[${tag}] Đã nạp 25 g, dăm 25/40`, /25\/40 g/.test(await p.textContent('main')));
    await p.click('[data-act="tSmoke"][data-v="seen"]'); await p.waitForTimeout(80);
    await p.clock.setFixedTime(new Date('2026-12-29T16:00:00+07:00')); await calm(p);
    ok(`[${tag}] Phút 60 hiện 4 điều kiện tiếp dăm`, !!(await p.$('#wc1')) && !!(await p.$('#wc4')));
    await p.click('[data-act="tWood"][data-n="2"]'); await p.waitForTimeout(100); ok(`[${tag}] Thiếu điều kiện → không tiếp`, /4 điều kiện/.test(await lastToast(p)));
    await p.click('[data-act="tWCheck"][data-v="wait"]'); await p.waitForTimeout(100);
    await p.clock.setFixedTime(new Date('2026-12-29T16:15:00+07:00')); await calm(p);
    ok(`[${tag}] Phút 75 kiểm lại lần cuối`, /Phút 75/.test(await p.textContent('main')));
    await p.click('[data-act="tWCheck"][data-v="skip"]'); await p.waitForTimeout(100);
    ok(`[${tag}] Bỏ lượt hai → hết nút tiếp dăm`, !(await p.$('[data-act="tWood"][data-n="2"]')) && /Đã bỏ lượt hai/.test(await p.textContent('main')));
    ok(`[${tag}] Nút lấy ra khoá khi chưa đo`, await p.$eval('[data-act="tMark"][data-k="out"]', e => e.disabled));
    await p.clock.setFixedTime(new Date('2026-12-29T17:30:00+07:00')); await calm(p);
    await p.fill('#tPr0', '62'); await p.fill('#tPr1', '76'); await p.click('[data-act="tProbe"]'); await p.waitForTimeout(120);
    ok(`[${tag}] 62°C → báo chưa được lấy ra, nút vẫn khoá`, /Chưa được lấy ra/.test(await p.textContent('main')) && await p.$eval('[data-act="tMark"][data-k="out"]', e => e.disabled));
    await p.clock.setFixedTime(new Date('2026-12-29T17:46:00+07:00')); await calm(p);
    await p.fill('#tPr0', '75'); await p.fill('#tPr1', '77'); await p.click('[data-act="tProbe"]'); await p.waitForTimeout(120);
    ok(`[${tag}] 75 / 77°C → Đạt đích, nút mở`, /Đạt đích/.test(await p.textContent('main')) && !(await p.$eval('[data-act="tMark"][data-k="out"]', e => e.disabled)));
    ok(`[${tag}] Bảng số đo lưu 2 lần`, (await p.$$('.card:has(h3:text("Số đo nhiệt tâm")) tbody tr')).length === 2);
    await setT(p, '2026-12-29T17:46'); await mark(p); ok(`[${tag}] Lấy ra → Nghỉ thịt`, (await curStep(p)) === 'rest');
    await p.clock.setFixedTime(new Date('2026-12-29T17:48:00+07:00')); await calm(p);
    await setT(p, '2026-12-29T17:48'); await mark(p); ok(`[${tag}] Nghỉ 2 phút → chặn`, (await curStep(p)) === 'rest' && /ít nhất 3/.test(await lastToast(p)));
    await p.clock.setFixedTime(new Date('2026-12-29T17:56:00+07:00')); await calm(p);
    await setT(p, '2026-12-29T17:56'); await mark(p); ok(`[${tag}] Nghỉ 10 phút → thái`, (await curStep(p)) === 'finish');
    ok(`[${tag}] Gợi ý sốt SC01 Mật Rừng`, /SC01 Mật Rừng/.test(await p.textContent('main')));
    await p.click('[data-act="tFin"][data-v="chill"]'); await p.waitForTimeout(80);
    await p.evaluate(() => { document.getElementById('tC57').value = '2026-12-29T18:00'; document.getElementById('tC21').value = '2026-12-29T19:30'; document.getElementById('tC5').value = '2026-12-29T22:00'; });
    await setT(p, '2026-12-29T18:00'); await mark(p); ok(`[${tag}] Làm lạnh đạt mốc 2 giờ / 6 giờ`, (await curStep(p)) === 'review');
    await p.selectOption('#tS_soi', '4'); await p.selectOption('#tS_loi', '3'); await p.fill('#tYield', '0,72');
    await p.click('[data-act="tReview"]'); await p.waitForTimeout(150);
    const sum = await p.textContent('main');
    ok(`[${tag}] Đóng phiếu: Đã xong, hiệu suất 72%, làm lạnh đạt`, /Đã xong/.test(sum) && /72%/.test(sum) && /Làm lạnh đạt/.test(sum));
    ok(`[${tag}] Phiếu đồng bộ lên máy chủ (loại trials)`, await p.evaluate(() => new Promise(r => setTimeout(r, 1200))).then(() => [...SRV.keys()].some(k => k.startsWith('trials|'))));
    // xoá + hoàn tác
    await p.click('[data-act="tDel"]'); await yes(p); await p.waitForSelector('[data-act="tTab"]');
    ok(`[${tag}] Xoá → vào mục Đã xoá`, /Đã xoá · 1/.test(await p.textContent('main')));
    await p.click('details.card summary'); await p.click('[data-act="tRestore"]'); await p.waitForTimeout(100); ok(`[${tag}] Khôi phục`, /Đã xong · 1/.test(await p.textContent('main')));
    ok(`[${tag}] Không đụng vị, mẻ, đơn`, before === await p.evaluate(() => JSON.stringify([Data.state.recipes, Data.state.batches.length, Data.state.orders.length])));
    if (mob) ok(`[${tag}] Không tràn ngang`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (shots) {
      await p.evaluate(() => { App.st.trial.tab = 'calc'; App.go('#/trial'); }); await p.waitForTimeout(250); await p.screenshot({ path: `/tmp/trial-calc-${w}.png`, fullPage: true });
      // phiếu đang ở tủ
      await p.evaluate(() => { const r = Smoke.A.create({ cut: 'G05', sm: 'SM04', kg: '1,5' }); const id = r.trial.id; ['base', 'hong', 'preheat'].forEach(k => Smoke.A.mark(id, k, { at: Data.nowLocal(), force: true })); Smoke.A.air(id, '118'); Smoke.A.mark(id, 'in', { surfaceOk: true, leavesOff: true, force: true }); Smoke.A.wood(id, 1, '25'); App.go('#/trial/' + id); });
      await p.waitForTimeout(250); await p.screenshot({ path: `/tmp/trial-run-${w}.png`, fullPage: true });
      await p.evaluate(() => App.go('#/today')); await p.waitForTimeout(250); await p.screenshot({ path: `/tmp/trial-today-${w}.png` });
    }
    await p.context().close();
  }
  } catch (e) { ok('Chạy hết kịch bản', false, e.message.split('\n')[0]); }
  ok('Không có lỗi JavaScript', errors.length === 0, errors.slice(0, 3).join(' | '));
  console.log(R.join('\n')); console.log(`\n${R.length - fails}/${R.length} PASS`); await b.close(); process.exit(fails ? 1 : 0);
})();
