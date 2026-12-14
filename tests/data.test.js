// Kiểm thử dữ liệu & phép tính Khói Bếp Nhà v3. Chạy: node tests/data.test.js
const { Data, Actions } = require('../js/data.js');
const R = []; let f = 0; const ok = (n, c, i = '') => { if (!c) f++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); };
const near = (a, b, t = 1e-6) => Math.abs(a - b) <= t;
const thr = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };
Data.setClock('2026-12-07T08:00:00+07:00');
Data.load();
const S = () => Data.state;
ok('Dữ liệu mẫu: chỉ 6 vị SM01–SM06 (không còn công thức nền), 9 món cũ + 22 phần cắt SOP + 3 món bảng giá, 6 đơn, 4 mẻ', S().recipes.length === 6 && S().recipes.every(r => /^SM0[1-6]$/.test(r.code)) && S().products.length === 34 && S().orders.length === 6 && S().batches.length === 4);
ok('Mỗi vị có ảnh riêng theo mã', S().recipes.every(r => r.photo === 'img/' + r.code.toLowerCase() + '.webp'));
ok('SM02 vẫn có ba chỉ, nạc vai mỡ; SM06 vẫn có nạm bò, vai trâu (+ phần cắt SOP gợi ý)', ['m_bachi', 'm_vaimo'].every(x => Data.recipe('r_sm02').meats.includes(x)) && ['m_nambo', 'm_trau', 'm_be_chan'].every(x => Data.recipe('r_sm06').meats.includes(x)));
ok('Mọi gia vị cân bằng gram (kể cả nước mắm, dầu)', S().ingredients.every(i => i.unit === 'g'));

/* §5.5 — tổng gia vị 1 kg đã sơ chế */
const tot = (rid) => Data.calcRecipe(rid, 1, 'prepped').total;
[['r_sm01', 79.05], ['r_sm02', 80.05], ['r_sm03', 74.95], ['r_sm04', 81.75], ['r_sm05', 61.6], ['r_sm06', 77]].forEach(([id, v]) => ok(`Tổng 1 kg ${Data.recipe(id).code} = ${v} g`, near(tot(id), v), tot(id)));
const sm01 = Data.calcRecipe('r_sm01', 0.75, 'prepped'); const g = (c, id) => c.spices.find(x => x.ingredientId === id).need;
ok('0,75 kg SM01: mắm 15 · mắc khén 0,45 · dổi 0,1875 · vỏ quýt 0,75', near(g(sm01, 'i_mam'), 15) && near(g(sm01, 'i_macken'), 0.45) && near(g(sm01, 'i_doi'), 0.1875) && near(g(sm01, 'i_quyt'), 0.75));
const lv = Data.calcLevel('r_sm05', 0.75, 'prepped', 0.8);
ok('Ví dụ trong bảng: 0,75 kg SM05 ở mức thử 80% (× 0,60) → mắm 10,80 g, vỏ quýt 1,08 g', near(g(lv, 'i_mam'), 10.8) && near(g(lv, 'i_quyt'), 1.08));
ok('Tên 6 vị theo bảng mới', ['Hương Rừng Nguyên Bản', 'Mật Rừng Tây Nguyên', 'Hương Rừng Tiêu Đỏ', 'Hương Rừng Sả Riềng', 'Hương Quýt Rừng', 'Hương Rừng Sồi Trầm'].every((n, i) => Data.recipe('r_sm0' + (i + 1)).name === n));
ok('SM02 chưa xác nhận nguồn mật → hiện tên dự phòng "Mật Rừng"', Data.rDisplay(Data.recipe('r_sm02')) === 'Mật Rừng');
ok('Mỗi vị có đủ bốn tầng hương', Data.state.recipes.every(r => ['dau', 'giua', 'nen', 'hau'].every(k => r.layers[k].length > 10)));
ok('Dấu — là không dùng: SM02 không có dầu, SM03 không có tiêu đen', !Data.recipe('r_sm02').lines.some(l => l.ingredientId === 'i_dau') && !Data.recipe('r_sm03').lines.some(l => l.ingredientId === 'i_tieurung'));
ok('SM03 dùng tiêu đỏ khô giã, không dùng tiêu đen', Data.recipe('r_sm03').lines.some(l => l.ingredientId === 'i_tieudo') && !Data.recipe('r_sm03').lines.some(l => l.ingredientId === 'i_tieurung'));
ok('SM02 có mật ong 14 g/kg, không có dầu', Data.recipe('r_sm02').lines.find(l => l.ingredientId === 'i_matong').perKg === 14 && !Data.recipe('r_sm02').lines.some(l => l.ingredientId === 'i_dau'));
const bc = Data.calcRecipe('r_sm02', 0.75, 'prepped');
ok('0,75 kg ba chỉ SM02 sau sơ chế: mắm 15 · mật ong 10,5 · tổng 60,0375', near(g(bc, 'i_mam'), 15) && near(g(bc, 'i_matong'), 10.5) && near(bc.total, 60.0375));
ok('Dòng định mức 0 bị ẩn (SM02 không có dầu)', !bc.spices.some(x => x.ingredientId === 'i_dau'));
const bcr = Data.calcRecipe('r_sm02', 0.75, 'raw');
ok('0,75 kg ba chỉ SM02 cân lúc nhận → 0,7125 kg sơ chế, 57,035625 g', near(bcr.prepped, 0.7125) && near(bcr.total, 0.7125 * 80.05));
ok('Mục tiêu 0,75 kg thành phẩm SM02 → ~1,039 kg cần nhận', Math.round(Data.calcRecipe('r_sm02', 0.75, 'finished').raw * 1000) === 1039);
ok('1 kg sống heo SM01 → 0,92 kg sơ chế → mắm 18,4', near(Data.calcRecipe('r_sm01', 1, 'raw').spices[0].need, 18.4));
ok('10 kg gấp đúng 10 lần', near(Data.calcRecipe('r_sm06', 10, 'prepped').total, 770));
ok('Tên chưa xác minh nguồn: SM02 hiện "Mật Rừng"; SM04 dùng thẳng tên "Hương Rừng Sả Riềng"', Data.rDisplay(Data.recipe('r_sm02')) === 'Mật Rừng' && Data.rDisplay(Data.recipe('r_sm04')) === 'Hương Rừng Sả Riềng');
Actions.saveRecipe({ ...Data.recipe('r_sm02'), sourceVerified: true });
ok('Đã xác minh nguồn mật → dùng tên "Mật Rừng Tây Nguyên"', Data.rDisplay(Data.recipe('r_sm02')) === 'Mật Rừng Tây Nguyên');

