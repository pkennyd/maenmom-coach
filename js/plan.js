/* 맨몸코치 — 플랜·세션 만들기
   프로필(운동 설계 정보) → 주간 테마 → 오늘의 세션(워밍업·본운동·마무리) → 진행 단계(steps) */
(function () {
  'use strict';
  const { EX, byId } = DB;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function hash(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

  const GOALS = {
    fat: { n: '체지방 감량', d: '짧은 휴식의 서킷으로 칼로리 소비와 심폐 능력을 높입니다', fmt: 'circuit', work: [30, 35, 40, 45, 45], rest: [30, 25, 20, 15, 15] },
    muscle: { n: '근력·근육 만들기', d: '세트와 횟수, 일정한 템포로 근육에 충분한 자극을 줍니다', fmt: 'sets' },
    endurance: { n: '체력·지구력', d: '길게 움직이고 짧게 쉬며 오래 버티는 몸을 만듭니다', fmt: 'circuit', work: [40, 40, 45, 50, 55], rest: [20, 20, 15, 15, 15] },
    core: { n: '코어·자세', d: '복부와 등, 엉덩이를 단단하게 해 바른 자세를 만듭니다', fmt: 'circuit', work: [30, 30, 35, 40, 45], rest: [25, 25, 20, 20, 15] },
    flex: { n: '유연성·가동성', d: '관절이 부드럽게 움직이도록 동적 스트레칭과 가벼운 근력을 섞습니다', fmt: 'flow' },
    health: { n: '건강 유지', d: '무리 없는 강도로 전신을 고르게 움직입니다', fmt: 'circuit', work: [30, 30, 35, 40, 40], rest: [30, 30, 25, 20, 20] }
  };
  const THEMES = {
    full: { n: '전신', slots: ['squat', 'push', 'bridge|hinge', 'antiext|flex|plank', 'lunge', 'back', 'cardio', 'plank'] },
    lower: { n: '하체·엉덩이', slots: ['squat', 'lunge', 'bridge', 'hinge|calf', 'iso|squat', 'cardio', 'lunge', 'bridge'] },
    upper: { n: '상체·팔', slots: ['push', 'back', 'dip|vpush', 'plank', 'push', 'back', 'cardio', 'plank'] },
    core: { n: '복부·코어', slots: ['plank', 'flex', 'antiext', 'rot', 'back', 'cardio', 'plank', 'flex'] },
    cardio: { n: '유산소·체력', slots: ['cardio', 'squat', 'cardio', 'plank', 'cardio', 'lunge', 'cardio', 'push'] },
    posture: { n: '등·자세', slots: ['back', 'plank', 'bridge', 'antiext', 'back', 'push', 'hinge', 'rot'] },
    mobility: { n: '가동성·스트레칭', slots: [] }
  };
  const FOCUS = { full: '전신', upper: '상체(가슴·어깨·팔)', core: '복부·코어', lower: '엉덩이·하체', back: '등·자세' };
  const FOCUS_THEME = { upper: 'upper', lower: 'lower', core: 'core', back: 'posture' };
  const WEEK = [
    { n: '기본', work: 0, rest: 0, reps: 0, sets: 0, rounds: 0 },
    { n: '양 늘리기', work: 5, rest: 0, reps: 1, sets: 0, rounds: 0 },
    { n: '강도 올리기', work: 5, rest: -5, reps: 2, sets: 0, rounds: 0 },
    { n: '회복 주간', work: -5, rest: 5, reps: -2, sets: -1, rounds: -1 }
  ];
  const LEVEL_N = ['', '입문', '초급', '중급', '중상급', '상급'];
  const levelName = L => LEVEL_N[clamp(Math.round(L), 1, 5)];

  function allowed(ex, p) {
    if (!ex) return false;
    if (p.noJump && ex.imp) return false;
    if ((p.pain || []).some(x => ex.av.includes(x))) return false;
    const eq = p.equip || {};
    if (ex.pos === 'chair' && eq.chair === false) return false;
    if (ex.pos === 'wall' && eq.wall === false) return false;
    return true;
  }

  // 쉬운/어려운 변형 중 사용할 수 있는 것을 찾는다
  function variant(id, dirn, p) {
    let ex = byId[id], guard = 0;
    while (ex && guard++ < 6) {
      const nid = dirn < 0 ? ex.ez : ex.hd;
      if (!nid) return null;
      ex = byId[nid];
      if (allowed(ex, p)) return ex.id;
    }
    return null;
  }

  // 템포에서 박자 수와 BPM을 정해 한 회가 정수 박이 되게 한다
  function repTiming(ex, L) {
    const tp = ex.tp * (L < 2 ? 1.12 : L >= 4.5 ? 0.95 : 1);
    let best = null;
    for (const b of [2, 3, 4, 5, 6, 8]) {
      const bpm = 60 * b / tp;
      if (bpm < 84 || bpm > 140) continue;
      const sc = Math.abs(bpm - 116) + (b % 2 ? 8 : 0);
      if (!best || sc < best.sc) best = { b, bpm, sc };
    }
    if (!best) best = { b: 4, bpm: 60 * 4 / tp };
    return { rs: tp, bpm: best.bpm, beats: best.b };
  }

  function weekThemes(p) {
    const n = clamp((p.days || []).length || 3, 1, 7);
    const F = (p.focus || []).filter(f => f !== 'full' && FOCUS_THEME[f]);
    let cyc;
    if (p.goal === 'flex') cyc = ['mobility', 'full', 'mobility', 'core', 'mobility', 'posture', 'mobility'];
    else if (!F.length) {
      cyc = ({
        fat: ['full', 'cardio', 'full', 'cardio', 'full', 'core'],
        endurance: ['full', 'cardio', 'full', 'cardio', 'lower', 'upper'],
        muscle: ['full', 'full', 'full', 'lower', 'upper', 'core'],
        core: ['core', 'full', 'core', 'posture', 'core', 'full'],
        health: ['full', 'core', 'full', 'cardio', 'full', 'posture']
      })[p.goal] || ['full'];
    } else {
      const extra = (p.goal === 'fat' || p.goal === 'endurance') ? 'cardio' : 'full';
      const ft = F.map(f => FOCUS_THEME[f]);
      cyc = [];
      while (cyc.length < 7) cyc.push(...ft, extra);
    }
    const out = [];
    for (let i = 0; i < n; i++) out.push(cyc[i % cyc.length]);
    if (n >= 5) out[n - 1] = 'mobility';
    return out;
  }

  // ───────── 세션 만들기 ─────────
  function pickEx(slot, ctx) {
    const tags = slot.split('|');
    const L = ctx.L;
    const cands = EX.filter(e => e.c !== 'warmup' && e.c !== 'stretch' && tags.some(t => e.s.includes(t)) && allowed(e, ctx.p) && !ctx.used.has(e.id));
    if (!cands.length) return null;
    let best = null, bs = -1e9;
    for (const e of cands) {
      let sc = -Math.abs(e.lv - L) * 1.2;
      if (e.lv > L + 0.6) sc -= 3;
      if (ctx.recent.has(e.id)) sc -= 0.7;
      if (ctx.fmt === 'sets' && e.c === 'cardio') sc -= 4;
      sc += ctx.r() * 1.1;
      if (sc > bs) { bs = sc; best = e; }
    }
    let id = best.id;
    const sw = ctx.swaps && ctx.swaps[id];
    if (sw && allowed(byId[sw], ctx.p) && !ctx.used.has(sw)) id = sw;
    ctx.used.add(id);
    return id;
  }

  function warmList(theme, p, L, minutes) {
    const n = minutes <= 10 ? 3 : minutes <= 20 ? 4 : 5;
    const pool = ({
      lower: ['march', 'leg-swing', 'good-morning', 'side-bend', 'torso-twist'],
      upper: ['march', 'arm-circles', 'cat-cow', 'torso-twist', 'inchworm'],
      core: ['march', 'cat-cow', 'torso-twist', 'side-bend', 'inchworm'],
      cardio: ['march', 'arm-circles', 'leg-swing', 'torso-twist', 'step-jack'],
      posture: ['march', 'arm-circles', 'cat-cow', 'torso-twist', 'side-bend'],
      full: ['march', 'arm-circles', 'torso-twist', 'leg-swing', 'inchworm']
    })[theme] || ['march', 'arm-circles', 'torso-twist', 'leg-swing', 'inchworm'];
    const t = minutes <= 15 ? 30 : 35;
    return pool.filter(id => allowed(byId[id], p) && !(id === 'inchworm' && L < 1.8)).slice(0, n).map(id => ({ id, t }));
  }
  function coolList(theme, p, minutes) {
    const n = minutes <= 10 ? 3 : minutes <= 20 ? 4 : 5;
    const pool = ({
      lower: ['quad-stretch', 'ham-stretch', 'figure-four', 'calf-stretch', 'knees-chest'],
      upper: ['shoulder-cross', 'child-pose', 'cobra', 'ham-stretch', 'knees-chest'],
      core: ['cobra', 'knees-chest', 'child-pose', 'figure-four', 'ham-stretch'],
      cardio: ['calf-stretch', 'quad-stretch', 'ham-stretch', 'child-pose', 'figure-four'],
      posture: ['child-pose', 'cobra', 'shoulder-cross', 'knees-chest', 'figure-four'],
      full: ['ham-stretch', 'quad-stretch', 'shoulder-cross', 'child-pose', 'figure-four']
    })[theme] || ['ham-stretch', 'quad-stretch', 'shoulder-cross', 'child-pose', 'figure-four'];
    return pool.filter(id => allowed(byId[id], p)).slice(0, n).map(id => ({ id, t: 30 }));
  }

  function build(o) {
    // o: {p, L, theme, minutes, week(0~3), seed, swaps, recent, goal}
    const p = o.p, L = clamp(o.L || 2, 1, 5), Li = clamp(Math.round(L), 1, 5) - 1;
    const goal = o.goal || p.goal || 'health';
    const G = GOALS[goal] || GOALS.health;
    const theme = o.theme || 'full';
    const minutes = o.minutes || p.minutes || 20;
    const W = WEEK[o.week || 0];
    const r = rng(o.seed || 1);
    const fmt = theme === 'mobility' ? 'flow' : G.fmt === 'flow' ? 'flow' : G.fmt;
    const ctx = { p, L, r, used: new Set(), recent: new Set(o.recent || []), swaps: o.swaps || {}, fmt };
    const S = { title: '', theme, fmt, goal, minutes, L, week: o.week || 0, warm: [], main: null, cool: [] };
    const target = minutes * 60;

    if (fmt === 'flow') {
      const flow = ['march', 'arm-circles', 'cat-cow', 'torso-twist', 'leg-swing', 'side-bend', 'inchworm', 'good-morning']
        .filter(id => allowed(byId[id], p) && !(id === 'inchworm' && L < 1.8));
      const mid = ['glute-bridge', 'bird-dog', 'dead-bug', 'y-raise', 'knee-plank', 'sumo-squat'].filter(id => allowed(byId[id], p));
      const str = ['ham-stretch', 'quad-stretch', 'figure-four', 'cobra', 'child-pose', 'shoulder-cross', 'calf-stretch', 'knees-chest'].filter(id => allowed(byId[id], p));
      const shuffle = a => a.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      const unit = 40;
      const per = Math.max(1, Math.round(target / 60 / 3.2));
      S.warm = flow.slice(0, clamp(per + 1, 3, flow.length)).map(id => ({ id, t: unit }));
      const midN = clamp(Math.round(per * 0.8), 2, mid.length);
      S.main = { fmt: 'circuit', rounds: 1, rest: 15, rrest: 0, items: shuffle(mid).slice(0, midN).map(id => ({ id, md: 't', v: unit })) };
      S.cool = shuffle(str).slice(0, clamp(per + 1, 3, str.length)).map(id => ({ id, t: 45 }));
      S.title = `${THEMES[theme].n} 플로우`;
      fitFlow(S, target);
    } else if (fmt === 'sets') {
      S.warm = warmList(theme, p, L, minutes);
      S.cool = coolList(theme, p, minutes);
      const base = [8, 10, 10, 12, 12][Li] + W.reps;
      const sets = clamp((minutes <= 12 ? 2 : 3) + W.sets, 2, 4);
      const hold = [20, 30, 30, 40, 45][Li] + W.work;
      const rest = clamp([75, 70, 60, 60, 60][Li] + W.rest, 40, 90);
      S.main = { fmt: 'sets', sets, rest, trans: 30, items: [] };
      const slots = THEMES[theme].slots.filter(s => s !== 'cardio');
      for (let i = 0; i < 9; i++) {
        const id = pickEx(slots[i % slots.length], ctx);
        if (!id) continue;
        const ex = byId[id];
        let it;
        if (ex.md === 't' || ex.c === 'cardio') it = { id, md: 't', v: ex.uni === 'each' ? Math.max(15, Math.round(hold * 0.75 / 5) * 5) : hold };
        else {
          let reps = base;
          if (ex.lv > L + 0.4) reps -= 2;
          if (ex.lv < L - 1.4) reps += 3;
          if (ex.uni === 'alt') reps = Math.round(reps * 1.6 / 2) * 2;
          it = { id, md: 'r', v: clamp(reps, 5, 24) };
        }
        S.main.items.push(it);
        if (i >= 2 && total(S) >= target - 45) break;
      }
      S.title = `${THEMES[theme].n} 근력`;
    } else {
      S.warm = warmList(theme, p, L, minutes);
      S.cool = coolList(theme, p, minutes);
      const work = clamp(G.work[Li] + W.work, 20, 60);
      const rest = clamp(G.rest[Li] + W.rest, 10, 40);
      const rrest = [75, 60, 60, 45, 45][Li];
      const nEx = minutes <= 10 ? 4 : minutes <= 15 ? 5 : minutes <= 25 ? 6 : 8;
      const slots = THEMES[theme].slots;
      const items = [];
      for (let i = 0; items.length < nEx && i < slots.length * 2; i++) {
        let slot = slots[i % slots.length];
        if (goal === 'muscle' && slot === 'cardio') continue;
        const id = pickEx(slot, ctx);
        if (!id) continue;
        const ex = byId[id];
        items.push({ id, md: 't', v: ex.uni === 'each' ? Math.max(15, Math.round(work * 0.6 / 5) * 5) : work });
      }
      S.main = { fmt: 'circuit', rounds: 1, rest, rrest, items };
      let best = 1;
      for (let rr = 1; rr <= 6; rr++) {
        S.main.rounds = rr;
        if (total(S) <= target + 50) best = rr; else break;
      }
      S.main.rounds = clamp(best + W.rounds, 1, 6);
      while (S.main.rounds === 1 && total(S) > target + 60 && S.main.items.length > 3) S.main.items.pop();
      S.title = `${THEMES[theme].n} ${theme === 'cardio' ? '인터벌' : '서킷'}`;
    }
    S.est = total(S);
    return S;
  }

  function fitFlow(S, target) {
    let guard = 0;
    while (total(S) > target + 40 && guard++ < 20) {
      if (S.cool.length > 3) S.cool.pop(); else if (S.warm.length > 3) S.warm.pop(); else if (S.main.items.length > 2) S.main.items.pop(); else break;
    }
  }

  // ───────── 진행 단계로 펼치기 ─────────
  // step: {k, seg, id, d, md, reps, rs, bpm, side, set, round, first, lv}
  function compile(S, o) {
    o = o || {};
    const prep = o.prep || 10;
    const rs = o.restScale || 1;
    const L = S.L || 2;
    const steps = [];
    const seen = new Set();
    const push = st => { steps.push(st); };
    const workSteps = (seg, id, md, v, extra) => {
      const ex = byId[id];
      if (!ex) return;
      const first = !seen.has(id); seen.add(id);
      const base = Object.assign({ k: 'work', seg, id, first }, extra || {});
      const one = (side) => {
        if (md === 'r') {
          const tm = repTiming(ex, L);
          return Object.assign({}, base, { md: 'r', reps: v, rs: tm.rs, bpm: tm.bpm, beats: tm.beats, d: Math.round((v * tm.rs + 1.2) * 10) / 10, side });
        }
        return Object.assign({}, base, { md: 't', d: v, side });
      };
      if (ex.uni === 'each') {
        push(one('L'));
        push({ k: 'switch', seg, id, d: 5 });
        push(one('R'));
      } else push(one(null));
    };
    const allIds = [].concat(S.warm.map(w => w.id), S.main ? S.main.items.map(i => i.id) : [], S.cool.map(c => c.id));
    // 시작 준비
    if (allIds.length) push({ k: 'prep', seg: S.warm.length ? 'warm' : 'main', id: allIds[0], d: Math.max(prep, 12), intro: true });
    // 워밍업
    S.warm.forEach((w, i) => {
      const ex = byId[w.id];
      if (i > 0) push({ k: 'prep', seg: 'warm', id: w.id, d: 5 });
      const v = ex && ex.uni === 'each' ? Math.max(15, Math.round(w.t / 2 / 5) * 5) : w.t;
      workSteps('warm', w.id, 't', v);
    });
    // 본운동
    const M = S.main;
    if (M && M.items.length) {
      if (S.warm.length) push({ k: 'prep', seg: 'main', id: M.items[0].id, d: Math.max(prep + 5, 15), toMain: true });
      if (M.fmt === 'sets') {
        M.items.forEach((it, i) => {
          if (i > 0) push({ k: 'rest', seg: 'main', id: it.id, d: Math.round(M.trans * rs) + (L < 2.5 && !seen.has(it.id) ? 10 : 0) });
          for (let s = 0; s < M.sets; s++) {
            workSteps('main', it.id, it.md, it.v, { set: { i: s, n: M.sets } });
            if (s < M.sets - 1) push({ k: 'rest', seg: 'main', id: it.id, d: Math.round(M.rest * rs), set: { i: s + 1, n: M.sets } });
          }
        });
      } else {
        for (let r = 0; r < M.rounds; r++) {
          M.items.forEach((it, i) => {
            if (i > 0) {
              let d = Math.round(M.rest * rs);
              if (r === 0 && L < 2.5 && !seen.has(it.id)) d = Math.max(d, 15);
              push({ k: 'rest', seg: 'main', id: it.id, d, round: { i: r, n: M.rounds } });
            }
            workSteps('main', it.id, it.md, it.v, { round: { i: r, n: M.rounds } });
          });
          if (r < M.rounds - 1) push({ k: 'rrest', seg: 'main', id: M.items[0].id, d: Math.round((M.rrest || 60) * rs), round: { i: r + 1, n: M.rounds } });
        }
      }
    }
    // 마무리
    S.cool.forEach((c, i) => {
      const ex = byId[c.id];
      push({ k: 'prep', seg: 'cool', id: c.id, d: i === 0 ? 10 : 5, toCool: i === 0 });
      const v = ex && ex.uni === 'each' ? Math.max(15, Math.round(c.t * 0.8 / 5) * 5) : c.t;
      workSteps('cool', c.id, 't', v);
    });
    push({ k: 'done', seg: 'cool', d: 0 });
    return steps;
  }

  function total(S, o) { return compile(S, o).reduce((a, s) => a + s.d, 0); }

  function kcal(steps, kg, doneUpTo) {
    kg = kg || 65;
    let k = 0;
    steps.forEach((s, i) => {
      if (doneUpTo != null && i >= doneUpTo) return;
      const met = s.k === 'work' ? (byId[s.id] ? byId[s.id].met : 3) : 1.8;
      k += met * 3.5 * kg / 200 * (s.dd != null ? s.dd : s.d) / 60;
    });
    return Math.round(k);
  }

  // ───────── 날짜·주간 계획 ─────────
  const pad2 = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const daysBetween = (a, b) => Math.round((parse(ymd(b)) - parse(ymd(a))) / 86400000);
  function mondayOf(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; }

  function weekIndex(st, date) {
    const start = st.plan && st.plan.start ? parse(st.plan.start) : mondayOf(new Date());
    const dd = daysBetween(start, date);
    return { week: ((Math.floor(Math.max(0, dd) / 7)) % 4), cycle: Math.floor(Math.max(0, dd) / 28) };
  }

  // 그 날의 운동(계획된 날이면 세션, 아니면 쉬는 날)
  function dayPlan(st, date) {
    const p = st.profile;
    const days = (p.days || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
    const wd = date.getDay();
    const idx = days.indexOf(wd);
    const themes = weekThemes(p);
    const { week, cycle } = weekIndex(st, date);
    if (idx < 0) return { rest: true, week, cycle, themes };
    const theme = themes[idx % themes.length];
    const key = ymd(date);
    const bump = (st.plan && st.plan.bump && st.plan.bump[key]) || 0;
    const mins = (st.plan && st.plan.mins && st.plan.mins[key]) || p.minutes;
    const recent = (st.history || []).slice(-2).flatMap(h => h.items || []);
    const S = build({ p, L: st.level, theme, minutes: mins, week, seed: hash(key + ':' + bump + ':' + theme), swaps: st.swaps, recent });
    S.key = key; S.kind = 'plan';
    return { rest: false, week, cycle, theme, session: S, idx, themes };
  }

  // ───────── 빠른 운동 ─────────
  function seven(p, L) {
    const pick = (...ids) => ids.find(id => allowed(byId[id], p)) || ids[ids.length - 1];
    const push = L < 1.8 ? pick('incline-pushup', 'wall-pushup') : L < 2.8 ? pick('knee-pushup', 'incline-pushup', 'wall-pushup') : pick('pushup', 'knee-pushup', 'wall-pushup');
    const list = [
      pick('jumping-jack', 'step-jack', 'march'), pick('wall-sit', 'chair-squat', 'squat'), push, pick('crunch', 'dead-bug'),
      pick('reverse-lunge', 'chair-squat', 'glute-bridge'), pick('squat', 'chair-squat', 'sumo-squat'), pick('chair-dip', 'knee-pushup', 'wall-pushup'), pick('plank', 'knee-plank'),
      pick('high-knees', 'march'), pick('split-squat', 'reverse-lunge', 'glute-bridge'), pick('shoulder-tap', 'bird-dog', 'knee-plank'), pick('side-plank', 'bird-dog', 'knee-plank')
    ];
    const S = { title: '7분 서킷', theme: 'full', fmt: 'circuit', goal: 'fat', minutes: 7, L, week: 0, warm: [], cool: [], kind: 'quick',
      main: { fmt: 'circuit', rounds: 1, rest: 10, rrest: 0, items: list.map(id => ({ id, md: 't', v: byId[id].uni === 'each' ? 15 : 30 })) } };
    S.est = total(S); return S;
  }
  const QUICK = [
    { id: 'seven', n: '7분 서킷', d: '12동작 × 30초, 쉬는 시간 10초', fig: 'jumping-jack', make: (st) => seven(st.profile, st.level) },
    { id: 'core10', n: '10분 코어', d: '복부·허리를 단단하게', fig: 'plank', make: (st) => q(st, 'core', 10, 'core') },
    { id: 'quiet15', n: '층간소음 없는 유산소 15분', d: '점프 없이 심박수 올리기', fig: 'step-jack', make: (st) => q(st, 'cardio', 15, 'fat', true) },
    { id: 'lower20', n: '하체 20분', d: '허벅지·엉덩이 집중', fig: 'squat', make: (st) => q(st, 'lower', 20) },
    { id: 'upper15', n: '상체 15분', d: '가슴·어깨·팔', fig: 'pushup', make: (st) => q(st, 'upper', 15) },
    { id: 'stretch10', n: '10분 전신 스트레칭', d: '운동 없는 날, 자기 전에', fig: 'child-pose', make: (st) => q(st, 'mobility', 10, 'flex') },
    { id: 'morning5', n: '아침 5분 모빌리티', d: '굳은 몸 깨우기', fig: 'cat-cow', make: (st) => morning(st) }
  ];
  function q(st, theme, minutes, goal, quiet) {
    const p = Object.assign({}, st.profile, quiet ? { noJump: true } : {});
    const S = build({ p, L: st.level, theme, minutes, week: 0, seed: hash(theme + minutes + new Date().toDateString()), swaps: st.swaps, goal: goal || st.profile.goal });
    S.kind = 'quick';
    if (quiet) S.title = '층간소음 없는 유산소';
    return S;
  }
  function morning(st) {
    const p = st.profile;
    const ids = ['march', 'arm-circles', 'cat-cow', 'torso-twist', 'side-bend', 'leg-swing', 'good-morning'].filter(id => allowed(byId[id], p)).slice(0, 6);
    const S = { title: '아침 모빌리티', theme: 'mobility', fmt: 'flow', goal: 'flex', minutes: 5, L: st.level, week: 0, warm: ids.map(id => ({ id, t: 40 })), main: null, cool: [], kind: 'quick' };
    S.est = total(S); return S;
  }

  function fromRoutine(R, st) {
    const S = { title: R.name || '내 루틴', theme: 'full', fmt: 'circuit', goal: st.profile.goal, minutes: 0, L: st.level, week: 0, kind: 'routine', rid: R.id,
      warm: R.warm ? warmList('full', st.profile, st.level, 15) : [],
      cool: R.warm ? coolList('full', st.profile, 15) : [],
      main: { fmt: 'circuit', rounds: R.rounds || 1, rest: R.rest || 20, rrest: R.rrest || 60, items: R.items.filter(it => byId[it.id]).map(it => ({ id: it.id, md: it.md, v: it.v })) } };
    S.est = total(S); return S;
  }

  function single(id, st) {
    const ex = byId[id];
    const L = st.level;
    const S = { title: ex.n + ' 연습', theme: 'full', fmt: 'sets', goal: st.profile.goal, minutes: 0, L, week: 0, kind: 'single', warm: [], cool: [],
      main: { fmt: 'sets', sets: 3, rest: 45, trans: 30, items: [{ id, md: ex.md === 't' || ex.c === 'cardio' || ex.c === 'stretch' || ex.c === 'warmup' ? 't' : 'r', v: ex.md === 't' || ex.c !== 'lower' && ex.c !== 'upper' && ex.c !== 'core' ? 30 : [8, 10, 10, 12, 12][clamp(Math.round(L), 1, 5) - 1] }] } };
    S.est = total(S); return S;
  }

  function levelFromAnswers(exp, push) {
    return clamp(Math.round((1 + 0.55 * exp + 0.6 * push) * 10) / 10, 1, 4.6);
  }

  window.Plan = { GOALS, THEMES, FOCUS, WEEK, build, compile, total, kcal, dayPlan, weekThemes, weekIndex, QUICK, fromRoutine, single, repTiming, allowed, variant, levelName, levelFromAnswers, ymd, parse, mondayOf, hash };
})();
