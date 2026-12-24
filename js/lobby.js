// Kênh chat giả lập: nhiều người, hội thoại, thông báo hệ thống, phản hồi người chơi.
const Chat = {
  users: [],
  timer: null,
  typingTimer: null,
  convoBusy: false,
  recent: [], // người vừa nói gần đây (để nhắc tên)
  COLORS: ['#ffd76a', '#7fd6ff', '#ffa07a', '#b9f27c', '#e3a6ff', '#ffb3c7', '#9ef0e0', '#ffcf8a'],

  init() {
    const r = Math.random;
    const set = new Set(BOT_NAMES);
    while (set.size < 80) {
      const a = NAME_PARTS_A[Math.floor(r() * NAME_PARTS_A.length)], b = NAME_PARTS_B[Math.floor(r() * NAME_PARTS_B.length)];
      set.add(a + b + (r() < 0.35 ? Math.floor(r() * 99) : ''));
    }
    this.users = [...set].map(name => ({ name, avatar: AVATARS[Math.floor(r() * AVATARS.length)] }));
  },
  rndUser(except = []) {
    let u;
    do { u = this.users[Math.floor(Math.random() * this.users.length)]; } while (except.includes(u));
    return u;
  },
  color(name) { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return this.COLORS[h % this.COLORS.length]; },

  add(html, cls = '') {
    const log = $('#chat-log');
    const div = document.createElement('div');
    div.className = 'msg ' + cls;
    div.innerHTML = html;
    log.appendChild(div);
    while (log.children.length > 60) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  },
  // Định dạng nội dung: "@" ở đầu thay bằng tên được nhắc, tô sáng nếu nhắc người chơi
  text(t, mention) {
    t = esc(t);
    if (mention) {
      const me = mention === Save.data.name;
      t = t.replace('@', `<b class="mention ${me ? 'me' : ''}">@${esc(mention)}</b>`);
    }
    return t;
  },
  say(user, t, mention) {
    this.add(`<span class="who" style="color:${this.color(user.name)}">${user.avatar} ${esc(user.name)}:</span> ${this.text(t, mention)}`,
      mention === Save.data.name ? 'to-me' : '');
    this.recent = [user, ...this.recent.filter(u => u !== user)].slice(0, 6);
  },
  // Hiện "đang nhập..." một chút rồi mới gửi
  sayTyped(user, t, mention, delay = 600 + Math.random() * 900) {
    $('#chat-typing').textContent = `${user.name} đang nhập...`;
    clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => { $('#chat-typing').textContent = ''; }, delay + 50);
    setTimeout(() => this.say(user, t, mention), delay);
  },
  system(t, cls = 'sys') { this.add(`<span class="${cls}">${t}</span>`); },

  start() {
    if (this.timer) return;
    if (!$('#chat-log').children.length) {
      this.system(`📢 Chào mừng ${esc(Save.data.name)} đến Bến Cảng! Chúc buôn may bán đắt.`);
      for (let i = 0; i < 6; i++) this.say(this.rndUser(), pickArr(CHAT_LINES));
    }
    const loop = () => {
      this.next();
      const lull = Math.random() < 0.12;
      this.timer = setTimeout(loop, lull ? 5000 + Math.random() * 4000 : 900 + Math.random() * 3000);
    };
    this.timer = setTimeout(loop, 1200);
  },
  stop() { clearTimeout(this.timer); this.timer = null; },

  next() {
    const r = Math.random();
    if (r < 0.5) this.sayTyped(this.rndUser(), pickArr(CHAT_LINES));
    else if (r < 0.65 && this.recent.length) {
      const target = pickArr(this.recent), u = this.rndUser([target]);
      this.sayTyped(u, pickArr(CHAT_GENERIC_REPLIES), target.name);
    } else if (r < 0.8 && !this.convoBusy) this.convo();
    else if (r < 0.92) this.randomAnnounce();
    else this.burst();
  },
  convo() {
    this.convoBusy = true;
    const script = pickArr(CHAT_CONVOS);
    const roles = {};
    let t = 0;
    script.forEach(([role, line], i) => {
      if (!roles[role]) roles[role] = this.rndUser(Object.values(roles));
      t += i === 0 ? 0 : 1300 + Math.random() * 2200;
      setTimeout(() => {
        if (!this.timer) return;
        this.sayTyped(roles[role], line, undefined, 500);
        if (i === script.length - 1) this.convoBusy = false;
      }, t);
    });
    setTimeout(() => { this.convoBusy = false; }, t + 3000);
  },
  burst() {
    const hype = ['🔥🔥🔥', 'gg', 'x10 luôn', 'kkk', 'đỉnh', '😂', 'ae vào trận', '👍'];
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) setTimeout(() => this.timer && this.say(this.rndUser(), pickArr(hype)), i * 350);
  },
  randomAnnounce() {
    const u = this.rndUser(), r = Math.random();
    if (r < 0.45) {
      this.system(`🏆 <b>${esc(u.name)}</b> vừa giành TOP 1 với <b>${fmt(150000 + Math.random() * 800000)}</b> xu!`, 'sys win');
      if (Math.random() < 0.6) this.sayTyped(this.rndUser([u]), pickArr(['gg @', '@ đỉnh quá', '@ khao đi', '@ chỉ mình với']), u.name, 1200);
    } else if (r < 0.75) {
      const a = pickArr(AVATAR_SHOP.slice(1));
      this.system(`🎨 <b>${esc(u.name)}</b> vừa mở khóa chân dung ${a.icon} ${a.name}!`, 'sys unlock');
    } else if (r < 0.92) {
      const t = pickArr(TIERS.slice(2));
      this.system(`⬆️ <b>${esc(u.name)}</b> vừa thăng bậc ${t.icon} ${t.name}!`, 'sys');
    } else this.system(pickArr(['📢 Mùa giải sắp kết thúc, tranh thủ leo hạng nào!', '📢 Mẹo: ' + pickArr(TIPS), '📢 Cửa hàng có chân dung mới, ghé xem nhé!']));
  },

  // Người chơi nhắn: vài người sẽ trả lời theo từ khóa
  userSay(t) {
    const me = { name: Save.data.name, avatar: Save.data.avatar };
    this.add(`<span class="who me">${me.avatar} ${esc(me.name)}:</span> ${esc(t)}`, 'mine');
    const low = t.toLowerCase();
    const rule = CHAT_REPLIES.find(x => x.keys.some(k => low.includes(k)));
    const lines = rule ? rule.lines : CHAT_GENERIC_REPLIES;
    const n = rule ? 1 + (Math.random() < 0.5) + (Math.random() < 0.2) : (Math.random() < 0.7 ? 1 : 0);
    const used = [];
    for (let i = 0; i < n; i++) {
      const u = this.rndUser(used); used.push(u);
      setTimeout(() => this.sayTyped(u, pickArr(lines), me.name), 600 + i * 1400 + Math.random() * 800);
    }
  },
  // Khi người chơi quay lại sảnh sau trận
  onReturn(res) {
    if (!res) return;
    const name = Save.data.name;
    if (res.ranked) {
      this.system(`📢 <b>${esc(name)}</b> vừa về hạng <b>#${res.rank}/${res.of}</b> với ${fmt(res.score)} xu.`, res.rank === 1 ? 'sys win' : 'sys');
      if (res.tierUp) this.system(`⬆️ <b>${esc(name)}</b> vừa thăng bậc ${res.tierUp.icon} ${res.tierUp.name}!`, 'sys win');
      const lines = res.rank === 1 ? ['gg @ 🔥', '@ top 1 đỉnh quá', 'chúc mừng @ 🎉', '@ khao đi bạn ơi', '@ chỉ bài với']
        : res.rank <= 3 ? ['gg @', '@ ngon đó', '@ suýt top 1 rồi'] : ['@ ván sau gỡ nha', 'cố lên @ 💪', '@ bot gắt lắm'];
      const n = res.rank === 1 ? 3 : res.rank <= 3 ? 2 : 1;
      const used = [];
      for (let i = 0; i < n; i++) { const u = this.rndUser(used); used.push(u); setTimeout(() => this.sayTyped(u, pickArr(lines), name), 1200 + i * 1500); }
    }
  },
  onUnlock(a) {
    this.system(`🎨 <b>${esc(Save.data.name)}</b> vừa mở khóa chân dung ${a.icon} ${a.name}!`, 'sys unlock');
    setTimeout(() => this.sayTyped(this.rndUser(), pickArr(['đẹp đó @', '@ chất quá', 'mình cũng thích con đó @', '@ hợp ghê']), Save.data.name), 1000);
  },
};
const pickArr = a => a[Math.floor(Math.random() * a.length)];

