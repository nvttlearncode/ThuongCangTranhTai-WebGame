// Vẽ cảnh bến cảng phong cách pixel bằng canvas (độ phân giải thấp rồi phóng to).
// Lớp tĩnh (thị trấn, đảo, cầu tàu) vẽ sẵn theo từng cấp cảng; ngày/đêm/thời tiết dùng lớp phủ + hiệu ứng động.
const Scene = (() => {
  const OUT = '#2b1a0e';
  const GOLD = '#f5c242', GOLD_D = '#c98f12', GOLD_L = '#fff1a6';
  const KEYS = [
    { t: 0.00, top: '#6fbff0', bot: '#d6f1ff', sea: '#2a8cc8', far: '#7fb0cf', dark: 0, warm: 0 },
    { t: 0.50, top: '#4fa9ea', bot: '#c6ebff', sea: '#2380bd', far: '#6c9fc2', dark: 0, warm: 0 },
    { t: 0.72, top: '#e9805a', bot: '#ffd59a', sea: '#3c6d9a', far: '#a77b92', dark: 0.12, warm: 0.16 },
    { t: 0.86, top: '#4a3a78', bot: '#e57d68', sea: '#2a3f6e', far: '#4e416c', dark: 0.45, warm: 0.1 },
    { t: 1.00, top: '#0f1533', bot: '#2a3468', sea: '#122144', far: '#1d2850', dark: 0.72, warm: 0 },
  ];
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixRGB = (a, b, k) => { const x = hex(a), y = hex(b); return x.map((v, i) => Math.round(v + (y[i] - v) * k)); };
  const toHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
  const mixH = (a, b, k) => toHex(mixRGB(a, b, k));
  function palette(tod, w) {
    tod = Math.max(0, Math.min(1, tod));
    let i = 0;
    while (i < KEYS.length - 2 && tod > KEYS[i + 1].t) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = (tod - a.t) / (b.t - a.t);
    const p = {};
    for (const key of ['top', 'bot', 'sea', 'far']) p[key] = mixH(a[key], b[key], k);
    p.dark = a.dark + (b.dark - a.dark) * k;
    p.warm = a.warm + (b.warm - a.warm) * k;
    // thời tiết: nắng làm trời/biển trong và xanh hơn, mưa làm xám tối
    const sunny = (w.sunny || 0) * (1 - p.dark), rain = w.rain || 0;
    if (sunny) {
      p.top = mixH(p.top, '#2f9cf0', sunny * 0.5); p.bot = mixH(p.bot, '#e6f8ff', sunny * 0.4);
      p.sea = mixH(p.sea, '#16a9c9', sunny * 0.55);
    }
    if (rain) {
      const grey = p.dark > 0.4 ? '#262c38' : '#6f7a88';
      p.top = mixH(p.top, grey, rain * 0.7); p.bot = mixH(p.bot, mixH(grey, '#ffffff', 0.25), rain * 0.65);
      p.sea = mixH(p.sea, p.dark > 0.4 ? '#1a2633' : '#3e5868', rain * 0.6); p.far = mixH(p.far, grey, rain * 0.5);
      p.warm *= 1 - rain;
    }
    return p;
  }
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

  // ---------- Bút vẽ pixel ----------
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const OB = (g, x, y, w, h, fill, out = OUT) => { R(g, out, x, y, w, h); R(g, fill, x + 1, y + 1, w - 2, h - 2); };
  function disc(g, cx, cy, r, c) {
    for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.6)); R(g, c, cx - w, cy + y, w * 2 + 1, 1); }
  }
  function dome(g, cx, by, r, c, out = OUT) { // nửa hình tròn trên
    for (let y = -r - 1; y <= 0; y++) { const w = Math.floor(Math.sqrt(Math.max(0, (r + 1) * (r + 1) - y * y))); R(g, out, cx - w, by + y, w * 2 + 1, 1); }
    for (let y = -r; y <= 0; y++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y))); R(g, c, cx - w, by + y, w * 2 + 1, 1); }
  }
  function cone(g, cx, by, h, c) { for (let k = 0; k < h; k++) R(g, k === 0 ? OUT : c, cx - k, by - h + k, k * 2 + 1, 1); R(g, OUT, cx - h, by, h * 2 + 1, 1); }
  function line(g, x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    g.fillStyle = c;
    for (let n = 0; n < 2000; n++) {
      g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function sag(g, x0, y0, x1, y1, depth, c) {
    const n = Math.max(1, Math.abs(x1 - x0));
    for (let i = 0; i <= n; i++) { const t = i / n; R(g, c, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * depth, 1, 1); }
  }
  const spriteCache = {};
  function sprite(key, rows, pal) {
    if (spriteCache[key]) return spriteCache[key];
    const c = document.createElement('canvas');
    c.width = rows[0].length; c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) R(g, pal[ch], x, y, 1, 1); }));
    return (spriteCache[key] = c);
  }

  // ---------- Nhân vật ----------
  const NPC_BODY = ['.ooooo.', 'ohhhhho', 'oHHHHHo', 'osesseo', 'ossssso', '.occco.', 'occCcco', 'occCcco', 'osCCCso', '.opppo.'];
  const NPC_LEGS = [['.opopo.', '.opopo.', '.obobo.', '.oo.oo.'], ['.opopo.', 'op..po.', 'ob..bo.', 'oo..oo.']];
  const NPC_STYLES = [
    { h: '#e2553f', H: '#9b2a1a', c: '#2d9cdb', C: '#1d6fa0', p: '#3b3b5a' },
    { h: '#f2c94c', H: '#b8901c', c: '#27ae60', C: '#1b7a43', p: '#5a3a24' },
    { h: '#3b2a1a', H: '#24180d', c: '#9b51e0', C: '#6c33a3', p: '#2b2b3b' },
    { h: '#f7f1e3', H: '#c9bfa6', c: '#eb5757', C: '#a83a3a', p: '#3b4a6a' },
    { h: '#2d9cdb', H: '#1d6fa0', c: '#f2994a', C: '#b86b2a', p: '#4a3a2a' },
    { h: '#6a2c8a', H: '#3f1a52', c: '#f5c242', C: '#c98f12', p: '#2b2b3b' }, // lính gác hoàng gia
  ];
  function npcSprite(style, frame) {
    const s = NPC_STYLES[style % NPC_STYLES.length];
    return sprite(`npc${style}_${frame}`, [...NPC_BODY, ...NPC_LEGS[frame]],
      { o: OUT, h: s.h, H: s.H, s: '#f5c9a0', e: '#1a1a1a', c: s.c, C: s.C, p: s.p, b: '#3a2414' });
  }
  function drawNpc(g, x, y, style, t, dir) {
    const frame = Math.floor(t * 5) % 2, img = npcSprite(style, frame);
    x = Math.round(x); y = Math.round(y);
    if (dir < 0) { g.save(); g.translate(x + 7, y); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore(); }
    else g.drawImage(img, x, y);
  }
  const BIRD = [['w.....w', '.w...w.', '..www..'], ['..www..', '.w...w.', 'w.....w']];
  const GULL_STAND = ['..ww...', '.wwwk..', 'wwwww..', '.ggww..', '..y.y..'];

  // ---------- Công trình ----------
  function house(g, x, base, w, h, wall, roof, lights) {
    OB(g, x, base - h, w, h, wall);
    R(g, 'rgba(0,0,0,.12)', x + w - 4, base - h + 1, 3, h - 2);
    const rh = Math.ceil(w / 2) + 1;
    for (let i = 0; i < rh; i++) {
      const rw = Math.round(4 + w * i / (rh - 1));
      const x0 = Math.round(x + w / 2 - rw / 2), y = base - h - rh + i;
      R(g, OUT, x0, y, rw, 1);
      if (i > 0 && i < rh - 1) R(g, i % 3 === 2 ? mixH(roof, '#000000', 0.18) : roof, x0 + 1, y, rw - 2, 1);
    }
    const nw = Math.max(1, Math.floor((w - 4) / 6));
    for (let k = 0; k < nw; k++) {
      const wx = x + 3 + k * 6, wy = base - h + 3;
      OB(g, wx, wy, 4, 4, '#8fd0f0'); R(g, OUT, wx + 2, wy, 1, 4);
      lights.push({ x: wx + 1, y: wy + 1, w: 2, h: 2 });
    }
    OB(g, x + Math.floor(w / 2) - 2, base - 6, 4, 6, '#7a4a25');
  }
  function tree(g, x, y, r) {
    R(g, OUT, x - 1, y, 3, r + 3); R(g, '#6b4220', x, y, 1, r + 3);
    disc(g, x, y - 1, r + 1, '#1f3d1d'); disc(g, x, y - 1, r, '#3f8a3a'); disc(g, x - 1, y - 2, Math.max(1, r - 2), '#5fae4a');
  }
  function palm(g, x, base, h) {
    for (let i = 0; i < h; i++) { const bx = x + Math.round(Math.sin(i / h * 1.4) * 5); R(g, OUT, bx - 1, base - i, 4, 1); R(g, i % 3 ? '#9a6a3a' : '#7a4a25', bx, base - i, 2, 1); }
    const tx = x + Math.round(Math.sin(1.4) * 5), ty = base - h;
    for (const [dx, dy] of [[-12, 4], [12, 5], [-9, -5], [10, -4], [0, -8], [-14, 9], [14, 10]]) {
      line(g, tx, ty, tx + dx * h / 50, ty + dy * h / 50, '#1f3d1d'); line(g, tx, ty + 1, tx + dx * h / 50, ty + dy * h / 50 + 1, '#3f8a3a');
    }
    disc(g, tx, ty + 1, 2, '#6b4220');
  }
  function flag(g, x, y, c, h = 8) { R(g, OUT, x, y, 1, h); for (let r = 0; r < 4; r++) R(g, c, x + 1, y + r, 6 - r, 1); }
  function clockTower(g, x, base, lights) {
    OB(g, x, base - 30, 12, 30, '#f3e6c9'); R(g, 'rgba(0,0,0,.12)', x + 9, base - 29, 2, 28);
    disc(g, x + 6, base - 22, 3, OUT); disc(g, x + 6, base - 22, 2, '#fffbe8'); R(g, OUT, x + 6, base - 24, 1, 2);
    cone(g, x + 6, base - 30, 6, '#c9452f');
    flag(g, x + 6, base - 44, '#e94f37');
    lights.push({ x: x + 4, y: base - 14, w: 4, h: 3 });
  }
  function castle(g, x, base, lights, roofCol, flagCol) {
    const stone = '#ddd6c6', stoneD = '#bfb6a2';
    // tường chính + răng cưa
    OB(g, x + 6, base - 22, 28, 22, stone);
    for (let k = 0; k < 7; k++) OB(g, x + 6 + k * 4, base - 25, 3, 4, stone);
    for (let y = base - 20; y < base; y += 4) R(g, stoneD, x + 7, y, 26, 1);
    // tháp hai bên
    for (const tx of [x, x + 32]) {
      OB(g, tx, base - 34, 9, 34, stone); R(g, stoneD, tx + 6, base - 33, 2, 32);
      cone(g, tx + 4, base - 34, 7, roofCol); flag(g, tx + 4, base - 48, flagCol);
      OB(g, tx + 3, base - 26, 3, 5, '#6a8fb0'); lights.push({ x: tx + 4, y: base - 25, w: 1, h: 3 });
    }
    // tháp giữa
    OB(g, x + 14, base - 40, 12, 18, stone); cone(g, x + 20, base - 40, 8, roofCol); flag(g, x + 20, base - 55, flagCol, 9);
    OB(g, x + 18, base - 34, 4, 6, '#6a8fb0'); lights.push({ x: x + 19, y: base - 33, w: 2, h: 4 });
    // cổng
    dome(g, x + 20, base - 8, 4, '#3a2414'); R(g, '#3a2414', x + 16, base - 8, 9, 8);
    R(g, GOLD, x + 17, base - 10, 7, 1);
  }
  function goldTower(g, x, base, h, lights) {
    OB(g, x, base - h, 10, h, '#f4efe4'); R(g, '#d8cfbd', x + 7, base - h + 1, 2, h - 2);
    for (let y = base - h + 6; y < base - 4; y += 8) { OB(g, x + 3, y, 4, 4, '#6a8fb0'); lights.push({ x: x + 4, y: y + 1, w: 2, h: 2 }); }
    R(g, GOLD_D, x - 1, base - h - 1, 12, 2);
    dome(g, x + 5, base - h - 2, 5, GOLD); R(g, GOLD_L, x + 3, base - h - 6, 2, 2);
    R(g, OUT, x + 5, base - h - 12, 1, 5); disc(g, x + 5, base - h - 13, 1, GOLD);
  }
  function windmillBody(g, x, base) {
    for (let y = 0; y < 26; y++) { const w = Math.round(12 - y / 26 * 5), x0 = x - Math.floor(w / 2); R(g, OUT, x0, base - y, w, 1); R(g, '#f6f0e2', x0 + 1, base - y, w - 2, 1); }
    R(g, 'rgba(0,0,0,.1)', x + 2, base - 25, 2, 25);
    cone(g, x, base - 26, 5, '#c9452f');
    OB(g, x - 2, base - 7, 4, 7, '#7a4a25');
    return { x, y: base - 27 };
  }
  function windmillBlades(g, hub, t) {
    for (let k = 0; k < 4; k++) {
      const a = t * 1.2 + k * Math.PI / 2, ex = hub.x + Math.cos(a) * 14, ey = hub.y + Math.sin(a) * 14;
      line(g, hub.x, hub.y, ex, ey, OUT);
      const px = -Math.sin(a), py = Math.cos(a);
      for (let s = 5; s < 14; s++) R(g, '#efe6cf', hub.x + Math.cos(a) * s + px * 2, hub.y + Math.sin(a) * s + py * 2, 2, 2);
    }
    disc(g, hub.x, hub.y, 1, OUT);
  }

  // ---------- Lớp giữa theo cấp: đồi thị trấn + đảo ----------
  function buildMid(W, H, hz, lv) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const lights = [], dyn = {};
    const hillW = Math.round(W * 0.42);
    const hillTop = x => Math.round(hz - 34 + Math.pow(Math.min(x, hillW) / hillW, 1.6) * 34 - Math.sin(x * 0.07) * 2);
    for (let x = 0; x < hillW + 6; x++) {
      const top = Math.min(hz, hillTop(x));
      R(g, '#2f5a2a', x, top, 1, 1);
      R(g, '#5d9a46', x, top + 1, 1, hz - top + 2);
      if ((x * 7) % 11 < 2) R(g, '#4c8a3a', x, top + 3 + (x % 5), 1, 2);
      if (lv >= 1 && (x * 13) % 17 < 2) R(g, ['#ff7aa8', '#ffe066', '#ffffff'][x % 3], x, top + 4 + (x % 6), 1, 1);
    }
    // bờ cát / bờ kè
    for (let x = 0; x < hillW + 14; x++) {
      if (lv >= 2) { R(g, x % 8 === 0 ? '#8c8578' : '#bdb4a3', x, hz + 2, 1, 3); R(g, '#6e6758', x, hz + 5, 1, 1); }
      else { R(g, '#e8d29a', x, hz + 2, 1, 2); R(g, '#b8a06a', x, hz + 4, 1, 1); }
    }
    const walls = ['#fff1d6', '#ffe0c2', '#e8f0ff', '#fff7e8', '#f8e3ef'];
    const roofs = lv >= 3 ? ['#c9452f', GOLD_D, '#7a4fd0', '#2f6fb8', GOLD_D, '#c9452f'] : ['#d9573b', '#3b7dd8', '#e8913a', '#a74fc2', '#2f9e6a', '#c9452f'];
    const endX = lv >= 1 ? hillW - 40 : hillW - 16;
    let x = 6, i = 0;
    while (x < endX) {
      const w = 14 + Math.floor(hash(i + 3) * 8), h = 9 + Math.floor(hash(i + 9) * 6);
      const base = hillTop(x + w / 2) + 6;
      if (i === 2) {
        if (lv >= 2) { castle(g, x - 4, hillTop(x + 20) + 6, lights, lv >= 3 ? GOLD : '#3b5fc0', lv >= 3 ? '#7a4fd0' : '#e94f37'); x += 44; }
        else { clockTower(g, x, base, lights); x += 16; }
        i++; continue;
      }
      if (lv >= 3 && i === 4) { goldTower(g, x, base, 30, lights); x += 14; i++; continue; }
      house(g, x, base, w, h + (lv >= 2 ? 3 : 0), walls[i % walls.length], roofs[i % roofs.length], lights);
      if (hash(i + 20) > 0.4) tree(g, x + w + 3, base - 4, 3 + Math.floor(hash(i) * 2));
      x += w + 7 + Math.floor(hash(i + 30) * 5); i++;
    }
    if (lv >= 1) dyn.windmill = windmillBody(g, hillW - 22, hillTop(hillW - 22) + 6);

    // đảo
    const ix = Math.round(W * 0.8), iw = Math.round(W * 0.2);
    const rocks = [];
    for (let k = 0; k < 11; k++) rocks.push({ x: ix - 6 + hash(k + 40) * (iw + 10), y: hz + 2 - Math.floor(hash(k + 60) * 5), r: 3 + Math.floor(hash(k + 50) * 6) });
    rocks.sort((a, b) => b.r - a.r);
    for (const r of rocks) disc(g, r.x, r.y, r.r + 1, OUT);
    for (const r of rocks) { disc(g, r.x, r.y, r.r, '#7d838d'); disc(g, r.x - 1, r.y - 1, Math.max(1, r.r - 2), '#9aa1ab'); R(g, '#c3c8cf', r.x - Math.floor(r.r / 2), r.y - r.r + 1, 2, 1); }
    for (let xx = ix - 10; xx < ix + iw + 8; xx++) if ((xx * 13) % 7 < 3) R(g, 'rgba(255,255,255,.55)', xx, hz + 6 + ((xx * 7) % 3), 2, 1);
    for (let xx = ix - 4; xx < ix + iw + 4; xx++) {
      const top = hz - 6 - Math.round(Math.sin((xx - ix) / iw * Math.PI) * 5);
      R(g, '#2f5a2a', xx, top, 1, 1); R(g, '#5d9a46', xx, top + 1, 1, 3);
      if (lv >= 1 && (xx * 11) % 5 === 0) R(g, ['#ff7aa8', '#ffe066', '#ff9f43'][xx % 3], xx, top + 1, 1, 1);
    }
    // cung điện (cấp 3) bên trái hải đăng
    if (lv >= 3) {
      const px = ix - 2, pb = hz - 7;
      OB(g, px, pb - 18, 30, 18, '#f7f1e3');
      for (let k = 0; k < 6; k++) { R(g, '#d8cfbd', px + 3 + k * 5, pb - 15, 2, 15); }
      R(g, GOLD_D, px - 1, pb - 20, 32, 3); R(g, GOLD_L, px, pb - 19, 30, 1);
      dome(g, px + 15, pb - 21, 9, GOLD); R(g, GOLD_L, px + 10, pb - 27, 3, 2);
      R(g, OUT, px + 15, pb - 38, 1, 8); disc(g, px + 15, pb - 39, 1, GOLD); flag(g, px + 15, pb - 46, '#7a4fd0');
      for (const sx of [px + 1, px + 27]) { OB(g, sx, pb - 28, 4, 10, '#f7f1e3'); cone(g, sx + 2, pb - 28, 3, GOLD); }
      OB(g, px + 12, pb - 9, 6, 9, '#6a3d1c'); R(g, GOLD, px + 12, pb - 10, 6, 1);
      lights.push({ x: px + 4, y: pb - 12, w: 2, h: 3 }, { x: px + 24, y: pb - 12, w: 2, h: 3 });
    }
    // hải đăng
    const lx = ix + Math.round(iw * (lv >= 3 ? 0.62 : 0.45)), lb = hz - 8, lh = lv >= 2 ? 52 : 44;
    for (let y = 0; y < lh; y++) {
      const w = Math.round((lv >= 2 ? 12 : 11) - y / lh * 4), x0 = lx - Math.floor(w / 2);
      R(g, OUT, x0, lb - y, w, 1);
      let col = Math.floor(y / 7) % 2 ? '#d84b3a' : '#f6f2ea';
      if (lv >= 2) col = y % 9 === 0 ? '#d8d0c0' : '#f6f2ea';
      if (lv >= 2 && Math.floor(y / 13) % 2 === 1 && y % 13 < 2) col = lv >= 3 ? GOLD : '#3b5fc0';
      R(g, col, x0 + 1, lb - y, w - 2, 1);
      R(g, 'rgba(0,0,0,.13)', x0 + w - 3, lb - y, 2, 1);
    }
    OB(g, lx - 6, lb - lh - 2, 13, 3, lv >= 3 ? GOLD_D : '#4a4a52');
    OB(g, lx - 4, lb - lh - 9, 9, 7, '#ffe9a0'); R(g, OUT, lx, lb - lh - 9, 1, 7);
    if (lv >= 2) dome(g, lx, lb - lh - 10, 5, lv >= 3 ? GOLD : '#3b5fc0');
    else cone(g, lx, lb - lh - 10, 4, '#c9452f');
    R(g, OUT, lx, lb - lh - 19, 1, 4);
    lights.push({ x: lx - 3, y: lb - lh - 8, w: 7, h: 5, lamp: true });
    dyn.lighthouse = { x: lx, y: lb - lh - 6 };
    // nhà người gác / vườn / bến nhỏ
    const hx = lv >= 3 ? lx - 22 : lx + 8;
    if (lv < 3) {
      OB(g, hx, lb - 9, 12, 9, '#fff1d6');
      for (let k = 0; k < 6; k++) R(g, k === 0 ? OUT : '#3b7dd8', hx + 6 - k - 1, lb - 15 + k, k * 2 + 2, 1);
      OB(g, hx + 3, lb - 7, 4, 4, '#8fd0f0'); lights.push({ x: hx + 4, y: lb - 6, w: 2, h: 2 });
    }
    if (lv >= 1) {
      const jx = ix + iw - 6;
      R(g, OUT, jx, hz + 1, 16, 3); R(g, '#a5693a', jx, hz + 2, 16, 1);
      R(g, OUT, jx + 3, hz + 4, 1, 4); R(g, OUT, jx + 12, hz + 4, 1, 4);
      R(g, OUT, jx + 4, hz + 6, 10, 3); R(g, '#c9452f', jx + 5, hz + 6, 8, 2);
    }
    if (lv >= 2) palm(g, ix + 2, hz - 6, 24);
    if (lv >= 1 && lv < 3) tree(g, ix + iw - 2, hz - 10, 3);
    return { canvas: c, lights, dyn };
  }

  // ---------- Lớp tiền cảnh theo cấp ----------
  function crate(g, x, y, s) {
    OB(g, x, y, s, s, '#c8925a'); R(g, '#a8713e', x + 1, y + 1, s - 2, 2); R(g, '#a8713e', x + 1, y + s - 3, s - 2, 2);
    line(g, x + 1, y + 3, x + s - 2, y + s - 4, '#8a5a30'); R(g, '#e0b07a', x + 1, y + 1, s - 2, 1);
  }
  function barrel(g, x, y) {
    const ws = [7, 9, 9, 9, 9, 9, 9, 9, 7];
    ws.forEach((w, k) => { const x0 = x + (9 - w) / 2; R(g, OUT, x0, y + k, w, 1); if (k > 0 && k < ws.length - 1) R(g, k === 2 || k === 6 ? '#5a5a62' : '#9a6234', x0 + 1, y + k, w - 2, 1); });
    R(g, OUT, x, y + ws.length, 9, 1); R(g, '#c88a50', x + 2, y + 1, 1, 7);
  }
  function sack(g, x, y) {
    disc(g, x + 5, y + 6, 5, OUT); disc(g, x + 5, y + 6, 4, '#d8c08a'); R(g, '#b89a60', x + 3, y + 8, 5, 1);
    R(g, OUT, x + 4, y, 3, 2); R(g, '#a07a40', x + 4, y + 1, 3, 1);
  }
  function flowerPot(g, x, y) {
    OB(g, x, y, 7, 6, '#c0603a'); R(g, '#e0805a', x + 1, y + 1, 5, 1);
    disc(g, x + 3, y - 2, 3, '#2f6a2a'); R(g, '#ff7aa8', x + 1, y - 4, 2, 2); R(g, '#ffe066', x + 4, y - 3, 2, 2);
  }
  function banner(g, x, y, c, trim) {
    R(g, OUT, x - 1, y - 1, 10, 18); R(g, c, x, y, 8, 15);
    R(g, trim, x, y, 8, 1); R(g, trim, x + 3, y + 5, 2, 4);
    R(g, OUT, x, y + 15, 3, 2); R(g, OUT, x + 5, y + 15, 3, 2); R(g, c, x + 3, y + 15, 2, 1);
  }

  function buildFg(W, H, py, lv) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const lights = [];
    // mặt sàn
    if (lv >= 3) {
      for (let y = py, row = 0; y < H; y += 6, row++) for (let x = (row % 2) * 6 - 6; x < W; x += 12) {
        R(g, ((x / 12 + row) & 1) ? '#f4efe4' : '#e3dccd', x, y, 12, 6); R(g, '#cfc6b4', x, y + 5, 12, 1); R(g, '#d8cfbd', x + 11, y, 1, 6);
        if ((x * 3 + row * 7) % 11 === 0) line(g, x + 2, y + 1, x + 8, y + 4, '#d6cdbb');
      }
      for (let y = py + 17; y < H; y += 18) R(g, GOLD, 0, y, W, 1);
    } else if (lv >= 2) {
      for (let y = py, row = 0; y < H; y += 6, row++) for (let x = (row % 2) * 7 - 7; x < W; x += 14) {
        R(g, hash(x * 3 + row) > 0.5 ? '#b9b2a6' : '#aea698', x, y, 14, 6); R(g, '#d2ccc1', x, y, 14, 1); R(g, '#8c8578', x + 13, y, 1, 6); R(g, '#8c8578', x, y + 5, 14, 1);
      }
    } else {
      for (let y = py, row = 0; y < H; y += 6, row++) {
        R(g, row % 2 ? '#b07444' : '#a5693a', 0, y, W, 6); R(g, '#c88a56', 0, y, W, 1); R(g, '#7a4a25', 0, y + 5, W, 1);
        for (let x = (row % 2) * 13; x < W; x += 26) { R(g, '#5a3418', x, y, 1, 6); R(g, '#3a2414', x + 2, y + 2, 1, 1); R(g, '#3a2414', x - 3, y + 3, 1, 1); }
      }
    }
    // mép cầu tàu / bờ kè
    if (lv >= 1) {
      for (let x = 0; x < W; x += 10) { OB(g, x, py - 5, 10, 5, lv >= 3 ? '#efe8da' : '#a9a294', lv >= 3 ? '#8c8578' : '#5e584c'); }
      R(g, lv >= 2 ? GOLD : '#c9c2b4', 0, py - 1, W, 1);
    } else { R(g, OUT, 0, py - 3, W, 1); R(g, '#6b4220', 0, py - 2, W, 2); }
    // thảm
    if (lv >= 2) {
      const cx0 = Math.round(W * 0.44), cw = Math.round(W * 0.09);
      R(g, lv >= 3 ? '#5a2477' : '#9b2430', cx0, py, cw, H - py); R(g, lv >= 3 ? '#7a3a9a' : '#c23a44', cx0 + 2, py, cw - 4, H - py);
      R(g, GOLD, cx0 + 1, py, 1, H - py); R(g, GOLD, cx0 + cw - 2, py, 1, H - py);
    }
    // cột & dây thừng
    const posts = [];
    for (let x = 52; x < W - 10; x += 58) posts.push(x);
    posts.forEach((x, k) => {
      if (k > 0) sag(g, posts[k - 1] + 3, py - 10, x + 1, py - 10, 3, lv >= 2 ? GOLD_D : '#c9a978');
      if (lv >= 2) { OB(g, x, py - 13, 5, 13, lv >= 3 ? '#f4efe4' : '#bdb4a3'); disc(g, x + 2, py - 15, 2, GOLD); }
      else { OB(g, x, py - 12, 5, 12, '#7a4a25'); R(g, '#5a3418', x - 1, py - 13, 7, 2); }
    });
    // sạp hàng / gian hàng
    const sx = 8, sy = py - 46;
    const poleCol = lv >= 3 ? GOLD : '#6b4220';
    OB(g, sx + 2, sy + 8, 4, 40, poleCol); OB(g, sx + 50, sy + 8, 4, 40, poleCol);
    const aw = lv >= 3 ? ['#c9452f', GOLD] : lv >= 2 ? ['#2f5fb8', '#fff3dc'] : ['#e2553f', '#fff3dc'];
    for (let k = 0; k < 8; k++) { const col = aw[k % 2]; R(g, col, sx - 2 + k * 7, sy, 7, 9); disc(g, sx + 1 + k * 7, sy + 9, 3, col); }
    R(g, OUT, sx - 3, sy - 1, 60, 1); R(g, OUT, sx - 3, sy - 1, 1, 10); R(g, OUT, sx + 56, sy - 1, 1, 10);
    R(g, 'rgba(0,0,0,.15)', sx - 2, sy + 6, 58, 2);
    if (lv >= 3) { dome(g, sx + 28, sy - 1, 10, GOLD); R(g, GOLD_L, sx + 22, sy - 8, 3, 2); R(g, OUT, sx + 28, sy - 18, 1, 6); disc(g, sx + 28, sy - 19, 1, GOLD); }
    else { OB(g, sx + 18, sy - 10, 20, 10, lv >= 2 ? '#fff1c4' : '#f3e6c9'); disc(g, sx + 28, sy - 5, 2, '#e0a92a'); R(g, OUT, sx + 22, sy - 13, 1, 3); R(g, OUT, sx + 33, sy - 13, 1, 3); }
    OB(g, sx - 2, sy + 30, 60, 16, lv >= 2 ? '#8a3a2a' : '#b8783f');
    R(g, lv >= 2 ? GOLD_D : '#8a5a30', sx - 1, sy + 35, 58, 1); R(g, lv >= 2 ? GOLD_D : '#8a5a30', sx - 1, sy + 40, 58, 1); R(g, lv >= 2 ? GOLD : '#d8a060', sx - 1, sy + 31, 58, 1);
    const goods = lv >= 2 ? [['#f5c242', 4], ['#9fe0ff', 13], ['#e94f37', 22], ['#f5c242', 31], ['#c78bff', 40], ['#ffffff', 48]]
      : [['#e94f37', 4], ['#f2994a', 13], ['#f2c94c', 22], ['#7ac05c', 31], ['#e88a9a', 40], ['#9b51e0', 48]];
    goods.forEach(([col, dx]) => { disc(g, sx + dx + 2, sy + 27, 3, OUT); disc(g, sx + dx + 2, sy + 27, 2, col); R(g, '#fff', sx + dx + 1, sy + 26, 1, 1); });
    for (let k = 0; k < 3; k++) { const fx = sx + 12 + k * 12; R(g, OUT, fx + 2, sy + 9, 1, 4); OB(g, fx, sy + 13, 5, 8, lv >= 2 ? '#e8d9ff' : '#9fb7c9'); R(g, '#ffffff', fx + 1, sy + 14, 1, 5); }
    sack(g, sx + 58, py - 12); sack(g, sx + 66, py - 11);
    if (lv >= 1) { flowerPot(g, sx + 76, py - 8); flowerPot(g, Math.round(W * 0.36) - 12, py - 8); }
    // đèn
    for (const lxr of [0.38, 0.72]) {
      const lx = Math.round(W * lxr);
      const post = lv >= 3 ? GOLD_D : lv >= 2 ? '#2f3a5a' : '#3a2a1a';
      OB(g, lx - 1, py - 36, 4, 36, post); OB(g, lx - 3, py - 4, 8, 4, post);
      if (lv >= 2) { R(g, OUT, lx - 9, py - 32, 20, 2); R(g, GOLD, lx - 8, py - 31, 18, 1); OB(g, lx - 11, py - 30, 6, 7, '#ffe08a'); OB(g, lx + 7, py - 30, 6, 7, '#ffe08a'); lights.push({ x: lx - 8, y: py - 27, lamp: true }, { x: lx + 10, y: py - 27, lamp: true }); }
      OB(g, lx - 4, py - 46, 10, 10, '#ffe08a'); R(g, OUT, lx + 1, py - 46, 1, 10);
      for (let k = 0; k < 4; k++) R(g, k === 0 ? OUT : (lv >= 2 ? GOLD : OUT), lx - 4 + k, py - 49 + k, 10 - k * 2, 1);
      lights.push({ x: lx + 1, y: py - 41, lamp: true });
      if (lv >= 2) banner(g, lx + 4, py - 24, lv >= 3 ? '#6a2c8a' : '#2f5fb8', GOLD);
    }
    // dây cờ
    const bx0 = sx + 56, by0 = sy - 1, bx1 = Math.round(W * 0.38), by1 = py - 47;
    sag(g, bx0, by0, bx1, by1, 8, '#5a3a24');
    const flagCols = lv >= 3 ? ['#7a4fd0', GOLD, '#c9452f', GOLD] : lv >= 2 ? ['#2f5fb8', GOLD, '#ffffff', GOLD] : ['#e94f37', '#2d9cdb', '#f2c94c', '#27ae60', '#9b51e0'];
    for (let k = 1; k * 8 < bx1 - bx0 - 4; k++) {
      const t = k * 8 / (bx1 - bx0), fx = bx0 + k * 8, fy = Math.round(by0 + (by1 - by0) * t + Math.sin(t * Math.PI) * 8);
      for (let r = 0; r < 5; r++) R(g, flagCols[k % flagCols.length], fx - 2 + Math.floor(r / 2), fy + 1 + r, 5 - Math.floor(r / 2) * 2, 1);
    }
    // tượng mỏ neo vàng (cấp 3)
    if (lv >= 3) {
      const ax = Math.round(W * 0.27), ab = py + 4;
      OB(g, ax - 10, ab - 10, 20, 10, '#efe8da'); R(g, GOLD, ax - 9, ab - 9, 18, 1); OB(g, ax - 12, ab - 3, 24, 4, '#d8cfbd');
      const A = (x, y, w, h) => { R(g, OUT, ax + x - 1, ab - 10 + y - 1, w + 2, h + 2); };
      const F = (x, y, w, h) => { R(g, GOLD, ax + x, ab - 10 + y, w, h); };
      const parts = [[-1, -30, 3, 24], [-6, -27, 13, 2], [-9, -9, 19, 2], [-10, -12, 3, 4], [8, -12, 3, 4]];
      parts.forEach(p => A(...p)); parts.forEach(p => F(...p));
      disc(g, ax, ab - 43, 3, OUT); disc(g, ax, ab - 43, 2, GOLD); R(g, '#efe8da', ax, ab - 43, 1, 1);
      R(g, GOLD_L, ax, ab - 38, 1, 18);
    }
    // bên phải: nhà kho (cấp 1+) hoặc cây dừa
    const cx = W - 78;
    if (lv >= 1) {
      const wx = W - 46, wb = py - 1;
      OB(g, wx, wb - 30, 46, 30, lv >= 3 ? '#f4efe4' : lv >= 2 ? '#d9d1bf' : '#b07444');
      if (lv < 2) for (let y = wb - 28; y < wb; y += 4) R(g, '#8a5530', wx + 1, y, 44, 1);
      for (let k = 0; k < 13; k++) R(g, k === 0 ? OUT : (lv >= 3 ? GOLD_D : lv >= 2 ? '#2f5fb8' : '#7a3a22'), wx + 23 - k * 2 - 2, wb - 30 - 13 + k, k * 4 + 4, 1);
      OB(g, wx + 8, wb - 18, 16, 18, '#6a3d1c'); line(g, wx + 9, wb - 17, wx + 22, wb - 2, '#4a2a12'); line(g, wx + 22, wb - 17, wx + 9, wb - 2, '#4a2a12');
      OB(g, wx + 30, wb - 22, 8, 6, '#8fd0f0'); lights.push({ x: wx + 34, y: wb - 19, lamp: true });
      crate(g, cx - 10, py - 15, 15); crate(g, cx + 6, py - 12, 12); barrel(g, cx + 19, py - 10);
    } else {
      crate(g, cx, py - 15, 15); crate(g, cx + 16, py - 12, 12); crate(g, cx + 4, py - 29, 14);
      barrel(g, cx + 32, py - 10); barrel(g, cx + 42, py - 10);
      palm(g, W - 14, py - 2, 50);
    }
    R(g, OUT, Math.round(W * 0.55), py + 8, 2, 10); R(g, OUT, Math.round(W * 0.55) - 4, py + 16, 10, 2); R(g, OUT, Math.round(W * 0.55) - 2, py + 8, 6, 1);
    return { canvas: c, lights };
  }

  // ---------- Tàu ----------
  function drawShip(g, cx, wy, color, t, glow, deco = 0) {
    wy += Math.round(Math.sin(t * 2.2) * 1.2);
    cx = Math.round(cx);
    const trim = deco >= 2 ? GOLD : '#f5c242';
    g.globalAlpha = 0.22;
    for (let k = 0; k < 9; k++) R(g, '#08243c', cx - 52 + k * 2 + Math.sin(t * 3 + k) * 2, wy + 2 + k * 2, 104 - k * 4, 1);
    g.globalAlpha = 1;
    const mast = (x, top) => { R(g, OUT, x - 1, top, 4, wy - 14 - top); R(g, '#7a4a25', x, top + 1, 2, wy - 15 - top); };
    mast(cx - 16, wy - 96); mast(cx + 16, wy - 78);
    g.globalAlpha = 0.75;
    line(g, cx - 15, wy - 95, cx - 74, wy - 21, '#3a2a1a');
    line(g, cx - 15, wy - 95, cx + 16, wy - 77, '#3a2a1a');
    line(g, cx + 17, wy - 77, cx + 54, wy - 30, '#3a2a1a');
    g.globalAlpha = 1;
    const sail = (x, top, hgt, wid) => {
      R(g, OUT, x - wid / 2 - 3, top - 2, wid + 6, 3); R(g, deco >= 2 ? GOLD_D : '#6b4220', x - wid / 2 - 2, top - 1, wid + 4, 1);
      for (let k = 0; k < hgt; k++) {
        const bil = Math.round(Math.sin(k / hgt * Math.PI) * 3 + Math.sin(t * 2 + k * 0.2) * 0.6);
        const x0 = x - wid / 2 - bil;
        R(g, OUT, x0 - 1, top + 1 + k, wid + bil + 2, 1);
        R(g, k % 7 === 6 ? '#e6d8b4' : '#fbf2db', x0, top + 1 + k, wid + bil, 1);
        for (let s = 6; s < wid; s += 8) R(g, '#e9dcbc', x0 + s + bil, top + 1 + k, 1, 1);
        if (deco >= 2) { R(g, GOLD, x0, top + 1 + k, 1, 1); R(g, GOLD, x0 + wid + bil - 1, top + 1 + k, 1, 1); }
      }
      R(g, OUT, x - wid / 2 - 1, top + hgt + 1, wid + 2, 1);
      if (deco >= 2) R(g, GOLD, x - wid / 2, top + hgt, wid, 1);
      return top + hgt / 2;
    };
    const mid = sail(cx - 14, wy - 88, 42, 38);
    sail(cx + 18, wy - 70, 32, 28);
    disc(g, cx - 15, Math.round(mid), 6, OUT); disc(g, cx - 15, Math.round(mid), 5, color); disc(g, cx - 15, Math.round(mid), 2, deco >= 3 ? GOLD : '#fbf2db');
    OB(g, cx - 21, wy - 100, 12, 5, deco >= 2 ? GOLD_D : '#8a5a30');
    const wave = Math.floor(t * 4) % 2;
    for (let r = 0; r < 5; r++) R(g, color, cx - 13, wy - 108 + r, 12 - r * 2 + wave * (r % 2), 1);
    R(g, OUT, cx - 14, wy - 109, 1, 9);
    if (deco >= 3) for (const [fx, fy] of [[cx + 17, wy - 86], [cx + 54, wy - 58]]) { R(g, OUT, fx, fy, 1, 8); for (let r = 0; r < 4; r++) R(g, r % 2 ? GOLD : color, fx + 1, fy + r, 7 - r + wave, 1); }
    R(g, OUT, cx - 80, wy - 22, 26, 3); R(g, '#8a5a30', cx - 79, wy - 21, 24, 1);
    disc(g, cx - 58, wy - 16, 3, OUT); disc(g, cx - 58, wy - 16, 2, trim);
    OB(g, cx + 30, wy - 31, 26, 17, '#9a6234'); R(g, OUT, cx + 28, wy - 34, 30, 3); R(g, trim, cx + 29, wy - 33, 28, 1);
    for (let k = 0; k < 3; k++) OB(g, cx + 33 + k * 7, wy - 27, 5, 6, glow ? '#ffd76a' : '#8fd0f0');
    R(g, OUT, cx + 55, wy - 44, 2, 10); OB(g, cx + 52, wy - 49, 8, 6, glow ? '#ffe08a' : '#e8d9a8');
    crate(g, cx - 42, wy - 25, 10); crate(g, cx - 4, wy - 24, 9); barrel(g, cx + 8, wy - 24);
    for (let k = 0; k < 16; k++) {
      const inset = Math.round(k * k * 0.1);
      const bow = k < 5 ? (5 - k) * 2 : 0;
      const x0 = cx - 58 + inset - bow, w = 118 - inset * 2 + bow;
      let c = '#8a5228';
      if (k === 0) c = trim;
      else if (k === 1) c = '#5a3418';
      else if (k === 4 || k === 5) c = color;
      else if (k === 6) c = deco >= 3 ? GOLD : '#5a3418';
      else if (k === 9 || k === 12) c = '#6e3f1c';
      else if (k > 12) c = '#4f2e15';
      R(g, OUT, x0, wy - 16 + k, w, 1);
      if (k < 15) R(g, c, x0 + 1, wy - 16 + k, w - 2, 1);
    }
    R(g, OUT, cx - 64, wy - 17, 124, 1);
    for (let p = -42; p <= 34; p += 13) OB(g, cx + p, wy - 9, 4, 4, glow ? '#ffd76a' : '#24160a', trim);
    for (let k = 0; k < 12; k++) R(g, 'rgba(255,255,255,.75)', cx - 56 + k * 10 + Math.sin(t * 4 + k) * 2, wy, 5, 1);
    return [{ x: cx + 56, y: wy - 46 }];
  }

  function cloud(g, x, y, s, col, shade) {
    const parts = [[0, 0, 6], [8, -4, 8], [17, -1, 7], [25, 1, 5]];
    for (const [dx, dy, r] of parts) disc(g, x + dx * s, y + dy * s + 2, Math.round(r * s), shade);
    for (const [dx, dy, r] of parts) disc(g, x + dx * s, y + dy * s, Math.round(r * s), col);
    R(g, shade, x - 4 * s, y + 4 * s, 32 * s, 2);
  }

  // ---------- Bộ vẽ ----------
  function makeRenderer(W, H) {
    const hz = Math.round(H * 0.42), py = Math.round(H * 0.8);
    const layers = {};
    const getLayers = lv => layers[lv] || (layers[lv] = { mid: buildMid(W, H, hz, lv), fg: buildFg(W, H, py, lv) });
    const vign = document.createElement('canvas'); vign.width = W; vign.height = H;
    { const g = vign.getContext('2d'); const gr = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.75);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(10,6,20,.45)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    const fx = { fireworks: [], lanterns: [], flash: 0, bolt: null, lastT: 0 };

    return function draw(g, t, o) {
      const tod = o.tod || 0, w = o.weather || {}, lv = o.level || 0;
      const rain = w.rain || 0, sunny = w.sunny || 0;
      const pal = palette(tod, w);
      const { mid, fg } = getLayers(lv);
      const dt = Math.max(0, Math.min(0.1, t - fx.lastT)); fx.lastT = t;
      // trời
      const sky = g.createLinearGradient(0, 0, 0, hz);
      sky.addColorStop(0, pal.top); sky.addColorStop(1, pal.bot);
      g.fillStyle = sky; g.fillRect(0, 0, W, hz + 2);
      const night = pal.dark > 0.5;
      if (pal.dark > 0.25) {
        for (let i = 0; i < 70; i++) {
          g.globalAlpha = Math.min(1, (pal.dark - 0.25) * 2) * (0.5 + 0.5 * Math.sin(t * 2 + i)) * (1 - rain * 0.9);
          R(g, '#fff', hash(i) * W, hash(i + 99) * hz * 0.85, 1, 1);
        }
        g.globalAlpha = 1;
      }
      const sk = o.sunX !== undefined ? o.sunX : 0.22 + tod * 0.55;
      const sx = Math.round(W * sk), sy = Math.round(hz * (night ? 0.25 + Math.abs(sk - 0.5) * 0.6 : 0.22 + Math.pow(Math.min(tod, 1), 2) * 0.7));
      const bodyA = 1 - rain * 0.85;
      g.globalAlpha = (0.18 + sunny * 0.15) * bodyA; disc(g, sx, sy, 18 + Math.round(sunny * 6), night ? '#c8d0ff' : '#fff2b0');
      g.globalAlpha = 0.25 * bodyA; disc(g, sx, sy, 13, night ? '#dfe4ff' : '#fff6c8');
      g.globalAlpha = bodyA;
      disc(g, sx, sy, 9, night ? '#f4f1d0' : (tod > 0.6 ? '#ffb15a' : '#fff4b8'));
      if (night) disc(g, sx + 4, sy - 3, 7, pal.top);
      g.globalAlpha = 1;
      // mây
      const cCol = mixH(mixH('#ffffff', pal.bot, 0.25 + pal.dark * 0.5), '#7a8494', rain * 0.6);
      const cShade = mixH(mixH(pal.bot, pal.top, 0.35), '#4a5260', rain * 0.6);
      const nClouds = 5 - Math.round(sunny * 2);
      for (let i = 0; i < nClouds; i++) {
        const s = 0.7 + hash(i + 1) * 0.6;
        const cx = ((hash(i) * (W + 120) + t * (2 + i * 0.8)) % (W + 120)) - 60, cy = 14 + hash(i + 5) * hz * 0.45;
        cloud(g, cx, cy, s, cCol, cShade);
      }
      if (rain > 0.02) { // mây đen phủ trời
        g.globalAlpha = rain;
        for (let i = 0; i < 9; i++) {
          const cx = ((i * W / 7 + t * 4) % (W + 100)) - 60, cy = 4 + hash(i + 31) * 22;
          cloud(g, cx, cy, 1.1 + hash(i + 17) * 0.5, night ? '#2a303c' : '#6d7684', night ? '#1c212b' : '#565e6b');
        }
        g.globalAlpha = 1;
      }
      // núi
      for (const [layer, col, amp, off] of [[0, mixH(pal.far, pal.bot, 0.35), 16, 0.5], [1, pal.far, 11, 2.1]]) {
        g.fillStyle = col;
        for (let x = 0; x < W; x += 2) {
          const hh = amp + Math.sin(x * 0.03 + off) * amp * 0.6 + Math.sin(x * 0.11 + off * 3) * 3;
          g.fillRect(x, hz - hh - (layer ? 0 : 6), 2, hh + 8);
        }
      }
      // biển
      const bands = 7, seaTop = mixH(pal.sea, pal.bot, 0.45);
      for (let b = 0; b < bands; b++) {
        const y0 = hz + Math.round(Math.pow(b / bands, 1.7) * (H - hz)), y1 = hz + Math.round(Math.pow((b + 1) / bands, 1.7) * (H - hz));
        R(g, mixH(seaTop, pal.sea, b / (bands - 1)), 0, y0, W, y1 - y0);
        if (b > 0) { const prev = mixH(seaTop, pal.sea, (b - 1) / (bands - 1)); for (let x = (b % 2); x < W; x += 2) R(g, prev, x, y0, 1, 1); }
      }
      const nWaves = 110 + Math.round(sunny * 60 + rain * 40);
      for (let i = 0; i < nWaves; i++) {
        const depth = hash(i + 7);
        const y = hz + 3 + Math.pow(depth, 1.5) * (H - hz - 8);
        const x = (hash(i) * W + Math.sin(t * (0.8 + rain) + i) * (4 + rain * 4) + t * (2 + depth * 5)) % W;
        g.globalAlpha = (0.25 + depth * 0.3) * (1 + sunny * 0.4);
        R(g, i % 9 === 0 && sunny > 0.3 ? '#ffffff' : '#e8f7ff', x, y, 2 + Math.round(depth * 5), 1);
      }
      g.globalAlpha = (night ? 0.35 : 0.55 * (1 - pal.dark) * (1 + sunny * 0.5)) * (1 - rain * 0.85);
      for (let y = hz + 3; y < py; y += 3) {
        const ww = 2 + Math.floor(hash(y + Math.floor(t * 3)) * 9) * (1 - (y - hz) / (py - hz) * 0.5);
        R(g, night ? '#e8ecff' : '#fff6c8', sx - ww / 2 + Math.sin(t * 2 + y) * 2, y, ww, 1);
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 2; i++) {
        const bx = ((t * (3 + i * 2) + i * W * 0.6) % (W + 40)) - 20, by = hz + 5 + i * 5;
        R(g, '#3a2a1a', bx, by, 9, 2); R(g, '#3a2a1a', bx + 4, by - 8, 1, 8);
        for (let r = 0; r < 6; r++) R(g, '#f6f0e0', bx + 5, by - 7 + r, 1 + Math.floor(r * 0.6), 1);
      }
      // lớp giữa + cối xay
      g.drawImage(mid.canvas, 0, 0);
      if (mid.dyn.windmill) windmillBlades(g, mid.dyn.windmill, t * (1 + rain));
      if (rain < 0.6) for (let i = 0; i < 4; i++) {
        const bx = W + 40 - ((t * (12 + i * 4) + i * 130) % (W + 80)), by = 18 + i * 13 + Math.sin(t * 2 + i) * 4;
        const f = Math.floor(t * 5 + i) % 2;
        g.drawImage(sprite('bird' + f, BIRD[f], { w: '#ffffff' }), Math.round(bx), Math.round(by));
      }
      // tàu
      let shipLights = [];
      if (o.ship && o.ship.visible) shipLights = drawShip(g, o.ship.x, Math.round(H * 0.76), o.ship.color, t, pal.dark > 0.3, o.ship.deco || 0);
      // tiền cảnh
      g.drawImage(fg.canvas, 0, 0);
      if (rain < 0.5) g.drawImage(sprite('gull', GULL_STAND, { w: '#ffffff', g: '#b9c2cc', k: '#1a1a1a', y: '#f2a33a' }), 53 + (Math.floor(t / 3) % 2), py - 19);
      drawNpc(g, 30, py - 39, 0, 0, 1);
      const walkers = [];
      if (o.player) walkers.push({ style: 1, a: W * 0.42, b: W * 0.52, sp: 0.35, ph: 0 });
      if (o.crowd && rain < 0.5) {
        walkers.push({ style: 2, a: W * 0.22, b: W * 0.48, sp: 0.18, ph: 1 });
        walkers.push({ style: 3, a: W * 0.5, b: W * 0.7, sp: 0.22, ph: 2.5 });
        walkers.push({ style: 4, a: W * 0.62, b: W * 0.8, sp: 0.15, ph: 4 });
      } else if (o.player) walkers.push({ style: 4, a: W * 0.6, b: W * 0.78, sp: 0.2, ph: 3 });
      for (const wk of walkers) {
        const s = Math.sin(t * wk.sp + wk.ph), x = wk.a + (wk.b - wk.a) * (0.5 + 0.5 * s);
        drawNpc(g, x, py - 12 + (wk.style % 2) * 3, wk.style, t, Math.cos(t * wk.sp + wk.ph) >= 0 ? 1 : -1);
      }
      if (lv >= 2) { drawNpc(g, Math.round(W * 0.43), py - 14, 5, 0, 1); drawNpc(g, Math.round(W * 0.53), py - 14, 5, 0, -1); } // lính gác hai bên thảm
      // phủ màu
      if (pal.warm > 0) { g.fillStyle = `rgba(255,140,70,${pal.warm})`; g.fillRect(0, 0, W, H); }
      if (sunny > 0 && pal.dark < 0.3) { g.fillStyle = `rgba(255,236,170,${sunny * 0.07})`; g.fillRect(0, 0, W, H); }
      if (rain > 0) { g.fillStyle = `rgba(40,50,64,${rain * 0.22})`; g.fillRect(0, 0, W, H); }
      if (pal.dark > 0) { g.fillStyle = `rgba(8,12,40,${pal.dark * 0.5})`; g.fillRect(0, 0, W, H); }
      const lit = Math.min(1, pal.dark * 1.6 + rain * 0.5);
      if (lit > 0.05) {
        const glowAt = (x, y, rad, a, col = '255,214,106') => {
          const gr = g.createRadialGradient(x, y, 0, x, y, rad);
          gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
          g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        };
        g.globalAlpha = lit;
        for (const l of mid.lights) if (!l.lamp) R(g, '#ffd76a', l.x, l.y, l.w, l.h);
        g.globalAlpha = 1;
        for (const l of mid.lights) if (l.lamp) glowAt(l.x + 3, l.y + 2, 16, lit * 0.8);
        for (const l of fg.lights) glowAt(l.x, l.y, 28, lit * 0.55);
        for (const l of shipLights) glowAt(l.x, l.y, 14, lit * 0.6);
        if (pal.dark > 0.3) {
          const { x: bx, y: by } = mid.dyn.lighthouse, ang = t * 0.8, len = lv >= 2 ? 220 : 160;
          g.globalAlpha = (pal.dark - 0.3) * 0.45; g.fillStyle = '#fff3b0';
          g.beginPath(); g.moveTo(bx, by);
          g.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * 12 - 7); g.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * 12 + 7);
          g.fill(); g.globalAlpha = 1;
        }
        // đèn trời (cấp 2+) và pháo hoa (cấp 3) ban đêm
        if (lv >= 2 && pal.dark > 0.4 && rain < 0.5) {
          if (fx.lanterns.length < 18 && Math.random() < dt * 2) fx.lanterns.push({ x: W * 0.1 + Math.random() * W * 0.8, y: py - 10, v: 7 + Math.random() * 7, ph: Math.random() * 6 });
          for (const l of fx.lanterns) {
            l.y -= l.v * dt; const lx2 = Math.round(l.x + Math.sin(t * 0.8 + l.ph) * 5), ly = Math.round(l.y);
            glowAt(lx2 + 2, ly + 3, 12, 0.55, '255,170,80');
            OB(g, lx2, ly, 5, 6, '#ffb04a', '#a8401a'); R(g, '#ffe08a', lx2 + 1, ly + 1, 3, 2); R(g, '#ffd76a', lx2 + 2, ly + 6, 1, 1 + (Math.floor(t * 8 + l.ph) % 2));
          }
          fx.lanterns = fx.lanterns.filter(l => l.y > -12);
        }
        if (lv >= 3 && pal.dark > 0.45 && rain < 0.5) {
          if (Math.random() < dt * 1.4) {
            const cols = ['255,215,90', '255,110,110', '140,200,255', '200,140,255', '140,255,180'];
            const x0 = W * (0.12 + Math.random() * 0.76);
            fx.fireworks.push({ x: x0, y: hz * (0.15 + Math.random() * 0.45), y0: py - 20, age: -0.6, col: cols[Math.floor(Math.random() * cols.length)],
              col2: cols[Math.floor(Math.random() * cols.length)], n: 22 + Math.floor(Math.random() * 10) });
          }
          for (const f of fx.fireworks) {
            f.age += dt;
            if (f.age < 0) { // pháo đang bay lên
              const k = 1 + f.age / 0.6, ry = f.y0 + (f.y - f.y0) * (1 - (1 - k) * (1 - k));
              R(g, '#fff6d0', f.x, ry, 1, 3); g.globalAlpha = 0.5; R(g, '#ffb04a', f.x, ry + 3, 1, 4); g.globalAlpha = 1;
              continue;
            }
            const r = 4 + f.age * 42 * (1 - f.age * 0.25), a = Math.max(0, 1 - f.age / 1.6), drop = f.age * f.age * 10;
            glowAt(f.x, f.y, r + 14, a * 0.35, f.col);
            if (f.age < 0.12) glowAt(f.x, f.y, 26, 0.8, '255,255,230');
            for (const [rr, col, n] of [[r, f.col, f.n], [r * 0.55, f.col2, Math.round(f.n * 0.6)]]) {
              g.fillStyle = `rgba(${col},${a})`;
              for (let k = 0; k < n; k++) {
                const ang = k / n * Math.PI * 2 + rr * 0.01;
                const px = f.x + Math.cos(ang) * rr, pyy = f.y + Math.sin(ang) * rr + drop;
                g.fillRect(Math.round(px), Math.round(pyy), 2, 2);
                g.fillRect(Math.round(f.x + Math.cos(ang) * rr * 0.8), Math.round(f.y + Math.sin(ang) * rr * 0.8 + drop), 1, 1);
              }
            }
            if (a > 0.3 && Math.floor(t * 20 + f.x) % 3 === 0) { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(Math.round(f.x + (Math.random() - 0.5) * r * 2), Math.round(f.y + (Math.random() - 0.5) * r * 2 + drop), 1, 1); }
          }
          fx.fireworks = fx.fireworks.filter(f => f.age < 1.6);
        }
      }
      // mưa + sấm chớp
      if (rain > 0.02) {
        g.fillStyle = `rgba(200,220,255,${0.45 * rain})`;
        const n = Math.round(260 * rain);
        for (let i = 0; i < n; i++) {
          const x = (hash(i) * (W + 40) + t * 60) % (W + 40) - 20, y = (hash(i + 500) * H + t * (220 + hash(i + 9) * 60)) % H;
          g.fillRect(Math.round(x - (y * 0.15)), Math.round(y), 1, 4);
        }
        g.fillStyle = `rgba(230,240,255,${0.6 * rain})`;
        for (let i = 0; i < 30 * rain; i++) {
          const x = hash(i + Math.floor(t * 8) * 31) * W, y = hz + 4 + hash(i * 7 + Math.floor(t * 8)) * (H - hz - 4);
          g.fillRect(Math.round(x), Math.round(y), 2, 1);
        }
        if (rain > 0.8 && Math.random() < dt * 0.12 && fx.flash <= 0) {
          fx.flash = 0.35;
          let bx = W * (0.2 + Math.random() * 0.6), by = 0; const pts = [[bx, by]];
          while (by < hz - 6) { by += 6 + Math.random() * 8; bx += (Math.random() - 0.5) * 14; pts.push([bx, by]); }
          fx.bolt = pts;
        }
      }
      if (fx.flash > 0) {
        fx.flash -= dt;
        g.fillStyle = `rgba(235,240,255,${Math.max(0, fx.flash) * 1.2})`; g.fillRect(0, 0, W, H);
        if (fx.bolt && fx.flash > 0.15) for (let k = 1; k < fx.bolt.length; k++) line(g, fx.bolt[k - 1][0], fx.bolt[k - 1][1], fx.bolt[k][0], fx.bolt[k][1], '#ffffff');
      }
      g.drawImage(vign, 0, 0);
    };
  }

  // Chu kỳ ngày đêm + thời tiết cho sảnh: ngày 40s → hoàng hôn 8s → đêm 30s → bình minh 8s; thời tiết đổi mỗi 15s.
  class Ambient {
    constructor() {
      this.DAY = 40; this.DUSK = 8; this.NIGHT = 30; this.DAWN = 8;
      this.cycle = this.DAY + this.DUSK + this.NIGHT + this.DAWN;
      this.t = 0; this.kind = 'clear'; this.rain = 0; this.sunny = 0; this.roll = 15;
    }
    update(dt) {
      this.t += dt; this.roll -= dt;
      if (this.roll <= 0) {
        this.roll = 15;
        const r = Math.random();
        this.kind = r < 0.5 ? 'clear' : r < 0.75 ? 'sunny' : 'rain';
      }
      const k = Math.min(1, dt * 0.6);
      this.rain += ((this.kind === 'rain' ? 1 : 0) - this.rain) * k;
      this.sunny += ((this.kind === 'sunny' ? 1 : 0) - this.sunny) * k;
    }
    state() {
      const p = this.t % this.cycle;
      let tod, sunX, phase;
      if (p < this.DAY) { const k = p / this.DAY; tod = 0.15 + 0.35 * k; sunX = 0.12 + 0.6 * k; phase = 'day'; }
      else if (p < this.DAY + this.DUSK) { const k = (p - this.DAY) / this.DUSK; tod = 0.5 + 0.5 * k; sunX = 0.72 + 0.16 * k; phase = 'dusk'; }
      else if (p < this.DAY + this.DUSK + this.NIGHT) { const k = (p - this.DAY - this.DUSK) / this.NIGHT; tod = 1; sunX = 0.15 + 0.7 * k; phase = 'night'; }
      else { const k = (p - this.cycle + this.DAWN) / this.DAWN; tod = 1 - 0.85 * k; sunX = 0.04 + 0.08 * k; phase = 'dawn'; }
      return { tod, sunX, phase, kind: this.kind, weather: { rain: this.rain, sunny: this.sunny } };
    }
  }

  function attach(canvas, W, H, getOpts) {
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const draw = makeRenderer(W, H);
    let running = true;
    const t0 = performance.now();
    function frame(now) {
      if (!running) return;
      requestAnimationFrame(frame);
      try {
        if (canvas.offsetParent !== null) draw(ctx, Math.max(0, (now - t0) / 1000), getOpts());
      } catch (e) { console.error(e); }
    }
    requestAnimationFrame(frame);
    return { stop() { running = false; } };
  }
  // Vẽ một khung hình tĩnh (dùng cho ảnh xem trước các cấp cảng)
  function snapshot(canvas, W, H, opts, t = 6) {
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    makeRenderer(W, H)(ctx, t, opts);
  }
  return { attach, snapshot, Ambient };
})();
