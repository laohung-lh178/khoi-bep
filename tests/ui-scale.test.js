const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8766/index.html'; /* Kiểm bố cục khi máy phóng to chữ: node tests/ui-scale.test.js [shots] */
const SCALE = (k) => `(() => { const k = ${k}; const els = [...document.querySelectorAll('body *')]; const fs = els.map(e => parseFloat(getComputedStyle(e).fontSize)); els.forEach((e, i) => { e.style.setProperty('font-size', (fs[i] * k) + 'px', 'important'); }); })()`;
const CHECK = `(() => { const W = innerWidth; const out = [];
  if (document.documentElement.scrollWidth > W + 1) { [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return e.offsetParent && r.width && r.right > W + 1 && !e.closest('.hscroll,.tw,.seg:not(.wrapseg),.ktabs,.month,.ov-g'); }).slice(0, 5).forEach(e => out.push('TRÀN NGANG: ' + e.tagName + '.' + [...e.classList].join('.') + ' "' + e.textContent.trim().slice(0, 30) + '"')); }
  document.querySelectorAll('.btn, .pill, .chip, .seg button, .kcode, .tabbar a, .qa-b, .icon-btn, .dplus').forEach(e => { if (!e.offsetParent) return; const cs = getComputedStyle(e); if (cs.textOverflow === 'ellipsis') return;
    if (e.scrollWidth > e.clientWidth + 2) out.push('CẮT NGANG: ' + e.className + ' "' + e.textContent.trim().slice(0, 30) + '" ' + e.scrollWidth + '>' + e.clientWidth);
    if (e.scrollHeight > e.clientHeight + 3 && cs.overflowY !== 'visible') out.push('CẮT DỌC: ' + e.className + ' "' + e.textContent.trim().slice(0, 30) + '"'); });
  document.querySelectorAll('.btn, .chip, .seg button, .pill').forEach(e => { if (!e.offsetParent) return; const words = e.textContent.trim().split(/\\s+/).filter(Boolean); const lh = parseFloat(getComputedStyle(e).lineHeight) || 20; const lines = Math.round((e.getBoundingClientRect().height - 16) / lh); if (words.length && lines > Math.max(2, Math.ceil(words.length / 1.5))) out.push('GÃY TỪNG CHỮ: "' + e.textContent.trim().slice(0, 40) + '" ' + lines + ' dòng'); });
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, cnt = 0;
  while ((n = tw.nextNode()) && cnt < 4000) { cnt++; const el = n.parentElement; if (!el || !el.offsetParent || el.closest('.sheet,.toast,.hud,[aria-hidden=true]')) continue; const re = /[^\\s]{2,}/g; let m;
    while ((m = re.exec(n.textContent))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const rects = [...r.getClientRects()].filter(x => x.width > 0); if (!/[–°]/.test(m[0]) && rects.length > 1 && Math.abs(rects[0].top - rects[rects.length - 1].top) > 4) { out.push('BẺ GIỮA CHỮ: "' + m[0] + '" trong ' + el.tagName + '.' + [...el.classList].join('.')); } } }
  return [...new Set(out)]; })()`;
(async () => {
  const b = await chromium.launch(); const routes = ['today', 'orders', 'order-new', 'batches', 'calendar', 'kitchen', 'kitchen:calc', 'kitchen:sauce', 'kitchen:sauce3', 'kitchen:flow', 'kitchen:ingredients', 'kitchen:products', 'kitchen:customers', 'kitchen:data', 'kitchen:guide', 'kitchen:cuts', 'kitchen:price', 'kitchen:fee', 'recipe/r_sm02', 'recipe/r_sm05', 'BATCH', 'BATCHDOING', 'ORDER', 'trial', 'trial:calc', 'trial:cuts', 'trial:guide', 'TRIAL'];
  const shots = process.argv[2] === 'shots';
  let total = 0;
  for (const [w, k] of [[360, 1], [320, 1.3], [390, 1.3], [390, 1.6], [280, 1], [768, 1.3], [1280, 1.6]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1 }); await ctx.clock.setFixedTime(new Date('2026-12-08T08:00:00+07:00'));
    await ctx.route('https://wcpqfcqceewybftiedcb.supabase.co/**', r => { const fn = r.request().url().split('/rpc/')[1]; return r.fulfill({ json: fn === 'kb_login' ? 'admin' : { now: new Date().toISOString(), items: [] } }); });
    await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE); await p.evaluate(SCALE(k)); const lockIss = await p.evaluate(CHECK); if (shots) await p.screenshot({ path: `/tmp/ts-${w}-${k}-lock.png` });
    if (lockIss.length) { console.log(`[${w}px ×${k}] lock`); lockIss.forEach(x => console.log('   ' + x)); total += lockIss.length; }
    await p.reload(); for (const c of '1111') await p.click(`[data-pin="${c}"]`); await p.waitForSelector('.phero');
    for (const r of routes) {
      let url = r;
      if (r === 'BATCH') url = 'batch/' + await p.evaluate(() => Data.liveBatches().find(x => x.status === 'planned').id);
      if (r === 'BATCHDOING') url = 'batch/' + await p.evaluate(() => (Data.liveBatches().find(x => x.status === 'doing') || Data.liveBatches()[0]).id);
      if (r === 'TRIAL') url = 'trial/' + await p.evaluate(() => { let t = Smoke.list()[0]; if (!t) { t = Smoke.A.create({ cut: 'G05', sm: 'SM04', kg: '1,5' }).trial; ['base', 'hong', 'preheat'].forEach(k => Smoke.A.mark(t.id, k, { force: true })); Smoke.A.air(t.id, '118'); Smoke.A.mark(t.id, 'in', { surfaceOk: true, leavesOff: true, force: true }); Smoke.A.wood(t.id, 1, '25'); } return t.id; });
      if (r === 'ORDER') url = 'order/' + await p.evaluate(() => Data.liveOrders()[0].id);
      const [route, tab] = url.split(':');
      await p.goto(BASE + '#/' + route); await p.reload(); await p.waitForSelector('main'); await p.waitForTimeout(200);
      if (tab) { await p.evaluate((t) => { if (t === 'sauce3') { t = 'sauce'; const s = App.st.sauce; s.sel = ['SC01', 'SC02', 'SC03']; s.f.SC02 = { mode: 'jar', jars: '10', jarG: '30', value: '300', unit: 'g', pot: '', actual: '291' }; s.f.SC03 = { mode: 'mass', value: '1', unit: 'kg', jars: '10', jarG: '30', pot: '976', actual: '991' }; } if (location.hash.startsWith('#/trial')) App.st.trial.tab = t; else App.st.kitchen.tab = t; App.refresh(); }, tab); await p.waitForTimeout(120); }
      if (r === 'order-new') { await p.click('.dplus[data-act="fAddRec"][data-id="r_sm02"]'); await p.fill('#fKg0', '1,5'); await p.waitForTimeout(80); }
      await p.evaluate(SCALE(k)); await p.waitForTimeout(60);
      const iss = await p.evaluate(CHECK);
      if (iss.length) { console.log(`[${w}px ×${k}] ${r}`); iss.slice(0, 8).forEach(x => console.log('   ' + x)); total += iss.length; }
      if (shots && [[390, 1.3], [320, 1.3], [390, 1.6]].some(([a, c]) => a === w && c === k)) await p.screenshot({ path: `/tmp/ts-${w}-${k}-${r.replace(/[/:]/g, '_')}.png`, fullPage: true });
    }
    if (errs.length) console.log('JS ERR', errs);
    await ctx.close();
  }
  console.log('TỔNG VẤN ĐỀ:', total); await b.close();
})();