/* Đơn chọn theo mã vị */
const b = Actions.saveBatch({ startAt: Data.today() + 'T09:00', name: 'Test' });
const o = Actions.saveOrder({ customerName: 'T', lines: [{ productId: 'm_cachem', gram: 1000, recipeId: 'r_sm05' }, { productId: 'm_bachi', gram: 750, owner: 'CUSTOMER', recipeId: 'r_sm02' }, { productId: 'm_heoden', gram: 1000, recipeId: 'r_sm01' }] });
ok('Khách chọn SM05 cho cá chẽm → dòng mang đúng mã', o.lines[0].recipeId === 'r_sm05');
ok('SM01–SM06 là vị chung thịt & cá theo SOP (hồ sơ phần cắt tách khỏi vị)', ['r_sm01', 'r_sm05'].every(id => Data.recipe(id).kind === 'chung'));
const rCa = Actions.saveRecipe({ code: 'CA01', kind: 'ca', name: 'Cá thử', prep: 0.9, cook: 0.8, lines: [{ ingredientId: 'i_muoi', perKg: 5 }], meats: ['m_caloc'] });
ok('Vị đặt riêng cho cá thì không dùng cho thịt heo', /dành cho cá/.test(thr(() => Actions.saveOrder({ customerName: 'x', lines: [{ productId: 'm_heoden', gram: 1000, recipeId: rCa.id }] }))));
ok('Không chọn mã → lấy vị mặc định của nguyên liệu (vai trâu → SM06)', Actions.saveOrder({ customerName: 'y', lines: [{ productId: 'm_trau', gram: 500 }] }).lines[0].recipeId === 'r_sm06');
o.lines.forEach(l => Actions.assignLine(o.id, l.id, b.id));
let bd = Data.breakdown(Data.batch(b.id));
ok('Mẻ nhóm theo món + mã vị (3 nhóm)', bd.groups.length === 3 && bd.groups.some(x => x.label === 'Cá chẽm phi lê · SM05'));
const quyt = bd.ingredients.find(i => i.ingredientId === 'i_quyt');
const expQ = (1 / (0.94 * 0.80)) * 0.94 * 1.8 + (1 / (0.92 * 0.72)) * 0.92 * 1.0 + 0.7125 * 0.6;
ok('Vỏ quýt cả mẻ = SM05 (1,8) + SM01 (1) + SM02 (0,6 g/kg) theo kg sơ chế', near(quyt.need, expQ), quyt.need);
ok('Ba chỉ SM02 của khách 0,75 kg → mắm 14,25', near(bd.groups.find(x => x.recipe.id === 'r_sm02').spices[0].need, 0.7125 * 20));
const ga = Actions.saveProduct({ name: 'Gà ta', kind: 'thit', price: 420000, fee: 60000 });
const o3 = Actions.saveOrder({ customerName: 'T3', lines: [{ productId: ga.id, gram: 2000, owner: 'CUSTOMER' }] });
ok('Gà chưa có vị mặc định → dòng không có công thức', o3.lines[0].recipeId === null);
Actions.assignLine(o3.id, o3.lines[0].id, b.id);
ok('Mẻ có gà chưa có công thức → báo', Data.breakdown(Data.batch(b.id)).missing.some(p => p.id === ga.id));
ok('Hôm nay báo món thiếu công thức', Data.missingRecipes().some(m => m.product.id === ga.id));
const rc = Actions.saveRecipe({ code: 'SM07', kind: 'thit', name: 'Gà xông lá chanh', prep: 0.9, cook: 0.75, lines: [{ ingredientId: 'i_muoi', perKg: 6 }, { newName: 'Lá chanh thái', perKg: 4 }], meats: [ga.id] });
ok('Thêm vị SM07 cho gà: có nguyên liệu mới, gà nhận vị mặc định', Data.product(ga.id).recipeId === rc.id && S().ingredients.some(i => i.name === 'Lá chanh thái'));
ok('Dòng gà đang chờ tự nhận vị SM07 → hết báo thiếu', !Data.breakdown(Data.batch(b.id)).missing.length);
ok('Mã công thức trùng bị chặn', /đã có/.test(thr(() => Actions.saveRecipe({ code: 'SM01', kind: 'thit', name: 'x', prep: 1, cook: 1, lines: [{ ingredientId: 'i_muoi', perKg: 1 }] }))));
ok('Thiếu mã bị chặn', /mã/.test(thr(() => Actions.saveRecipe({ code: '', kind: 'thit', name: 'x', prep: 1, cook: 1, lines: [{ ingredientId: 'i_muoi', perKg: 1 }] }))));
ok('Không gán thịt heo cho vị riêng cá', /không cùng loại/.test(thr(() => Actions.saveRecipe({ ...Data.recipe(rCa.id), meats: ['m_heoden'] }))));
Actions.deleteRecipe(rCa.id);

