// Bếp Khói Nhà — gửi chuông báo phiếu Xông thử qua Web Push. pg_cron gọi mỗi phút khi có mốc tới hạn.
// Không cần JWT: hàm chỉ gửi những mốc đã tới giờ, mỗi mốc tối đa 8 lần, cách nhau ≥ 110 giây.
import { makeVapid, send } from './webpush.js';
const URL_ = Deno.env.get('SUPABASE_URL')!;
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const SUBJECT = 'https://bep-khoi-nha.vercel.app';
async function rpc(fn: string, body: unknown = {}) {
  const r = await fetch(URL_ + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const t = await r.text(); if (!r.ok) throw new Error(fn + ' ' + r.status + ' ' + t.slice(0, 200)); return t ? JSON.parse(t) : null;
}
Deno.serve(async () => {
  try {
    let q = await rpc('kb_srv_claim');
    if (!q.vapid) { const v = await makeVapid(); await rpc('kb_srv_vapid_set', { p_pub: v.publicKey, p_jwk: v.privateJwk }); q = { ...q, vapid: (await rpc('kb_srv_claim')).vapid }; }
    const ok: string[] = [], gone: string[] = [], fail: string[] = []; let sent = 0;
    for (const a of q.alarms || []) {
      const data = { id: a.id, title: a.title, body: a.body + (a.sent > 1 ? ' (nhắc lần ' + a.sent + ')' : ''), url: a.url, pre: a.pre, tag: String(a.id).replace(/:pre$/, ''), at: a.at };
      await Promise.all((q.subs || []).map(async (s: { endpoint: string }) => {
        try { const r = await send(s, data, q.vapid, SUBJECT, { ttl: a.pre ? 600 : 900 }); if (r.ok) { ok.push(s.endpoint); sent++; } else if (r.gone) gone.push(s.endpoint); else fail.push(s.endpoint); }
        catch (_e) { fail.push(s.endpoint); }
      }));
    }
    if (ok.length || gone.length || fail.length) await rpc('kb_srv_result', { p_ok: [...new Set(ok)], p_gone: [...new Set(gone)], p_fail: [...new Set(fail)] });
    return new Response(JSON.stringify({ alarms: (q.alarms || []).length, subs: (q.subs || []).length, sent, gone: gone.length, fail: fail.length, vapid: !!q.vapid }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e && (e as Error).message || e) }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
