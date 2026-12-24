// Tiện ích giao diện, lưu trữ, xếp hạng.
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const fmt = n => Math.round(n).toLocaleString('vi-VN');
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayStr = () => new Date().toISOString().slice(0, 10);
const RANKED_PER_DAY = 5;

const TIERS = [
  { min: 0, name: 'Tập Sự', icon: '🪵' },
  { min: 900, name: 'Đồng', icon: '🥉' },
  { min: 1050, name: 'Bạc', icon: '🥈' },
  { min: 1200, name: 'Vàng', icon: '🥇' },
  { min: 1400, name: 'Bạch Kim', icon: '💠' },
  { min: 1600, name: 'Kim Cương', icon: '💎' },
];
const tierOf = pts => { let i = 0; while (i < TIERS.length - 1 && pts >= TIERS[i + 1].min) i++; return { ...TIERS[i], index: i }; };
const RANK_POINTS = [40, 28, 18, 8, -2, -10, -18, -25];
// Vàng thưởng theo hạng (chỉ trận xếp hạng). 2 lần top 1 = 200 = giá 1 avatar.
const RANK_GOLD = [100, 70, 50, 35, 25, 20, 15, 10];
// Thưởng tích lũy: căn bậc hai của tiền lãi để ván "nổ" lớn không phá cân bằng
const GOLD_BONUS_CAP = 150;
const bonusGold = score => Math.min(GOLD_BONUS_CAP, Math.floor(Math.sqrt(Math.max(0, score - START_CASH)) / 10));