/* Tiền, trạng thái */
ok('Tiền theo bảng giá 14/12: cá chẽm 1 kg 425.000 + ba chỉ khách 0,75 × 85.000 + heo đen 465.000', Data.orderSum(Data.order(o.id)).total === 425000 + 63750 + 465000, Data.orderSum(Data.order(o.id)).total);
ok('Cọc lớn hơn tổng bị chặn', /cọc/.test(thr(() => Actions.saveOrder({ customerName: 'x', lines: [{ productId: 'm_goden', qty: 1 }], deposit: 999999 }))));
ok('Thu vượt bị chặn', /Vượt/.test(thr(() => Actions.addPayment(o.id, 99999999))));
ok('Giờ nhận sau giờ giao bị chặn', /trước giờ giao/.test(thr(() => Actions.saveOrder({ customerName: 'x', lines: [{ productId: 'm_heoden', gram: 1000, owner: 'CUSTOMER' }], receiveAt: '2026-12-10T10:00', dueAt: '2026-12-09T10:00' }))));
ok('Rượu không nhận "của khách"', /không nhận/.test(thr(() => Actions.saveOrder({ customerName: 'x', lines: [{ productId: 'm_goden', qty: 1, owner: 'CUSTOMER' }] }))));
ok('Đơn đã xếp mẻ → Đã lên lịch', Data.orderStatus(Data.order(o.id)) === 'Đã lên lịch');

/* Quy trình 9 bước SOP + bản chụp công thức */
const BY = { by: 'Chị Hai' };
const tickAll = (bid, k) => { const n = Actions.checkCount(Data.batch(bid), k); for (let i = 0; i < n; i++) Actions.setCheck(bid, k, i, true); if (k === 'check') Data.batchRoster(Data.batch(bid)).forEach(r => Actions.setCheck(bid, k, 'r:' + r.key, true)); };
ok('Quy trình 9 bước theo SOP: Nhận → Sơ chế → Cân → Ướp mát → Làm ráo → Xông → Đo chín → Làm nguội → QC', Data.FLOW.map(x => x.key).join() === 'check,prep,weigh,marinate,dry,oven,cook,cool,pack');
ok('Không nhảy bước', /bước 1/.test(thr(() => Actions.confirmStep(b.id, 'prep', BY))));
ok('Chưa đánh dấu đủ hàng từng khách (theo mã KH) thì không chốt được mẻ', /Chưa xác nhận đủ hàng: KH\d{3}/.test(thr(() => Actions.confirmStep(b.id, 'check', BY))));
ok('Chốt mẻ liệt kê từng khách theo mã + mã đơn', Data.batchRoster(Data.batch(b.id)).every(r => !r.order || (/^KH\d{3}$/.test(r.code) && r.orderCode)));
tickAll(b.id, 'check');
ok('Thiếu tên người thực hiện → chặn', /tên người thực hiện/.test(thr(() => Actions.confirmStep(b.id, 'check'))));
Actions.confirmStep(b.id, 'check', BY);
ok('Qua bước 1 → Đang làm, ghi người làm + giờ', Data.batch(b.id).status === 'doing' && Data.batch(b.id).flow.by.check.name === 'Chị Hai');
tickAll(b.id, 'prep');
ok('Sơ chế thiếu kg thực bị chặn', /kg sau sơ chế/.test(thr(() => Actions.confirmStep(b.id, 'prep', BY))));
Data.breakdown(Data.batch(b.id)).groups.forEach(x => { Actions.setStepValue(b.id, 'prepKg', x.key, x.key.startsWith('m_heoden') ? 1.8 : +(x.prepEst.toFixed(3))); if (x.cut && x.cut.bone) Actions.setStepValue(b.id, 'basis', x.key, 'co'); });
Actions.confirmStep(b.id, 'prep', BY);
ok('Sau sơ chế giữ bản chụp công thức của mẻ', !!Data.batch(b.id).recipeSnap && !!Data.batch(b.id).recipeSnap.r_sm01);
const before = Data.breakdown(Data.batch(b.id)).groups.find(x => x.recipe.id === 'r_sm01').spices[0].need;
ok('Gia vị tính theo kg sơ chế thực (SM01 1,8 kg → mắm 36)', near(before, 36));
Actions.saveRecipe({ ...Data.recipe('r_sm01'), lines: Data.recipe('r_sm01').lines.map(l => l.ingredientId === 'i_mam' ? { ...l, perKg: 25 } : l) });
ok('Sửa công thức SM01 sau đó: mẻ cũ vẫn giữ định mức đã chốt', near(Data.breakdown(Data.batch(b.id)).groups.find(x => x.recipe.id === 'r_sm01').spices[0].need, 36));
ok('…còn tính nhanh/mẻ mới dùng định mức mới (25 g/kg)', near(Data.calcRecipe('r_sm01', 1, 'prepped').spices[0].need, 25));
ok('Qua sơ chế thì khoá thêm/gỡ món', /sơ chế/.test(thr(() => Actions.assignLine(o.id, o.lines[0].id, null))));
const g01 = Data.breakdown(Data.batch(b.id)).groups.find(x => x.recipe.id === 'r_sm01');
Actions.setStepValue(b.id, 'level', g01.key, 0.8);
ok('Hệ số vị 80% áp vào mẻ (mắm 36 → 28,8)', near(Data.breakdown(Data.batch(b.id)).groups.find(x => x.key === g01.key).spices[0].need, 28.8));
ok('Hệ số vị ngoài 50–150% bị chặn', /hệ số|Hệ số/.test(thr(() => Actions.setStepValue(b.id, 'level', g01.key, 3))));
Actions.setStepValue(b.id, 'level', g01.key, 1);
tickAll(b.id, 'weigh'); Actions.confirmStep(b.id, 'weigh', BY);
tickAll(b.id, 'marinate'); Actions.confirmStep(b.id, 'marinate', BY);
tickAll(b.id, 'dry'); Actions.confirmStep(b.id, 'dry', BY);
tickAll(b.id, 'oven');
ok('Chưa ghi nhiệt khoang → chặn vào lò', /nhiệt khoang/.test(thr(() => Actions.confirmStep(b.id, 'oven', { ...BY, force: true }))));
Actions.setStepValue(b.id, 'oven', 'cab', 125);
ok('Chưa đủ giờ ướp → hỏi lại', /^EARLY:/.test(thr(() => Actions.confirmStep(b.id, 'oven', BY))));
Actions.confirmStep(b.id, 'oven', { ...BY, force: true });
tickAll(b.id, 'cook');
const gs = Data.breakdown(Data.batch(b.id)).groups;
ok('Thiếu điểm đo bắt buộc → chặn', /Thiếu điểm đo/.test(thr(() => Actions.confirmStep(b.id, 'cook', { by: 'Anh Ba' }))));
gs.forEach(x => x.probes.forEach((_, i) => Actions.setStepValue(b.id, 'probe', x.key + '|' + i, 70)));
ok('SM01 (heo đen lai) 70°C → GIỮ MẺ, cần 74', /GIỮ MẺ.*cần ≥ 74/.test(thr(() => Actions.confirmStep(b.id, 'cook', { by: 'Anh Ba' }))) && Data.batch(b.id).hold && Data.batch(b.id).hold.type === 'cook');
gs.forEach(x => x.probes.forEach((_, i) => Actions.setStepValue(b.id, 'probe', x.key + '|' + i, 75)));
ok('Thịt nguyên miếng thiếu giờ nghỉ 3 phút → chặn', /nghỉ/.test(thr(() => Actions.confirmStep(b.id, 'cook', { by: 'Anh Ba' }))));
gs.filter(x => x.restMin).forEach(x => Actions.setStepValue(b.id, 'rest', x.key, 5));
Actions.confirmStep(b.id, 'cook', { by: 'Anh Ba' });
ok('Đạt nhiệt + nghỉ → bỏ giữ mẻ', !Data.batch(b.id).hold);
tickAll(b.id, 'cool');
ok('Làm nguội thiếu mốc → chặn', /mốc|57/.test(thr(() => Actions.confirmStep(b.id, 'cool', { by: 'Anh Ba' }))));
const dd = Data.today();
Actions.setStepValue(b.id, 'cool', 't57', dd + 'T14:00'); Actions.setStepValue(b.id, 'cool', 't21', dd + 'T15:40'); Actions.setStepValue(b.id, 'cool', 't5', dd + 'T19:00');
Actions.confirmStep(b.id, 'cool', { by: 'Anh Ba' });
ok('Làm nguội trong giới hạn (1g40 + 5g) → không giữ', !Data.batch(b.id).hold);
tickAll(b.id, 'pack');
ok('QC trùng người đo chín → chặn (QC độc lập)', /độc lập|khác/.test(thr(() => Actions.confirmStep(b.id, 'pack', { by: 'Anh Ba' }))));
Actions.confirmStep(b.id, 'pack', { by: 'Cô Tư' });
ok('QC duyệt → mẻ Xong, đơn chờ giao', Data.batch(b.id).status === 'done' && Data.orderStatus(Data.order(o.id)) === 'Xong · chờ giao');
ok('Xác nhận lặp sau khi xong bị chặn', /hoàn thành tất cả/.test(thr(() => Actions.confirmStep(b.id, 'pack', { by: 'Cô Tư' }))));
Actions.undoStep(b.id);
ok('Mở lại bước cuối → Đang làm', Data.batch(b.id).status === 'doing');

