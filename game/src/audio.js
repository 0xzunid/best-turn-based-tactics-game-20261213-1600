// Salt & Cinder — fully synthesised WebAudio: wind over the salt flats,
// sword and bow, cinder fire, mending chimes, horns and victory bells.
// No audio files, no network. Starts on the first user gesture.
export function createAudio() {
  let ctx = null, master = null, muted = false, ambientStarted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.2, filterFreq = 1200, delay = 0, type = 'bandpass') {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(t0);
  }

  // Low wind: looped filtered noise, breathing slowly. Plus a far-off bell.
  function startAmbient() {
    if (ambientStarted || !ctx) return;
    ambientStarted = true;
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    const g = ctx.createGain(); g.gain.value = 0.16;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain); lfoGain.connect(g.gain);
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(); lfo.start();
  }

  const sounds = {
    select: () => tone(660, 0.07, 'triangle', 0.12),
    step: () => { noise(0.09, 0.1, 500); noise(0.09, 0.08, 420, 0.11); },
    sword: () => { noise(0.16, 0.22, 2600); tone(180, 0.14, 'square', 0.06, 70); },
    bow: () => { tone(900, 0.16, 'sawtooth', 0.05, 240); noise(0.1, 0.1, 1800, 0.02); },
    fire: () => { noise(0.5, 0.26, 700, 0, 'lowpass'); tone(90, 0.45, 'sine', 0.22, 45); },
    heal: () => { tone(784, 0.35, 'sine', 0.14); tone(1175, 0.45, 'sine', 0.1, null, 0.1); },
    guard: () => { tone(320, 0.18, 'triangle', 0.16, 240); noise(0.08, 0.08, 900); },
    death: () => { tone(220, 0.5, 'triangle', 0.18, 55); noise(0.3, 0.12, 400, 0, 'lowpass'); },
    horn: () => { tone(196, 0.5, 'sawtooth', 0.1); tone(294, 0.6, 'sawtooth', 0.09, null, 0.16); },
    round: () => tone(523, 0.22, 'triangle', 0.1),
    victory: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.55, 'triangle', 0.15, null, i * 0.16)),
    defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'triangle', 0.13, null, i * 0.22)),
  };

  return {
    unlock: ensure,
    play(name) { if (ctx && !muted && sounds[name]) sounds[name](); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
  };
}
