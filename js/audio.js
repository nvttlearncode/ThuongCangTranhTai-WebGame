// Âm thanh tổng hợp bằng WebAudio (không cần file ngoài).
const Sfx = (() => {
  let ac = null;
  let muted = false;
  function ctx() {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, type = 'square', vol = 0.06, when = 0, slide = 0) {
    if (muted) return;
    const c = ctx(), t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  return {
    setMuted(m) { muted = m; },
    isMuted() { return muted; },
    click() { tone(660, 0.05, 'square', 0.03); },
    buy() { tone(880, 0.07, 'square', 0.04); tone(1320, 0.09, 'square', 0.04, 0.06); },
    sell() { tone(1046, 0.06, 'triangle', 0.07); tone(1318, 0.06, 'triangle', 0.07, 0.06); tone(1568, 0.12, 'triangle', 0.07, 0.12); },
    error() { tone(200, 0.15, 'sawtooth', 0.04); },
    tick() { tone(1200, 0.03, 'square', 0.02); },
    horn() { tone(110, 0.7, 'sawtooth', 0.05); tone(165, 0.7, 'sawtooth', 0.03); },
    news() { tone(784, 0.08, 'sine', 0.06); tone(988, 0.12, 'sine', 0.06, 0.09); },
    found() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'triangle', 0.06, i * 0.09)); },
    win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.07, i * 0.12)); },
    lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, 0.2, 'triangle', 0.06, i * 0.15)); },
  };
})();