// Đăng nhập, sảnh chờ, cửa hàng, ghép trận, màn kết quả.
const Lobby = {
  onlineTimer: null,
  queue: null,
  lastResult: null,

  ambient: new Scene.Ambient(),
  ambLast: performance.now(),

  init() {
    Scene.attach($('#bg-canvas'), 480, 270, () => this.sceneOpts());
    Chat.init();
    this.bind();
    Save.init();
    const remembered = Save.sessionUser();
    if (remembered && Save.accounts[remembered]) { Save.open(remembered); Sfx.setMuted(!!Save.data.muted); this.enter(); }
    else this.showLogin();
  },
  harborLevel() { return Save.data ? Save.data.harbor || 0 : 0; },
  // Cảnh sảnh: chu kỳ ngày đêm + thời tiết ngẫu nhiên, cảng theo cấp đã nâng
  sceneOpts() {
    const now = performance.now();
    this.ambient.update(Math.min(0.1, (now - this.ambLast) / 1000));
    this.ambLast = now;
    const s = this.ambient.state(), lv = this.harborLevel();
    this.updateWeatherChip(s);
    return { tod: s.tod, sunX: s.sunX, weather: s.weather, level: lv,
      ship: { visible: true, x: 480 * 0.47, color: HARBOR_LEVELS[lv].ship, deco: lv }, player: true, crowd: true };
  },
  updateWeatherChip(s) {
    const key = s.phase + s.kind;
    if (this._wkey === key) return;
    this._wkey = key;
    const phase = { day: '☀️ Ban ngày', dusk: '🌇 Hoàng hôn', night: '🌙 Ban đêm', dawn: '🌅 Bình minh' }[s.phase];
    const night = s.phase === 'night';
    const kind = { clear: night ? 'Trời trong' : 'Trời quang', sunny: night ? 'Trời trong' : 'Nắng đẹp', rain: '🌧️ Mưa rào' }[s.kind];
    const el = $('#lb-weather');
    if (el) el.textContent = `${phase} · ${kind}`;
  },

  // ---------- Đăng nhập / đăng ký ----------
  showLogin() {
    UI.closeModal();
    UI.show('scr-login');
    this.authTab('login');
    $('#li-user').value = Save.lastUser();
    $('#li-pass').value = '';
    $('#li-err').textContent = '';
    $('#li-known').innerHTML = Save.users().length
      ? 'Tài khoản trên máy: ' + Save.users().map(u => `<button type="button" class="chip" data-u="${esc(u)}">${Save.accounts[u].data.avatar} ${esc(u)}</button>`).join('')
      : '';
    $$('#li-known .chip').forEach(c => c.onclick = () => { Sfx.click(); $('#li-user').value = c.dataset.u; $('#li-pass').value = ''; $('#li-pass').focus(); });
    setTimeout(() => ($('#li-user').value ? $('#li-pass') : $('#li-user')).focus(), 60);
  },
  authTab(tab) {
    $$('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    $('#form-login').style.display = tab === 'login' ? '' : 'none';
    $('#form-register').style.display = tab === 'register' ? '' : 'none';
    $('#li-err').textContent = $('#rg-err').textContent = '';
  },
  authError(id, msg) {
    Sfx.error();
    const el = $(id);
    el.textContent = '⚠ ' + msg;
    const card = $('.auth-card');
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
  },
  submitLogin() {
    const err = Save.login($('#li-user').value, $('#li-pass').value, $('#li-remember').checked);
    if (err) { this.authError('#li-err', err); $('#li-pass').value = ''; $('#li-pass').focus(); return; }
    this.afterAuth(`Chào mừng trở lại, ${Save.data.name}!`);
  },
  submitRegister() {
    const err = Save.register($('#rg-user').value, $('#rg-name').value, $('#rg-pass').value, $('#rg-pass2').value);
    if (err) { this.authError('#rg-err', err); return; }
    ['#rg-user', '#rg-name', '#rg-pass', '#rg-pass2'].forEach(s => { $(s).value = ''; });
    this.afterAuth(`Tạo tài khoản thành công! Chào ${Save.data.name} 🎉`);
  },
  afterAuth(msg) {
    Sfx.found();
    Sfx.setMuted(!!Save.data.muted);
    $('#chat-log').innerHTML = '';
    this.enter();
    UI.toast(msg, 'good');
  },
  logout() {
    Sfx.click();
    this.stopLobbyTimers();
    Save.logout();
    this.showLogin();
  },
  openProfile() {
    Sfx.click();
    const d = Save.data, t = tierOf(d.points);
    const el = UI.modal(`<h3>✏️ Hồ sơ thuyền trưởng</h3>
      <div class="pf-card"><div class="pf-ava big">${d.avatar}</div>
        <div><b>${esc(d.name)}</b><br><span class="hint">Tài khoản: ${esc(Save.user)} · ${t.icon} ${t.name} (${d.points} điểm)</span><br>
        <span class="hint">Đổi chân dung trong 🛍️ Cửa hàng.</span></div></div>
      <label class="lbl">Tên thuyền trưởng</label>
      <div class="row-inline"><input id="pf-name" class="inp" maxlength="16" value="${esc(d.name)}"><button class="btn btn-gold" id="pf-save">Lưu</button></div>
      <label class="lbl">Đổi mật khẩu</label>
      <div class="row-inline"><input id="pf-old" class="inp" type="password" placeholder="Mật khẩu cũ">
        <input id="pf-new" class="inp" type="password" placeholder="Mật khẩu mới"><button class="btn btn-cream" id="pf-pass">Đổi</button></div>
      <div class="row-btns"><button class="btn btn-red" id="pf-logout">⏻ Đăng xuất</button></div>`, { cls: 'wide' });
    el.querySelector('#pf-save').onclick = () => {
      const n = el.querySelector('#pf-name').value.trim();
      if (n.length < 2) { Sfx.error(); UI.toast('Tên cần ít nhất 2 ký tự!', 'bad'); return; }
      d.name = n; Save.store(); this.renderProfile(); Sfx.buy(); UI.toast('Đã lưu tên mới!', 'good');
    };
    el.querySelector('#pf-pass').onclick = () => {
      const err = Save.changePass(el.querySelector('#pf-old').value, el.querySelector('#pf-new').value);
      if (err) { Sfx.error(); UI.toast(err, 'bad'); return; }
      Sfx.buy(); UI.toast('Đã đổi mật khẩu!', 'good');
      el.querySelector('#pf-old').value = el.querySelector('#pf-new').value = '';
    };
    el.querySelector('#pf-logout').onclick = () => this.logout();
  },

  enter() {
    Save.refreshDay();
    UI.closeModal();
    UI.show('scr-lobby');
    this.renderProfile();
    this.startLobbyTimers();
    Chat.start();
    Chat.onReturn(this.lastResult);
    this.lastResult = null;
  },
  renderProfile() {
    const d = Save.data, t = tierOf(d.points);
    $('#lb-ava').textContent = d.avatar;
    $('#lb-name').textContent = d.name;
    $('#lb-tier').innerHTML = `${t.icon} ${t.name} · <b>${d.points}</b> điểm`;
    $('#lb-gold').textContent = fmt(d.gold);
    $('#lb-best').textContent = fmt(d.best);
    $('#lb-matches').textContent = d.matches;
    $('#lb-wins').textContent = d.wins;
    $('#lb-left').textContent = d.rankedLeft;
    $('#lb-ranked').disabled = d.rankedLeft <= 0;
    $('#lb-shop-dot').style.display = this.canAffordNew() ? '' : 'none';
    const hl = d.harbor || 0, nextH = HARBOR_LEVELS[hl + 1];
    $('#lb-harbor-lv').textContent = `Cấp ${hl}`;
    $('#lb-harbor-dot').style.display = nextH && d.gold >= nextH.cost ? '' : 'none';
    $('#lb-sound').textContent = $('#g-sound').textContent = Sfx.isMuted() ? '🔇' : '🔊';
  },
  canAffordNew() {
    const d = Save.data;
    return AVATAR_SHOP.some(a => !d.unlocked.includes(a.icon) && d.gold >= a.price);
  },
  toggleSound() {
    Sfx.setMuted(!Sfx.isMuted());
    Save.data.muted = Sfx.isMuted(); Save.store();
    $('#lb-sound').textContent = $('#g-sound').textContent = Sfx.isMuted() ? '🔇' : '🔊';
    Sfx.click();
  },

  startLobbyTimers() {
    clearInterval(this.onlineTimer);
    let online = 140 + Math.floor(Math.random() * 120);
    const tick = () => { online = Math.max(80, online + Math.floor(Math.random() * 9) - 4); $('#lb-online').textContent = online; };
    tick();
    this.onlineTimer = setInterval(tick, 3000);
    this.seasonTick();
  },
  stopLobbyTimers() { clearInterval(this.onlineTimer); Chat.stop(); },
  seasonTick() {
    const now = new Date(), end = new Date(now);
    end.setDate(now.getDate() + ((7 - now.getDay()) % 7)); end.setHours(23, 59, 59, 0);
    const s = (end - now) / 1000;
    $('#lb-season').textContent = `${Math.floor(s / 86400)} ngày ${String(Math.floor(s % 86400 / 3600)).padStart(2, '0')}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    clearTimeout(this.seasonTimer);
    if ($('#scr-lobby').classList.contains('active')) this.seasonTimer = setTimeout(() => this.seasonTick(), 1000);
  },
  sendChat() {
    const inp = $('#chat-inp'), t = inp.value.trim();
    if (!t) return;
    inp.value = '';
    Chat.userSay(t);
  },

  // ---------- Cửa hàng chân dung ----------
  openShop() {
    const d = Save.data;
    const el = UI.modal(`<h3>🛍️ Cửa hàng chân dung</h3>
      <div class="shop-bal">Bạn có <i class="gold"></i><b>${fmt(d.gold)}</b> vàng · Đã mở khóa <b>${d.unlocked.length}/${AVATAR_SHOP.length}</b></div>
      <div class="shop-grid">${AVATAR_SHOP.map((a, i) => {
        const own = d.unlocked.includes(a.icon), using = d.avatar === a.icon;
        const btn = using ? '<button class="sh-btn using" disabled>Đang dùng</button>'
          : own ? `<button class="sh-btn use" data-i="${i}">Sử dụng</button>`
          : `<button class="sh-btn buy ${d.gold < a.price ? 'poor' : ''}" data-i="${i}"><i class="gold"></i>${a.price}</button>`;
        return `<div class="shop-card ${own ? 'own' : 'locked'} ${using ? 'using' : ''}">
          <div class="ic">${a.icon}${own ? '' : '<span class="lock">🔒</span>'}</div><div class="nm">${a.name}</div>${btn}</div>`;
      }).join('')}</div>
      <div class="shop-soon"><b>✨ Chân dung cao cấp</b> <span class="hint">— sắp ra mắt</span>
        <div class="soon-row"><div>❔</div><div>❔</div><div>❔</div></div></div>
      <p class="hint center">Nhận vàng bằng cách thi đấu xếp hạng: thưởng theo hạng + thưởng theo tài sản tích lũy.</p>`, { cls: 'wide shop' });
    el.querySelectorAll('.sh-btn.use').forEach(b => b.onclick = () => {
      Sfx.click();
      d.avatar = AVATAR_SHOP[+b.dataset.i].icon; Save.store();
      this.renderProfile(); this.openShop();
    });
    el.querySelectorAll('.sh-btn.buy').forEach(b => b.onclick = () => this.confirmBuy(AVATAR_SHOP[+b.dataset.i]));
  },
  confirmBuy(a) {
    const d = Save.data;
    if (d.gold < a.price) { Sfx.error(); UI.toast(`Cần thêm ${fmt(a.price - d.gold)} vàng nữa!`, 'bad'); return; }
    Sfx.click();
    const el = UI.modal(`<h3>Mở khóa chân dung?</h3>
      <div class="buy-preview"><div class="ic">${a.icon}</div><b>${a.name}</b></div>
      <p class="center">Giá: <i class="gold"></i><b>${a.price}</b> vàng · Còn lại sau khi mua: <b>${fmt(d.gold - a.price)}</b></p>
      <div class="row-btns"><button class="btn btn-cream" id="bu-no">Để sau</button><button class="btn btn-gold" id="bu-yes">Mở khóa</button></div>`,
      { onClose: () => setTimeout(() => !UI.hasModal() && $('#scr-lobby').classList.contains('active') && this.openShop(), 0) });
    el.querySelector('#bu-no').onclick = () => UI.closeModal();
    el.querySelector('#bu-yes').onclick = () => {
      if (d.gold < a.price || d.unlocked.includes(a.icon)) return;
      d.gold -= a.price;
      d.unlocked.push(a.icon);
      d.avatar = a.icon;
      Save.store();
      Sfx.win();
      UI.toast(`Đã mở khóa ${a.icon} ${a.name}!`, 'good');
      Chat.onUnlock(a);
      this.renderProfile();
      UI.closeModal();
    };
  },

  // ---------- Nâng cấp Cảng & Đảo ----------
  openHarbor() {
    const d = Save.data, cur = d.harbor || 0;
    const el = UI.modal(`<h3>🏝️ Nâng cấp Cảng & Đảo</h3>
      <div class="shop-bal">Bạn có <i class="gold"></i><b>${fmt(d.gold)}</b> vàng · Cấp hiện tại: <b>${HARBOR_LEVELS[cur].icon} ${HARBOR_LEVELS[cur].name}</b></div>
      <div class="harbor-grid">${HARBOR_LEVELS.map((L, i) => {
        const owned = i <= cur, next = i === cur + 1;
        const btn = i === cur ? '<button class="sh-btn using" disabled>Đang sử dụng</button>'
          : owned ? '<button class="sh-btn using" disabled>Đã sở hữu</button>'
          : next ? `<button class="sh-btn buy ${d.gold < L.cost ? 'poor' : ''}" data-i="${i}"><i class="gold"></i>${fmt(L.cost)} · Nâng cấp</button>`
          : `<button class="sh-btn locked" disabled>🔒 Cần ${HARBOR_LEVELS[i - 1].name}</button>`;
        return `<div class="harbor-card ${i === cur ? 'using' : ''} ${owned ? 'own' : 'locked'}">
          <div class="hc-head"><span class="hc-lv">Cấp ${i}</span> ${L.icon} <b>${L.name}</b></div>
          <div class="hc-prev"><canvas data-lv="${i}"></canvas>${owned ? '' : '<span class="hc-lock">🔒</span>'}</div>
          <ul>${L.perks.map(p => `<li>${p}</li>`).join('')}</ul>${btn}</div>`;
      }).join('')}</div>
      <p class="hint center">Cảng của bạn hiển thị ở sảnh chờ và làm bối cảnh trong mọi trận đấu.</p>`, { cls: 'wide harbor' });
    el.querySelectorAll('canvas[data-lv]').forEach(cv => {
      const lv = +cv.dataset.lv;
      Scene.snapshot(cv, 480, 270, { tod: 0.3, sunX: 0.3, weather: {}, level: lv,
        ship: { visible: true, x: 480 * 0.47, color: HARBOR_LEVELS[lv].ship, deco: lv }, player: true, crowd: true });
    });
    el.querySelectorAll('.sh-btn.buy').forEach(b => b.onclick = () => this.confirmHarbor(+b.dataset.i));
  },
  confirmHarbor(i) {
    const d = Save.data, L = HARBOR_LEVELS[i];
    if (d.gold < L.cost) { Sfx.error(); UI.toast(`Cần thêm ${fmt(L.cost - d.gold)} vàng nữa!`, 'bad'); return; }
    Sfx.click();
    const el = UI.modal(`<h3>Nâng cấp lên ${L.icon} ${L.name}?</h3>
      <ul class="rules">${L.perks.map(p => `<li>${p}</li>`).join('')}</ul>
      <p class="center">Giá: <i class="gold"></i><b>${fmt(L.cost)}</b> vàng · Còn lại: <b>${fmt(d.gold - L.cost)}</b></p>
      <div class="row-btns"><button class="btn btn-cream" id="hb-no">Để sau</button><button class="btn btn-gold" id="hb-yes">Nâng cấp ✨</button></div>`,
      { onClose: () => setTimeout(() => !UI.hasModal() && $('#scr-lobby').classList.contains('active') && this.openHarbor(), 0) });
    el.querySelector('#hb-no').onclick = () => UI.closeModal();
    el.querySelector('#hb-yes').onclick = () => {
      if (d.gold < L.cost || (d.harbor || 0) !== i - 1) return;
      d.gold -= L.cost; d.harbor = i; Save.store();
      Sfx.win();
      this.renderProfile();
      UI.modal(`<div class="upgrade-done"><div class="ud-icon">${L.icon}</div><h3>Nâng cấp thành công!</h3>
        <p>Cảng của bạn giờ là <b>${L.name}</b>.</p><button class="btn btn-gold big" id="ud-ok">Ra xem cảng mới ➜</button></div>`);
      $('#ud-ok').onclick = () => { UI.closeModal(); $('#bg-canvas').classList.remove('celebrate'); void $('#bg-canvas').offsetWidth; $('#bg-canvas').classList.add('celebrate'); };
      Chat.system(`🏝️ <b>${esc(d.name)}</b> vừa nâng cấp cảng lên <b>${L.icon} ${L.name}</b>!`, 'sys win');
      setTimeout(() => Chat.sayTyped(Chat.rndUser(), pickArr(['cảng đẹp quá @', '@ giàu thế', '@ cho ghé cảng với', 'wow @ 😍']), d.name), 1200);
    };
  },

  // ---------- Hộp thoại sảnh ----------
  open(which) {
    Sfx.click();
    const d = Save.data;
    if (which === 'shop') return this.openShop();
    if (which === 'harbor') return this.openHarbor();
    if (which === 'help') {
      UI.modal(`<h3>❓ Luật chơi</h3><ul class="rules">
        <li>Mỗi trận gồm <b>15 chuyến tàu</b>. Mỗi tàu cập bến một khoảng thời gian rồi rời đi.</li>
        <li>Tàu chở <b>4–7 mặt hàng</b> với giá riêng. Bạn mua và bán hàng <b>với chính giá đó</b>.</li>
        <li>Hàng tàu <b>không thu mua</b> vẫn bán được nhưng chỉ <b>25% giá</b>.</li>
        <li>Bắt đầu với <b>10.000 xu</b> và kho chứa <b>100</b> món. Có thể nâng cấp kho (+50) bằng xu.</li>
        <li><b>🔥 Tin đồn</b> báo trước biến động của tàu kế tiếp (đôi khi là tàu sau nữa) — nhưng có thể là tin giả!</li>
        <li><b>📰 Tin tức hôm nay</b> cho biết chuyện gì đang xảy ra với giá của chính tàu đang cập bến.</li>
        <li>Hết trận, hàng còn lại bị thanh lý <b>25% giá</b>. Điểm = tổng tiền cuối trận.</li>
        <li>Xếp hạng: 8 người, mỗi ngày ${RANKED_PER_DAY} lượt, nhận <b>vàng</b> theo hạng và tài sản tích lũy. Luyện tập: 4 người, không giới hạn, không nhận vàng.</li>
        <li><b>Vàng</b> dùng để mở khóa chân dung trong 🛍️ Cửa hàng và <b>🏝️ nâng cấp Cảng & Đảo</b> (200 → 500 → 1000 vàng). Cảng đã nâng hiện ở sảnh và trong trận.</li>
        <li>Phím tắt trong trận: <b>1–9</b> mở mua hàng trên tàu, <b>Enter</b> xác nhận, <b>Esc</b> đóng.</li></ul>`, { cls: 'wide' });
    } else if (which === 'history') {
      UI.modal(`<h3>📜 Lịch sử trận đấu</h3>${d.history.length ? `<table class="tbl"><tr><th>Thời gian</th><th>Chế độ</th><th>Hạng</th><th>Điểm</th><th>XH</th><th>Vàng</th></tr>
        ${d.history.map(h => `<tr><td>${h.at}</td><td>${h.mode === 'ranked' ? 'Xếp hạng' : 'Luyện tập'}</td><td>${h.left ? 'Bỏ trận' : `#${h.rank}/${h.of}`}</td>
        <td>${fmt(h.score)}</td><td class="${h.delta > 0 ? 'up' : h.delta < 0 ? 'down' : ''}">${h.mode === 'ranked' ? (h.delta > 0 ? '+' : '') + h.delta : '—'}</td>
        <td>${h.gold ? '+' + h.gold : '—'}</td></tr>`).join('')}</table>`
        : '<p class="hint">Chưa có trận nào. Vào đấu thôi!</p>'}`, { cls: 'wide' });
    } else if (which === 'rewards') {
      const t = tierOf(d.points);
      const ex = [20000, 100000, 500000, 1000000];
      UI.modal(`<h3>🏆 Bậc xếp hạng & phần thưởng</h3>
        <div class="tiers">${TIERS.map((x, i) => `<div class="tier ${i === t.index ? 'cur' : ''}"><span>${x.icon}</span><b>${x.name}</b><small>${x.min}+</small></div>`).join('')}</div>
        <table class="tbl"><tr><th>Hạng</th>${RANK_POINTS.map((_, i) => `<th>#${i + 1}</th>`).join('')}</tr>
        <tr><td>Điểm XH</td>${RANK_POINTS.map(p => `<td class="${p > 0 ? 'up' : 'down'}">${p > 0 ? '+' : ''}${p}</td>`).join('')}</tr>
        <tr><td><i class="gold"></i> Vàng hạng</td>${RANK_GOLD.map(p => `<td>${p}</td>`).join('')}</tr></table>
        <p><b>📈 Thưởng tích lũy</b> (cộng thêm vào vàng hạng): càng giàu cuối trận càng nhiều vàng, tối đa ${GOLD_BONUS_CAP}.</p>
        <table class="tbl"><tr><th>Tổng tiền cuối trận</th>${ex.map(s => `<th>${fmt(s)}</th>`).join('')}</tr>
        <tr><td>Vàng thưởng thêm</td>${ex.map(s => `<td>+${bonusGold(s)}</td>`).join('')}</tr></table>
        <p class="hint">Mỗi chân dung giá ${AVATAR_PRICE} vàng — khoảng 2 lần top 1. Chế độ luyện tập không nhận vàng.</p>`, { cls: 'wide' });
    } else if (which === 'profile') this.openProfile();
  },

  // ---------- Ghép trận ----------
  startQueue(mode) {
    const d = Save.data;
    if (mode === 'ranked' && d.rankedLeft <= 0) { Sfx.error(); UI.toast('Hết lượt xếp hạng hôm nay!', 'bad'); return; }
    Sfx.click();
    this.stopLobbyTimers();
    UI.show('scr-queue');
    const ranked = mode === 'ranked';
    const total = ranked ? 8 : 4;
    const tier = tierOf(d.points).index;
    const names = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
    const players = [];
    for (let i = 0; i < total - 1; i++) {
      const base = ranked ? 0.3 + tier * 0.09 : 0.25;
      players.push({ name: names[i], avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
        skill: Math.max(0.12, Math.min(0.97, base + (Math.random() - 0.5) * 0.5)) });
    }
    const wait = ranked ? 4 + Math.random() * 7 : 1.5;
    const joinAt = players.map(() => Math.random() * wait).sort((a, b) => a - b);
    const q = this.queue = { mode, players, joinAt, t0: performance.now(), wait, done: false, total };
    $('#q-title').textContent = ranked ? 'Đang tìm thuyền trưởng cùng bàn...' : 'Đang chuẩn bị bến luyện tập...';
    $('#q-cancel').style.display = '';
    let tipI = Math.floor(Math.random() * TIPS.length);
    const showTip = () => { $('#q-tip').textContent = '💡 Mẹo: ' + TIPS[tipI++ % TIPS.length]; };
    showTip();
    let lastTip = 0, joined = -1;
    const step = now => {
      if (this.queue !== q || q.done) return;
      const t = (now - q.t0) / 1000;
      $('#q-time').textContent = Math.floor(t) + 's';
      if (t - lastTip > 3.5) { lastTip = t; showTip(); }
      const n = joinAt.filter(x => x <= t).length;
      if (n !== joined) {
        if (joined >= 0) Sfx.tick();
        joined = n;
        $('#q-slots').innerHTML = [{ name: d.name, avatar: d.avatar, me: true }, ...players].map((p, i) =>
          i === 0 || i <= n
            ? `<div class="slot on ${p.me ? 'me' : ''}"><span>${p.avatar}</span><small>${esc(p.name)}</small></div>`
            : `<div class="slot"><span>?</span><small>Đang chờ...</small></div>`).join('');
      }
      if (t >= wait && n === players.length) return this.matchFound(q);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
  matchFound(q) {
    q.done = true;
    Sfx.found();
    $('#q-cancel').style.display = 'none';
    let c = 3;
    const cd = () => {
      if (this.queue !== q) return;
      $('#q-title').innerHTML = `Đã đủ ${q.total} người! Vào trận sau <b>${c}</b>...`;
      if (c-- <= 0) {
        if (q.mode === 'ranked') { Save.data.rankedLeft--; Save.store(); }
        this.queue = null;
        Game.start({ mode: q.mode, players: q.players });
        return;
      }
      setTimeout(cd, 1000);
    };
    cd();
  },
  cancelQueue() {
    Sfx.click();
    this.queue = null;
    this.enter();
  },

  // ---------- Kết quả ----------
  showResult(r) {
    UI.show('scr-result');
    const d = Save.data, t = tierOf(d.points);
    if (d.history[0]) { d.history[0].gold = r.goldRank + r.goldBonus; Save.store(); }
    $('#result-card').innerHTML = `
      <div class="res-title">${r.rank === 1 ? '🏆 ĐẠI GIA BẾN CẢNG!' : r.rank <= 3 ? '🎉 Xuất sắc!' : '⚓ Kết thúc trận'}</div>
      <div class="res-main">
        <div class="res-rank"><small>Hạng của bạn</small><b>${r.rank}</b><small>/ ${r.st.length}</small></div>
        <div class="res-info">
          <div>Tổng tiền cuối trận: <b><i class="coin"></i>${fmt(r.score)}</b> ${r.newBest ? '<span class="badge">Kỷ lục mới!</span>' : ''}</div>
          <div>Lãi so với vốn: <b class="${r.score >= START_CASH ? 'up' : 'down'}">${r.score >= START_CASH ? '+' : ''}${fmt(r.score - START_CASH)}</b>
            ${r.liquidated ? `<span class="hint"> · thanh lý hàng tồn 25%: +${fmt(r.liquidated)}</span>` : ''}</div>
          ${r.ranked ? `
          <div class="gold-rewards">
            <div><small>Vàng hạng #${r.rank}</small><b><i class="gold"></i>+${r.goldRank}</b></div>
            <div><small>Thưởng tích lũy</small><b><i class="gold"></i>+${r.goldBonus}</b></div>
            <div class="sum"><small>Tổng nhận</small><b><i class="gold"></i>+${r.goldRank + r.goldBonus}</b></div>
          </div>
          <div class="rewards"><span class="${r.delta >= 0 ? 'up' : 'down'}">${r.delta >= 0 ? '+' : ''}${r.delta} điểm XH</span>
            <span>${t.icon} ${t.name} (${d.points})</span><span><i class="gold"></i> ${fmt(d.gold)} vàng</span></div>
          ${this.canAffordNew() ? '<div class="unlock-hint">🎁 Bạn đã đủ vàng mở khóa chân dung mới trong Cửa hàng!</div>' : ''}`
          : '<div class="rewards"><span>Chế độ luyện tập — không nhận vàng</span></div>'}
        </div>
      </div>
      <div class="lb-list">${r.st.map((s, i) => `<div class="lb-row ${s.t === r.me ? 'me' : ''}">
        <span class="pos p${i + 1}">${i + 1}</span><span class="ava">${s.t.avatar}</span>
        <span class="nm">${esc(s.t.name)}${s.t === r.me ? ' <em>BẠN</em>' : ''}</span>
        <span class="sc"><i class="coin"></i>${fmt(s.w)}</span></div>`).join('')}</div>
      <div class="row-btns"><button class="btn btn-cream" id="rs-lobby">Về sảnh</button>
        ${this.canAffordNew() ? '<button class="btn btn-teal" id="rs-shop">🛍️ Cửa hàng</button>' : ''}
        <button class="btn btn-gold" id="rs-again">Chơi lại (${r.ranked ? 'Xếp hạng' : 'Luyện tập'})</button></div>`;
    $('#rs-lobby').onclick = () => { Sfx.click(); this.enter(); };
    if ($('#rs-shop')) $('#rs-shop').onclick = () => { this.enter(); this.openShop(); };
    $('#rs-again').onclick = () => { this.enter(); this.startQueue(r.ranked ? 'ranked' : 'practice'); };
  },

  bind() {
    $('#form-login').onsubmit = e => { e.preventDefault(); this.submitLogin(); };
    $('#form-register').onsubmit = e => { e.preventDefault(); this.submitRegister(); };
    $$('.auth-tab').forEach(t => t.onclick = () => { Sfx.click(); this.authTab(t.dataset.tab); });
    $$('.eye').forEach(b => b.onclick = () => { const i = $('#' + b.dataset.for); i.type = i.type === 'password' ? 'text' : 'password'; });
    $('#lb-logout').onclick = () => this.logout();
    $('#lb-practice').onclick = () => this.startQueue('practice');
    $('#lb-ranked').onclick = () => this.startQueue('ranked');
    $('#q-cancel').onclick = () => this.cancelQueue();
    $('#lb-sound').onclick = () => this.toggleSound();
    $('#lb-profile').onclick = () => this.open('profile');
    $('#lb-gold-btn').onclick = () => this.open('shop');
    $$('.side-btn').forEach(b => b.onclick = () => this.open(b.dataset.open));
    $('#chat-send').onclick = () => this.sendChat();
    $('#chat-inp').onkeydown = e => { if (e.key === 'Enter') this.sendChat(); };
  },
};
Lobby.init();
