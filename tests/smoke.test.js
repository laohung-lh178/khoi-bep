// Kiểm thử Xông thử 1 kg (bản 27/12/2026). Chạy: node tests/smoke.test.js
const { Data } = require('../js/data.js');
const S = require('../js/smoke.js');
const R = []; let f = 0; const ok = (n, c, i = '') => { if (!c) f++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); };
const near = (a, b, t = 1e-9) => Math.abs(a - b) <= t;
let NOW = '2026-12-28T12:00'; S.setClock(() => NOW); Data.setClock('2026-12-28T12:00:00+07:00');
Data.load();
const need = (r, key) => { const x = r.base.concat(r.aroma).find(y => y.key === key); return x ? x.need : 0; };

/* Dữ liệu */
ok('31 quy cách, đúng 7 nhóm', S.CUTS.length === 31 && Object.keys(S.GROUPS).length === 7);
ok('Mã quy cách không trùng', new Set(S.CUTS.map(c => c.code)).size === 31);
ok('Mọi quy cách có mức dăm ≤ 40 g và cài ≤ 120°C', S.CUTS.every(c => c.wood.every(w => w > 0 && w <= 40) && c.setC <= 120 && c.setC >= 110));
ok('Mọi quy cách (trừ xương) có điểm đo', S.CUTS.filter(c => c.base !== 'B').every(c => c.probes.length > 0));
ok('Nguyên con / bổ bướm đo 6 điểm (ức, đùi, gốc cánh cả hai bên)', ['G04', 'G05', 'V03'].every(k => S.cut(k).probes.length === 6));