/* Xoá/hoàn tác, nguyên liệu, lịch */
const b2 = Actions.saveBatch({ startAt: Data.today() + 'T15:00' });
const o4 = Actions.saveOrder({ customerName: 'T4', lines: [{ productId: 'm_nambo', gram: 1000, recipeId: 'r_sm03' }] });
Actions.assignLine(o4.id, o4.lines[0].id, b2.id);
Actions.deleteBatch(b2.id); ok('Xoá mẻ → đơn Chờ xếp mẻ', Data.orderStatus(Data.order(o4.id)) === 'Chờ xếp mẻ');
Actions.deleteBatch(b2.id, true); ok('Hoàn tác xoá mẻ', Data.orderStatus(Data.order(o4.id)) === 'Đã lên lịch');
ok('Xoá nguyên liệu đang dùng bị chặn, nêu công thức', /Đang dùng trong/.test(thr(() => Actions.deleteIngredient('i_doi'))));
Actions.deleteRecipe('r_sm03'); ok('Xoá SM03 → dòng đơn mất công thức (báo thiếu)', Data.missingRecipes().some(m => m.product.id === 'm_nambo'));
Actions.deleteRecipe('r_sm03', true); ok('Hoàn tác xoá SM03', !Data.missingRecipes().some(m => m.product.id === 'm_nambo'));
const dup = Actions.duplicateRecipe('r_sm05'); ok('Nhân bản có mã mới không trùng', dup.code !== 'SM05' && dup.code.startsWith('SM05'));
const ev = Data.events(Data.addDays(Data.today(), -7), Data.addDays(Data.today(), 7));
ok('Lịch có mẻ, giao, nhận nguyên liệu', ['batch', 'due', 'receive'].every(t => ev.some(e => e.type === t)));

