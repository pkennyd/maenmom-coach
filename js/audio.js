/* 맨몸코치 — 소리: 음성 안내(Voice), 신호음·배경음악(Snd), 화면 꺼짐 방지(Awake) */
(function () {
  'use strict';

  // ───────── 오디오 컨텍스트 + 음악 ─────────
  const Snd = {
    ctx: null, master: null, music: null, sfx: null, noise: null,
    vol: 0.6, sfxVol: 0.8, musicOn: true, beepsOn: true, style: 'drive',
    ducked: false,
    ensure() {
      try {
        if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
      } catch (e) { /* 지원하지 않으면 무시 */ }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AC({ latencyHint: 'interactive' });
        const c = this.ctx;
        this.master = c.createDynamicsCompressor();
        this.master.threshold.value = -10; this.master.ratio.value = 4;
        this.master.connect(c.destination);
        this.music = c.createGain(); this.music.gain.value = this.musicOn ? this.vol * 0.55 : 0; this.music.connect(this.master);
        this.sfx = c.createGain(); this.sfx.gain.value = this.sfxVol; this.sfx.connect(this.master);
        const len = c.sampleRate;
        this.noise = c.createBuffer(1, len, c.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state !== 'running') { try { this.ctx.resume(); } catch (e) { } }
      return this.ctx;
    },
    // 아이폰에서 탭 안에 짧은 무음을 재생해 소리를 깨운다
    unlock() {
      const c = this.ensure(); if (!c) return;
      const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
      s.buffer = b; s.connect(c.destination); s.start(0);
    },
    now() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000; },
    running() { return !!(this.ctx && this.ctx.state === 'running'); },
    beep(t, f, dur, v) {
      if (!this.beepsOn || !this.ctx) return;
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.5, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + dur + 0.02);
    },
    tick(t) { this.beep(t, 1600, 0.05, 0.18); },
    count(t) { this.beep(t, 880, 0.14, 0.45); },
    go(t) { this.beep(t, 1320, 0.42, 0.55); },
    setVol(v) { this.vol = v; this.applyGain(); },
    setMusic(on) { this.musicOn = on; this.applyGain(); },
    duck(on) { this.ducked = on; this.applyGain(0.06); },
    applyGain(tc) {
      if (!this.music) return;
      const target = this.musicOn ? this.vol * 0.55 * (this.ducked ? 0.32 : 1) : 0;
      this.music.gain.setTargetAtTime(target, this.ctx.currentTime, tc || 0.12);
    }
  };

  // 음 이름 → 주파수
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  // 4마디 진행: Am – F – C – G
  const CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const BASS = [45, 41, 48, 43];

  const Music = {
    on: false, bpm: 120, level: 0, step: 0, next: 0, timer: 0, paused: false,
    // level: 0 휴식(패드) · 1 워밍업/마무리(가벼운 비트) · 2 운동 · 3 고강도 · -1 스트레칭(잔잔)
    start() {
      const c = Snd.ensure(); if (!c) return;
      if (this.timer) return;
      this.on = true; this.paused = false;
      this.next = c.currentTime + 0.05; this.step = 0;
      this.timer = setInterval(() => this.pump(), 25);
    },
    stop() { clearInterval(this.timer); this.timer = 0; this.on = false; },
    pause() { this.paused = true; },
    resume() { if (!Snd.ctx) return; this.paused = false; this.next = Snd.ctx.currentTime + 0.05; },
    // 단계가 바뀌는 순간 박자 기준점을 그 시각으로 다시 맞춘다
    phase(bpm, level, at) {
      this.bpm = bpm; this.level = level;
      if (!Snd.ctx) return;
      const six = 60 / bpm / 4, now = Snd.ctx.currentTime + 0.005;
      const a = at || now;
      if (a >= now) { this.next = a; this.step = 0; }
      else { const n = Math.ceil((now - a) / six); this.next = a + n * six; this.step = n; }
    },
    pump() {
      if (this.paused || !Snd.ctx || Snd.ctx.state !== 'running') return;
      const c = Snd.ctx, ahead = c.currentTime + 0.12;
      if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.02;
      while (this.next < ahead) {
        this.play(this.step, this.next);
        this.next += 60 / this.bpm / 4;
        this.step++;
      }
    },
    play(i, t) {
      if (!Snd.musicOn) return;
      const s = i % 16, bar = Math.floor(i / 16) % 4, lv = this.level, beat = 60 / this.bpm;
      const hip = Snd.style === 'hiphop';
      if (lv <= 0) {
        if (s === 0) pad(t, CH[bar], beat * 4, lv < 0 ? 0.09 : 0.11);
        if (lv === 0 && (s === 4 || s === 12)) hat(t, 0.035, false);
        if (lv < 0 && (s === 0 || s === 6 || s === 10)) pluck(t, CH[bar][(s / 2) % 3] + 12, 0.05, 0.6);
        return;
      }
      if (s === 0) pad(t, CH[bar], beat * 4, 0.05);
      if (hip) {
        if ([0, 7, 10].includes(s) || (lv >= 2 && s === 3 && bar % 2)) kick(t, 0.95);
        if (s === 4 || s === 12) clap(t, lv >= 2 ? 0.5 : 0.32);
        if (s % 2 === 0) hat(t + (s % 4 === 2 ? beat * 0.06 : 0), lv >= 3 ? 0.11 : 0.07, false);
        if (lv >= 3 && s % 2 === 1) hat(t, 0.04, false);
        if (s === 0 || s === 10) bass(t, BASS[bar], beat * 1.4, 0.32);
        if (lv >= 2 && (s === 6 || s === 14)) pluck(t, CH[bar][s === 6 ? 1 : 2] + 12, 0.07, 0.25);
      } else {
        if (lv >= 2 ? s % 4 === 0 : (s === 0 || s === 8)) kick(t, 1);
        if (lv >= 2 && (s === 4 || s === 12)) clap(t, 0.42);
        if (lv === 1 && (s === 4 || s === 12)) clap(t, 0.18);
        if (s % 2 === 0) hat(t, s % 4 === 2 ? 0.09 : 0.05, lv >= 3 && s % 4 === 2);
        if (lv >= 3 && s % 2 === 1) hat(t, 0.035, false);
        if (lv >= 2 ? s % 4 === 2 : (s === 2 || s === 10)) bass(t, BASS[bar] + (s === 14 ? 12 : 0), beat * 0.45, 0.3);
        if (lv >= 2) {
          const arp = lv >= 3 ? [0, 2, 3, 5, 6, 8, 10, 11, 13, 14] : [0, 3, 6, 10, 13];
          if (arp.includes(s)) pluck(t, CH[bar][s % 3] + 12, lv >= 3 ? 0.07 : 0.055, lv >= 3 ? 0.18 : 0.22);
        }
      }
    }
  };

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function kick(t, v) {
    const c = Snd.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    env(g, t, 0.003, v, 0.32); o.connect(g); g.connect(Snd.music); o.start(t); o.stop(t + 0.4);
  }
  function noiseHit(t, v, type, f, q, d) {
    const c = Snd.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = Snd.noise; fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q;
    env(g, t, 0.002, v, d); s.connect(fl); fl.connect(g); g.connect(Snd.music);
    s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
  }
  function clap(t, v) {
    noiseHit(t, v, 'bandpass', 1700, 0.9, 0.16);
    noiseHit(t + 0.012, v * 0.6, 'bandpass', 1200, 0.8, 0.12);
  }
  function hat(t, v, open) { noiseHit(t, v, 'highpass', 7200, 0, open ? 0.2 : 0.045); }
  function bass(t, m, len, v) {
    const c = Snd.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = mtof(m);
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(700, t); fl.frequency.exponentialRampToValueAtTime(180, t + len);
    env(g, t, 0.01, v, len); o.connect(fl); fl.connect(g); g.connect(Snd.music); o.start(t); o.stop(t + len + 0.05);
  }
  function pluck(t, m, v, d) {
    const c = Snd.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = mtof(m);
    fl.type = 'lowpass'; fl.frequency.value = 2600;
    env(g, t, 0.004, v, d); o.connect(fl); fl.connect(g); g.connect(Snd.music); o.start(t); o.stop(t + d + 0.05);
  }
  function pad(t, chord, len, v) {
    const c = Snd.ctx, fl = c.createBiquadFilter(), g = c.createGain();
    fl.type = 'lowpass'; fl.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.6, len * 0.3));
    g.gain.setValueAtTime(v, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.2);
    fl.connect(g); g.connect(Snd.music);
    chord.forEach((m, i) => {
      [-6, 6].forEach(det => {
        const o = c.createOscillator(); o.type = i ? 'triangle' : 'sawtooth';
        o.frequency.value = mtof(m); o.detune.value = det; o.connect(fl); o.start(t); o.stop(t + len + 0.3);
      });
    });
  }

  // ───────── 음성 안내 ─────────
  const NUM = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
  const TENS = ['', '열', '스물', '서른', '마흔', '쉰'];
  const korCount = n => (n < 10 ? NUM[n] : TENS[Math.floor(n / 10)] + (n % 10 ? NUM[n % 10] : ''));
  const sinoNum = n => {
    const d = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
    if (n === 0) return '영';
    let s = '';
    if (n >= 100) { s += (Math.floor(n / 100) > 1 ? d[Math.floor(n / 100)] : '') + '백'; n %= 100; }
    if (n >= 10) { s += (Math.floor(n / 10) > 1 ? d[Math.floor(n / 10)] : '') + '십'; n %= 10; }
    return s + d[n];
  };

  const Voice = {
    on: true, rate: 1.0, voice: null, voiceURI: '', list: [], until: 0, timer: 0, onDuck: null,
    ok() { return 'speechSynthesis' in window; },
    load() {
      if (!this.ok()) return [];
      const all = speechSynthesis.getVoices() || [];
      this.list = all.filter(v => /^ko/i.test(v.lang));
      this.pick();
      return this.list;
    },
    pick() {
      const L = this.list;
      this.voice = L.find(v => v.voiceURI === this.voiceURI) ||
        L.find(v => /premium|enhanced|향상|고품질/i.test(v.name)) ||
        L.find(v => /yuna|유나/i.test(v.name)) || L[0] || null;
    },
    init() {
      if (!this.ok()) return;
      this.load();
      speechSynthesis.onvoiceschanged = () => this.load();
    },
    est(text) {
      const han = (text.match(/[가-힣]/g) || []).length;
      const other = text.replace(/[가-힣\s]/g, '').length;
      return (han / 5.8 + other / 9) / this.rate + 0.35;
    },
    busy() { return performance.now() / 1000 < this.until; },
    // flush: 말하고 있는 것을 끊고 바로 말한다
    say(text, o) {
      o = o || {};
      if (!this.on || !this.ok() || !text) return 0;
      const go = () => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR'; if (this.voice) u.voice = this.voice;
        u.rate = this.rate * (o.rate || 1); u.pitch = o.pitch || 1; u.volume = 1;
        const d = this.est(text) / (o.rate || 1);
        this.until = performance.now() / 1000 + d;
        Snd.duck(true);
        clearTimeout(this.timer);
        this.timer = setTimeout(() => Snd.duck(false), d * 1000 + 250);
        u.onend = u.onerror = () => { if (performance.now() / 1000 >= this.until - 0.3) { clearTimeout(this.timer); Snd.duck(false); } };
        speechSynthesis.speak(u);
      };
      if (speechSynthesis.speaking || speechSynthesis.pending) {
        if (o.flush === false) return 0;
        speechSynthesis.cancel();
        setTimeout(go, 60);
      } else go();
      return this.est(text);
    },
    stop() { if (this.ok()) speechSynthesis.cancel(); this.until = 0; clearTimeout(this.timer); Snd.duck(false); },
    // 탭 안에서 불러 아이폰 음성을 깨운다
    unlock(text) {
      if (!this.ok()) return;
      if (text) { this.say(text); return; }
      const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u);
    },
    count: korCount,
    num: sinoNum
  };

  // ───────── 화면 꺼짐 방지 ─────────
  const Awake = {
    lock: null, video: null, want: false,
    async on() {
      this.want = true;
      try {
        if ('wakeLock' in navigator) {
          this.lock = await navigator.wakeLock.request('screen');
          this.lock.addEventListener('release', () => { this.lock = null; });
          return 'lock';
        }
      } catch (e) { /* 막혀 있으면 영상 방식으로 */ }
      try {
        if (!this.video) {
          const v = document.createElement('video');
          v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.muted = true; v.loop = true;
          v.src = 'assets/awake.mp4';
          v.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.01;pointer-events:none';
          document.body.appendChild(v); this.video = v;
        }
        await this.video.play();
        return 'video';
      } catch (e) { return 'none'; }
    },
    off() {
      this.want = false;
      try { this.lock && this.lock.release(); } catch (e) { }
      this.lock = null;
      if (this.video) this.video.pause();
    },
    refresh() { if (this.want && document.visibilityState === 'visible' && !this.lock) this.on(); }
  };
  document.addEventListener('visibilitychange', () => Awake.refresh());

  window.Snd = Snd; window.Music = Music; window.Voice = Voice; window.Awake = Awake;
})();