/* 1.3 H01 SM01: tổng ướp 30 g */
const h = S.spice('H01', 'SM01', 1, 1);
ok('H01 SM01 1 kg: nền 12 + 4 + 6 + 1,5 + 1 = 24,5 g', near(h.baseTotal, 24.5));
ok('H01 SM01 1 kg: hương 5,5 g, tổng 30 g', near(h.aromaTotal, 5.5) && near(h.total, 30));
ok('H01 SM01: dăm 40 g = nạp đầu 25 + dự phòng 15', h.wood.max === 40 && h.wood.first === 25 && h.wood.reserve === 15);
/* 2.1 ví dụ */
const f1 = S.spice('F01', 'SM04', 0.75, 1);
ok('0,75 kg F01 × SM04: muối 6, đường 2,25, mắm 3, tỏi 0,6, hành 0,375', near(need(f1, 'salt'), 6) && near(need(f1, 'sugar'), 2.25) && near(need(f1, 'mam'), 3) && near(need(f1, 'garlic'), 0.6, 1e-9) && near(need(f1, 'shallot'), 0.375));
ok('0,75 kg F01 × SM04: lá mắc mật 0,9 g, dăm 10 g', near(need(f1, 'macmat'), 0.9, 1e-9) && f1.wood.max === 10 && f1.wood.reserve === 0);
const g5 = S.spice('G05', 'SM04', 1.5, 1);
ok('1,5 kg G05 × SM04: muối 13,5, đường 4,5, mắm 7,5, tỏi 1,8, hành 1,2', [['salt', 13.5], ['sugar', 4.5], ['mam', 7.5], ['garlic', 1.8], ['shallot', 1.2]].every(([k, v]) => near(need(g5, k), v, 1e-9)));
ok('1,5 kg G05 × SM04: lá 2,4, ớt bột 0,96, ớt vảy 0,36, dăm 25 g một lượt', near(need(g5, 'macmat'), 2.4, 1e-9) && near(need(g5, 'otbot'), 0.96, 1e-9) && near(need(g5, 'otvay'), 0.36, 1e-9) && g5.wood.max === 25 && g5.wood.reserve === 0);
/* 3.3 phiếu H02 bốn thanh 250 g */
const bar = (sm) => S.spice('H02', sm, 0.25, 1);
ok('Thanh H02 250 g: nền 3 / 1 / 1,5 / 0,375 / 0,25', [['salt', 3], ['sugar', 1], ['mam', 1.5], ['garlic', 0.375], ['shallot', 0.25]].every(([k, v]) => near(need(bar('SM01'), k), v)));
ok('Thanh SM01: mắc khén 0,375 · dổi 0,125 · tiêu 0,375 · ớt 0,1 · quýt 0,075 · riềng 0,125 · sả 0,2', [['mackhen', 0.375], ['doi', 0.125], ['tieuden', 0.375], ['otbot', 0.1], ['quyt', 0.075], ['rieng', 0.125], ['sa', 0.2]].every(([k, v]) => near(need(bar('SM01'), k), v)));
ok('Thanh SM02: mật ong 3 g, bột quýt 0,3 g', near(need(bar('SM02'), 'mat'), 3) && near(need(bar('SM02'), 'quyt'), 0.3));
ok('Thanh SM03: ớt bột 0,625 · lá nguyệt quế 0,05 · paprika 0,5', near(need(bar('SM03'), 'otbot'), 0.625) && near(need(bar('SM03'), 'nguyetque'), 0.05) && near(need(bar('SM03'), 'paprika'), 0.5));
ok('Thanh SM04: lá mắc mật 0,5 · ớt vảy 0,075', near(need(bar('SM04'), 'macmat'), 0.5) && near(need(bar('SM04'), 'otvay'), 0.075, 1e-12));
ok('Mẻ so bốn vị H02: mức chung thấp nhất = 20 g một lần', Math.min(...S.VIBE_KEYS.map(k => S.woodFor('H02', k).max)) === 20);
/* Mức cay chỉ đổi ớt */
const z = S.spice('H01', 'SM03', 1, 0), z15 = S.spice('H01', 'SM03', 1, 1.5);
ok('Mức cay 0: bỏ ớt bột, ớt vảy; tiêu và mắc khén giữ nguyên', need(z, 'otbot') === 0 && need(z, 'otvay') === 0 && near(need(z, 'tieuden'), 2) && near(need(z, 'mackhen'), 1));
ok('Mức cay 1,5×: ớt bột 3,75 g, ớt vảy 1,5 g', near(need(z15, 'otbot'), 3.75) && near(need(z15, 'otvay'), 1.5));
ok('Chặn mức cay khác 0 / 0,5 / 1 / 1,5 và kg ≤ 0', !S.spice('H01', 'SM01', 1, 2).ok && !S.spice('H01', 'SM01', 0, 1).ok && !S.spice('H01', 'SM01', -1, 1).ok);
/* Xương: 25% hương, không nền */
const b1 = S.spice('B01', 'SM02', 1, 1);
ok('B01: không muối, mắm, đường; hương × 0,25; mật cho lúc nêm', b1.base.length === 0 && near(need(b1, 'mat'), 3) && b1.toPot && b1.honeyLater);
/* Chia dăm 3.3 */
ok('Chia dăm: 10–25 → 0 dự phòng; 30 → 20 + 10; 35 → 25 + 10; 40 → 25 + 15', [10, 15, 20, 25].every(m => S.woodSplit(m).reserve === 0 && S.woodSplit(m).first === m) && S.woodSplit(30).first === 20 && S.woodSplit(30).reserve === 10 && S.woodSplit(35).first === 25 && S.woodSplit(35).reserve === 10 && S.woodSplit(40).reserve === 15);
ok('Dăm không nhân theo kg', S.spice('H01', 'SM01', 2, 1).wood.max === S.spice('H01', 'SM01', 1, 1).wood.max);

