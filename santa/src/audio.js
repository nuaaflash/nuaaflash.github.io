/* Santa Bomber — a fully procedural winter soundtrack, engine rumble and SFX.
   No sample files: every sound is synthesised the first time the player interacts. */
(function () {
  'use strict';
  const SB = (window.SB = window.SB || {});
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  // Note numbers for a few octaves (C4 = 60).
  const N = {
    C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, B3: 59,
    C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71,
    C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, B5: 83,
    C6: 84, D6: 86, E6: 88, F6: 89, G6: 91, A6: 93, B6: 95,
    C7: 96, D7: 98, E7: 100, F7: 101, G7: 103, A7: 105, B7: 107,
  };

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.ready = false;
      this.muted = false;
      try { this.muted = localStorage.getItem('santa-bomber-muted') === '1'; } catch {}
      this.musicTimer = null;
      this.musicStart = 0;
      this.nextNoteTime = 0;
      this.loopIndex = 0;
      this.mode = 'title';
      this.engine = null;
      this.wind = null;
      this.lastLockPing = 0;
    }

    async unlock() {
      if (!this.ctx) this.build();
      try {
        if (this.ctx && this.ctx.state === 'suspended') await this.ctx.resume();
      } catch {}
      return this.ready;
    }

    build() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = (this.ctx = new AC());
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 22;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.22;
      this.master.connect(comp).connect(ctx.destination);

      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.85;
      this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0;
      this.musicBus.connect(this.master);

      // One shared buffer of soft white noise for wind, bells and whooshes.
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;

      this.buildAmbient();
      this.ready = true;
      this.startMusic();
      this.setMode(this.mode);
    }

    buildAmbient() {
      const ctx = this.ctx;
      // --- Wind bed ---
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 520;
      windFilter.Q.value = 0.55;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.02;
      windSrc.connect(windFilter).connect(windGain).connect(this.master);
      windSrc.start();
      this.wind = { gain: windGain, filter: windFilter };

      // --- Engine: low saw/triangle pair + prop wash noise ---
      const engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 260;
      engineFilter.Q.value = 1.1;
      engineFilter.connect(engineGain).connect(this.master);

      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.value = 62;
      const gA = ctx.createGain();
      gA.gain.value = 0.22;
      oscA.connect(gA).connect(engineFilter);
      oscA.start();

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = 93;
      const gB = ctx.createGain();
      gB.gain.value = 0.32;
      oscB.connect(gB).connect(engineFilter);
      oscB.start();

      // Propeller flutter: gentle amplitude modulation.
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 10;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.025;
      lfo.connect(lfoGain).connect(engineGain.gain);
      lfo.start();

      const washSrc = ctx.createBufferSource();
      washSrc.buffer = this.noiseBuffer;
      washSrc.loop = true;
      const washFilter = ctx.createBiquadFilter();
      washFilter.type = 'bandpass';
      washFilter.frequency.value = 180;
      washFilter.Q.value = 0.9;
      const washGain = ctx.createGain();
      washGain.gain.value = 0.16;
      washSrc.connect(washFilter).connect(washGain).connect(engineFilter);
      washSrc.start();

      this.engine = { gain: engineGain, filter: engineFilter, oscA, oscB, lfo };
    }

    setMuted(muted) {
      this.muted = !!muted;
      try { localStorage.setItem('santa-bomber-muted', this.muted ? '1' : '0'); } catch {}
      if (this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, now, 0.035);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    setMode(mode) {
      this.mode = mode;
      if (!this.ready || !this.musicBus) return;
      const now = this.ctx.currentTime;
      const level = { title: 0.68, countdown: 0.62, playing: 0.5, paused: 0.17, result: 0.58 }[mode] ?? 0.5;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(level, now, 0.35);
      if (this.engine) {
        const eg = mode === 'playing' ? 1 : mode === 'countdown' ? 0.8 : mode === 'title' ? 0.42 : 0.12;
        this.engine.gain.gain.setTargetAtTime(0.065 * eg, now, 0.4);
      }
    }

    setFlight(speedRatio = 0.5, boost = 0) {
      if (!this.ready || !this.engine) return;
      const now = this.ctx.currentTime;
      const r = SB.U.clamp(speedRatio, 0, 1.3);
      this.engine.oscA.frequency.setTargetAtTime(54 + r * 26 + boost * 13, now, 0.12);
      this.engine.oscB.frequency.setTargetAtTime(82 + r * 38 + boost * 20, now, 0.12);
      this.engine.lfo.frequency.setTargetAtTime(8 + r * 7 + boost * 5, now, 0.15);
      this.engine.filter.frequency.setTargetAtTime(210 + r * 180 + boost * 180, now, 0.15);
      if (this.mode === 'playing') this.engine.gain.gain.setTargetAtTime(0.06 + r * 0.03 + boost * 0.025, now, 0.15);
      this.wind.gain.gain.setTargetAtTime(0.017 + r * 0.032 + boost * 0.02, now, 0.2);
      this.wind.filter.frequency.setTargetAtTime(380 + r * 480 + boost * 180, now, 0.2);
    }

    // ---------- tiny synthesis helpers ----------
    noise(duration, gain = 0.2, filter = 'lowpass', freq = 1000, q = 0.8, when = 0, freqEnd = null) {
      if (!this.ready) return;
      const ctx = this.ctx;
      const t = ctx.currentTime + when;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = filter;
      f.frequency.setValueAtTime(freq, t);
      if (freqEnd != null) f.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      src.connect(f).connect(g).connect(this.sfxBus);
      src.start(t, Math.random() * 1.5);
      src.stop(t + duration + 0.05);
    }

    tone(freq, opts = {}) {
      if (!this.ready) return;
      const ctx = this.ctx;
      const {
        type = 'sine', duration = 0.4, gain = 0.14, attack = 0.006,
        when = 0, freqEnd = null, pan = 0, detune = 0, delay = 0,
      } = opts;
      const t = ctx.currentTime + when + delay;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t);
      if (detune) osc.detune.value = detune;
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      let last = g;
      if (ctx.createStereoPanner && pan) {
        const p = ctx.createStereoPanner();
        p.pan.value = SB.U.clamp(pan, -1, 1);
        g.connect(p);
        last = p;
      }
      osc.connect(g);
      last.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + duration + 0.05);
    }

    bell(freq, opts = {}) {
      if (!this.ready) return;
      const { when = 0, gain = 0.11, duration = 0.9, pan = 0 } = opts;
      this.tone(freq, { type: 'sine', duration, gain, attack: 0.006, when, pan });
      this.tone(freq * 2.01, { type: 'sine', duration: duration * 0.62, gain: gain * 0.28, attack: 0.004, when, pan });
      this.tone(freq * 3.0, { type: 'triangle', duration: duration * 0.32, gain: gain * 0.1, attack: 0.003, when, pan });
    }

    // ---------- game SFX ----------
    click() {
      this.tone(620, { type: 'triangle', duration: 0.07, gain: 0.08 });
      this.tone(920, { type: 'sine', duration: 0.09, gain: 0.05, when: 0.02 });
    }

    hover() {
      this.tone(740, { type: 'sine', duration: 0.045, gain: 0.028 });
    }

    tick(urgent = false) {
      this.tone(urgent ? 980 : 760, { type: 'triangle', duration: 0.06, gain: urgent ? 0.09 : 0.06 });
      this.noise(0.035, 0.025, 'highpass', 3200);
    }

    countdown(final = false) {
      if (final) {
        [N.C5, N.E5, N.G5, N.C6, N.E6].forEach((n, i) => this.bell(midi(n), { when: i * 0.045, gain: 0.12, duration: 1.1 }));
        this.noise(0.45, 0.06, 'highpass', 4200);
      } else {
        this.bell(midi(N.G5), { gain: 0.13, duration: 0.5 });
        this.tone(midi(N.C5), { type: 'triangle', duration: 0.22, gain: 0.06 });
      }
    }

    lock() {
      if (!this.ready) return;
      const now = performance.now();
      if (now - this.lastLockPing < 180) return;
      this.lastLockPing = now;
      this.bell(midi(N.E6), { gain: 0.055, duration: 0.25 });
      this.bell(midi(N.A6), { gain: 0.045, duration: 0.3, when: 0.055 });
    }

    unlockLock() {}

    drop() {
      this.tone(760, { type: 'sine', duration: 0.42, gain: 0.075, freqEnd: 210 });
      this.tone(380, { type: 'triangle', duration: 0.38, gain: 0.055, freqEnd: 130 });
      this.noise(0.5, 0.085, 'bandpass', 1900, 0.9, 0, 300);
      this.tone(92, { type: 'sine', duration: 0.2, gain: 0.12, freqEnd: 52 });
      this.noise(0.2, 0.045, 'highpass', 2800, 0.7, 0.02);
    }

    hit(rating = 'good', combo = 1) {
      const scale = [N.C6, N.D6, N.E6, N.G6, N.A6, N.C7, N.D7, N.E7];
      const base = Math.min(6, Math.max(0, combo - 1));
      const offsets = rating === 'perfect' ? [1, 3, 4, 6] : rating === 'great' ? [0, 2, 4, 5] : [0, 2, 3, 5];
      const notes = offsets.map((o) => scale[Math.min(7, base + o)]);
      notes.forEach((n, i) => this.bell(midi(n), { when: i * 0.065, gain: 0.105 - i * 0.012, duration: 0.85, pan: (i - 1.5) * 0.22 }));
      this.tone(110, { type: 'sine', duration: 0.22, gain: 0.13, freqEnd: 58 });
      this.noise(0.35, 0.055, 'highpass', 5200, 0.7, 0.02);
      if (rating === 'perfect') {
        [N.C7, N.E7, N.G7].forEach((n, i) => this.bell(midi(n), { when: 0.24 + i * 0.055, gain: 0.05, duration: 0.6, pan: -0.3 + i * 0.3 }));
        this.noise(0.5, 0.05, 'highpass', 6500, 0.7, 0.12);
      }
      // tiny sleigh-bell shake on each hit
      for (let i = 0; i < 5; i++) this.noise(0.045, 0.022, 'bandpass', 7200 + i * 300, 3.2, 0.04 + i * 0.028);
    }

    miss(kind = 'ground') {
      if (kind === 'full') {
        this.tone(220, { type: 'triangle', duration: 0.18, gain: 0.07, freqEnd: 170 });
        this.tone(180, { type: 'sine', duration: 0.2, gain: 0.06, when: 0.09, freqEnd: 140 });
        return;
      }
      this.tone(185, { type: 'sine', duration: 0.28, gain: 0.1, freqEnd: 62 });
      this.noise(0.3, 0.11, 'lowpass', 380, 0.7);
      this.noise(0.14, 0.025, 'bandpass', 1400, 1.2, 0.02, 700);
    }

    timeBonus() {
      this.bell(midi(N.G6), { gain: 0.055, duration: 0.35 });
      this.bell(midi(N.C7), { gain: 0.045, duration: 0.45, when: 0.07 });
    }

    firework() {
      if (!this.ready) return;
      this.noise(0.6, 0.065, 'lowpass', 240, 0.7, 0, 80);
      this.tone(78, { type: 'sine', duration: 0.45, gain: 0.08, freqEnd: 42 });
      const base = 900 + Math.random() * 900;
      for (let i = 0; i < 6; i++) this.noise(0.09, 0.02, 'highpass', base + i * 400, 1.5, 0.08 + i * 0.055);
    }

    success() {
      const melody = [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6, N.C7];
      melody.forEach((n, i) => this.bell(midi(n), { when: i * 0.095, gain: 0.12, duration: 1.4, pan: (i - 3) * 0.12 }));
      [N.C4, N.G4, N.C5].forEach((n) => this.bell(midi(n), { when: 0.68, gain: 0.08, duration: 1.8 }));
      this.bell(midi(N.E7), { when: 0.74, gain: 0.065, duration: 1.5 });
      for (let i = 0; i < 8; i++) this.noise(0.06, 0.026, 'bandpass', 6000 + i * 350, 3, 0.72 + i * 0.04);
      this.noise(0.7, 0.045, 'highpass', 4800, 0.7, 0.5);
    }

    fail() {
      const melody = [N.G4, N.E4, N.C4, N.G3];
      melody.forEach((n, i) => this.bell(midi(n), { when: i * 0.24, gain: 0.1, duration: 1.1, pan: (i - 1.5) * 0.16 }));
      this.tone(92, { type: 'sine', duration: 0.7, gain: 0.1, freqEnd: 44, when: 0.72 });
      this.noise(0.5, 0.035, 'lowpass', 320, 0.6, 0.7);
    }

    startFlying() {
      this.tone(160, { type: 'sawtooth', duration: 0.45, gain: 0.06, freqEnd: 520 });
      this.noise(0.55, 0.08, 'bandpass', 500, 0.6, 0, 2400);
      this.bell(midi(N.C6), { when: 0.32, gain: 0.085, duration: 0.75 });
      this.bell(midi(N.G6), { when: 0.38, gain: 0.065, duration: 0.9 });
    }

    // ---------- looping music (original little waltz-of-the-chimneys melody) ----------
    startMusic() {
      if (!this.ready || this.musicTimer) return;
      const ctx = this.ctx;
      this.bpm = 108;
      this.beat = 60 / this.bpm;
      this.barLen = this.beat * 4;
      this.nextBarTime = ctx.currentTime + 0.15;
      this.barIndex = 0;
      this.musicTimer = setInterval(() => this.scheduleMusic(), 90);
    }

    scheduleMusic() {
      if (!this.ready || !this.ctx) return;
      const ctx = this.ctx;
      if (ctx.state !== 'running') return;
      while (this.nextBarTime < ctx.currentTime + 0.55) {
        this.scheduleBar(this.barIndex, this.nextBarTime);
        this.nextBarTime += this.barLen;
        this.barIndex++;
      }
    }

    scheduleBar(index, t0) {
      const ctx = this.ctx;
      const beats = this.beat;
      const bar = index % 8;
      const chords = [
        { root: N.C3, tones: [N.C4, N.E4, N.G4], bass: N.C3 },
        { root: N.A3, tones: [N.A3, N.C4, N.E4], bass: N.A2 || 45 },
        { root: N.F3, tones: [N.F3, N.A3, N.C4], bass: N.F2 || 41 },
        { root: N.G3, tones: [N.G3, N.B3, N.D4], bass: N.G2 || 43 },
        { root: N.C3, tones: [N.C4, N.E4, N.G4], bass: N.C3 },
        { root: N.A3, tones: [N.A3, N.C4, N.E4], bass: 45 },
        { root: N.F3, tones: [N.F3, N.A3, N.C4], bass: 41 },
        { root: N.G3, tones: [N.G3, N.B3, N.D4], bass: 43 },
      ];
      const chord = chords[bar];
      const melody = [
        [[0, N.E5], [1, N.G5], [1.5, N.C6], [2.5, N.B5], [3, N.G5]],
        [[0, N.A5], [1, N.C6], [1.5, N.E6], [2.5, N.D6], [3, N.C6]],
        [[0, N.A5], [1, N.C6], [1.5, N.F6], [2.5, N.E6], [3, N.C6]],
        [[0, N.B5], [1, N.D6], [1.5, N.G6], [2.5, N.F6], [3, N.D6]],
        [[0, N.E6], [1, N.C6], [1.5, N.G5], [2.5, N.A5], [3, N.C6]],
        [[0, N.E6], [1, N.D6], [1.5, N.C6], [2.5, N.A5], [3, N.E5]],
        [[0, N.F5], [1, N.A5], [1.5, N.C6], [2.5, N.A5], [3, N.F5]],
        [[0, N.G5], [1, N.B5], [1.5, N.D6], [2.5, N.B5], [3, N.G5]],
      ][bar];
      const bus = this.musicBus;
      const t = (offset) => t0 + offset * beats;

      // Sparkling music-box melody
      melody.forEach(([b, n], i) => {
        this.musicBell(midi(n), t(b), 0.075 + (i === 0 ? 0.02 : 0), 0.95, bus, (i % 3 - 1) * 0.22);
        if (i === 0 || i === 2) this.musicBell(midi(n + 12), t(b) + 0.015, 0.018, 0.55, bus);
      });

      // Warm, airy pad chord
      chord.tones.forEach((n, i) => this.musicPad(midi(n), t(0), 0.047, this.barLen * 0.98, bus, i === 1 ? 0 : i === 0 ? -0.45 : 0.45));
      this.musicPad(midi(chord.bass), t(0), 0.055, this.barLen * 0.95, bus, 0, 'triangle');

      // Bouncy low bass on beats 1 and 3 (and a pickup on the last eighth)
      [0, 2, 3.5].forEach((b, i) => {
        this.musicPluck(midi(chord.bass + (i === 2 ? 12 : 0)), t(b), 0.09, 0.6, bus);
      });

      // Soft sleigh bells — the fa-la-la sparkle
      const jingle = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
      jingle.forEach((b, i) => {
        this.musicShaker(t(b), i % 2 === 0 ? 0.028 : 0.018, bus, i % 2 ? 0.4 : -0.4);
      });
      // Counter-arpeggio twinkles
      const twinkle = [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75];
      twinkle.forEach((b, i) => {
        const n = chord.tones[(i + bar) % 3] + 24;
        this.musicBell(midi(n), t(b), 0.021, 0.4, bus, i % 2 ? 0.55 : -0.55);
      });
    }

    musicBell(freq, when, gain, duration, bus, pan = 0) {
      const ctx = this.ctx;
      const t = Math.max(when, ctx.currentTime + 0.01);
      this._voice(freq, 'sine', t, duration, gain, bus, pan);
      this._voice(freq * 2.005, 'sine', t, duration * 0.55, gain * 0.24, bus, pan);
      this._voice(freq * 3.01, 'triangle', t, duration * 0.22, gain * 0.08, bus, pan);
    }

    musicPad(freq, when, gain, duration, bus, pan = 0, type = 'sine') {
      if (freq < 130) return; // keep the pad out of the sub-bass range
      const ctx = this.ctx;
      const t = Math.max(when, ctx.currentTime + 0.01);
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + Math.min(0.8, duration * 0.3));
      g.gain.setValueAtTime(gain, t + duration * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      let out = g;
      if (ctx.createStereoPanner && pan) {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        g.connect(p);
        out = p;
      }
      osc.connect(g);
      out.connect(bus);
      osc.start(t);
      osc.stop(t + duration + 0.08);
    }

    musicPluck(freq, when, gain, duration, bus) {
      const ctx = this.ctx;
      const t = Math.max(when, ctx.currentTime + 0.01);
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(g).connect(bus);
      osc.start(t);
      osc.stop(t + duration + 0.05);
    }

    musicShaker(when, gain, bus, pan = 0) {
      const ctx = this.ctx;
      const t = Math.max(when, ctx.currentTime + 0.01);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 6800 + Math.random() * 1800;
      f.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      let out = g;
      if (ctx.createStereoPanner && pan) {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        g.connect(p);
        out = p;
      }
      src.connect(f).connect(g);
      out.connect(bus);
      src.start(t, Math.random() * 1.1);
      src.stop(t + 0.16);
    }

    _voice(freq, type, t, duration, gain, bus, pan = 0) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      let out = g;
      if (ctx.createStereoPanner && pan) {
        const p = ctx.createStereoPanner();
        p.pan.value = SB.U.clamp(pan, -1, 1);
        g.connect(p);
        out = p;
      }
      osc.connect(g);
      out.connect(bus);
      osc.start(t);
      osc.stop(t + duration + 0.05);
    }
  }

  SB.AudioEngine = AudioEngine;
  SB.audio = new AudioEngine();
})();
