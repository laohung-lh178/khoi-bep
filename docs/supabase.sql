-- Đã chạy trên Supabase project wcpqfcqceewybftiedcb (migration khoibep_sync_v1).
-- Bảng ở schema riêng khoibep (không mở qua API). App chỉ gọi public.kb_login, kb_pull, kb_push — đều đòi mã PIN đúng.
-- Đổi mã PIN: update khoibep.pins set pin_hash = extensions.crypt('MÃ MỚI', extensions.gen_salt('bf', 8)) where role = 'admin';
--   (và sửa băm trong js/auth.js cho khớp, xem hàm h()).
-- Xem dữ liệu: select kind, count(*) from khoibep.items where not deleted group by kind;

-- v5.3.0 (28/12/2026): cho phép loại 'trials' (phiếu Xông thử 1 kg)
alter table khoibep.items drop constraint if exists items_kind_check;
alter table khoibep.items add constraint items_kind_check check (kind = any (array['orders','batches','customers','recipes','products','ingredients','meta','trials']));
