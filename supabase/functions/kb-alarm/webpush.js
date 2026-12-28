/* Web Push thuần WebCrypto (RFC 8291 mã hoá aes128gcm, RFC 8292 VAPID). Chạy được trên Deno (Supabase Edge) và Node 20+. */
const te = new TextEncoder();
const C = globalThis.crypto;
export const b64u = (buf) => { const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const ub64u = (str) => { const s = String(str).replace(/-/g, '+').replace(/_/g, '/'); const p = s + '='.repeat((4 - s.length % 4) % 4); const bin = atob(p); const o = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i); return o; };
const cat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0); const o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt, ikm, info, len) {
  const k = await C.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await C.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
/** Khoá ECDH từ khoá riêng thô (d) và khoá công khai 65 byte. */
export async function importEcdhPrivate(d, pub) {
  const jwk = { kty: 'EC', crv: 'P-256', d: b64u(d), x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true };
  return C.subtle.importKey('jwk', jwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
}
/** Mã hoá nội dung cho một đăng ký (uaPublic 65 byte, auth 16 byte). test: { asPrivate, asPublic, salt } cố định để so véc-tơ RFC. */
export async function encrypt(payload, uaPublic, authSecret, test) {
  let asPriv, asPub;
  if (test) { asPriv = await importEcdhPrivate(test.asPrivate, test.asPublic); asPub = test.asPublic; }
  else { const kp = await C.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']); asPriv = kp.privateKey; asPub = new Uint8Array(await C.subtle.exportKey('raw', kp.publicKey)); }
  const salt = test ? test.salt : C.getRandomValues(new Uint8Array(16));
  const uaKey = await C.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await C.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asPriv, 256));
  const ikm = await hkdf(authSecret, secret, cat(te.encode('WebPush: info\0'), uaPublic, asPub), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const key = await C.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(payload, new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
/** Giải mã phía trình duyệt (dùng để kiểm thử vòng). */
export async function decrypt(body, uaPriv, uaPublic, authSecret) {
  const salt = body.slice(0, 16); const idlen = body[20]; const asPub = body.slice(21, 21 + idlen); const ct = body.slice(21 + idlen);
  const asKey = await C.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await C.subtle.deriveBits({ name: 'ECDH', public: asKey }, uaPriv, 256));
  const ikm = await hkdf(authSecret, secret, cat(te.encode('WebPush: info\0'), uaPublic, asPub), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const key = await C.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const pt = new Uint8Array(await C.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, key, ct));
  let end = pt.length - 1; while (end >= 0 && pt[end] === 0) end--; if (pt[end] !== 2) throw new Error('padding'); return pt.slice(0, end);
}
/** Cặp khoá VAPID mới: { publicKey (b64u 65 byte), privateJwk } */
export async function makeVapid() {
  const kp = await C.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { publicKey: b64u(await C.subtle.exportKey('raw', kp.publicKey)), privateJwk: await C.subtle.exportKey('jwk', kp.privateKey) };
}
export async function vapidHeader(endpoint, vapid, subject, now = Date.now()) {
  const aud = new URL(endpoint).origin;
  const h = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const p = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })));
  const key = await C.subtle.importKey('jwk', vapid.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await C.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(h + '.' + p)));
  return 'vapid t=' + h + '.' + p + '.' + b64u(sig) + ', k=' + vapid.publicKey;
}
/** Gửi một thông báo. Trả { status, gone } — gone = đăng ký đã hết hạn (404/410). */
export async function send(sub, data, vapid, subject, opts = {}) {
  const body = await encrypt(te.encode(JSON.stringify(data)), ub64u(sub.p256dh), ub64u(sub.auth));
  const headers = { Authorization: await vapidHeader(sub.endpoint, vapid, subject), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(opts.ttl || 900), Urgency: 'high' };
  const res = await fetch(sub.endpoint, { method: 'POST', headers, body });
  return { status: res.status, ok: res.ok, gone: res.status === 404 || res.status === 410, text: res.ok ? '' : (await res.text()).slice(0, 200) };
}
