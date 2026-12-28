/* Khói Bếp — đồng bộ nhiều máy qua Supabase.
   Mỗi đơn, mẻ, khách, vị, nguyên liệu… là một dòng riêng trên máy chủ. Máy chỉ gửi những dòng vừa đổi,
   và mỗi 20 giây (hoặc khi mở lại app) lấy về những dòng máy khác vừa đổi. Mất mạng vẫn dùng bình thường:
   dữ liệu lưu trên máy, có mạng lại thì tự gửi. Hai máy cùng sửa một đơn: bản gửi sau cùng được giữ. */
(function () {
  'use strict';
  const CFG = window.KB_CONFIG || {};
  const KINDS = ['orders', 'batches', 'customers', 'recipes', 'products', 'ingredients', 'trials'];
  const META = ['settings', 'seq', 'flags'];
  const SKEY = 'khoibep-sync-v1';
  const PKEY = 'khoibep-pin';
  const POLL = 20000; const PUSH_DELAY = 700; const OVERLAP = 5000; const CHUNK = 400;
  const ls = () => { try { return window.localStorage; } catch (e) { return null; } };
  const enabled = !!(CFG.url && CFG.key);

  let meta = (() => { try { return JSON.parse(ls().getItem(SKEY) || 'null') || {}; } catch (e) { return {}; } })();
  meta.base = meta.base || {}; meta.device = meta.device || ('may-' + Math.random().toString(36).slice(2, 7));
  const saveMeta = () => { try { ls().setItem(SKEY, JSON.stringify(meta)); } catch (e) { /* đầy bộ nhớ */ } };

  const S = { status: enabled ? 'idle' : 'off', at: meta.lastOk || null, error: '', busy: false };
  const listeners = [];
  function setStatus(st, error = '') { S.status = st; S.error = error; if (st === 'ok') { S.at = new Date().toISOString(); meta.lastOk = S.at; saveMeta(); } listeners.forEach(f => { try { f(S); } catch (e) { /* bỏ qua */ } }); }

  const pin = () => { try { return ls().getItem(PKEY) || ''; } catch (e) { return ''; } };
  async function rpc(fn, body) {
    const res = await fetch(CFG.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.key, Authorization: 'Bearer ' + (CFG.jwt || CFG.key) }, body: JSON.stringify(body), cache: 'no-store' });
    const txt = await res.text(); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
    if (!res.ok) { const e = new Error((data && (data.message || data.hint)) || ('Lỗi máy chủ ' + res.status)); e.status = res.status; e.auth = res.status === 401 || (data && data.code === '28000'); throw e; }
    return data;
  }

  /** Ảnh chụp dữ liệu thành các dòng "loại|id" → JSON. */
  function snapshot(st) {
    const m = {};
    KINDS.forEach(k => (st[k] || []).forEach(x => { if (x && x.id) m[k + '|' + x.id] = JSON.stringify(x); }));
    m['meta|settings'] = JSON.stringify(st.settings || {});
    m['meta|seq'] = JSON.stringify(st.seq || {});
    m['meta|flags'] = JSON.stringify({ demo: st.demo !== false });
    return m;
  }
  function applyItem(st, it) {
    const key = it.kind + '|' + it.id;
    if (it.kind === 'meta') {
      if (it.deleted || !it.data) return;
      if (it.id === 'settings') st.settings = it.data;
      else if (it.id === 'seq') { const cur = st.seq || {}; const out = { ...it.data }; Object.keys(cur).forEach(k => { out[k] = Math.max(cur[k] || 0, out[k] || 0); }); st.seq = out; }
      else if (it.id === 'flags') st.demo = it.data.demo !== false;
      return key;
    }
    if (!KINDS.includes(it.kind)) return null;
    const arr = st[it.kind] = st[it.kind] || [];
    const i = arr.findIndex(x => x.id === it.id);
    if (it.deleted) { if (i >= 0) arr.splice(i, 1); }
    else if (i >= 0) arr[i] = it.data; else if (it.kind === 'orders') arr.unshift(it.data); else arr.push(it.data);
    return key;
  }

  async function pull() {
    const since = meta.since ? new Date(new Date(meta.since).getTime() - OVERLAP).toISOString() : null;
    const r = await rpc('kb_pull', { p_pin: pin(), p_since: since });
    const st = Data.state; const cur = snapshot(st);
    const first = !meta.since;
    let changed = 0; let seqChanged = false;
    let keep = [];
    if (first && r.items.length) {
      // Máy mới vào: lấy toàn bộ dữ liệu chung, bỏ dữ liệu mẫu trên máy — nhưng giữ những gì người dùng đã nhập trên máy này trước lần đồng bộ đầu.
      const seed = new Set(meta.seedKeys || []);
      KINDS.forEach(k => { (st[k] || []).forEach(x => { if (!seed.has(k + '|' + x.id)) keep.push([k, x]); }); st[k] = []; });
      meta.base = {};
    }
    r.items.sort((a, b) => (a.at < b.at ? -1 : 1)).forEach(it => {
      const key = it.kind + '|' + it.id;
      if (key === 'meta|seq') { // số thứ tự mã đơn/mẻ: lấy lớn nhất của hai bên, không cần vẽ lại màn hình
        if (it.deleted || !it.data) return;
        const before = JSON.stringify(st.seq || {}); applyItem(st, it); const incomingSeq = JSON.stringify(it.data);
        if (JSON.stringify(st.seq) !== before) seqChanged = true;
        if (JSON.stringify(st.seq) === incomingSeq) meta.base[key] = incomingSeq;
        return;
      }
      const local = first && r.items.length ? undefined : cur[key];
      const dirty = local !== undefined && local !== meta.base[key];
      const incoming = it.deleted ? undefined : JSON.stringify(it.data);
      if (dirty) { if (local === incoming) meta.base[key] = incoming; return; } // máy này đang sửa → giữ, sẽ gửi lên
      if (local === incoming && !(first && r.items.length)) { if (incoming === undefined) delete meta.base[key]; else meta.base[key] = incoming; return; }
      applyItem(st, it); changed++;
      if (it.deleted) delete meta.base[key]; else meta.base[key] = incoming;
    });
    keep.forEach(([k, x]) => { if (!st[k].some(y => y.id === x.id)) { if (k === 'orders') st[k].unshift(x); else st[k].push(x); changed++; } });
    meta.since = r.now; delete meta.seedKeys; saveMeta();
    if (changed) { Data.migrate(); Data.save(); if (window.App && !App.dirty && Data.role) App.refresh(); } else if (seqChanged) Data.save();
    return { changed, empty: first && !r.items.length };
  }

  async function push() {
    const cur = snapshot(Data.state);
    const items = [];
    Object.keys(cur).forEach(k => { if (cur[k] !== meta.base[k]) { const [kind, ...rest] = k.split('|'); items.push({ kind, id: rest.join('|'), data: JSON.parse(cur[k]), _k: k, _v: cur[k] }); } });
    Object.keys(meta.base).forEach(k => { if (!(k in cur) && !k.startsWith('meta|')) { const [kind, ...rest] = k.split('|'); items.push({ kind, id: rest.join('|'), deleted: true, _k: k }); } });
    if (Data.role === 'staff') { const i = items.findIndex(x => x._k === 'meta|settings'); if (i >= 0) items.splice(i, 1); }
    for (let i = 0; i < items.length; i += CHUNK) {
      const part = items.slice(i, i + CHUNK);
      await rpc('kb_push', { p_pin: pin(), p_items: part.map(({ _k, _v, ...x }) => x), p_device: meta.device + ':' + (Data.role || '') });
      part.forEach(x => { if (x.deleted) delete meta.base[x._k]; else meta.base[x._k] = x._v; });
      saveMeta();
    }
    return items.length;
  }

  let running = null; let again = false;
  async function syncNow() {
    if (!enabled || !Data.role || !pin()) return;
    if (running) { again = true; return running; }
    // Ghi nhận dữ liệu mẫu của máy trước lần đồng bộ đầu, để lần đầu chỉ bỏ dữ liệu mẫu, giữ những gì người dùng đã nhập.
    if (!meta.since && !meta.seedKeys) { meta.seedKeys = Data.state.demo !== false ? Object.keys(snapshot(Data.state)).filter(k => !k.startsWith('meta|')) : []; saveMeta(); }
    running = (async () => {
      setStatus('syncing');
      try {
        const r = await pull();
        await push();
        setStatus('ok');
        return r;
      } catch (e) {
        if (e.auth) setStatus('auth', e.message);
        else setStatus(navigator.onLine === false ? 'offline' : 'error', e.message);
      } finally { running = null; if (again) { again = false; setTimeout(syncNow, 50); } }
    })();
    return running;
  }
  let tPush = null;
  function schedule() { if (!enabled || !Data.role) return; clearTimeout(tPush); tPush = setTimeout(syncNow, PUSH_DELAY); setStatus(S.status === 'off' ? 'off' : 'pending'); }

  const Sync = window.Sync = {
    enabled, state: S, syncNow, onStatus: (f) => listeners.push(f), rpc, pin,
    setPin(p) { try { ls().setItem(PKEY, p); } catch (e) { /* bỏ qua */ } },
    clearPin() { try { ls().removeItem(PKEY); } catch (e) { /* bỏ qua */ } },
    /** Kiểm mã trên máy chủ (khi có mạng). Trả 'admin' | 'staff' | null; lỗi mạng trả undefined. */
    async checkPin(p) { if (!enabled) return undefined; try { return await rpc('kb_login', { p_pin: p }); } catch (e) { return e.auth ? null : undefined; } },
    label() {
      if (!enabled) return 'Chỉ lưu trên máy này';
      const t = S.at ? new Date(S.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }) : '';
      return { off: 'Chỉ lưu trên máy này', idle: 'Đang kết nối…', syncing: 'Đang đồng bộ…', pending: 'Đang lưu…', ok: 'Đã đồng bộ ' + t, offline: 'Mất mạng · lưu tạm trên máy', error: 'Chưa gửi được · thử lại sau', auth: 'Mã PIN trên máy chủ không khớp' }[S.status] || '';
    },
    tone() { return { ok: 'ok', syncing: 'info', pending: 'info', idle: 'info', offline: 'warn', error: 'warn', auth: 'bad', off: 'muted' }[S.status] || 'muted'; },
    _snapshot: snapshot, _meta: () => meta
  };
  if (!enabled) return;
  // Ghi nhận dữ liệu mẫu ban đầu của máy (chưa đồng bộ lần nào) để lần đồng bộ đầu chỉ bỏ dữ liệu mẫu.
  Data.onChange(schedule);
  Sync.onStatus(() => document.querySelectorAll('[data-sync]').forEach(el => { el.className = 'syncpill t-' + Sync.tone(); el.textContent = Sync.label(); el.title = S.error || ''; }));
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, POLL);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  window.addEventListener('online', syncNow);
})();
