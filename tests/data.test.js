// Kiểm thử dữ liệu & phép tính Khói Bếp Nhà v3. Chạy: node tests/data.test.js
const { Data, Actions } = require('../js/data.js');
const R = []; let f = 0; const ok = (n, c, i = '') => { if (!c) f++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); };
const near = (a, b, t = 1e-6) => Math.abs(a - b) <= t;
const thr = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };
Data.setClock('2026-12-07T08:00:00+07:00');
Data.load();
const S = () => Data.state;
ok('Dữ liệu mẫu: 6 công thức (4 vị trên Menu + SM05, SM06 đã ẩn), 40 món (vai trâu lưu trữ), 6 đơn, 4 mẻ', S().recipes.length === 6 && Data.menuRecipes().map(r => r.code).join() === 'SM01,SM02,SM03,SM04' && S().products.length === 40 && S().products.filter(p => p.archived).map(p => p.id).join() === 'm_trau' && S().orders.length === 6 && S().batches.length === 4);
ok('SM05, SM06 chỉ ẩn, không xoá, có ghi lý do', ['r_sm05', 'r_sm06'].every(id => Data.recipe(id).hidden && !Data.recipe(id).deleted && /27\/12/.test(Data.recipe(id).hiddenNote)));
ok('Mỗi vị có ảnh riêng theo mã', S().recipes.every(r => r.photo === 'img/' + r.code.toLowerCase() + '.webp'));
ok('Món cũ gắn quy cách 27/12: ba chỉ H01, nạc vai H03, nạm bò T02, cá lóc F01, xương B01', [['m_bachi', 'H01'], ['m_heoden', 'H03'], ['m_nambo', 'T02'], ['m_caloc', 'F01'], ['m_xuong_heo', 'B01']].every(([id, c]) => Data.product(id).cutId === c));
ok('Mọi món đang bán dùng vị có trên Menu', S().products.filter(p => !p.archived && p.recipeId).every(p => Data.menuRecipes().some(r => r.id === p.recipeId)));
ok('Đủ 31 quy cách đều có món', Data.CUTS.length === 31 && Data.CUTS.every(c => S().products.some(p => p.cutId === c.id && !p.archived)));
ok('Mọi gia vị cân bằng gram', S().ingredients.every(i => i.unit === 'g'));

