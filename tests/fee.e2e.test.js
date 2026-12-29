// Kiểm thử chạy thật tab Phí gia công (BKN-GC-DK-01). Chạy máy chủ tĩnh cổng 8766 rồi: node tests/fee.e2e.test.js [shots]
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8766/index.html';
const PIN = { admin: process.env.KB_ADMIN_PIN || '1111', staff: process.env.KB_STAFF_PIN || '2222' };
const R = []; let fails = 0; const errors = [];
const ok = (n, c, i = '') => { if (!c) fails++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); };
const shots = process.argv[2] === 'shots';
async function open(b, w, h, mobile, role = 'admin') {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN' });
  await ctx.route('**/*', r => r.request().url().startsWith('http://localhost') ? r.continue() : r.abort());
  await ctx.route('https://wcpqfcqceewybftiedcb.supabase.co/**', r => { const fn = r.request().url().split('/rpc/')[1]; return r.fulfill({ json: fn === 'kb_login' ? role : { now: new Date().toISOString(), role, items: [] } }); });
  await ctx.clock.setFixedTime(new Date('2026-12-29T09:00:00+07:00'));
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errors.push('console: ' + m.text()); });
  await p.goto(BASE); await p.waitForSelector('h1');
  for (const k of PIN[role]) await p.click(`[data-pin="${k}"]`); await p.waitForSelector('.phero');
  return p;
}
const out = (p) => p.textContent('[data-feeout]');
const typ = async (p, sel, v) => { await p.fill(sel, v); await p.waitForTimeout(60); };
const yes = async (p) => { await p.waitForSelector('.dlg'); await p.click('.dlg [data-ok]'); await p.waitForTimeout(120); };

