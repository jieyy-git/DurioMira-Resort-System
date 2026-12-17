// Ambient waterfall + forest atmosphere and activity sound effects, all synthesised
// with the Web Audio API. Nothing plays until the visitor interacts with the page.
const PREF = 'dm_sound';
let ctx = null, master = null, ambGain = null, sfxBus = null, birdTimer = null, current = null;
let state = { enabled: true, volume: 0.5, playing: false };
try { Object.assign(state, JSON.parse(localStorage.getItem(PREF) || '{}'), { playing: false }); } catch {}
const subs = new Set();
const emit = () => { try { localStorage.setItem(PREF, JSON.stringify({ enabled: state.enabled, volume: state.volume })); } catch {} subs.forEach(f => f({ ...state })); };
export const onSound = f => (subs.add(f), f({ ...state }), () => subs.delete(f));

function noiseBuffer(type = 'brown', secs = 4) {
  const len = ctx.sampleRate * secs, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else if (type === 'pink') { b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; d[i] = (b0 + b1 + b2 + w * 0.05) * 0.6; }
      else d[i] = w;
    }
  }
  return buf;
}
function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = state.volume; master.connect(ctx.destination);
  ambGain = ctx.createGain(); ambGain.gain.value = 0; ambGain.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
  // deep fall of water
  const low = ctx.createBufferSource(); low.buffer = noiseBuffer('brown', 6); low.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
  const g1 = ctx.createGain(); g1.gain.value = 0.55; low.connect(lp).connect(g1).connect(ambGain); low.start();
  // spray / splash
  const hi = ctx.createBufferSource(); hi.buffer = noiseBuffer('pink', 5); hi.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.6;
  const g2 = ctx.createGain(); g2.gain.value = 0.22; hi.connect(bp).connect(g2).connect(ambGain); hi.start();
  // slow swell so the water breathes
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 0.08; lfo.connect(lg).connect(g2.gain); lfo.start();
  return true;
}
function chirp(t, base, dest = ambGain, vol = 0.05) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
  const f = base * (0.9 + Math.random() * 0.3);
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.06); o.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.12);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  o.connect(g).connect(dest); o.start(t); o.stop(t + 0.16);
}
function birdsong(dest, vol) { const t = ctx.currentTime, n = 2 + Math.floor(Math.random() * 4), base = 2200 + Math.random() * 1600; for (let i = 0; i < n; i++) chirp(t + i * 0.17, base, dest, vol); }
function scheduleBirds() { clearTimeout(birdTimer); if (!state.playing) return; birdsong(ambGain, 0.035); birdTimer = setTimeout(scheduleBirds, 3500 + Math.random() * 6000); }

export async function startAmbient() {
  if (!state.enabled || !ensure()) return;
  if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
  ambGain.gain.cancelScheduledValues(ctx.currentTime); ambGain.gain.setTargetAtTime(0.9, ctx.currentTime, 0.8);
  state.playing = true; scheduleBirds(); emit();
}
export function stopAmbient() {
  if (ctx) { ambGain.gain.setTargetAtTime(0, ctx.currentTime, 0.3); }
  clearTimeout(birdTimer); state.playing = false; emit();
}
export function toggleSound() {
  state.enabled = !state.enabled;
  if (state.enabled) startAmbient(); else { stopAmbient(); stopSfx(); }
  emit();
}
export function setVolume(v) { state.volume = Math.max(0, Math.min(1, Number(v))); if (master) master.gain.setTargetAtTime(state.volume, ctx.currentTime, 0.05); emit(); }

function stopSfx() { if (current) { try { current.gain.setTargetAtTime(0, ctx.currentTime, 0.04); const c = current; setTimeout(() => c.disconnect(), 300); } catch {} current = null; } }

// One effect at a time: a new effect fades out the previous one.
export function playEffect(kind) {
  if (!state.enabled || !ensure()) return;
  if (ctx.state === 'suspended') ctx.resume();
  stopSfx();
  const out = ctx.createGain(); out.gain.value = 1; out.connect(sfxBus); current = out;
  const t = ctx.currentTime;
  if (kind === 'atv') {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), trem = ctx.createOscillator(), tg = ctx.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 700;
    o.frequency.setValueAtTime(48, t); o.frequency.linearRampToValueAtTime(95, t + 0.7); o.frequency.linearRampToValueAtTime(70, t + 1.2); o.frequency.linearRampToValueAtTime(120, t + 1.8);
    o2.frequency.setValueAtTime(24, t); o2.frequency.linearRampToValueAtTime(60, t + 1.8);
    trem.frequency.setValueAtTime(18, t); trem.frequency.linearRampToValueAtTime(34, t + 1.8); tg.gain.value = 0.12; trem.connect(tg).connect(g.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.15); g.gain.setValueAtTime(0.22, t + 1.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.3);
    const m2 = ctx.createGain(); m2.gain.value = 0.35; o2.connect(m2).connect(f);
    o.connect(f).connect(g).connect(out); [o, o2, trem].forEach(x => { x.start(t); x.stop(t + 2.4); });
  } else if (kind === 'water') {
    const s = ctx.createBufferSource(); s.buffer = noiseBuffer('white', 2);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.5); f.frequency.exponentialRampToValueAtTime(900, t + 1.6);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 1.9);
    for (let i = 0; i < 5; i++) { const o = ctx.createOscillator(), og = ctx.createGain(), tt = t + 0.2 + i * 0.22 + Math.random() * 0.1; o.frequency.setValueAtTime(500 + Math.random() * 400, tt); o.frequency.exponentialRampToValueAtTime(1400, tt + 0.07); og.gain.setValueAtTime(0.0001, tt); og.gain.exponentialRampToValueAtTime(0.08, tt + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, tt + 0.09); o.connect(og).connect(out); o.start(tt); o.stop(tt + 0.1); }
  } else if (kind === 'birds') {
    birdsong(out, 0.12); setTimeout(() => current === out && birdsong(out, 0.1), 650);
  } else {
    [[880, 0], [1318.5, 0.14]].forEach(([fr, d]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = fr; g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.2, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.9); o.connect(g).connect(out); o.start(t + d); o.stop(t + d + 1); });
  }
}

// Start the ambience on the first real interaction, if the visitor has sound on.
const first = () => { removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true); if (state.enabled) startAmbient(); };
export function armAmbient() { addEventListener('pointerdown', first, true); addEventListener('keydown', first, true); }