/* Bản 27/12/2026: nền theo phần cắt + phần hương × hệ số hương */
const tot = (rid, base) => Data.calcLevel(rid, 1, 'prepped', 1, base).total;
[['r_sm01', 30], ['r_sm02', 39.2], ['r_sm03', 36], ['r_sm04', 30.5]].forEach(([id, v]) => ok(`Tổng 1 kg nền N ${Data.recipe(id).code} = ${v} g`, near(tot(id, 'N'), v), tot(id, 'N')));
const g = (c, id) => (c.spices.find(x => x.ingredientId === id) || { need: 0 }).need;
const h01 = Data.calcLevel('r_sm01', 1, 'prepped', 1, 'N');
ok('H01 SM01 1 kg: nền 12 + 4 + 6 + 1,5 + 1 = 24,5 g, hương 5,5 g (mục 1.3)', near(['i_muoibien', 'i_thotnot', 'i_mam', 'i_bottoi', 'i_bothanh'].reduce((a, k) => a + g(h01, k), 0), 24.5) && near(h01.total - 24.5, 5.5));
const f1 = Data.calc('m_caloc', 0.75, 'prepped');
ok('0,75 kg cá lóc phi lê (F01, nền F) × SM04: muối 6, đường 2,25, mắm 3, tỏi 0,6, hành 0,375, lá mắc mật 0,9 (mục 2.1)', f1.base === 'F' && near(g(f1, 'i_muoibien'), 6) && near(g(f1, 'i_thotnot'), 2.25) && near(g(f1, 'i_mam'), 3) && near(g(f1, 'i_bottoi'), 0.6) && near(g(f1, 'i_bothanh'), 0.375) && near(g(f1, 'i_lamacmat'), 0.9));
const g5 = Data.calc('m_ga_nguyen', 1.5, 'prepped'); const g5b = Data.calcLevel('r_sm04', 1.5, 'prepped', 1, 'X');
ok('1,5 kg gà nguyên con (G05, nền X) × SM04: muối 13,5, đường 4,5, mắm 7,5, lá 2,4, ớt bột 0,96, ớt vảy 0,36', near(g(g5b, 'i_muoibien'), 13.5) && near(g(g5b, 'i_thotnot'), 4.5) && near(g(g5b, 'i_mam'), 7.5) && near(g(g5b, 'i_lamacmat'), 2.4) && near(g(g5b, 'i_otbot'), 0.96) && near(g(g5b, 'i_otvay'), 0.36) && g5.base === 'X');
const bone = Data.calc('m_xuong_heo', 1, 'prepped');
ok('Xương nấu nước dùng (nền B): không muối, đường, mắm; chỉ 25% phần hương', bone.base === 'B' && !g(bone, 'i_muoibien') && !g(bone, 'i_mam') && near(g(bone, 'i_macken'), 1.5 * 0.25));
ok('SM02 có mật ong 12 g/kg ở nền N, không dầu', Data.recipe('r_sm02').byBase.N.find(l => l.ingredientId === 'i_matong').perKg === 12 && !Data.recipe('r_sm02').lines.some(l => l.ingredientId === 'i_dau'));
ok('SM03 Lửa Rừng Tiêu Đỏ dùng tiêu đỏ, paprika, lá nguyệt quế', ['i_tieudo', 'i_paprika', 'i_languyetque'].every(id => Data.recipe('r_sm03').lines.some(l => l.ingredientId === id)));
ok('Tên 4 vị theo file 27/12', ['Hương Rừng Nguyên Bản', 'Mật Rừng Tây Nguyên', 'Lửa Rừng Tiêu Đỏ', 'Mắc Mật Hương Núi'].every((n, i) => Data.recipe('r_sm0' + (i + 1)).name === n));
ok('Hệ số vị 80% nhân đều mọi dòng', near(Data.calcLevel('r_sm01', 1, 'prepped', 0.8, 'N').total, 24));
ok('Nhập kg sống: 1 kg nạc vai (SM01, sơ chế 0,92) → muối 11,04 g', near(g(Data.calc('m_heoden', 1, 'raw'), 'i_muoibien'), 0.92 * 12));
ok('10 kg gấp đúng 10 lần', near(Data.calcLevel('r_sm03', 10, 'prepped', 1, 'N').total, 360));
ok('Mỗi vị có đủ bốn tầng hương', Data.menuRecipes().every(r => ['giua', 'nen', 'hau'].every(k => r.layers[k].length > 10)));
ok('Gia vị bột mới có giá ước tính (sửa được)', ['i_muoibien', 'i_bottoi', 'i_lamacmat', 'i_languyetque'].every(id => Data.ingredient(id) && Data.ingredient(id).price > 0));
ok('Chi phí gia vị theo công thức mới cho bảng giá (nghìn đ/kg NL)', Data.spiceK('m_bachi') > 0 && Data.spiceK('m_bachi') < 20, Data.spiceK('m_bachi'));
Actions.saveRecipe({ ...Data.recipe('r_sm02'), sourceVerified: true });
ok('Đã xác minh nguồn mật → dùng tên "Mật Rừng Tây Nguyên"', Data.rDisplay(Data.recipe('r_sm02')) === 'Mật Rừng Tây Nguyên');

