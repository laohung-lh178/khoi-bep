// Kiểm thử chạy thật chuông báo từng mốc. Chạy máy chủ tĩnh cổng 8766 rồi: node tests/alarm.e2e.test.js [shots]
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8766/index.html';
const R = []; let fails = 0; const errors = [];
const ok = (n, c, i = '') => { if (!c) fails++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); };
const shots = process.argv[2] === 'shots';
const PIN = process.env.KB_ADMIN_PIN || '1111';

(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, h, mob] of [[1440, 900, false], [390, 844, true]]) {
      const tag = w + 'px'; const SRV = {}; const calls = [];
      const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob, timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN', permissions: ['notifications'] });
      await ctx.route('**/*', r => r.request().url().startsWith('http://localhost') ? r.continue() : r.abort());
      await ctx.route('https://wcpqfcqceewybftiedcb.supabase.co/**', r => {
        const fn = r.request().url().split('/rpc/')[1]; const body = JSON.parse(r.request().postData() || '{}'); calls.push(fn);
        if (fn === 'kb_login') return r.fulfill({ json: 'admin' });
        if (fn === 'kb_alarms_set') { SRV[body.p_trial] = body.p_items; return r.fulfill({ json: body.p_items.length }); }
        if (fn === 'kb_push') return r.fulfill({ json: { now: new Date().toISOString(), saved: body.p_items.length, role: 'admin' } });
        return r.fulfill({ json: { now: new Date().toISOString(), role: 'admin', items: [] } });
      });
      await ctx.clock.install({ time: new Date('2026-12-28T12:00:00+07:00') });
      const p = await ctx.newPage();
      p.on('pageerror', e => errors.push(`[${tag}] pageerror: ${e.message}`));
      p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errors.push(`[${tag}] console: ${m.text()}`); });
      await p.addInitScript(() => { window.__notes = []; const orig = ServiceWorkerRegistration.prototype.showNotification; ServiceWorkerRegistration.prototype.showNotification = function (t, o) { window.__notes.push({ t, o }); return Promise.resolve(); }; window.Notification = class { constructor(t, o) { window.__notes.push({ t, o }); } static get permission() { return 'granted'; } static requestPermission() { return Promise.resolve('granted'); } }; });
      await p.goto(BASE); await p.waitForSelector('h1');
      for (const k of PIN) await p.click(`[data-pin="${k}"]`); await p.waitForSelector('.phero');
      await p.click('.qa-b[data-go="#/trial"]'); await p.waitForSelector('.alcard');
      ok(`[${tag}] Màn Xông thử có thẻ Chuông báo`, /Chuông báo từng mốc/.test(await p.textContent('.alcard')));
      ok(`[${tag}] Chưa có phiếu → hướng dẫn tạo phiếu`, /Chưa có mốc nào/.test(await p.textContent('.alcard')));
      // Thử chuông
      await p.click('[data-act="alTest"]'); await p.waitForSelector('#alarmov');
      ok(`[${tag}] Thử chuông → màn báo toàn màn hình`, /Chuông thử/.test(await p.textContent('#alarmov')));
      if (shots) await p.screenshot({ path: `/tmp/alarm-test-${w}.png` });
      await p.click('[data-act="alAck"]'); await p.waitForTimeout(100); ok(`[${tag}] Đã nhận → tắt màn báo`, !(await p.$('#alarmov')));
      // Tạo phiếu H01 và bắt đầu ướp lúc 12:00
      const id = await p.evaluate(() => { const r = Smoke.A.create({ cut: 'H01', sm: 'SM01', kg: 1, who: 'Hùng' }); Smoke.A.mark(r.trial.id, 'base', { at: '2026-12-28T12:00' }); App.go('#/trial/' + r.trial.id); return r.trial.id; });
      await p.waitForSelector('.alcard'); const card = await p.textContent('.alcard');
      ok(`[${tag}] Phiếu đang ướp: hiện mốc 22:00 trở tảng, 08:00 thêm hương`, /22:00\s*Trở tảng/.test(card) && /08:00\s*Thêm hương/.test(card), card.slice(0, 140));
      await p.evaluate(() => Alarm.pushServer()); await p.waitForTimeout(400);
      ok(`[${tag}] Gửi mốc lên máy chủ: 3 mốc (có báo trước 10 phút) giờ +07:00`, (SRV[id] || []).length === 3 && SRV[id].some(a => a.pre && a.at === '2026-12-29T07:50+07:00'), JSON.stringify((SRV[id] || []).map(a => a.at)));
      // 22:00 → chuông trở tảng
      await p.clock.setFixedTime(new Date('2026-12-28T22:00:20+07:00')); await p.evaluate(() => Alarm.tick()); await p.waitForSelector('#alarmov');
      ok(`[${tag}] 22:00 đổ chuông "Trở tảng"`, /Trở tảng/.test(await p.textContent('#alarmov')));
      ok(`[${tag}] Đồng thời gửi thông báo hệ thống (giữ trên màn hình)`, await p.evaluate(() => window.__notes.some(n => /Trở tảng/.test(n.t) && n.o.requireInteraction)));
      ok(`[${tag}] Tiêu đề trang nhấp nháy`, await p.evaluate(() => new Promise(r => setTimeout(() => r(/⏰/.test(document.title)), 1100))));
      // Báo lại 5 phút
      await p.click('[data-act="alSnooze"][data-m="5"]'); await p.waitForTimeout(100);
      ok(`[${tag}] Báo lại 5 phút → tắt chuông, mốc dời 22:05`, !(await p.$('#alarmov')) && await p.evaluate((i) => Smoke.alarms(Smoke.get(i)).find(a => a.key === 'flip').at === '2026-12-28T22:05', id));
      await p.clock.setFixedTime(new Date('2026-12-28T22:05:10+07:00')); await p.evaluate(() => Alarm.tick()); await p.waitForSelector('#alarmov');
      ok(`[${tag}] 22:05 kêu lại`, /Trở tảng/.test(await p.textContent('#alarmov')));
      await p.click('[data-act="alAck"]'); await p.waitForTimeout(200);
      ok(`[${tag}] Đã nhận → tắt, mốc trở tảng mất, ghi nhật ký`, !(await p.$('#alarmov')) && await p.evaluate((i) => !Smoke.alarms(Smoke.get(i)).some(a => a.key === 'flip') && Smoke.get(i).log.some(l => /Đã nhận chuông/.test(l.text)), id));
      // 07:50 báo trước (không đổ chuông liên tục)
      await p.clock.setFixedTime(new Date('2026-12-29T07:50:05+07:00')); await p.evaluate(() => Alarm.tick()); await p.waitForTimeout(150);
      ok(`[${tag}] 07:50 báo trước 10 phút: thông báo, không mở màn báo`, !(await p.$('#alarmov')) && await p.evaluate(() => window.__notes.some(n => /Còn 10 phút/.test(n.t))));
      // 08:00 thêm hương → ghi bước trong phiếu thì chuông tự tắt
      await p.clock.setFixedTime(new Date('2026-12-29T08:00:05+07:00')); await p.evaluate(() => Alarm.tick()); await p.waitForSelector('#alarmov');
      ok(`[${tag}] 08:00 đổ chuông "Thêm hương"`, /Thêm hương/.test(await p.textContent('#alarmov')));
      if (shots) { await p.waitForTimeout(500); await p.screenshot({ path: `/tmp/alarm-ring-${w}.png` }); }
      await p.evaluate((i) => { Smoke.A.mark(i, 'aroma', { at: '2026-12-29T08:00' }); Alarm.tick(); }, id); await p.waitForTimeout(150);
      ok(`[${tag}] Ghi xong bước trên máy khác/trong phiếu → chuông tự tắt`, !(await p.$('#alarmov')));
      await p.evaluate(() => Alarm.pushServer()); await p.waitForTimeout(400);
      ok(`[${tag}] Máy chủ nhận danh sách mới: chỉ còn mốc hong 12:00 (+ báo trước)`, (SRV[id] || []).map(a => a.at).join() === '2026-12-29T11:50+07:00,2026-12-29T12:00+07:00', JSON.stringify((SRV[id] || []).map(a => a.at)));
      // Đổi báo trước = Không
      await p.click('[data-act="alLead"][data-m="0"]'); await p.waitForTimeout(400);
      ok(`[${tag}] Tắt báo trước → máy chủ chỉ còn 1 mốc`, (SRV[id] || []).length === 1);
      // Hai phiếu cùng lúc
      const id2 = await p.evaluate(() => { const r = Smoke.A.create({ cut: 'G03', sm: 'SM02', kg: 1 }); Smoke.A.mark(r.trial.id, 'base', { at: '2026-12-29T08:00' }); return r.trial.id; });
      await p.clock.setFixedTime(new Date('2026-12-29T12:00:30+07:00')); await p.evaluate(() => Alarm.tick()); await p.waitForSelector('#alarmov');
      ok(`[${tag}] Hai phiếu tới giờ: báo một, ghi "còn 1 phiếu khác"`, /Còn 1 phiếu khác/.test(await p.textContent('#alarmov')));
      await p.click('[data-act="alAck"]'); await p.waitForTimeout(200);
      ok(`[${tag}] Nhận xong phiếu này → phiếu kia báo tiếp và mở đúng phiếu`, !!(await p.$('#alarmov')) && /#\/trial\//.test(await p.evaluate(() => location.hash)));
      await p.click('[data-act="alAck"]'); await p.waitForTimeout(200);
      ok(`[${tag}] Nhận hết → im`, !(await p.$('#alarmov')));
      // Xoá phiếu → máy chủ xoá mốc
      await p.evaluate((i) => { Smoke.A.remove(i); }, id2); await p.evaluate(() => Alarm.pushServer()); await p.waitForTimeout(400);
      ok(`[${tag}] Xoá phiếu → gửi danh sách rỗng lên máy chủ`, Array.isArray(SRV[id2]) && SRV[id2].length === 0);
      // Quá 3 giờ không đổ chuông nữa
      await p.clock.setFixedTime(new Date('2026-12-29T15:30:00+07:00')); await p.evaluate(() => Alarm.tick()); await p.waitForTimeout(100);
      ok(`[${tag}] Mốc đã quá 3 giờ: không đổ chuông, vẫn hiện trong phiếu`, !(await p.$('#alarmov')));
      if (mob) ok(`[${tag}] Không tràn ngang`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      if (shots) { await p.evaluate((i) => App.go('#/trial/' + i), id); await p.waitForTimeout(250); const el = await p.$('.alcard'); if (el) await el.screenshot({ path: `/tmp/alarm-card-${w}.png` }); }
      await ctx.close();
    }
  } catch (e) { ok('Chạy hết kịch bản', false, e.message.split('\n')[0]); }
  ok('Không có lỗi JavaScript', errors.length === 0, errors.slice(0, 3).join(' | '));
  console.log(R.join('\n')); console.log(`\n${R.length - fails}/${R.length} PASS`); await b.close(); process.exit(fails ? 1 : 0);
})();
