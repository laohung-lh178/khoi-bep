// Kiểm thử mã hoá Web Push theo véc-tơ RFC 8291 phụ lục A và vòng mã hoá/giải mã. Chạy: node tests/webpush.test.mjs
import { encrypt, decrypt, b64u, ub64u, importEcdhPrivate, makeVapid, vapidHeader } from '../supabase/functions/kb-alarm/webpush.js';
const R = []; let f = 0; const ok = (n, c, i = '') => { if (!c) f++; R.push((c ? 'PASS ' : 'FAIL ') + n + (i ? ' — ' + i : '')); };
const V = {
  text: 'When I grow up, I want to be a watermelon',
  asPriv: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', asPub: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  uaPriv: 'q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94', uaPub: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg', salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  body: 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN'
};
const out = await encrypt(new TextEncoder().encode(V.text), ub64u(V.uaPub), ub64u(V.auth), { asPrivate: ub64u(V.asPriv), asPublic: ub64u(V.asPub), salt: ub64u(V.salt) });
ok('Mã hoá khớp véc-tơ RFC 8291', b64u(out) === V.body, b64u(out).slice(0, 40));
const uaKey = await importEcdhPrivate(ub64u(V.uaPriv), ub64u(V.uaPub));
ok('Giải mã véc-tơ RFC ra đúng chữ', new TextDecoder().decode(await decrypt(ub64u(V.body), uaKey, ub64u(V.uaPub), ub64u(V.auth))) === V.text);
const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']); const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)); const auth = crypto.getRandomValues(new Uint8Array(16));
const msg = JSON.stringify({ title: 'MT001 · Thêm hương', body: 'Đã ướp nền 20 giờ', url: '#/trial/x' });
const enc2 = await encrypt(new TextEncoder().encode(msg), pub, auth);
ok('Vòng mã hoá/giải mã tiếng Việt với khoá ngẫu nhiên', new TextDecoder().decode(await decrypt(enc2, kp.privateKey, pub, auth)) === msg);
ok('Thân gói < 4096 byte', enc2.length < 4096, String(enc2.length));
const v = await makeVapid(); const hdr = await vapidHeader('https://fcm.googleapis.com/fcm/send/abc', v, 'https://bep-khoi-nha.vercel.app');
const [, t, k] = hdr.match(/^vapid t=([^,]+), k=(.+)$/) || []; const [h, p, s] = (t || '').split('.');
const claims = JSON.parse(new TextDecoder().decode(ub64u(p)));
ok('VAPID: aud là gốc của endpoint, hạn ≤ 24 giờ', claims.aud === 'https://fcm.googleapis.com' && claims.exp - Date.now() / 1000 <= 86400 && claims.exp > Date.now() / 1000);
const pk = await crypto.subtle.importKey('raw', ub64u(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
ok('VAPID: chữ ký ES256 kiểm được bằng khoá công khai', await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pk, ub64u(s), new TextEncoder().encode(h + '.' + p)));
ok('VAPID: khoá công khai 65 byte', ub64u(v.publicKey).length === 65);
console.log(R.join('\n')); console.log(`\n${R.length - f}/${R.length} đạt`); process.exit(f ? 1 : 0);
