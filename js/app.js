/* 맨몸코치 — 화면과 동작 */
(function () {
  'use strict';
  const { EX, byId, CATS, POS } = DB;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const { secTxt, valTxt, josa } = PlayerUtil;

  // ───────── 아이콘 ─────────
  const IC = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    plan: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    lib: '<circle cx="12" cy="4.5" r="2.2"/><path d="M12 7v7l-4 7M12 14l4 7M5 10l7-2 7 2"/>',
    hist: '<path d="M4 20V11M10 20V5M16 20v-7M2 20h20"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    play: '<path d="M7 4.5l12 7.5-12 7.5z" fill="currentColor"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="3.5"/>',
    next: '<path d="M5 5l10 7-10 7z" fill="currentColor"/><path d="M19 5v14"/>',
    prev: '<path d="M19 5L9 12l10 7z" fill="currentColor"/><path d="M5 5v14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    voice: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
    music: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>',
    shuffle: '<path d="M16 4h4v4M4 20L20 4M20 16v4h-4M14.5 14.5L20 20M4 4l5 5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    speak: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9a4 4 0 0 1 0 6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    add10: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'
  };
  const I = (k, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[k] || ''}</svg>`;

  // ───────── 저장 ─────────
  const KEY = 'mmc.v1';
  const DEF = () => ({
    v: 1, onboarded: false, hideInstall: false,
    profile: { goal: 'health', exp: 1, push: 1, focus: ['full'], days: [1, 3, 5], minutes: 20, noJump: true, pain: [], equip: { chair: true, wall: true }, sex: '', age: '', height: '', weight: '', target: '' },
    level: 2, plan: { start: null, bump: {}, mins: {} }, history: [], swaps: {}, routines: [], weights: [],
    settings: { voice: true, vid: 'injoon', voiceURI: '', rate: 1, detail: 'normal', count: true, beeps: true, music: true, musicVol: 0.6, style: 'drive', prep: 10, restScale: 1 }
  });
  function merge(a, b) {
    for (const k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], b[k]);
      else a[k] = b[k];
    }
    return a;
  }
  function load() { try { const raw = localStorage.getItem(KEY); if (raw) return merge(DEF(), JSON.parse(raw)); } catch (e) { } return DEF(); }
  let st = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { toast('기기에 저장하지 못했어요'); } }

  // ───────── 공통 UI ─────────
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  }
  function ask(title, body, okText, cb, cancelText) {
    const d = document.createElement('div'); d.className = 'dlg';
    d.innerHTML = `<div class="box" role="dialog" aria-modal="true"><h3>${esc(title)}</h3><p>${esc(body)}</p><div class="acts"><button class="btn ghost" data-x="0">${esc(cancelText || '취소')}</button><button class="btn hot" data-x="1">${esc(okText)}</button></div></div>`;
    d.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (e.target === d || b) { d.remove(); if (b && b.dataset.x === '1') cb(); } });
    document.body.appendChild(d);
  }

  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const ymd = Plan.ymd;
  const dateLabel = d => `${d.getMonth() + 1}월 ${d.getDate()}일 ${DOW[d.getDay()]}요일`;
  const mmss = s => { s = Math.max(0, Math.round(s)); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s); };
  const clock = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const minTxt = s => `${Math.max(1, Math.round(s / 60))}분`;

  // ───────── 그림 붙이기 ─────────
  const live = new Map();
  function mountFigs(root) {
    root.querySelectorAll('[data-fig]').forEach(h => {
      const ex = byId[h.dataset.fig]; if (!ex) return;
      const ph = Photos.has(ex.id);
      if (h.dataset.anim) { const m = (ph ? Photos : Fig).mount(h, ex); m.play(ex.tp * Fig.repsPerCycle(ex)); live.set(h, m); }
      else h.innerHTML = ph ? Photos.html(ex) : Fig.svg(ex);
    });
  }
  function stopFigs(root) { live.forEach((m, h) => { if (!root || root.contains(h)) { m.stop(); live.delete(h); } }); }
  const figBox = (id, cls, anim) => `<div class="${cls}" data-fig="${esc(id)}"${anim ? ' data-anim="1"' : ''}></div>`;

  // ───────── 오늘·세션 계산 ─────────
  let memo = { k: '', v: null };
  function today() {
    const d = new Date();
    const k = JSON.stringify([ymd(d), st.level, st.profile, st.plan, st.swaps, st.history.length]);
    if (memo.k !== k) memo = { k, v: Plan.dayPlan(st, d) };
    return memo.v;
  }
  function sessionInfo(S) {
    const steps = Plan.compile(S, { prep: st.settings.prep, restScale: st.settings.restScale });
    const dur = steps.reduce((a, s) => a + s.d, 0);
    const ids = new Set([].concat(S.main ? S.main.items.map(i => i.id) : []));
    return { dur, count: ids.size || S.warm.length, kcal: Plan.kcal(steps, st.profile.weight || 65), steps };
  }
  function histDays() { const s = new Set(); st.history.forEach(h => s.add(h.date)); return s; }
  function streak() {
    const days = histDays(); let n = 0; const d = new Date();
    if (!days.has(ymd(d))) d.setDate(d.getDate() - 1);
    while (days.has(ymd(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function weekDates(base) { const m = Plan.mondayOf(base || new Date()); return [...Array(7)].map((_, i) => { const x = new Date(m); x.setDate(m.getDate() + i); return x; }); }

  // ───────── 화면 상태 ─────────
  let tab = (location.hash || '').slice(1);
  if (!['today', 'plan', 'library', 'history', 'me'].includes(tab)) tab = 'today';
  const ui = { libQ: '', libCat: 'all', libQuiet: false, calOff: 0 };
  const sheets = [];

  function render() {
    stopFigs($('#app'));
    const V = { today: vToday, plan: vPlan, library: vLibrary, history: vHistory, me: vMe }[tab];
    $('#app').innerHTML = `<main class="view">${V()}</main>` + tabbar();
    mountFigs($('#app'));
    if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
  }
  function tabbar() {
    const T = [['today', 'home', '오늘'], ['plan', 'plan', '플랜'], ['library', 'lib', '동작'], ['history', 'hist', '기록'], ['me', 'me', '나']];
    return `<div class="tabbar"><nav>${T.map(([k, ic, n]) => `<button data-a="tab" data-t="${k}" class="${tab === k ? 'on' : ''}" aria-label="${n}">${I(ic)}<span>${n}</span></button>`).join('')}</nav></div>`;
  }

  // ───────── 오늘 ─────────
  function vToday() {
    const now = new Date();
    const dp = today();
    const doneToday = st.history.filter(h => h.date === ymd(now));
    const standalone = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    let h = `<div class="top"><div><small>${dateLabel(now)}</small><h1>오늘의 운동</h1></div></div>`;
    if (!standalone && !st.hideInstall) h += `<div class="banner">${I('info')}<div style="flex:1"><b>홈 화면에 추가해 앱처럼 쓰세요</b>Safari 아래쪽 공유 버튼 → ‘홈 화면에 추가’. 전체 화면으로 열리고 운동 중 화면이 꺼지지 않아요.</div><button class="ib" data-a="hideInstall" aria-label="닫기">${I('close')}</button></div>`;
    if (dp.rest) {
      h += `<section class="hero rest"><div class="lab">오늘은 쉬는 날</div><h2>회복도 운동이에요</h2><div class="meta">가벼운 스트레칭으로 몸을 풀어 주면 다음 운동이 더 좋아져요.</div>${figBox('child-pose', 'figbox', 1)}
        <div class="hrow"><button class="btn white" data-a="quick" data-q="stretch10">10분 스트레칭</button><button class="rb" data-a="extra" aria-label="그래도 운동하기">${I('plus')}</button></div></section>`;
    } else {
      const S = dp.session, inf = sessionInfo(S);
      const W = Plan.WEEK[dp.week];
      const first = S.main && S.main.items[0] ? S.main.items[0].id : (S.warm[0] && S.warm[0].id);
      const fin = doneToday.some(x => x.kind === 'plan');
      h += `<section class="hero"><div class="lab">${dp.week + 1}주차 · ${W.n}${fin ? ' · 완료' : ''}</div><h2>${esc(S.title)}</h2>
        <div class="meta">${minTxt(inf.dur)} · 동작 ${inf.count}개 · 약 ${inf.kcal}kcal</div>${figBox(first, 'figbox', 1)}
        <div class="hrow"><button class="btn white" data-a="preview" data-src="today">${fin ? '한 번 더 하기' : '운동 보기 · 시작'}</button><button class="rb" data-a="reshuffle" aria-label="다른 구성으로">${I('shuffle')}</button></div></section>`;
    }
    // 이번 주
    const days = histDays();
    const wk = weekDates(now);
    h += `<div class="week">${wk.map(d => {
      const k = ymd(d), pl = (st.profile.days || []).includes(d.getDay()), dn = days.has(k), td = k === ymd(now);
      return `<div class="${pl ? 'wp ' : ''}${dn ? 'wd ' : ''}${td ? 'wt' : ''}"><span>${DOW[d.getDay()]}</span><b>${dn ? I('check') : d.getDate()}</b></div>`;
    }).join('')}</div>`;
    const wkCount = st.history.filter(x => wk.some(d => ymd(d) === x.date)).length;
    const monthMin = Math.round(st.history.filter(x => x.date.slice(0, 7) === ymd(now).slice(0, 7)).reduce((a, x) => a + x.dur, 0) / 60);
    h += `<div class="stats"><div><b>${wkCount}/${(st.profile.days || []).length}</b><span>이번 주</span></div><div><b>${streak()}일</b><span>연속 기록</span></div><div><b>${monthMin}분</b><span>이번 달</span></div></div>`;
    // 빠른 운동
    h += `<div class="sec"><h2>빠른 운동</h2></div><div class="hs">${Plan.QUICK.map(q => `<button class="qc" data-a="quick" data-q="${q.id}">${figBox(q.fig, 'mf')}<b>${esc(q.n)}</b><span>${esc(q.d)}</span></button>`).join('')}</div>`;
    // 내 루틴
    h += `<div class="sec"><h2>내 루틴</h2><a href="#" data-a="routineNew">새로 만들기</a></div>`;
    if (st.routines.length) {
      h += `<div class="list">${st.routines.map(R => {
        const S = Plan.fromRoutine(R, st);
        return `<button class="row" data-a="routineOpen" data-id="${R.id}">${figBox((R.items[0] || {}).id || 'squat', 'th')}<div class="tx"><b>${esc(R.name)}</b><span>동작 ${R.items.length}개 · ${R.rounds}라운드 · ${minTxt(S.est)}</span></div>${I('chev', 'chev')}</button>`;
      }).join('')}</div>`;
    } else h += `<div class="list"><button class="row" data-a="routineNew"><div class="tx"><b>나만의 루틴 만들기</b><span>원하는 동작을 골라 시간·횟수와 라운드를 정해 저장해요.</span></div>${I('plus', 'chev')}</button></div>`;
    return h;
  }

  // ───────── 플랜 ─────────
  function vPlan() {
    const p = st.profile, now = new Date();
    const G = Plan.GOALS[p.goal];
    const { week, cycle } = Plan.weekIndex(st, now);
    const days = histDays();
    let h = `<div class="top"><div><small>${cycle + 1}번째 4주 주기</small><h1>내 플랜</h1></div><button class="btn sm ghost" data-a="editProfile">${I('edit')}설계 바꾸기</button></div>`;
    const L = st.level, frac = Math.round((L - Math.floor(L)) * 100);
    h += `<section class="band"><div class="small" style="font-weight:800;opacity:.9">목표</div><h1>${esc(G.n)}</h1><p style="margin-top:6px;opacity:.92">${esc(G.d)}</p>
      <div class="meta"><div><b>주 ${(p.days || []).length}회</b><span>${(p.days || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DOW[d]).join('·')}</span></div><div><b>${p.minutes}분</b><span>1회 운동</span></div><div><b>Lv ${L.toFixed(1)}</b><span>${Plan.levelName(L)} · 다음 단계까지 ${100 - frac}%</span></div></div></section>`;
    // 이번 주 일정
    h += `<div class="sec"><h2>이번 주</h2><span class="mut small">${week + 1}주차 · ${Plan.WEEK[week].n}</span></div><div class="list">`;
    const wk = weekDates(now);
    let any = false;
    wk.forEach(d => {
      const dp = Plan.dayPlan(st, d);
      if (dp.rest) return;
      any = true;
      const k = ymd(d), dn = days.has(k), past = k < ymd(now), td = k === ymd(now);
      const inf = sessionInfo(dp.session);
      const status = dn ? '완료' : td ? '오늘' : past ? '지남' : '예정';
      h += `<button class="row" data-a="previewDate" data-d="${k}"><div class="th" style="display:grid;place-items:center;font-weight:800;${dn ? 'background:var(--hot);color:#fff' : ''}">${DOW[d.getDay()]}<br><span style="font-size:12px">${d.getDate()}</span></div><div class="tx"><b>${esc(dp.session.title)}</b><span>${minTxt(inf.dur)} · 동작 ${inf.count}개 · ${status}</span></div>${I('chev', 'chev')}</button>`;
    });
    if (!any) h += `<div class="empty">운동 요일이 없어요. 설계에서 요일을 골라 주세요.</div>`;
    h += `</div>`;
    // 4주 주기
    const hts = [68, 80, 94, 52];
    h += `<div class="sec"><h2>4주 주기</h2></div><div class="sum"><div class="w4">${Plan.WEEK.map((w, i) => `<div class="${i === week ? 'on' : ''}"><i style="height:${hts[i]}%"></i><span>${i + 1}주<br>${esc(w.n)}</span></div>`).join('')}</div>
      <p class="small mut" style="margin-top:12px">1~3주는 운동 시간·횟수를 조금씩 늘리고, 4주차는 양을 줄여 회복합니다. 운동 후 체감 난이도를 알려 주면 수준(Lv)이 자동으로 조정돼요.</p></div>`;
    h += `<div class="sec"><h2>요일별 테마</h2></div><div class="sum">${Plan.weekThemes(p).map((t, i) => `<div class="kv"><span>${i + 1}번째 운동일</span><b>${esc(Plan.THEMES[t].n)}</b></div>`).join('')}</div>`;
    h += `<div style="margin-top:16px"><button class="btn ghost full" data-a="restartPlan">플랜을 이번 주부터 다시 시작</button></div>`;
    return h;
  }

  // ───────── 동작 라이브러리 ─────────
  function libList() {
    const q = ui.libQ.trim();
    return EX.filter(e => (ui.libCat === 'all' || e.c === ui.libCat) && (!ui.libQuiet || !e.imp) && (!q || (e.n + e.en + e.m).toLowerCase().includes(q.toLowerCase())));
  }
  const dots = lv => `<span class="dots" aria-label="난이도 ${lv}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
  function libRows() {
    const L = libList();
    if (!L.length) return `<div class="empty">찾는 동작이 없어요.</div>`;
    return `<div class="list">${L.map(e => `<button class="row" data-a="detail" data-id="${e.id}">${figBox(e.id, 'th')}<div class="tx"><b>${esc(e.n)}</b><span>${esc(e.m)}</span></div>${dots(e.lv)}</button>`).join('')}</div>`;
  }
  function vLibrary() {
    let h = `<div class="top"><div><small>맨몸 동작 ${EX.length}개</small><h1>동작</h1></div></div>`;
    h += `<label class="search">${I('search')}<input id="libq" type="search" placeholder="동작·근육 이름으로 찾기" value="${esc(ui.libQ)}" autocomplete="off" aria-label="동작 검색"></label>`;
    h += `<div class="filters">${CATS.map(c => `<button class="chip ${ui.libCat === c.id ? 'on' : ''}" data-a="libCat" data-c="${c.id}">${c.n}</button>`).join('')}<button class="chip ${ui.libQuiet ? 'on' : ''}" data-a="libQuiet">점프 없는 동작만</button></div>`;
    h += `<div id="librows" style="margin-top:14px">${libRows()}</div>`;
    return h;
  }

  // ───────── 기록 ─────────
  function vHistory() {
    const H = st.history.slice().sort((a, b) => b.ts - a.ts);
    const tot = H.length, mins = Math.round(H.reduce((a, x) => a + x.dur, 0) / 60), kc = H.reduce((a, x) => a + (x.kcal || 0), 0);
    let h = `<div class="top"><div><small>지금까지</small><h1>기록</h1></div></div>`;
    h += `<div class="stats" style="margin-top:0"><div><b>${tot}회</b><span>운동</span></div><div><b>${mins}분</b><span>총 시간</span></div><div><b>${kc.toLocaleString()}</b><span>kcal</span></div></div>`;
    // 달력
    const now = new Date(); const base = new Date(now.getFullYear(), now.getMonth() + ui.calOff, 1);
    const days = histDays();
    const first = (base.getDay() + 6) % 7, nDays = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<i class="x"></i>';
    for (let d = 1; d <= nDays; d++) { const k = ymd(new Date(base.getFullYear(), base.getMonth(), d)); cells += `<i class="${days.has(k) ? 'dn ' : ''}${k === ymd(now) ? 'td' : ''}">${d}</i>`; }
    h += `<div class="sec"><h2>달력</h2></div><div class="cal"><div class="ch"><button class="ib" data-a="cal" data-d="-1" aria-label="이전 달">${I('back')}</button><b>${base.getFullYear()}년 ${base.getMonth() + 1}월</b><button class="ib" data-a="cal" data-d="1" aria-label="다음 달">${I('chev')}</button></div>
      <div class="g">${['월', '화', '수', '목', '금', '토', '일'].map(x => `<span>${x}</span>`).join('')}${cells}</div></div>`;
    // 체중
    const W = st.weights.slice().sort((a, b) => a.date < b.date ? -1 : 1);
    h += `<div class="sec"><h2>체중</h2>${st.profile.target ? `<span class="mut small">목표 ${esc(st.profile.target)}kg</span>` : ''}</div><div class="sum">`;
    if (W.length >= 2) h += spark(W.map(w => w.kg));
    h += `<div class="two" style="align-items:end;margin-top:${W.length >= 2 ? 10 : 0}px"><div class="field" style="margin:0"><label for="wkg">오늘 체중(kg)</label><input id="wkg" type="number" inputmode="decimal" step="0.1" placeholder="${esc(st.profile.weight || '예: 65')}"></div><button class="btn" data-a="addWeight">기록</button></div>`;
    if (W.length) h += `<p class="small mut" style="margin-top:8px">최근 ${esc(W[W.length - 1].kg)}kg (${esc(W[W.length - 1].date.slice(5).replace('-', '/'))})${W.length >= 2 ? ` · 처음보다 ${(W[W.length - 1].kg - W[0].kg > 0 ? '+' : '')}${(W[W.length - 1].kg - W[0].kg).toFixed(1)}kg` : ''}</p>`;
    h += `</div>`;
    // 목록
    h += `<div class="sec"><h2>운동 기록</h2></div>`;
    if (!H.length) h += `<div class="empty">아직 기록이 없어요. 첫 운동을 시작해 보세요!</div>`;
    else h += `<div class="list">${H.slice(0, 60).map(x => `<button class="row" data-a="histItem" data-id="${x.id}"><div class="tx"><b>${esc(x.title)}${x.early ? ' (중간 종료)' : ''}</b><span>${esc(x.date.replace(/-/g, '.'))} · ${minTxt(x.dur)} · ${x.kcal}kcal${x.rpe ? ' · ' + RPE[x.rpe - 1].n : ''}</span></div>${I('chev', 'chev')}</button>`).join('')}</div>`;
    return h;
  }
  function spark(vals) {
    const w = 320, hh = 80, mn = Math.min(...vals), mx = Math.max(...vals), rg = (mx - mn) || 1;
    const pts = vals.map((v, i) => [Math.round(i / (vals.length - 1) * (w - 16) + 8), Math.round(hh - 10 - (v - mn) / rg * (hh - 24))]);
    return `<svg class="spark" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none" aria-label="체중 변화"><polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--hot)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--hot)"/>`).join('')}</svg>`;
  }

  // ───────── 나(설정) ─────────
  const sw = (on, a, extra) => `<button class="sw ${on ? 'on' : ''}" data-a="${a}" ${extra || ''} role="switch" aria-checked="${on ? 'true' : 'false'}"></button>`;
  function vMe() {
    const p = st.profile, s = st.settings, G = Plan.GOALS[p.goal];
    const voices = Voice.load_tts();
    const nat = s.vid !== 'device';
    const vsel = `<select id="voicesel" aria-label="목소리">${Voice.VOICES.filter(v => v.id !== 'device').map(v => `<option value="${v.id}" ${s.vid === v.id ? 'selected' : ''}>${esc(v.n)}</option>`).join('')}${voices.length ? voices.map(v => `<option value="dev:${esc(v.voiceURI)}" ${!nat && Voice.voice && Voice.voice.voiceURI === v.voiceURI ? 'selected' : ''}>기기: ${esc(v.name)}</option>`).join('') : `<option value="dev:" ${!nat ? 'selected' : ''}>기기 기본 음성</option>`}</select>`;
    let h = `<div class="top"><div><small>운동 설계·코칭 설정</small><h1>나</h1></div></div>`;
    h += `<div class="set">
      <div class="it"><span>목표<small>${esc(G.n)}</small></span><button class="btn sm ghost" data-a="editProfile">설계 바꾸기</button></div>
      <div class="it"><span>수준<small>Lv ${st.level.toFixed(1)} · ${Plan.levelName(st.level)}</small></span><span class="seg3"><button data-a="lvl" data-d="-0.5" aria-label="수준 낮추기">${I('minus')}</button><button data-a="lvl" data-d="0.5" aria-label="수준 올리기">${I('plus')}</button></span></div>
      <div class="it"><span>운동 요일·시간<small>${(p.days || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DOW[d]).join('·') || '없음'} · ${p.minutes}분</small></span></div>
      <div class="it"><span>점프 없이(층간소음)<small>점프 동작을 빼고 구성해요</small></span>${sw(p.noJump, 'tgNoJump')}</div>
      <div class="it"><span>불편한 부위<small>${p.pain.length ? p.pain.map(x => PAIN[x]).join(', ') : '없음'}</small></span></div>
    </div>`;
    h += `<div class="sec"><h2>음성 코치</h2><a href="#" data-a="testVoice">들어 보기</a></div><div class="set">
      <div class="it"><span>음성 안내</span>${sw(s.voice, 'tg', 'data-k="voice"')}</div>
      <div class="it"><span>목소리<small>${nat ? '미리 녹음한 자연스러운 음성' : '기기에 들어 있는 음성'}</small></span>${vsel}</div>
      ${nat ? '' : `<div class="it"><span>말 빠르기<small>${s.rate.toFixed(2)}배</small></span><input id="rate" type="range" min="0.8" max="1.3" step="0.05" value="${s.rate}" aria-label="말 빠르기"></div>`}
      <div class="it"><span>안내 자세히</span><span class="seg3">${[['brief', '간단'], ['normal', '보통'], ['detail', '자세히']].map(([k, n]) => `<button class="${s.detail === k ? 'on' : ''}" data-a="setDetail" data-v="${k}">${n}</button>`).join('')}</span></div>
      <div class="it"><span>횟수 소리 내어 세기</span>${sw(s.count, 'tg', 'data-k="count"')}</div>
      <div class="it"><span>3·2·1 신호음</span>${sw(s.beeps, 'tg', 'data-k="beeps"')}</div>
    </div>`;
    h += `<div class="sec"><h2>배경음악</h2><a href="#" data-a="testMusic">미리 듣기</a></div><div class="set">
      <div class="it"><span>배경음악<small>동작 템포에 맞춘 비트를 앱이 직접 만들어요</small></span>${sw(s.music, 'tg', 'data-k="music"')}</div>
      <div class="it"><span>음량</span><input id="mvol" type="range" min="0.1" max="1" step="0.05" value="${s.musicVol}" aria-label="음악 음량"></div>
      <div class="it"><span>스타일</span><span class="seg3">${[['drive', '일렉트로닉'], ['hiphop', '힙합 비트']].map(([k, n]) => `<button class="${s.style === k ? 'on' : ''}" data-a="setStyle" data-v="${k}">${n}</button>`).join('')}</span></div>
    </div>`;
    h += `<div class="sec"><h2>진행 속도</h2></div><div class="set">
      <div class="it"><span>준비 시간<small>동작 전 자세 잡는 시간</small></span><span class="seg3">${[8, 10, 15].map(v => `<button class="${s.prep === v ? 'on' : ''}" data-a="setPrep" data-v="${v}">${v}초</button>`).join('')}</span></div>
      <div class="it"><span>휴식 길이</span><span class="seg3">${[[0.75, '짧게'], [1, '보통'], [1.3, '길게']].map(([v, n]) => `<button class="${s.restScale === v ? 'on' : ''}" data-a="setRest" data-v="${v}">${n}</button>`).join('')}</span></div>
      ${Object.keys(st.swaps).length ? `<div class="it"><span>바꿔 둔 동작 ${Object.keys(st.swaps).length}개<small>${Object.entries(st.swaps).map(([a, b]) => `${byId[a] ? byId[a].n : a} → ${byId[b] ? byId[b].n : b}`).join(', ')}</small></span><button class="btn sm ghost" data-a="clearSwaps">되돌리기</button></div>` : ''}
    </div>`;
    h += `<div class="sec"><h2>데이터</h2></div><div class="set">
      <div class="it"><span>백업 복사<small>기록·설정을 글로 복사해 메모 앱 등에 보관</small></span><button class="btn sm ghost" data-a="backupCopy">${I('copy')}복사</button></div>
      <div class="it"><span>파일로 저장</span><button class="btn sm ghost" data-a="backupFile">저장</button></div>
      <div class="it"><span>백업에서 복원</span><button class="btn sm ghost" data-a="restore">복원</button></div>
      <div class="it"><span>모든 데이터 지우기</span><button class="btn sm ghost" data-a="wipe" style="color:var(--hot)">지우기</button></div>
    </div>`;
    h += `<div class="sec"><h2>아이폰에서 잘 쓰는 법</h2></div><div class="sum small">
      <p>· Safari에서 공유 → ‘홈 화면에 추가’로 설치하면 전체 화면으로 열리고, 운동 중 화면이 꺼지지 않아요(iOS 18.4 이상).</p>
      <p style="margin-top:6px">· 소리가 안 나면 무음 모드(옆면 스위치·제어센터)를 꺼 주세요. 음성은 설정 → 손쉬운 사용 → 읽기 및 말하기 → 음성에서 한국어 ‘향상된’ 목소리를 내려받으면 더 자연스러워요.</p>
      <p style="margin-top:6px">· 기록은 이 아이폰에만 저장돼요. 가끔 ‘백업 복사’로 보관해 두세요.</p>
      <p style="margin-top:6px" class="mut">칼로리는 운동 강도(MET)와 체중으로 계산한 추정치예요. 통증이 느껴지면 바로 멈추고, 지병이 있으면 전문가와 상의하세요.</p></div>`;
    return h;
  }
  const PAIN = { knee: '무릎', wrist: '손목', back: '허리', shoulder: '어깨' };
  const RPE = [
    { n: '너무 쉬웠어요', d: '다음엔 더 어렵게', dl: 0.3 },
    { n: '딱 좋았어요', d: '조금씩 올려요', dl: 0.1 },
    { n: '힘들었어요', d: '지금 수준 유지', dl: 0 },
    { n: '너무 힘들었어요', d: '다음엔 쉽게', dl: -0.3 }
  ];

  // ───────── 시트들 ─────────
  function openSheet(kind, args, top) {
    const el = document.createElement('div'); el.className = 'sheet'; if (top) el.style.zIndex = 75;
    document.body.appendChild(el);
    const sh = { el, kind, args };
    sheets.push(sh); drawSheet(sh);
    if (kind === 'preview' && args.S) setTimeout(() => prefetchVoice(args.S), 400);
    return sh;
  }
  function drawSheet(sh) {
    const y = sh.el.scrollTop;
    stopFigs(sh.el);
    sh.el.innerHTML = SHEETS[sh.kind](sh.args, sh);
    mountFigs(sh.el);
    sh.el.scrollTop = y;
  }
  function closeSheet() { const sh = sheets.pop(); if (sh) { stopFigs(sh.el); sh.el.remove(); } }
  const topSheet = () => sheets[sheets.length - 1];
  const bar = (title, back) => `<div class="bar"><button class="ib" data-a="close" aria-label="닫기">${I(back ? 'back' : 'close')}</button><b>${esc(title || '')}</b><span style="width:44px"></span></div>`;

  function itemVal(it, ex) {
    if (it.md === 'r') return `${it.v}회${ex.uni === 'each' ? ' · 한쪽씩' : ''}`;
    return ex.uni === 'each' ? `한쪽 ${secTxt(it.v)}` : secTxt(it.v);
  }
  const SHEETS = {
    preview(a) {
      const S = a.S, inf = sessionInfo(S), s = st.settings;
      const M = S.main;
      let h = `<div class="in">${bar(S.kind === 'plan' ? '오늘의 운동' : '운동 미리보기')}`;
      h += `<section class="band"><h1>${esc(S.title)}</h1>${S.kind === 'plan' ? `<p style="margin-top:6px;opacity:.92">${esc(Plan.GOALS[S.goal].n)} · ${Plan.WEEK[S.week].n} 주간 · Lv ${S.L.toFixed(1)}</p>` : ''}
        <div class="meta"><div><b>${minTxt(inf.dur)}</b><span>예상 시간</span></div><div><b>${inf.count}개</b><span>본운동 동작</span></div><div><b>${inf.kcal}</b><span>예상 kcal</span></div></div></section>`;
      if (S.kind === 'plan') h += `<div class="chips" style="margin-top:14px">${[10, 15, 20, 30, 45].map(m => `<button class="chip ${S.minutes === m ? 'on' : ''}" data-a="pvMin" data-m="${m}">${m}분</button>`).join('')}<button class="chip" data-a="pvShuffle">${I('shuffle')}다른 구성</button></div>`;
      h += `<div class="togs"><button class="tog ${s.voice ? 'on' : ''}" data-a="tgPv" data-k="voice">${I('voice')}음성</button><button class="tog ${s.music ? 'on' : ''}" data-a="tgPv" data-k="music">${I('music')}음악</button><button class="tog ${s.count ? 'on' : ''}" data-a="tgPv" data-k="count">${I('timer')}횟수 세기</button></div>`;
      const sec = (title, sub, items, mk) => items.length ? `<div class="grp"><span>${title}</span><span>${sub}</span></div><div class="list">${items.map(mk).join('')}</div>` : '';
      h += sec('워밍업', `${S.warm.length}동작`, S.warm, w => { const ex = byId[w.id]; return `<button class="row" data-a="detail" data-id="${w.id}">${figBox(w.id, 'th')}<div class="tx"><b>${esc(ex.n)}</b><span>${esc(ex.m)}</span></div><span class="val">${ex.uni === 'each' ? '한쪽 ' + secTxt(Math.max(15, Math.round(w.t / 2 / 5) * 5)) : secTxt(w.t)}</span></button>`; });
      if (M && M.items.length) {
        const sub = M.fmt === 'sets' ? `${M.sets}세트 · 세트 휴식 ${Math.round(M.rest * s.restScale)}초` : `${M.rounds}라운드 · 휴식 ${Math.round(M.rest * s.restScale)}초`;
        h += sec('본운동', sub, M.items, it => { const ex = byId[it.id]; return `<button class="row" data-a="detail" data-id="${it.id}">${figBox(it.id, 'th')}<div class="tx"><b>${esc(ex.n)}</b><span>${esc(ex.m)}</span></div><span class="val">${itemVal(it, ex)}</span></button>`; });
      }
      h += sec('마무리 스트레칭', `${S.cool.length}동작`, S.cool, c => { const ex = byId[c.id]; return `<button class="row" data-a="detail" data-id="${c.id}">${figBox(c.id, 'th')}<div class="tx"><b>${esc(ex.n)}</b><span>${esc(ex.m)}</span></div><span class="val">${ex.uni === 'each' ? '한쪽 ' + secTxt(Math.max(15, Math.round(c.t * 0.8 / 5) * 5)) : secTxt(c.t)}</span></button>`; });
      h += `<p class="small mut" style="margin-top:14px">동작을 누르면 효과와 자세 설명을 볼 수 있어요. 진행 중에도 ‘쉽게/어렵게’로 바꿀 수 있어요.</p></div>`;
      h += `<div class="foot"><div>${S.kind === 'routine' ? `<button class="btn ghost" data-a="routineEdit" data-id="${S.rid}" aria-label="루틴 고치기">${I('edit')}</button>` : ''}<button class="btn hot full" data-a="start">${I('play')}운동 시작</button></div></div>`;
      return h;
    },
    detail(a) {
      const ex = byId[a.id];
      const ez = ex.ez && byId[ex.ez], hd = ex.hd && byId[ex.hd];
      const avoid = ex.av.length ? `${ex.av.map(x => PAIN[x]).join('·')}에 불편이 있으면 피하거나 쉬운 변형으로 하세요.` : '';
      let h = `<div class="in">${bar('', true)}<div class="dfig" data-fig="${ex.id}" data-anim="1"></div><div class="dt">
        <h1>${esc(ex.n)}</h1><div class="en">${esc(ex.en)}</div>
        <div class="tags"><span class="tag">난이도 ${dots(ex.lv)}</span><span class="tag">${ex.md === 'r' ? '횟수' : '시간'} · ${ex.md === 'r' ? `1회 약 ${ex.tp}초` : ex.tp >= 4 ? '버티기' : `1회 약 ${ex.tp}초`}</span><span class="tag">${POS[ex.pos]}</span>${ex.uni ? `<span class="tag">${ex.uni === 'each' ? '한쪽씩' : '좌우 번갈아'}</span>` : ''}${ex.imp ? '<span class="tag">점프</span>' : ''}</div>
        <button class="btn ghost full" data-a="speakEx" data-id="${ex.id}" style="margin-top:10px">${I('speak')}음성으로 설명 듣기</button>
        <h3>효과</h3><p>${esc(ex.b)}</p>
        <h3>주로 쓰는 근육</h3><p>${esc(ex.m)}</p>
        <h3>이렇게 하세요</h3><ol>${ex.st.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <h3>핵심 포인트</h3><div class="cue">${ex.cu.map(x => `<span>${esc(x)}</span>`).join('')}</div>
        <h3>흔한 실수</h3><ul>${ex.er.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <h3>호흡</h3><p>${esc(ex.br || '편하게 고르게 호흡합니다.')}</p>
        ${ex.ca || avoid ? `<h3>주의</h3><div class="note">${esc([ex.ca, avoid].filter(Boolean).join(' '))}</div>` : ''}
        ${ez || hd ? `<h3>단계 조절</h3><div class="vars">${ez ? `<button data-a="detail" data-id="${ez.id}"><small>더 쉽게</small><b>${esc(ez.n)}</b></button>` : '<div></div>'}${hd ? `<button data-a="detail" data-id="${hd.id}"><small>더 어렵게</small><b>${esc(hd.n)}</b></button>` : ''}</div>` : ''}
      </div></div>`;
      if (!a.fromPlayer) h += `<div class="foot"><div><button class="btn ghost" data-a="addToRoutine" data-id="${ex.id}">${I('plus')}루틴에</button><button class="btn hot full" data-a="practice" data-id="${ex.id}">${I('play')}이 동작 연습</button></div></div>`;
      return h;
    },
    summary(a) {
      const r = a.res, S = a.S;
      let h = `<div class="in"><div class="done-hero"><div class="ck">${I('check')}</div><h1>${r.early ? '수고했어요!' : '운동 완료!'}</h1><p class="mut" style="margin-top:6px">${esc(S.title)}</p></div>`;
      h += `<div class="stats"><div><b>${clock(r.dur)}</b><span>운동 시간</span></div><div><b>${r.kcal}</b><span>kcal(추정)</span></div><div><b>${r.count}</b><span>마친 동작</span></div></div>`;
      h += `<div class="sec"><h2>오늘 운동 어땠나요?</h2></div><div class="rpe">${RPE.map((x, i) => `<button class="${a.rpe === i + 1 ? 'on' : ''}" data-a="rpe" data-v="${i + 1}"><b>${x.n}</b><span>${x.d}</span></button>`).join('')}</div>`;
      if (r.swapped.length) h += `<p class="small mut" style="margin-top:12px">바꾼 동작(${r.swapped.map(([o, n]) => `${byId[o].n} → ${byId[n].n}`).join(', ')})은 다음 구성에도 반영돼요. ‘나’ 탭에서 되돌릴 수 있어요.</p>`;
      h += `</div><div class="foot"><div><button class="btn hot full" data-a="saveResult">기록 저장</button></div></div>`;
      return h;
    },
    routine(a) {
      const R = a.R;
      let h = `<div class="in">${bar(a.isNew ? '새 루틴' : '루틴 고치기')}`;
      h += `<div class="field"><label for="rname">루틴 이름</label><input id="rname" value="${esc(R.name)}" maxlength="30" placeholder="예: 출근 전 15분"></div>`;
      h += `<div class="set"><div class="it"><span>라운드</span><span class="seg3"><button data-a="rStep" data-k="rounds" data-d="-1" aria-label="줄이기">${I('minus')}</button><button class="on" style="min-width:44px">${R.rounds}</button><button data-a="rStep" data-k="rounds" data-d="1" aria-label="늘리기">${I('plus')}</button></span></div>
        <div class="it"><span>동작 사이 휴식</span><span class="seg3"><button data-a="rStep" data-k="rest" data-d="-5" aria-label="줄이기">${I('minus')}</button><button class="on" style="min-width:54px">${R.rest}초</button><button data-a="rStep" data-k="rest" data-d="5" aria-label="늘리기">${I('plus')}</button></span></div>
        <div class="it"><span>워밍업·마무리 포함</span>${sw(R.warm, 'rWarm')}</div></div>`;
      h += `<div class="grp"><span>동작 ${R.items.length}개</span><a href="#" class="link" data-a="rPick">${I('plus')}동작 추가</a></div>`;
      h += R.items.length ? `<div class="list">${R.items.map((it, i) => { const ex = byId[it.id]; return `<div class="ritem"><div class="rtop">${figBox(it.id, 'th')}<b>${esc(ex.n)}</b><button class="ib" data-a="rMove" data-i="${i}" data-d="-1" aria-label="위로" ${i ? '' : 'disabled style="opacity:.3"'}>${I('up')}</button><button class="ib" data-a="rDel" data-i="${i}" aria-label="빼기">${I('trash')}</button></div>
          <div class="rbot"><span class="seg3"><button class="${it.md === 't' ? 'on' : ''}" data-a="rMode" data-i="${i}" data-v="t">시간</button><button class="${it.md === 'r' ? 'on' : ''}" data-a="rMode" data-i="${i}" data-v="r">횟수</button></span><span class="seg3"><button data-a="rVal" data-i="${i}" data-d="-1" aria-label="줄이기">${I('minus')}</button><button class="on" style="min-width:62px">${it.md === 'r' ? it.v + '회' : it.v + '초'}</button><button data-a="rVal" data-i="${i}" data-d="1" aria-label="늘리기">${I('plus')}</button></span></div></div>`; }).join('')}</div>` : `<div class="empty">‘동작 추가’로 원하는 동작을 골라 주세요.</div>`;
      if (!a.isNew) h += `<button class="btn ghost full" data-a="rRemove" style="margin-top:16px;color:var(--hot)">루틴 삭제</button>`;
      h += `</div><div class="foot"><div><button class="btn hot full" data-a="rSave" ${R.items.length ? '' : 'disabled'}>저장</button></div></div>`;
      return h;
    },
    picker(a) {
      let h = `<div class="in">${bar('동작 고르기', true)}<div class="filters" style="margin-top:0">${CATS.map(c => `<button class="chip ${a.cat === c.id ? 'on' : ''}" data-a="pkCat" data-c="${c.id}">${c.n}</button>`).join('')}</div><div class="list" style="margin-top:12px">`;
      h += EX.filter(e => a.cat === 'all' || e.c === a.cat).map(e => `<button class="row" data-a="pkAdd" data-id="${e.id}">${figBox(e.id, 'th')}<div class="tx"><b>${esc(e.n)}</b><span>${esc(e.m)}</span></div>${a.sel.includes(e.id) ? I('check', 'chev') : I('plus', 'chev')}</button>`).join('');
      h += `</div></div><div class="foot"><div><button class="btn hot full" data-a="close">${a.sel.length}개 추가 완료</button></div></div>`;
      return h;
    },
    restore() {
      return `<div class="in">${bar('백업에서 복원', true)}<p class="mut" style="margin-bottom:12px">‘백업 복사’로 보관해 둔 글을 붙여 넣거나, 저장한 백업 파일을 고르세요. 지금 기기의 기록은 백업 내용으로 바뀝니다.</p>
        <div class="field"><label for="rtext">백업 글</label><textarea id="rtext" placeholder="{&quot;v&quot;:1, ...}"></textarea></div>
        <div class="field"><label for="rfile">또는 백업 파일</label><input id="rfile" type="file" accept=".json,application/json,text/plain"></div></div>
        <div class="foot"><div><button class="btn hot full" data-a="doRestore">복원하기</button></div></div>`;
    }
  };

  // ───────── 온보딩(운동 설계 입력) ─────────
  let ob = null;
  const GOAL_FIG = { fat: 'jumping-jack', muscle: 'pushup', endurance: 'high-knees', core: 'plank', flex: 'cat-cow', health: 'march' };
  const OB = [
    { k: 'welcome' },
    { k: 'goal', t: '가장 이루고 싶은 목표는?', q: '목표에 따라 운동 방식(서킷·근력·플로우)과 휴식 시간이 달라져요.' },
    { k: 'exp', t: '지금 운동은 어느 정도 하세요?', q: '처음 수준을 정하는 데 써요. 운동 후 피드백으로 계속 조정돼요.' },
    { k: 'push', t: '푸시업을 쉬지 않고 몇 개 할 수 있나요?', q: '바닥 정자세 기준이에요. 모르면 대략 골라도 괜찮아요.' },
    { k: 'focus', t: '특히 집중하고 싶은 부위는?', q: '여러 개 고를 수 있어요. 요일마다 번갈아 집중합니다.' },
    { k: 'days', t: '어느 요일에 운동할까요?', q: '주 3회 이상을 추천해요. 고른 요일에 맞춰 일정을 짭니다.' },
    { k: 'minutes', t: '한 번에 몇 분 운동할까요?', q: '워밍업과 마무리 스트레칭을 포함한 시간이에요.' },
    { k: 'limits', t: '피해야 할 것이 있나요?', q: '고른 조건에 맞지 않는 동작은 빼고 구성해요.' },
    { k: 'body', t: '신체 정보 (선택)', q: '칼로리 추정과 체중 기록에 써요. 비워 둬도 됩니다.' },
    { k: 'coach', t: '코칭 방식을 골라 주세요', q: '운동 중 음성 안내와 배경음악이에요. 나중에 바꿀 수 있어요.' },
    { k: 'ready' }
  ];
  function openOnboarding(edit) {
    ob = { i: edit ? 1 : 0, d: JSON.parse(JSON.stringify(st.profile)), s: { detail: st.settings.detail, music: st.settings.music, voice: st.settings.voice }, edit: !!edit, el: document.createElement('div') };
    ob.el.className = 'ob'; document.body.appendChild(ob.el);
    drawOb();
  }
  const opt = (on, a, v, title, sub, fig) => `<button class="opt ${on ? 'on' : ''}" data-a="${a}" data-v="${v}">${fig ? figBox(fig, 'mf') : ''}<div><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div><span class="ck">${on ? I('check') : ''}</span></button>`;
  function drawOb() {
    const o = ob, d = o.d, step = OB[o.i];
    stopFigs(o.el);
    let h = '', ok = true, next = '다음';
    if (step.k === 'welcome') {
      h = `<div class="welcome"><div class="wf" data-fig="squat" data-anim="1"></div><h1>맨몸코치</h1><p class="mut">도구 없이 집에서. 목표에 맞춘 맨몸 운동을 실사 동작 사진과 음성 안내, 박자에 맞춘 음악과 함께 따라 해요.</p><p class="small mut">몇 가지 질문에 답하면 4주 플랜을 만들어 드려요. 1분이면 끝나요.</p></div>`;
      next = '시작하기';
    } else if (step.k === 'goal') {
      h = `<div class="opts">${Object.entries(Plan.GOALS).map(([k, g]) => opt(d.goal === k, 'obGoal', k, g.n, g.d, GOAL_FIG[k])).join('')}</div>`;
    } else if (step.k === 'exp') {
      const E = [['입문', '최근 몇 달 거의 운동하지 않았어요'], ['초급', '가끔 걷기나 가벼운 운동을 해요'], ['중급', '주 2~3회 꾸준히 운동해요'], ['상급', '주 4회 이상, 근력 운동에 익숙해요']];
      h = `<div class="opts">${E.map(([n, s], i) => opt(d.exp === i, 'obExp', i, n, s)).join('')}</div>`;
    } else if (step.k === 'push') {
      const P = [['0개', '아직 어려워요'], ['1~5개', ''], ['6~15개', ''], ['16개 이상', '']];
      h = `<div class="opts">${P.map(([n, s], i) => opt(d.push === i, 'obPush', i, n, s, i === 0 ? 'wall-pushup' : i === 1 ? 'knee-pushup' : 'pushup')).join('')}</div>`;
    } else if (step.k === 'focus') {
      const F = { full: 'squat', upper: 'pushup', core: 'plank', lower: 'glute-bridge', back: 'superman' };
      h = `<div class="opts">${Object.entries(Plan.FOCUS).map(([k, n]) => opt(d.focus.includes(k), 'obFocus', k, n, '', F[k])).join('')}</div>`;
      ok = d.focus.length > 0;
    } else if (step.k === 'days') {
      const order = [1, 2, 3, 4, 5, 6, 0];
      h = `<div class="days7">${order.map(w => `<button class="${d.days.includes(w) ? 'on' : ''}" data-a="obDay" data-v="${w}">${DOW[w]}</button>`).join('')}</div><p style="margin-top:14px;font-weight:700">주 ${d.days.length}회</p>`;
      ok = d.days.length > 0;
    } else if (step.k === 'minutes') {
      h = `<div class="opts">${[[10, '짧고 굵게'], [15, '가볍게 꾸준히'], [20, '추천'], [30, '충분히'], [45, '길게']].map(([m, s]) => opt(d.minutes === m, 'obMin', m, m + '분', s)).join('')}</div>`;
    } else if (step.k === 'limits') {
      h = `<div class="set"><div class="it"><span>점프 없이 할게요<small>층간소음 걱정 없는 저충격 동작으로</small></span>${sw(d.noJump, 'obNoJump')}</div>
        <div class="it"><span>튼튼한 의자가 있어요</span>${sw(d.equip.chair !== false, 'obEq', 'data-v="chair"')}</div>
        <div class="it"><span>기댈 벽이 있어요</span>${sw(d.equip.wall !== false, 'obEq', 'data-v="wall"')}</div></div>
        <div class="grp"><span>불편한 부위</span></div><div class="chips">${Object.entries(PAIN).map(([k, n]) => `<button class="chip ${d.pain.includes(k) ? 'on' : ''}" data-a="obPain" data-v="${k}">${n}</button>`).join('')}<button class="chip ${d.pain.length ? '' : 'on'}" data-a="obPain" data-v="">없음</button></div>`;
    } else if (step.k === 'body') {
      h = `<div class="field"><label>성별</label><div class="chips">${[['', '선택 안 함'], ['f', '여성'], ['m', '남성']].map(([v, n]) => `<button class="chip ${d.sex === v ? 'on' : ''}" data-a="obSex" data-v="${v}">${n}</button>`).join('')}</div></div>
        <div class="two"><div class="field"><label for="ob-age">나이</label><input id="ob-age" type="number" inputmode="numeric" value="${esc(d.age)}" placeholder="세"></div><div class="field"><label for="ob-height">키(cm)</label><input id="ob-height" type="number" inputmode="decimal" value="${esc(d.height)}"></div></div>
        <div class="two"><div class="field"><label for="ob-weight">몸무게(kg)</label><input id="ob-weight" type="number" inputmode="decimal" step="0.1" value="${esc(d.weight)}"></div><div class="field"><label for="ob-target">목표 체중(kg)</label><input id="ob-target" type="number" inputmode="decimal" step="0.1" value="${esc(d.target)}"></div></div>`;
    } else if (step.k === 'coach') {
      const s = o.s;
      h = `<div class="opts">${[['brief', '간단히', '동작 이름과 횟수만'], ['normal', '보통', '동작마다 핵심 요령 한두 마디'], ['detail', '자세히', '준비·휴식 때 자세 설명과 호흡까지']].map(([k, n, sub]) => opt(s.detail === k, 'obDetail', k, n, sub)).join('')}</div>
        <div class="set" style="margin-top:14px"><div class="it"><span>음성 안내</span>${sw(s.voice, 'obVoice')}</div><div class="it"><span>박자 맞춘 배경음악</span>${sw(s.music, 'obMusic')}</div></div>
        <button class="btn ghost full" data-a="testVoice" style="margin-top:12px">${I('speak')}목소리 들어 보기</button>`;
    } else if (step.k === 'ready') {
      const L = o.edit && d.exp === st.profile.exp && d.push === st.profile.push ? st.level : Plan.levelFromAnswers(d.exp, d.push);
      const tmp = Object.assign({}, st, { profile: d, level: L });
      const th = Plan.weekThemes(d);
      const sorted = d.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
      const S = Plan.build({ p: d, L, theme: th[0], minutes: d.minutes, week: 0, seed: 7 });
      h = `<div class="sum"><div class="kv"><span>목표</span><b>${esc(Plan.GOALS[d.goal].n)}</b></div><div class="kv"><span>시작 수준</span><b>Lv ${L.toFixed(1)} · ${Plan.levelName(L)}</b></div><div class="kv"><span>일정</span><b>주 ${d.days.length}회 · ${d.minutes}분</b></div>${sorted.map((w, i) => `<div class="kv"><span>${DOW[w]}요일</span><b>${esc(Plan.THEMES[th[i % th.length]].n)}</b></div>`).join('')}<div class="kv"><span>첫 운동</span><b>${esc(S.title)} · 동작 ${S.main ? S.main.items.length : S.warm.length}개</b></div></div>
        <div class="sec"><h2>4주 진행</h2></div><div class="sum"><div class="w4">${Plan.WEEK.map((w, i) => `<div class="${i === 0 ? 'on' : ''}"><i style="height:${[68, 80, 94, 52][i]}%"></i><span>${i + 1}주<br>${esc(w.n)}</span></div>`).join('')}</div></div>
        <p class="small mut" style="margin-top:12px">운동이 끝날 때마다 체감 난이도를 알려 주세요. 다음 운동의 강도가 자동으로 맞춰져요.</p>`;
      void tmp;
      next = o.edit ? '저장' : '플랜 시작';
    }
    const title = step.t ? `<h1>${step.t}</h1><p class="q">${step.q}</p>` : (step.k === 'ready' ? `<h1>${o.edit ? '바뀐 설계를 확인하세요' : '플랜이 준비됐어요'}</h1><p class="q">고른 내용으로 4주 주기 플랜을 만들었어요.</p>` : '');
    const showBack = o.i > (o.edit ? 1 : 0) || o.edit;
    o.el.innerHTML = `<div class="in"><div class="bar" style="background:var(--bg)">${showBack ? `<button class="ib" data-a="obBack" aria-label="뒤로">${I(o.i === 1 && o.edit ? 'close' : 'back')}</button>` : '<span style="width:44px"></span>'}<b></b><span style="width:44px"></span></div>
      ${step.k !== 'welcome' ? `<div class="prog"><i style="width:${Math.round(o.i / (OB.length - 1) * 100)}%"></i></div>` : ''}${title}${h}</div>
      <div class="foot" style="z-index:51"><div><button class="btn hot full" data-a="obNext" ${ok ? '' : 'disabled'}>${next}</button></div></div>`;
    mountFigs(o.el);
    o.el.scrollTop = 0;
  }
  function obReadBody() {
    if (!ob || OB[ob.i].k !== 'body') return;
    ['age', 'height', 'weight', 'target'].forEach(k => { const v = $('#ob-' + k, ob.el); if (v) ob.d[k] = v.value; });
  }
  function obFinish() {
    const d = ob.d;
    const changedLevel = !ob.edit || d.exp !== st.profile.exp || d.push !== st.profile.push;
    if (d.weight && (!st.profile.weight || String(d.weight) !== String(st.profile.weight))) st.weights.push({ date: ymd(new Date()), kg: Number(d.weight) });
    st.profile = d;
    if (changedLevel) st.level = Plan.levelFromAnswers(d.exp, d.push);
    Object.assign(st.settings, ob.s);
    if (!st.plan.start || !ob.edit) st.plan.start = ymd(Plan.mondayOf(new Date()));
    st.onboarded = true;
    save();
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
    stopFigs(ob.el); ob.el.remove(); ob = null;
    tab = 'today'; render();
    toast('플랜을 만들었어요. 오늘의 운동을 확인해 보세요!');
  }

  // ───────── 플레이어 화면 ─────────
  let PL = null;
  function openPlayer(S) {
    const el = document.createElement('div'); el.className = 'pl prep';
    el.innerHTML = `<div class="ptop"><button class="pib" data-a="plQuit" aria-label="끝내기">${I('close')}</button><div class="seg" id="pseg"></div><button class="pib ${st.settings.voice ? '' : 'off'}" id="pvoice" data-a="plVoice" aria-label="음성 안내 켜기/끄기">${I('voice')}</button><button class="pib ${st.settings.music ? '' : 'off'}" id="pmusic" data-a="plMusic" aria-label="음악 켜기/끄기">${I('music')}</button></div>
      <div class="pbar"><i id="ptot"></i></div>
      <div class="pmain"><div class="phase" id="pphase">준비</div><h1 class="pname" id="pname"></h1><div class="psub" id="psub"></div><div class="pfig" id="pfig"></div>
        <div class="big" id="pbig" aria-live="off">10</div><div class="sbar"><i id="pstep"></i></div><p class="pcue" id="pcue"></p></div>
      <div class="pnext" id="pnext"></div>
      <div class="pctl"><button class="cb" data-a="plPrev" aria-label="이전 동작">${I('prev')}</button><button class="cb main" id="pplay" data-a="plToggle" aria-label="일시정지">${I('pause')}</button><button class="cb" data-a="plNext" aria-label="다음으로 건너뛰기">${I('next')}</button></div>
      <div class="paux"><button id="pez" data-a="plSwap" data-d="-1">${I('down')}쉽게</button><button id="padd" data-a="plAdd">${I('add10')}10초</button><button data-a="plInfo">${I('info')}설명</button><button id="phd" data-a="plSwap" data-d="1">${I('up')}어렵게</button></div>
      <div class="pov" id="pov" hidden><h2 id="povt">일시정지</h2><p id="povs" class="small" style="opacity:.85"></p><button class="btn white" data-a="plToggle">${I('play')}계속하기</button><button class="btn ghost" style="background:rgba(255,255,255,.14);color:#fff" data-a="plInfo">동작 설명 보기</button><button class="btn ghost" style="background:none;color:#fff" data-a="plEnd">운동 끝내기</button></div>`;
    document.body.appendChild(el);
    const p = new Player(S, st, { onStep: plStep, onPause: plPause, onDone: plDone, onTotal: pp => { if (PL) PL.total = pp.steps.reduce((a, x) => a + x.d, 0); },
      onLoading: (on, a, b) => { if (!PL || !on) return; $('#pphase', PL.el).textContent = '준비'; $('#pname', PL.el).textContent = '음성 준비 중…'; $('#psub', PL.el).textContent = b ? `${a} / ${b}` : ''; } });
    PL = { p, el, S, fig: null, figKey: '', total: p.steps.reduce((a, s) => a + s.d, 0), raf: 0 };
    Photos.preload(p.steps.filter(x => x.id).map(x => x.id));
    p.start();
    const loop = () => { if (!PL) return; plFrame(); PL.raf = requestAnimationFrame(loop); };
    PL.raf = requestAnimationFrame(loop);
  }
  const PH = { prep: '준비', work: '운동', rest: '휴식', rrest: '라운드 휴식', switch: '반대쪽으로' };
  function plStep(s, i, p) {
    if (!PL) return;
    const el = PL.el, ex = byId[s.id];
    el.className = `pl ${s.k}${s.seg === 'cool' ? ' cool' : ''}`;
    const S = PL.S, M = S.main;
    let seg = '';
    if (s.seg === 'warm') { const n = S.warm.length, k = S.warm.findIndex(w => w.id === s.id) + 1; seg = `워밍업 ${k}/${n}`; }
    else if (s.seg === 'cool') { const n = S.cool.length, k = S.cool.findIndex(w => w.id === s.id) + 1; seg = `마무리 스트레칭 ${k}/${n}`; }
    else if (M) {
      const k = M.items.findIndex(w => w.id === s.id) + 1;
      seg = M.fmt === 'sets' ? `본운동 · 동작 ${k}/${M.items.length}` : (M.rounds > 1 ? `본운동 · ${(s.round ? s.round.i : 0) + 1}/${M.rounds}라운드` : `본운동 · ${k}/${M.items.length}`);
    }
    $('#pseg', el).textContent = seg;
    let ph = PH[s.k];
    if (s.k === 'prep') ph = s.intro ? '준비' : s.toMain ? '본운동 준비' : s.toCool ? '마무리 준비' : '다음 동작';
    if (s.k === 'work') ph = s.seg === 'warm' ? '워밍업' : s.seg === 'cool' ? '스트레칭' : (s.side === 'L' ? '한쪽' : s.side === 'R' ? '반대쪽' : '운동');
    $('#pphase', el).textContent = ph;
    $('#pname', el).textContent = ex ? ex.n : '';
    let sub = '';
    if (s.k === 'work') sub = (s.md === 'r' ? `${s.reps}회` : secTxt(s.d)) + (s.set ? ` · ${s.set.i + 1}/${s.set.n}세트` : '');
    else if (s.k === 'switch') sub = '반대쪽 자세를 잡으세요';
    else { const nw = p.steps.slice(i).find(x => x.k === 'work'); sub = nw ? valTxt(nw) : ''; if (s.set && s.k === 'rest' && nw && nw.id === s.id) sub = `${s.set.i + 1}/${s.set.n}세트 · ` + sub; }
    $('#psub', el).textContent = sub;
    // 그림
    const key = s.id + (s.side === 'R' ? ':R' : '');
    if (ex && key !== PL.figKey) {
      PL.figKey = key;
      PL.fig = (Photos.has(ex.id) ? Photos : Fig).mount($('#pfig', el), ex, { mirror: s.side === 'R' });
    }
    // 요령
    $('#pcue', el).textContent = !ex ? '' : s.k === 'work' ? (s.seg === 'cool' ? ex.k : ex.cu.slice(0, 2).join(' · ')) : s.k === 'switch' ? '반대쪽도 같은 방법으로 해요.' : ex.k;
    // 다음
    const up = s.k === 'work' ? i : p.steps.findIndex((x, k) => k >= i && x.k === 'work');
    const nx = up >= 0 ? nextAfter(p, up) : null;
    $('#pnext', el).textContent = nx ? `다음: ${byId[nx.id].n} ${valTxt(nx)}` : '마지막 동작이에요!';
    // 보조 버튼
    const tgt = s.k === 'work' || s.k === 'switch' ? s : p.steps.slice(i).find(x => x.k === 'work');
    $('#pez', el).hidden = !(tgt && Plan.variant(tgt.id, -1, st.profile));
    $('#phd', el).hidden = !(tgt && Plan.variant(tgt.id, 1, st.profile));
    $('#padd', el).hidden = s.k === 'work';
  }
  function nextAfter(p, j) {
    const a = p.steps[j];
    for (let k = j + 1; k < p.steps.length; k++) { const x = p.steps[k]; if (x.k === 'work' && !(x.id === a.id && x.side === 'R' && a.side === 'L')) return x; }
    return null;
  }
  function plFrame() {
    const p = PL.p, s = p.steps[p.i];
    if (!s || p.done) return;
    const el = PL.el, ex = byId[s.id];
    const t = clamp(p.elapsed(), 0, s.d);
    let big;
    if (s.k === 'work' && s.md === 'r') big = `${Math.min(s.reps, Math.floor((t + 0.15) / s.rs))}<small>/${s.reps}</small>`;
    else big = mmss(Math.ceil(s.d - t - 0.02));
    const bb = $('#pbig', el); if (bb.innerHTML !== big) bb.innerHTML = big;
    $('#pstep', el).style.width = (s.d ? t / s.d * 100 : 0) + '%';
    let before = 0; for (let k = 0; k < p.i; k++) before += p.steps[k].d;
    $('#ptot', el).style.width = Math.min(100, (before + t) / PL.total * 100) + '%';
    if (PL.fig && ex) {
      const r = Fig.repsPerCycle(ex);
      const hold = ex.md === 't' && ex.tp >= 4;
      let u;
      if (s.k === 'work' && s.md === 'r') u = t / (s.rs * r);
      else if (hold) u = t / 4;
      else u = t / (ex.tp * r * (s.k === 'work' ? 1 : 1.25));
      PL.fig.draw(u);
    }
  }
  function plPause(on, auto) {
    if (!PL) return;
    $('#pov', PL.el).hidden = !on;
    $('#pplay', PL.el).innerHTML = on ? I('play') : I('pause');
    $('#pplay', PL.el).setAttribute('aria-label', on ? '계속하기' : '일시정지');
    const s = PL.p.steps[PL.p.i];
    $('#povt', PL.el).textContent = auto ? '잠시 멈췄어요' : '일시정지';
    $('#povs', PL.el).textContent = auto ? '소리가 끊겨서 멈췄어요. 계속하려면 아래 버튼을 누르세요.' : (s && byId[s.id] ? `${byId[s.id].n} · ${valTxt(s.k === 'work' ? s : PL.p.steps.slice(PL.p.i).find(x => x.k === 'work'))}` : '');
  }
  function plDone(res) {
    if (!PL) return;
    const S = PL.S;
    cancelAnimationFrame(PL.raf);
    PL.fig && PL.fig.stop();
    PL.el.remove(); PL = null;
    if (res.early && res.count === 0) { toast('운동을 끝냈어요'); return; }
    openSheet('summary', { res, S, rpe: 0 }, true);
  }

  // ───────── 동작(클릭) ─────────
  const ACT = {
    tab(d) { tab = d.t; window.scrollTo(0, 0); render(); },
    close() { closeSheet(); if (!sheets.length) render(); },
    hideInstall() { st.hideInstall = true; save(); render(); },
    preview(d) { const dp = today(); if (dp.session) openSheet('preview', { S: dp.session }); },
    previewDate(d) { const dt = Plan.parse(d.d); const dp = Plan.dayPlan(st, dt); if (dp.session) openSheet('preview', { S: dp.session }); },
    extra() {
      const p = st.profile, th = Plan.weekThemes(p);
      const S = Plan.build({ p, L: st.level, theme: th[new Date().getDate() % th.length], minutes: p.minutes, week: Plan.weekIndex(st, new Date()).week, seed: Plan.hash('extra' + ymd(new Date())), swaps: st.swaps });
      S.kind = 'extra'; openSheet('preview', { S });
    },
    reshuffle() { const k = ymd(new Date()); st.plan.bump[k] = (st.plan.bump[k] || 0) + 1; save(); render(); toast('다른 동작으로 구성했어요'); },
    pvShuffle() { const sh = topSheet(); const S = sh.args.S; if (S.kind !== 'plan') return; st.plan.bump[S.key] = (st.plan.bump[S.key] || 0) + 1; save(); sh.args.S = Plan.dayPlan(st, Plan.parse(S.key)).session; drawSheet(sh); },
    pvMin(d) { const sh = topSheet(); const S = sh.args.S; st.plan.mins[S.key] = Number(d.m); save(); sh.args.S = Plan.dayPlan(st, Plan.parse(S.key)).session; drawSheet(sh); },
    tgPv(d) { st.settings[d.k] = !st.settings[d.k]; save(); drawSheet(topSheet()); },
    quick(d) { const q = Plan.QUICK.find(x => x.id === d.q); if (q) openSheet('preview', { S: q.make(st) }); },
    start() {
      const sh = topSheet(); const S = JSON.parse(JSON.stringify(sh.args.S));
      while (sheets.length) closeSheet();
      render();
      openPlayer(S);
    },
    detail(d, b) { const fromPl = !!PL; openSheet('detail', { id: d.id, fromPlayer: fromPl }, fromPl); },
    speakEx(d) {
      const ex = byId[d.id];
      sayNow([PlayerUtil.explainText(ex)]);
    },
    practice(d) { const S = Plan.single(d.id, st); openSheet('preview', { S }); },
    libCat(d) { ui.libCat = d.c; render(); },
    libQuiet() { ui.libQuiet = !ui.libQuiet; render(); },
    cal(d) { ui.calOff += Number(d.d); render(); },
    addWeight() { const v = Number(($('#wkg') || {}).value); if (!v || v < 20 || v > 300) { toast('몸무게를 숫자로 입력해 주세요'); return; } st.weights.push({ date: ymd(new Date()), kg: Math.round(v * 10) / 10 }); st.profile.weight = String(Math.round(v * 10) / 10); save(); render(); toast('체중을 기록했어요'); },
    histItem(d) {
      const x = st.history.find(h => String(h.id) === d.id); if (!x) return;
      ask(x.title, `${x.date.replace(/-/g, '.')} · ${clock(x.dur)} · ${x.kcal}kcal · 동작 ${x.count}개${x.rpe ? ' · ' + RPE[x.rpe - 1].n : ''}`, '기록 삭제', () => { st.history = st.history.filter(h => h !== x); save(); render(); toast('기록을 지웠어요'); }, '닫기');
    },
    // 설정
    editProfile() { openOnboarding(true); },
    lvl(d) { st.level = clamp(Math.round((st.level + Number(d.d)) * 10) / 10, 1, 5); save(); render(); },
    tgNoJump() { st.profile.noJump = !st.profile.noJump; save(); render(); },
    tg(d) { st.settings[d.k] = !st.settings[d.k]; save(); render(); },
    setDetail(d) { st.settings.detail = d.v; save(); render(); },
    setStyle(d) { st.settings.style = d.v; save(); render(); },
    setPrep(d) { st.settings.prep = Number(d.v); save(); render(); },
    setRest(d) { st.settings.restScale = Number(d.v); save(); render(); },
    clearSwaps() { st.swaps = {}; save(); render(); toast('원래 동작으로 되돌렸어요'); },
    testVoice() {
      if (!Voice.ok()) { toast('이 기기에서는 음성 안내를 쓸 수 없어요'); return; }
      sayNow(['목소리를 확인해요. 스쿼트, 12회. 하나, 둘, 셋.']);
    },
    testMusic() {
      const s = st.settings;
      Snd.musicOn = true; Snd.vol = s.musicVol; Snd.style = s.style; Snd.ensure(); Snd.unlock(); Snd.applyGain();
      Music.start(); Music.phase(120, 3, Snd.now());
      clearTimeout(ACT._mt); ACT._mt = setTimeout(() => { Music.stop(); Snd.musicOn = s.music; }, 8000);
      toast('8초 동안 미리 들려 드려요');
    },
    backupCopy() {
      const txt = JSON.stringify(st);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast('백업을 복사했어요. 메모 앱 등에 붙여 넣어 보관하세요.'), () => toast('복사하지 못했어요'));
      else toast('이 기기에서는 복사할 수 없어요');
    },
    backupFile() {
      const blob = new Blob([JSON.stringify(st, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `맨몸코치-백업-${ymd(new Date())}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    },
    restore() { openSheet('restore', {}); },
    async doRestore() {
      let txt = ($('#rtext') || {}).value || '';
      const f = $('#rfile') && $('#rfile').files[0];
      if (!txt.trim() && f) txt = await f.text();
      try {
        const o = JSON.parse(txt);
        if (!o || !o.profile || !Array.isArray(o.history)) throw new Error('bad');
        ask('복원할까요?', `기록 ${o.history.length}개가 담긴 백업으로 바꿉니다.`, '복원', () => { st = merge(DEF(), o); save(); closeSheet(); render(); toast('복원했어요'); });
      } catch (e) { toast('백업 내용을 읽지 못했어요'); }
    },
    wipe() { ask('모든 데이터를 지울까요?', '설계 정보, 기록, 루틴이 모두 지워지고 되돌릴 수 없어요.', '모두 지우기', () => { try { localStorage.removeItem(KEY); } catch (e) { } st = DEF(); render(); openOnboarding(false); }); },
    restartPlan() { ask('플랜을 다시 시작할까요?', '이번 주를 1주차로 다시 셉니다. 기록은 그대로 남아요.', '다시 시작', () => { st.plan.start = ymd(Plan.mondayOf(new Date())); save(); render(); }); },
    // 루틴
    routineNew() { openSheet('routine', { R: { id: 'r' + Date.now(), name: '', rounds: 2, rest: 20, rrest: 60, warm: true, items: [] }, isNew: true }); },
    routineOpen(d) { const R = st.routines.find(r => r.id === d.id); if (R) openSheet('preview', { S: Plan.fromRoutine(R, st) }); },
    routineEdit(d) { const R = st.routines.find(r => r.id === d.id); if (R) openSheet('routine', { R: JSON.parse(JSON.stringify(R)), isNew: false }); },
    addToRoutine(d) {
      if (!st.routines.length) { openSheet('routine', { R: { id: 'r' + Date.now(), name: '', rounds: 2, rest: 20, rrest: 60, warm: true, items: [newItem(d.id)] }, isNew: true }); return; }
      const R = st.routines[st.routines.length - 1]; R.items.push(newItem(d.id)); save(); toast(`‘${R.name}’에 추가했어요`);
    },
    rStep(d) { const sh = topSheet(), R = sh.args.R; keepName(sh); if (d.k === 'rounds') R.rounds = clamp(R.rounds + Number(d.d), 1, 8); else R.rest = clamp(R.rest + Number(d.d), 0, 120); drawSheet(sh); },
    rWarm() { const sh = topSheet(); keepName(sh); sh.args.R.warm = !sh.args.R.warm; drawSheet(sh); },
    rMode(d) { const sh = topSheet(); keepName(sh); const it = sh.args.R.items[d.i]; it.md = d.v; it.v = d.v === 'r' ? 10 : 30; drawSheet(sh); },
    rVal(d) { const sh = topSheet(); keepName(sh); const it = sh.args.R.items[d.i]; it.v = it.md === 'r' ? clamp(it.v + Number(d.d), 1, 50) : clamp(it.v + Number(d.d) * 5, 10, 180); drawSheet(sh); },
    rMove(d) { const sh = topSheet(); keepName(sh); const a = sh.args.R.items, i = Number(d.i); if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; } drawSheet(sh); },
    rDel(d) { const sh = topSheet(); keepName(sh); sh.args.R.items.splice(Number(d.i), 1); drawSheet(sh); },
    rPick() { const sh = topSheet(); keepName(sh); openSheet('picker', { cat: 'all', sel: [], R: sh.args.R, parent: sh }); },
    pkCat(d) { const sh = topSheet(); sh.args.cat = d.c; drawSheet(sh); },
    pkAdd(d) { const sh = topSheet(); sh.args.R.items.push(newItem(d.id)); sh.args.sel.push(d.id); drawSheet(sh); drawSheet(sh.args.parent); toast(`${byId[d.id].n} 추가`); },
    rSave() {
      const sh = topSheet(); keepName(sh); const R = sh.args.R;
      if (!R.name.trim()) R.name = '내 루틴 ' + (st.routines.length + 1);
      const i = st.routines.findIndex(r => r.id === R.id);
      if (i >= 0) st.routines[i] = R; else st.routines.push(R);
      save(); while (sheets.length) closeSheet(); render(); toast('루틴을 저장했어요');
    },
    rRemove() { const sh = topSheet(); const R = sh.args.R; ask('루틴을 삭제할까요?', R.name, '삭제', () => { st.routines = st.routines.filter(r => r.id !== R.id); save(); while (sheets.length) closeSheet(); render(); }); },
    // 온보딩
    obNext() {
      obReadBody();
      if (ob.i >= OB.length - 1) return obFinish();
      ob.i++; drawOb();
    },
    obBack() { obReadBody(); if (ob.edit && ob.i <= 1) { stopFigs(ob.el); ob.el.remove(); ob = null; return; } ob.i = Math.max(0, ob.i - 1); drawOb(); },
    obGoal(d) { ob.d.goal = d.v; drawOb(); },
    obExp(d) { ob.d.exp = Number(d.v); drawOb(); },
    obPush(d) { ob.d.push = Number(d.v); drawOb(); },
    obFocus(d) { const f = ob.d.focus; const v = d.v; if (v === 'full') ob.d.focus = ['full']; else { const n = f.filter(x => x !== 'full'); ob.d.focus = n.includes(v) ? n.filter(x => x !== v) : n.concat(v); if (!ob.d.focus.length) ob.d.focus = ['full']; } drawOb(); },
    obDay(d) { const v = Number(d.v), a = ob.d.days; ob.d.days = a.includes(v) ? a.filter(x => x !== v) : a.concat(v); drawOb(); },
    obMin(d) { ob.d.minutes = Number(d.v); drawOb(); },
    obNoJump() { ob.d.noJump = !ob.d.noJump; drawOb(); },
    obEq(d) { ob.d.equip[d.v] = ob.d.equip[d.v] === false; drawOb(); },
    obPain(d) { if (!d.v) ob.d.pain = []; else { const a = ob.d.pain; ob.d.pain = a.includes(d.v) ? a.filter(x => x !== d.v) : a.concat(d.v); } drawOb(); },
    obSex(d) { obReadBody(); ob.d.sex = d.v; drawOb(); },
    obDetail(d) { ob.s.detail = d.v; drawOb(); },
    obVoice() { ob.s.voice = !ob.s.voice; drawOb(); },
    obMusic() { ob.s.music = !ob.s.music; drawOb(); },
    // 플레이어
    plToggle() { if (PL) PL.p.toggle(); },
    plNext() { if (PL) PL.p.next(); },
    plPrev() { if (PL) PL.p.prev(); },
    plAdd() { if (PL) { PL.p.addRest(10); toast('휴식 +10초'); } },
    plSwap(d) {
      if (!PL) return;
      const nid = PL.p.swap(Number(d.d));
      if (nid) { PL.figKey = ''; plStep(PL.p.steps[PL.p.i], PL.p.i, PL.p); PL.total = PL.p.steps.reduce((a, s) => a + s.d, 0); toast(`${ro(byId[nid].n)} 바꿨어요`); }
    },
    plInfo() {
      if (!PL) return;
      const p = PL.p, s = p.steps[p.i];
      const tgt = s.k === 'work' || s.k === 'switch' ? s : p.steps.slice(p.i).find(x => x.k === 'work');
      if (!p.paused) p.pause();
      if (tgt) openSheet('detail', { id: tgt.id, fromPlayer: true }, true);
    },
    plVoice() {
      if (!PL) return; st.settings.voice = !st.settings.voice; save();
      PL.p.set.voice = st.settings.voice; Voice.on = st.settings.voice; if (!Voice.on) Voice.stop();
      $('#pvoice', PL.el).classList.toggle('off', !st.settings.voice);
      toast(st.settings.voice ? '음성 안내 켬' : '음성 안내 끔');
    },
    plMusic() {
      if (!PL) return; st.settings.music = !st.settings.music; save();
      PL.p.set.music = st.settings.music; Snd.setMusic(st.settings.music);
      if (st.settings.music && !Music.on && Snd.ctx) Music.start();
      $('#pmusic', PL.el).classList.toggle('off', !st.settings.music);
      toast(st.settings.music ? '음악 켬' : '음악 끔');
    },
    plQuit() { if (!PL) return; const wasPaused = PL.p.paused; if (!wasPaused) PL.p.pause(); ask('운동을 끝낼까요?', '지금까지 한 만큼 기록할 수 있어요.', '끝내기', () => PL && PL.p.quit(), '계속하기'); },
    plEnd() { if (PL) PL.p.quit(); },
    // 결과
    rpe(d) { const sh = topSheet(); sh.args.rpe = Number(d.v); drawSheet(sh); },
    saveResult() {
      const sh = topSheet(); const { res, S, rpe } = sh.args;
      const now = new Date();
      st.history.push({ id: Date.now(), date: ymd(now), ts: Date.now(), title: S.title, kind: S.kind || 'quick', theme: S.theme, dur: res.dur, kcal: res.kcal, count: res.count, rpe: rpe || 0, items: res.ids, early: res.early });
      let msg = '기록을 저장했어요';
      if (rpe && S.theme !== 'mobility' && S.kind !== 'single') {
        let dl = RPE[rpe - 1].dl;
        if (res.early && res.skipped > 2) dl -= 0.1;
        const before = st.level;
        st.level = clamp(Math.round((st.level + dl) * 10) / 10, 1, 5);
        msg = st.level > before ? `다음 운동은 조금 더 어렵게 구성할게요 (Lv ${st.level.toFixed(1)})` : st.level < before ? `다음 운동은 조금 쉽게 구성할게요 (Lv ${st.level.toFixed(1)})` : '지금 강도를 유지할게요';
      }
      (res.swapped || []).forEach(([o, n]) => { if (st.swaps[n] === o) delete st.swaps[n]; else st.swaps[o] = n; });
      save(); while (sheets.length) closeSheet(); tab = 'today'; render(); toast(msg);
    }
  };
  // 버튼을 눌렀을 때 바로 말하기(자연 음성은 파일을 불러온 뒤 재생)
  function sayNow(segs) {
    Voice.on = true; Voice.rate = st.settings.rate; Voice.voiceURI = st.settings.voiceURI; Voice.pick();
    Snd.ensure(); Snd.unlock(); Voice.unlock(); Voice.stop();
    if (Voice.vid === 'device') { Voice.say(segs); return; }
    let shown = false; const tm = setTimeout(() => { shown = true; toast('음성을 불러오는 중이에요'); }, 500);
    Voice.preload(segs, 8000).then(() => { clearTimeout(tm); Voice.say(segs); });
  }
  // 미리보기를 여는 동안 그 운동의 음성을 미리 받아 둔다
  function prefetchVoice(S) {
    if (!st.settings.voice || Voice.vid === 'device') return;
    try { const p = new Player(JSON.parse(JSON.stringify(S)), st, {}); Voice.loadMan().then(() => Voice.preload(p.allSegs())); } catch (e) { }
  }
  function ro(w) { const c = w.charCodeAt(w.length - 1); if (c < 0xac00 || c > 0xd7a3) return w + '(으)로'; const j = (c - 0xac00) % 28; return w + (j === 0 || j === 8 ? '로' : '으로'); }
  function newItem(id) { const ex = byId[id]; return { id, md: ex.md === 'r' && ex.c !== 'cardio' ? 'r' : 't', v: ex.md === 'r' && ex.c !== 'cardio' ? 10 : 30 }; }
  function keepName(sh) { const n = $('#rname', sh.el); if (n) sh.args.R.name = n.value; }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    if (b.tagName === 'A') e.preventDefault();
    const f = ACT[b.dataset.a];
    if (f) f(b.dataset, b, e);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'libq') { ui.libQ = e.target.value; const r = $('#librows'); if (r) { stopFigs(r); r.innerHTML = libRows(); mountFigs(r); } }
    if (e.target.id === 'rate') { st.settings.rate = Number(e.target.value); save(); }
    if (e.target.id === 'mvol') { st.settings.musicVol = Number(e.target.value); Snd.setVol(st.settings.musicVol); save(); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'voicesel') {
      const v = e.target.value;
      if (v.startsWith('dev:')) { st.settings.vid = 'device'; st.settings.voiceURI = v.slice(4); Voice.voiceURI = st.settings.voiceURI; Voice.pick(); }
      else st.settings.vid = v;
      Voice.setVoice(st.settings.vid); save(); render();
    }
    if (e.target.id === 'rate') render();
  });
  window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t && t !== tab && ['today', 'plan', 'library', 'history', 'me'].includes(t)) { tab = t; render(); } });

  // ───────── 시작 ─────────
  Voice.init(st.settings.vid || 'injoon');
  // 사진 목록을 먼저 받고(늦으면 그림으로 시작했다가 받은 뒤 다시 그림)
  let booted = false;
  const boot = () => { if (booted) return; booted = true; render(); if (!st.onboarded) openOnboarding(false); };
  Photos.load().then(m => { if (booted && m) { render(); sheets.forEach(drawSheet); if (ob) drawOb(); } else boot(); });
  setTimeout(boot, 1500);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
  window.__mmc = { get st() { return st; }, get PL() { return PL; }, ACT };
})();
