/* 자연 음성 길이로 운동을 짜 보고, 말이 다음 말에 잘리거나 횟수 세기가 박자를 넘는지 검사한다.
   node tools/voice-audit.js [injoon|sunhi] */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = global; global.document = { addEventListener() { }, visibilityState: 'visible' }; global.navigator = {};
['data.js', 'audio.js', 'plan.js', 'player.js'].forEach(f => eval(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')));
const vid = process.argv[2] || 'injoon';
Voice.vid = vid; Voice.man = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice', vid, 'index.json'), 'utf8')); Voice.manFor = vid;
const prof = o => Object.assign({ goal: 'health', exp: 1, push: 1, focus: ['full'], days: [1, 3, 5], minutes: 20, pain: [], noJump: false, weight: 70 }, o);
const baseSt = (p, L, detail) => ({ profile: p, level: L, settings: { voice: true, prep: 10, restScale: 1, music: true, beeps: true, detail, count: true }, swaps: {}, history: [], plan: { bump: {}, mins: {} } });
let sessions = 0, says = 0, cut = 0, late = 0, missing = new Set(); const ex = []; const kinds = new Map(); const kk = (k) => kinds.set(k, (kinds.get(k) || 0) + 1);
const pat = segs => segs.map(x => /^[가-힣]+$/.test(x) && x.length <= 4 && Voice.count && x !== '한쪽씩' ? '<수>' : x.length > 14 ? x.slice(0, 12) + '…' : x).join(' ');
function audit(S, st) {
  const p = new Player(JSON.parse(JSON.stringify(S)), st, {}); sessions++;
  for (let i = 0; i < p.steps.length; i++) {
    p.i = i; p.ev = []; const s = p.steps[i]; p.plan(s);
    const sy = p.ev.filter(e => e.kind === 'say').sort((a, b) => a.t - b.t);
    sy.forEach(e => e.segs.forEach(x => { if (!Voice.man.c[x]) missing.add(x); }));
    for (let k = 0; k < sy.length; k++) {
      says++;
      const a = sy[k], end = a.t + Voice.est(a.segs);
      const b = sy.slice(k + 1).find(x => !x.soft);
      if (b && end > b.t + 0.03) { cut++; kk(`잘림 ${s.k}: ${pat(a.segs)} → ${pat(b.segs)}`); if (ex.length < 12) ex.push(`${s.k}/${s.id}: "${a.segs.join(' ')}"(${a.t.toFixed(1)}~${end.toFixed(1)}) → "${b.segs.join(' ')}"@${b.t.toFixed(1)}`); }
      if (!b && end > s.d + 0.1) { late++; kk(`끝넘김 ${s.k}: ${pat(a.segs)} (${(end - s.d).toFixed(1)}s)`); if (ex.length < 24) ex.push(`[끝 넘김] ${s.k}/${s.id} d=${s.d}: "${a.segs.join(' ')}" ${a.t.toFixed(1)}~${end.toFixed(1)}`); }
    }
  }
}
const goals = Object.keys(Plan.GOALS), themes = Object.keys(Plan.THEMES);
for (const detail of ['brief', 'normal', 'detail']) {
  for (const goal of goals) for (const theme of themes) for (const minutes of [10, 20, 40]) for (const L of [1, 2.5, 4.5]) {
    const pr = prof({ goal, minutes });
    audit(Plan.build({ p: pr, L, theme, minutes, week: 0, seed: Plan.hash(goal + theme + minutes + L), goal }), baseSt(pr, L, detail));
  }
  const st = baseSt(prof({}), 2.5, detail);
  Plan.QUICK.forEach(q => audit(q.make(st), st));
  DB.EX.forEach(e => audit(Plan.single(e.id, st), st));
}
console.log(`[${vid}] 세션 ${sessions}, 말 ${says}, 다음 말에 잘림 ${cut}, 단계 끝 넘김 ${late}, 파일 없는 조각 ${missing.size}`);
[...kinds.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, n]) => console.log('  ', n, k));
[...missing].slice(0, 10).forEach(x => console.log('  없음:', x));
