// Kiểm thử chạy thật màn Sốt chấm. Chạy máy chủ tĩnh cổng 8766 rồi: node tests/sauce.e2e.test.js [shots]
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8766/index.html';
const R = []; let fails = 0; const errors = [];
const ok = (n, c, i = '') => { if (!c) fails++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); };
const shots = process.argv[2] === 'shots';
async function open(b, w, h, mobile) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN' });
  await ctx.route('**/*', r => r.request().url().startsWith('http://localhost') ? r.continue() : r.abort());
  await ctx.route('https://wcpqfcqceewybftiedcb.supabase.co/**', r => { const fn = r.request().url().split('/rpc/')[1]; return r.fulfill({ json: fn === 'kb_login' ? 'admin' : { now: new Date().toISOString(), role: 'admin', items: [] } }); });
  await ctx.clock.setFixedTime(new Date('2026-12-16T13:00:00+07:00'));
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errors.push('console: ' + m.text()); });
  await p.goto(BASE); await p.waitForSelector('h1');
  for (const k of '1111') await p.click(`[data-pin="${k}"]`); await p.waitForSelector('.phero');
  return p;
}
const cell = (p, sel, name) => p.evaluate(([sel, name]) => { const tr = [...document.querySelectorAll(sel + ' tbody tr')].find(r => r.querySelector('td').firstChild.textContent.trim() === name); return tr ? tr.lastElementChild.textContent.trim() : null; }, [sel, name]);
const out = (id) => `[data-scout="${id}"]`;
const typ = async (p, sel, v) => { await p.fill(sel, ''); if (v) await p.type(sel, v); await p.waitForTimeout(60); };