/* Đơn chọn theo mã vị */
const b = Actions.saveBatch({ startAt: Data.today() + 'T09:00', name: 'Test' });
const o = Actions.saveOrder({ customerName: 'T', lines: [{ productId: 'm_cachem', gram: 1000, recipeId: 'r_sm04' }, { productId: 'm_bachi', gram: 750, owner: 'CUSTOMER', recipeId: 'r_sm02' }, { productId: 'm_heoden', gram: 1000, recipeId: 'r_sm01' }] });
ok('Khách chọn SM04 cho cá chẽm → dòng mang đúng mã', o.lines[0].recipeId === 'r_sm04');
ok('SM01–SM04 là vị chung thịt & cá (nền theo quy cách)', ['r_sm01', 'r_sm04'].every(id => Data.recipe(id).kind === 'chung'));
const rCa = Actions.saveRecipe({ code: 'CA01', kind: 'ca', name: 'Cá thử', prep: 0.9, cook: 0.8, lines: [{ ingredientId: 'i_muoi', perKg: 5 }], meats: ['m_caloc'] });
ok('Vị đặt riêng cho cá thì không dùng cho thịt heo', /dành cho cá/.test(thr(() => Actions.saveOrder({ customerName: 'x', lines: [{ productId: 'm_heoden', gram: 1000, recipeId: rCa.id }] }))));
ok('Không chọn mã → lấy vị mặc định của món (nạm bò → SM03)', Actions.saveOrder({ customerName: 'y', lines: [{ productId: 'm_nambo', gram: 500 }] }).lines[0].recipeId === 'r_sm03');
o.lines.forEach(l => Actions.assignLine(o.id, l.id, b.id));
let bd = Data.breakdown(Data.batch(b.id));
ok('Mẻ nhóm theo món + mã vị (3 nhóm)', bd.groups.length === 3 && bd.groups.some(x => x.label === 'Cá chẽm phi lê · SM04'));
const mam = bd.ingredients.find(i => i.ingredientId === 'i_mam');
const expM = (1 / (0.94 * 0.79)) * 0.94 * 4 + (1 / (0.92 * 0.72)) * 0.92 * 6 + 0.75 * 0.95 * 6;
ok('Nước mắm cả mẻ = cá nền F (4) + nạc vai nền N (6) + ba chỉ khách nền N (6 g/kg) theo kg sơ chế', near(mam.need, expM), mam.need + ' / ' + expM);
ok('Ba chỉ SM02 của khách 0,75 kg → muối 8,55 g (0,7125 kg sơ chế × 12)', near((bd.groups.find(x => x.recipe.id === 'r_sm02').spices.find(s => s.ingredientId === 'i_muoibien') || {}).need, 0.7125 * 12));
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
const before = Data.breakdown(Data.batch(b.id)).groups.find(x => x.recipe.id === 'r_sm01').spices.find(s => s.ingredientId === 'i_mam').need;
ok('Gia vị tính theo kg sơ chế thực (SM01 1,8 kg nền N → mắm 10,8)', near(before, 10.8), before);
Actions.saveRecipe({ ...Data.recipe('r_sm01'), lines: Data.recipe('r_sm01').lines.map(l => l.ingredientId === 'i_mam' ? { ...l, perKg: 25 } : l) });
ok('Sửa công thức SM01 sau đó: mẻ cũ vẫn giữ định mức đã chốt', near(Data.breakdown(Data.batch(b.id)).groups.find(x => x.recipe.id === 'r_sm01').spices.find(s => s.ingredientId === 'i_mam').need, 10.8));
ok('…còn tính nhanh/mẻ mới dùng định mức mới (25 g/kg)', near(Data.calcRecipe('r_sm01', 1, 'prepped').spices.find(s => s.ingredientId === 'i_mam').need, 25) && near(Data.calcLevel('r_sm01', 1, 'prepped', 1, 'N').spices.find(s => s.ingredientId === 'i_mam').need, 25));
ok('Qua sơ chế thì khoá thêm/gỡ món', /sơ chế/.test(thr(() => Actions.assignLine(o.id, o.lines[0].id, null))));
const g01 = Data.breakdown(Data.batch(b.id)).groups.find(x => x.recipe.id === 'r_sm01');
Actions.setStepValue(b.id, 'level', g01.key, 0.8);
ok('Hệ số vị 80% áp vào mẻ (mắm 10,8 → 8,64)', near(Data.breakdown(Data.batch(b.id)).groups.find(x => x.key === g01.key).spices.find(s => s.ingredientId === 'i_mam').need, 8.64));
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
const LB = [{ productId: 'm_heo_suon', recipeId: 'r_sm03', gram: 1500, owner: 'MINE' }];
const sg1 = Data.suggestSlot({ dueAt: D1 + 'T20:00', lines: LB }); // mẻ chiều nay đã có nạm bò T02 (ướp 12 g + xông 9 g theo file 27/12) → xong 16:00 mai
const tb = Data.timingOf(Data.product('m_heo_suon'), Data.recipe('r_sm03'));
ok('Sườn heo theo hồ sơ H04: ướp tối thiểu 360 ph, xông tối đa 300 ph', tb.mar === 360 && tb.smoke === 300 && tb.cut.id === 'H04');
const tbc = Data.timingOf(Data.product('m_bachi'), Data.recipe('r_sm02'));
ok('Ba chỉ H01 theo file 27/12: ướp 22–30 giờ (1320 ph), xông tối đa 240 ph', tbc.mar === 1320 && tbc.smoke === 240 && tbc.cut.id === 'H01');
ok('Giờ xong ≥ bắt đầu + 60 sơ chế + 360 ướp + 300 xông + 120 làm nguội (lấy món lâu nhất trong mẻ)', sg1.readyAt >= Data.addMinutes(sg1.startAt, 840), sg1.startAt + ' → ' + sg1.readyAt);
ok('Giao mai 20:00 → mẻ chiều nay (muộn nhất còn kịp, tính cả món lâu nhất đã có trong mẻ)', sg1.day === T && sg1.slot === 's3' && sg1.why === 'ok', sg1.label + ' ' + sg1.why + ' ' + sg1.day + ' ' + T + ' ' + sg1.readyAt);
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
  const allG = Data.breakdown(Data.batch(idG)).groups; const gG = allG.find(g => g.cut && g.cut.id === 'G05');
  allG.filter(g => g !== gG).forEach(g => { g.probes.forEach((_, i) => Actions.setStepValue(idG, 'probe', g.key + '|' + i, 80)); if (g.restMin) Actions.setStepValue(idG, 'rest', g.key, 5); });
  ok('SOP-1 · Gà nguyên con (G05) có đủ điểm đo theo file 27/12, ngưỡng 74°C', gG.cut.id === 'G05' && gG.probes.length === Data.cut('G05').probes.length && gG.probes.length >= 3 && gG.coreTemp === 74, gG.probes.length);
  gG.probes.forEach((_, i) => Actions.setStepValue(idG, 'probe', gG.key + '|' + i, i === 1 ? 72 : 76));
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
  const tChan = Data.timingOf(Data.product('m_be_chan'), Data.recipe('r_sm01'));
  const tBap = Data.timingOf(Data.product('m_be_bap'), Data.recipe('r_sm03'));
  ok('SOP-2 · Bắp bê khoanh có khung xông thử 3–6 giờ', tBap.smoke === 360 && !tBap.unknown);
  ok('SOP-2 · Chân bê nguyên khối: giờ xông "chờ xác lập", không mượn giờ bắp khoanh', tChan.smoke === null && tChan.unknown && tChan.cut.id === 'T06');
  const sgC = Data.suggestSlot({ dueAt: Data.addDays(Data.today(), 3) + 'T18:00', lines: [{ productId: 'm_be_chan', recipeId: 'r_sm01', gram: 4000, owner: 'MINE' }] });
  ok('SOP-2 · Gợi ý mẻ cho chân bê không bịa giờ xong (readyAt rỗng, lý do unknown)', sgC && sgC.readyAt == null && sgC.why === 'unknown', sgC && sgC.why);
  ok('SOP-2 · Đùi bê / dê nguyên da (T06, D02) chờ xác lập; mã cũ vẫn tra được', Data.cut('T06').time === null && Data.cut('D02').time === null && Data.cut('T06').skin && Data.cut('be_dui_da') && Data.cut('be_dui_da').time === null);
  // 3) 0,75 kg cá lóc F01, SM04 mức 80% → mắm 2,4 g, lá mắc mật 0,72 g
  const c3 = Data.calcLevel('r_sm04', 0.75, 'prepped', 0.8, 'F'); const sp = (n) => (c3.spices.find(x => x.name.startsWith(n)) || {}).need;
  ok('SOP-3 · 0,75 kg cá nền F, SM04 mức 80% → nước mắm đúng 2,4 g', near(sp('Nước mắm'), 2.4), sp('Nước mắm'));
  ok('SOP-3 · …lá mắc mật đúng 0,72 g', near(sp('Lá mắc mật'), 0.72), sp('Lá mắc mật'));
  ok('Ngưỡng an toàn tách theo nhóm: gà/vịt 74, thịt nguyên miếng 63 + nghỉ 3, cá 72 giữ 30 phút, xương 74', Data.cut('V01').coreMin === 74 && Data.cut('T01').coreMin === 63 && Data.cut('T01').restMin === 3 && Data.cut('F01').coreMin === 72 && Data.cut('F01').holdMin === 30 && !Data.cut('F01').restMin && Data.cut('B01').coreMin === 74);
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

