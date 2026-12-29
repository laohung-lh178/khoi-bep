# Ma trận logic — Khói Bếp Nhà (v2)

Dùng trong gia đình, **một tài khoản chung**, ai cũng làm được mọi việc. Không xuất hoá đơn, không in bill.
Mục tiêu: lên đơn thịt / cá (nguyên liệu của mình hoặc của khách), ghi giờ, xếp đơn vào mẻ, xem lịch, rã nguyên liệu theo công thức.

## a. Vai trò
| Vai trò | Thấy | Làm | Phạm vi |
|---|---|---|---|
| Người nhà (chung) | Tất cả | Tất cả | Toàn bộ dữ liệu trên máy |

## b. Đối tượng × hành động
| Đối tượng | Tạo | Xem | Sửa | Xoá | Khôi phục | Chuyển trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| Đơn hàng | ✓ | ✓ | ✓ (trừ đơn đã giao: phải "Mở lại") | ✓ có xác nhận + Hoàn tác | Hoàn tác 6 giây; đơn huỷ → Mở lại | Huỷ ⇄ Mở lại; Đã giao ⇄ Chưa giao | Xoá đơn thì gỡ khỏi mẻ |
| Dòng đơn | ✓ (chọn mã vị) | ✓ | ✓ đổi mã vị, kg, chủ nguyên liệu | ✓ | theo đơn | Xếp vào mẻ / gỡ khỏi mẻ (khoá sau sơ chế) | Vị phải cùng loại thịt/cá. Món "khác" (rượu…) không vào mẻ |
| Thu tiền | ✓ | ✓ | — | ✓ xoá từng khoản | — | — | Không vượt số còn lại |
| Mẻ | ✓ (có ngày giờ) | ✓ | ✓ đổi tên/giờ (dời lịch), thêm/gỡ đơn | ✓ xác nhận + Hoàn tác, đơn quay về "Chờ xếp mẻ" | Hoàn tác | Đã lên lịch → Đang làm → Xong; Huỷ ⇄ Lên lịch lại | Bước: Sơ chế, Ướp, Nướng/xông, Đóng gói |
| Công thức (có mã) | ✓ mã duy nhất | ✓ | ✓ — mẻ đã sơ chế giữ bản chụp cũ | ✓ xác nhận, nêu món bị ảnh hưởng | Hoàn tác | Bản thử ⇄ Đã duyệt; xác minh nguồn đổi tên menu | Nhân bản ra mã mới |
| Nguyên liệu | ✓ | ✓ | ✓ | Chặn nếu công thức đang dùng (nêu tên) | Hoàn tác | — | |
| Món bán | ✓ | ✓ | ✓ | Ngừng bán (ẩn), không xoá vì đơn cũ tham chiếu | Bán lại | — | Thịt/cá cần công thức |
| Khách | ✓ (cả thêm nhanh trong đơn) | ✓ | ✓ | ✓ xác nhận + Hoàn tác | Hoàn tác | — | Đơn cũ giữ tên khách |
| Dữ liệu | Sao lưu (copy/tải) | — | — | Khôi phục demo (xác nhận) | Dán bản sao lưu | — | |

## c. Vòng đời
**Đơn** (trạng thái suy ra từ mẻ):
`Chờ xếp mẻ → Đã lên lịch → Đang làm → Xong · chờ giao → Đã giao`; nhánh `Đã huỷ ⇄ Mở lại`. Đơn chỉ có món "khác": `Chờ giao → Đã giao`.

**Mẻ**: `Đã lên lịch → Đang làm → Xong`; `Huỷ` (đơn quay về chờ xếp) ⇄ `Lên lịch lại`; `Dời lịch` đổi giờ bất kỳ lúc nào trước khi Xong.

**Rã nguyên liệu**: mỗi dòng thịt/cá → kg nguyên liệu sống
- Của khách: kg khách mang = kg sống.
- Của mình: khách đặt kg thành phẩm → kg sống = kg thành phẩm ÷ (tỷ lệ sơ chế × tỷ lệ nướng).
- Gia vị = kg sống × tỷ lệ sơ chế × định lượng g/kg (tính trên kg đã sơ chế, đúng đặc tả).
- Món chưa có công thức → cảnh báo đỏ trên mẻ, trên đơn và ở Hôm nay, có nút "Tạo công thức".

## Báo cho ai
Một tài khoản chung nên mọi nhắc việc hiện trên **Hôm nay**: mẻ hôm nay, giao hôm nay, nhận nguyên liệu khách, đơn chờ xếp mẻ, món thiếu công thức, đơn còn nợ.