/* v4.1 — 3 mẻ/ngày, tự xếp mẻ, khách tự lưu */
const T = Data.today(); const D1 = Data.addDays(T, 1);
ok('Mỗi ngày 3 ca: sáng 06:00 · trưa 11:00 · chiều 16:00', Data.slots().map(x => x.time).join() === '06:00,11:00,16:00');
ok('Mẻ mẫu đều gắn ngày + ca, giờ bắt đầu đúng giờ ca', Data.liveBatches().every(b => b.day && b.slot && b.startAt === Data.slotStart(b.day, b.slot)));
const LB = [{ productId: 'm_bachi', recipeId: 'r_sm02', gram: 1500, owner: 'MINE' }];
const sg1 = Data.suggestSlot({ dueAt: D1 + 'T16:00', lines: LB });
const tb = Data.timingOf(Data.product('m_bachi'), Data.recipe('r_sm02'));
ok('Ba chỉ theo hồ sơ: ướp tối thiểu 360 ph, xông tối đa 240 ph', tb.mar === 360 && tb.smoke === 240 && tb.cut.id === 'heo_bachi');
ok('Giờ xong ≥ bắt đầu + 60 sơ chế + 360 ướp + 240 xông + 120 làm nguội (lấy món lâu nhất trong mẻ)', sg1.readyAt >= Data.addMinutes(sg1.startAt, 780), sg1.startAt + ' → ' + sg1.readyAt);
ok('Giao mai 16:00 → mẻ chiều nay (muộn nhất còn kịp)', sg1.day === T && sg1.slot === 's3' && sg1.why === 'ok', sg1.label);
const sg2 = Data.suggestSlot({ dueAt: T + 'T12:00', lines: LB });
ok('Giao trưa nay → không mẻ nào kịp, báo trễ', sg2.why === 'late');
const sg3 = Data.suggestSlot({ dueAt: D1 + 'T16:00', receiveAt: T + 'T17:00', lines: [{ ...LB[0], owner: 'CUSTOMER' }] });
ok('Nguyên liệu khách tới 17:00 → không xếp vào mẻ trước giờ nhận (chiều nay 16:00 bị loại)', !(sg3.day === T && sg3.slot === 's3') && sg3.startAt >= T + 'T17:00', sg3.label);
ok('Mẻ đã qua sơ chế không nhận thêm', !sg1.cands.some(c => c.day === T && c.slot === 's1'));
const oA = Actions.saveOrder({ customerName: '  chị HẠNH ', lines: LB, dueAt: D1 + 'T16:00', slot: 'auto' });
ok('Gõ tên trùng khách cũ (khác hoa thường) → gắn đúng khách, không tạo trùng', oA.customerId === 'c_hanh');
const bA = Data.batch(oA.lines[0].batchId);
ok('Lưu đơn "auto" → tự mở Mẻ chiều hôm nay và xếp vào', bA && bA.day === T && bA.slot === 's3', bA && bA.name);
const nC = S().customers.filter(c => !c.deleted).length;
const oB = Actions.saveOrder({ customerName: 'Bé Na', phone: '0901 234 567', lines: [{ productId: 'm_caloc', recipeId: 'r_sm04', gram: 1000 }], dueAt: Data.addDays(T, 2) + 'T10:00', slot: 'auto' });
ok('Khách mới gõ tay → tự lưu danh bạ kèm SĐT', S().customers.filter(c => !c.deleted).length === nC + 1 && Data.customer(oB.customerId).phone === '0901234567');
const oB2 = Actions.saveOrder({ customerName: 'Na', phone: '0901234567', lines: [{ productId: 'm_caloc', recipeId: 'r_sm04', gram: 500 }], dueAt: Data.addDays(T, 2) + 'T10:00', slot: 'auto' });
ok('Cùng SĐT dù tên khác → cùng một khách', oB2.customerId === oB.customerId);
ok('Hai đơn cùng hạn → gom vào cùng một mẻ', oB2.lines[0].batchId === oB.lines[0].batchId);
Actions.moveOrder(oA.id, Data.addDays(T, 6) + '|s3'); const bTmp = Data.batch(oA.lines[0].batchId);
ok('Chọn mẻ ở ca trống → tự mở mẻ đó', bTmp.day === Data.addDays(T, 6) && bTmp.slot === 's3' && bTmp.auto === true);
Actions.moveOrder(oA.id, Data.addDays(T, 5) + '|s2');
ok('Chuyển đơn đi → mẻ tự mở mà trống thì tự dọn', Data.batch(oA.lines[0].batchId).slot === 's2' && bTmp.deleted === true);
ok('Không chuyển vào mẻ đã qua sơ chế', /đã qua bước sơ chế/.test(thr(() => Actions.moveOrder(oA.id, T + '|s1'))));
ok('Mỗi ca chỉ một mẻ: dời mẻ vào ca đã có mẻ bị chặn', /đã có mẻ/.test(thr(() => { const b4 = Data.liveBatches().find(b => b.day === Data.addDays(T, 3)); const bm = Data.batch(oA.lines[0].batchId); Actions.saveBatch({ id: bm.id, day: b4.day, slot: b4.slot }); })));
const un0 = Data.unassignedLines().length; const nAuto = Actions.autoAssign();
ok('Xếp tự động: hết món chờ', un0 > 0 && nAuto === un0 && Data.unassignedLines().length === 0, un0 + '/' + nAuto);
Actions.savePlan({ slots: [{ name: 'Mẻ sáng', time: '05:30' }, { name: 'Mẻ trưa', time: '11:00' }, { name: 'Mẻ chiều', time: '16:00' }] });
ok('Đổi giờ ca sáng → mẻ chưa bắt đầu dời theo', Data.liveBatches().filter(b => b.slot === 's1' && Data.flowIndex(b) === 0).every(b => b.startAt.endsWith('05:30')));
ok('Giờ ca phải tăng dần', /tăng dần/.test(thr(() => Actions.savePlan({ slots: [{ time: '12:00' }, { time: '11:00' }, { time: '16:00' }] }))));
Data.role = 'staff';
ok('Nhân viên không nạp lại dữ liệu mẫu / khôi phục / đổi giờ mẻ', /admin/.test(thr(() => Actions.resetDemo())) && /admin/.test(thr(() => Actions.importData('{}'))) && /admin/.test(thr(() => Actions.savePlan({}))));
Data.role = 'admin';
Actions.startFresh();
ok('Bắt đầu dùng thật: xoá đơn & mẻ, giữ vị và khách', !S().orders.length && !S().batches.length && S().recipes.length >= 6 && S().customers.length > 0);

