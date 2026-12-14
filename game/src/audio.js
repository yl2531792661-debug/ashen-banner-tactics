// Ashen Banner — tiny WebAudio sound effects, no assets.
let ctx = null, enabled = true;
export function setSound(on) { enabled = on; }
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0, delay = 0) {
  if (!enabled) return;
  try {
    const a = ac(), t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  } catch (e) { /* audio is optional */ }
}
export const sfx = {
  select: () => tone(660, 0.08, 'triangle', 0.06),
  move: () => { tone(220, 0.07, 'triangle', 0.05); tone(262, 0.07, 'triangle', 0.05, 0, 0.07); },
  hit: () => tone(160, 0.18, 'sawtooth', 0.14, -90),
  crit: () => { tone(880, 0.22, 'square', 0.1, -500); tone(140, 0.3, 'sawtooth', 0.16, -80, 0.03); },
  miss: () => tone(520, 0.16, 'sine', 0.07, 260),
  heal: () => { tone(523, 0.18, 'sine', 0.09); tone(659, 0.22, 'sine', 0.09, 0, 0.1); tone(784, 0.3, 'sine', 0.09, 0, 0.2); },
  fire: () => tone(90, 0.45, 'sawtooth', 0.18, 160),
  death: () => tone(300, 0.5, 'triangle', 0.14, -220),
  turn: () => { tone(392, 0.14, 'triangle', 0.09); tone(523, 0.2, 'triangle', 0.09, 0, 0.11); },
  burn: () => { tone(240, 0.3, 'sawtooth', 0.08, 320); tone(1200, 0.16, 'sine', 0.05, -700, 0.05); },
  shield: () => { tone(784, 0.2, 'sine', 0.08); tone(1175, 0.28, 'sine', 0.07, 0, 0.08); },
  enrage: () => { tone(98, 0.55, 'sawtooth', 0.18, 60); tone(147, 0.55, 'sawtooth', 0.14, 40, 0.06); },
  whoosh: () => tone(900, 0.22, 'sine', 0.06, -620),
  star: () => [1046, 1318, 1568].forEach((f, i) => tone(f, 0.3, 'sine', 0.09, 0, i * 0.13)),
  surge: () => { [262, 392, 523, 784].forEach((f, i) => tone(f, 0.5, 'triangle', 0.14, 0, i * 0.09));
                  tone(1046, 0.8, 'sine', 0.12, 220, 0.36); tone(131, 0.7, 'sawtooth', 0.1, 60); },
  relic: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.34, 'sine', 0.09, 0, i * 0.1)); },
  fanfare: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.13, 0, i * 0.11));
                   tone(1318, 0.7, 'sine', 0.1, 0, 0.58); },
  counter: () => { tone(1568, 0.28, 'square', 0.1, -900); tone(98, 0.4, 'sawtooth', 0.18, -40, 0.02); },
  streak: () => { [587, 880, 1175].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, 0, i * 0.08)); },
  levelup: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.36, 'sine', 0.1, 0, i * 0.09)),
  omen: () => { tone(196, 0.7, 'triangle', 0.11, 30); tone(294, 0.7, 'sine', 0.08, -20, 0.12); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, 0, i * 0.16)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, 0, i * 0.2)),
};