## v4 — thay đổi logic
- Công thức = vị (SM01–SM06, thêm SM07…). Không còn công thức nền.
- Vị có danh sách nguyên liệu chính `meats` (cùng loại thịt/cá). Lên đơn: chọn vị → nguyên liệu chính đầu tiên; đổi được trong danh sách; giá đặt lại theo nguyên liệu.
- Sửa `meats` của vị: nguyên liệu chưa có vị mặc định nhận vị này; nguyên liệu bị bỏ chuyển sang vị khác có nó (hoặc trống). Dòng đơn và món làm thêm đang chờ chưa có vị nhận vị này.
- Xoá vị đang dùng: nguyên liệu mất vị mặc định, có Hoàn tác.


## v4.1 — vai trò, mẻ theo ca
| Vai trò | Mã | Được làm |
|---|---|---|
| Admin | (riêng) | Mọi thứ, gồm Dữ liệu (sao lưu, khôi phục, xoá mẫu) và giờ các mẻ |
| Nhân viên | (riêng) | Đơn, mẻ, quy trình, menu, khách. Không: Dữ liệu, giờ các mẻ (ẩn nút và chặn trong hàm) |

Mẻ = (ngày, ca). Vòng đời: (tự mở khi xếp đơn) Đã lên lịch → Đang làm (xác nhận bước 1) → Xong (bước 8); Huỷ ↔ Lên lịch lại (nếu ca còn trống).
- Chỉ nhận/gỡ món khi chưa qua sơ chế. Chỉ dời ca khi chưa bắt đầu, và ca đích trống.
- Mẻ tự mở mà hết món, không có món làm thêm → tự xoá.
- Lựa chọn mẻ khi lưu đơn: Tự xếp (mặc định đơn mới) · Giữ mẻ hiện tại (mặc định khi sửa; món mới vào cùng mẻ) · một ca cụ thể · Để chờ.

## v5.0 — SOP phần cắt, phiếu mẻ 9 bước, bảng giá
- Vị (SM) tách khỏi hồ sơ phần cắt. Món → cutId → hồ sơ: ướp, nhiệt khoang, giờ xông thử (null = chờ xác lập), điểm đo, ngưỡng an toàn, nghỉ, kết cấu.
- Mẻ: 9 bước; mỗi bước bắt buộc tên người làm. Đo chín: mọi điểm bắt buộc ≥ ngưỡng, đủ nghỉ; điểm thấp → b.hold (cook). Làm nguội: 3 mốc 57/21/5°C; vượt 2 h / 6 h → b.hold (cool). QC: không duyệt khi đang giữ; QC ≠ người đo chín/làm nguội; QC không xuất → huỷ mẻ, món về chờ xếp.
- Mẻ có phần cắt chờ xác lập: không có giờ xong, gợi ý ca sớm nhất còn chỗ (why = unknown).
- Bảng giá: chỉ admin áp giá vào món (Actions.setPrice), nhân viên xem và tính. Giá cũ trên đơn đã lưu không đổi.
- Ghi mẻ thử ở màn hướng dẫn lưu trên máy (chưa đồng bộ); dữ liệu mẻ thật nằm trong phiếu mẻ.

## v5.1 — sức chứa tự điều chỉnh, giá suy
- capInfo(): cap = mục tiêu (capKg) trong [capMin, capMax]. Tự nâng khi ≥ 2 mẻ QC đạt (không cookHeld) trong 60 ngày ở tải ≥ 90% mục tiêu; tự hạ khi có mẻ cookHeld tải ≥ 80% capMin. b.loadKg ghi lúc chốt mẻ; b.cookHeld ghi khi giữ mẻ ở bước đo chín.
- Tải mẻ = Σ kg sống × hệ số chiếm chỗ (spaceOf). Gợi ý ca coi "đầy" khi tải mới + tải mẻ > cap.
- PRICE_EST: 14 món suy giá; sell = ceil5(V ÷ (1 − biên trung vị)), fee = ceil5(C × hệ số phí trung vị) của 18 món gốc. Áp vào món một lần (priceV 2), không ghi đè giá admin đã sửa ở món gốc.

## v5.3 — Xông thử 1 kg (js/smoke.js, js/smoke-ui.js)
| Đối tượng | Tạo | Xem | Sửa | Xoá | Khôi phục | Ai |
|---|---|---|---|---|---|---|
| Phiếu mẻ thử (trials) | Tab Tính & lên lịch | Danh sách + phiếu | Trước khi vào tủ; quy cách/vị khoá sau khi ướp nền | Xoá mềm, có Hoàn tác | Mục Đã xoá | Admin và nhân viên đều dùng (bếp thử) |
| Bước của phiếu | Ghi theo thứ tự | Nhật ký | Mở lại bước vừa ghi (undo) | Không xoá lẻ, chỉ undo | — | Người đứng bếp |

