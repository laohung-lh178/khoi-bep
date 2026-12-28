-- v5.4.0 (28/12/2026): chuông báo từng mốc phiếu Xông thử, gửi Web Push khi app đã tắt.
-- Bảng nằm trong schema khoibep (không mở qua API). Chỉ gọi được qua các hàm dưới đây.
create table if not exists khoibep.push_subs (
  endpoint text primary key, p256dh text not null, auth text not null, role text not null,
  device text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), last_ok timestamptz, fails int not null default 0
);
create table if not exists khoibep.alarms (
  id text primary key, trial_id text not null, at timestamptz not null, title text not null, body text not null default '', url text not null default '',
  pre boolean not null default false, sent int not null default 0, last_sent timestamptz, updated_at timestamptz not null default now()
);
create index if not exists alarms_trial on khoibep.alarms (trial_id);
create index if not exists alarms_at on khoibep.alarms (at);
create table if not exists khoibep.vapid (id int primary key default 1 check (id = 1), public_key text not null, private_jwk jsonb not null, created_at timestamptz not null default now());
alter table khoibep.push_subs enable row level security;
alter table khoibep.alarms enable row level security;
alter table khoibep.vapid enable row level security;

-- Khoá công khai VAPID (công khai theo chuẩn Web Push)
create or replace function public.kb_vapid() returns text language sql security definer set search_path = '' as $$ select public_key from khoibep.vapid where id = 1 $$;

create or replace function public.kb_push_sub(p_pin text, p_sub jsonb, p_device text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r text; e text := p_sub->>'endpoint';
begin
  r := khoibep.role_of(p_pin);
  if r is null then raise exception 'Mã PIN không đúng.' using errcode = '28000'; end if;
  if e is null or e !~ '^https://' or length(e) > 1000 or coalesce(p_sub#>>'{keys,p256dh}', '') = '' or coalesce(p_sub#>>'{keys,auth}', '') = '' then raise exception 'Đăng ký thông báo không hợp lệ.'; end if;
  insert into khoibep.push_subs (endpoint, p256dh, auth, role, device) values (e, left(p_sub#>>'{keys,p256dh}', 200), left(p_sub#>>'{keys,auth}', 100), r, left(p_device, 80))
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, role = excluded.role, device = excluded.device, updated_at = now(), fails = 0;
  return jsonb_build_object('ok', true, 'devices', (select count(*) from khoibep.push_subs));
end $$;

create or replace function public.kb_push_unsub(p_pin text, p_endpoint text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if khoibep.role_of(p_pin) is null then raise exception 'Mã PIN không đúng.' using errcode = '28000'; end if;
  delete from khoibep.push_subs where endpoint = p_endpoint; return found;
end $$;

-- Thay toàn bộ mốc của một phiếu. Mốc cũ không còn trong danh sách (đã nhận, đã làm xong bước) bị xoá.
create or replace function public.kb_alarms_set(p_pin text, p_trial text, p_items jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if khoibep.role_of(p_pin) is null then raise exception 'Mã PIN không đúng.' using errcode = '28000'; end if;
  if p_trial is null or length(p_trial) > 64 or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 40 then raise exception 'Dữ liệu chuông không hợp lệ.'; end if;
  delete from khoibep.alarms a where a.trial_id = p_trial and not exists (select 1 from jsonb_array_elements(p_items) x where x->>'id' = a.id);
  insert into khoibep.alarms (id, trial_id, at, title, body, url, pre)
  select left(x->>'id', 160), p_trial, (x->>'at')::timestamptz, left(coalesce(x->>'title', ''), 120), left(coalesce(x->>'body', ''), 300), left(coalesce(x->>'url', ''), 200), coalesce((x->>'pre')::boolean, false)
  from jsonb_array_elements(p_items) x where x->>'id' like p_trial || ':%'
  on conflict (id) do update set at = excluded.at, title = excluded.title, body = excluded.body, url = excluded.url, pre = excluded.pre, updated_at = now(),
    sent = case when khoibep.alarms.at <> excluded.at then 0 else khoibep.alarms.sent end
  where khoibep.alarms.trial_id = p_trial;
  get diagnostics n = row_count; return n;
end $$;

-- Hàng đợi gửi: mốc chính lặp mỗi 2 phút, tối đa 8 lần, trong 40 phút sau giờ hẹn. Báo trước gửi 1 lần.
create or replace function khoibep.alarm_due_exists() returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from khoibep.alarms a where a.at <= now() and a.at > now() - interval '40 minutes'
    and ((a.pre and a.sent = 0) or (not a.pre and a.sent < 8 and (a.last_sent is null or a.last_sent <= now() - interval '110 seconds'))))
$$;
create or replace function public.kb_srv_claim() returns jsonb language plpgsql security definer set search_path = '' as $$
declare a jsonb; s jsonb; v jsonb;
begin
  delete from khoibep.alarms where at < now() - interval '2 days';
  with c as (
    update khoibep.alarms a set sent = a.sent + 1, last_sent = now()
    where a.at <= now() and a.at > now() - interval '40 minutes'
      and ((a.pre and a.sent = 0) or (not a.pre and a.sent < 8 and (a.last_sent is null or a.last_sent <= now() - interval '110 seconds')))
    returning a.id, a.title, a.body, a.url, a.pre, a.sent, a.at)
  select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) into a from c;
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)), '[]'::jsonb) into s from khoibep.push_subs;
  select jsonb_build_object('publicKey', public_key, 'privateJwk', private_jwk) into v from khoibep.vapid where id = 1;
  return jsonb_build_object('alarms', a, 'subs', s, 'vapid', v);
end $$;
create or replace function public.kb_srv_vapid_set(p_pub text, p_jwk jsonb) returns boolean language sql security definer set search_path = '' as $$
  insert into khoibep.vapid (id, public_key, private_jwk) values (1, p_pub, p_jwk) on conflict (id) do nothing; select true
$$;
create or replace function public.kb_srv_result(p_ok text[], p_gone text[], p_fail text[]) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from khoibep.push_subs where endpoint = any (coalesce(p_gone, '{}'));
  update khoibep.push_subs set last_ok = now(), fails = 0 where endpoint = any (coalesce(p_ok, '{}'));
  update khoibep.push_subs set fails = fails + 1 where endpoint = any (coalesce(p_fail, '{}'));
  delete from khoibep.push_subs where fails >= 50;
  return true;
end $$;
revoke all on function public.kb_srv_claim() from public, anon, authenticated;
revoke all on function public.kb_srv_vapid_set(text, jsonb) from public, anon, authenticated;
revoke all on function public.kb_srv_result(text[], text[], text[]) from public, anon, authenticated;
grant execute on function public.kb_srv_claim() to service_role;
grant execute on function public.kb_srv_vapid_set(text, jsonb) to service_role;
grant execute on function public.kb_srv_result(text[], text[], text[]) to service_role;
grant execute on function public.kb_vapid(), public.kb_push_sub(text, jsonb, text), public.kb_push_unsub(text, text), public.kb_alarms_set(text, text, jsonb) to anon, authenticated;

-- Lịch chạy (cần pg_cron, pg_net): mỗi phút, chỉ gọi hàm khi có mốc tới hạn
-- create extension if not exists pg_cron; create extension if not exists pg_net with schema extensions;
-- select cron.schedule('kb-alarm', '* * * * *', $$ select net.http_post(url := 'https://wcpqfcqceewybftiedcb.supabase.co/functions/v1/kb-alarm', headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 20000) where khoibep.alarm_due_exists() $$);