/* 1.2 Lịch mẫu */
const sc = S.schedule('H01', '2026-12-28T12:00', null, 'SM01'); const ev = (k) => (sc.events.find(e => e.key === k) || {}).at;
ok('Lịch H01: trở tảng 22h, thêm hương 08h ngày 2, hong 12h, kiểm 14h', ev('flip') === '2026-12-28T22:00' && ev('aroma') === '2026-12-29T08:00' && ev('hong') === '2026-12-29T12:00' && ev('hongcheck') === '2026-12-29T14:00');
ok('Lịch H01: làm nóng 14h30, vào tủ 15h, phút 60 = 16h, phút 75 = 16h15', ev('preheat') === '2026-12-29T14:30' && ev('in') === '2026-12-29T15:00' && ev('w60') === '2026-12-29T16:00' && ev('w75') === '2026-12-29T16:15');
ok('Lịch H01: 27 giờ chuẩn bị lạnh, lấy ra khoảng 17h–19h', sc.prepMin === 27 * 60 && sc.outLo === '2026-12-29T17:00' && sc.outHi === '2026-12-29T19:00');
ok('Quy cách không có dăm dự phòng thì không nhắc phút 60/75', !S.schedule('F01', '2026-12-28T12:00', null, 'SM04').events.some(e => e.key === 'w60'));
ok('Khung ướp H01: nền 18–24 giờ, hương 4–6 giờ; sai khung bị chặn', S.planCheck('H01', { baseMin: 20 * 60, aromaMin: 4 * 60, hongMin: 3 * 60 }).length === 0 && S.planCheck('H01', { baseMin: 17 * 60, aromaMin: 4 * 60, hongMin: 3 * 60 }).length === 1 && S.planCheck('H01', { baseMin: 20 * 60, aromaMin: 4 * 60, hongMin: 5 * 60 }).length === 1);

