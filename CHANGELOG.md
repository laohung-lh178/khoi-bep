# CHANGELOG
## 5.6.0 — 29/12/2026
- **Phí gia công tại Đồng Kho (biểu phí BKN-GC-DK-01, đề xuất thử 28/12)**: tab mới Menu → Phí gia công. Bốn mức 35.000 / 40.000 / 45.000 đ/kg sống sạch trước ướp theo 31 mã quy cách; T06, D02, B01, B02 báo riêng (để trống, không điền 0, không mượn giá mã gần nhất); 30.000 đ/kg chỉ thử riêng cho H02 khi vốn/kg ≤ 22.500 và chủ bếp duyệt.
- **Bản xem trước, áp có duyệt**: xem chênh lệch phí cũ → mới từng món; admin ghi tên người duyệt rồi bấm áp (có hỏi lại), quay về phí cũ được. Chỉ đổi phí mặc định cho dòng "của khách" ở đơn mới. Giá bán thành phẩm, công thức, lịch, QC và giá trên mọi đơn đã lưu giữ nguyên.
- **Kiểm một lô**: doanh thu P×Q, chi phí F + b×Q (F = điện + công + dăm + vệ sinh + khấu hao, cộng theo số lượt máy; b = gia vị + túi × thu hồi), số dư, biên, hoà vốn và kg đạt 25%, trần vốn/kg, bảng 5–35 kg. Dưới hoà vốn chặn báo tự động; dưới 25% chuyển chủ bếp duyệt; thiếu Q, giờ máy hoặc phí thì chặn tự chốt. Đơn nhỏ muốn chạy riêng: gợi ý một giá trọn mẻ = tổng chi / 0,75, làm tròn lên 5.000 đ. Mọi giả định sửa được để thay bằng số đo thực.
- **Lên đơn**: dòng của khách ghi mã biểu phí, nhắc khi lô chạy riêng dưới hoà vốn kèm giá trọn mẻ; mã báo riêng bắt buộc nhập phí đã báo.
## 5.5.0 — 28/12/2026
- **Menu còn 4 vị theo file tổng hợp 27/12/2026**: SM01 Hương Rừng Nguyên Bản, SM02 Mật Rừng Tây Nguyên (hiện "Mật Rừng" tới khi xác minh nguồn mật), SM03 Lửa Rừng Tiêu Đỏ, SM04 Mắc Mật Hương Núi. Công thức = phần nền theo phần cắt (muối biển, đường thốt nốt, nước mắm, bột tỏi, bột hành) + phần hương của vị × hệ số nền.
- **SM05, SM06 ẩn khỏi Menu, không xoá**: không còn ở Menu, Tính gia vị, form lên đơn mới; đơn và mẻ cũ dùng hai vị này vẫn tính đủ gia vị. Mục "vị đã ẩn" cuối Menu có nút Hiện lại; trang vị có nút Ẩn khỏi Menu / Hiện lại (chỉ admin, có hỏi lại).
- **Tính gia vị theo nền**: món tự lấy nền N/X/F/C/B từ quy cách (ví dụ cá lóc phi lê F01 → nền F, gà nguyên con G05 → nền X, xương B01 → nền B không muối, mắm). Tab Tính gia vị thêm ô chọn nền; trang vị có bảng gram/kg cho đủ 5 nền và "Cách dùng vị". Phiếu mẻ, rã nguyên liệu cả mẻ, ướp nguyên phần đều theo nền.
- **Hồ sơ phần cắt = 31 quy cách 27/12** (thêm nhóm Xương nấu nước dùng; ghi nền, nhiệt tủ đặt, thời gian giữ). Ngưỡng: gia cầm 74°C, thịt đỏ 63°C + nghỉ 3 phút, cá 72°C giữ 30 phút, xương 74°C. Giờ ướp theo file (ví dụ ba chỉ H01 ướp 22–30 giờ), nên gợi ý mẻ cho ba chỉ sẽ lùi sớm hơn so với trước.
- **Món gắn quy cách mới**: món cũ đổi sang mã quy cách (giữ mã cũ để tra lại), thêm 6 món cho quy cách chưa có (giá tạm lấy theo món gần nhất, cần duyệt). Vai trâu chuyển lưu trữ vì file mới không có trâu. Thêm 12 gia vị bột mới với giá ước tính (sửa ở tab Gia vị).
- **Bảng giá**: giá bán, gia công giữ nguyên; mỗi món hiện thêm chi phí gia vị tính theo công thức mới để so.
- Sửa công thức SM01–SM04 trong app: định lượng sửa là nền N; các nền khác giữ bảng của file.
## 5.4.0 — 28/12/2026
- **Chuông báo từng mốc** cho phiếu Xông thử: trở tảng, thêm hương, chuyển hong, kiểm bề mặt, khởi động tủ, đưa vào tủ, nạp dăm (nếu quên sau 5 phút), phút 60 / 75 xem dăm, đo nhiệt tâm và đo lại (15 phút, cá 10 phút), hết giờ nghỉ, chuyển xương sang hầm.
- Tới giờ: màn báo toàn màn hình, kêu và rung liên tục, tiêu đề tab nhấp nháy, thông báo hệ thống giữ trên màn hình tới khi bấm "Đã nhận". "Báo lại" 3/5/10/15 phút. Báo trước 0/5/10/15 phút (một thông báo nhẹ). Nhiều phiếu cùng tới giờ thì báo lần lượt.
- Đã nhận / báo lại lưu vào phiếu nên mọi máy cùng biết. Ghi xong bước thì chuông của bước đó tự tắt. Quá 3 giờ thì không đổ chuông nữa.
- **Thông báo đẩy khi app đã tắt**: bật trên từng máy (Android, máy tính; iPhone cần "Thêm vào MH chính", iOS 16.4+). Máy chủ gửi mỗi 2 phút, tối đa 8 lần cho mỗi mốc, tới mọi máy đã bật. Mã hoá Web Push tự viết bằng WebCrypto, kiểm theo véc-tơ chuẩn RFC 8291.
- Tuỳ chọn Kêu, Rung, Giữ màn hình sáng khi có mẻ chạy, nút Thử chuông.
- Kiểm thử mới: tests/webpush.test.mjs, tests/alarm.e2e.test.js; smoke.test thêm 18 kiểm tra mốc chuông.
## 5.3.0 — 28/12/2026
- **Xông thử 1 kg** (mục mới trên thanh bên, nút ở Hôm nay): quy trình ướp lạnh, hong lạnh, xông sồi, nghỉ thịt theo file tổng hợp 27/12/2026. Là bộ thử riêng; 6 vị SM01–SM06, 27 hồ sơ phần cắt, mẻ bán và đơn hàng giữ nguyên.
- **Tính & lên lịch**: 31 quy cách, 5 nền N/X/F/C/B, 4 hướng vị SM01–SM04 với hệ số hương theo nền, độ cay 0/0,5/1/1,5. Gia vị theo kg thực, H01 tách lần 1 (muối, đường, mắm) và lần 2 (tỏi, hành + hương). Dăm sồi tách lượt đầu và dự phòng (≤25 g không dự phòng; 30 = 20+10; 35 = 25+10; 40 = 25+15). Lịch thao tác từ giờ bắt đầu ướp tới giờ lấy ra dự kiến, báo khi giờ ướp, hong ngoài khung.
- **Phiếu mẻ thử MT001…** theo thời gian thực: các bước ghi giờ thật và người làm; chặn sai thứ tự; vào tủ cần nhiệt ngang vỉ 108–120°C sau làm nóng và mặt thịt ráo; phút 60/75 kiểm 4 điều kiện mới cho tiếp dăm (chỉ 1 lần); lấy ra chỉ khi đủ điểm đo và đạt ngưỡng (thịt đỏ 63°C + nghỉ ≥3 phút, gia cầm 74°C mọi điểm, cá 72°C giữ liên tục 30 phút, xương nấu nước dùng ≥74°C); làm lạnh 57→21°C ≤2 giờ, ≤5°C ≤6 giờ; chấm cảm quan 7 mục và hiệu suất; gợi ý sốt chấm SC01–SC03. Có mở lại bước vừa ghi, sửa phiếu trước khi vào tủ, xoá mềm và khôi phục.
- Đồng bộ: thêm loại dữ liệu "trials" (đã mở trên máy chủ). Máy cũ bỏ qua loại này.
- Kiểm thử mới: tests/smoke.test.js (86), tests/smoke.e2e.test.js (82); ui-scale thêm 5 màn Xông thử.
## 5.2.0 — 16/12/2026
- **Sốt chấm "Ba Chấm Nhà" SC01–SC03** (Menu → Sốt chấm): SC01 Mật Rừng, SC02 Chấm Rừng, SC03 Quýt Khói. Dữ liệu lấy nguyên văn khối JSON của file Bep_Khoi_Nha_3_Sot_Cham (js/sauce.js), nhập theo mã nên chạy lại không trùng. Bản thử vị, chưa xác lập hạn sử dụng.
- Chọn một hay nhiều vị; mỗi vị nhập theo khối lượng sốt (g/kg, nhận 0,75 và 0.75) hoặc số hũ × gam mỗi hũ (gợi ý 15/30/40/50/100 g, có tùy chỉnh). Chặn ô trống, số 0, số âm, số không hữu hạn, số hũ lẻ.
- Phiếu cân: gam cần cân = gam gốc × gam mục tiêu ÷ 100, tính bằng số gốc, hiện tối đa 3 chữ số thập phân, không làm tròn về 0; cảnh báo lượng nhỏ hơn độ chia cân (0,01 / 0,1 / 1 g).
- Nhiều vị: phiếu cân riêng từng vị + danh sách mua chung cộng theo tên trùng khớp. Thời gian pha không nhân theo khối lượng.
- Thực thu sau pha → số hũ đầy và số gam dư. Chỉ SC03 có bước bù nước bay hơi (cân trong nồi đã trừ bì). Không tự bù hao hụt do bám dụng cụ.
- Dữ liệu và chức năng ướp thịt giữ nguyên. Kiểm thử mới: tests/sauce.test.js, tests/sauce.e2e.test.js.
## 5.1.0 — 14/12/2026
- **Sức chứa 30–40 kg, tự điều chỉnh**: mục tiêu 35 kg, khung 30–40 kg. Xếp mẻ theo **tải quy đổi** (gà/vịt nguyên con ×1,3; gà bổ bướm, chân giò ×1,15; đùi/chân nguyên khối ×1,2; xương ×0,9). Có ≥ 2 mẻ QC đạt ở ≥ 90% mục tiêu thì nâng thử thêm 2,5 kg (tối đa 40); mẻ nặng (≥ 24 kg) bị giữ vì chưa đạt nhiệt tâm thì hạ xuống dưới tải đó 2,5 kg (tối thiểu 30). Tắt được trong Cài đặt mẻ.
- **Đủ giá cho mọi món**: 14 món file giá chưa có được suy giá — giá mua từ giá bán lẻ thị trường hoặc dòng gần nhất; giá bán và phí gia công theo biên lãi trung vị (~26%) và hệ số phí trung vị (~2,45 × chi phí chế biến) của 18 món gốc. Đánh dấu "Suy từ thị trường" trong Bảng giá, kèm ghi chú nguồn.
## 5.0.0 — 14/12/2026
- **SOP ướp theo phần cắt**: 6 vị SM01–SM06 dùng chung thịt & cá; tách riêng 27 hồ sơ loài/phần cắt (gà, vịt, heo nhà, bê, bò, dê, cá) gồm có xương hay không, khung ướp mát, nhiệt khoang, khung giờ xông thử, điểm đo bắt buộc, ngưỡng an toàn (gà/vịt 74°C; heo nhà, bê, bò, dê nguyên miếng 63°C + nghỉ 3 phút; cá 63°C), mục tiêu kết cấu. Heo đen lai chưa phân loại giữ 74°C.
- Chân bê, chân dê nguyên khối và đùi bê/dê nguyên da: giờ xông **"Chờ xác lập bằng mẻ thử"** — không mượn giờ của phần cắt khác, app không bịa giờ xong.
- **Phiếu mẻ 9 bước**: Nhận → Sơ chế → Cân gia vị → Ướp mát → Làm ráo → Xông/nấu → Đo chín/nghỉ → Làm nguội → QC/đóng gói. Mỗi bước ghi người làm + giờ. Sơ chế chọn cơ sở cân (còn xương/rút xương) và độ dày; cân gia vị chọn hệ số vị từng nhóm; xông ghi nhiệt khoang, dăm, số lượt.
- **Chặn duyệt**: thiếu điểm đo, một điểm dưới ngưỡng (giữ mẻ), thiếu giờ nghỉ, làm nguội quá 57→21°C trong 2 giờ hoặc ≤5°C trong 6 giờ (giữ mẻ). QC phải là người khác người đo chín/làm nguội; QC có nút "không xuất".
- **Hướng dẫn ướp nguyên phần** (Menu): ảnh tập huấn 3 tab Gà nguyên con / Chân bê / Chân dê, bộ chọn nguyên da, tính gia vị theo kg thực, ghi mẻ thử (điểm đo, giờ ướp, cách xếp, độ mềm).
- **Bảng giá & gia công** (Menu → Bảng giá): 18 món theo dự toán 14/12/2026; giá bán/kg thành phẩm và phí gia công/kg nguyên liệu được áp vào món. Máy tính theo công thức mục 6 (Q, Y, giờ máy, giá mua, gia vị, phí kênh, tỷ lệ bán, lãi mục tiêu), phí chạy riêng cho mẻ nhỏ. Thêm món xương heo, xương bò, cá basa.
- Giờ xong của mẻ = bắt đầu + sơ chế + ướp tối thiểu + xông tối đa theo hồ sơ + làm nguội (cài được).
## 4.4.0 — 08/12/2026
- **Không gãy chữ khi máy phóng to cỡ chữ**: chiều cao dòng và điểm ngắt chuyển sang đơn vị tương đối; lưới (thống kê, lịch, menu, mẻ, form) tự giảm số cột theo cỡ chữ; nút, nhãn, chip xuống dòng theo từ, không bẻ giữa chữ; mã vị, mã khách, mã đơn, số + đơn vị luôn liền một khối.
- Lịch: "Hôm nay" và "14 ngày tới" xếp chồng trên điện thoại; tiêu đề tháng không vỡ chữ.
- Tính gia vị: nhóm "Nhập theo" thành danh sách gọn (hết hình bầu dục), bảng gia vị trên điện thoại chỉ còn cột Cần cân, định mức ghi nhỏ dưới tên.
- Thanh tab dưới: nhãn xuống 2 dòng theo từ thay vì bị cắt "Hôm …".
- Bộ kiểm tra mới tests/ui-scale.test.js: 7 cỡ màn × cỡ chữ 100–160%, 15 màn hình — 0 lỗi tràn, cắt, bẻ giữa chữ.
## 4.3.0 — 08/12/2026
- **Bảng 6 vị mới (bản thử nội bộ)**: SM01 Hương Rừng Nguyên Bản · SM02 Mật Rừng Tây Nguyên (tên dự phòng "Mật Rừng" tới khi xác nhận nguồn mật) · SM03 Hương Rừng Tiêu Đỏ · SM04 Hương Rừng Sả Riềng · SM05 Hương Quýt Rừng · SM06 Hương Rừng Sồi Trầm. Định lượng g/kg đã sơ chế và bốn tầng hương theo bảng. Dữ liệu đang dùng tự nâng cấp một lần và đồng bộ cho mọi máy.
- **Hệ số vị** trong Tính gia vị (80–120%): gram cần cân = g/kg × kg đã sơ chế × hệ số vị. Đúng ví dụ: 0,75 kg SM05 ở 80% → mắm 10,80 g, vỏ quýt 1,08 g.
- **Chốt mẻ theo mã khách**: bước 1 của mẻ chỉ còn đánh dấu từng khách (mã KH + mã đơn + vị + kg, báo nếu mẻ xong trễ giờ giao) và 2 mục kiểm tra chung, rồi bấm "Xác nhận đủ mẻ". Danh sách đã chốt được lưu vào phiếu mẻ.
- **Mã khách KH001…** tự cấp cho mọi khách (cả khách cũ); tìm khách bằng mã ở form đơn, danh sách đơn, danh bạ.
- **Tự gom mẻ**: đơn mới trùng ngày, ca, nguyên liệu và vị với một mẻ còn kịp giờ giao thì tự xếp vào chung mẻ đó (báo "Tự gom chung với N đơn cùng vị").
- **Một font duy nhất** Be Vietnam Pro cho toàn app, bỏ chữ có chân; tiêu đề dùng độ đậm.
## 4.2.0 — 07/12/2026
- **Nhận diện mới "Bếp Khói Nhà"**: logo ngôi nhà có khói (tách sạch từ file gốc), icon app mọi cỡ (512, 192, maskable, Apple, favicon), màu chính đỏ thương hiệu #8E1F16 → #C3312F, điểm nhấn kem #F7E3BD. Màn khoá, thanh bên, ảnh đầu trang dùng logo.
- **Đồng bộ nhiều máy qua Supabase** (project vuonxanh-inbox, schema riêng `khoibep`): mỗi đơn/mẻ/khách/vị là một dòng, máy chỉ gửi dòng vừa đổi, tự lấy về mỗi 20 giây và khi mở app. Mất mạng vẫn dùng, có mạng tự gửi. Máy mới lần đầu nối: bỏ dữ liệu mẫu, giữ những gì đã nhập trên máy. Mã PIN được kiểm lại trên máy chủ (băm bcrypt, sai 30 lần/10 phút thì khoá).
- Nhân viên không gửi được cài đặt mẻ lên máy chủ (chặn cả ở máy chủ).
- Thanh trạng thái đồng bộ ở thanh bên, Hôm nay (điện thoại) và mục Dữ liệu; nút "Đồng bộ ngay".
## 4.1.0 — 07/12/2026
- **Khoá bằng mã PIN**: mã admin và mã nhân viên (do chủ quán giữ, không ghi trong mã nguồn). Nhân viên không vào mục Dữ liệu, không đổi giờ các mẻ. Nhớ đăng nhập 30 ngày trên máy, nút "Khoá máy". Sai 5 lần chờ 30 giây.
- **Mỗi ngày 3 mẻ cố định** (sáng 06:00 · trưa 11:00 · chiều 16:00, admin đổi được giờ và tên). Mỗi ca chỉ một mẻ; mẻ tự mở khi có đơn, tự dọn khi trống.
- **Tự xếp mẻ khi lên đơn**: chọn mẻ muộn nhất vẫn xong trước giờ giao 30 phút, sau giờ nhận nguyên liệu khách, còn chỗ (15 kg sống/mẻ). Giờ xong = bắt đầu + 60' sơ chế + ướp tối thiểu + 240' lò→đóng gói. Báo khi trễ hoặc vượt sức chứa; chọn mẻ khác hoặc để chờ được.
- Màn Mẻ: bảng 7 ngày × 3 ca (kg, số khách, trạng thái), thẻ từng ca liệt kê khách — món — giờ giao; nút "Xếp tự động" cho món chờ; dời mẻ theo ca.
- **Khách một luồng**: một ô gõ tên hoặc SĐT, gợi ý khách cũ, khách gần đây; tên/SĐT trùng tự gắn đúng khách; khách mới tự vào danh bạ (không còn đơn "khách lẻ" không tên trong danh bạ). Nút "Đặt lại y vậy" chép đơn lần trước.
- Trang đơn: hiện mẻ và giờ xong, chuyển cả đơn sang mẻ khác.
- Admin: "Bắt đầu dùng thật" xoá đơn & mẻ mẫu, giữ vị, nguyên liệu, khách.
- Dữ liệu bản 4.0 tự chuyển: mẻ cũ gắn vào ca gần giờ nhất, đơn khách gõ tay thành khách trong danh bạ.
## 4.0.0 — 07/12/2026
Tinh gọn còn 6 vị, giao diện theo bộ ảnh tham chiếu (Savor, Ember Grill, Crumb).
- **Bỏ 5 công thức nền.** Menu chỉ còn SM01–SM06, mỗi vị có ảnh riêng cắt từ ảnh gửi kèm. Thêm vị mới vẫn được (mã SM07…).
- **Nguyên liệu chính gắn với vị**: SM01 nạc vai heo đen · SM02 ba chỉ hoặc nạc vai có mỡ · SM03 nạm bò · SM04 cá lóc · SM05 cá chẽm · SM06 nạm bò hoặc vai trâu. Thêm rượu đế Gò Đen, rượu nếp làm món kèm.
- **Lên đơn bằng ảnh**: chạm thẻ vị → thêm dòng, chọn nguyên liệu chính (nếu vị có 2 loại), giá tự đổi theo. Rượu ở mục "Món kèm".
- Hôm nay: ảnh lớn đầu trang, nút "Lên đơn mới", 4 lối tắt tròn, dải menu 6 vị. Trang vị: ảnh lớn, giá từ, gia vị cho 1 kg dạng vòng tròn; phần chỉnh công thức gập lại.
- Design system mới: nền kem #F5EFE6, xanh ô-liu #3B4A25 cho hành động, đất nung #B4532E cho điểm nhấn, nâu ca-cao #2B1D14; tiêu đề Playfair Display, chữ Be Vietnam Pro; nút dạng viên, thẻ bo 22, thanh tab nổi trên điện thoại.
- Sửa: tạo vị mới không còn lỗi "Nguyên liệu không tồn tại"; vị mới tự gán cho món làm thêm trong mẻ đang chờ.
- Dữ liệu lưu khoá mới `khoibep-nha-v4` (dữ liệu bản 3 không chuyển sang; muốn giữ thì Sao chép ở bản cũ rồi Dán ở bản mới).
## 3.0.0 — 07/12/2026
Theo file "Công thức chuẩn 1 kg và design system".
- 11 công thức có mã: 5 công thức nền (HR-SA, HN-MAM, BO-TIEU, DE-SA, CA-NGHE) + bộ 6 vị hương rừng SM01–SM06. Mọi gia vị cân bằng gram. Thêm nguyên liệu: đường thốt nốt, mật ong, riềng, tiêu rừng, tiêu đỏ khô, mắc khén, hạt dổi, vỏ quýt.
- Khi lên đơn, mỗi món thịt/cá chọn **mã vị** (mặc định theo món, đổi được). Rã nguyên liệu, mẻ, quy trình chạy đúng theo mã đã chọn. Chặn dùng vị cá cho thịt và ngược lại.
- Công thức có: mã, tên trên menu, tên thay thế khi chưa xác minh nguồn (SM02 → "Heo xông khói vị mật ong", SM04 → "Cá lóc hương rừng"), nguyên liệu chính, lời trên menu, bốn tầng vị, tình trạng (bản thử / đã duyệt).
- Mẻ giữ bản chụp công thức từ bước sơ chế: sửa công thức sau đó không làm đổi định mức mẻ cũ.
- Màn Menu & công thức; Tính nhanh chọn theo mã, mặc định tính theo kg đã sơ chế (đúng định mức), đề xuất cân 0,01 g cho lượng dưới 1 g.
- Giao diện theo design system: xanh rêu #24533F, nền #F6F7F4, Inter, bo góc 10/16/20, nút 44 px, bảng hàng 48–52 px, số canh phải dạng tabular; bố cục 360–1440 px (sidebar thu gọn ở 768–1023 px). Icon app đổi sang xanh rêu.
- Sửa: sửa đơn của khách gõ tay (không lưu danh bạ) không còn mất tên khách.
## 2.1.0 — 07/12/2026
- Tính nguyên liệu tự động: nhập kg là rã ngay từng gia vị (dưới mỗi món trong đơn, trong trang đơn, và màn "Tính nhanh" theo kg sống / đã sơ chế / thành phẩm, nút nhanh 0,5–20 kg).
- Quy trình làm mẻ 8 bước có xác nhận tuần tự: Kiểm tra & nhận → Sơ chế (nhập kg thực) → Cân gia vị (từng dòng) → Ướp (ghi giờ) → Chuẩn bị lò (nhắc chưa đủ giờ ướp) → Nướng/xông (nhập nhiệt tâm, chưa đạt không qua) → Làm nguội → Đóng gói từng phần. Đánh dấu đủ mới mở nút xác nhận; mở lại bước cuối được.
- Gia vị tự tính lại theo kg sơ chế cân thực. Qua bước sơ chế thì khoá thêm/gỡ món của mẻ.
- Trang "Quy trình" viết đầy đủ các bước. Công thức thêm ướp tối thiểu (phút) và nhiệt tâm tối thiểu.
- Sửa: nhập kg sơ chế không làm mất con trỏ khi chuyển ô.
## 2.0.0 — 07/12/2026
Làm lại cho gia đình theo yêu cầu mới.
- Bỏ đăng nhập/phân quyền, bỏ hoá đơn và in bill. Một tài khoản chung.
- Đơn hàng: nguyên liệu của mình hoặc của khách, giờ giao, giờ nhận nguyên liệu, ghi chú từng món, cọc, thu tiền, huỷ/mở lại, xoá có hoàn tác.
- Mẻ: lên lịch, dời lịch, gom đơn, làm thêm bán sẵn, 4 bước làm, rã nguyên liệu theo công thức (tổng hợp/theo món, đánh dấu đã cân), chuẩn bị thịt cá của mình/của khách.
- Lịch tháng + ngày + 14 ngày tới.
- Công thức & nguyên liệu: thêm/sửa/xoá/nhân bản, thử tính; cảnh báo món chưa có công thức kèm nút tạo ngay.
- Giao diện sáng, ấm, sang trọng (font Be Vietnam Pro), tối ưu điện thoại, nút + lên đơn nhanh.
