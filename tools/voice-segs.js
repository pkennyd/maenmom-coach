/* 앱이 말할 수 있는 음성 조각 전체를 모은다 → tools/voice-segs.json
   node tools/voice-segs.js        (목록 만들기)
   node tools/voice-segs.js check  (여러 운동을 실제로 짜 보고, 목록에 없는 조각이 있으면 알려 준다) */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = global; global.document = { addEventListener() { }, visibilityState: 'visible' }; global.navigator = {};
['data.js', 'audio.js', 'plan.js', 'player.js'].forEach(f => eval(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')));
const { EX, byId } = DB, { secTxt, josa, exSegs, explainText } = PlayerUtil;

const fixed = ['오늘 운동을 시작합니다.', '워밍업부터 가볍게 시작할게요.', '워밍업 끝! 이제 본운동입니다.', '본운동 끝! 정말 잘했어요.',
  '이제 마무리 스트레칭으로 호흡을 가라앉힐게요.', '휴식.', '잠시 쉬고', '물 한 모금 마셔도 좋아요.', '준비하세요.', '반대쪽으로 바꿉니다.',
  '시작! 먼저 한쪽부터.', '반대쪽, 시작!', '시작!', '절반 지났어요. 계속 버티세요.', '절반 지났어요.', '마지막 10초! 끝까지!', '10초 남았어요.',
  '마지막!', '좋아요.', '다시 시작합니다.', '운동 완료!', '정말 잘했어요.', '한쪽씩', '목소리를 확인해요. 스쿼트, 12회. 하나, 둘, 셋.'];
const set = new Set(fixed);
const add = x => { if (x) set.add(x); };
const long = {};   // 긴 설명(동작 설명 듣기)
EX.forEach(ex => { exSegs(ex).forEach(add); long[explainText(ex)] = ex.id; });
const titles = new Set(['7분 서킷', '층간소음 없는 유산소', '아침 모빌리티', '내 루틴']);
Object.values(Plan.THEMES).forEach(t => ['플로우', '근력', '서킷', '인터벌'].forEach(k => titles.add(`${t.n} ${k}`)));
titles.forEach(t => add(`${josa(t, '을', '를')} 시작합니다.`));
for (let m = 1; m <= 120; m++) add(`약 ${m}분입니다.`);
for (let r = 1; r <= 80; r++) add(`${r}회.`);
for (let x = 1; x <= 60; x++) add(`${secTxt(x)}.`);
for (let x = 65; x <= 600; x += 5) add(`${secTxt(x)}.`);
for (let k = 1; k <= 59; k++) add(Voice.count(k));
for (let n = 1; n <= 12; n++) for (let k = 1; k <= 6; k++) add(`동작 ${n}개를 ${k}세트씩 진행해요.`);
for (let n = 1; n <= 12; n++) for (let r = 2; r <= 6; r++) add(`동작 ${n}개를 ${r}라운드 진행해요.`);
for (let n = 1; n <= 20; n++) add(`동작 ${n}개를 진행해요.`);
for (let k = 2; k <= 8; k++) add(`다음은 ${k}세트,`);
for (let i = 1; i <= 8; i++) { add(`${i}라운드 끝!`); add(`${i + 1}라운드를 시작합니다.`); }
for (let m = 1; m <= 180; m++) add(`오늘 ${m}분 동안,`);
for (let k = 10; k <= 1500; k += 10) add(`약 ${k}킬로칼로리를 썼어요.`);

if (process.argv[2] !== 'check') {
  const out = { segs: [...set], long };
  fs.writeFileSync(path.join(__dirname, 'voice-segs.json'), JSON.stringify(out, null, 0));
  console.log('조각', set.size, '긴 설명', Object.keys(long).length);
  process.exit(0);
}

// ── 검사: 여러 운동을 짜서 실제로 나오는 조각을 모은다 ──
const miss = new Map(); let sessions = 0, segsSeen = 0;
const prof = (o) => Object.assign({ goal: 'health', exp: 1, push: 1, focus: 'full', days: [1, 3, 5], minutes: 20, limits: [], weight: 70, noJump: false }, o);
function run(S, st) {
  ['brief', 'normal', 'detail'].forEach(detail => {
    [true, false].forEach(count => {
      const st2 = Object.assign({}, st, { settings: Object.assign({}, st.settings, { detail, count }) });
      const p = new Player(JSON.parse(JSON.stringify(S)), st2, {});
      const all = p.allSegs(); sessions++;
      all.forEach(x => { segsSeen++; if (!set.has(x)) miss.set(x, (miss.get(x) || 0) + 1); });
      // 끝 인사
      [5, 60, 600, 1500, 2700].forEach(d => PlayerUtil.doneSegs(d, d / 10).forEach(x => { if (!set.has(x)) miss.set(x, 1); }));
    });
  });
}
const baseSt = (p, L) => ({ profile: p, level: L, settings: { voice: true, prep: 10, restScale: 1, music: true, beeps: true }, swaps: {}, history: [], plan: { bump: {}, mins: {} } });
const goals = Object.keys(Plan.GOALS), themes = Object.keys(Plan.THEMES);
const limitSets = [[], ['knee'], ['wrist'], ['back', 'shoulder']];
for (const goal of goals) for (const theme of themes) for (const minutes of [5, 10, 15, 20, 30, 45, 60]) for (const L of [1, 2.2, 3.4, 4.6]) for (const week of [0, 1, 2, 3]) {
  const lim = limitSets[(minutes + week) % limitSets.length];
  const p = prof({ goal, minutes, limits: lim, noJump: week === 2 });
  const S = Plan.build({ p, L, theme, minutes, week, seed: Plan.hash(goal + theme + minutes + L + week), goal });
  run(S, baseSt(p, L));
}
const p0 = prof({});
for (const L of [1, 2.5, 4]) {
  const st = baseSt(p0, L);
  Plan.QUICK.forEach(q => run(q.make(st), st));
  EX.forEach(ex => run(Plan.single(ex.id, st), st));
  run(Plan.fromRoutine({ id: 'r', name: '내 루틴', rounds: 3, rest: 20, rrest: 60, warm: true, items: EX.slice(0, 8).map(e => ({ id: e.id, md: e.md, v: e.md === 'r' ? 12 : 40 })) }, st), st);
}
for (const rs of [0.7, 1, 1.5]) { const st = baseSt(p0, 3); st.settings.restScale = rs; run(Plan.build({ p: p0, L: 3, theme: 'full', minutes: 30, week: 1, seed: 7 }), st); }
console.log(`세션 ${sessions}개, 조각 ${segsSeen}개 확인`);
if (miss.size) { console.log('목록에 없는 조각', miss.size); [...miss.keys()].slice(0, 60).forEach(x => console.log('  ', JSON.stringify(x))); process.exit(1); }
console.log('빠진 조각 없음');