/* Phiếu H01 trọn vòng */
const A = S.A; const at = (d, t) => '2026-12-' + d + 'T' + t;
ok('Tạo phiếu: chặn kg 0, kg > 5, cài 125°C', !A.create({ cut: 'H01', sm: 'SM01', kg: '0' }).ok && !A.create({ cut: 'H01', sm: 'SM01', kg: '6' }).ok && !A.create({ cut: 'H01', sm: 'SM01', kg: '1', setC: 125 }).ok);
const c1 = A.create({ cut: 'H01', sm: 'SM01', kg: '1', who: 'Hùng' }); const id = c1.trial.id;
ok('Tạo phiếu MT001, mặc định cài 115°C, lịch 20 + 4 + 3 giờ', c1.ok && c1.trial.code === 'MT001' && c1.trial.setC === 115 && c1.trial.plan.baseMin === 1200 && Data.state.trials.length === 1);
ok('Làm theo thứ tự: chưa ướp thì không hong được', !A.mark(id, 'hong', { at: at(28, '12:00') }).ok);
ok('Bắt đầu ướp nền', A.mark(id, 'base', { at: at(28, '12:00') }).ok && S.current(S.get(id)).key === 'aroma');
ok('Sửa vị sau khi đã ướp bị chặn', !A.update(id, { sm: 'SM02' }).ok);
NOW = at(29, '01:00'); ok('Thêm hương sớm (13 giờ) → hỏi lại', !!A.mark(id, 'aroma', { at: NOW }).warn);
NOW = at(29, '08:00'); ok('Thêm hương sau 20 giờ', A.mark(id, 'aroma', { at: NOW }).ok);
NOW = at(29, '12:00'); ok('Chuyển sang hong', A.mark(id, 'hong', { at: NOW }).ok);
NOW = at(29, '14:30'); ok('Chưa làm nóng thì không ghi nhiệt ngang vỉ', !A.air(id, '115').ok);
ok('Làm nóng tủ', A.mark(id, 'preheat', { at: NOW }).ok);
NOW = at(29, '14:50'); ok('Nhiệt ngang vỉ 100°C → báo dưới 108', A.air(id, '100', NOW).warn.length > 0);
NOW = at(29, '15:00'); ok('Vào tủ khi đo gần nhất 100°C → chặn', /108–120/.test(A.mark(id, 'in', { at: NOW, surfaceOk: true, leavesOff: true }).error || ''));
A.air(id, '114', NOW);
ok('Vào tủ chưa xác nhận mặt ráo → chặn', !A.mark(id, 'in', { at: NOW, leavesOff: true }).ok);
ok('Vào tủ (phút 0) khi 114°C và mặt ráo', A.mark(id, 'in', { at: NOW, surfaceOk: true }).ok);
ok('Nạp lượt đầu quá 25 g bị chặn', !A.wood(id, 1, '30', { at: at(29, '15:02') }).ok);
ok('Nạp lượt đầu 25 g phút 2', A.wood(id, 1, '25', { at: at(29, '15:02') }).ok);
ok('Nạp lượt đầu lần nữa bị chặn (không bù gấp đôi)', !A.wood(id, 1, '10', { at: at(29, '15:05') }).ok);
NOW = at(29, '15:40'); ok('Tiếp dăm trước phút 60 bị chặn', !A.wood(id, 2, '15', { at: NOW, checks: { smokeOut: 1, allowed: 1, farFromTarget: 1, noBurn: 1 } }).ok);
NOW = at(29, '16:00'); ok('Phút 60 thiếu điều kiện → chặn tiếp dăm', !A.wood(id, 2, '15', { at: NOW, checks: { smokeOut: 1, allowed: 1 } }).ok);
ok('Phút 60: dăm còn khói → chờ phút 75', A.woodCheck(id, 60, 'wait', NOW).ok);
NOW = at(29, '16:15'); ok('Phút 75 tiếp quá 15 g bị chặn', !A.wood(id, 2, '20', { at: NOW, checks: { smokeOut: 1, allowed: 1, farFromTarget: 1, noBurn: 1 } }).ok);
ok('Phút 75 đủ 4 điều kiện → tiếp 15 g', A.wood(id, 2, '15', { at: NOW, checks: { smokeOut: 1, allowed: 1, farFromTarget: 1, noBurn: 1 } }).ok);
ok('Không có lần thứ ba', !A.wood(id, 2, '5', { at: at(29, '16:30'), checks: { smokeOut: 1, allowed: 1, farFromTarget: 1, noBurn: 1 } }).ok && S.woodState(S.get(id)).used === 40);
NOW = at(29, '17:30'); ok('Chưa có số đo → không lấy ra được', /số đo/.test(A.mark(id, 'out', { at: NOW }).error || ''));
A.probe(id, { 'Nạc giữa tảng': '69', 'Đầu dày': '76' }, NOW);
ok('Ví dụ 1.6: giữa 69°C, đầu 76°C → chưa đạt 63? Đã đạt an toàn nhưng chưa tới đích → hỏi lại', !!A.mark(id, 'out', { at: NOW }).warn);
A.probe(id, { 'Nạc giữa tảng': '61' }, at(29, '17:31'));
ok('Thiếu một điểm đo → không lấy ra', /Thiếu điểm đo/.test(A.mark(id, 'out', { at: at(29, '17:31') }).error || ''));
A.probe(id, { 'Nạc giữa tảng': '62', 'Đầu dày': '70' }, at(29, '17:35'));
ok('Một điểm 62°C < 63°C → chặn, không tự chín khi hết giờ', /chưa đạt 63/.test(A.mark(id, 'out', { at: at(29, '19:30') }).error || ''));
A.probe(id, { 'Nạc giữa tảng': '75', 'Đầu dày': '77' }, at(29, '17:46'));
ok('75°C và 77°C → lấy ra ngay lúc 17h46', A.mark(id, 'out', { at: at(29, '17:46') }).ok);
ok('Nghỉ 2 phút → chặn (tối thiểu 3)', !A.mark(id, 'rest', { at: at(29, '17:48') }).ok);
ok('Nghỉ 5 phút với ba chỉ nguyên tảng → hỏi lại (nên 10–15)', !!A.mark(id, 'rest', { at: at(29, '17:51') }).warn);
ok('Thái lúc 17h56 (nghỉ 10 phút)', A.mark(id, 'rest', { at: at(29, '17:56') }).ok);
ok('Kết thúc chọn hầm với ba chỉ → chặn', !A.mark(id, 'finish', { at: at(29, '18:00'), choice: 'simmer' }).ok);
ok('Làm lạnh thiếu mốc → chặn', !A.mark(id, 'finish', { at: at(29, '18:00'), choice: 'chill', cool: { t57: at(29, '18:00') } }).ok);
ok('Làm lạnh 57→21°C mất 2 giờ 30 → lưu nhưng giữ lại, không xuất', A.mark(id, 'finish', { at: at(29, '18:00'), choice: 'chill', cool: { t57: at(29, '18:00'), t21: at(29, '20:30'), t5: at(29, '23:00') } }).ok && S.get(id).coolHold === true);
ok('Cảm quan ngoài 0–5 bị chặn; thành phẩm nặng hơn nguyên liệu bị chặn', !A.review(id, { sense: { soi: 7 } }).ok && !A.review(id, { sense: {}, yieldKg: '1,2' }).ok);
ok('Cảm quan + hiệu suất 72%', A.review(id, { sense: { loi: 2, mep: 4, soi: 1, dang: 0, mong: 3 }, yieldKg: '0,72' }).ok && S.get(id).yieldPct === 72);
ok('Gợi ý chỉnh: lõi nhạt mép mặn → tăng ướp nền; hương sồi nhẹ → kiểm dăm', S.advise(S.get(id)).map(a => a[0]).join('|') === 'Lõi nhạt, mép mặn|Hương sồi quá nhẹ');
ok('Đóng phiếu → không còn đang chạy', A.mark(id, 'review', { at: at(29, '19:00') }).ok && !S.isActive(S.get(id)));
ok('Sốt gợi ý theo nhóm: heo → SC01, bò → SC02, cá → SC03', S.sauceFor(S.cut('H01')) === 'SC01' && S.sauceFor(S.cut('T02')) === 'SC02' && S.sauceFor(S.cut('F01')) === 'SC03');