(async () => {
  const b = await chromium.launch();
  for (const [w, h, mob] of [[1440, 900, false], [390, 844, true]]) {
    const tag = w + 'px'; const p = await open(b, w, h, mob);
    const before = await p.evaluate(() => JSON.stringify([Data.state.recipes, Data.state.products, Data.state.ingredients]));
    await p.evaluate(() => App.go('#/kitchen')); await p.waitForSelector('[data-act="kTab"][data-k="sauce"]');
    await p.click('[data-act="kTab"][data-k="sauce"]'); await p.waitForSelector('.scpick');
    ok(`[${tag}] Tab Sốt chấm hiện 3 vị kèm hương vị và món hợp`, (await p.$$('.scopt')).length === 3 && (await p.textContent('.scpick')).includes('Ba chỉ, heo đen'));
    ok(`[${tag}] Mặc định SC01 300 g, có 5 bước pha`, (await cell(p, out('SC01'), 'Mật ong rừng')) === '90 g' && (await p.$$('[data-sc="SC01"] .scsteps li')).length === 5);
    // 1. 0,75 kg
    await p.click('[data-act="scUnit"][data-id="SC01"][data-v="kg"]'); await typ(p, '#scm_SC01', '0,75');
    ok(`[${tag}] SC01 0,75 kg → 225 g mật ong, 3,75 g mắc khén`, (await cell(p, out('SC01'), 'Mật ong rừng')) === '225 g' && (await cell(p, out('SC01'), 'Mắc khén')) === '3,75 g');
    await typ(p, '#scm_SC01', '0.75'); ok(`[${tag}] Gõ 0.75 kg cũng ra 750 g`, (await p.textContent(out('SC01') + ' .flowrow')).includes('750 g'));
    ok(`[${tag}] Con trỏ vẫn ở ô đang nhập`, await p.evaluate(() => document.activeElement && document.activeElement.id === 'scm_SC01'));
    for (const [v, why] of [['', 'ô trống'], ['0', 'số 0'], ['-1', 'số âm'], ['abc', 'chữ']]) { await typ(p, '#scm_SC01', v); ok(`[${tag}] Chặn ${why}: báo lỗi, ẩn phiếu cân`, (await p.textContent('[data-scerr="SC01"]')).length > 3 && !(await p.$(out('SC01') + ' table'))); }
    await typ(p, '#scm_SC01', '100'); await p.click('[data-act="scUnit"][data-id="SC01"][data-v="g"]');
    ok(`[${tag}] 100 g, cân 1 g → cảnh báo 2 nguyên liệu nhỏ hơn độ chia`, (await p.textContent(out('SC01'))).includes('2 nguyên liệu nhỏ hơn độ chia'));
    await p.click('[data-act="scStep"][data-v="0.01"]'); ok(`[${tag}] Cân 0,01 g → hết cảnh báo`, !(await p.textContent(out('SC01'))).includes('nhỏ hơn độ chia'));
    await p.click('[data-act="scStep"][data-v="1"]');
    // 2. SC02 10 hũ × 30 g
    await p.click('[data-act="scPick"][data-id="SC02"]'); await p.click('[data-act="scMode"][data-id="SC02"][data-v="jar"]');
    await typ(p, '#scn_SC02', '10'); await p.click('[data-act="scJar"][data-id="SC02"][data-v="30"]');
    ok(`[${tag}] SC02 10 hũ × 30 g → 300 g, 4,5 g mắc khén, 1,5 g hạt dổi`, (await p.textContent(out('SC02') + ' .flowrow')).includes('300 g') && (await cell(p, out('SC02'), 'Mắc khén')) === '4,5 g' && (await cell(p, out('SC02'), 'Hạt dổi')) === '1,5 g');
    await typ(p, '#scn_SC02', '10,5'); ok(`[${tag}] Chặn số hũ lẻ`, /nguyên/.test(await p.textContent('[data-scerr="SC02"]')));
    await typ(p, '#scn_SC02', '10');
    await p.click('[data-act="scJar"][data-id="SC02"][data-v="custom"]'); await typ(p, '#scjg_SC02', '45');
    ok(`[${tag}] Hũ tùy chỉnh 45 g × 10 → 450 g`, (await p.textContent(out('SC02') + ' .flowrow')).includes('450 g'));
    await p.click('[data-act="scJar"][data-id="SC02"][data-v="30"]');
    ok(`[${tag}] SC01, SC02 không có bước bù nước`, !(await p.$('[data-scev="SC01"]')) && !(await p.$('[data-scev="SC02"]')));
    // 3. SC03 1 kg + bù bay hơi
    await p.click('[data-act="scPick"][data-id="SC03"]'); await p.click('[data-act="scQuick"][data-id="SC03"][data-v="1"]');
    ok(`[${tag}] SC03 1 kg → 380 g nước ép quýt, 10 g bột bắp`, (await cell(p, out('SC03'), 'Nước ép quýt')) === '380 g' && (await cell(p, out('SC03'), 'Bột bắp')) === '10 g');
    await typ(p, '#scp_SC03', '976'); ok(`[${tag}] SC03 trong nồi 976 g → bù 24 g nước`, (await p.textContent('[data-scev="SC03"]')).includes('Bù 24 g'));
    // 4. mỗi vị 100 g → danh sách mua chung
    await typ(p, '#scm_SC01', '100'); await p.click('[data-act="scMode"][data-id="SC02"][data-v="mass"]'); await typ(p, '#scm_SC02', '100'); await p.click('[data-act="scUnit"][data-id="SC03"][data-v="g"]'); await typ(p, '#scm_SC03', '100');
    ok(`[${tag}] Mỗi vị 100 g → tổng 300 g, mua 45 g mật ong rừng, 27 g Dijon`, (await p.textContent('[data-scbuy]')).includes('tổng 300 g') && (await cell(p, '[data-scbuy]', 'Mật ong rừng')) === '45 g' && (await cell(p, '[data-scbuy]', 'Mù tạt Dijon')) === '27 g');
    ok(`[${tag}] Phiếu cân riêng từng vị vẫn hiện`, (await p.$$('[data-scout] table')).length === 3);
    // 5. chia hũ
    await typ(p, '#sca_SC01', '291'); const y = await p.textContent('[data-scy="SC01"]');
    ok(`[${tag}] Thực thu 291 g, hũ 30 g → 9 hũ đầy, dư 21 g`, /9 hũ/.test(y) && /Dư\s*21 g/.test(y), y);
    ok(`[${tag}] Không đổi dữ liệu ướp thịt (vị, món, gia vị)`, before === await p.evaluate(() => JSON.stringify([Data.state.recipes, Data.state.products, Data.state.ingredients])));
    if (mob) ok(`[${tag}] Không tràn ngang trên điện thoại`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (shots) await p.screenshot({ path: `/tmp/sauce-${w}.png`, fullPage: true });
    await p.context().close();
  }
  ok('Không có lỗi JavaScript', errors.length === 0, errors.slice(0, 3).join(' | '));
  console.log(R.join('\n')); console.log(`\n${R.length - fails}/${R.length} PASS`); await b.close(); process.exit(fails ? 1 : 0);
})();
