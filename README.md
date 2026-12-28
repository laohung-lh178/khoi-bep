# Khói Bếp · Hương rừng — lên đơn, xếp mẻ, lịch, Menu 4 vị xông khói (v5.5)

Đăng nhập bằng mã PIN: mã admin và mã nhân viên (do chủ quán giữ, không ghi trong mã nguồn). Mỗi ngày 3 mẻ; đơn tự xếp vào mẻ kịp giờ giao.

Bản 5.5: Menu còn 4 vị SM01–SM04 theo file tổng hợp 27/12/2026 (SM05, SM06 ẩn, không xoá), gia vị tính theo nền N/X/F/C/B của 31 quy cách. Bản 4: chọn vị bằng ảnh, chọn vị bằng ảnh khi lên đơn, giao diện kem · ô-liu · đất nung.

App dùng chung trong nhà (không đăng nhập, không hoá đơn). Mở trên điện thoại hay máy tính, cài được lên màn hình chính, dùng được khi mất mạng.

## Dùng thế nào
0. **Chọn vị theo mã**: mỗi món thịt/cá trong đơn có ô "Vị / mã công thức" — SM01…SM06 hoặc 5 công thức nền. Khách muốn mã nào, chọn mã đó; app rã nguyên liệu, lên mẻ và quy trình đúng theo mã.
1. **Lên đơn** (nút + hoặc "Đơn mới"): chọn khách (hoặc gõ khách mới), chạm món, nhập kg (0,75 hay 0.75 đều được).
   - *Của mình*: khách mua thành phẩm, nhập kg thành phẩm. App tính ngược kg thịt/cá sống cần chuẩn bị.
   - *Của khách*: khách mang nguyên liệu tới làm hộ, nhập kg khách mang. Giá tự đổi sang công làm/kg, có ô ngày giờ nhận nguyên liệu.
   - Ghi ngày giờ giao, ghi chú cả đơn và từng món, giảm giá, đặt cọc.
2. **Lên mẻ**: chọn ngày giờ, tích các món đang chờ. Mỗi mẻ tự **rã nguyên liệu theo công thức** (tổng hợp hoặc theo món), có ô đánh dấu đã cân.
3. **Lịch**: tháng, ngày, 14 ngày tới — mẻ (cam), giao hàng (xanh), nhận nguyên liệu khách (vàng đồng). Bấm ngày để lên mẻ hoặc tạo đơn giao ngày đó.
4. **Tính nhanh** (Công thức → Tính nhanh, hoặc nút trên Hôm nay): chọn món, nhập kg → ra ngay từng gia vị.
5. **Quy trình 8 bước** trong mỗi mẻ: đánh dấu đủ các mục, bấm "Xác nhận xong bước" mới mở bước sau. Hướng dẫn đầy đủ ở Công thức → Quy trình.
6. **Công thức**: định lượng g/ml theo 1 kg đã sơ chế, tỷ lệ sơ chế và nướng, cách làm, thử tính. Món thịt/cá chưa có công thức bị báo đỏ ở Hôm nay, trên đơn và trên mẻ, có nút tạo ngay.

## Chạy
```bash
python3 -m http.server 8766      # mở http://localhost:8766
node tests/data.test.js           # 65 kiểm thử dữ liệu
node tests/sauce.test.js          # sốt chấm SC01–SC03
node tests/sauce.e2e.test.js      # sốt chấm chạy thật (cần Playwright)
node tests/smoke.test.js          # Xông thử 1 kg: tính, lịch, phiếu mẻ thử
node tests/smoke.e2e.test.js      # Xông thử chạy thật (cần Playwright)
node tests/alarm.e2e.test.js      # chuông báo từng mốc chạy thật (cần Playwright)
node tests/webpush.test.mjs       # mã hoá thông báo đẩy theo RFC 8291
node tests/e2e.test.js            # 100 kiểm thử chạy thật (cần Playwright)
```
Đưa nguyên thư mục lên Netlify / Vercel / GitHub Pages (HTTPS) để cài lên điện thoại.

## Lưu ý
- Dữ liệu nằm trên trình duyệt của **từng máy**. Nhiều người dùng nhiều máy thì chưa tự đồng bộ: dùng mục Công thức → Dữ liệu để sao chép/khôi phục, hoặc nâng cấp lên Supabase (đồng bộ realtime, gói miễn phí đủ dùng).
- Định lượng mẫu lấy từ Đặc tả v2.0 (công thức thử nghiệm). Giá bò, dê, cá, gà, rượu là giá giả định — sửa ở Công thức → Món bán.

## Khác với đặc tả (cần biết)
- "Mục tiêu thành phẩm" tính theo sơ chế × nướng (chưa có tỷ lệ hao đóng gói 98%), nên 0,75 kg thành phẩm ba chỉ cần ~1,039 kg thay vì ~1,060 kg.
- Tỷ lệ thu hồi của SM01–SM06 chưa có trong đặc tả: tạm dùng theo loại thịt cá tương ứng (heo 92%/72%, ba chỉ 95%/76%, bò–trâu 90%/70%, cá lóc 94%/79%, cá chẽm 94%/80%). Cân mẻ thử rồi sửa trong từng công thức.
- Bản gia đình không có phân quyền, giá vốn theo lô, hàng chờ QC và phiếu in (đã bỏ theo yêu cầu). Quy trình có 8 bước (thêm Cân gia vị và Chuẩn bị lò so với stepper 7 bước của đặc tả).