/* Cá: giữ ≥ 72°C đủ 30 phút liên tục */
NOW = at(30, '09:00');
const fid = A.create({ cut: 'F01', sm: 'SM04', kg: '0,75' }).trial.id;
A.mark(fid, 'base', { at: at(30, '09:00') }); A.mark(fid, 'hong', { at: at(30, '09:30') }); A.mark(fid, 'preheat', { at: at(30, '09:40') }); A.air(fid, '110', at(30, '10:00'));
ok('Cá có lá mắc mật: chưa xác nhận gỡ lá → không vào tủ', /gỡ hết lá/.test(A.mark(fid, 'in', { at: at(30, '10:00'), surfaceOk: true }).error || ''));
ok('Cá vào tủ', A.mark(fid, 'in', { at: at(30, '10:00'), surfaceOk: true, leavesOff: true }).ok);
const fishSteps = S.current(S.get(fid)).steps.map(s => s.key).join(',');
ok('Cá không có bước nghỉ', fishSteps === 'base,hong,preheat,in,out,finish,review', fishSteps);
ok('Cá dăm 10 g, không có lượt dự phòng', !A.woodCheck(fid, 60, 'wait', at(30, '11:00')).ok && A.wood(fid, 1, '10', { at: at(30, '10:03') }).ok);
A.probe(fid, { 'Tâm lưng dày từng miếng': '72' }, at(30, '10:40'));
A.probe(fid, { 'Tâm lưng dày từng miếng': '73' }, at(30, '10:55'));
ok('Cá giữ 15 phút → chưa lấy ra', /cần đủ 30 phút/.test(A.mark(fid, 'out', { at: at(30, '10:55') }).error || ''));
A.probe(fid, { 'Tâm lưng dày từng miếng': '70' }, at(30, '11:05'));
A.probe(fid, { 'Tâm lưng dày từng miếng': '72,5' }, at(30, '11:10'));
A.probe(fid, { 'Tâm lưng dày từng miếng': '73' }, at(30, '11:30'));
const dn = S.doneness(S.cut('F01'), S.get(fid).probes);
ok('Tụt 70°C lúc 11h05 → tính lại từ 11h10, mới giữ 20 phút', !dn.ok && dn.holdStart === at(30, '11:10') && dn.held === 20);
A.probe(fid, { 'Tâm lưng dày từng miếng': '74' }, at(30, '11:40'));
ok('Giữ đủ 30 phút liên tục → lấy ra', A.mark(fid, 'out', { at: at(30, '11:40') }).ok);
ok('Cá làm lạnh → hỏi lại (nên dùng ngay)', !!A.mark(fid, 'finish', { at: at(30, '11:45'), choice: 'chill', cool: { t57: at(30, '11:45'), t21: at(30, '12:30'), t5: at(30, '14:00') } }).warn);
ok('Cá dùng ngay', A.mark(fid, 'finish', { at: at(30, '11:45'), choice: 'eat' }).ok);

