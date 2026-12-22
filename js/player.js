/* 맨몸코치 — 운동 진행 엔진
   하나의 기준 시계(오디오 시계)로 단계 전환·횟수 세기·신호음·음악 박자를 맞춘다. */
(function () {
  'use strict';
  const { byId } = DB;
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); if (c < 0xac00 || c > 0xd7a3) return w + b; return w + (((c - 0xac00) % 28) ? a : b); };
  const secTxt = s => (s >= 60 ? (s % 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s / 60}분`) : `${s}초`);

  // 음성 조각: 값(12회 / 30초, 한쪽씩)
  function vtSegs(st) {
    if (!st || st.k !== 'work') return [];
    const ex = byId[st.id];
    const v = st.md === 'r' ? `${st.reps}회.` : `${secTxt(st.d)}.`;
    return ex && ex.uni === 'each' ? ['한쪽씩', v] : [v];
  }
  const titleSeg = t => { const s = `${josa(t, '을', '를')} 시작합니다.`; return Voice.has(s) ? s : '오늘 운동을 시작합니다.'; };
  // 동작 하나에 딸린 음성 조각 전부(미리 불러오기용)
  function exSegs(ex) {
    if (!ex) return [];
    const n = ex.n;
    return [`${n}.`, `다음, ${n}.`, `첫 동작은 ${n},`, `다음은 ${n},`, `다음 라운드 첫 동작은 ${n}입니다.`, `${n} 연습을 시작합니다.`, ex.k, ex.half].concat(ex.cu || []).filter(Boolean);
  }
  function explainText(ex) { return `${ex.n}. ${ex.b} 방법. ${ex.st.join(' ')} 주의할 점. ${ex.er.join(', ')}. ${ex.br || ''}`.trim(); }

  function valTxt(st) {
    if (!st || st.k !== 'work') return '';
    const ex = byId[st.id];
    if (st.md === 'r') return `${st.reps}회${ex && ex.uni === 'each' ? ', 한쪽씩' : ''}`;
    return `${secTxt(st.d)}${ex && ex.uni === 'each' ? ', 한쪽씩' : ''}`;
  }

  function doneSegs(dur, kcal) {
    const m = Math.min(180, Math.max(1, Math.round(dur / 60))), k = Math.min(1500, Math.round(kcal / 10) * 10);
    return ['운동 완료!', `오늘 ${m}분 동안,`].concat(k >= 10 ? [`약 ${k}킬로칼로리를 썼어요.`] : []).concat(['정말 잘했어요.']);
  }

  class Player {
    constructor(S, st, ui) {
      this.S = S; this.st = st; this.ui = ui || {};
      this.set = st.settings;
      this.steps = Plan.compile(S, { prep: this.set.prep, restScale: this.set.restScale });
      this.i = -1; this.t0 = 0; this.paused = false; this.pausedAt = 0; this.ev = [];
      this.started = 0; this.activeTime = 0; this.lastSay = -9; this.skipped = 0; this.swapped = [];
      this.timer = 0; this.useAudio = false; this.stallSince = 0; this.saidCues = {};
    }
    now() { return this.useAudio && Snd.ctx ? Snd.ctx.currentTime : performance.now() / 1000; }
    detail() { return this.set.detail || 'normal'; }

    async start() {
      Snd.musicOn = !!this.set.music; Snd.vol = this.set.musicVol; Snd.beepsOn = this.set.beeps !== false; Snd.style = this.set.style || 'drive';
      const c = Snd.ensure();
      Snd.unlock();
      Voice.on = this.set.voice !== false; Voice.rate = this.set.rate || 1; Voice.voiceURI = this.set.voiceURI || ''; Voice.pick(); Voice.setVoice(this.set.vid || 'injoon');
      Voice.unlock();
      if (c) { try { await Promise.race([c.resume(), new Promise(r => setTimeout(r, 400))]); } catch (e) { } }
      this.useAudio = Snd.running();
      Snd.applyGain();
      if (this.useAudio) Music.start();
      // 자연 음성 파일을 미리 불러온다(처음 한 번만 몇 초 걸리고, 그다음은 기기에 저장된 것을 쓴다)
      if (this.set.voice !== false && Voice.vid !== 'device') {
        this.ui.onLoading && this.ui.onLoading(true);
        await Promise.race([Voice.loadMan(), new Promise(r => setTimeout(r, 4000))]);
        await Voice.preload(this.allSegs(), 9000, (a, b) => this.ui.onLoading && this.ui.onLoading(true, a, b));
        this.ui.onLoading && this.ui.onLoading(false);
        this.ui.onTotal && this.ui.onTotal(this);
        if (this.done) return;
      }
      this.awake = await Awake.on();
      this.started = Date.now();
      this.enter(0, this.now());
      this.timer = setInterval(() => this.tick(), 40);
      this.onVis = () => { if (document.visibilityState === 'visible') { Snd.ensure(); } };
      document.addEventListener('visibilitychange', this.onVis);
    }

    // ───── 단계 진입 ─────
    enter(i, at) {
      const prev = this.steps[this.i];
      if (prev && this.i >= 0) prev.dd = Math.min(prev.d, Math.max(0, (at - this.t0)));
      this.i = i; this.t0 = at; this.ev = [];
      const s = this.steps[i];
      if (!s) return this.finish();
      if (s.k === 'done') return this.finish();
      this.plan(s);
      // 음악: 단계별 강도와 박자
      const lv = s.k === 'work' ? (s.seg === 'warm' ? 1 : s.seg === 'cool' ? -1 : (byId[s.id] && byId[s.id].c === 'cardio') || this.S.goal === 'fat' ? 3 : 2) : (s.seg === 'cool' ? -1 : 0);
      const bpm = s.k === 'work' && s.md === 'r' ? s.bpm : s.seg === 'cool' ? 90 : 120;
      Music.phase(bpm, lv, at);
      this.ui.onStep && this.ui.onStep(s, i, this);
    }

    at(t, kind, fn, text) { this.ev.push({ t, kind, fn, done: false, text }); }
    // segs: 음성 조각 배열. 오디오 시계로 진행 중이면 정확한 시각(at)에 맞춰 재생한다
    say(t, segs, o) {
      segs = Voice.segs(segs);
      if (!segs.length) return;
      if (this.collecting) { segs.forEach(x => this.collecting.add(x)); return; }
      this.at(t, 'say', at => this.speak(segs, Object.assign({}, o, { at })), segs.join(' '));
      this.ev[this.ev.length - 1].segs = segs; this.ev[this.ev.length - 1].soft = !!(o && o.flush === false);
    }
    speak(segs, o) {
      if (!this.set.voice) return;
      const d = Voice.say(segs, o);
      this.lastSay = this.now();
      return d;
    }
    // 이 운동에서 말할 수 있는 음성 조각 전부(시작 전에 미리 불러온다)
    allSegs() {
      const out = new Set();
      const keep = { i: this.i, sc: this.saidCues, ev: this.ev };
      this.collecting = out;
      // 준비 단계 길이가 말 길이에 맞춰 늘어나면 '약 N분'이 바뀌므로 두 번 돈다
      try { for (let pass = 0; pass < 2; pass++) for (let k = 0; k < this.steps.length; k++) { this.i = k; this.saidCues = {}; this.plan(this.steps[k]); } }
      finally { this.collecting = null; this.i = keep.i; this.saidCues = {}; this.ev = keep.ev; }
      const ids = new Set(this.steps.filter(x => x.id).map(x => x.id));
      [...ids].forEach(id => { exSegs(byId[id]).forEach(x => out.add(x)); [-1, 1].forEach(d => { const v = Plan.variant(id, d, this.st.profile); if (v) exSegs(byId[v]).forEach(x => out.add(x)); }); });
      ['다시 시작합니다.', '운동 완료!', '정말 잘했어요.', '30초.', '10회.'].forEach(x => out.add(x));
      for (let k = 1; k <= 12; k++) out.add(Voice.count(k));
      return [...out];
    }
    cues(ex) { return (ex && ex.cu) || []; }
    nextCue(ex) {
      const c = this.cues(ex); if (!c.length) return '';
      const n = this.saidCues[ex.id] = ((this.saidCues[ex.id] == null ? -1 : this.saidCues[ex.id]) + 1);
      return c[n % c.length];
    }

    plan(s) {
      const ex = byId[s.id];
      const D = this.detail();
      const name = ex ? ex.n : '';
      const nxt = this.steps.slice(this.i).find(x => x.k === 'work');
      const beeps = (d) => { if (d >= 4) { [3, 2, 1].forEach(k => this.at(d - k, 'beep', t => Snd.count(t))); } this.at(d, 'beep', t => Snd.go(t)); };

      if (s.k === 'prep') {
        let txt;
        if (s.intro) {
          const m = Math.max(1, Math.round(this.steps.reduce((a, x) => a + x.d, 0) / 60));
          txt = [titleSeg(this.S.title), `약 ${m}분입니다.`];
          if (s.seg === 'warm') txt.push('워밍업부터 가볍게 시작할게요.');
          txt.push(`첫 동작은 ${name},`, ...vtSegs(nxt));
          if (D !== 'brief' && ex) txt.push(ex.k);
        } else if (s.toMain) {
          const M = this.S.main;
          const how = M.fmt === 'sets' ? `동작 ${M.items.length}개를 ${M.sets}세트씩 진행해요.` : (M.rounds > 1 ? `동작 ${M.items.length}개를 ${M.rounds}라운드 진행해요.` : `동작 ${M.items.length}개를 진행해요.`);
          txt = ['워밍업 끝! 이제 본운동입니다.', how, `첫 동작은 ${name},`, ...vtSegs(nxt)];
          if (D !== 'brief' && ex) txt.push(ex.k);
        } else if (s.toCool) {
          txt = ['본운동 끝! 정말 잘했어요.', '이제 마무리 스트레칭으로 호흡을 가라앉힐게요.', `${name}.`];
          if (D === 'detail' && ex) txt.push(ex.k);
        } else {
          txt = [`다음, ${name}.`];
          if (D === 'detail' && ex && s.d >= 8) txt.push(ex.k);
        }
        // 안내가 길면 준비 시간을 늘려 말이 끝난 뒤 신호음이 나오게 한다
        if (this.set.voice) { const need = Math.ceil(Voice.est(txt) + 3.6); if (need > s.d) { s.d = need; if (this.ui.onStep && !this.collecting) setTimeout(() => this.ui.onTotal && this.ui.onTotal(this), 0); } }
        this.say(0.15, txt);
        beeps(s.d);
      } else if (s.k === 'rest' || s.k === 'rrest') {
        let txt;
        if (s.k === 'rrest') txt = [`${s.round.i}라운드 끝!`, '잠시 쉬고', `${s.round.i + 1}라운드를 시작합니다.`];
        else if (s.set && nxt && nxt.id === s.id) txt = ['휴식.', `다음은 ${s.set.i + 1}세트,`, ...vtSegs(nxt)];
        else txt = ['휴식.', `다음은 ${name},`, ...vtSegs(nxt)];
        this.say(0.15, txt);
        const t1 = Voice.est(txt) + 0.9;
        if (s.k === 'rrest') {
          this.say(t1, [`다음 라운드 첫 동작은 ${name}입니다.`].concat(D === 'detail' ? ['물 한 모금 마셔도 좋아요.'] : []));
        } else if (ex && D !== 'brief' && s.d - t1 > 5 && nxt && (nxt.first || D === 'detail')) {
          this.say(t1, [ex.k]);
        } else if (ex && D !== 'brief' && s.d - t1 > 6) {
          this.say(t1, [this.nextCue(ex)]);
        }
        if (s.d >= 12) this.say(s.d - 5.6, ['준비하세요.'], { flush: false });
        beeps(s.d);
      } else if (s.k === 'switch') {
        this.say(0.1, ['반대쪽으로 바꿉니다.']);
        beeps(s.d);
      } else if (s.k === 'work') {
        let start = s.side === 'L' ? '시작! 먼저 한쪽부터.' : s.side === 'R' ? '반대쪽, 시작!' : '시작!';
        // 횟수 운동은 첫 번째 세기 전에 끝나야 한다. 길면 "시작!"만
        if (s.md === 'r' && 0.05 + Voice.est([start]) > s.rs - 0.25) start = '시작!';
        if (s.md === 'r') { this.say(0.05, [start]); this.planReps(s, ex, D); }
        else this.planTime(s, ex, D, start);
      }
    }

    // 여러 말을 겹치지 않게 놓는다. 중요한 말(p가 큰 것)부터 자리를 잡고,
    // 덜 중요한 요령은 비는 곳으로 조금(최대 4초) 미루거나 자리가 없으면 뺀다.
    sayAll(items, endLimit) {
      const placed = [];
      const free = (t, d) => placed.every(q => t + d + 0.3 <= q.t || t >= q.t + q.d + 0.3);
      items.filter(it => it && it.segs.filter(Boolean).length).sort((a, b) => b.p - a.p).forEach(it => {
        const d = Voice.est(it.segs);
        const maxShift = it.p >= 3 ? 0 : 4;
        for (let sh = 0; sh <= maxShift; sh += 0.5) {
          const t = it.t + sh;
          if (it.p < 5 && t + d > endLimit) break;
          if (it.p >= 5 || free(t, d)) { placed.push({ t, d, segs: it.segs, o: it.o }); return; }
        }
      });
      placed.forEach(q => this.say(q.t, q.segs, q.o));
    }

    planTime(s, ex, D, start) {
      const d = s.d;
      const hold = ex && ex.md === 't' && ex.tp >= 4;
      const items = [{ t: 0.05, segs: [start || '시작!'], p: 5 }];
      if (D !== 'brief' && d >= 18 && ex) items.push({ t: Math.max(4, d * 0.28), segs: [this.nextCue(ex)], p: 1 });
      if (ex && ex.half && d >= 20) items.push({ t: d / 2, segs: [ex.half], p: 2 });
      else if (D !== 'brief' && d >= 30) items.push({ t: d / 2, segs: [hold ? '절반 지났어요. 계속 버티세요.' : '절반 지났어요.'], p: 2 });
      if (D === 'detail' && d >= 35 && ex) items.push({ t: d * 0.72, segs: [this.nextCue(ex)], p: 1 });
      if (d >= 25 && s.seg !== 'cool') items.push({ t: d - 10.5, segs: [s.seg === 'main' ? '마지막 10초! 끝까지!' : '10초 남았어요.'], p: 4 });
      // 마지막 3초는 3·2·1 신호음 자리
      this.sayAll(items, d - 3.2);
      if (d >= 4) [3, 2, 1].forEach(k => this.at(d - k, 'beep', t => Snd.count(t)));
      this.at(d, 'beep', t => Snd.go(t));
      // 박자감: 음악이 꺼져 있으면 동작 템포에 맞춰 작은 틱
      if (!this.set.music && this.set.beeps !== false && ex && !hold && ex.c !== 'stretch') {
        const cyc = ex.tp; for (let t = cyc; t < d - 3.5; t += cyc) this.at(t, 'beep', tt => Snd.tick(tt));
      }
    }

    planReps(s, ex, D) {
      const n = s.reps, rs = s.rs;
      const cueAt = new Set();
      if (D !== 'brief' && n >= 5 && rs >= 2.3) { cueAt.add(Math.max(2, Math.round(n * 0.35))); if (D === 'detail' || n >= 10) cueAt.add(Math.round(n * 0.7)); }
      // 자연 음성은 정확한 시각에 재생되므로 박자보다 살짝만 앞당긴다
      const lead = Voice.natural() ? 0.05 : 0.12;
      for (let k = 1; k <= n; k++) {
        let txt = this.set.count === false ? [] : [Voice.count(k)];
        // 붙이는 말은 다음 세기(마지막은 단계 끝) 전에 끝날 때만
        if (k === n - 1 && n >= 4 && rs >= 2.2) { if (Voice.est(txt.concat(['마지막!'])) < rs - 0.2) txt.push('마지막!'); }
        else if (k === n) { if (Voice.est(txt.concat(['좋아요.'])) <= 1.2 + lead + 0.05) txt.push('좋아요.'); }
        else if (cueAt.has(k) && ex) { const c = this.nextCue(ex); if (Voice.est(txt.concat([c])) < rs - 0.25) txt.push(c); }
        if (txt.length) this.say(k * rs - lead, txt);
        if (!this.set.voice || this.set.count === false) this.at(k * rs, 'beep', t => Snd.tick(t));
      }
      this.at(s.d, 'beep', t => Snd.go(t));
    }

    // ───── 매 프레임 ─────
    tick() {
      if (this.paused || this.done) return;
      const now = this.now();
      const s = this.steps[this.i];
      if (!s) return;
      // 오디오 시계가 멈추면(전화·잠금 등) 일시정지로 돌린다
      if (this.useAudio && Snd.ctx && Snd.ctx.state !== 'running') {
        if (!this.stallSince) { this.stallSince = performance.now(); this.stallEl = Snd.ctx.currentTime - this.t0; try { Snd.ctx.resume(); } catch (e) { } }
        if (performance.now() - this.stallSince > 1200) {
          this.stallSince = 0;
          if (document.visibilityState === 'hidden') this.pause(true);
          else {
            // 화면은 켜져 있는데 오디오만 멈췄으면 기기 시계로 바꿔 계속 진행(음악·신호음은 빠지고 음성은 계속)
            const el = this.stallEl || 0;
            this.useAudio = false; Music.stop();
            this.t0 = performance.now() / 1000 - el;
          }
        }
        return;
      }
      this.stallSince = 0;
      const el = now - this.t0;
      for (const e of this.ev) {
        if (e.done) continue;
        if (e.kind === 'beep') { if (el >= e.t - 0.15) { e.done = true; if (this.useAudio && el < e.t + 0.1) e.fn(this.t0 + e.t); } }
        else if (e.kind === 'say' && this.useAudio && Voice.natural()) { if (el >= e.t - 0.12) { e.done = true; if (el - e.t < 1) e.fn(this.t0 + e.t); } }
        else if (el >= e.t) { e.done = true; if (el - e.t < 1.2) e.fn(); }
      }
      this.ui.onTick && this.ui.onTick(s, el, this);
      if (el >= s.d) {
        const late = el - s.d;
        this.enter(this.i + 1, late > 0.5 ? now : this.t0 + s.d);
      }
    }

    elapsed() { return (this.paused ? this.pausedAt : this.now()) - this.t0; }

    pause(auto) {
      if (this.paused || this.done) return;
      this.paused = true; this.pausedAt = this.now();
      Voice.stop(); Music.pause();
      this.ui.onPause && this.ui.onPause(true, auto);
    }
    resume() {
      if (!this.paused) return;
      Snd.ensure();
      const now = this.now();
      this.t0 += now - this.pausedAt;
      this.paused = false;
      // 놓친 음성은 건너뛰고, 앞으로 올 신호음만 남긴다
      const el = now - this.t0;
      this.ev.forEach(e => { if (e.t < el) e.done = true; });
      Music.resume();
      const s = this.steps[this.i];
      if (s) Music.phase(s.k === 'work' && s.md === 'r' ? s.bpm : s.seg === 'cool' ? 90 : 120, Music.level, this.t0);
      this.speak(['다시 시작합니다.']);
      this.ui.onPause && this.ui.onPause(false);
    }
    toggle() { this.paused ? this.resume() : this.pause(); }

    next() {
      const s = this.steps[this.i];
      if (!s || this.done) return;
      if (s.k === 'work') this.skipped++;
      Voice.stop();
      if (this.paused) { this.paused = false; Music.resume(); this.ui.onPause && this.ui.onPause(false); }
      this.enter(this.i + 1, this.now());
    }
    prev() {
      if (this.done) return;
      const s = this.steps[this.i];
      let j = this.i;
      if (s.k === 'work' && this.elapsed() > 3) j = this.i;
      else { j = this.i - 1; while (j > 0 && this.steps[j].k !== 'work') j--; }
      // 동작 앞의 준비/휴식부터 다시
      if (j > 0 && this.steps[j - 1].k !== 'work' && this.steps[j - 1].k !== 'switch') j = j - 1;
      Voice.stop();
      if (this.paused) { this.paused = false; Music.resume(); this.ui.onPause && this.ui.onPause(false); }
      this.enter(Math.max(0, j), this.now());
    }
    addRest(sec) {
      const s = this.steps[this.i];
      if (!s || s.k === 'work') return;
      const el = this.elapsed();
      s.d += sec;
      this.ev = this.ev.filter(e => e.done || (e.kind !== 'beep' && e.text !== '준비하세요.'));
      [3, 2, 1].forEach(k => this.at(s.d - k, 'beep', t => Snd.count(t)));
      this.at(s.d, 'beep', t => Snd.go(t));
      if (s.d >= 12) this.say(s.d - 5.6, ['준비하세요.'], { flush: false });
      this.ui.onStep && this.ui.onStep(s, this.i, this, true);
    }

    // 현재(또는 다음) 동작을 쉬운/어려운 변형으로 바꾼다
    swap(dirn) {
      const s = this.steps[this.i];
      const cur = s.k === 'work' || s.k === 'switch' ? s : this.steps.slice(this.i).find(x => x.k === 'work');
      if (!cur) return null;
      const oldId = cur.id;
      const nid = Plan.variant(oldId, dirn, this.st.profile);
      if (!nid) return null;
      const S = this.S;
      const rep = it => { if (it.id === oldId) { it.id = nid; const ex = byId[nid]; if (it.md === 'r' && ex.md === 't') { it.md = 't'; it.v = 30; } else if (it.md === 't' && ex.md === 'r' && S.main && S.main.fmt === 'sets') { it.md = 'r'; it.v = 10; } } };
      S.warm.forEach(rep); S.cool.forEach(rep); if (S.main) S.main.items.forEach(rep);
      // 남은 단계를 다시 펼친다. 끝낸 단계 수(동작 단위)를 기준으로 같은 자리로 이동
      const doneUnits = this.unitIndex(this.i);
      const wasWork = s.k === 'work' || s.k === 'switch';
      const old = this.steps;
      this.steps = Plan.compile(S, { prep: this.set.prep, restScale: this.set.restScale });
      for (let k = 0; k < this.i && k < old.length; k++) if (old[k].dd != null) this.steps[k] && (this.steps[k].dd = old[k].dd);
      let j = this.findUnit(doneUnits, wasWork);
      this.swapped.push([oldId, nid]);
      Voice.preload(exSegs(byId[nid]));
      Voice.stop();
      this.enter(j, this.now());
      return nid;
    }
    unitIndex(i) { let u = 0; for (let k = 0; k < i; k++) { const s = this.steps[k]; if (s.k === 'work' && s.side !== 'R') u++; } return u; }
    findUnit(u, wantWork) {
      let c = 0;
      for (let k = 0; k < this.steps.length; k++) {
        const s = this.steps[k];
        if (s.k === 'work' && s.side !== 'R') { if (c === u) { if (wantWork) return k; let j = k; while (j > 0 && this.steps[j - 1].k !== 'work' && this.steps[j - 1].k !== 'switch') j--; return Math.max(j, k - 1); } c++; }
      }
      return Math.min(this.steps.length - 1, this.i);
    }

    finish(early) {
      if (this.done) return;
      this.done = true;
      clearInterval(this.timer);
      document.removeEventListener('visibilitychange', this.onVis);
      const s = this.steps[this.i];
      if (s && s.dd == null && early) s.dd = Math.min(s.d, Math.max(0, this.elapsed()));
      const upto = early ? this.i + 1 : this.steps.length;
      const used = this.steps.slice(0, upto);
      const dur = Math.round(used.reduce((a, x) => a + (x.dd != null ? x.dd : x.d), 0));
      const works = used.filter(x => x.k === 'work' && (x.dd == null || x.dd > 3));
      const kg = this.st.profile.weight || 65;
      const kcal = Plan.kcal(used, kg);
      const ids = [...new Set(works.map(x => x.id))];
      Music.stop(); Awake.off();
      if (!early) { const ds = doneSegs(dur, kcal); Voice.preload(ds, 2500).then(() => Voice.say(ds)); }
      else Voice.stop();
      this.ui.onDone && this.ui.onDone({ dur, kcal, count: works.length, ids, early: !!early, skipped: this.skipped, swapped: this.swapped });
    }
    quit() { this.finish(true); }
  }

  window.Player = Player;
  window.PlayerUtil = { valTxt, secTxt, josa, vtSegs, exSegs, explainText, doneSegs };
})();
