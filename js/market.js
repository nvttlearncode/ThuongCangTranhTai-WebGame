// Sinh toàn bộ thị trường của một trận: danh sách hàng mỗi tàu, giá, tin đồn và tin tức.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(r) {
  let u = 0;
  while (!u) u = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}
function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
function shuffle(r, arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

function generateMatch(seed, nShips) {
  const r = mulberry32(seed);
  const G = GOODS.length;
  const mult = Array.from({ length: nShips }, () => Array(G).fill(1));

  // Dao động giá bình thường: bước ngẫu nhiên có hồi quy về giá gốc
  for (let g = 0; g < G; g++) {
    let x = gauss(r) * 0.2;
    for (let i = 0; i < nShips; i++) {
      x = 0.55 * x + gauss(r) * 0.22;
      mult[i][g] = Math.exp(x);
    }
  }

  const listed = Array.from({ length: nShips }, () => new Set());
  const hot = Array(nShips).fill(null);           // tin đồn (gợi ý cho tàu sau)
  const daily = Array.from({ length: nShips }, () => []); // tin tức của chính tàu này
  const busy = Array.from({ length: nShips }, () => new Set()); // hàng đã có sự kiện ở tàu i
  let lastGoods = [];

  for (let a = 0; a < nShips - 1; a++) {
    if (r() > 0.62) continue;
    const e = (r() < 0.25 && a + 2 < nShips) ? a + 2 : a + 1;
    const choices = GOODS.map((_, i) => i).filter(g => !lastGoods.includes(g) && !busy[e].has(g) && !busy[a].has(g));
    if (!choices.length) continue;
    const g = pick(r, choices);
    const up = r() < 0.6;
    const truth = r() < 0.78;
    const t = NEWS[GOODS[g].id];
    hot[a] = { g, up, e, truth, text: up ? t[0] : t[2] };
    if (truth) {
      const f = up ? 2.5 + r() * 6.5 : 0.12 + r() * 0.3;
      mult[e][g] *= f;
      if (e + 1 < nShips) mult[e + 1][g] *= Math.pow(f, 0.35);
      daily[e].push({ g, up, text: up ? t[1] : t[3] });
    } else {
      daily[e].push({ g, up: null, text: `Tin đồn về ${GOODS[g].name} hóa ra là thất thiệt, giá vẫn bình thường.` });
    }
    listed[a].add(g); listed[e].add(g);
    busy[e].add(g); busy[a].add(g);
    lastGoods = [g, ...lastGoods].slice(0, 2);
  }

  // Sự kiện bất ngờ (không có tin đồn báo trước)
  for (let i = 1; i < nShips; i++) {
    if (r() > 0.18 || daily[i].length) continue;
    const g = Math.floor(r() * G);
    if (busy[i].has(g)) continue;
    const up = r() < 0.5;
    const t = NEWS[GOODS[g].id];
    mult[i][g] *= up ? 2 + r() * 3 : 0.2 + r() * 0.3;
    daily[i].push({ g, up, text: up ? t[1] : t[3] });
    listed[i].add(g); busy[i].add(g);
  }

  // Bổ sung hàng cho đủ 4–7 món mỗi tàu
  for (let i = 0; i < nShips; i++) {
    const want = 4 + Math.floor(r() * 4);
    const pool = shuffle(r, GOODS.map((_, k) => k));
    for (const g of pool) { if (listed[i].size >= want) break; listed[i].add(g); }
  }

  const prices = mult.map(row => row.map((m, g) => Math.max(1, Math.round(GOODS[g].base * m))));
  const ships = [];
  const shipNames = shuffle(r, SHIP_NAMES.slice());
  for (let i = 0; i < nShips; i++) {
    ships.push({
      name: shipNames[i % shipNames.length],
      color: SHIP_COLORS[Math.floor(r() * SHIP_COLORS.length)],
      goods: [...listed[i]].sort((x, y) => x - y),
      prices: prices[i],
      hot: hot[i],
      daily: daily[i].length ? daily[i] : [{ g: null, up: null, text: pick(r, CALM_NEWS) }],
    });
  }
  return ships;
}
