/* 맨몸코치 — 동작 그림 엔진
   사람 형태를 SVG 선으로 그리고, 자세(키프레임) 사이를 보간해 움직인다.
   팔·다리는 2관절 역기구학(IK)으로 풀어 손·발이 목표 지점에 붙어 있게 한다. */
(function () {
  'use strict';
  const L = { torso: 46, neck: 7, head: 10, ua: 25, fa: 23, th: 34, sh: 33, foot: 10, shW: 12, hipW: 8 };
  const GROUND = 166;
  const rad = d => d * Math.PI / 180;
  const dir = d => [Math.sin(rad(d)), -Math.cos(rad(d))];
  const add = (a, b, s) => [a[0] + b[0] * (s == null ? 1 : s), a[1] + b[1] * (s == null ? 1 : s)];
  const r1 = v => Math.round(v * 10) / 10;

  function ik(root, target, l1, l2, hint) {
    const dx = target[0] - root[0], dy = target[1] - root[1];
    const d = Math.hypot(dx, dy) || 0.001;
    const ux = dx / d, uy = dy / d;
    const dc = Math.min(l1 + l2 - 0.2, Math.max(Math.abs(l1 - l2) + 0.2, d));
    const a = (l1 * l1 + dc * dc - l2 * l2) / (2 * dc);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let nx = -uy, ny = ux;
    if (nx * hint[0] + ny * hint[1] < 0) { nx = -nx; ny = -ny; }
    return [[root[0] + ux * a + nx * h, root[1] + uy * a + ny * h], [root[0] + ux * dc, root[1] + uy * dc]];
  }

  function solve(p) {
    const front = p.v === 'f';
    const t = p.t || 0;
    const td = dir(t);
    const hip = p.hip;
    const sh = add(hip, td, L.torso);
    const pr = [-td[1], td[0]];
    const f = p.f || 1;
    const belly = [pr[0] * f, pr[1] * f];
    const back = [-belly[0], -belly[1]];
    const head = add(sh, dir(t + (p.h || 0)), L.neck + L.head);
    let shA = sh, shB = sh, hpA = hip, hpB = hip;
    if (front) {
      shA = add(sh, pr, -L.shW); shB = add(sh, pr, L.shW);
      hpA = add(hip, pr, -L.hipW); hpB = add(hip, pr, L.hipW);
    }
    const ha = p.ha, hb = p.hb || add(p.ha, [4, -1]);
    const fa = p.fa, fb = p.fb || add(p.fa, [3, 0]);
    const out = front ? [-pr[0], -pr[1]] : null;
    const ehA = p.eha || p.eh || (front ? [out[0], out[1] + 0.3] : [back[0], back[1] + 0.25]);
    const ehB = p.ehb || p.eh || (front ? [-out[0], -out[1] + 0.3] : [back[0], back[1] + 0.25]);
    const khA = p.kha || p.kh || (front ? out : belly);
    const khB = p.khb || p.kh || (front ? [-out[0], -out[1]] : belly);
    const [elA, hA] = ik(shA, ha, L.ua, L.fa, ehA);
    const [elB, hB] = ik(shB, hb, L.ua, L.fa, ehB);
    const [knA, anA] = ik(hpA, fa, L.th, L.sh, khA);
    const [knB, anB] = ik(hpB, fb, L.th, L.sh, khB);
    let toeA, toeB;
    if (front) {
      toeA = add(anA, [-5, 3]); toeB = add(anB, [5, 3]);
    } else {
      const da = p.fda != null ? p.fda : (p.fd || 0), db = p.fdb != null ? p.fdb : (p.fd || 0);
      toeA = add(anA, [Math.cos(rad(da)), Math.sin(rad(da))], L.foot);
      toeB = add(anB, [Math.cos(rad(db)), Math.sin(rad(db))], L.foot);
    }
    const mid = [(hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2];
    const ctl = add(mid, belly, 2 * (p.sp || 0));
    return { front, hip, sh, head, shA, shB, hpA, hpB, elA, hA, elB, hB, knA, anA, knB, anB, toeA, toeB, ctl };
  }

  const NUMK = ['t', 'h', 'sp', 'fd', 'fda', 'fdb'];
  const PTK = ['hip', 'ha', 'hb', 'fa', 'fb'];
  function mixPose(p, q, u) {
    const r = Object.assign({}, p);
    for (const k of NUMK) {
      if (p[k] != null || q[k] != null) {
        const a = p[k] != null ? p[k] : (k === 'fda' || k === 'fdb' ? (p.fd || 0) : 0);
        const b = q[k] != null ? q[k] : (k === 'fda' || k === 'fdb' ? (q.fd || 0) : 0);
        r[k] = a + (b - a) * u;
      }
    }
    for (const k of PTK) {
      const a = p[k] || (k === 'hb' ? add(p.ha, [4, -1]) : k === 'fb' ? add(p.fa, [3, 0]) : null);
      const b = q[k] || (k === 'hb' ? add(q.ha, [4, -1]) : k === 'fb' ? add(q.fa, [3, 0]) : null);
      if (a && b) r[k] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    }
    return r;
  }
  const easeS = u => 0.5 - 0.5 * Math.cos(Math.PI * u);

  function poseAt(an, u) {
    const k = an.k, s = an.s || [0, 1, 0];
    if (s.length < 2) return k[s[0] || 0];
    const n = s.length - 1;
    const w = an.w || new Array(n).fill(1);
    const tot = w.reduce((a, b) => a + b, 0);
    let x = (((u % 1) + 1) % 1) * tot, i = 0;
    while (i < n - 1 && x > w[i]) { x -= w[i]; i++; }
    const v = Math.min(1, x / w[i]);
    return mixPose(k[s[i]], k[s[i + 1]], an.e === 'l' ? v : easeS(v));
  }

  function propSVG(pp) {
    if (!pp) return '';
    if (pp.c === 'wall') return `<rect class="fp" x="${pp.x}" y="18" width="7" height="${GROUND - 18}" rx="2"/>`;
    if (pp.c === 'chair') {
      const x = pp.x, w = pp.w || 38, y = pp.y || 126;
      const bx = pp.back === 'r' ? x + w - 4 : x;
      return `<rect class="fp" x="${x}" y="${y}" width="${w}" height="6" rx="2"/>` +
        `<rect class="fp" x="${x + 2}" y="${y}" width="4" height="${GROUND - y}"/>` +
        `<rect class="fp" x="${x + w - 6}" y="${y}" width="4" height="${GROUND - y}"/>` +
        `<rect class="fp" x="${bx}" y="${y - 36}" width="4" height="38" rx="2"/>`;
    }
    return '';
  }

  // 한 장면의 SVG 문자열 (정지 그림·첫 화면용)
  function frameParts(ex, pose) {
    const P = solve(pose);
    const hl = new Set(ex.hl || []);
    const c = k => (hl.has(k) ? 'fs hl' : 'fs');
    const ln = (k, a, b, cls) => `<line data-k="${k}" class="${cls}" x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`;
    const limbs = (s) => {
      const hp = s === 'A' ? P.hpA : P.hpB, kn = P['kn' + s], an = P['an' + s], toe = P['toe' + s];
      const sh = s === 'A' ? P.shA : P.shB, el = P['el' + s], hd = P['h' + s];
      return ln('th' + s, hp, kn, c('th')) + ln('sh' + s, kn, an, c('sh')) + ln('ft' + s, an, toe, 'fs ft') +
        ln('ua' + s, sh, el, c('ua')) + ln('fa' + s, el, hd, c('fa'));
    };
    const torso = `<path data-k="tr" class="${c('tr')} tr${P.front ? ' wide' : ''}" d="M${r1(P.hip[0])} ${r1(P.hip[1])} Q${r1(P.ctl[0])} ${r1(P.ctl[1])} ${r1(P.sh[0])} ${r1(P.sh[1])}"/>`;
    const shl = P.front ? ln('sl', P.shA, P.shB, 'fs sl') + ln('hl', P.hpA, P.hpB, 'fs sl') : '';
    const glute = hl.has('gl') ? `<circle data-k="gl" class="glc" cx="${r1(P.hip[0])}" cy="${r1(P.hip[1])}" r="6.5"/>` : '';
    const head = `<circle data-k="hd" class="fh" cx="${r1(P.head[0])}" cy="${r1(P.head[1])}" r="${L.head}"/>`;
    const sx = Math.min(P.anA[0], P.anB[0], P.hA[0], P.hB[0], P.hip[0]), ex2 = Math.max(P.anA[0], P.anB[0], P.hA[0], P.hB[0], P.hip[0]);
    const shadow = `<ellipse data-k="sd" class="fsd" cx="${r1((sx + ex2) / 2)}" cy="${GROUND + 2}" rx="${r1(Math.max(26, (ex2 - sx) / 2 + 10))}" ry="4"/>`;
    const body = P.front
      ? `<g>${torso}${shl}${limbs('A')}${limbs('B')}${glute}${head}</g>`
      : `<g class="far">${limbs('B')}</g><g>${torso}${glute}${limbs('A')}${head}</g>`;
    return { shadow, body };
  }

  function svg(ex, opts) {
    opts = opts || {};
    const an = ex.an;
    const pose = opts.pose || (an ? an.k[an.th != null ? an.th : (an.s ? an.s[Math.min(1, an.s.length - 1)] : 0)] : null);
    if (!pose) return '';
    const { shadow, body } = frameParts(ex, pose);
    const mir = opts.mirror ? ' transform="translate(240 0) scale(-1 1)"' : '';
    return `<svg class="fig${opts.cls ? ' ' + opts.cls : ''}" viewBox="0 -12 240 190" aria-hidden="true">` +
      `<line class="fg" x1="6" y1="${GROUND + 1}" x2="234" y2="${GROUND + 1}"/>` +
      `<g class="fw"${mir}>${shadow}${propSVG(an.prop)}${body}</g></svg>`;
  }

  // 움직이는 그림: 엘리먼트를 한 번 만들고 좌표만 바꾼다
  function mount(host, ex, opts) {
    opts = opts || {};
    host.innerHTML = svg(ex, opts);
    const root = host.querySelector('svg');
    const refs = {};
    root.querySelectorAll('[data-k]').forEach(n => { refs[n.getAttribute('data-k')] = n; });
    const an = ex.an;
    let raf = 0, cyc = opts.cycle || 2, t0 = 0, mirror = !!opts.mirror;
    const setL = (k, a, b) => { const n = refs[k]; if (!n) return; n.setAttribute('x1', r1(a[0])); n.setAttribute('y1', r1(a[1])); n.setAttribute('x2', r1(b[0])); n.setAttribute('y2', r1(b[1])); };
    function draw(u) {
      const P = solve(poseAt(an, u));
      for (const s of ['A', 'B']) {
        setL('th' + s, s === 'A' ? P.hpA : P.hpB, P['kn' + s]);
        setL('sh' + s, P['kn' + s], P['an' + s]);
        setL('ft' + s, P['an' + s], P['toe' + s]);
        setL('ua' + s, s === 'A' ? P.shA : P.shB, P['el' + s]);
        setL('fa' + s, P['el' + s], P['h' + s]);
      }
      if (P.front) { setL('sl', P.shA, P.shB); setL('hl', P.hpA, P.hpB); }
      refs.tr && refs.tr.setAttribute('d', `M${r1(P.hip[0])} ${r1(P.hip[1])} Q${r1(P.ctl[0])} ${r1(P.ctl[1])} ${r1(P.sh[0])} ${r1(P.sh[1])}`);
      if (refs.gl) { refs.gl.setAttribute('cx', r1(P.hip[0])); refs.gl.setAttribute('cy', r1(P.hip[1])); }
      refs.hd.setAttribute('cx', r1(P.head[0])); refs.hd.setAttribute('cy', r1(P.head[1]));
      const lo = Math.max(P.anA[1], P.anB[1]);
      const air = Math.max(0, GROUND - 6 - lo);
      const sx = Math.min(P.anA[0], P.anB[0], P.hA[0], P.hB[0], P.hip[0]), ex2 = Math.max(P.anA[0], P.anB[0], P.hA[0], P.hB[0], P.hip[0]);
      if (refs.sd) { refs.sd.setAttribute('cx', r1((sx + ex2) / 2)); refs.sd.setAttribute('rx', r1(Math.max(22, (ex2 - sx) / 2 + 10 - air * 0.6))); refs.sd.style.opacity = Math.max(0.35, 1 - air / 30); }
    }
    function loop(ts) {
      if (!t0) t0 = ts;
      draw(((ts - t0) / 1000) / cyc);
      raf = requestAnimationFrame(loop);
    }
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    return {
      el: root,
      draw,
      play(c) { if (c) cyc = c; if (reduce) { draw(0.25); return; } if (!raf) { t0 = 0; raf = requestAnimationFrame(loop); } },
      stop() { cancelAnimationFrame(raf); raf = 0; },
      setMirror(m) { if (m === mirror) return; mirror = m; const g = root.querySelector('.fw'); if (m) g.setAttribute('transform', 'translate(240 0) scale(-1 1)'); else g.removeAttribute('transform'); },
      cycle() { return cyc; }
    };
  }

  // 한 번 반복(모든 키프레임 순환)에 몇 회가 들어가는지
  function repsPerCycle(ex) { return (ex.an && ex.an.r) || 1; }

  window.Fig = { svg, mount, solve, poseAt, repsPerCycle, GROUND };
})();