/* Gà nguyên con: mọi điểm ≥ 74 */
const gid = A.create({ cut: 'G05', sm: 'SM04', kg: '1,5' }).trial.id;
['base', 'hong', 'preheat'].forEach((k, i) => A.mark(gid, k, { at: at(31, '0' + (i + 1) + ':00'), force: true })); A.air(gid, '118', at(31, '05:00')); A.mark(gid, 'in', { at: at(31, '05:00'), surfaceOk: true, leavesOff: true, force: true });
const pts = {}; S.cut('G05').probes.forEach(p => { pts[p] = '80'; }); pts['Gốc cánh phải'] = '73'; A.probe(gid, pts, at(31, '07:00'));
ok('Gà: một điểm gốc cánh 73°C → chặn', /73°C \(Gốc cánh phải\)/.test(A.mark(gid, 'out', { at: at(31, '07:00') }).error || ''));
pts['Gốc cánh phải'] = '75'; A.probe(gid, pts, at(31, '07:10'));
ok('Gà: đủ 6 điểm ≥ 74°C → lấy ra; không bắt nghỉ', A.mark(gid, 'out', { at: at(31, '07:10') }).ok && A.mark(gid, 'rest', { at: at(31, '07:10') }).ok);

/* Xương */
const bid = A.create({ cut: 'B02', sm: 'SM04', kg: '0,8' }).trial.id;
ok('Xương: bước chỉ gồm làm nóng, vào tủ, lấy hương, hầm, đánh giá', S.current(S.get(bid)).steps.map(s => s.key).join() === 'preheat,in,out,finish,review');
A.mark(bid, 'preheat', { at: at(31, '09:00') }); A.air(bid, '117', at(31, '09:20')); A.mark(bid, 'in', { at: at(31, '09:20') });
ok('Xương: chưa có nồi sôi sẵn → chặn', !A.mark(bid, 'out', { at: at(31, '09:40') }).ok && A.mark(bid, 'out', { at: at(31, '09:40'), potReady: true }).ok);
ok('Xương: nước dùng 70°C → chặn; 80°C → xong', !A.mark(bid, 'finish', { at: at(31, '11:00'), choice: 'simmer', broth: '70' }).ok && A.mark(bid, 'finish', { at: at(31, '11:00'), choice: 'simmer', broth: '80' }).ok);

/* Xoá / khôi phục / mở lại */
ok('Mở lại bước vừa ghi rồi ghi lại', A.undo(bid).ok && S.current(S.get(bid)).key === 'finish');
ok('Xoá mềm rồi khôi phục', A.remove(gid).ok && !S.list().some(t => t.id === gid) && A.restore(gid).ok && S.list().some(t => t.id === gid));
ok('Mã phiếu tăng dần MT001–MT004', S.list().map(t => t.code).sort().join().startsWith('MT001,MT002,MT003,MT004'));
ok('Dữ liệu giữ 6 công thức (4 vị trên Menu, SM05–SM06 ẩn) và 31 quy cách 27/12', Data.state.recipes.length === 6 && Data.menuRecipes().length === 4 && Data.CUTS.length === 31);

