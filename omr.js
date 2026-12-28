/* omr.js: อ่านกระดาษคำตอบ ZipGrade มาตรฐาน 20 / 50 / 100 ข้อ (V.2) จากภาพถ่าย
   ไม่พึ่งไลบรารีภายนอก  OMR.scan({data,width,height}) -> ผลการอ่าน */
(function (root) {
  // พิกัดวัดจากฟอร์มทางการ หน่วยเป็นพิกเซลของหน้ากระดาษที่สูง 992
  const T50 = [213.9, 244.9, 276.7, 308.5, 341, 372, 404.6, 436.5, 468.3, 499.3];
  const B50 = [563.7, 595.5, 626.7, 658.9, 691.1, 722, 754.4, 786.4, 818.4, 849.8];
  const Y20 = [319.5, 370.8, 422.1, 473.4, 525.8, 577.2, 629.7, 681.6, 732.8, 784.2];
  const T100 = [141.8, 166.9, 192, 217.7, 242.8, 267.8, 293, 318, 343.8, 368.8];
  const M100 = [409, 434.4, 459.5, 485.1, 509.9, 535, 560.3, 585.5, 611.1, 636.2];
  const B100 = [675.6, 701.2, 726.3, 752, 777.1, 802.1, 827.9, 853, 878.6, 903.7];
  const X50 = [[176.6, 204, 231.3, 258.3, 285.3], [350.5, 377.1, 404.1, 431.5, 458.8], [522, 549, 575.6, 603.4, 630.4]];
  const X20 = [[206.3, 245.1, 283.9, 323.2, 362.1], [485.8, 524.7, 563.4, 602.8, 641.7]];
  const X100 = [[169.4, 191.2, 213, 235.4, 257.9], [307.9, 330.2, 352, 374.3, 396.1], [445.7, 467.4, 489.9, 511.7, 534], [583.4, 605.2, 627, 649.4, 671.2]];
  const rows = blocks => blocks.flatMap(([X, Y]) => Y.map(y => X.map(x => [x, y])));
  const cells = (pat, x0, y0, w, h) => { const d = [], l = []; pat.forEach((r, j) => [...r].forEach((c, i) => (c === '1' ? d : l).push([x0 + (i + .5) * w, y0 + (j + .5) * h]))); return { d, l }; };
  const FORMS = {
    20: { n: 20, w: 797, h: 992, r: 15, side: 28,
      out: [[112.5, 109.5], [112.5, 526], [112.5, 863], [694.5, 109.5], [694.5, 526], [694.5, 863]],
      inner: [], code: cells(['10101', '11010'], 459, 852, 13.3, 13.3),
      q: rows([[X20[0], Y20], [X20[1], Y20]]), id: null,
      ver: [374.6, 432.2, 489.7, 547.4].map(x => [x, 828]), name: [150, 98, 662, 226] },
    50: { n: 50, w: 775, h: 992, r: 10.5, side: 20.5,
      out: [[79, 71], [79, 491.5], [79, 910.5], [693.5, 71], [693.5, 491.5], [693.5, 910.5]],
      inner: [[321, 185.5], [492, 187], [321, 533.5], [492, 533.5], [321, 877], [492, 877]], iside: 15.5,
      code: cells(['11', '10', '01', '10', '01'], 673, 685, 15.3, 14.6),
      q: rows([[X50[0], B50], [X50[1], T50], [X50[1], B50], [X50[2], T50], [X50[2], B50]]),
      id: { x: X50[0], y: T50, digits: '1234567890' },
      ver: [211.8, 251.5, 291.2, 331, 370.8].map(y => [96.4, y]), name: [161, 66, 646, 146] },
    100: { n: 100, w: 762, h: 992, r: 8.5, side: 22,
      out: [[58.5, 58.5], [58.5, 495.5], [58.5, 930.5], [704.5, 58.5], [704.5, 495.5], [704.5, 930.5]],
      inner: [[420.5, 121.5], [558.5, 121.5], [282.5, 389.5], [420.5, 389.5], [558.5, 389.5], [283.5, 656.5], [420.5, 656.5], [558.5, 656.5], [283.5, 923.5], [420.5, 925.5], [557, 930.5]], iside: 14,
      code: cells(['10', '01', '10', '01', '11'], 46, 662, 18, 17.4),
      q: rows([[X100[0], M100], [X100[0], B100], [X100[1], M100], [X100[1], B100], [X100[2], T100], [X100[2], M100], [X100[2], B100], [X100[3], T100], [X100[3], M100], [X100[3], B100]]),
      id: { x: [168.3, 189, 209.5, 230.8, 250.8, 271.3, 292, 312.6, 333.1], y: [150.9, 173.8, 196.7, 220.4, 243.3, 267.2, 290.7, 313.4, 337.4, 360.8], digits: '0123456789' },
      ver: [149.8, 173.3, 196.5, 219.8, 243.3].map(y => [379.7, y]), name: [153, 46, 680, 95] }
  };

  // แบบครึ่งหน้า 20 ข้อ 4 ตัวเลือก วัดจากกระดาษจริง A1 (6023) ที่ออกแบบใน ZipGrade
  const YK = y => 80 + (y - 80) * .943, YH = Array.from({ length: 10 }, (_, i) => YK(521.5 + 81.9 * i));
  const BARS = [[840.5, 11], [861, 12], [882.5, 11], [909, 23], [949, 12], [970.5, 11], [997, 23], [1037, 12], [1064.5, 23], [1091, 12], [1131, 23], [1170, 12], [1190.5, 11]].map(b => [YK(b[0]), b[1] * .943]);
  FORMS[21] = { n: 20, half: true, w: 1000, h: 1330, r: 21.5, side: 38, bars: BARS,
    out: [[80, 80], [80, YK(700)], [80, YK(1320)], [920, 80], [920, YK(700)], [920, YK(1320)]], inner: [],
    code: { d: BARS.map(b => [78, b[0]]), l: [815, 931, 1020, 1108, 1152, 1215].map(y => [78, YK(y)]).concat([860, 960, 1060, 1160].map(y => [920, YK(y)])) },
    q: rows([[[230, 287, 344, 401], YH], [[527, 584, 641, 698], YH]]),
    id: { x: [785, 842], y: YH, digits: '0123456789', no: true }, ver: [620, 690, 760, 830].map(x => [x, YK(262)]), name: [130, 55, 690, 440] };

  /* ---------- ภาพพื้นฐาน ---------- */
  function toGray(img) {
    const { data: d, width: w, height: h } = img, g = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    return { g, w, h };
  }
  function shrink(im, max) {
    const L = Math.max(im.w, im.h); if (L <= max) return { ...im, s: 1 };
    const s = max / L, w = Math.round(im.w * s), h = Math.round(im.h * s), g = new Uint8Array(w * h);
    const xs = Array.from({ length: w + 1 }, (_, i) => Math.min(im.w, Math.round(i * im.w / w)));
    for (let y = 0; y < h; y++) {
      const y0 = Math.round(y * im.h / h), y1 = Math.max(y0 + 1, Math.min(im.h, Math.round((y + 1) * im.h / h)));
      for (let x = 0; x < w; x++) {
        const x0 = xs[x], x1 = Math.max(x0 + 1, xs[x + 1]); let t = 0;
        for (let v = y0; v < y1; v++) for (let u = x0, o = v * im.w; u < x1; u++) t += im.g[o + u];
        g[y * w + x] = t / ((y1 - y0) * (x1 - x0));
      }
    }
    return { g, w, h, s: w / im.w };
  }
  function adaptive(im, k) {
    const { g, w, h } = im, W = w + 1, S = new Float64Array(W * (h + 1)), b = new Uint8Array(w * h), R = Math.round(Math.max(w, h) / 18);
    for (let y = 0; y < h; y++) { let t = 0; for (let x = 0; x < w; x++) { t += g[y * w + x]; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + t; } }
    for (let y = 0; y < h; y++) {
      const a = Math.max(0, y - R), c = Math.min(h, y + R + 1);
      for (let x = 0; x < w; x++) {
        const l = Math.max(0, x - R), r = Math.min(w, x + R + 1), m = (S[c * W + r] - S[a * W + r] - S[c * W + l] + S[a * W + l]) / ((c - a) * (r - l));
        b[y * w + x] = g[y * w + x] < m * k ? 1 : 0;
      }
    }
    return b;
  }
  /* หาก้อนสีดำทึบทรงสี่เหลี่ยม */
  function blobs(b, w, h) {
    const seen = new Uint8Array(w * h), st = new Int32Array(w * h), out = [], L = Math.max(w, h), lo = Math.max(25, (L * .006) ** 2), hi = (L * .065) ** 2;
    for (let i = 0; i < b.length; i++) {
      if (!b[i] || seen[i]) continue;
      let n = 0, p = 0, sx = 0, sy = 0, sxx = 0, syy = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; st[p++] = i; seen[i] = 1;
      while (p) {
        const q = st[--p], x = q % w, y = (q - x) / w; n++; sx += x; sy += y; sxx += x * x; syy += y * y;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && b[q - 1] && !seen[q - 1]) { seen[q - 1] = 1; st[p++] = q - 1; }
        if (x < w - 1 && b[q + 1] && !seen[q + 1]) { seen[q + 1] = 1; st[p++] = q + 1; }
        if (y > 0 && b[q - w] && !seen[q - w]) { seen[q - w] = 1; st[p++] = q - w; }
        if (y < h - 1 && b[q + w] && !seen[q + w]) { seen[q + w] = 1; st[p++] = q + w; }
      }
      if (n < lo || n > hi) continue;
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (bw > bh * 2.3 || bh > bw * 2.3) continue;
      const cx = sx / n, cy = sy / n, tr = (sxx / n - cx * cx + syy / n - cy * cy) / n;
      if (tr > .205) continue;
      out.push({ x: cx, y: cy, s: Math.sqrt(n) });
    }
    return out;
  }
  /* homography แบบกำลังสองน้อยสุด: src -> dst */
  function homography(src, dst) {
    const nm = P => { let x = 0, y = 0; P.forEach(p => { x += p[0]; y += p[1]; }); x /= P.length; y /= P.length; let d = 0; P.forEach(p => d += Math.hypot(p[0] - x, p[1] - y)); return [x, y, P.length / d]; };
    const [ax, ay, as] = nm(src), [bx, by, bs] = nm(dst), A = Array.from({ length: 8 }, () => new Float64Array(9));
    src.forEach((p, i) => {
      const x = (p[0] - ax) * as, y = (p[1] - ay) * as, u = (dst[i][0] - bx) * bs, v = (dst[i][1] - by) * bs;
      for (const [r, t] of [[[x, y, 1, 0, 0, 0, -u * x, -u * y], u], [[0, 0, 0, x, y, 1, -v * x, -v * y], v]])
        for (let a = 0; a < 8; a++) { for (let c = 0; c < 8; c++) A[a][c] += r[a] * r[c]; A[a][8] += r[a] * t; }
    });
    for (let i = 0; i < 8; i++) {
      let m = i; for (let j = i + 1; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j;
      if (Math.abs(A[m][i]) < 1e-12) return null; [A[i], A[m]] = [A[m], A[i]];
      for (let j = 0; j < 8; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let c = i; c < 9; c++) A[j][c] -= f * A[i][c]; }
    }
    const h = A.map((r, i) => r[8] / r[i]);
    return (X, Y) => { const x = (X - ax) * as, y = (Y - ay) * as, w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w / bs + bx, (h[3] * x + h[4] * y + h[5]) / w / bs + by]; };
  }

  /* ---------- หาตำแหน่งกระดาษ ---------- */
  function locate(im) {
    const L = Math.max(im.w, im.h); let best = null;
    for (const k of [.7, .55, .83]) {
      const b = adaptive(im, k), C = blobs(b, im.w, im.h), n = C.length; if (n < 6 || n > 900) continue;
      const tri = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const a = C[i], c = C[j], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
        if (d < L * .22 || a.s > c.s * 1.9 || c.s > a.s * 1.9 || a.s + c.s < d * .035 || a.s + c.s > d * .12) continue;
        for (const m of C) {
          const t = ((m.x - a.x) * dx + (m.y - a.y) * dy) / d / d; if (t < .4 || t > .66) continue;
          const e = Math.abs((m.x - a.x) * dy - (m.y - a.y) * dx) / d; if (e > d * .025) continue;
          if (m.s * 2 < (a.s + c.s) * .7 || m.s * 2 > (a.s + c.s) * 1.4) continue;
          tri.push({ a, m, c, dx, dy, d, e: e / d, t });
        }
      }
      tri.sort((p, q) => q.d - p.d); const top = tri.slice(0, 500), pairs = [];
      for (const l of top) for (const r of top) {
        if (l === r || l.a === r.a || l.c === r.c) continue;
        const q = l.d / r.d; if (q < .62 || q > 1.6 || Math.abs(l.t - r.t) > .06) continue;
        const wx = (r.a.x - l.a.x + r.c.x - l.c.x) / 2, wy = (r.a.y - l.a.y + r.c.y - l.c.y) / 2, W = Math.hypot(wx, wy), D = (l.d + r.d) / 2;
        const ux = (l.dx + r.dx) / 2, uy = (l.dy + r.dy) / 2, ratio = D / W; if (ratio < .95 || ratio > 1.9) continue;
        if (wx * uy - wy * ux < .82 * W * D) continue;                // ตั้งฉากโดยประมาณ และไม่กลับกระจก
        if ((l.dx * r.dx + l.dy * r.dy) < .93 * l.d * r.d) continue;
        pairs.push({ l, r, c: l.e + r.e + Math.abs(Math.log(ratio / 1.34)) * .5 + Math.abs(Math.log(q)) * .1 - D / L * .3 });
      }
      pairs.sort((p, q) => p.c - q.c);
      for (const { l, r } of pairs.slice(0, 1500)) for (const key of [50, 100, 20, 21]) {
        const F = FORMS[key], t0 = (F.out[1][1] - F.out[0][1]) / (F.out[2][1] - F.out[0][1]); if (Math.abs((l.t + r.t) / 2 - t0) > .055) continue;
        const D = (l.d + r.d) / 2, dst = [l.a, l.m, l.c, r.a, r.m, r.c].map(p => [p.x, p.y]), H = homography(F.out, dst); if (!H) continue;
        let err = 0; F.out.forEach((p, i) => { const q = H(p[0], p[1]); err += (q[0] - dst[i][0]) ** 2 + (q[1] - dst[i][1]) ** 2; }); err = Math.sqrt(err / 6) / D; if (err > .02) continue;
        const at = p => { const q = H(p[0], p[1]), x = Math.round(q[0]), y = Math.round(q[1]); if (x < 1 || y < 1 || x > im.w - 2 || y > im.h - 2) return .5; let t = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) t += b[(y + v) * im.w + x + u]; return t / 9; };
        let ok = 0, tot = 0; F.inner.forEach(p => { ok += at(p); tot++; }); F.code.d.forEach(p => { ok += at(p); tot++; }); F.code.l.forEach(p => { ok += 1 - at(p); tot++; });
        const v = ok / tot - err * 6; if (!best || v > best.v) best = { v, form: key, C, dst, H };
      }
      if (best && best.v > .85) break;
    }
    return best && best.v > .72 ? best : null;
  }

  /* ---------- อ่านวงกลม ---------- */
  const DISC = []; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 17) DISC.push([x / 4.12 * .66, y / 4.12 * .66]);
  const RING = Array.from({ length: 20 }, (_, i) => [Math.cos(i * Math.PI / 10) * 1.27, Math.sin(i * Math.PI / 10) * 1.27]);
  const med = a => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
  function scan(img, opt = {}) {
    const full = toGray(img), im = shrink(full, 1400), loc = locate(im);
    if (!loc) return { ok: false, why: 'nosheet' };
    const F = FORMS[loc.form], s = im.s, ctl = [];
    // จุดควบคุมด้านในช่วยแก้กระดาษที่โค้งหรือไม่เรียบ
    const add = (p, q) => { const e = loc.H(p[0], p[1]); ctl.push([p[0], p[1], q[0] - e[0], q[1] - e[1]]); };
    F.out.forEach((p, i) => add(p, loc.dst[i]));
    const px = Math.hypot(loc.dst[2][0] - loc.dst[0][0], loc.dst[2][1] - loc.dst[0][1]) / (F.out[2][1] - F.out[0][1]);
    F.inner.forEach(p => { const e = loc.H(p[0], p[1]); let m = null, d = F.iside * .7 * px; for (const c of loc.C) { const t = Math.hypot(c.x - e[0], c.y - e[1]); if (t < d && c.s > F.iside * px * .7 && c.s < F.iside * px * 1.35) { d = t; m = c; } } if (m) add(p, [m.x, m.y]); });
    const map = (x, y) => { const e = loc.H(x, y); let a = 0, b = 0, w = 0; for (const c of ctl) { const k = 1 / ((x - c[0]) ** 2 + (y - c[1]) ** 2 + 60); a += c[2] * k; b += c[3] * k; w += k; } return [(e[0] + a / w + .5) / s - .5, (e[1] + b / w + .5) / s - .5]; };
    const { g, w, h } = full;
    const px1 = (x, y) => { x = x < 0 ? 0 : x > w - 1.01 ? w - 1.01 : x; y = y < 0 ? 0 : y > h - 1.01 ? h - 1.01 : y; const i = x | 0, j = y | 0, u = x - i, v = y - j, o = j * w + i; return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + w] * (1 - u) + g[o + w + 1] * u) * v; };
    const probe = p => {
      const c = map(p[0], p[1]), a = map(p[0] + F.r, p[1]), b = map(p[0], p[1] + F.r), ax = a[0] - c[0], ay = a[1] - c[1], bx = b[0] - c[0], by = b[1] - c[1];
      const S = q => px1(c[0] + q[0] * ax + q[1] * bx, c[1] + q[0] * ay + q[1] * by);
      let t = 0; for (const q of DISC) t += S(q); const r = RING.map(S).sort((x, y) => x - y); return [t / DISC.length, r[15]];
    };
    const group = P => { const v = P.map(probe), W = Math.max(...v.map(z => z[1]), 20); return v.map(z => 1 - z[0] / Math.max(z[1], W * .8)); };
    const Q = F.q.map(group), idc = F.id ? F.id.x.map(x => group(F.id.y.map(y => [x, y]))) : [], V = group(F.ver);
    // เลขประจำตัวอาจพิมพ์ฝนมาให้แล้ว (ดำสนิท) จึงคิดเกณฑ์แยกจากคำตอบที่ฝนด้วยดินสอ
    const base = Math.max(0, med([...Q, ...idc].flat()));
    const level = g => { const tops = g.map(r => Math.max(...r)).sort((a, b) => b - a), strong = tops.length ? tops[Math.floor(Math.min(tops.length - 1, Math.max(2, tops.filter(t => t > base + .1).length * .3)))] : base; return { strong, thr: Math.max(base + .09, base + (strong - base) * .38) }; };
    const lq = level(Q), li = level(idc), { strong, thr } = lq;
    const read = (r, L = lq) => { // mask ของตัวเลือกที่ฝน + ความไม่แน่ใจ
      const o = r.map((v, i) => [v - base, i]).sort((a, b) => b[0] - a[0]), t = L.thr - base; let m = 0, u = 0;
      if (o[0][0] <= t) { if (o[0][0] > t * .62 && o[0][0] > o[1][0] * 2.2) u = 1; return [0, u]; }
      for (const [v, i] of o) if (v > t && v > o[0][0] * .7) m |= 1 << i;
      if (o[1][0] > t * .8 && !(m & (m - 1))) u = 1; if (o[0][0] < Math.max(t * 1.25, (L.strong - base) * .68)) u = 1; return [m, u];
    };
    const R = Q.map(r => read(r)), one = (r, L) => { const [m] = read(r, L); return m && !(m & (m - 1)) ? Math.log2(m) : m ? -2 : -1; };
    let id = '', idBad = false; if (F.id) { const c = idc.map(r => one(r, li)); id = c.map(v => v >= 0 ? F.id.digits[v] : v === -2 ? '?' : ' ').join('').trim().replace(/ /g, '?'); idBad = id.includes('?'); }
    const view = loc.H && ((W) => rectify(img, map, F, W));
    return { ok: true, form: loc.form, score: loc.v, ans: R.map(r => r[0]), unsure: R.map(r => r[1]), id, idBad, ver: Math.max(0, one(V)), verBad: one(V) < 0, view, dbg: { base, strong, thr, Q } };
  }
  /* ภาพกระดาษที่ดึงให้ตรงแล้ว */
  function rectify(img, map, F, W) {
    // เก็บส่วนหัวเหนือฟอร์มไว้ด้วย เพราะบางครั้งนักเรียนเขียนชื่อไว้ตรงนั้น
    const inside = y => { const p = map(F.w / 2, y); return p[0] > 0 && p[1] > 0 && p[0] < img.width && p[1] < img.height; };
    let T = 0; while (T < .3 && inside(-(T + .02) * F.h)) T += .02;
    const k = W / F.w, oy = Math.round(T * F.h * k), H = Math.round(F.h * k) + oy, out = new Uint8ClampedArray(W * H * 4), { data: d, width: w, height: h } = img, st = 16;
    const gx = Math.ceil(W / st) + 1, gy = Math.ceil(H / st) + 1, G = []; for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) G.push(map(i * st / k, (j * st - oy) / k));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (x / st) | 0, j = (y / st) | 0, u = x / st - i, v = y / st - j, a = G[j * gx + i], b = G[j * gx + i + 1], c = G[(j + 1) * gx + i], e = G[(j + 1) * gx + i + 1], o = (y * W + x) * 4;
      const X = Math.round((a[0] * (1 - u) + b[0] * u) * (1 - v) + (c[0] * (1 - u) + e[0] * u) * v), Y = Math.round((a[1] * (1 - u) + b[1] * u) * (1 - v) + (c[1] * (1 - u) + e[1] * u) * v);
      if (X < 0 || Y < 0 || X >= w || Y >= h) { out[o] = out[o + 1] = out[o + 2] = 235; } else { const p = (Y * w + X) * 4; out[o] = d[p]; out[o + 1] = d[p + 1]; out[o + 2] = d[p + 2]; }
      out[o + 3] = 255;
    }
    return { data: out, width: W, height: H, oy, k };
  }
  root.OMR = { FORMS, scan };
})(typeof window === 'undefined' ? module.exports : window);