Vòng đời: base → (H01: aroma) → hong → preheat → in (phút 0) → out → rest (cá không có) → finish (ăn / làm lạnh / hầm) → review → Đã xong. Xương: preheat → in → out → finish → review.
Chặn cứng: sai thứ tự; hong thiếu 3 mục kiểm; vào tủ thiếu nhiệt ngang vỉ 108–120°C hoặc mặt chưa ráo/lá chưa gỡ; tiếp dăm trước phút 60, thiếu 4 điều kiện, quá dự phòng, lần thứ hai; lấy ra khi chưa đủ điểm đo/chưa đạt ngưỡng; nghỉ < 3 phút; xương chưa sẵn nồi. Cảnh báo (cho làm tiếp sau khi xác nhận): sớm hơn khung giờ, dưới mục tiêu kết cấu, nghỉ H01 < 10 phút. Làm lạnh quá mốc → ghi coolHold.

## v5.4 — Chuông báo (js/alarm.js, Smoke.alarms, supabase/functions/kb-alarm)
| Đối tượng | Tạo | Xem | Sửa | Xoá | Ai |
|---|---|---|---|---|---|
| Mốc chuông | Tự sinh từ bước hiện tại của phiếu | Thẻ "Chuông báo từng mốc" | Báo lại 3–15 phút (t.snooze) | Đã nhận (t.ack) hoặc ghi xong bước | Mọi người đã đăng nhập |
| Máy nhận thông báo (push_subs) | "Bật thông báo trên máy này" | — | Đăng ký lại tự cập nhật | "Tắt trên máy này"; máy chủ xoá khi endpoint hết hạn (404/410) hoặc lỗi 50 lần | Mỗi máy tự bật/tắt |

Vòng đời mốc: chờ → tới giờ (đổ chuông, gửi đẩy lần 1) → nhắc lại mỗi 2 phút (tối đa 8 lần đẩy, app kêu liên tục) → Đã nhận / Báo lại / ghi xong bước → hết. Quá 3 giờ: không kêu. Máy chủ xoá mốc cũ hơn 2 ngày.
Máy chủ: pg_cron mỗi phút gọi hàm kb-alarm chỉ khi khoibep.alarm_due_exists(). Hàm nhận mốc bằng kb_srv_claim (đánh dấu đã gửi trong cùng câu lệnh, không gửi trùng), mã hoá RFC 8291 và ký VAPID ES256. Khoá VAPID sinh trên máy chủ, khoá riêng không rời cơ sở dữ liệu.

## v5.5 — Menu 4 vị theo file 27/12/2026
- Menu = `Data.menuRecipes()` (không xoá, không ẩn): SM01–SM04. SM05, SM06 có cờ `hidden`: không hiện ở Menu, Tính gia vị, form lên đơn mới; đơn, mẻ cũ vẫn tính (lineRecipe vẫn đọc). Ẩn / Hiện lại: chỉ admin (`Actions.hideRecipe`), hàm chặn nhân viên.
- Công thức có `byBase {N,X,F,C,B}`; `rc.lines` = nền N (bản sửa được, lưu đồng bộ vào byBase.N). Nền của món = nền của quy cách (`cut(p.cutId).base`), áp ở calc, breakdown mẻ, ướp nguyên phần; Tính gia vị chọn nền tay.
- CUTS = 31 quy cách của js/smoke.js (smoke.js nạp trước data.js). Mã cũ (LEGACY_CUTS) vẫn tra được cho dữ liệu cũ; món cũ đổi cutId theo CUT_MAP, giữ cutOld.
- Migration `applyMenu27` (MENU_V 1) chạy một lần: thêm gia vị bột, ghi đè SM01–SM04, ẩn SM05/SM06, đổi cutId, lưu trữ vai trâu, thêm món cho quy cách chưa có (giá tạm theo món gần nhất, ghi chú cần duyệt).

## v5.6 — Phí gia công Đồng Kho (js/fee-ui.js, Data.gcCalc)
- Đối tượng Biểu phí BKN-GC-DK-01: Xem (mọi vai trò) · Áp cho đơn mới / Quay về (admin, có xác nhận, ghi người duyệt; hàm chặn nhân viên). Không có Sửa từng mức trong app: biểu phí là bản đề xuất có mã, đổi mức bằng bản mới; phí từng món vẫn sửa được ở Nguyên liệu chính.
- Vòng đời: Bản xem trước → Đang dùng cho đơn mới → (Quay về) Bản xem trước. Đơn đã lưu không bao giờ tự đổi giá; dòng mới ghi feeCode ('BKN-GC-DK-01' hoặc 'tay' khi nhập tay).
- Trạng thái lô: block (số dư < 0 hoặc thiếu dữ liệu) · review (biên < 25%, hoặc giá riêng 30.000 chưa đủ điều kiện) · ok (≥ 25%, vẫn kiểm tải thực).

