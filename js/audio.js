'use strict';

// Short synthesized strike and shot. Combat never reads this file.
(function (root) {
  let ctx = null;
  let master = null;
  const last = { hit: 0, shot: 0 };

  function ac() {
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function burst(c, t, dur, peak) {
    const g = c.createGain();
    g.connect(master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    return g;
  }

  function hit() {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    if (t - last.hit < 0.055) return;
    last.hit = t;
    const pitch = 0.9 + Math.random() * 0.18;
    const frames = Math.floor(c.sampleRate * 0.045);
    const buffer = c.createBuffer(1, frames, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    const noise = c.createBufferSource();
    noise.buffer = buffer;
    const band = c.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1600 * pitch;
    band.Q.value = 0.6;
    noise.connect(band);
    band.connect(burst(c, t, 0.05, 0.5));
    noise.start(t);
    noise.stop(t + 0.05);

    const body = c.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(190 * pitch, t);
    body.frequency.exponentialRampToValueAtTime(62 * pitch, t + 0.1);
    body.connect(burst(c, t, 0.11, 0.42));
    body.start(t);
    body.stop(t + 0.12);

    const ring = c.createOscillator();
    ring.type = 'square';
    ring.frequency.setValueAtTime(920 * pitch, t);
    ring.frequency.exponentialRampToValueAtTime(240 * pitch, t + 0.05);
    ring.connect(burst(c, t, 0.045, 0.12));
    ring.start(t);
    ring.stop(t + 0.05);
  }

  function shot() {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    if (t - last.shot < 0.07) return;
    last.shot = t;
    const pitch = 0.94 + Math.random() * 0.14;
    const frames = Math.floor(c.sampleRate * 0.04);
    const buffer = c.createBuffer(1, frames, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    const noise = c.createBufferSource();
    noise.buffer = buffer;
    const high = c.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 1200;
    noise.connect(high);
    high.connect(burst(c, t, 0.04, 0.28));
    noise.start(t);
    noise.stop(t + 0.04);

    const string = c.createOscillator();
    string.type = 'triangle';
    string.frequency.setValueAtTime(980 * pitch, t);
    string.frequency.exponentialRampToValueAtTime(360 * pitch, t + 0.08);
    string.connect(burst(c, t, 0.09, 0.34));
    string.start(t);
    string.stop(t + 0.09);
  }

  function play(kind) {
    if (kind === 'shot') shot();
    else hit();
  }

  root.CastleAudio = { play: play, unlock: ac };
})(typeof globalThis !== 'undefined' ? globalThis : this);