// Băm mật khẩu (cyrb53). Game offline nên chỉ cần không lưu mật khẩu dạng rõ.
function hashPass(user, pass) {
  const str = `${user}:${pass}:thuongcang`;
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const newProfile = name => ({ name, avatar: DEFAULT_AVATAR, unlocked: [DEFAULT_AVATAR], gold: 0, harbor: 0, points: 1000, best: 0, matches: 0, wins: 0,
  history: [], day: todayStr(), rankedLeft: RANKED_PER_DAY, muted: false });
const DEFAULT_ACCOUNT = { user: 'toannvtt', pass: '1111', name: 'ToanNVTT' };

// Lưu nhiều tài khoản trong localStorage; Save.data là hồ sơ của tài khoản đang đăng nhập.
const Save = {
  KEY: 'thuongcang_accounts_v1',
  OLD_KEY: 'thuongcang_save_v1',
  SESSION: 'thuongcang_session',
  LAST: 'thuongcang_last_user',
  accounts: {},
  user: null,
  data: null,

  init() {
    try { this.accounts = JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { this.accounts = {}; }
    if (!this.accounts[DEFAULT_ACCOUNT.user]) {
      // Tài khoản mặc định; nếu có save cũ (bản trước chưa có tài khoản) thì chuyển vào đây
      let data = null;
      try { data = JSON.parse(localStorage.getItem(this.OLD_KEY)); } catch (e) { data = null; }
      if (data) {
        if (!data.unlocked) { data.unlocked = [...new Set([DEFAULT_AVATAR, data.avatar])]; data.gold = data.gold || 0; }
        delete data.coins; delete data.pearls;
      }
      this.accounts[DEFAULT_ACCOUNT.user] = { pass: hashPass(DEFAULT_ACCOUNT.user, DEFAULT_ACCOUNT.pass), created: Date.now(),
        data: data || newProfile(DEFAULT_ACCOUNT.name) };
      this.persist();
    }
  },
  persist() { try { localStorage.setItem(this.KEY, JSON.stringify(this.accounts)); } catch (e) { /* bỏ qua */ } },
  store() { if (this.user) { this.accounts[this.user].data = this.data; this.persist(); } },
  users() { return Object.keys(this.accounts); },
  lastUser() { try { return localStorage.getItem(this.LAST) || ''; } catch (e) { return ''; } },
  sessionUser() { try { return localStorage.getItem(this.SESSION); } catch (e) { return null; } },

  login(user, pass, remember) {
    user = user.trim().toLowerCase();
    if (!user || !pass) return 'Vui lòng nhập tài khoản và mật khẩu.';
    const acc = this.accounts[user];
    if (!acc || acc.pass !== hashPass(user, pass)) return 'Sai tài khoản hoặc mật khẩu. Vui lòng nhập lại!';
    this.open(user);
    try {
      localStorage.setItem(this.LAST, user);
      remember ? localStorage.setItem(this.SESSION, user) : localStorage.removeItem(this.SESSION);
    } catch (e) { /* bỏ qua */ }
    return null;
  },
  register(user, name, pass, pass2) {
    user = user.trim().toLowerCase(); name = name.trim();
    if (!/^[a-z0-9_]{3,16}$/.test(user)) return 'Tài khoản phải 3–16 ký tự, chỉ gồm a-z, 0-9 và _.';
    if (this.accounts[user]) return 'Tài khoản này đã tồn tại.';
    if (name.length < 2) return 'Tên thuyền trưởng cần ít nhất 2 ký tự.';
    if (pass.length < 4) return 'Mật khẩu cần ít nhất 4 ký tự.';
    if (pass !== pass2) return 'Mật khẩu nhập lại không khớp.';
    this.accounts[user] = { pass: hashPass(user, pass), created: Date.now(), data: newProfile(name) };
    this.persist();
    return this.login(user, pass, false);
  },
  changePass(oldPass, newPass) {
    const acc = this.accounts[this.user];
    if (acc.pass !== hashPass(this.user, oldPass)) return 'Mật khẩu cũ không đúng.';
    if (newPass.length < 4) return 'Mật khẩu mới cần ít nhất 4 ký tự.';
    acc.pass = hashPass(this.user, newPass);
    this.persist();
    return null;
  },
  open(user) { this.user = user; this.data = this.accounts[user].data; if (this.data.harbor === undefined) this.data.harbor = 0; },
  logout() {
    this.user = null; this.data = null;
    try { localStorage.removeItem(this.SESSION); } catch (e) { /* bỏ qua */ }
  },
  refreshDay() {
    if (this.data.day !== todayStr()) { this.data.day = todayStr(); this.data.rankedLeft = RANKED_PER_DAY; this.store(); }
  },
};

const UI = {
  show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    $('#bg-canvas').classList.toggle('blur', id === 'scr-queue' || id === 'scr-result');
    $('#bg-canvas').style.display = id === 'scr-game' ? 'none' : '';
  },
  toast(msg, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = msg;
    $('#toast-root').appendChild(el);
    setTimeout(() => el.classList.add('out'), 1800);
    setTimeout(() => el.remove(), 2200);
  },
  // Mở hộp thoại; trả về phần tử nội dung. onClose gọi khi đóng.
  modal(html, { cls = '', onClose = null, closable = true } = {}) {
    UI.closeModal();
    const wrap = document.createElement('div');
    wrap.className = 'modal-bg';
    wrap.innerHTML = `<div class="modal panel-cream ${cls}">${closable ? '<button class="modal-x">✕</button>' : ''}${html}</div>`;
    $('#modal-root').appendChild(wrap);
    const close = () => { wrap.remove(); UI._modal = null; onClose && onClose(); };
    if (closable) {
      wrap.addEventListener('mousedown', e => { if (e.target === wrap) close(); });
      wrap.querySelector('.modal-x').onclick = () => { Sfx.click(); close(); };
    }
    UI._modal = { el: wrap, close };
    return wrap.querySelector('.modal');
  },
  closeModal() { if (UI._modal) UI._modal.close(); },
  hasModal() { return !!UI._modal; },
  _modal: null,
};

// Thu phóng khung 1280x720 vừa cửa sổ
function fitStage() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  $('#stage').style.transform = `translate(-50%, -50%) scale(${s})`;
}
window.addEventListener('resize', fitStage);
fitStage();

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && UI._modal && UI._modal.el.querySelector('.modal-x')) UI.closeModal();
});
