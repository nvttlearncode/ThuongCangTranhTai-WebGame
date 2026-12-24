// Thương nhân (người chơi hoặc bot): tiền, kho, giao dịch.
const START_CASH = 10000;
const START_CAP = 100;
const UNLISTED_RATE = 0.25;

class Trader {
  constructor(name, avatar, isBot = false) {
    this.name = name;
    this.avatar = avatar;
    this.isBot = isBot;
    this.cash = START_CASH;
    this.cap = START_CAP;
    this.capLevel = 0;
    this.inv = {}; // g -> { q, avg }
    this.trades = 0;
    this.profit = 0;
  }
  used() { return Object.values(this.inv).reduce((s, x) => s + x.q, 0); }
  free() { return this.cap - this.used(); }
  qty(g) { return this.inv[g] ? this.inv[g].q : 0; }
  bookValue() { return Object.values(this.inv).reduce((s, x) => s + x.q * x.avg, 0); }
  worth() { return Math.round(this.cash + this.bookValue()); }
  expandCost() { return 1500 * (this.capLevel + 1); }

  sellPrice(ship, g) {
    const p = ship.prices[g];
    return ship.goods.includes(g) ? p : Math.max(1, Math.floor(p * UNLISTED_RATE));
  }
  maxBuy(ship, g) {
    if (!ship.goods.includes(g)) return 0;
    return Math.max(0, Math.min(this.free(), Math.floor(this.cash / ship.prices[g])));
  }
  buy(ship, g, q) {
    q = Math.floor(q);
    if (q <= 0 || q > this.maxBuy(ship, g)) return false;
    const p = ship.prices[g];
    const cur = this.inv[g] || { q: 0, avg: 0 };
    cur.avg = (cur.avg * cur.q + p * q) / (cur.q + q);
    cur.q += q;
    this.inv[g] = cur;
    this.cash -= p * q;
    this.trades++;
    return true;
  }
  sell(ship, g, q) {
    q = Math.floor(q);
    const cur = this.inv[g];
    if (!cur || q <= 0 || q > cur.q) return false;
    const p = this.sellPrice(ship, g);
    this.cash += p * q;
    this.profit += (p - cur.avg) * q;
    cur.q -= q;
    if (cur.q === 0) delete this.inv[g];
    this.trades++;
    return true;
  }
  expand() {
    const c = this.expandCost();
    if (this.cash < c) return false;
    this.cash -= c;
    this.cap += 50;
    this.capLevel++;
    return true;
  }
  // Cuối trận: thanh lý toàn bộ hàng còn lại với 25% giá
  liquidate(ship) {
    let total = 0;
    for (const g of Object.keys(this.inv)) {
      const cur = this.inv[g];
      const p = Math.max(1, Math.floor(ship.prices[g] * UNLISTED_RATE));
      total += p * cur.q;
    }
    this.cash += total;
    this.inv = {};
    return total;
  }
}

// AI đối thủ: đọc tin đồn như người chơi, tin hay không tùy kỹ năng.
class Bot extends Trader {
  constructor(name, avatar, skill, rnd) {
    super(name, avatar, true);
    this.skill = skill;
    this.r = rnd;
    this.actAt = 0.5;
    this.acted = false;
  }
  plan() { this.actAt = 0.15 + this.r() * 0.65; this.acted = false; }

  act(ship, idx, nShips) {
    this.acted = true;
    const r = this.r, s = this.skill;
    const last = idx === nShips - 1;

    // 1) Bán: chốt lời, né tin xấu, hoặc dọn kho ở tàu cuối
    const hint = ship.hot;
    for (const key of Object.keys(this.inv)) {
      const g = +key, cur = this.inv[g];
      const listed = ship.goods.includes(g);
      const fearDown = hint && hint.g === g && !hint.up && r() < s;
      const gain = ship.prices[g] / cur.avg;
      const target = 1.1 + (1 - s) * r() * 0.6;
      if (listed && (last || gain >= target || fearDown || (gain > 1.02 && r() < 0.15))) this.sell(ship, g, cur.q);
      else if (!listed && last && r() < s) this.sell(ship, g, cur.q);
    }
    if (last) return;

    // 2) Nâng kho khi giàu
    if (this.cash > 25000 * (this.capLevel + 1) && r() < s) this.expand();

    // 3) Mua theo tin đồn tăng giá
    if (hint && hint.up && ship.goods.includes(hint.g) && r() < 0.25 + s * 0.7) {
      const frac = 0.5 + s * 0.45;
      const q = Math.min(this.maxBuy(ship, hint.g), Math.floor(this.cash * frac / ship.prices[hint.g]));
      this.buy(ship, hint.g, q);
    }
    // 4) Bắt đáy hàng đang rẻ
    for (const g of ship.goods) {
      const ratio = ship.prices[g] / GOODS[g].base * (1 + (r() - 0.5) * (1 - s));
      if (ratio < 0.62 && r() < 0.3 + s * 0.5 && !(hint && hint.g === g && !hint.up)) {
        const q = Math.min(this.maxBuy(ship, g), Math.floor(this.cash * (0.2 + s * 0.3) / ship.prices[g]));
        this.buy(ship, g, q);
      }
    }
    // 5) Bot non tay thỉnh thoảng mua bừa
    if (r() < (1 - s) * 0.5 && ship.goods.length) {
      const g = ship.goods[Math.floor(r() * ship.goods.length)];
      this.buy(ship, g, Math.floor(this.maxBuy(ship, g) * r() * 0.4));
    }
  }
}