/* v4.3 — gom mẻ trùng ngày/ca/nguyên liệu/vị, mã khách, nâng cấp bảng vị cho dữ liệu cũ */
{
  const T2 = Data.today(); const D2 = Data.addDays(T2, 9);
  const LBc = [{ productId: 'm_caloc', recipeId: 'r_sm04', gram: 1000 }];
  const g1 = Actions.saveOrder({ customerName: 'Gom 1', lines: LBc, dueAt: D2 + 'T20:00', slot: D2 + '|s1' });
  const s2 = Data.suggestSlot({ dueAt: D2 + 'T23:30', lines: LBc });
  ok('Đơn mới trùng ngày + nguyên liệu + vị với mẻ đã có → tự gom vào mẻ đó (dù còn ca muộn hơn)', s2.day === D2 && s2.slot === 's1' && s2.mates.length === 1, s2.label);
  const s3 = Data.suggestSlot({ dueAt: D2 + 'T23:30', lines: [{ productId: 'm_nambo', recipeId: 'r_sm03', gram: 1000 }] });
  ok('Khác vị → không gom, chọn mẻ muộn nhất còn kịp', !(s3.day === D2 && s3.slot === 's1'), s3.label);
  const c1 = Data.customer(g1.customerId);
  ok('Khách mới tự có mã KH tăng dần, không trùng', /^KH\d{3}$/.test(c1.code) && new Set(Data.state.customers.map(c => c.code)).size === Data.state.customers.length);
  const old = JSON.parse(JSON.stringify(Data.state)); const r1 = old.recipes.find(r => r.id === 'r_sm01'); r1.specV = 1; r1.lines = [{ ingredientId: 'i_mam', perKg: 22 }]; r1.name = 'Cũ'; old.customers.forEach(c => delete c.code);
  Data.role = 'admin'; Actions.importData(JSON.stringify(old));
  ok('Dữ liệu bản cũ được nâng cấp lên bảng 6 vị mới + gán mã KH', Data.recipe('r_sm01').name === 'Hương Rừng Nguyên Bản' && Data.recipe('r_sm01').lines.length === 12 && Data.state.customers.every(c => /^KH\d{3}$/.test(c.code)));
}

/* v5.0 — Ba bài kiểm bắt buộc của SOP theo phần cắt */
{
  const sopRun = (productId, recipeId, kgRaw) => {
    const day = Data.addDays(Data.today(), 20);
    const ord = Actions.saveOrder({ customerName: 'SOP ' + productId, lines: [{ productId, recipeId, gram: kgRaw * 1000 }], dueAt: Data.addDays(day, 1) + 'T18:00', slot: day + '|s1' });
    const id = ord.lines[0].batchId; const by = { by: 'Chị Hai' };
    const tk = (k) => { const n = Actions.checkCount(Data.batch(id), k); for (let i = 0; i < n; i++) Actions.setCheck(id, k, i, true); if (k === 'check') Data.batchRoster(Data.batch(id)).forEach(r => Actions.setCheck(id, k, 'r:' + r.key, true)); };
    tk('check'); Actions.confirmStep(id, 'check', by); tk('prep');
    Data.breakdown(Data.batch(id)).groups.forEach(g => { Actions.setStepValue(id, 'prepKg', g.key, kgRaw); if (g.cut && g.cut.bone) Actions.setStepValue(id, 'basis', g.key, 'co'); });
    Actions.confirmStep(id, 'prep', by); ['weigh', 'marinate', 'dry'].forEach(k => { tk(k); Actions.confirmStep(id, k, by); });
    tk('oven'); Actions.setStepValue(id, 'oven', 'cab', 140); Actions.confirmStep(id, 'oven', { ...by, force: true }); tk('cook');
    return id;
  };
  // 1) Gà nguyên con: một điểm dưới 74°C → giữ mẻ
  const idG = sopRun('m_ga_nguyen', 'r_sm01', 1.5);
  const allG = Data.breakdown(Data.batch(idG)).groups; const gG = allG.find(g => g.cut && g.cut.id === 'ga_nguyen');
  allG.filter(g => g !== gG).forEach(g => { g.probes.forEach((_, i) => Actions.setStepValue(idG, 'probe', g.key + '|' + i, 80)); if (g.restMin) Actions.setStepValue(idG, 'rest', g.key, 5); });
  ok('SOP-1 · Gà nguyên con có 3 điểm đo bắt buộc, ngưỡng 74°C', gG.cut.id === 'ga_nguyen' && gG.probes.length === 3 && gG.coreTemp === 74);
  [76, 72, 75].forEach((t, i) => Actions.setStepValue(idG, 'probe', gG.key + '|' + i, t));
  const eG = thr(() => Actions.confirmStep(idG, 'cook', { by: 'Anh Ba' }));
  ok('SOP-1 · Một điểm 72°C (< 74) → GIỮ MẺ, không qua bước đo chín', /^GIỮ MẺ/.test(eG) && Data.batch(idG).hold && Data.batch(idG).hold.type === 'cook' && Data.FLOW[Data.flowIndex(Data.batch(idG))].key === 'cook', eG);
  ok('SOP-1 · Mẻ bị giữ thì QC không duyệt xuất được', /giữ|bước/.test(thr(() => Actions.confirmStep(idG, 'pack', { by: 'Cô Tư' }))));
  Actions.setStepValue(idG, 'probe', gG.key + '|1', 75); Actions.confirmStep(idG, 'cook', { by: 'Anh Ba' });
  ok('SOP-1 · Nấu tiếp, đo lại đạt → bỏ giữ mẻ', !Data.batch(idG).hold);
  // làm nguội vượt giới hạn → giữ mẻ, QC không duyệt
  const n = Actions.checkCount(Data.batch(idG), 'cool'); for (let i = 0; i < n; i++) Actions.setCheck(idG, 'cool', i, true);
  const dd = Data.addDays(Data.today(), 20);
  Actions.setStepValue(idG, 'cool', 't57', dd + 'T14:00'); Actions.setStepValue(idG, 'cool', 't21', dd + 'T16:30'); Actions.setStepValue(idG, 'cool', 't5', dd + 'T19:00');
  Actions.confirmStep(idG, 'cool', { by: 'Anh Ba' });
  ok('Làm nguội 57→21°C mất 2g30 (> 2 giờ) → giữ mẻ', Data.batch(idG).hold && Data.batch(idG).hold.type === 'cool');
  const m = Actions.checkCount(Data.batch(idG), 'pack'); for (let i = 0; i < m; i++) Actions.setCheck(idG, 'pack', i, true);
  ok('…QC không duyệt xuất mẻ đang giữ', /giữ/.test(thr(() => Actions.confirmStep(idG, 'pack', { by: 'Cô Tư' }))));
  Actions.qcReject(idG, 'Cô Tư', 'Làm nguội quá giờ');
  ok('QC không xuất → mẻ huỷ, món quay về chờ xếp mẻ', Data.batch(idG).status === 'cancelled' || Data.batch(idG).cancelled || Data.batch(idG).deleted);
  // 2) Chân bê nguyên khối không mượn giờ của bắp bê khoanh
  const tChan = Data.timingOf(Data.product('m_be_chan'), Data.recipe('r_sm06'));
  const tBap = Data.timingOf(Data.product('m_be_bap'), Data.recipe('r_sm06'));
  ok('SOP-2 · Bắp bê khoanh có khung xông thử 3–6 giờ', tBap.smoke === 360 && !tBap.unknown);
  ok('SOP-2 · Chân bê nguyên khối: giờ xông "chờ xác lập", không mượn giờ bắp khoanh', tChan.smoke === null && tChan.unknown && tChan.cut.id === 'be_chan_nguyen');
  const sgC = Data.suggestSlot({ dueAt: Data.addDays(Data.today(), 3) + 'T18:00', lines: [{ productId: 'm_be_chan', recipeId: 'r_sm06', gram: 4000, owner: 'MINE' }] });
  ok('SOP-2 · Gợi ý mẻ cho chân bê không bịa giờ xong (readyAt rỗng, lý do unknown)', sgC && sgC.readyAt == null && sgC.why === 'unknown', sgC && sgC.why);
  ok('SOP-2 · Đùi bê / dê nguyên da cũng chờ xác lập', Data.cut('be_dui_da').time === null && Data.cut('de_dui_da').time === null && Data.cut('be_dui_da').skin);
  // 3) 0,75 kg cá, SM05 mức 80% → mắm 10,8 g, vỏ quýt 1,08 g
  const c3 = Data.calcLevel('r_sm05', 0.75, 'prepped', 0.8); const sp = (n) => (c3.spices.find(x => x.name.startsWith(n)) || {}).need;
  ok('SOP-3 · 0,75 kg cá SM05 mức 80% → nước mắm đúng 10,8 g', near(sp('Nước mắm'), 10.8), sp('Nước mắm'));
  ok('SOP-3 · …vỏ quýt đúng 1,08 g', near(sp('Vỏ quýt'), 1.08), sp('Vỏ quýt'));
  ok('Ngưỡng an toàn tách theo nhóm: gà/vịt 74, thịt nguyên miếng 63 + nghỉ 3, cá 63', Data.cut('vit_uc').coreMin === 74 && Data.cut('bo_than').coreMin === 63 && Data.cut('bo_than').restMin === 3 && Data.cut('ca_loc_phile').coreMin === 63 && !Data.cut('ca_loc_phile').restMin);
  ok('Heo đen lai chưa phân loại giữ ngưỡng 74°C', Data.product('m_heoden').coreMin === 74);
}