/* Chuông báo từng mốc */
{
  NOW = '2026-12-28T12:00';
  const t = A.create({ cut: 'H01', sm: 'SM01', kg: 1 }).trial; const id = t.id; const ids = (l) => l.map(a => a.key + '@' + a.at.slice(11)).join(',');
  ok('Chuông: chưa ướp thì chưa có mốc', S.alarms(t).length === 0);
  A.mark(id, 'base', { at: '2026-12-28T12:00' });
  let l = S.alarms(t, { lead: 10 });
  ok('Chuông sau ướp nền: trở tảng 22:00, thêm hương 08:00, báo trước 07:50', ids(l) === 'flip@22:00,aroma:pre@07:50,aroma@08:00', ids(l));
  ok('Chuông có tiêu đề mã phiếu và đường dẫn phiếu', l[0].title.startsWith(t.code + ' · ') && l[0].url === '#/trial/' + id);
  ok('Đã nhận trở tảng → mất mốc đó', A.ack(id, id + ':flip').ok && !S.alarms(t).some(a => a.key === 'flip'));
  NOW = '2026-12-29T08:00'; ok('Báo lại 5 phút → dời tới 08:05', A.snooze(id, id + ':aroma', 5).ok && S.alarms(t).find(a => a.key === 'aroma').at === '2026-12-29T08:05');
  ok('Báo lại chỉ nhận 3/5/10/15 phút', !A.snooze(id, id + ':aroma', 7).ok);
  ok('Mốc đã báo lại thì không sinh báo trước nữa', !S.alarms(t, { lead: 10 }).some(a => a.key === 'aroma:pre'));
  A.mark(id, 'aroma', { at: '2026-12-29T08:00' });
  ok('Ghi xong thêm hương → chỉ còn mốc hong 12:00', ids(S.alarms(t)) === 'hong@12:00', ids(S.alarms(t)));
  A.mark(id, 'hong', { at: '2026-12-29T12:00', checks: true, force: true });
  ok('Sau hong: kiểm bề mặt 14:00, khởi động tủ 14:30', ids(S.alarms(t)) === 'hongcheck@14:00,preheat@14:30', ids(S.alarms(t)));
  NOW = '2026-12-29T14:30'; A.mark(id, 'preheat', { at: NOW });
  ok('Sau làm nóng: đưa vào tủ 15:00', ids(S.alarms(t)) === 'in@15:00');
  NOW = '2026-12-29T15:00'; A.air(id, '115'); A.mark(id, 'in', { at: NOW, surfaceOk: true });
  ok('Vào tủ: nạp dăm ngay, phút 60, phút 75 đo tâm', ids(S.alarms(t)) === 'w1@15:05,w60@16:00,check@16:15', ids(S.alarms(t)));
  A.wood(id, 1, '25'); NOW = '2026-12-29T16:00'; A.woodCheck(id, 60, 'wait');
  ok('Chờ ở phút 60 → mốc phút 75', ids(S.alarms(t)) === 'w75@16:15,check@16:15', ids(S.alarms(t)));
  NOW = '2026-12-29T16:15'; A.woodCheck(id, 75, 'skip'); A.probe(id, { 'Nạc giữa tảng': '60', 'Đầu dày': '62' });
  ok('Đo lần đầu sau phút 75 → nhắc đo lại sau 15 phút', ids(S.alarms(t)) === 'probe1@16:30', ids(S.alarms(t)));
  NOW = '2026-12-29T16:45'; A.probe(id, { 'Nạc giữa tảng': '75', 'Đầu dày': '76' }); A.mark(id, 'out', { at: NOW });
  ok('Lấy ra → hết giờ nghỉ sau 10 phút (H01)', ids(S.alarms(t)) === 'rest@16:55', ids(S.alarms(t)));
  NOW = '2026-12-29T16:55'; A.mark(id, 'rest', { at: NOW });
  ok('Thái xong → không còn chuông', S.alarms(t).length === 0);
  ok('Phiếu xoá thì không chuông', (() => { const x = A.create({ cut: 'G03', sm: 'SM02', kg: 1 }).trial; A.mark(x.id, 'base', { at: NOW }); const had = S.alarms(x).length > 0; A.remove(x.id); return had && S.alarms(S.get(x.id)).length === 0; })());
  const fsh = A.create({ cut: 'F01', sm: 'SM04', kg: '0,75' }).trial; ['base', 'hong', 'preheat'].forEach(k => A.mark(fsh.id, k, { at: NOW, force: true, checks: true })); A.air(fsh.id, '110'); A.mark(fsh.id, 'in', { at: NOW, surfaceOk: true, leavesOff: true, force: true });
  A.wood(fsh.id, 1, '10'); NOW = '2026-12-29T17:15'; A.probe(fsh.id, { 'Tâm lưng dày từng miếng': '73' });
  ok('Cá: dăm 10 g không có mốc phút 60, đo lại sau 10 phút', ids(S.alarms(fsh)) === 'probe1@17:25', ids(S.alarms(fsh)));
  const bn = A.create({ cut: 'B02', sm: 'SM04', kg: 1 }).trial; A.mark(bn.id, 'preheat', { at: NOW }); A.air(bn.id, '118'); A.mark(bn.id, 'in', { at: NOW });
  ok('Xương: chuyển hầm sau 15 phút', ids(S.alarms(bn)).includes('bone@17:30'), ids(S.alarms(bn)));
  [fsh.id, bn.id].forEach(i => A.remove(i)); A.remove(id);
}

console.log(R.join('\n')); console.log(`\n${R.length - f}/${R.length} đạt`); process.exit(f ? 1 : 0);
