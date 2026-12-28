/* Bếp Khói Nhà — Mẻ thử: ướp lạnh, hong se, xông sồi, nghỉ thịt (bản tổng hợp 27/12/2026).
   Nguồn: Bep_Khoi_Nha_Tong_Hop_Uop_Hong_Xong_Nghi_1kg.md. Đây là bộ thử tại bếp, (từ v5.5.0 cũng là nguồn công thức của Menu 4 vị SM01–SM04)
   và phiếu mẻ bán: không sửa công thức, hồ sơ phần cắt hay mẻ đang có.
   Thời gian lưu dạng giờ địa phương 'YYYY-MM-DDTHH:mm' như phần còn lại của app. */
(function (root) {
  'use strict';
  const H = 60;

  /* ---------- 2.1 Nền theo phần cắt (g/kg nguyên liệu, cân sau sơ chế, thấm ráo) ---------- */
  const BASES = {
    N: { code: 'N', name: 'Thịt nguyên miếng không xương', hint: 'Ba chỉ có bì, ức lọc xương', salt: 12, sugar: 4, mam: 6, garlic: 1.5, shallot: 1, k: 1 },
    X: { code: 'X', name: 'Thịt còn xương', hint: 'Sườn, chân, gà/vịt cả con, cánh, đùi (cân cả xương)', salt: 9, sugar: 3, mam: 5, garlic: 1.2, shallot: 0.8, k: 0.8 },
    F: { code: 'F', name: 'Phi lê cá, khúc cá ít xương', hint: '', salt: 8, sugar: 3, mam: 4, garlic: 0.8, shallot: 0.5, k: 0.6 },
    C: { code: 'C', name: 'Cá còn đầu, xương, xẻ bướm', hint: 'Đã bỏ mang và nội tạng, cân cả khung', salt: 6, sugar: 2, mam: 3, garlic: 0.6, shallot: 0.4, k: 0.5 },
    B: { code: 'B', name: 'Xương nấu nước dùng', hint: 'Ít thịt bám. Nêm nồi sau khi hầm', salt: 0, sugar: 0, mam: 0, garlic: 0, shallot: 0, k: 0.25 }
  };
  const BASE_ING = [['salt', 'Muối biển mịn'], ['sugar', 'Đường thốt nốt'], ['mam', 'Nước mắm'], ['garlic', 'Bột tỏi'], ['shallot', 'Bột hành tím']];

  /* ---------- 2.2 Phần hương (g/kg, trước khi nhân hệ số hương) ---------- */
  const AROMA_ING = [
    ['mackhen', 'Mắc khén'], ['doi', 'Hạt dổi ăn'], ['tieuden', 'Tiêu đen'], ['tieudo', 'Tiêu đỏ chín khô'],
    ['otbot', 'Ớt bột cay', 'chili'], ['otvay', 'Ớt vảy cay', 'chili'], ['paprika', 'Paprika ngọt'], ['mat', 'Mật ong', 'liquid'],
    ['quyt', 'Bột vỏ quýt'], ['gung', 'Bột gừng'], ['rieng', 'Bột riềng'], ['sa', 'Bột sả'],
    ['macmat', 'Lá mắc mật khô', 'leaf'], ['nguyetque', 'Lá nguyệt quế khô', 'leaf']
  ];
  const VIBES = {
    SM01: { code: 'SM01', name: 'Hương Rừng Nguyên Bản', layer: 'Tê thơm, hậu sồi rõ', tryWith: 'Ba chỉ, thăn bê, đùi dê', g: { mackhen: 1.5, doi: 0.5, tieuden: 1.5, otbot: 0.4, quyt: 0.3, rieng: 0.5, sa: 0.8 },
      how: 'Rang mắc khén nhẹ, nướng hạt dổi vừa dậy mùi, để nguội rồi giã. Trộn với tiêu, sả và riềng. Không tăng ớt nếu muốn giữ độ tê thơm riêng của mắc khén.' },
    SM02: { code: 'SM02', name: 'Mật Rừng Tây Nguyên', layer: 'Mật dịu, quýt sáng, gừng ấm', tryWith: 'Ba chỉ, ức vịt, cá béo', g: { mackhen: 0.3, tieuden: 0.5, otbot: 0.2, mat: 12, quyt: 1.2, gung: 0.5 },
      how: 'Dùng bột từ lớp vỏ quýt màu cam, ít cùi trắng. Trộn với mật và gừng thành lớp mỏng, không quét thêm lúc xông. Nếu đắng, thử giảm bột quýt từ 1,2 xuống 0,8 g/kg ở mẻ riêng. Chỉ dùng tên Tây Nguyên khi nguồn mật phù hợp.' },
    SM03: { code: 'SM03', name: 'Lửa Rừng Tiêu Đỏ', layer: 'Cay rõ, tiêu giã, hậu nguyệt quế', tryWith: 'Nạm, sườn bò, sườn heo', g: { mackhen: 1, doi: 0.3, tieuden: 2, tieudo: 2, otbot: 2.5, otvay: 1, paprika: 2, rieng: 0.5, nguyetque: 0.2 },
      how: 'Dùng tiêu đỏ chín khô, ớt cay và paprika ngọt không hun khói. Lá nguyệt quế khô ẩm thực (Laurus nobilis), không hái lá cây cảnh: dùng lá to, vò nhẹ, áp vào thịt lúc ướp. Đếm và lấy hết lá cứng trước khi xông. Không nghiền vụn để ăn.' },
    SM04: { code: 'SM04', name: 'Mắc Mật Hương Núi', layer: 'Lá mắc mật, thơm bùi, cay ấm', tryWith: 'Gà, vịt, dê, cá lóc', g: { mackhen: 0.4, tieuden: 0.7, otbot: 0.8, otvay: 0.3, quyt: 0.3, gung: 0.5, rieng: 0.5, sa: 0.5, macmat: 2 },
      how: 'Lá mắc mật KHÔ loại gia vị: vò nhẹ, bỏ cuống cứng, giữ mảnh to, xoa cùng phần hương. Gỡ lá trước khi xông. Không cộng thêm 8 g lá tươi của bản cũ. Hương lá yếu thì thử 2,5 g/kg nền N ở lần kế, giữ nguyên gỗ.' }
  };
  const VIBE_KEYS = ['SM01', 'SM02', 'SM03', 'SM04'];
  const HEAT = [0, 0.5, 1, 1.5];

  /* ---------- 3.4 Điểm dừng theo nhóm ---------- */
  const SAFETY = {
    meat: { label: 'Heo nhà, bò, bê, dê nguyên miếng', min: 63, restMin: 3, rule: 'Tối thiểu 63°C ở tất cả điểm đo, sau đó nghỉ ít nhất 3 phút. Mức cao hơn là mục tiêu ăn mềm.' },
    poultry: { label: 'Gà, vịt', min: 74, restMin: 0, rule: 'Tất cả điểm ≥ 74°C, lấy số thấp nhất. Có thể để 5–10 phút cho dễ chặt.' },
    fish: { label: 'Cá xông nóng', min: 72, holdMin: 30, restMin: 0, rule: 'Điểm thấp nhất ≥ 72°C giữ liên tục 30 phút. Tụt dưới mốc thì tính lại từ đầu. Dùng nóng ngay.' },
    bone: { label: 'Xương nấu nước dùng', min: 74, restMin: 0, rule: 'Chỉ lấy hương rồi chuyển hầm ngay. Nước dùng đảo đều ≥ 74°C mới nêm. Không ăn ngay sau xông.' }
  };
  const BIRD = ['Ức dày trái', 'Ức dày phải', 'Mặt trong đùi trái', 'Mặt trong đùi phải', 'Gốc cánh trái', 'Gốc cánh phải'];

  /* ---------- 4. 31 quy cách. wood: gam dăm tối đa / lượt tủ cho SM01..SM04 ----------
     [mã, nhóm, tên, nền, vị ưu tiên, cài °C, [dăm], ướp [lo,hi] phút, hong [lo,hi], kiểm từ phút, chạy [lo,hi] | null, đích, đích thấp °C | null, cách xoa, điểm đo[] ] */
  const R = (lo, hi) => [lo, hi];
  const ROWS = [
    ['H01', 'heo', 'Ba chỉ heo 1–1,2 kg, dày 3–5 cm', 'N', 'SM01', 115, [40, 30, 35, 25], R(22 * H, 30 * H), R(2 * H, 4 * H), 75, R(2 * H, 4 * H), '74–78°C, còn mọng', 74, 'Xoa mặt nạc và hai mép, áo mỏng mặt bì. Đặt bì lên.', ['Nạc giữa tảng', 'Đầu dày']],
    ['H02', 'heo', 'Ba chỉ chia thanh 250–400 g, dày 3–4 cm', 'N', 'SM02', 115, [30, 20, 30, 20], R(8 * H, 12 * H), R(1 * H, 2 * H), 45, R(75, 180), '74–78°C, thái lát', 74, 'Cắt đều trước khi ướp. Để hở giữa các thanh.', ['Giữa từng thanh']],
    ['H03', 'heo', 'Nạc vai heo 0,8–1,2 kg', 'N', 'SM01', 115, [35, 25, 35, 25], R(10 * H, 16 * H), R(1 * H, 2 * H), 90, R(150, 300), '72–78°C, thái lát', 72, 'Xoa nếp cơ, trải tự nhiên. Không cuộn chặt.', ['Vùng nạc dày 1', 'Vùng nạc dày 2']],
    ['H04', 'heo', 'Sườn heo nguyên dải 0,6–1,2 kg', 'X', 'SM03', 115, [40, 30, 35, 25], R(6 * H, 10 * H), R(45, 90), 75, R(150, 300), 'Thử mềm từ 85–90°C', 85, 'Gỡ màng dai nếu cần. Đặt xương xuống.', ['Cơ giữa hai xương, đầu 1', 'Cơ giữa hai xương, đầu 2']],
    ['H05', 'heo', 'Chân giò heo nguyên da, xương 0,8–1,5 kg', 'X', 'SM04', 118, [40, 30, 35, 25], R(12 * H, 18 * H), R(1 * H, 2 * H), 120, R(240, 420), 'Thử da, gân từ 88–93°C', 88, 'Xoa đầu cắt, nếp da. Đủ khói có thể đậy khay để mềm gân.', ['Lõi cơ', 'Cơ gần khớp']],
    ['H06', 'heo', 'Giò heo rút xương mở phẳng 0,6–1 kg', 'N', 'SM04', 115, [35, 25, 35, 25], R(8 * H, 12 * H), R(1 * H, 2 * H), 60, R(120, 240), '75–80°C cho lát, thử da', 75, 'Mở phẳng, ướp hai mặt. Không cuộn hoặc nhồi.', ['Vùng cơ dày 1', 'Vùng cơ dày 2']],
    ['T01', 'bo', 'Thăn bò hoặc bê, dày 4–6 cm', 'N', 'SM01', 115, [25, 15, 25, 15], R(3 * H, 6 * H), R(30, 60), 30, R(45, 150), '63–67°C, thái ngang thớ', 63, 'Tỉa màng cứng, chỉ áo gia vị mỏng.', ['Tâm khối nạc']],
    ['T02', 'bo', 'Nạm hoặc ức bò 1–2 kg', 'N', 'SM03', 118, [40, 30, 40, 30], R(12 * H, 18 * H), R(1 * H, 2 * H), 120, R(300, 540), 'Thử mềm từ 90–95°C', 90, 'Tỉa mỡ dày, ghi chiều thớ. Đủ khói có thể đậy khay để nấu tiếp.', ['Phần nạc dày', 'Vùng chuyển cơ']],
    ['T03', 'bo', 'Sườn bò nhiều thịt 1–2 kg', 'X', 'SM03', 118, [40, 30, 40, 30], R(8 * H, 14 * H), R(1 * H, 2 * H), 120, R(240, 480), 'Thử mềm từ 90–95°C', 90, 'Xoa cạnh, đặt xương xuống. Kiểm phần dày nhất.', ['Cơ giữa xương, điểm 1', 'Cơ giữa xương, điểm 2']],
    ['T04', 'bo', 'Bắp bò hoặc bê cắt khoanh xương 4–6 cm', 'X', 'SM03', 118, [35, 25, 35, 25], R(6 * H, 10 * H), R(45, 90), 90, R(180, 360), 'Thử gân từ 88–93°C', 88, 'Áo hai mặt cắt và mép ngoài. Tránh đầu dò xuyên tủy.', ['Cơ bên trái xương ống', 'Cơ bên phải xương ống']],
    ['T05', 'bo', 'Đùi bê lọc xương chia khối 0,7–1,2 kg', 'N', 'SM01', 115, [30, 20, 30, 20], R(6 * H, 12 * H), R(1 * H, 2 * H), 60, R(120, 270), '65–70°C, thái lát', 65, 'Mở theo nếp cơ, xoa hai mặt. Không bó cuộn.', ['Giữa khối', 'Đầu dày']],
    ['T06', 'bo', 'Đùi bê liền xương, có thể còn da, 1 phần vừa vỉ', 'X', 'SM01', 118, [40, 30, 40, 30], R(6 * H, 12 * H), R(1 * H, 2 * H), 90, null, '68–75°C cho cơ đùi, xem riêng da', 68, 'Ghi kg và bề dày. Xoa mặt cắt và nếp da, không chọc. Xem lưu ý đùi nguyên da.', ['Lõi đùi', 'Gần khớp', 'Bắp (nếu còn)']],
    ['T07', 'bo', 'Sườn bê có thịt 0,6–1,2 kg', 'X', 'SM01', 115, [30, 20, 30, 20], R(5 * H, 9 * H), R(45, 90), 60, R(120, 240), '68–75°C cho phần sườn nạc', 68, 'Xoa mỏng. Nếu là dẻ sườn nhiều gân, đo và thử mềm riêng.', ['Khoảng cơ dày 1', 'Khoảng cơ dày 2']],
    ['D01', 'de', 'Đùi dê lọc xương mở phẳng 0,5–1 kg', 'N', 'SM04', 115, [30, 20, 30, 20], R(5 * H, 9 * H), R(45, 90), 45, R(90, 240), '65–70°C, cắt ngang thớ', 65, 'Tỉa mỡ ngoài và màng dai, xoa mặt trong và ngoài.', ['Tâm thớ dày 1', 'Tâm thớ dày 2']],
    ['D02', 'de', 'Đùi dê liền xương, có thể còn da, 1 phần vừa vỉ', 'X', 'SM04', 118, [40, 30, 35, 25], R(6 * H, 10 * H), R(1 * H, 2 * H), 90, null, '68–75°C cho cơ đùi, xem riêng da', 68, 'Cân cả da và xương, xoa kỹ phần nạc lộ. Xem lưu ý đùi nguyên da.', ['Lõi đùi', 'Gần khớp', 'Bắp (nếu còn)']],
    ['D03', 'de', 'Sườn dê 0,5–1 kg', 'X', 'SM03', 115, [30, 20, 30, 20], R(3 * H, 6 * H), R(30, 60), 45, R(90, 210), '68–75°C cho sườn nạc', 68, 'Xoa nhẹ mép mỏng. Đặt xương xuống.', ['Thịt giữa xương, điểm 1', 'Thịt giữa xương, điểm 2']],
    ['D04', 'de', 'Bắp chân dê còn xương 0,5–1 kg', 'X', 'SM04', 118, [35, 25, 35, 25], R(6 * H, 10 * H), R(60, 90), 90, R(180, 360), 'Thử gân từ 88–93°C', 88, 'Xoa quanh bắp. Đủ khói có thể đậy khay để làm mềm.', ['Cơ dày', 'Gần khớp']],
    ['D05', 'de', 'Vai dê hoặc bê lọc xương 0,7–1,2 kg', 'N', 'SM01', 118, [35, 25, 35, 25], R(6 * H, 10 * H), R(60, 90), 90, R(180, 360), 'Thử mềm từ 85–92°C', 85, 'Mở nếp cơ, tỉa màng cứng. Chọn cho món mềm.', ['Lõi', 'Nếp cơ dày']],
    ['G01', 'ga', 'Cánh gà rời, cùng cỡ, 0,5–1 kg/lượt', 'X', 'SM03', 118, [20, 15, 20, 15], R(2 * H, 4 * H), R(30, 60), 25, R(45, 105), '74–80°C', 74, 'Trải một lớp, không chồng khớp.', ['Cánh dày nhất 1', 'Cánh dày nhất 2']],
    ['G02', 'ga', 'Đùi gà còn xương 180–350 g/chiếc', 'X', 'SM04', 118, [25, 15, 25, 15], R(4 * H, 7 * H), R(45, 90), 40, R(60, 150), '76–81°C', 76, 'Xoa dưới mép da nếu dễ mở, mặt da hướng lên.', ['Cơ dày', 'Phần trong gần khớp']],
    ['G03', 'ga', 'Ức gà lọc xương 180–300 g/miếng', 'N', 'SM02', 115, [15, 10, 15, 10], R(90, 180), R(20, 45), 20, R(35, 90), '74–75°C', 74, 'Chọn miếng đều. Kiểm sớm, dừng khi đạt.', ['Tâm ức, xiên ngang']],
    ['G04', 'ga', 'Gà bổ bướm 1,2–1,8 kg', 'X', 'SM04', 118, [30, 20, 30, 20], R(4 * H, 8 * H), R(1 * H, 2 * H), 60, R(90, 210), 'Ức ≥74°C, đùi 76–81°C', 74, 'Trải phẳng, da lên trên, để thoáng cánh và đùi.', BIRD],
    ['G05', 'ga', 'Gà nguyên con 1,2–1,8 kg, không nhồi', 'X', 'SM04', 118, [35, 25, 35, 25], R(4 * H, 8 * H), R(1 * H, 2 * H), 75, R(120, 270), 'Ức ≥74°C, đùi 76–81°C', 74, 'Bỏ túi lòng, xoa dưới da và lớp mỏng trong khoang. Để khoang thoáng.', BIRD],
    ['V01', 'vit', 'Ức vịt còn da lọc xương 200–400 g', 'N', 'SM02', 115, [20, 15, 20, 15], R(2 * H, 4 * H), R(30, 60), 30, R(45, 120), '74–76°C', 74, 'Da lên trên, xoa mặt thịt, chỉ áo mỏng trên da.', ['Tâm phần nạc, tránh mỡ']],
    ['V02', 'vit', 'Đùi vịt còn xương 250–450 g/chiếc', 'X', 'SM04', 118, [30, 20, 30, 20], R(4 * H, 8 * H), R(45, 90), 50, R(90, 210), '78–83°C', 78, 'Xoa mặt cắt và nếp da, có khay hứng mỡ.', ['Cơ dày', 'Mặt trong sát khớp']],
    ['V03', 'vit', 'Vịt nguyên con 1,5–2,3 kg, không nhồi', 'X', 'SM04', 118, [40, 30, 35, 25], R(5 * H, 9 * H), R(1 * H, 2 * H), 90, R(150, 330), 'Ức ≥74°C, đùi 78–83°C', 74, 'Bỏ túi lòng, tỉa mỡ thừa, xoa dưới da, khoang mở. Kiểm dung tích khay mỡ.', BIRD],
    ['F01', 'ca', 'Cá lóc hoặc chẽm phi lê khoảng 2–2,5 cm', 'F', 'SM04', 110, [15, 10, 15, 10], R(20, 35), R(20, 40), 15, R(50, 105), 'Giữ tâm ≥72°C đủ 30 phút', 72, 'Để da dưới, dùng que mảnh cắm ngang. Ưu tiên ít gỗ.', ['Tâm lưng dày từng miếng']],
    ['F02', 'ca', 'Cá béo phi lê khoảng 2–2,5 cm, ví dụ cá hồi', 'F', 'SM02', 110, [20, 15, 20, 15], R(25, 45), R(20, 45), 20, R(55, 120), 'Giữ tâm ≥72°C đủ 30 phút', 72, 'Chia đồng cỡ, để da dưới, gạt lớp mật dư.', ['Tâm phần dày từng miếng']],
    ['F03', 'ca', 'Cá nguyên hình xẻ bướm 0,5–1 kg, mỗi bên ≤2,5 cm', 'C', 'SM01', 110, [25, 15, 25, 15], R(30, 60), R(30, 60), 25, R(65, 150), 'Giữ tâm ≥72°C đủ 30 phút', 72, 'Bỏ toàn bộ mang, ruột và máu tụ. Xẻ mở dọc, không khép bụng hoặc nhồi.', ['Lưng dày bên trái', 'Lưng dày bên phải']],
    ['B01', 'xuong', 'Xương ống hoặc xương sống heo, bò, bê, dê chặt khúc 0,5–1 kg', 'B', 'SM01', 118, [20, 15, 20, 15], null, null, 20, R(20, 30), 'Lấy hương 20–30 phút rồi hầm 2–4 giờ', null, 'Xương ưu tiên không muối, mắm, đường. Giữ phần hương 25% để cho vào nồi hầm, không xoa lên xương trần.', []],
    ['B02', 'xuong', 'Khung xương gà hoặc vịt chặt nhỏ 0,5–1 kg', 'B', 'SM04', 118, [15, 10, 15, 10], null, null, 15, R(15, 20), 'Lấy hương 15–20 phút rồi hầm 1–2 giờ', null, 'Xương ưu tiên không muối, mắm, đường. Giữ phần hương 25% để cho vào nồi hầm, không xoa lên xương trần.', []]
  ];
  const GROUPS = { heo: 'Heo nhà và heo đen nuôi đã xác nhận nguồn', bo: 'Bò và bê', de: 'Dê', ga: 'Gà', vit: 'Vịt', ca: 'Cá có vây xông nóng', xuong: 'Xương nấu nước dùng' };
  const SAFETY_OF = { heo: 'meat', bo: 'meat', de: 'meat', ga: 'poultry', vit: 'poultry', ca: 'fish', xuong: 'bone' };
  const CUTS = ROWS.map(([code, group, name, base, sm, setC, wood, mar, hong, checkFrom, run, target, targetLo, rub, probes]) => ({
    code, group, name, base, sm, setC, wood, mar, hong, checkFrom, run, target, targetLo, rub, probes, safety: SAFETY_OF[group],
    twoStage: code === 'H01', simmer: group === 'xuong' ? (code === 'B01' ? R(120, 240) : R(60, 120)) : null,
    wholeLeg: code === 'T06' || code === 'D02'
  }));
  const cut = (code) => CUTS.find(c => c.code === code) || null;

  /* ---------- 3.3 Chia dăm: mức tối đa → nạp đầu + dự phòng ---------- */
  function woodSplit(max) {
    const m = Number(max) || 0;
    if (m >= 40) return { max: m, first: 25, reserve: m - 25 };
    if (m >= 35) return { max: m, first: 25, reserve: m - 25 };
    if (m >= 30) return { max: m, first: 20, reserve: m - 20 };
    return { max: m, first: m, reserve: 0 };
  }
  /** Gam dăm cho cả lượt tủ (không nhân theo kg, số miếng, số vỉ). */
  const woodFor = (cutCode, sm) => { const c = cut(cutCode); const i = VIBE_KEYS.indexOf(sm); return c && i >= 0 ? woodSplit(c.wood[i]) : null; };

  /* ---------- Phép tính gia vị ---------- */
  function parseNum(input) {
    const s = String(input == null ? '' : input).trim().replace(/\s+/g, '');
    if (!s) return { ok: false, error: 'Chưa nhập số' };
    if (!/^[0-9.,]+$/.test(s)) return { ok: false, error: 'Chỉ nhập số dương, dùng dấu phẩy hoặc dấu chấm' };
    const c = (s.match(/,/g) || []).length, d = (s.match(/\./g) || []).length;
    if ((c && d) || c > 1 || d > 1) return { ok: false, error: 'Số chưa rõ: dùng 0,75 hoặc 0.75' };
    const v = Number(s.replace(',', '.'));
    return isFinite(v) ? { ok: true, value: v } : { ok: false, error: 'Số không hợp lệ' };
  }
  /** Gia vị cho kg nguyên liệu (sau sơ chế, thấm ráo). heat: hệ số cay 0 / 0,5 / 1 / 1,5 chỉ cho ớt bột và ớt vảy. */
  function spice(cutCode, sm, kg, heat = 1) {
    const c = cut(cutCode); const v = VIBES[sm]; const b = c && BASES[c.base];
    if (!c || !v) return { ok: false, error: 'Chưa chọn quy cách hoặc vị' };
    if (!(kg > 0) || !isFinite(kg)) return { ok: false, error: 'Số kg phải lớn hơn 0' };
    if (!HEAT.includes(Number(heat))) return { ok: false, error: 'Mức cay chỉ 0; 0,5; 1 hoặc 1,5' };
    const base = BASE_ING.map(([k, name]) => ({ key: k, name, perKg: b[k], need: kg * b[k] })).filter(x => x.perKg > 0);
    const aroma = AROMA_ING.filter(([k]) => v.g[k] > 0).map(([k, name, kind]) => { const f = b.k * (kind === 'chili' ? Number(heat) : 1); return { key: k, name, kind: kind || '', perKg: v.g[k], factor: f, need: kg * v.g[k] * f }; }).filter(x => x.need > 0);
    const sum = (a) => a.reduce((s, x) => s + x.need, 0);
    const tiny = aroma.concat(base).filter(x => x.need > 0 && x.need < 0.1);
    return { ok: true, cut: c, vibe: v, baseDef: b, kg, heat: Number(heat), base, aroma, baseTotal: sum(base), aromaTotal: sum(aroma), total: sum(base) + sum(aroma), wood: woodFor(cutCode, sm), tiny, leaves: aroma.filter(x => x.kind === 'leaf'), toPot: c.base === 'B', honeyLater: c.base === 'B' && aroma.some(x => x.key === 'mat') };
  }

  /* ---------- Thời gian & lịch ---------- */
  const mins = (a, b) => Math.round((new Date(b + ':00Z') - new Date(a + ':00Z')) / 60000);
  const addM = (dt, m) => { const d = new Date(dt + ':00Z'); d.setUTCMinutes(d.getUTCMinutes() + Math.round(m)); return d.toISOString().slice(0, 16); };
  const validDT = (s) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s || '');
  const q15 = (m) => Math.round(m / 15) * 15;
  /** Thời lượng mặc định: H01 theo lịch mẫu 20 + 4 + 3 giờ; quy cách khác lấy giữa khung, làm tròn 15 phút. */
  function defaultPlan(cutCode) {
    const c = cut(cutCode); if (!c) return null;
    if (c.twoStage) return { baseMin: 20 * H, aromaMin: 4 * H, hongMin: 3 * H };
    if (!c.mar) return { baseMin: 0, aromaMin: 0, hongMin: 0 };
    return { baseMin: q15((c.mar[0] + c.mar[1]) / 2), aromaMin: 0, hongMin: q15((c.hong[0] + c.hong[1]) / 2) };
  }
  /** Giới hạn từng giai đoạn ướp. H01: nền 18–24 giờ + hương 4–6 giờ. */
  function stageRange(c, key) {
    if (key === 'base') return c.twoStage ? R(18 * H, 24 * H) : c.mar;
    if (key === 'aroma') return c.twoStage ? R(4 * H, 6 * H) : null;
    if (key === 'hong') return c.hong;
    return null;
  }
  function planCheck(cutCode, plan) {
    const c = cut(cutCode); const out = [];
    if (!c || !plan) return ['Chưa chọn quy cách'];
    [['base', 'baseMin', c.twoStage ? 'Ướp nền' : 'Ướp lạnh'], ['aroma', 'aromaMin', 'Thêm hương'], ['hong', 'hongMin', 'Hong lạnh']].forEach(([k, f, n]) => {
      const r = stageRange(c, k); if (!r) return; const v = Number(plan[f]);
      if (!(v >= r[0] && v <= r[1])) out.push(n + ' phải trong khung ' + fmtR(r));
    });
    return out;
  }
  const fmtM = (m) => { m = Math.round(m); if (m < 60) return m + ' phút'; const h = Math.floor(m / 60), r = m % 60; return h + ' giờ' + (r ? ' ' + r + ' phút' : ''); };
  const fmtH = (m) => { const h = m / 60; return (Number.isInteger(h) ? h : Math.round(h * 10) / 10).toLocaleString('vi-VN') ; };
  function fmtR(r) { if (!r) return 'Chưa chốt'; return r[1] >= 120 && r[0] >= 60 && r[0] % 30 === 0 && r[1] % 30 === 0 ? fmtH(r[0]) + '–' + fmtH(r[1]) + ' giờ' : r[0] + '–' + r[1] + ' phút'; }

  /** Lịch xuôi từ giờ bắt đầu ướp: các mốc thao tác (mục 1.2). */
  function schedule(cutCode, startAt, plan, sm) {
    const c = cut(cutCode); const wd = woodFor(cutCode, sm || (c && c.sm)); if (!c || !validDT(startAt)) return null;
    const p = plan || defaultPlan(cutCode); const ev = [];
    const push = (at, key, text) => ev.push({ at, key, text });
    let t = startAt;
    if (c.base === 'B') {
      push(t, 'preheat', 'Khởi động tủ, chờ nhiệt ngang vỉ ổn định ' + c.setC + '°C. Chuẩn bị sẵn nồi nước đang sôi.');
      const tin = addM(t, 30); push(tin, 'in', 'Cho xương vào, nạp ' + wd.first + ' g dăm.');
      push(addM(tin, c.run[0]), 'out', 'Lấy hương ' + fmtR(c.run) + ' xong chuyển ngay vào nồi đang sôi, hầm ' + fmtR(c.simmer) + '.');
      return { events: ev, prepMin: 0, inAt: tin, outLo: addM(tin, c.run[0]), outHi: addM(tin, c.run[1]) };
    }
    if (c.twoStage) {
      push(t, 'base', 'Ướp nền: xoa muối, đường, mắm. Đậy hộp, cất ngăn mát 0–4°C.');
      push(addM(t, p.baseMin / 2), 'flip', 'Trở tảng một lần ngay trong hộp, đậy lại, cất lạnh ngay.');
      t = addM(t, p.baseMin); push(t, 'aroma', 'Đã ướp nền ' + fmtM(p.baseMin) + '. Thêm tỏi, hành và phần hương, đậy lại.');
      t = addM(t, p.aromaMin);
    } else {
      push(t, 'base', 'Ướp lạnh: trộn nền và hương một lần, áo đều. Đậy hộp, cất ngăn mát.');
      t = addM(t, p.baseMin);
    }
    push(t, 'hong', 'Chuyển từ hộp sang vỉ kê cao, bắt đầu hong lạnh. Gỡ lá cứng, chấm chỗ đọng nước.');
    if (p.hongMin >= 2 * H) push(addM(t, 2 * H), 'hongcheck', 'Kiểm bề mặt sau 2 giờ. Vẫn giữ lạnh.');
    const tin = addM(t, p.hongMin);
    push(addM(tin, -30), 'preheat', 'Khởi động tủ ' + c.setC + '°C, kiểm nhiệt ngang vỉ. Thịt vẫn trong ngăn mát.');
    push(tin, 'in', 'Tủ ổn định và mặt thịt đạt thì đưa vào, đóng cửa, nạp ' + wd.first + ' g dăm trong 0–10 phút.');
    if (wd.reserve > 0) { push(addM(tin, 60), 'w60', 'Phút 60: đọc nhiệt tâm, xem khói. Đủ điều kiện thì tiếp tối đa ' + wd.reserve + ' g, chỉ một lần.'); push(addM(tin, 75), 'w75', 'Phút 75: nếu chưa tiếp dăm, đánh giá lần cuối. Đã tiếp lúc phút 60 thì bỏ qua phần gỗ.'); }
    const prep = mins(startAt, tin);
    push(addM(tin, c.checkFrom), 'check', 'Phút ' + c.checkFrom + ': bắt đầu kiểm tra chéo nhiệt tâm.');
    if (c.run) push(addM(tin, c.run[0]), 'outlo', 'Sớm nhất có thể đạt: đo lại mỗi 10–15 phút gần đích. Lấy ra khi điểm thấp nhất đạt.');
    return { events: ev.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0), prepMin: prep, inAt: tin, outLo: c.run ? addM(tin, c.run[0]) : null, outHi: c.run ? addM(tin, c.run[1]) : null };
  }

  /* ---------- Đánh giá đo nhiệt ---------- */
  /** probes: [{ at, v: { 'Điểm': °C } }] theo thời gian. */
  function doneness(c, probes) {
    const S = SAFETY[c.safety]; const list = (probes || []).filter(p => p && validDT(p.at)).slice().sort((a, b) => a.at < b.at ? -1 : 1);
    const last = list[list.length - 1];
    if (c.safety === 'bone') return { ok: true, bone: true, rule: S.rule };
    if (!last) return { ok: false, reason: 'Chưa có số đo nhiệt tâm', rule: S.rule };
    const pts = c.probes; const vals = pts.map(n => Number(last.v && last.v[n]));
    const missing = pts.filter((n, i) => !isFinite(vals[i]) || last.v[n] === '' || last.v[n] == null);
    const lowest = Math.min(...vals.filter(x => isFinite(x)));
    if (missing.length) return { ok: false, reason: 'Thiếu điểm đo: ' + missing.join(', '), missing, lowest: isFinite(lowest) ? lowest : null, rule: S.rule, last };
    const lowPt = pts[vals.indexOf(lowest)];
    const atTarget = c.targetLo != null && lowest >= c.targetLo;
    if (c.safety === 'fish') {
      // giữ liên tục: chuỗi số đo cuối cùng đều ≥ 72°C, tính từ lần đầu của chuỗi
      let start = null;
      for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; const lo = Math.min(...pts.map(n => Number(p.v && p.v[n]))); if (isFinite(lo) && lo >= S.min && pts.every(n => p.v && p.v[n] !== '' && p.v[n] != null)) start = p.at; else break; }
      const held = start ? mins(start, last.at) : 0;
      return { ok: !!start && held >= S.holdMin, lowest, lowPt, held, holdStart: start, need: S.holdMin, reason: !start ? 'Điểm thấp nhất ' + lowest + '°C, chưa tới 72°C' : held < S.holdMin ? 'Đã giữ ≥ 72°C ' + held + ' phút, cần đủ 30 phút liên tục' : '', rule: S.rule, last, atTarget: !!start && held >= S.holdMin };
    }
    const ok = lowest >= S.min;
    return { ok, lowest, lowPt, atTarget, reason: ok ? '' : 'Điểm thấp nhất ' + lowest + '°C (' + lowPt + ') chưa đạt ' + S.min + '°C', rule: S.rule, last };
  }

  /* ---------- Phiếu mẻ thử ---------- */
  const STEPS = [
    ['base', 'Ướp lạnh'], ['aroma', 'Thêm hương'], ['hong', 'Hong lạnh'], ['preheat', 'Làm nóng tủ'], ['in', 'Vào tủ · phút 0'],
    ['out', 'Đo chín · lấy ra'], ['rest', 'Nghỉ thịt'], ['finish', 'Ăn · làm lạnh · hầm'], ['review', 'Cảm quan & hiệu suất']
  ];
  function stepsOf(c) {
    return STEPS.filter(([k]) => {
      if (c.base === 'B') return ['preheat', 'in', 'out', 'finish', 'review'].includes(k);
      if (k === 'aroma') return c.twoStage;
      if (k === 'rest') return c.safety !== 'fish';
      return true;
    }).map(([key, title]) => ({ key, title: key === 'base' && c.twoStage ? 'Ướp nền' : key === 'out' && c.base === 'B' ? 'Lấy hương xong' : key === 'finish' && c.base === 'B' ? 'Hầm nước dùng' : title }));
  }
  const tsKey = { base: 'base', aroma: 'aroma', hong: 'hong', preheat: 'preheat', in: 'in', out: 'out', rest: 'slice', finish: 'finish', review: 'closed' };
  function current(t) { const c = cut(t.cut); const st = stepsOf(c); const i = st.findIndex(s => !(t.ts || {})[tsKey[s.key]]); return i < 0 ? { i: st.length, key: 'done', steps: st } : { i, key: st[i].key, steps: st }; }

  /** Gợi ý việc kế tiếp và giờ hẹn (không tự chuyển bước khi tới giờ). */
  function next(t) {
    const c = cut(t.cut); const cu = current(t); const ts = t.ts || {}; const p = t.plan || defaultPlan(t.cut); const now = nowLocal();
    const at = (base, m) => base ? addM(base, m) : null;
    switch (cu.key) {
      case 'base': return { text: 'Bắt đầu ướp: cân và xoa gia vị, đậy hộp, cất ngăn mát', at: null };
      case 'aroma': return { text: 'Thêm tỏi, hành và phần hương', at: at(ts.base, p.baseMin), min: at(ts.base, 18 * H) };
      case 'hong': return { text: 'Chuyển sang vỉ, bắt đầu hong lạnh', at: at(c.twoStage ? ts.aroma : ts.base, c.twoStage ? p.aromaMin : p.baseMin) };
      case 'preheat': return { text: 'Khởi động tủ ' + (t.setC || c.setC) + '°C, đo nhiệt ngang vỉ', at: c.base === 'B' ? null : at(ts.hong, p.hongMin - 30) };
      case 'in': return { text: 'Đo nhiệt ngang vỉ 108–120°C rồi đưa vào, nạp dăm lượt đầu', at: c.base === 'B' ? null : at(ts.hong, p.hongMin) };
      case 'out': {
        if (c.base === 'B') return { text: 'Lấy hương ' + fmtR(c.run) + ', chuẩn bị nồi đang sôi', at: at(ts.in, c.run[0]) };
        const ws = woodState(t); const m = mins(ts.in, now);
        if (!ws.first) return { text: 'Nạp dăm lượt đầu ' + ws.first_g + ' g ngay (0–10 phút)', at: ts.in, urgent: true };
        if (ws.reserve > 0 && !ws.second && !t.check60 && m < 60) return { text: 'Phút 60: xem có cần tiếp dăm, đọc nhiệt tâm', at: at(ts.in, 60) };
        if (ws.reserve > 0 && !ws.second && (t.check60 === 'wait' || (!t.check60 && m >= 60)) && !t.check75) return { text: m >= 60 && !t.check60 ? 'Đã tới phút 60: quyết định tiếp dăm' : 'Phút 75: kiểm lại dăm lần cuối', at: at(ts.in, !t.check60 ? 60 : 75), urgent: m >= (!t.check60 ? 60 : 75) };
        const lastP = (t.probes || []).map(x => x.at).sort().pop();
        const due = lastP && mins(ts.in, lastP) >= c.checkFrom ? at(lastP, 15) : at(ts.in, c.checkFrom);
        return { text: 'Đo nhiệt tâm ' + c.probes.length + ' điểm, lấy số thấp nhất', at: due, urgent: due && due <= now };
      }
      case 'rest': { const S = SAFETY[c.safety]; const r = c.code === 'H01' ? 10 : Math.max(S.restMin, c.safety === 'poultry' ? 5 : 3); return { text: 'Nghỉ trên khay sạch, rồi thái hoặc làm lạnh', at: at(ts.out, r) }; }
      case 'finish': return { text: c.base === 'B' ? 'Hầm, đo nước dùng ≥ 74°C' : c.safety === 'fish' ? 'Dùng nóng ngay' : 'Ăn ngay hoặc làm lạnh khay nông', at: null };
      case 'review': return { text: 'Chấm cảm quan 0–5 và cân thành phẩm', at: null };
      default: return { text: 'Đã xong', at: null };
    }
  }

  /* ---------- Chuông báo từng mốc ----------
     Mỗi mốc có id cố định (phiếu:mốc) để mọi máy và máy chủ cùng nhận ra. Bấm "Đã nhận" ghi t.ack[id];
     "Báo lại" ghi t.snooze[id] = giờ mới. Mốc của bước đã ghi xong tự biến mất. */
  const NOPRE = ['w1', 'probe', 'rest', 'flip', 'hongcheck'];
  function alarms(t, opts = {}) {
    if (!t || t.deleted) return [];
    const c = cut(t.cut); if (!c) return [];
    const cu = current(t); if (cu.key === 'done') return [];
    const ts = t.ts || {}; const p = t.plan || defaultPlan(t.cut); const ack = t.ack || {}; const sn = t.snooze || {};
    const out = []; const at = (b, m) => b ? addM(b, m) : null;
    const add = (key, when, title, body) => { if (!when) return; const id = t.id + ':' + key; if (ack[id]) return; out.push({ id, key, at: sn[id] && sn[id] > when ? sn[id] : when, title: t.code + ' · ' + title, body, url: '#/trial/' + t.id, snoozed: !!(sn[id] && sn[id] > when) }); };
    switch (cu.key) {
      case 'aroma':
        if (p.baseMin >= 4 * H) add('flip', at(ts.base, Math.round(p.baseMin / 2)), 'Trở tảng', 'Trở tảng một lần trong hộp, đậy lại, cất lạnh ngay.');
        add('aroma', at(ts.base, p.baseMin), 'Thêm hương', 'Đã ướp nền ' + fmtM(p.baseMin) + '. Thêm tỏi, hành và phần hương.');
        break;
      case 'hong': add('hong', at(c.twoStage ? ts.aroma : ts.base, c.twoStage ? p.aromaMin : p.baseMin), 'Chuyển sang hong lạnh', 'Lấy khỏi hộp, đặt lên vỉ kê cao, gỡ lá cứng.'); break;
      case 'preheat':
        if (c.base === 'B') break;
        if (p.hongMin >= 2 * H) add('hongcheck', at(ts.hong, 2 * H), 'Kiểm bề mặt', 'Hong được 2 giờ: xem mặt thịt đã se chưa, chấm chỗ đọng nước.');
        add('preheat', at(ts.hong, p.hongMin - 30), 'Khởi động tủ', 'Bật tủ ' + (t.setC || c.setC) + '°C, đo nhiệt ngang vỉ. Thịt vẫn trong ngăn mát.');
        break;
      case 'in': if (c.base !== 'B') add('in', at(ts.hong, p.hongMin), 'Đưa vào tủ', 'Nhiệt ngang vỉ 108–120°C và mặt thịt ráo thì đưa vào, nạp dăm lượt đầu.'); break;
      case 'out': {
        if (c.base === 'B') { add('bone', at(ts.in, c.run[0]), 'Chuyển xương sang hầm', 'Đủ ' + c.run[0] + ' phút lấy hương. Chuyển ngay vào nồi đang sôi.'); break; }
        const ws = woodState(t);
        if (!ws.first) add('w1', at(ts.in, 5), 'Nạp dăm lượt đầu', 'Đã vào tủ 5 phút mà chưa ghi nạp dăm. Nạp ' + ws.first_g + ' g trước phút 10.');
        if (ws.reserve > 0 && !ws.second && !ws.closed) {
          if (!t.check60) add('w60', at(ts.in, 60), 'Phút 60 · xem dăm', 'Đọc nhiệt tâm, xem khói. Đủ 4 điều kiện thì tiếp tối đa ' + ws.reserve + ' g.');
          else if (t.check60 === 'wait' && !t.check75) add('w75', at(ts.in, 75), 'Phút 75 · kiểm dăm lần cuối', 'Tiếp dăm nếu đủ điều kiện, không thì bỏ lượt hai.');
        }
        const pr = (t.probes || []).filter(x => x.at >= ts.in).map(x => x.at).sort(); const lastP = pr[pr.length - 1];
        if (lastP && mins(ts.in, lastP) >= c.checkFrom) add('probe' + pr.length, at(lastP, c.safety === 'fish' ? 10 : 15), 'Đo lại nhiệt tâm', 'Đo ' + c.probes.length + ' điểm, lấy số thấp nhất.');
        else add('check', at(ts.in, c.checkFrom), 'Phút ' + c.checkFrom + ' · đo nhiệt tâm', 'Bắt đầu kiểm tra chéo ' + c.probes.length + ' điểm.');
        break;
      }
      case 'rest': { const S = SAFETY[c.safety]; const r = c.code === 'H01' ? 10 : Math.max(S.restMin, c.safety === 'poultry' ? 5 : 3); add('rest', at(ts.out, r), 'Hết giờ nghỉ', 'Thái ngang thớ hoặc chia khay nông làm lạnh.'); break; }
      default: break;
    }
    const lead = Number(opts.lead) || 0;
    if (lead > 0) out.slice().forEach(a => { if (!NOPRE.some(k => a.key.startsWith(k)) && !a.snoozed && !ack[a.id + ':pre']) out.push({ ...a, id: a.id + ':pre', key: a.key + ':pre', at: addM(a.at, -lead), pre: true, title: 'Còn ' + lead + ' phút · ' + a.title }); });
    return out.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
  }

  /* ---------- Trạng thái & hành động (dùng Data.state, đồng bộ loại "trials") ---------- */
  let clockFn = null;
  const nowLocal = () => clockFn ? clockFn() : (root.Data ? root.Data.nowLocal() : new Date().toISOString().slice(0, 16));
  const st = () => { const s = root.Data && root.Data.state; if (!s) throw new Error('Chưa nạp dữ liệu'); if (!Array.isArray(s.trials)) s.trials = []; return s; };
  const save = () => root.Data && root.Data.save();
  const list = () => st().trials.filter(t => !t.deleted).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const get = (id) => st().trials.find(t => t.id === id) || null;
  const uid = () => 'mt_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const isActive = (t) => !t.deleted && current(t).key !== 'done';
  const E = (error) => ({ ok: false, error });
  const warn = (w) => ({ ok: false, warn: w });

  function validate(f) {
    const c = cut(f.cut); if (!c) return 'Chọn quy cách phần cắt';
    if (!VIBES[f.sm]) return 'Chọn một trong 4 vị SM01–SM04';
    const k = typeof f.kg === 'number' ? { ok: f.kg > 0 && isFinite(f.kg), value: f.kg } : parseNum(f.kg);
    if (!k.ok || !(k.value > 0)) return 'Nhập kg sau sơ chế lớn hơn 0';
    if (k.value > 5) return 'Mẻ thử tối đa 5 kg cho một lượt tủ. Chưa xác nhận cho mẻ 30–40 kg.';
    if (!HEAT.includes(Number(f.heat))) return 'Mức cay chỉ 0; 0,5; 1 hoặc 1,5';
    const sc = Number(f.setC); if (!(sc >= 105 && sc <= 120)) return 'Nhiệt cài trong khoảng 105–120°C. Không cài trên 120°C.';
    const pc = planCheck(f.cut, f.plan); if (pc.length) return pc[0];
    return '';
  }
  const A = {
    create(f) {
      const c = cut(f.cut); const fields = { cut: f.cut, sm: f.sm || (c && c.sm), kg: f.kg, heat: f.heat == null ? 1 : Number(f.heat), setC: f.setC || (c && c.setC), plan: f.plan || defaultPlan(f.cut), thick: f.thick || '', who: f.who || '', note: f.note || '' };
      const e = validate(fields); if (e) return E(e);
      const kgv = typeof fields.kg === 'number' ? fields.kg : parseNum(fields.kg).value;
      const nums = st().trials.map(t => Number(String(t.code || '').replace(/\D/g, '')) || 0);
      const t = { id: uid(), code: 'MT' + String(Math.max(0, ...nums) + 1).padStart(3, '0'), ...fields, kg: kgv, ts: {}, air: [], wood: [], probes: [], log: [], createdAt: nowLocal(), updatedAt: nowLocal() };
      t.log.push({ at: t.createdAt, by: t.who, text: 'Tạo phiếu ' + t.code + ' · ' + t.cut + ' × ' + t.sm + ' · ' + kgv + ' kg' });
      st().trials.push(t); save(); return { ok: true, trial: t };
    },
    update(id, f) {
      const t = get(id); if (!t || t.deleted) return E('Không tìm thấy phiếu');
      if (t.ts.in) return E('Đã vào tủ: chỉ sửa được ghi chú, không đổi quy cách, vị, kg hay lịch.');
      const n = { cut: f.cut || t.cut, sm: f.sm || t.sm, kg: f.kg != null ? f.kg : t.kg, heat: f.heat != null ? Number(f.heat) : t.heat, setC: f.setC || t.setC, plan: f.plan || t.plan, thick: f.thick != null ? f.thick : t.thick, who: f.who != null ? f.who : t.who, note: f.note != null ? f.note : t.note };
      if (t.ts.base && (n.cut !== t.cut || n.sm !== t.sm)) return E('Đã bắt đầu ướp: không đổi quy cách hay vị. Tạo phiếu mới nếu cần.');
      const e = validate(n); if (e) return E(e);
      Object.assign(t, n, { kg: typeof n.kg === 'number' ? n.kg : parseNum(n.kg).value, updatedAt: nowLocal() }); save(); return { ok: true, trial: t };
    },
    note(id, text) { const t = get(id); if (!t) return E('Không tìm thấy phiếu'); t.note = String(text || ''); t.updatedAt = nowLocal(); save(); return { ok: true }; },
    /** Ghi một mốc. opts: { at, by, force, surfaceOk, leavesOff, choice } */
    mark(id, key, opts = {}) {
      const t = get(id); if (!t || t.deleted) return E('Không tìm thấy phiếu');
      const c = cut(t.cut); const cu = current(t); const ts = t.ts; const at = opts.at || nowLocal(); const p = t.plan;
      if (!validDT(at)) return E('Giờ chưa đúng');
      if (cu.key !== key) return E('Làm theo thứ tự: bước hiện tại là ' + (cu.steps[cu.i] ? cu.steps[cu.i].title : 'đã xong'));
      const prev = cu.i > 0 ? ts[tsKey[cu.steps[cu.i - 1].key]] : null;
      if (key === 'review' && !opts.at && prev && at < prev) return A.mark(id, key, { ...opts, at: prev });
      if (prev && at < prev) return E('Giờ này sớm hơn bước trước (' + prev.replace('T', ' ') + ')');
      if (key === 'aroma' && !opts.force && mins(ts.base, at) < 18 * H) return warn('Mới ướp nền ' + fmtM(mins(ts.base, at)) + ', khung là 18–24 giờ. Vẫn thêm hương?');
      if (key === 'hong' && !opts.force) { const from = c.twoStage ? ts.aroma : ts.base; const r = c.twoStage ? R(4 * H, 6 * H) : c.mar; const m = mins(from, at); if (m < r[0]) return warn('Mới ướp ' + fmtM(m) + ', khung là ' + fmtR(r) + '. Vẫn chuyển sang hong?'); }
      if (key === 'in') {
        if (c.base !== 'B' && !opts.surfaceOk) return E('Xác nhận mặt thịt đã ráo, không nhỏ giọt, còn lạnh');
        if (c.base !== 'B' && spice(t.cut, t.sm, t.kg, t.heat).leaves.length && !opts.leavesOff) return E('Xác nhận đã gỡ hết lá cứng trước khi xông');
        const air = (t.air || []).filter(a => a.at >= ts.preheat).sort((a, b) => a.at < b.at ? -1 : 1).pop();
        if (!air) return E('Chưa đo nhiệt không khí ngang vỉ. Màn hình tủ không thay được nhiệt kế.');
        if (air.c < 108 || air.c > 120) return E('Nhiệt ngang vỉ ' + air.c + '°C ngoài khoảng 108–120°C. Chờ tủ ổn định rồi đo lại.');
        if (c.base !== 'B' && !opts.force && mins(ts.hong, at) < c.hong[0]) return warn('Mới hong ' + fmtM(mins(ts.hong, at)) + ' (khung ' + fmtR(c.hong) + '). Mặt thịt đã ráo thật chưa?');
      }
      if (key === 'out') {
        if (c.base === 'B') { if (!opts.force && mins(ts.in, at) < c.run[0]) return warn('Mới lấy hương ' + fmtM(mins(ts.in, at)) + ' (thử ' + fmtR(c.run) + '). Vẫn chuyển hầm?'); if (!opts.potReady) return E('Xác nhận nồi nước đang sôi sẵn để chuyển xương ngay'); }
        else { const d = doneness(c, t.probes); if (!d.ok) return E(d.reason + '. Nấu tiếp, đo lại. Hết giờ hẹn không có nghĩa là chín.'); if (!d.atTarget && !opts.force) return warn('Đã đủ an toàn (' + d.lowest + '°C) nhưng chưa tới đích kết cấu ' + c.target + '. Vẫn lấy ra?'); }
      }
      if (key === 'rest') {
        const S = SAFETY[c.safety]; const m = mins(ts.out, at);
        if (m < S.restMin) return E('Mới nghỉ ' + m + ' phút. Thịt nguyên miếng cần nghỉ ít nhất ' + S.restMin + ' phút.');
        if (c.code === 'H01' && m < 10 && !opts.force) return warn('Ba chỉ nguyên tảng nên nghỉ 10–15 phút (mới ' + m + ' phút). Vẫn thái?');
      }
      if (key === 'finish') {
        const ch = opts.choice; if (!['eat', 'chill', 'simmer'].includes(ch)) return E('Chọn ăn ngay, làm lạnh hoặc hầm');
        if (c.base === 'B' && ch !== 'simmer') return E('Xương sau xông chỉ chuyển hầm, không ăn ngay hay cất dở');
        if (c.base !== 'B' && ch === 'simmer') return E('Chỉ xương nước dùng mới chuyển hầm');
        if (c.safety === 'fish' && ch === 'chill' && !opts.force) return warn('Cá xông nóng nên dùng ngay trong bữa, không gán hạn dùng. Vẫn làm lạnh?');
        if (ch === 'simmer') { const b = parseNum(opts.broth); if (!b.ok || b.value < 74) return E('Nước dùng đã đảo đều phải đo ≥ 74°C trước khi nêm'); t.broth = b.value; }
        if (ch === 'chill') { const k = A._cool(t, opts.cool || {}); if (!k.ok) return k; }
        t.finish = ch;
      }
      if (key === 'review') { if (t.finish === 'chill' && t.coolHold) t.status = 'hold'; }
      ts[tsKey[key]] = at; if (opts.by) t.who = opts.by;
      if (key === 'in' && c.base !== 'B' && opts.surfaceOk) t.surfaceOk = true;
      t.log.push({ at, by: opts.by || t.who || '', text: (cu.steps[cu.i] || {}).title + (key === 'finish' ? ' · ' + { eat: 'ăn ngay', chill: 'làm lạnh', simmer: 'hầm' }[t.finish] : '') });
      t.updatedAt = nowLocal(); save(); return { ok: true, trial: t };
    },
    /** Bỏ bước vừa ghi (chỉ bước cuối), để sửa nhầm. */
    undo(id) {
      const t = get(id); if (!t) return E('Không tìm thấy phiếu'); const cu = current(t); const st2 = cu.steps; const i = cu.i - 1; if (i < 0) return E('Chưa có bước nào để mở lại');
      const k = tsKey[st2[i].key]; if (k === 'in' && (t.wood || []).length) return E('Đã nạp dăm sau khi vào tủ. Không mở lại bước này, ghi chú vào phiếu.');
      if (k === 'out' && cu.key !== 'rest' && cu.key !== 'finish') return E('Không mở lại được');
      delete t.ts[k]; if (k === 'finish') { delete t.finish; delete t.cool; delete t.coolHold; delete t.broth; }
      t.log.push({ at: nowLocal(), by: t.who || '', text: 'Mở lại bước: ' + st2[i].title }); t.updatedAt = nowLocal(); save(); return { ok: true };
    },
    air(id, input, at) {
      const t = get(id); if (!t) return E('Không tìm thấy phiếu'); if (!t.ts.preheat) return E('Bấm "Bắt đầu làm nóng tủ" trước khi ghi nhiệt ngang vỉ');
      const v = parseNum(input); if (!v.ok) return E(v.error); if (v.value < 20 || v.value > 200) return E('Nhiệt ngang vỉ chưa hợp lý');
      const a = { at: at || nowLocal(), c: v.value }; t.air.push(a);
      t.updatedAt = nowLocal(); save(); return { ok: true, air: a, warn: v.value > 120 ? 'Vượt 120°C: hạ mức cài, kiểm tra máy.' : v.value < 108 ? 'Dưới 108°C: chờ tủ ổn định, không tăng tải.' : '' };
    },
    /** Nạp dăm. n = 1 (0–10 phút) hoặc 2 (dự phòng, phút 60–75, đủ 4 điều kiện). */
    wood(id, n, input, opts = {}) {
      const t = get(id); if (!t) return E('Không tìm thấy phiếu'); if (!t.ts.in) return E('Đưa thực phẩm vào tủ trước khi nạp qua hộc ngoài'); if (t.ts.out) return E('Đã lấy ra khỏi tủ');
      const w = woodState(t); const g = parseNum(input); if (!g.ok || !(g.value > 0)) return E('Nhập gam dăm khô lớn hơn 0');
      const at = opts.at || nowLocal(); const m = mins(t.ts.in, at);
      if (n === 1) {
        if (w.first) return E('Đã nạp lượt đầu. Không bù gấp đôi.');
        if (g.value > w.first_g) return E('Lượt đầu tối đa ' + w.first_g + ' g cho ' + t.cut + ' × ' + t.sm + ' (cả lượt tủ, không nhân theo kg)');
        if (m > 10 && !opts.force) return warn('Đã quá phút 10 (đang phút ' + m + '). Vẫn có thể nạp lượt đầu nếu máy cho phép, giữ nguyên lượng.');
      } else {
        if (!w.first) return E('Chưa nạp lượt đầu');
        if (w.reserve <= 0) return E('Mức dăm ' + w.max + ' g không có lượt dự phòng');
        if (w.second) return E('Đã tiếp dăm lượt hai. Không có lần thứ ba.');
        if (t.check75 === 'skip' || t.check60 === 'skip') return E('Đã quyết định bỏ lượt hai');
        if (m < 60) return E('Chỉ xem xét tiếp dăm từ phút 60 (đang phút ' + m + ')');
        const need = ['smokeOut', 'allowed', 'farFromTarget', 'noBurn']; const miss = need.filter(k => !(opts.checks || {})[k]);
        if (miss.length) return E('Đủ 4 điều kiện mới tiếp dăm: dăm trước hết khói, máy cho phép, nhiệt tâm còn xa đích, không khét hay bùng lửa');
        if (g.value > w.reserve) return E('Lượt hai tối đa ' + w.reserve + ' g');
      }
      t.wood.push({ n, g: g.value, at, min: m }); if (n === 2) { if (!t.check60 && m < 75) t.check60 = 'add'; else t.check75 = 'add'; }
      t.log.push({ at, by: t.who || '', text: 'Nạp dăm lượt ' + n + ': ' + g.value + ' g (phút ' + m + ')' }); t.updatedAt = nowLocal(); save(); return { ok: true };
    },
    /** Quyết định ở phút 60 ('wait' | 'skip') hoặc phút 75 ('skip'). */
    woodCheck(id, which, decision, at) {
      const t = get(id); if (!t || !t.ts.in) return E('Chưa vào tủ'); const w = woodState(t); const tt = at || nowLocal(); const m = mins(t.ts.in, tt);
      if (w.reserve <= 0) return E('Mức này không có lượt dự phòng');
      if (w.second) return E('Đã tiếp lượt hai, bỏ qua phần gỗ');
      if (which === 60) { if (m < 60) return E('Chưa tới phút 60'); if (!['wait', 'skip'].includes(decision)) return E('Chọn chờ phút 75 hoặc bỏ lượt hai'); t.check60 = decision; }
      else { if (t.check60 !== 'wait') return E('Chỉ kiểm lại phút 75 khi phút 60 đã chọn chờ'); if (m < 75) return E('Chưa tới phút 75'); if (decision !== 'skip') return E('Ở phút 75 chỉ còn tiếp dăm (đủ điều kiện) hoặc bỏ'); t.check75 = 'skip'; }
      t.log.push({ at: tt, by: t.who || '', text: 'Phút ' + which + ': ' + (decision === 'wait' ? 'dăm còn khói, chờ phút 75' : 'bỏ lượt dăm hai') }); t.updatedAt = nowLocal(); save(); return { ok: true };
    },
    smoke(id, kind, at) { const t = get(id); if (!t || !t.ts.in) return E('Chưa vào tủ'); if (!['seen', 'end'].includes(kind)) return E('Sai loại'); t.smoke = t.smoke || {}; t.smoke[kind] = at || nowLocal(); t.updatedAt = nowLocal(); save(); return { ok: true }; },
    probe(id, values, at) {
      const t = get(id); if (!t) return E('Không tìm thấy phiếu'); const c = cut(t.cut);
      if (c.base === 'B') return E('Xương nước dùng không đo chín ở tủ, đo nước dùng khi hầm');
      if (!t.ts.in) return E('Chưa vào tủ'); if (t.ts.out) return E('Đã lấy ra');
      const v = {}; const errs = [];
      c.probes.forEach(n => { const raw = values[n]; if (raw === '' || raw == null) return; const x = parseNum(raw); if (!x.ok || x.value < 0 || x.value > 110) errs.push(n); else v[n] = x.value; });
      if (errs.length) return E('Nhiệt độ chưa đúng ở: ' + errs.join(', '));
      if (!Object.keys(v).length) return E('Nhập ít nhất một điểm đo');
      const p = { at: at || nowLocal(), v }; t.probes.push(p);
      const lo = Math.min(...Object.values(v)); t.log.push({ at: p.at, by: t.who || '', text: 'Đo tâm: thấp nhất ' + lo + '°C' }); t.updatedAt = nowLocal(); save();
      return { ok: true, probe: p, done: doneness(c, t.probes) };
    },
    _cool(t, cool) {
      const k = ['t57', 't21', 't5']; const miss = k.filter(x => !validDT(cool[x]));
      if (miss.length) return E('Ghi đủ giờ đạt 57°C, 21°C và 5°C ở điểm nguội chậm nhất');
      const a = mins(cool.t57, cool.t21), z = mins(cool.t57, cool.t5);
      if (a < 0 || z < a) return E('Các mốc làm lạnh chưa đúng thứ tự');
      t.cool = { ...cool }; t.coolHold = a > 120 || z > 360; t.coolMsg = a > 120 ? '57→21°C mất ' + fmtM(a) + ' (giới hạn 2 giờ)' : z > 360 ? '57→5°C mất ' + fmtM(z) + ' (giới hạn 6 giờ)' : '57→21°C ' + fmtM(a) + ' · 57→5°C ' + fmtM(z);
      return { ok: true };
    },
    review(id, r) {
      const t = get(id); if (!t) return E('Không tìm thấy phiếu'); if (!t.ts.finish) return E('Hoàn tất bước kết thúc trước');
      const sc = {}; const bad = [];
      SENSE.forEach(([k]) => { const v = r.sense ? r.sense[k] : undefined; if (v === '' || v == null) return; const n = Number(v); if (!Number.isInteger(n) || n < 0 || n > 5) bad.push(k); else sc[k] = n; });
      if (bad.length) return E('Điểm cảm quan từ 0 đến 5');
      let y = null; if (r.yieldKg !== '' && r.yieldKg != null) { const x = parseNum(r.yieldKg); if (!x.ok || !(x.value > 0)) return E('Kg thành phẩm chưa đúng'); if (x.value > t.kg * 1.05) return E('Thành phẩm không thể nặng hơn nguyên liệu sau sơ chế'); y = x.value; }
      t.sense = sc; t.yieldKg = y; t.yieldPct = y ? Math.round(1000 * y / t.kg) / 10 : null; t.lesson = r.lesson || t.lesson || '';
      t.updatedAt = nowLocal(); save(); return { ok: true };
    },
    /** Đã nhận chuông: ghi cho mọi máy. Nhận mốc chính thì bỏ luôn báo trước của nó. */
    ack(id, alarmId, by) {
      const t = get(id); if (!t) return E('Không tìm thấy phiếu'); const now = nowLocal(); t.ack = t.ack || {};
      const base = String(alarmId).replace(/:pre$/, ''); t.ack[alarmId] = now; if (alarmId === base) t.ack[base + ':pre'] = now;
      if (t.snooze) delete t.snooze[alarmId];
      t.log.push({ at: now, by: by || t.who || '', text: 'Đã nhận chuông: ' + base.split(':').pop() }); t.updatedAt = now; save(); return { ok: true };
    },
    snooze(id, alarmId, minutes) {
      const t = get(id); if (!t) return E('Không tìm thấy phiếu'); const m = Number(minutes); if (![3, 5, 10, 15].includes(m)) return E('Báo lại sau 3, 5, 10 hoặc 15 phút');
      t.snooze = t.snooze || {}; t.snooze[alarmId] = addM(nowLocal(), m); t.updatedAt = nowLocal(); save(); return { ok: true, at: t.snooze[alarmId] };
    },
    remove(id) { const t = get(id); if (!t) return E('Không tìm thấy phiếu'); t.deleted = true; t.updatedAt = nowLocal(); save(); return { ok: true }; },
    restore(id) { const t = get(id); if (!t) return E('Không tìm thấy phiếu'); t.deleted = false; t.updatedAt = nowLocal(); save(); return { ok: true }; }
  };
  const SENSE = [['loi', 'Mặn lõi'], ['mep', 'Mặn mép'], ['soi', 'Hương sồi'], ['cay', 'Cay'], ['thom', 'Thơm lá / quýt'], ['mong', 'Mọng'], ['dang', 'Đắng khét']];
  const FIX = [
    ['Lõi nhạt, mép mặn', 'Chọn cùng độ dày, tăng thời gian ướp nền trong khung. Không tăng lượng dăm.'],
    ['Khói gắt, da đen', 'Kiểm tra nguồn mỡ cháy, vệ sinh tủ. Khi máy bình thường, bỏ lượt gỗ thứ hai.'],
    ['Hương sồi quá nhẹ', 'Kiểm tra dăm đã thật sự tạo khói. Nếu có, thử lần bổ sung trong trần đã cho phép.'],
    ['Mùi quay lấn át', 'Không phết mật, gạt bã và giảm lớp gia vị cháy. Giữ nguyên ngưỡng chín.'],
    ['Vị SM04 lẫn SM01', 'Giữ hạt dổi ở SM01. Thử tăng lá mắc mật riêng SM04.'],
    ['Thịt khô, đủ chín', 'Ghi nhiệt tâm khi lấy và sau nghỉ. Lần tới kiểm sớm và dừng gần đầu thấp của đích thử nếu đủ an toàn.']
  ];
  /** Gợi ý chỉnh một yếu tố theo điểm cảm quan. */
  function advise(t) {
    const s = t.sense || {}; const out = [];
    if (s.loi != null && s.mep != null && s.loi <= 2 && s.mep >= 4) out.push(FIX[0]);
    if (s.dang != null && s.dang >= 3) out.push(FIX[1]);
    if (s.soi != null && s.soi <= 1) out.push(FIX[2]);
    if (s.mong != null && s.mong <= 1) out.push(FIX[5]);
    return out;
  }
  /** Sốt chấm gợi ý theo nhóm (mục 5). */
  const sauceFor = (c) => ({ heo: 'SC01', ga: 'SC01', bo: 'SC02', de: 'SC02', ca: 'SC03', vit: 'SC03' })[c.group] || null;

  /** Trạng thái dăm: first_g = gam lượt đầu được phép, first/second = bản ghi đã nạp. */
  function woodState(t) {
    const w = woodFor(t.cut, t.sm); const loads = t.wood || []; const f = loads.find(x => x.n === 1) || null; const s = loads.find(x => x.n === 2) || null;
    const m = t.ts && t.ts.in ? mins(t.ts.in, nowLocal()) : null;
    const closed = !!s || t.check75 === 'skip' || t.check60 === 'skip' || w.reserve === 0;
    return { max: w.max, first_g: w.first, reserve: w.reserve, first: f, second: s, minute: m, closed, used: loads.reduce((a, x) => a + x.g, 0), can2: !!f && !s && w.reserve > 0 && m != null && m >= 60 && !closed && !(t.ts && t.ts.out) };
  }
  const Smoke = {
    BASES, BASE_ING, AROMA_ING, VIBES, VIBE_KEYS, HEAT, SAFETY, CUTS, GROUPS, FIX, SENSE, cut, woodSplit, woodFor, spice, parseNum,
    defaultPlan, stageRange, planCheck, schedule, doneness, stepsOf, current, next, woodState: (t) => woodState(t), alarms, advise, sauceFor,
    fmtM, fmtR, mins, addM, list, get, isActive, A, setClock: (fn) => { clockFn = fn; }
  };
  root.Smoke = Smoke;
  if (typeof module !== 'undefined' && module.exports) module.exports = Smoke;
})(typeof window !== 'undefined' ? window : globalThis);