/* v5.0 — Bảng giá & gia công (mục 6–7 file giá 14/12/2026) */
{
  const near1 = (a, b, t = 0.051) => Math.abs(a - b) <= t;
  const DOC = { m_bachi: [363.7, 455, 126.3, 1764], m_heoden: [344.5, 435, 120.5, 1753], m_vaimo: [246.5, 310, 78.5, 1490], m_heo_suon: [258.7, 325, 96.3, 1610], m_heo_changio: [193.5, 245, 71.5, 1891], m_xuong_heo: [135.1, 170, 39.9, 1056], m_bo_than: [366.6, 460, 128.4, 1869], m_nambo: [415.2, 520, 149.8, 2190], m_bo_suon: [367.6, 460, 127.4, 2018], m_xuong_bo: [123.9, 155, 41.1, 1214], m_de_dui: [380.1, 480, 129.9, 1980], m_de_dui_da: [353.2, 445, 131.8, 2402], m_be_dui_da: [358.6, 450, 136.4, 2563], m_ga_nguyen: [204.7, 260, 75.3, 1627], m_vit_nguyen: [200.6, 255, 74.4, 1875], m_ca_basa: [155.0, 195, 60.0, 1263], m_caloc: [251.0, 315, 84.0, 1374], m_cachem: [308.9, 390, 116.1, 1368] };
  const miss = Data.PRICE_ROWS.filter(r => !r.est).filter(r => { const c = Data.costCalc({ Q: 35, Y: 1 - r.loss / 100, T: (r.T[0] + r.T[1]) / 2, P: r.P, G: r.G, sell: r.sell, fee: r.fee }); const d = DOC[r.pid]; return !(near1(c.V, d[0]) && c.floor20 === d[1] && near1(c.profitPerKg, d[2]) && Math.abs(c.profitFee - d[3]) <= 2); }).map(r => r.name);
  ok('Bảng giá: 18 món tính lại khớp file (vốn/kg TP, sàn 20%, lãi/kg, lãi gia công mẻ 35 kg)', Data.PRICE_ROWS.filter(r => !r.est).length === 18 && !miss.length, miss.join(', '));
  const ex = Data.costCalc({ Q: 35, Y: 0.7, T: 5, P: 220, G: 18, sell: 490, fee: 85 }); const tot = Object.values(ex.cost).reduce((a, b) => a + b, 0);
  ok('Ví dụ ba chỉ đen 35 kg: TP 24,5 · tổng chi 8.911 · lãi bán 3.094 · gia công lãi 1.764', near1(ex.out, 24.5) && Math.round(tot) === 8911 && Math.round(ex.profitSell) === 3094 && Math.round(ex.profitFee) === 1764, [ex.out, tot, ex.profitSell, ex.profitFee].join(' / '));
  ok('Hao 35% → TP 22,75 kg, lãi bán 2.250,5', near1(Data.costCalc({ Q: 35, Y: 0.65, T: 5, P: 220, G: 18, sell: 490 }).profitSell, 2250.5));
  const so = Data.costCalc({ Q: 5, Y: 0.7, T: 5, P: 220, G: 18, fee: 85 });
  ok('Chạy riêng 5 kg: C = 100,6/kg, nên thu 135/kg thay vì 85', near1(so.C, 100.6) && so.feeSolo === 135);
  ok('Chặn Q ≤ 0, Y ngoài (0,1], f + m ≥ 1', !Data.costCalc({ Q: 0, Y: 0.7, T: 5, P: 1, G: 1 }).ok && !Data.costCalc({ Q: 1, Y: 1.2, T: 5, P: 1, G: 1 }).ok && !Data.costCalc({ Q: 1, Y: 0.7, T: 5, P: 1, G: 1, f: 0.5, m: 0.5 }).ok);
  ok('Mua nguyên con P0 = 80, thu sạch 50% → P = 160', Data.costCalc({ Q: 1, Y: 0.7, T: 1, P0: 80, R: 0.5, G: 0 }).P === 160);
  ok('Món lấy giá bảng: ba chỉ 490.000/kg TP, gia công 85.000/kg NL; gà hết "chưa có giá"', Data.product('m_bachi').price === 490000 && Data.product('m_bachi').fee === 85000 && Data.product('m_ga_nguyen').price === 280000 && !Data.product('m_ga_nguyen').priceTBD);
  Data.role = 'staff'; ok('Nhân viên không đổi được giá', /admin/.test(thr(() => Actions.setPrice('m_bachi', 1, 1)))); Data.role = 'admin';
  Actions.setPrice('m_bachi', 495000, 90000); ok('Admin áp giá mới cho món', Data.product('m_bachi').price === 495000 && Data.product('m_bachi').fee === 90000);
}

