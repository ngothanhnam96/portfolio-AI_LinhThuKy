// WebAudio chiptune: square leads, triangle bass, noise hats. Music is scheduled from note strings.
let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
let enabled = true, current = null, timer = null, nextT = 0, step = 0;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function parse(str) {
  return str.trim().split(/\s+/).map((t) => {
    if (t === "." || t === "-") return t;
    const m = /^([a-g])(#|b)?(\d)$/.exec(t);
    if (!m) return ".";
    return (Number(m[3]) + 1) * 12 + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  });
}

const TRACKS = {
  village: { bpm: 96, ch: [
    { w: "square", v: 0.07, d: 0.9, s: "e5 - g5 - a5 - g5 e5 d5 - e5 - g5 - e5 - c5 - d5 - e5 - g5 a5 g5 - e5 - d5 - - -" },
    { w: "triangle", v: 0.16, d: 1.8, s: "c3 - - - g3 - - - a2 - - - e3 - - - f2 - - - c3 - - - g2 - - - g3 - - -" },
    { w: "square", v: 0.03, d: 0.4, s: "g4 . c5 . g4 . c5 . e4 . a4 . e4 . a4 . f4 . a4 . f4 . a4 . d4 . g4 . d4 . g4 ." },
  ] },
  route: { bpm: 132, ch: [
    { w: "square", v: 0.07, d: 0.7, s: "g4 . a4 c5 e5 . d5 c5 a4 . c5 e5 g5 . e5 d5 c5 . a4 g4 a4 . c5 d5 e5 - d5 - c5 - - ." },
    { w: "triangle", v: 0.17, d: 0.6, s: "c3 . c3 . g3 . g3 . a2 . a2 . e3 . e3 . f2 . f2 . c3 . c3 . g2 . g2 . g2 . d3 ." },
    { w: "noise", v: 0.05, d: 0.08, s: ". . x . . . x . . . x . . . x x . . x . . . x . . . x . . . x x" },
  ] },
  battle: { bpm: 152, ch: [
    { w: "square", v: 0.075, d: 0.6, s: "a4 a4 c5 a4 e5 a4 d5 c5 a4 a4 c5 a4 g5 e5 d5 c5 a4 a4 c5 a4 e5 a4 d5 c5 g5 e5 d5 c5 d5 e5 g5 -" },
    { w: "triangle", v: 0.18, d: 0.5, s: "a2 . a2 a2 . a2 a2 . f2 . f2 f2 . g2 g2 . a2 . a2 a2 . a2 a2 . g2 . g2 g2 . e2 g2 ." },
    { w: "noise", v: 0.06, d: 0.06, s: "x . x . x . x x x . x . x . x x x . x . x . x x x . x . x x x x" },
  ] },
  temple: { bpm: 70, ch: [
    { w: "square", v: 0.06, d: 1.6, s: "a4 - - - c5 - - - e5 - - - d5 - - - c5 - - - a4 - - - b4 - - - - - - -" },
    { w: "triangle", v: 0.16, d: 3.2, s: "a2 - - - - - - - f2 - - - - - - - g2 - - - - - - - e2 - - - - - - -" },
    { w: "triangle", v: 0.05, d: 0.8, s: "e6 . . . . . . . . . e6 . . . . . a5 . . . . . . . . . . . g5 . . ." },
  ] },
  win: { bpm: 150, once: true, ch: [{ w: "square", v: 0.08, d: 0.9, s: "c5 . e5 . g5 . c6 - - - g5 . c6 - - - -" }, { w: "triangle", v: 0.16, d: 0.9, s: "c3 . c3 . e3 . g3 - - - e3 . c4 - - - -" }] },
};

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = enabled ? 0.9 : 0; master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.55; musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
  const len = ctx.sampleRate * 0.5;
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
export function unlock() { const c = ensure(); if (c && c.state === "suspended") c.resume(); }
export function setEnabled(on) { enabled = on; if (master) master.gain.value = on ? 0.9 : 0; }
export const isEnabled = () => enabled;

function voice(w, freq, t, dur, vol, bus, slideTo = 0) {
  if (w === "noise") {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 5000;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + dur + 0.02);
    return;
  }
  const o = ctx.createOscillator(); o.type = w; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.setValueAtTime(vol, t + Math.max(0.02, dur - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}

function tick() {
  if (!current || !ctx) return;
  const tr = current, stepLen = 60 / tr.bpm / 2;
  while (nextT < ctx.currentTime + 0.25) {
    for (const ch of tr.ch) {
      const tok = ch.n[step % ch.n.length];
      if (tok === "-" || tok === ".") continue;
      let len = 1;
      while (ch.n[(step + len) % ch.n.length] === "-" && len < ch.n.length) len++;
      if (ch.w === "noise") { if (tok === "x" || typeof tok === "number") voice("noise", 0, nextT, 0.05, ch.v, musicBus); continue; }
      voice(ch.w, midi(tok), nextT, Math.max(0.08, stepLen * len * (ch.w === "triangle" ? 0.95 : 0.88)), ch.v, musicBus);
    }
    step += 1; nextT += stepLen;
    if (tr.once && step >= tr.ch[0].n.length) { current = null; return; }
  }
}

export function play(name) {
  if (!ensure() || name === (current && current.name)) return;
  const def = TRACKS[name];
  if (!def) return;
  if (!def.parsed) def.parsed = def.ch.map((c) => ({ ...c, n: c.w === "noise" ? c.s.trim().split(/\s+/).map((t) => (t === "x" ? "x" : ".")) : parse(c.s) }));
  current = { name, bpm: def.bpm, once: def.once, ch: def.parsed };
  step = 0; nextT = ctx.currentTime + 0.05;
  if (!timer) timer = setInterval(tick, 60);
}
export function stopMusic() { current = null; }
export const currentTrack = () => (current ? current.name : null);

function tone(freq, dur, w = "square", vol = 0.12, delay = 0, slideTo = 0) {
  if (!ensure()) return;
  voice(w, freq, ctx.currentTime + delay, dur, vol, sfxBus, slideTo);
}
const SFX = {
  blip: () => tone(880, 0.05, "square", 0.07),
  ok: () => { tone(660, 0.06, "square", 0.08); tone(990, 0.08, "square", 0.08, 0.06); },
  back: () => tone(440, 0.07, "square", 0.07, 0, 330),
  bump: () => tone(110, 0.08, "triangle", 0.18),
  hit: () => { voice("noise", 0, ctx.currentTime, 0.18, 0.35, sfxBus); tone(180, 0.12, "square", 0.12, 0, 70); },
  crit: () => { SFX.hit(); tone(900, 0.12, "square", 0.1, 0.02, 200); },
  super: () => { SFX.hit(); tone(520, 0.08, "square", 0.1, 0.08); tone(780, 0.14, "square", 0.1, 0.16); },
  weak: () => { tone(200, 0.2, "triangle", 0.18, 0, 90); },
  faint: () => tone(520, 0.7, "square", 0.1, 0, 60),
  heal: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.14, "square", 0.07, i * 0.09)),
  level: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.12, "square", 0.08, i * 0.08)),
  warp: () => tone(300, 0.25, "triangle", 0.12, 0, 900),
  door: () => { tone(300, 0.06, "square", 0.08); tone(220, 0.1, "square", 0.08, 0.06); },
  encounter: () => { for (let i = 0; i < 6; i++) tone(300 + i * 90, 0.08, "square", 0.08, i * 0.06); },
  throw: () => tone(1200, 0.35, "triangle", 0.1, 0, 300),
  shake: () => { tone(260, 0.06, "square", 0.09); tone(200, 0.08, "square", 0.09, 0.06); },
  caught: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, "square", 0.09, i * 0.12)),
  evolve: () => [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, "square", 0.07, i * 0.14)),
  stat: () => tone(500, 0.18, "square", 0.08, 0, 900),
  statdown: () => tone(700, 0.18, "square", 0.08, 0, 300),
  buy: () => { tone(988, 0.06, "square", 0.08); tone(1319, 0.1, "square", 0.08, 0.07); },
  pickup: () => [660, 880, 1100].forEach((f, i) => tone(f, 0.08, "square", 0.08, i * 0.07)),
};
export function sfx(name) { if (!enabled || !ensure()) return; (SFX[name] || (() => {}))(); }
