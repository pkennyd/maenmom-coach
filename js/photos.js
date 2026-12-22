/* 맨몸코치 — 실사 동작 사진(img/). 그림(Fig)과 같은 방식으로 쓴다.
   동작마다 2~4장의 자세 사진을 템포에 맞춰 바꿔 보여 준다(키프레임 순서·가중치는 그림과 같다).
   사진이 없는 동작은 그림(Fig)을 쓴다. */
(function () {
  'use strict';
  const P = { man: null, loading: null };
  const easeS = v => v * v * (3 - 2 * v);

  P.load = function () {
    if (P.man) return Promise.resolve(P.man);
    if (!P.loading) P.loading = fetch('img/index.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(m => { P.man = m; return m; }).catch(() => { P.loading = null; return null; });
    return P.loading;
  };
  P.has = id => !!(P.man && P.man[id] && P.man[id].f && P.man[id].f.length);
  P.thumb = id => `img/${P.man[id].t}`;

  // 정지 사진(목록용 작은 사진)
  P.html = function (ex, opts) {
    opts = opts || {};
    const m = P.man[ex.id];
    const src = opts.big ? `img/${m.f[(m.map[1] || m.map[0])[0]]}` : `img/${m.t}`;
    return `<div class="ph${opts.mirror ? ' mir' : ''}"><img src="${src}" alt="" loading="lazy" decoding="async"></div>`;
  };

  // u(0~1 반복)에서 앞뒤 키프레임과 섞는 비율
  function phase(an, u) {
    const s = an.s || [0, 1, 0];
    if (s.length < 2) return [s[0] || 0, s[0] || 0, 0];
    const n = s.length - 1;
    const w = an.w || new Array(n).fill(1);
    const tot = w.reduce((a, b) => a + b, 0);
    let x = (((u % 1) + 1) % 1) * tot, i = 0;
    while (i < n - 1 && x > w[i]) { x -= w[i]; i++; }
    const v = Math.min(1, x / w[i]);
    return [s[i], s[i + 1], an.e === 'l' ? v : easeS(v)];
  }

  // 움직이는 사진: 자세 사진을 겹쳐 두고 투명도만 바꾼다
  P.mount = function (host, ex, opts) {
    opts = opts || {};
    const m = P.man[ex.id], an = ex.an || { k: [0] };
    const map = m.map;
    // 쓰는 (사진, 반전) 조합마다 한 겹
    const keys = [], layerOf = map.map(([f, mi]) => { const k = f + ':' + (mi ? 1 : 0); let i = keys.indexOf(k); if (i < 0) { keys.push(k); i = keys.length - 1; } return i; });
    let mirror = !!opts.mirror;
    host.innerHTML = `<div class="ph anim${mirror ? ' mir' : ''}">${keys.map(k => { const [f, mi] = k.split(':'); return `<img src="img/${m.f[+f]}" alt="" decoding="async" class="${mi === '1' ? 'flip' : ''}">`; }).join('')}</div>`;
    const root = host.firstChild, imgs = [...root.querySelectorAll('img')];
    let raf = 0, cyc = opts.cycle || 2, t0 = 0, last = '';
    const hold = keys.length < 2;
    function draw(u) {
      if (hold) { if (last !== 'h') { imgs[0].style.opacity = 1; last = 'h'; } return; }
      const [a, b, v] = phase(an, u);
      const la = layerOf[Math.min(a, layerOf.length - 1)], lb = layerOf[Math.min(b, layerOf.length - 1)];
      // 자세마다 잠시 머물고 사이를 빠르게 넘긴다(사진이 겹쳐 흐려지는 시간을 줄임)
      const x = la === lb ? 0 : Math.min(1, Math.max(0, (v - 0.43) / 0.14));
      const key = la + ',' + lb + ',' + x.toFixed(2);
      if (key === last) return; last = key;
      imgs.forEach((im, i) => { im.style.opacity = i === la ? (la === lb ? 1 : 1) : i === lb ? x : 0; im.style.zIndex = i === lb ? 2 : i === la ? 1 : 0; });
    }
    function loop(ts) {
      if (!t0) t0 = ts;
      draw(((ts - t0) / 1000) / cyc);
      raf = requestAnimationFrame(loop);
    }
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    draw(0);
    return {
      el: root,
      draw,
      play(c) { if (c) cyc = c; if (reduce) { draw(0.3); return; } if (!raf) { t0 = 0; raf = requestAnimationFrame(loop); } },
      stop() { cancelAnimationFrame(raf); raf = 0; },
      setMirror(v) { mirror = !!v; root.classList.toggle('mir', mirror); },
      cycle() { return cyc; }
    };
  };

  // 한 운동에 쓰는 사진을 미리 받아 둔다(운동 중 끊김 방지)
  P.preload = function (ids) {
    if (!P.man) return;
    [...new Set(ids)].forEach(id => { const m = P.man[id]; if (!m) return; m.f.forEach(f => { const im = new Image(); im.decoding = 'async'; im.src = `img/${f}`; }); });
  };

  window.Photos = P;
})();