/* v5.1 — Sức chứa 30–40 kg tự điều chỉnh + giá suy từ thị trường */
{
  ok('Sức chứa mặc định: mục tiêu 35, khung 30–40 kg, tự điều chỉnh', (() => { const c = Data.capInfo(); return c.cap === 35 && c.min === 30 && c.max === 40 && c.auto; })());
  ok('Tải quy đổi: gà nguyên con ×1,3, xương ×0,9, thịt miếng ×1', Data.spaceOf(Data.product('m_ga_nguyen')) === 1.3 && Data.spaceOf(Data.product('m_xuong_heo')) === 0.9 && Data.spaceOf(Data.product('m_bachi')) === 1);
  ok('Cài đặt sai thứ tự (tối thiểu > mục tiêu) bị chặn', /tối thiểu/.test(thr(() => Actions.savePlan({ capMin: 38, capKg: 35, capMax: 40 }))));
  const mk = (day, load, held) => { Data.state.batches.push({ id: 'bcap' + day + load, name: 'x', day: Data.addDays(Data.today(), day), slot: 's1', startAt: Data.addDays(Data.today(), day) + 'T06:00', status: 'done', loadKg: load, cookHeld: held, history: [], flow: {} }); };
  mk(-3, 34, false); mk(-2, 35.5, false);
  ok('2 mẻ QC đạt ở ~35 kg → tự nâng thử 38 kg', Data.capInfo().cap === 38, Data.capInfo().why);
  mk(-1, 37, true);
  ok('Mẻ 37 kg bị giữ vì chưa đạt nhiệt tâm → tự hạ còn 34,5 kg', Data.capInfo().cap === 34.5, Data.capInfo().why);
  Data.state.batches = Data.state.batches.filter(b => !/^bcap/.test(b.id));
  Actions.savePlan({ capAuto: 0, capKg: 32 }); ok('Tắt tự điều chỉnh → dùng đúng số đặt tay', Data.capInfo().cap === 32);
  Actions.savePlan({ capAuto: 1, capKg: 35 });
  const sgF = Data.suggestSlot({ dueAt: Data.addDays(Data.today(), 4) + 'T18:00', lines: [{ productId: 'm_ga_nguyen', recipeId: 'r_sm01', gram: 30000, owner: 'MINE' }] });
  ok('30 kg gà nguyên con = 39 kg tải → không nhét vào mẻ đã có hàng vượt 35', sgF && (sgF.load + sgF.kg <= 35 || sgF.why !== 'ok' || sgF.load === 0), sgF && (sgF.load + '+' + sgF.kg));
  const est = Data.PRICE_ROWS.filter(r => r.est);
  ok('14 món thiếu giá được suy (giá mua thị trường + biên/hệ số trung vị bảng gốc)', est.length === 14 && est.every(r => r.sell > 0 && r.fee > 0 && r.sell % 5 === 0 && r.fee % 5 === 0));
  ok('Biên trung vị ~26%, hệ số phí ~2,4 × chi phí chế biến', Math.abs(Data.EST_RULE.margin - 0.262) < 0.01 && Math.abs(Data.EST_RULE.feeK - 2.45) < 0.05);
  ok('Gà bổ bướm suy ra đúng giá gà nguyên con (cùng giá mua 120)', Data.priceRow('m_ga_bobuom').sell === 280);
  ok('Không còn món thịt/cá nào "chưa có giá"', Data.state.products.filter(p => !p.archived && p.kind !== 'khac').every(p => p.price > 0 && !p.priceTBD), Data.state.products.filter(p => !p.archived && p.kind !== 'khac' && !(p.price > 0)).map(p => p.name).join(', '));
}
console.log(R.join('\n')); console.log(`\n${R.length - f}/${R.length} PASS`); process.exit(f ? 1 : 0);