/* v5.6 — Phí gia công Đồng Kho BKN-GC-DK-01 (bảng kiểm tra mục 5 của file 28/12/2026) */
{
  Data.role = 'admin';
  const H2 = (Q, P, x = {}) => Data.gcCalc({ Q, P, h: Data.feeHours('H02'), code: 'H02', ...x });
  ok('Giờ máy dự trù: H02 3,5 giờ, H01 4,5 giờ (gồm 30 phút làm nóng)', Data.feeHours('H02') === 3.5 && Data.feeHours('H01') === 4.5);
  const f2 = H2(10, 35000), f1 = Data.gcCalc({ Q: 10, P: 40000, h: 4.5 });
  ok('Chi phí chung F/mẻ: H02 359.500, H01 376.500; b = 6.000 + 8.000 × 70% = 11.600', f2.F === 359500 && f1.F === 376500 && Math.abs(f2.b - 11600) < 1e-9);
  ok('H02 0,75 kg × 35.000 → phần tiền theo kg 26.250 đ, không tự duyệt mở tủ riêng', H2(0.75, 35000).rev === 26250 && H2(0.75, 35000).status === 'block');
  const a5 = H2(5, 35000);
  ok('H02 5 kg riêng: thu 175.000, chi 417.500, thiếu 242.500 → chặn báo tự động', a5.rev === 175000 && Math.round(a5.cost) === 417500 && Math.round(a5.net) === -242500 && a5.status === 'block');
  const a20 = H2(20, 30000);
  ok('H02 20 kg × 30.000 → còn 8.500 đ, không đủ điều kiện giá đặc biệt (vốn/kg > 22.500)', Math.round(a20.net) === 8500 && a20.special && !a20.specialOk && a20.status !== 'ok');
  ok('…kể cả khi đánh dấu đã duyệt, vốn/kg 29.575 > 22.500 vẫn không đủ', !H2(20, 30000, { approved: true }).specialOk);
  const a25 = H2(25, 35000);
  ok('H02 25 kg × 35.000 → dư 225.500, biên 25,8%, chỉ còn 6.750 trước khi dưới 25%', Math.round(a25.net) === 225500 && Math.abs(a25.margin - 0.2577) < 0.0005 && Math.round(a25.slack) === 6750 && a25.status === 'ok');
  ok('…nếu gia vị thực 18.000 đ/kg thì cùng mẻ âm 74.500', Math.round(H2(25, 35000, { G: 18000 }).net) === -74500);
  const b20 = Data.gcCalc({ Q: 20, P: 40000, h: 4.5 });
  ok('H01 20 kg × 40.000 → dư 191.500, biên 23,94% → cần duyệt', Math.round(b20.net) === 191500 && Math.abs(b20.margin - 0.239375) < 1e-6 && b20.status === 'review');
  const want = { 5: [-267500, -242500, -234500], 10: [-175500, -125500, -92500], 15: [-83500, -8500, 49500], 20: [8500, 108500, 191500], 25: [100500, 225500, 333500], 30: [192500, 342500, 475500], 35: [284500, 459500, 617500] };
  ok('Bảng số dư 5–35 kg khớp file (H02 30k / H02 35k / H01 40k)', Object.entries(want).every(([q, v]) => [H2(+q, 30000).net, H2(+q, 35000).net, Data.gcCalc({ Q: +q, P: 40000, h: 4.5 }).net].every((x, i) => Math.round(x) === v[i])));
  ok('Hoà vốn / biên 25%: H02 30k 20 / 33 kg, H02 35k 16 / 25 kg, H01 40k 14 / 21 kg', [[H2(1, 30000), 20, 33], [H2(1, 35000), 16, 25], [Data.gcCalc({ Q: 1, P: 40000, h: 4.5 }), 14, 21]].every(([x, be, t]) => Math.ceil(x.beKg) === be && Math.ceil(x.tKg) === t));
  ok('Trần vốn/kg để đạt 25%: 22.500 / 26.250 / 30.000', H2(1, 30000).capKg === 22500 && H2(1, 35000).capKg === 26250 && Data.gcCalc({ Q: 1, P: 40000, h: 4.5 }).capKg === 30000);
  ok('Giá trọn mẻ chạy riêng = tổng chi / 0,75 làm tròn lên 5.000 (H02 5 kg → 560.000)', a5.solo === 560000);
  ok('Hai lượt máy thì cộng chi phí chung cả hai lượt', H2(10, 35000, { runs: 2 }).F === 2 * 359500);
  ok('Thiếu Q hoặc giờ máy → chặn tự chốt', !Data.gcCalc({ Q: 0, P: 35000, h: 3.5 }).ok && !Data.gcCalc({ Q: 5, P: 35000 }).ok && Data.gcCalc({ Q: 5, P: 35000 }).status === 'block');
  ok('T06, D02, B01, B02 báo riêng (null, không điền 0, không mượn giá mã gần nhất)', ['T06', 'D02', 'B01', 'B02'].every(k => Data.feeOf(k) === null) && Data.feeOf('T05') === 40000);
  ok('Đủ 31 mã trong biểu phí, khớp 31 quy cách', Object.keys(Data.FEE_TABLE).length === 31 && Data.CUTS.every(c => Data.feeOf(c.id) !== undefined));
  const before = Data.product('m_bachi').fee; const oldOrder = Actions.saveOrder({ customerName: 'Khách cũ GC', lines: [{ productId: 'm_bachi', recipeId: 'r_sm01', gram: 3000, owner: 'CUSTOMER' }] });
  ok('Trước khi áp: bản xem trước, phí cũ giữ nguyên', !Data.feeApplied() && before > 40000 && oldOrder.lines[0].price === before);
  Data.role = 'staff'; ok('Nhân viên không áp được biểu phí', /admin/.test(thr(() => Actions.applyFeeTable('NV')))); Data.role = 'admin';
  ok('Áp biểu phí phải có tên người duyệt', /người duyệt/.test(thr(() => Actions.applyFeeTable(''))));
  const n = Actions.applyFeeTable('Chủ bếp');
  ok('Áp cho đơn mới: ba chỉ đen H01 40.000, ba chỉ chia thanh H02 35.000, gà 35.000, ghi người duyệt + mã biểu phí', n > 0 && Data.product('m_bachi').fee === 40000 && Data.product('m_h02').fee === 35000 && Data.product('m_ga_nguyen').fee === 35000 && Data.product('m_bachi').feeBy === 'Chủ bếp' && Data.product('m_bachi').feeCode === 'BKN-GC-DK-01');
  ok('Giá bán thành phẩm giữ nguyên', Data.product('m_bachi').price === 495000 || Data.product('m_bachi').price === 490000);
  ok('Đơn cũ đã lưu không tự đổi phí', Data.order(oldOrder.id).lines[0].price === before);
  const nw = Actions.saveOrder({ customerName: 'Hộ gia đình', lines: [{ productId: 'm_bachi', recipeId: 'r_sm01', gram: 3000, owner: 'CUSTOMER' }, { productId: 'm_bachi', recipeId: 'r_sm01', gram: 1000 }] });
  ok('Đơn mới khách mang ba chỉ đen: thu 40.000/kg theo cân nhận (3 kg = 120.000), dòng bán thành phẩm vẫn giá bán', nw.lines[0].price === 40000 && nw.lines[0].feeCode === 'BKN-GC-DK-01' && nw.lines[1].price === Data.product('m_bachi').price && Data.orderSum(nw).total >= 120000);
  ok('Mã báo riêng: dòng của khách phải nhập phí (không để 0)', /báo riêng/.test(thr(() => Actions.saveOrder({ customerName: 'Đùi bê', lines: [{ productId: 'm_be_chan', recipeId: 'r_sm01', gram: 3000, owner: 'CUSTOMER' }] }))) && Actions.saveOrder({ customerName: 'Đùi bê 2', lines: [{ productId: 'm_be_chan', recipeId: 'r_sm01', gram: 3000, owner: 'CUSTOMER', price: 50000 }] }).lines[0].feeCode === 'tay');
  ok('Sửa đơn cũ (không đổi giá) vẫn giữ giá đã chốt', Actions.saveOrder({ ...Data.order(oldOrder.id), lines: Data.order(oldOrder.id).lines.map(l => ({ ...l })) }).lines[0].price === before);
  Actions.revertFeeTable();
  ok('Quay về phí cũ được', !Data.feeApplied() && Data.product('m_bachi').fee === before && !Data.product('m_be_chan').feeQuote);
}
console.log(R.join('\n')); console.log(`\n${R.length - f}/${R.length} PASS`); process.exit(f ? 1 : 0);
