// TIDEFALL audio: tiny synthesized WebAudio cues, no files, no network.
// A soft marimba-ish pluck for UI, a low wave swell when the tide rises,
// a bright chime for heals and a dull thud for hits. M toggles mute and the
// choice persists in localStorage alongside campaign progress.
let ctx = null;
export let muted = typeof localStorage !== 'undefined' && localStorage.getItem('tidefall-muted') === '1';

function ensure() {
  if (ctx || muted || typeof AudioContext === 'undefined') return ctx;
  try { ctx = new AudioContext(); } catch { ctx = null; }
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  const ac = ensure(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('tidefall-muted', muted ? '1' : '0'); } catch {}
  return muted;
}
export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.05),
  move: () => tone(330, 0.12, 'sine', 0.04, 120),
  hit: () => tone(140, 0.18, 'square', 0.05, -60),
  miss: () => tone(880, 0.1, 'sine', 0.03, -300),
  heal: () => { tone(523, 0.16, 'sine', 0.05); setTimeout(() => tone(784, 0.2, 'sine', 0.05), 90); },
  tide: () => tone(98, 0.9, 'sine', 0.09, 60),
  telegraph: () => tone(196, 0.35, 'triangle', 0.07, -40),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.06), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.06), i * 160)),
};

// Ambient dawn pad: two detuned triangles through a slow gain LFO, started
// on the first user gesture (autoplay policies) and kept very quiet so the
// tactics cues stay readable. Stops cleanly when muted.
let pad = null;
export function startAmbience() {
  const ac = ensure(); if (!ac || pad) return;
  const g = ac.createGain(); g.gain.value = 0.015; g.connect(ac.destination);
  pad = [196, 294].map(f => {
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    o.connect(g); o.start(); return o;
  });
  const lfo = ac.createOscillator(), lg = ac.createGain();
  lfo.frequency.value = 0.07; lg.gain.value = 0.008;
  lfo.connect(lg).connect(g.gain); lfo.start(); pad.push(lfo);
}
export function stopAmbience() { if (pad) { pad.forEach(o => { try { o.stop(); } catch {} }); pad = null; } }
