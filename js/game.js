// Điều khiển một trận đấu: vòng đời tàu, giao dịch, bot, xếp hạng trực tiếp.
const N_SHIPS = 15;
const ARRIVE_T = 2.2, LEAVE_T = 2.2;

const Game = {
  m: null, // trạng thái trận hiện tại
  sceneLoop: null,

  start({ mode, players }) {
    const ranked = mode === 'ranked';
    const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    const rnd = mulberry32(seed + 7);
    const me = new Trader(Save.data.name, Save.data.avatar);
    const bots = players.map(p => new Bot(p.name, p.avatar, p.skill, mulberry32(Math.floor(rnd() * 1e9))));
    this.m = {
      mode, ranked, me, bots, all: [me, ...bots],
      ships: generateMatch(seed, N_SHIPS),
      idx: 0, phase: 'arrive', phaseT: 0,
      dwell: ranked ? 22 : 35,
      paused: false, ended: false, last: performance.now(),
      shipX: 999, lastSeen: {}, // giá lần cuối thấy của từng mặt hàng
      log: [], rankTimer: 0,
    };
    $('#g-mode').textContent = ranked ? 'Xếp hạng' : 'Luyện tập';
    $('#g-pause').style.display = ranked ? 'none' : '';
    $('#g-next').style.display = ranked ? 'none' : '';
    UI.show('scr-game');
    if (!this.sceneLoop) {
      const W = 390, H = 360;
      this.sceneLoop = Scene.attach($('#game-canvas'), W, H, () => {
        const m = this.m;
        if (!m) return { tod: 0 };
        const ship = m.ships[Math.min(m.idx, N_SHIPS - 1)];
        return { tod: (m.idx + this.progress()) / N_SHIPS, level: Save.data ? Save.data.harbor || 0 : 0,
          ship: { visible: true, x: this.shipX(W), color: ship.color }, player: true };
      });
    }
    this.renderShip();
    this.renderInv();
    this.renderNews();
    this.updateRank(true);
    this.loop();
  },

  progress() {
    const m = this.m;
    if (m.phase === 'arrive') return 0;
    if (m.phase === 'dock') return Math.min(1, m.phaseT / m.dwell);
    return 1;
  },
  shipX(W) {
    const m = this.m, dockX = W * 0.6;
    if (m.phase === 'arrive') { const k = Math.min(1, m.phaseT / ARRIVE_T); return W + 90 - (W + 90 - dockX) * (1 - Math.pow(1 - k, 3)); }
    if (m.phase === 'leave') { const k = Math.min(1, m.phaseT / LEAVE_T); return dockX - (dockX + 100) * k * k; }
    return dockX;
  },
  ship() { return this.m.ships[this.m.idx]; },
  canTrade() { return this.m && !this.m.ended && this.m.phase === 'dock' && !this.m.paused; },
  timeLeft() {
    const m = this.m;
    const per = ARRIVE_T + m.dwell + LEAVE_T;
    let cur = m.phase === 'arrive' ? m.phaseT : m.phase === 'dock' ? ARRIVE_T + m.phaseT : ARRIVE_T + m.dwell + m.phaseT;
    return (N_SHIPS - m.idx) * per - cur - LEAVE_T;
  },

  loop() {
    const step = now => {
      const m = this.m;
      if (!m || m.ended) return;
      const dt = Math.min(0.1, (now - m.last) / 1000);
      m.last = now;
      if (!m.paused) this.tick(dt);
      this.renderHud();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },

  tick(dt) {
    const m = this.m;
    m.phaseT += dt;
    if (m.phase === 'arrive' && m.phaseT >= ARRIVE_T) {
      m.phase = 'dock'; m.phaseT = 0;
      m.bots.forEach(b => b.plan());
      Sfx.horn();
      this.renderShip(); this.renderInv(); this.renderNews(true);
      this.banner(`Tàu ${this.ship().name} đã cập bến!`);
    } else if (m.phase === 'dock') {
      const p = m.phaseT / m.dwell;
      m.bots.forEach(b => { if (!b.acted && p >= b.actAt) b.act(this.ship(), m.idx, N_SHIPS); });
      const left = m.dwell - m.phaseT;
      if (left < 5 && Math.ceil(left) !== Math.ceil(left + dt)) Sfx.tick();
      if (m.phaseT >= m.dwell) this.depart();
    } else if (m.phase === 'leave' && m.phaseT >= LEAVE_T) {
      m.idx++; m.phase = 'arrive'; m.phaseT = 0;
      this.renderShip(); this.renderNews();
    }
    m.rankTimer += dt;
    if (m.rankTimer > 0.5) { m.rankTimer = 0; this.updateRank(); }
  },

  depart() {
    const m = this.m, ship = this.ship();
    m.bots.forEach(b => { if (!b.acted) b.act(ship, m.idx, N_SHIPS); });
    ship.goods.forEach(g => { m.lastSeen[g] = ship.prices[g]; });
    if (UI.hasModal() && $('.modal.trade')) { UI.closeModal(); UI.toast('Tàu đã rời bến, giao dịch bị hủy!', 'bad'); }
    if (m.idx === N_SHIPS - 1) return this.finish();
    m.phase = 'leave'; m.phaseT = 0;
    this.banner(`Tàu ${ship.name} rời bến... tàu tiếp theo đang tới`);
    this.renderShip(); this.renderInv();
  },

  // ---------- Hiển thị ----------
  renderHud() {
    const m = this.m, ship = this.ship();
    $('#g-ship').textContent = `${m.idx + 1}/${N_SHIPS}`;
    $('#g-total').textContent = mmss(this.timeLeft());
    $('#g-shipname').textContent = `Tàu ${ship.name}`;
    let pct = 0, txt = '';
    if (m.phase === 'arrive') { txt = 'Tàu đang cập bến...'; pct = 1; }
    else if (m.phase === 'dock') { pct = 1 - m.phaseT / m.dwell; txt = `Rời bến sau ${mmss(m.dwell - m.phaseT)}`; }
    else { txt = 'Đã rời bến'; pct = 0; }
    if (m.paused) txt = '⏸ Đang tạm dừng';
    $('#g-bar').style.width = (pct * 100).toFixed(1) + '%';
    $('#g-bar').classList.toggle('low', m.phase === 'dock' && m.dwell - m.phaseT < 5);
    $('#g-depart-txt').textContent = txt;
  },

  renderShip() {
    const m = this.m, ship = this.ship(), box = $('#g-shipgoods');
    if (m.phase !== 'dock') {
      box.innerHTML = `<div class="empty">${m.phase === 'arrive' ? '⛵ Tàu đang cập bến...' : '🌊 Đang chờ chuyến tàu tiếp theo...'}</div>`;
      return;
    }
    box.innerHTML = ship.goods.map((g, k) => {
      const G = GOODS[g], p = ship.prices[g], prev = m.lastSeen[g];
      let trend = '';
      if (prev) {
        const r = p / prev;
        trend = r > 1.05 ? `<span class="trend up">▲${Math.round((r - 1) * 100)}%</span>` : r < 0.95 ? `<span class="trend down">▼${Math.round((1 - r) * 100)}%</span>` : '<span class="trend">＝</span>';
      } else trend = '<span class="trend new">mới</span>';
      return `<button class="card" data-g="${g}" title="Phím ${k + 1}">
        <div class="nm">${G.name}</div><div class="ic">${G.icon}</div>
        <div class="pr"><i class="coin"></i>${fmt(p)}</div>${trend}<span class="key">${k + 1}</span></button>`;
    }).join('');
    box.querySelectorAll('.card').forEach(c => c.onclick = () => this.openTrade(+c.dataset.g, 'buy'));
  },

  renderInv() {
    const m = this.m, me = m.me, ship = this.ship(), box = $('#g-inv');
    $('#g-cap').textContent = `${me.used()}/${me.cap}`;
    $('#g-cash').textContent = fmt(me.cash);
    const keys = Object.keys(me.inv).map(Number).sort((a, b) => a - b);
    if (!keys.length) { box.innerHTML = '<div class="empty">Kho trống. Bấm vào hàng trên tàu để mua.</div>'; return; }
    const docked = m.phase === 'dock';
    box.innerHTML = keys.map(g => {
      const G = GOODS[g], it = me.inv[g];
      let sale = '';
      if (docked) {
        const listed = ship.goods.includes(g), sp = me.sellPrice(ship, g);
        const pc = Math.round((sp / it.avg - 1) * 100);
        sale = listed
          ? `<div class="sp ${pc >= 0 ? 'up' : 'down'}">Bán: ${fmt(sp)} (${pc >= 0 ? '+' : ''}${pc}%)</div>`
          : `<div class="sp off">Tàu không mua · 25%</div>`;
      }
      return `<button class="card inv" data-g="${g}">
        <div class="nm">${G.name}</div><div class="ic">${G.icon}<span class="qty">${it.q}</span></div>
        <div class="avg">Giá vốn <i class="coin"></i>${fmt(it.avg)}</div>${sale}</button>`;
    }).join('');
    box.querySelectorAll('.card').forEach(c => c.onclick = () => this.openTrade(+c.dataset.g, 'sell'));
  },

  renderNews(fresh) {
    const m = this.m, ship = this.ship(), box = $('#g-news');
    if (m.phase !== 'dock') { box.innerHTML = ''; return; }
    let html = '';
    if (ship.hot) html += `<div class="news hot"><div class="nh">🔥 Tin đồn <small>(có thể ảnh hưởng tàu sau)</small></div><p>${ship.hot.text}</p></div>`;
    html += `<div class="news daily"><div class="nh">📰 Tin tức hôm nay</div>${ship.daily.map(d => `<p>${d.text}</p>`).join('')}</div>`;
    box.innerHTML = html;
    if (fresh) {
      Sfx.news();
      box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
      const entry = { ship: m.idx + 1, name: ship.name, hot: ship.hot && ship.hot.text, daily: ship.daily.map(d => d.text) };
      if (!m.log.find(l => l.ship === entry.ship)) m.log.push(entry);
    }
  },

  banner(text) {
    const b = $('#g-banner');
    b.textContent = text;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  },

  standings() {
    return this.m.all.map(t => ({ t, w: t.worth() })).sort((a, b) => b.w - a.w);
  },
  updateRank(force) {
    const st = this.standings();
    const r = st.findIndex(s => s.t === this.m.me) + 1;
    $('#g-rank').textContent = `#${r}/${st.length}`;
    if (force) return;
    const open = $('.modal.leader');
    if (open) open.querySelector('.lb-list').innerHTML = this.leaderRows(st);
  },
  leaderRows(st) {
    return st.map((s, i) => `<div class="lb-row ${s.t === this.m.me ? 'me' : ''}">
      <span class="pos p${i + 1}">${i + 1}</span><span class="ava">${s.t.avatar}</span>
      <span class="nm">${esc(s.t.name)}${s.t === this.m.me ? ' <em>BẠN</em>' : ''}</span>
      <span class="sc"><i class="coin"></i>${fmt(s.w)}</span></div>`).join('');
  },
  openLeader() {
    Sfx.click();
    const el = UI.modal(`<h3>🏆 Xếp hạng hiện tại</h3><p class="hint">Điểm = tiền mặt + giá vốn hàng trong kho.</p><div class="lb-list"></div>`, { cls: 'leader' });
    el.querySelector('.lb-list').innerHTML = this.leaderRows(this.standings());
  },
  openLog() {
    Sfx.click();
    const log = this.m.log.slice().reverse();
    UI.modal(`<h3>📰 Nhật ký tin tức</h3><div class="log-list">${log.length ? log.map(l => `
      <div class="log-item"><b>Tàu ${l.ship} · ${l.name}</b>
      ${l.hot ? `<p class="h">🔥 ${l.hot}</p>` : ''}${l.daily.map(d => `<p>📰 ${d}</p>`).join('')}</div>`).join('') : '<p class="hint">Chưa có tin nào.</p>'}</div>`, { cls: 'wide' });
  },

  // ---------- Giao dịch ----------
  openTrade(g, kind) {
    if (!this.canTrade()) { Sfx.error(); UI.toast('Chưa có tàu cập bến để giao dịch!', 'bad'); return; }
    Sfx.click();
    const m = this.m, me = m.me, ship = this.ship(), G = GOODS[g];
    const isBuy = kind === 'buy';
    const listed = ship.goods.includes(g);
    const price = isBuy ? ship.prices[g] : me.sellPrice(ship, g);
    const max = isBuy ? me.maxBuy(ship, g) : me.qty(g);
    const own = me.inv[g];
    const el = UI.modal(`
      <h3>${isBuy ? '＋ Mua hàng' : '－ Bán hàng'}</h3>
      <div class="tr-item"><div class="ic">${G.icon}</div><div>
        <b>${G.name}</b><div class="hint">Đang có: ${me.qty(g)}${own ? ` · Giá vốn: ${fmt(own.avg)}` : ''}</div></div>
        <div class="tr-price">Đơn giá<br><b><i class="coin"></i>${fmt(price)}</b></div></div>
      ${!isBuy && !listed ? '<div class="warn">⚠ Tàu này không thu mua mặt hàng này, chỉ bán được 25% giá!</div>' : ''}
      ${isBuy && max === 0 ? `<div class="warn">⚠ ${me.free() <= 0 ? 'Kho đã đầy!' : 'Không đủ tiền!'}</div>` : ''}
      <div class="tr-ctrl">
        <button class="sb" data-d="-10">−10</button><button class="sb" data-d="-1">−</button>
        <input type="range" id="tr-range" min="0" max="${max}" value="${max ? Math.min(max, isBuy ? Math.max(1, Math.floor(max / 2)) : max) : 0}">
        <button class="sb" data-d="1">+</button><button class="sb" data-d="10">+10</button>
        <button class="sb max" data-d="max">MAX</button>
        <input type="number" id="tr-num" min="0" max="${max}">
      </div>
      <div class="tr-sum" id="tr-sum"></div>
      <button class="btn ${isBuy ? 'btn-gold' : 'btn-teal'} big" id="tr-ok">${isBuy ? 'Mua vào' : 'Bán ra'}</button>
      <div class="hint center">Enter: xác nhận · Esc: đóng · ←/→: điều chỉnh</div>`, { cls: 'trade' });
    const range = el.querySelector('#tr-range'), num = el.querySelector('#tr-num'), sum = el.querySelector('#tr-sum');
    const sync = v => {
      v = Math.max(0, Math.min(max, Math.floor(+v || 0)));
      range.value = v; num.value = v;
      const total = v * price;
      const cash = isBuy ? me.cash - total : me.cash + total;
      const used = me.used() + (isBuy ? v : -v);
      let pl = '';
      if (!isBuy && own && v) { const d = (price - own.avg) * v; pl = ` · Lãi/lỗ: <b class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : ''}${fmt(d)}</b>`; }
      sum.innerHTML = `Số lượng: <b>${v}</b> · Tổng: <b><i class="coin"></i>${fmt(total)}</b>${pl}<br><span class="hint">Sau giao dịch: tiền ${fmt(cash)} · kho ${used}/${me.cap}</span>`;
    };
    sync(range.value);
    range.oninput = () => sync(range.value);
    num.oninput = () => sync(num.value);
    el.querySelectorAll('.sb').forEach(b => b.onclick = () => { Sfx.click(); sync(b.dataset.d === 'max' ? max : +range.value + +b.dataset.d); });
    const ok = () => {
      const q = +range.value;
      if (!this.canTrade()) return UI.closeModal();
      if (q <= 0) { Sfx.error(); return; }
      const done = isBuy ? me.buy(ship, g, q) : me.sell(ship, g, q);
      if (!done) { Sfx.error(); UI.toast('Giao dịch thất bại!', 'bad'); return; }
      isBuy ? Sfx.buy() : Sfx.sell();
      UI.toast(`${isBuy ? 'Đã mua' : 'Đã bán'} ${q} ${G.name} (${fmt(q * price)} xu)`, isBuy ? '' : 'good');
      UI.closeModal();
      this.renderInv(); this.updateRank();
    };
    el.querySelector('#tr-ok').onclick = ok;
    el.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); ok(); }
      if (e.key === 'ArrowRight' && e.target !== num) sync(+range.value + 1);
      if (e.key === 'ArrowLeft' && e.target !== num) sync(+range.value - 1);
    };
    el.tabIndex = -1;
    el.focus();
  },

  expand() {
    const me = this.m.me, c = me.expandCost();
    Sfx.click();
    const el = UI.modal(`<h3>📦 Nâng cấp kho</h3><p>Tăng sức chứa thêm <b>50</b> (hiện tại ${me.cap}).</p>
      <p>Chi phí: <b><i class="coin"></i>${fmt(c)}</b> — chi phí sẽ trừ vào điểm cuối trận.</p>
      <button class="btn btn-gold big" id="ex-ok">Nâng cấp</button>`);
    el.querySelector('#ex-ok').onclick = () => {
      if (!me.expand()) { Sfx.error(); UI.toast('Không đủ tiền!', 'bad'); return; }
      Sfx.buy(); UI.closeModal(); UI.toast(`Kho đã nâng lên ${me.cap}!`, 'good');
      this.renderInv(); this.updateRank();
    };
  },

  // ---------- Kết thúc ----------
  finish() {
    const m = this.m;
    m.ended = true;
    UI.closeModal();
    const lastShip = this.ship();
    const liquidated = m.me.liquidate(lastShip);
    m.bots.forEach(b => b.liquidate(lastShip));
    const st = this.standings();
    const rank = st.findIndex(s => s.t === m.me) + 1;
    const score = m.me.worth();
    const d = Save.data;
    let delta = 0, goldRank = 0, goldBonus = 0;
    const oldTier = tierOf(d.points);
    if (m.ranked) {
      delta = RANK_POINTS[rank - 1];
      goldRank = RANK_GOLD[rank - 1];
      goldBonus = bonusGold(score);
      d.points = Math.max(0, d.points + delta);
      d.gold += goldRank + goldBonus;
      d.matches++; if (rank === 1) d.wins++;
    }
    const newBest = score > d.best && score > START_CASH;
    if (newBest) d.best = score;
    d.history.unshift({ at: new Date().toLocaleString('vi-VN'), mode: m.mode, rank, of: st.length, score, delta });
    d.history = d.history.slice(0, 30);
    Save.store();
    rank <= 3 ? Sfx.win() : Sfx.lose();
    Lobby.lastResult = { rank, of: st.length, score, ranked: m.ranked, tierUp: tierOf(d.points).index > oldTier.index ? tierOf(d.points) : null };
    Lobby.showResult({ st, rank, score, delta, goldRank, goldBonus, newBest, liquidated, ranked: m.ranked, me: m.me });
  },

  leave() {
    const m = this.m;
    Sfx.click();
    const el = UI.modal(`<h3>Rời trận?</h3><p>${m.ranked ? 'Rời trận xếp hạng sẽ bị tính <b>hạng chót</b> và mất lượt.' : 'Tiến trình luyện tập sẽ không được lưu.'}</p>
      <div class="row-btns"><button class="btn btn-cream" id="lv-no">Ở lại</button><button class="btn btn-red" id="lv-yes">Rời trận</button></div>`);
    el.querySelector('#lv-no').onclick = () => UI.closeModal();
    el.querySelector('#lv-yes').onclick = () => {
      m.ended = true;
      UI.closeModal();
      if (m.ranked) {
        const d = Save.data;
        d.points = Math.max(0, d.points + RANK_POINTS[7]); d.matches++;
        d.history.unshift({ at: new Date().toLocaleString('vi-VN'), mode: 'ranked', rank: 8, of: 8, score: 0, delta: RANK_POINTS[7], left: true });
        Save.store();
      }
      Lobby.enter();
    };
  },

  bind() {
    $('#g-leave').onclick = () => this.m && !this.m.ended && this.leave();
    $('#g-rankbtn').onclick = () => this.openLeader();
    $('#g-log').onclick = () => this.openLog();
    $('#g-expand').onclick = () => this.m && !this.m.ended && this.expand();
    $('#g-sound').onclick = () => Lobby.toggleSound();
    $('#g-pause').onclick = () => {
      const m = this.m; if (!m || m.ranked) return;
      m.paused = !m.paused; $('#g-pause').textContent = m.paused ? '▶' : '⏸';
    };
    $('#g-next').onclick = () => {
      const m = this.m;
      if (m && m.phase === 'dock' && !m.paused) { Sfx.click(); this.depart(); }
    };
    document.addEventListener('keydown', e => {
      if (!$('#scr-game').classList.contains('active') || UI.hasModal()) return;
      const k = +e.key;
      if (k >= 1 && k <= 9) {
        const g = this.canTrade() && this.ship().goods[k - 1];
        if (g !== undefined && g !== false) this.openTrade(g, 'buy');
      }
    });
  },
};
Game.bind();
