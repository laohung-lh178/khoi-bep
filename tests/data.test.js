// Kiểm thử dữ liệu & phép tính Khói Bếp Nhà v3. Chạy: node tests/data.test.js
const { Data, Actions } = require('../js/data.js');
const R = []; let f = 0; const ok = (n, c, i = '') => { if (!c) f++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); };
const near = (a, b, t = 1e-6) => Math.abs(a - b) <= t;
const thr = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };
Data.setClock('2026-12-07T08:00:00+07:00');
Data.load();
const S = () => Data.state;
ok('Dữ liệu mẫu: chỉ 6 vị SM01–SM06 (không còn công thức nền), 9 món, 6 đơn, 4 mẻ', S().recipes.length === 6 && S().recipes.every(r => /^SM0[1-6]$/.test(r.code)) && S().products.length === 9 && S().orders.length === 6 && S().batches.length === 4);
ok('Mỗi vị có ảnh riêng theo mã', S().recipes.every(r => r.photo === 'img/' + r.code.toLowerCase() + '.webp'));
ok('SM02 dùng ba chỉ hoặc nạc vai có mỡ; SM06 dùng nạm bò hoặc vai trâu', Data.recipe('r_sm02').meats.join() === 'm_bachi,m_vaimo' && Data.recipe('r_sm06').meats.join() === 'm_nambo,m_trau');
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
ok('Không cho dùng vị cá (SM05) cho thịt heo', /dành cho cá/.test(thr(() => Actions.saveOrder({ customerName: 'x', lines: [{ productId: 'm_heoden', gram: 1000, recipeId: 'r_sm05' }] }))));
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
ok('Không gán thịt heo cho vị cá SM05', /không cùng loại/.test(thr(() => Actions.saveRecipe({ ...Data.recipe('r_sm05'), meats: ['m_heoden'] }))));

/* Tiền, trạng thái */
ok('Tiền: cá chẽm 1 kg 580.000 + ba chỉ khách 0,75 × 60.000 + heo đen 520.000', Data.orderSum(Data.order(o.id)).total === 580000 + 45000 + 520000);
ok('Cọc lớn hơn tổng bị chặn', /cọc/.test(thr(() => Actions.saveOrder({ customerName: 'x', lines: [{ productId: 'm_goden', qty: 1 }], deposit: 999999 }))));
ok('Thu vượt bị chặn', /Vượt/.test(thr(() => Actions.addPayment(o.id, 99999999))));
ok('Giờ nhận sau giờ giao bị chặn', /trước giờ giao/.test(thr(() => Actions.saveOrder({ customerName: 'x', lines: [{ productId: 'm_heoden', gram: 1000, owner: 'CUSTOMER' }], receiveAt: '2026-12-10T10:00', dueAt: '2026-12-09T10:00' }))));
ok('Rượu không nhận "của khách"', /không nhận/.test(thr(() => Actions.saveOrder({ customerName: 'x', lines: [{ productId: 'm_goden', qty: 1, owner: 'CUSTOMER' }] }))));
ok('Đơn đã xếp mẻ → Đã lên lịch', Data.orderStatus(Data.order(o.id)) === 'Đã lên lịch');