(async () => {
  const b = await chromium.launch();
  for (const [w, h, mob] of [[1440, 900, false], [390, 844, true]]) {
    const tag = w + 'px'; const p = await open(b, w, h, mob);
    const keep = await p.evaluate(() => JSON.stringify([Data.state.recipes, Data.state.products.map(x => [x.id, x.price]), Data.state.orders.map(o => o.lines.map(l => l.price))]));
    await p.evaluate(() => App.go('#/kitchen')); await p.waitForSelector('[data-act="kTab"][data-k="fee"]');
    await p.click('[data-act="kTab"][data-k="fee"]'); await p.waitForSelector('[data-feeout]');
    const main = await p.textContent('main');
    ok(`[${tag}] Tab Phí gia công: mã biểu phí, bản xem trước chưa áp, 4 mức + giá thử 30.000`, main.includes('BKN-GC-DK-01') && main.includes('Bản xem trước') && main.includes('Báo riêng') && main.includes('30.000'));
    ok(`[${tag}] Bảng chênh lệch: ba chỉ đen H01 → 40.000, đùi bê T06 báo riêng`, /40\.000/.test(await p.textContent('[data-feerow="m_bachi"]')) && /Báo riêng/.test(await p.textContent('[data-feerow="m_be_chan"]')));
    ok(`[${tag}] Mặc định H02 25 kg × 35.000 → dư 225.500, đạt 25%`, (await out(p)).includes('225.500') && (await p.getAttribute('[data-feestatus]', 'data-feestatus')) === 'ok', (await out(p)).slice(0, 160));
    await typ(p, '#fee_Q', '5');
    ok(`[${tag}] 5 kg → thiếu 242.500, chặn báo tự động, gợi ý trọn mẻ 560.000`, (await out(p)).includes('242.500') && (await p.getAttribute('[data-feestatus]', 'data-feestatus')) === 'block' && (await p.textContent('[data-feesolo]')).includes('560.000'));
    ok(`[${tag}] Hoà vốn 16 kg, biên 25% từ 25 kg, trần 26.250`, /16 kg\/mẻ/.test(await out(p)) && /25 kg\/mẻ/.test(await out(p)) && (await out(p)).includes('26.250'));
    await typ(p, '#fee_Q', '0,75'); ok(`[${tag}] 0,75 kg → phần tiền theo kg 26.250, không tự duyệt`, (await out(p)).includes('26.250') && (await p.getAttribute('[data-feestatus]', 'data-feestatus')) === 'block');
    await typ(p, '#fee_Q', ''); ok(`[${tag}] Thiếu Q → chặn tự chốt`, /Chặn tự chốt/.test(await out(p)));
    await typ(p, '#fee_Q', '20'); await p.check('[data-ch="feeSpecial"]'); await p.waitForTimeout(100);
    ok(`[${tag}] Thử 30.000 · 20 kg → còn 8.500, chưa đủ điều kiện giá riêng`, (await out(p)).includes('8.500') && /Chưa đủ điều kiện/.test(await out(p)) && (await p.isDisabled('#fee_P')));
    await p.uncheck('[data-ch="feeSpecial"]'); await p.waitForTimeout(80);
    await typ(p, '#fee_Q', '25'); await p.evaluate(() => { const d = document.querySelector('[data-feeadv]'); d.open = true; }); await typ(p, '#feeo_G', '18000');
    ok(`[${tag}] Gia vị thực 18.000 → 25 kg âm 74.500`, (await out(p)).includes('74.500') && (await p.getAttribute('[data-feestatus]', 'data-feestatus')) === 'block');
    await typ(p, '#feeo_G', '');
    await p.selectOption('#feeCut', 'H01'); await p.waitForTimeout(120); await typ(p, '#fee_Q', '20');
    ok(`[${tag}] H01 20 kg × 40.000 → dư 191.500, biên 23,94%, chủ bếp duyệt`, (await out(p)).includes('191.500') && (await out(p)).includes('23,94%') && (await p.getAttribute('[data-feestatus]', 'data-feestatus')) === 'review');
    await p.selectOption('#feeCut', 'B01'); await p.waitForTimeout(120);
    ok(`[${tag}] B01 báo riêng → không có giá, chặn cho tới khi nhập phí`, /báo riêng/i.test(await out(p)) && /Chặn tự chốt/.test(await out(p)));
    if (w === 1440) {
      await p.click('[data-act="feeApply"]'); await p.waitForTimeout(80);
      ok(`[${tag}] Áp mà chưa ghi người duyệt → báo lỗi`, !!(await p.$('#feeBy.err')) && !(await p.evaluate(() => Data.feeApplied())));
      await p.fill('#feeBy', 'Chủ bếp'); await p.click('[data-act="feeApply"]'); await yes(p);
      ok(`[${tag}] Xác nhận áp → đang dùng cho đơn mới, ghi người duyệt`, (await p.evaluate(() => Data.feeApplied() && Data.product('m_bachi').fee === 40000)) && /Chủ bếp/.test(await p.textContent('main')));
      const kept = await p.evaluate(() => JSON.stringify([Data.state.recipes, Data.state.products.map(x => [x.id, x.price]), Data.state.orders.map(o => o.lines.map(l => l.price))]));
      ok(`[${tag}] Giá bán, công thức và giá trên các đơn đã lưu không đổi`, kept === keep);
      if (shots) await p.screenshot({ path: '/tmp/shots/fee-' + tag + '.png', fullPage: true });
      // lên đơn: dòng của khách lấy phí mới + cảnh báo lô nhỏ
      await p.evaluate(() => App.go('#/order-new')); await p.waitForSelector('#fName');
      await p.fill('#fName', 'Hộ Đồng Kho'); await p.click('.dplus[data-act="fAddRec"][data-id="r_sm01"]'); await p.waitForSelector('#fM0');
      await p.selectOption('#fM0', 'm_bachi').catch(() => {}); await p.waitForTimeout(60);
      await p.click('[data-act="fOwner"][data-i="0"][data-v="CUSTOMER"]'); await p.waitForTimeout(60);
      await p.fill('#fKg0', '3'); await p.waitForTimeout(120);
      const pr = await p.inputValue('#fPr0'); const hint = await p.textContent('[data-hint="0"]');
      ok(`[${tag}] Dòng của khách: phí theo biểu phí, ghi mã, cảnh báo lô 3 kg dưới hoà vốn`, /^(40|35)\.000$/.test(pr) && hint.includes('BKN-GC-DK-01') && /dưới hoà vốn/.test(hint), pr + ' | ' + hint);
      await p.click('[data-act="kTab"]').catch(() => {});
      await p.evaluate(() => { App.dirty = false; App.go('#/kitchen'); }); await p.waitForSelector('[data-act="kTab"][data-k="fee"]'); await p.click('[data-act="kTab"][data-k="fee"]'); await p.waitForSelector('[data-act="feeRevert"]');
      await p.click('[data-act="feeRevert"]'); await yes(p);
      ok(`[${tag}] Quay về phí cũ`, await p.evaluate(() => !Data.feeApplied()));
    } else if (shots) await p.screenshot({ path: '/tmp/shots/fee-' + tag + '.png', fullPage: true });
    ok(`[${tag}] Không tràn ngang`, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await p.context().close();
  }
  // nhân viên: xem được, không có nút áp
  const s = await open(b, 1440, 900, false, 'staff');
  await s.evaluate(() => App.go('#/kitchen')); await s.waitForSelector('[data-act="kTab"][data-k="fee"]'); await s.click('[data-act="kTab"][data-k="fee"]'); await s.waitForSelector('[data-feeout]');
  ok('[nhân viên] Xem được biểu phí, không có nút áp; gọi thẳng hàm cũng bị chặn', !(await s.$('[data-act="feeApply"]')) && (await s.evaluate(() => { try { Actions.applyFeeTable('x'); return false; } catch (e) { return /admin/.test(e.message); } })));
  await b.close();
  ok('Không lỗi JavaScript', !errors.length, errors.join(' | '));
  console.log(R.join('\n')); console.log(`\n${R.length - fails}/${R.length} PASS`); process.exit(fails ? 1 : 0);
})();
