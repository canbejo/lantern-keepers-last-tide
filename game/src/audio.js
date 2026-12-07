// Procedural WebAudio sound effects and coastal wind/wave ambience with mute toggle.
(function (root) {
  'use strict';

  const LG = (root.LanternGame = root.LanternGame || {});

  let ctx = null;
  let masterGain = null;
  let ambienceGain = null;
  let ambienceStarted = false;
  let muted = false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }
    const AudioCtx = root.AudioContext || root.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.42;
      masterGain.connect(ctx.destination);
    } catch (_) {
      ctx = null;
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx, seconds) {
    const length = Math.floor(audioCtx.sampleRate * seconds);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.045 * white) / 1.045;
      data[i] = last * 2.8;
    }
    return buffer;
  }

  function startAmbience() {
    if (ambienceStarted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    ambienceStarted = true;

    ambienceGain = audioCtx.createGain();
    ambienceGain.gain.value = 0.22;
    ambienceGain.connect(masterGain);

    // Slow rolling surf layer
    const surfSrc = audioCtx.createBufferSource();
    surfSrc.buffer = createNoiseBuffer(audioCtx, 4);
    surfSrc.loop = true;

    const surfFilter = audioCtx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 340;
    surfFilter.Q.value = 1.2;

    const surfLfo = audioCtx.createOscillator();
    surfLfo.frequency.value = 0.14;
    const surfLfoGain = audioCtx.createGain();
    surfLfoGain.gain.value = 140;
    surfLfo.connect(surfLfoGain);
    surfLfoGain.connect(surfFilter.frequency);

    const surfLevel = audioCtx.createGain();
    surfLevel.gain.value = 0.55;

    surfSrc.connect(surfFilter);
    surfFilter.connect(surfLevel);
    surfLevel.connect(ambienceGain);

    // High coastal wind whisper
    const windSrc = audioCtx.createBufferSource();
    windSrc.buffer = createNoiseBuffer(audioCtx, 3);
    windSrc.loop = true;

    const windFilter = audioCtx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 720;
    windFilter.Q.value = 3.2;

    const windLfo = audioCtx.createOscillator();
    windLfo.frequency.value = 0.09;
    const windLfoGain = audioCtx.createGain();
    windLfoGain.gain.value = 210;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    const windLevel = audioCtx.createGain();
    windLevel.gain.value = 0.16;

    windSrc.connect(windFilter);
    windFilter.connect(windLevel);
    windLevel.connect(ambienceGain);

    surfSrc.start();
    surfLfo.start();
    windSrc.start();
    windLfo.start();
  }

  function unlock() {
    const audioCtx = ensureContext();
    if (audioCtx) startAmbience();
  }

  function playTone(freq, duration, type, peak, slideTo) {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak || 0.16, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playClick() {
    playTone(520, 0.06, 'triangle', 0.12, 340);
  }

  function playStep() {
    playTone(135, 0.055, 'sine', 0.06, 92);
  }

  function playPickup() {
    playTone(440, 0.14, 'triangle', 0.14, 554);
    setTimeout(function () {
      playTone(659.25, 0.22, 'sine', 0.16, 668);
    }, 70);
  }

  function playSuccess() {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach(function (n, idx) {
      setTimeout(function () {
        playTone(n, 0.36, 'triangle', 0.15);
      }, idx * 85);
    });
  }

  function playWrong() {
    playTone(230, 0.13, 'sawtooth', 0.07, 175);
  }

  function playLanternFlare() {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    const src = audioCtx.createBufferSource();
    src.buffer = createNoiseBuffer(audioCtx, 0.9);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.45);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(now);
    src.stop(now + 0.9);
    playSuccess();
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, ctx.currentTime, 0.04);
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function isMuted() {
    return muted;
  }

  LG.Audio = {
    unlock: unlock,
    playClick: playClick,
    playStep: playStep,
    playPickup: playPickup,
    playSuccess: playSuccess,
    playWrong: playWrong,
    playLanternFlare: playLanternFlare,
    setMuted: setMuted,
    toggleMute: toggleMute,
    isMuted: isMuted,
  };
})(window);