/* Quy trình 8 bước + bản chụp công thức */
const tickAll = (bid, k) => { const n = Actions.checkCount(Data.batch(bid), k); for (let i = 0; i < n; i++) Actions.setCheck(bid, k, i, true); if (k === 'check') Data.batchRoster(Data.batch(bid)).forEach(r => Actions.setCheck(bid, k, 'r:' + r.key, true)); };
ok('Không nhảy bước', /bước 1/.test(thr(() => Actions.confirmStep(b.id, 'prep'))));
ok('Chưa đánh dấu đủ hàng từng khách (theo mã KH) thì không chốt được mẻ', /Chưa xác nhận đủ hàng: KH\d{3}/.test(thr(() => Actions.confirmStep(b.id, 'check'))));
ok('Chốt mẻ liệt kê từng khách theo mã + mã đơn', Data.batchRoster(Data.batch(b.id)).every(r => !r.order || (/^KH\d{3}$/.test(r.code) && r.orderCode)));
tickAll(b.id, 'check'); Actions.confirmStep(b.id, 'check');
ok('Qua bước 1 → Đang làm', Data.batch(b.id).status === 'doing');
tickAll(b.id, 'prep');
ok('Sơ chế thiếu kg thực bị chặn', /kg sau sơ chế/.test(thr(() => Actions.confirmStep(b.id, 'prep'))));
Data.breakdown(Data.batch(b.id)).groups.forEach(x => Actions.setStepValue(b.id, 'prepKg', x.key, x.key.startsWith('m_heoden') ? 1.8 : +(x.prepEst.toFixed(3))));
Actions.confirmStep(b.id, 'prep');
ok('Sau sơ chế giữ bản chụp công thức của mẻ', !!Data.batch(b.id).recipeSnap && !!Data.batch(b.id).recipeSnap.r_sm01);
const before = Data.breakdown(Data.batch(b.id)).groups.find(x => x.recipe.id === 'r_sm01').spices[0].need;
ok('Gia vị tính theo kg sơ chế thực (SM01 1,8 kg → mắm 36)', near(before, 36));
Actions.saveRecipe({ ...Data.recipe('r_sm01'), lines: Data.recipe('r_sm01').lines.map(l => l.ingredientId === 'i_mam' ? { ...l, perKg: 25 } : l) });
ok('Sửa công thức SM01 sau đó: mẻ cũ vẫn giữ định mức đã chốt', near(Data.breakdown(Data.batch(b.id)).groups.find(x => x.recipe.id === 'r_sm01').spices[0].need, 36));
ok('…còn tính nhanh/mẻ mới dùng định mức mới (25 g/kg)', near(Data.calcRecipe('r_sm01', 1, 'prepped').spices[0].need, 25));
ok('Qua sơ chế thì khoá thêm/gỡ món', /sơ chế/.test(thr(() => Actions.assignLine(o.id, o.lines[0].id, null))));
tickAll(b.id, 'weigh'); Actions.confirmStep(b.id, 'weigh');
tickAll(b.id, 'marinate'); Actions.confirmStep(b.id, 'marinate');
tickAll(b.id, 'oven');
ok('Chưa đủ giờ ướp → hỏi lại', /^EARLY:/.test(thr(() => Actions.confirmStep(b.id, 'oven'))));
Actions.confirmStep(b.id, 'oven', { force: true });
tickAll(b.id, 'cook');
Data.breakdown(Data.batch(b.id)).groups.forEach(x => Actions.setStepValue(b.id, 'core', x.key, 70));
ok('SM01 (heo đen lai) 70°C → không qua, cần 74', /cần ≥ 74/.test(thr(() => Actions.confirmStep(b.id, 'cook'))));
Data.breakdown(Data.batch(b.id)).groups.forEach(x => Actions.setStepValue(b.id, 'core', x.key, 75));
Actions.confirmStep(b.id, 'cook');
tickAll(b.id, 'cool'); Actions.confirmStep(b.id, 'cool');
tickAll(b.id, 'pack'); Actions.confirmStep(b.id, 'pack');
ok('Xong bước 8 → mẻ Xong, đơn chờ giao', Data.batch(b.id).status === 'done' && Data.orderStatus(Data.order(o.id)) === 'Xong · chờ giao');
ok('Xác nhận lặp sau khi xong bị chặn', /hoàn thành tất cả/.test(thr(() => Actions.confirmStep(b.id, 'pack'))));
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
ok('Giờ xong = bắt đầu + 60 sơ chế + 360 ướp SM02 + 240 lò→đóng gói', sg1.readyAt === Data.addMinutes(sg1.startAt, 660), sg1.startAt + ' → ' + sg1.readyAt);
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
console.log(R.join('\n')); console.log(`\n${R.length - f}/${R.length} PASS`); process.exit(f ? 1 : 0);
