// Kiểm thử Sốt chấm SC01–SC03. Chạy: node tests/sauce.test.js
const S = require('../js/sauce.js');
const R = []; let f = 0; const ok = (n, c, i = '') => { if (!c) f++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); };
const near = (a, b, t = 1e-9) => Math.abs(a - b) <= t;
const need = (sh, name) => sh.rows.find(r => r.name === name).need;

ok('Nhập đủ 3 mã SC01–SC03, mỗi công thức tổng 100 g', S.SAUCES.map(s => s.id).join() === 'SC01,SC02,SC03' && S.SAUCES.every(s => near(s.ingredients.reduce((a, x) => a + x.g, 0), 100)));
ok('Chạy nhập lại 2 lần không tạo trùng', S.reload().length === 3 && S.importSauces(S.SOURCE, S.importSauces(S.SOURCE)).length === 3);
ok('Chỉ SC03 có bước bù nước bay hơi', S.SAUCES.filter(s => s.evap).map(s => s.id).join() === 'SC03');

// 1. SC01, 0,75 kg
const t1 = S.targetG({ mode: 'mass', value: '0,75', unit: 'kg' }); const t1b = S.targetG({ mode: 'mass', value: '0.75', unit: 'kg' });
const s1 = S.sheet('SC01', t1.g);
ok('SC01 0,75 kg (và 0.75 kg) → 750 g', t1.g === 750 && t1b.g === 750);
ok('SC01 750 g: 225 g mật ong, 3,75 g mắc khén', near(need(s1, 'Mật ong rừng'), 225) && near(need(s1, 'Mắc khén'), 3.75));
ok('Tổng phiếu cân = khối lượng mục tiêu', near(s1.total, 750, 1e-9));
// 2. SC02, 10 hũ × 30 g
const t2 = S.targetG({ mode: 'jar', jars: '10', jarG: '30' }); const s2 = S.sheet('SC02', t2.g);
ok('SC02 10 hũ × 30 g → 300 g, 4,5 g mắc khén, 1,5 g hạt dổi', t2.g === 300 && near(need(s2, 'Mắc khén'), 4.5) && near(need(s2, 'Hạt dổi'), 1.5));
// 3. SC03, 1 kg + bù bay hơi
const s3 = S.sheet('SC03', S.targetG({ mode: 'mass', value: '1', unit: 'kg' }).g); const e3 = S.evapFix('SC03', 1000, '976');
ok('SC03 1 kg → 380 g nước ép quýt, 10 g bột bắp', near(need(s3, 'Nước ép quýt'), 380) && near(need(s3, 'Bột bắp'), 10));
ok('SC03 mất 24 g do bay hơi → bù 24 g', e3.ok && near(e3.add, 24));
ok('SC03 không thiếu → không bù', S.evapFix('SC03', 1000, '1000').add === 0 && S.evapFix('SC03', 1000, '1003').over === 3);
ok('SC01, SC02 không có bước bù nước', !S.evapFix('SC01', 100, '90').ok && !S.evapFix('SC02', 100, '90').ok);
// 4. mỗi vị 100 g, danh sách mua chung
const items = ['SC01', 'SC02', 'SC03'].map(id => ({ id, g: 100 })); const L = S.buyList(items); const b = (n) => L.find(x => x.name === n).need;
ok('Mỗi vị 100 g → tổng 300 g', items.reduce((a, x) => a + x.g, 0) === 300 && near(L.reduce((a, x) => a + x.need, 0), 300));
ok('Danh sách mua: 45 g mật ong rừng, 27 g mù tạt Dijon', near(b('Mật ong rừng'), 45) && near(b('Mù tạt Dijon'), 27));
ok('Cộng đúng tên trùng khớp: Mắc khén 0,5 + 1,5 = 2; Muối biển 0,5 + 1 + 0,5 = 2; "Tỏi" khác "Tỏi nghiền"', near(b('Mắc khén'), 2) && near(b('Muối biển'), 2) && near(b('Tỏi'), 6) && near(b('Tỏi nghiền'), 2));
// 5. chia hũ
const j = S.jars('291', '30');
ok('Thực thu 291 g, hũ 30 g → 9 hũ đầy, dư 21 g', j.full === 9 && j.rest === 21);
ok('Thực thu 300 g hũ 30 g → 10 hũ dư 0; 0,3 kg tính bằng g riêng', S.jars('300', '30').full === 10 && S.jars('300', '30').rest === 0);
ok('Chia hũ lẻ thập phân: 100 g hũ 0,1 → 1000 hũ (không sai số dấu phẩy động)', S.jars('100', '0,1').full === 1000);

// Kiểm tra dữ liệu nhập
const bad = (inp) => !S.targetG(inp).ok;
ok('Chặn ô trống, số 0, số âm, chữ', bad({ mode: 'mass', value: '', unit: 'g' }) && bad({ mode: 'mass', value: '0', unit: 'g' }) && bad({ mode: 'mass', value: '-5', unit: 'g' }) && bad({ mode: 'mass', value: 'abc', unit: 'g' }));
ok('Chặn giá trị không hữu hạn (Infinity, 1e999, NaN)', bad({ mode: 'mass', value: 'Infinity', unit: 'g' }) && bad({ mode: 'mass', value: '1e999', unit: 'kg' }) && bad({ mode: 'mass', value: 'NaN', unit: 'g' }) && bad({ mode: 'mass', value: '9'.repeat(400), unit: 'kg' }));
ok('Chặn số hũ lẻ (10,5 hũ) và số hũ 0', bad({ mode: 'jar', jars: '10,5', jarG: '30' }) && /nguyên/.test(S.targetG({ mode: 'jar', jars: '10.5', jarG: '30' }).error) && bad({ mode: 'jar', jars: '0', jarG: '30' }));
ok('Chặn gam mỗi hũ trống / 0; hũ tùy chỉnh 45 g chạy được', bad({ mode: 'jar', jars: '4', jarG: '' }) && bad({ mode: 'jar', jars: '4', jarG: '0' }) && S.targetG({ mode: 'jar', jars: '4', jarG: '45' }).g === 180);
ok('Chặn số chưa rõ "1,000.5"', bad({ mode: 'mass', value: '1,000.5', unit: 'g' }));
ok('Chia hũ chặn thực thu 0 / trống', !S.jars('0', '30').ok && !S.jars('', '30').ok && !S.jars('291', '0').ok);

// Độ chia cân, không làm tròn về 0
const tiny = S.sheet('SC01', 0.05, 1);
ok('Lượng nhỏ hơn độ chia được cảnh báo, giữ số gốc khác 0', tiny.small === tiny.rows.length && tiny.rows.every(r => r.need > 0) && near(need(tiny, 'Mắc khén'), 0.00025, 1e-12));
const s100 = S.sheet('SC01', 100, 1);
ok('100 g SC01, cân 1 g → cảnh báo mắc khén 0,5 g và muối 0,5 g', s100.rows.filter(r => r.small).map(r => r.name).join() === 'Mắc khén,Muối biển');
ok('Cân 0,01 g → không cảnh báo ở mẻ 100 g', S.sheet('SC01', 100, 0.01).small === 0);
ok('Bước pha không đổi theo khối lượng', S.sheet('SC03', 5000).sauce.steps.join() === S.sauce('SC03').steps.join() && /3–5 phút cho mẻ 100 g/.test(S.sauce('SC03').steps[1]));

console.log(R.join('\n')); console.log(`\n${R.length - f}/${R.length} đạt`); process.exit(f ? 1 : 0);
