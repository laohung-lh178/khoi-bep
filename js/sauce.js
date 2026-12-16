/* Bếp Khói Nhà — Sốt chấm "Ba Chấm Nhà" SC01–SC03.
   Nguồn dữ liệu duy nhất: khối JSON trong Bep_Khoi_Nha_3_Sot_Cham_Claude.md (dán nguyên văn vào SOURCE).
   Công thức là bản thử vị, chưa xác lập hạn sử dụng. Mỗi công thức có tổng đầu vào 100 g. */
(function (root) {
  'use strict';
  const SOURCE = {
    "version": 1,
    "base_g": 100,
    "recipes": [
      {
        "id": "SC01",
        "name": "Mật Rừng",
        "flavor": "Béo dịu, ngọt mật ong, cay nhẹ",
        "pairing": "Ba chỉ, heo đen, chân giò, gà, vịt",
        "ingredients_g": {
          "Mật ong rừng": 30,
          "Mù tạt Dijon": 22,
          "Mayonnaise": 20,
          "Dầu ô liu": 10,
          "Nước cốt chanh vàng": 8,
          "Giấm táo": 5,
          "Tỏi nghiền": 2,
          "Tiêu đen xay": 1,
          "Mắc khén": 0.5,
          "Muối biển": 0.5,
          "Vỏ chanh vàng bào": 1
        },
        "steps": [
          "Rang nhẹ mắc khén, để nguội rồi nghiền mịn.",
          "Trộn mật ong, Dijon và mayonnaise đến khi mịn.",
          "Khuấy thêm nước chanh, giấm táo và tỏi.",
          "Rót dầu ô liu thành dòng nhỏ, đánh liên tục để sốt quyện đều.",
          "Trộn tiêu, mắc khén, muối và vỏ chanh. Đậy kín, để ngăn mát 30 phút trước khi thử vị."
        ]
      },
      {
        "id": "SC02",
        "name": "Chấm Rừng",
        "flavor": "Chua mặn, cay tê, thơm sả và hạt dổi",
        "pairing": "Đùi dê, nạm bò, sườn, chân giò",
        "ingredients_g": {
          "Nước cốt chanh xanh": 23,
          "Nước mắm nhĩ": 18,
          "Đường thốt nốt": 18,
          "Nước lọc": 12,
          "Ớt sừng đỏ": 8,
          "Tỏi": 6,
          "Sả non": 5,
          "Hành tím": 3,
          "Mắc khén": 1.5,
          "Hạt dổi": 0.5,
          "Tiêu rừng": 1,
          "Muối biển": 1,
          "Lá chanh": 1,
          "Dầu ăn trung tính": 2
        },
        "steps": [
          "Rang mắc khén và nướng nhẹ hạt dổi riêng. Giã cùng tiêu rừng và muối.",
          "Nướng sơ hành tím, tỏi và ớt. Băm sả, bỏ gân lá chanh rồi thái chỉ.",
          "Hòa đường thốt nốt với phần nước lọc ấm trong công thức. Để nguội.",
          "Xay nhấp nước mắm, nước đường, tỏi, ớt, hành tím và sả để giữ độ thô.",
          "Khuấy thêm gia vị đã giã, dầu và nước chanh. Trộn lá chanh sau cùng, đậy kín và để ngăn mát 30 phút."
        ]
      },
      {
        "id": "SC03",
        "name": "Quýt Khói",
        "flavor": "Chua thanh, thơm vỏ quýt, hậu gừng ấm",
        "pairing": "Cá, vịt, gà, ba chỉ",
        "ingredients_g": {
          "Nước ép quýt": 38,
          "Nước ép cam vàng": 15,
          "Mật ong rừng": 15,
          "Giấm táo": 10,
          "Mù tạt Dijon": 5,
          "Dầu ô liu": 6,
          "Gừng tươi": 3,
          "Đường thốt nốt": 3,
          "Nước mắm nhĩ": 2,
          "Vỏ quýt bào": 1,
          "Tiêu trắng": 0.5,
          "Muối biển": 0.5,
          "Bột bắp": 1
        },
        "steps": [
          "Bào phần vỏ màu cam, tránh cùi trắng. Lọc nước ép và giữ riêng một ít nước ép lạnh để hòa bột bắp.",
          "Đun nhỏ lửa phần nước ép còn lại cùng gừng nghiền, đường và nước mắm khoảng 3–5 phút cho mẻ 100 g.",
          "Khuấy lại bột đã hòa, rót vào nồi và đảo đều đến khi bột chín, sốt sánh nhẹ.",
          "Tắt bếp, để nguội bớt. Khuấy mật ong, giấm, Dijon, muối và tiêu vào sốt.",
          "Đánh đều với dầu ô liu, thêm vỏ quýt. Cân ngay trong nồi đã trừ bì. Chỉ bù lượng nước bay hơi bằng nước đun sôi để nguội, rồi cân lại trước khi chia hũ."
        ]
      }
    ]
  };

  /** Nhập công thức theo mã: chạy lại nhiều lần không tạo trùng (mã sau ghi đè mã trước). */
  function importSauces(src, into) {
    const map = new Map((into || []).map(r => [r.id, r]));
    (src && src.recipes || []).forEach(r => {
      if (!r || !/^SC\d{2}$/.test(r.id)) return;
      const ings = Object.entries(r.ingredients_g || {}).map(([name, g]) => ({ name: String(name).trim(), g: Number(g) })).filter(x => x.name && isFinite(x.g) && x.g > 0);
      map.set(r.id, { id: r.id, name: r.name, flavor: r.flavor, pairing: r.pairing, base: Number(src.base_g) || 100, ingredients: ings, steps: (r.steps || []).slice(), evap: r.id === 'SC03' });
    });
    return [...map.values()].sort((a, b) => a.id.localeCompare(b.id));
  }
  let SAUCES = importSauces(SOURCE);
  const sauce = (id) => SAUCES.find(s => s.id === id) || null;

  /** Đọc số: nhận 0,75 và 0.75; chặn ô trống, chữ, số không hữu hạn. */
  function parseNum(input) {
    const s = String(input == null ? '' : input).trim().replace(/\s+/g, '');
    if (!s) return { ok: false, error: 'Chưa nhập số' };
    if (!/^[0-9.,]+$/.test(s)) return { ok: false, error: 'Chỉ nhập số dương, dùng dấu phẩy hoặc dấu chấm' };
    const c = (s.match(/,/g) || []).length, d = (s.match(/\./g) || []).length;
    if ((c && d) || c > 1 || d > 1) return { ok: false, error: 'Số chưa rõ: dùng 0,75 hoặc 0.75' };
    const v = Number(s.replace(',', '.'));
    if (!isFinite(v)) return { ok: false, error: 'Số không hợp lệ' };
    return { ok: true, value: v };
  }
  const pos = (input, what) => { const r = parseNum(input); if (!r.ok) return { ok: false, error: what + ': ' + r.error.toLowerCase() }; if (!(r.value > 0)) return { ok: false, error: what + ' phải lớn hơn 0' }; return r; };

  /** Khối lượng sốt mục tiêu (g).
   *  { mode:'mass', value:'0,75', unit:'kg' } hoặc { mode:'jar', jars:'10', jarG:'30' } */
  function targetG(inp) {
    if (!inp) return { ok: false, error: 'Chưa nhập' };
    if (inp.mode === 'jar') {
      const n = pos(inp.jars, 'Số hũ'); if (!n.ok) return n;
      if (!Number.isInteger(n.value)) return { ok: false, error: 'Số hũ phải là số nguyên (không nhập hũ lẻ)' };
      const g = pos(inp.jarG, 'Gam mỗi hũ'); if (!g.ok) return g;
      const t = n.value * g.value; if (!isFinite(t)) return { ok: false, error: 'Số quá lớn' };
      return { ok: true, g: t, jars: n.value, jarG: g.value };
    }
    const m = pos(inp.value, 'Khối lượng sốt'); if (!m.ok) return m;
    const t = inp.unit === 'kg' ? m.value * 1000 : m.value; if (!isFinite(t)) return { ok: false, error: 'Số quá lớn' };
    return { ok: true, g: t };
  }

  /** Phiếu cân: gam cần cân = gam gốc × gam sốt mục tiêu / 100. Giữ số gốc, không làm tròn. */
  function sheet(id, tg, scaleStep) {
    const s = sauce(id); if (!s) return null;
    const step = Number(scaleStep) > 0 ? Number(scaleStep) : 0;
    const rows = s.ingredients.map(x => { const need = x.g * tg / s.base; return { name: x.name, base: x.g, need, small: step > 0 && need < step }; });
    return { sauce: s, target: tg, rows, total: rows.reduce((a, r) => a + r.need, 0), small: rows.filter(r => r.small).length };
  }

  /** Danh sách mua chung: cộng theo tên nguyên liệu trùng khớp. items: [{ id, g }] */
  function buyList(items) {
    const m = new Map();
    items.forEach(({ id, g }) => { const sh = sheet(id, g); if (!sh) return; sh.rows.forEach(r => { const cur = m.get(r.name) || { name: r.name, need: 0, from: [] }; cur.need += r.need; cur.from.push(id); m.set(r.name, cur); }); });
    return [...m.values()];
  }

  /** Chia hũ từ khối lượng thực thu sau pha. */
  function jars(actualInput, jarInput) {
    const a = pos(actualInput, 'Khối lượng thực thu'); if (!a.ok) return a;
    const j = pos(jarInput, 'Gam mỗi hũ'); if (!j.ok) return j;
    const full = Math.floor(a.value / j.value + 1e-9);
    const rest = Math.max(0, Math.round((a.value - full * j.value) * 1e6) / 1e6);
    return { ok: true, actual: a.value, jarG: j.value, full, rest };
  }

  /** Bù nước bay hơi (chỉ SC03): cân trong nồi đã trừ bì, bù phần thiếu so với mục tiêu. */
  function evapFix(id, tg, potInput) {
    const s = sauce(id); if (!s || !s.evap) return { ok: false, error: 'Chỉ SC03 có bước bù nước bay hơi' };
    const p = pos(potInput, 'Khối lượng trong nồi'); if (!p.ok) return p;
    const lost = Math.round((tg - p.value) * 1e6) / 1e6;
    return { ok: true, pot: p.value, add: lost > 0 ? lost : 0, over: lost < 0 ? -lost : 0 };
  }

  const Sauce = { SOURCE, get SAUCES() { return SAUCES; }, importSauces, reload: () => { SAUCES = importSauces(SOURCE, SAUCES); return SAUCES; }, sauce, parseNum, targetG, sheet, buyList, jars, evapFix, JAR_PRESETS: [15, 30, 40, 50, 100], SCALE_STEPS: [0.01, 0.1, 1] };
  root.Sauce = Sauce;
  if (typeof module !== 'undefined' && module.exports) module.exports = Sauce;
})(typeof window !== 'undefined' ? window : globalThis);
