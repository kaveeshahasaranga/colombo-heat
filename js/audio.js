// =====================================================
// AUDIO - engine, siren, tyre, crash. Audio files nathuwa code ekenma.
// =====================================================

const sound = { ready: false, muted: false };

function startAudio() {
  if (sound.ready || !window.AudioContext) return;
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = sound.muted ? 0 : 0.5;
  master.connect(ctx.destination);

  const silent = () => {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(master);
    return gain;
  };
  const oscillator = (type, output) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.connect(output);
    osc.start();
    return osc;
  };

  // Engine: osc 2k + filter ekak
  const engineGain = silent();
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = "lowpass";
  engineFilter.connect(engineGain);
  const engineA = oscillator("sawtooth", engineFilter);
  const engineB = oscillator("square", engineFilter);

  const sirenGain = silent();
  const siren = oscillator("triangle", sirenGain);

  // Noise: tyre sound ekatai crash ekatai
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const skidGain = silent();
  const skidFilter = ctx.createBiquadFilter();
  skidFilter.type = "bandpass";
  skidFilter.frequency.value = 1300;
  skidFilter.Q.value = 2.5;
  skidFilter.connect(skidGain);
  const skid = ctx.createBufferSource();
  skid.buffer = noise;
  skid.loop = true;
  skid.connect(skidFilter);
  skid.start();

  Object.assign(sound, { ready: true, ctx, master, noise, engineGain, engineFilter, engineA, engineB, siren, sirenGain, skidGain });
}

function updateAudio(car, input, sirenDistance, time) {
  if (!sound.ready) return;
  const now = sound.ctx.currentTime;
  const set = (param, value) => param.setTargetAtTime(value, now, 0.05);

  // Gear 5k: wege wadi wenakota sound eka naginawa, gear maru wenakota bahinawa
  const pace = Math.abs(car.speed);
  const gear = Math.min(4, Math.floor(pace / 11));
  const revs = 0.35 + 0.65 * clamp((pace - gear * 11) / 13, 0, 1);
  const hz = 45 + revs * 85 + gear * 7;
  set(sound.engineA.frequency, hz);
  set(sound.engineB.frequency, hz / 2);
  set(sound.engineFilter.frequency, 350 + revs * 900 + (input.nitro ? 1500 : 0));
  set(sound.engineGain.gain, 0.1 + (input.gas ? 0.1 : 0) + (input.nitro ? 0.07 : 0));

  set(sound.siren.frequency, 760 + Math.sin(time * 3.2) * 330);
  set(sound.sirenGain.gain, sirenDistance < 160 ? 0.13 * (1 - sirenDistance / 160) ** 1.5 : 0);
  set(sound.skidGain.gain, Math.abs(car.slip) > 5 ? Math.min(0.3, Math.abs(car.slip) * 0.018) : 0);
}

function quietAudio() {
  if (!sound.ready) return;
  for (const gain of [sound.engineGain, sound.sirenGain, sound.skidGain]) {
    gain.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.08);
  }
}

function playCrash(impact) {
  if (!sound.ready) return;
  const { ctx } = sound;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = sound.noise;
  filter.type = "lowpass";
  filter.frequency.value = 500 + impact * 60;
  gain.gain.setValueAtTime(clamp(impact / 30, 0.1, 0.8), ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
  source.connect(filter).connect(gain).connect(sound.master);
  source.start(0, Math.random() * 0.5, 0.42);
}

// Wahana horn eka: dura wadi wenakota sadde adui
function playHorn(hz, distance) {
  if (!sound.ready || distance > 70) return;
  const { ctx } = sound;
  const gain = ctx.createGain();
  const level = 0.09 * (1 - distance / 70);
  gain.gain.setValueAtTime(level, ctx.currentTime);
  gain.gain.setValueAtTime(level, ctx.currentTime + 0.28);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.36);
  gain.connect(sound.master);
  for (const tone of [hz, hz * 1.26]) {
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = tone;
    osc.connect(gain);
    osc.start();
    osc.stop(ctx.currentTime + 0.38);
  }
}

// Podi "beep" ekak (race eke 3, 2, 1 saha garage eka)
function playBeep(hz, seconds) {
  if (!sound.ready) return;
  const { ctx } = sound;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.16, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + seconds);
  gain.connect(sound.master);
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = hz;
  osc.connect(gain);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

function toggleMute() {
  sound.muted = !sound.muted;
  if (sound.ready) sound.master.gain.setTargetAtTime(sound.muted ? 0 : 0.5, sound.ctx.currentTime, 0.03);
  return sound.muted;
}
