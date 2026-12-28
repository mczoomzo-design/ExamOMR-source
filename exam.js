/* exam.js: ออกข้อสอบ สลับชุด แยกข้อความที่วางมา และวาดหน้าพิมพ์ */
(function (root) {
  const LAB = { abc: 'ABCDE', th: 'กขคงจ', num: '12345' }, E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ h >>> 16) >>> 0; };
  const KEEP = /(ถูก|ผิด)(ทั้งหมด|ทุกข้อ)|ไม่มีข้อ(ใด)?ถูก|ข้อ\s*[กขคงจA-E](?![ก-ฮะ-์])|all of the above|none of the above/i;

  /* ลำดับข้อและลำดับตัวเลือกของชุด v คำนวณจาก seed เดิมเสมอ พิมพ์ซ้ำจึงได้เหมือนเดิม */
  function perm(q, v) {
    const it = q.ex.items, o = it.map((_, i) => i), n = q.nc, key = i => hash(q.ex.seed + '|' + v + '|' + it[i].id);
    if (v && q.ex.shQ) o.sort((a, b) => key(a) - key(b) || a - b);
    const c = o.map(i => { const p = Array.from({ length: n }, (_, j) => j); if (v && q.ex.shC && !it[i].fix) p.sort((a, b) => hash(q.ex.seed + '|' + v + '|' + it[i].id + '|' + a) - hash(q.ex.seed + '|' + v + '|' + it[i].id + '|' + b) || a - b); return p; });
    return { o, c };
  }
  const toShown = (m, c) => c.reduce((s, k, j) => s | (m >> k & 1) << j, 0), toOrig = (m, c) => c.reduce((s, k, j) => s | (m >> j & 1) << k, 0);
  function buildKeys(q) { return Array.from({ length: q.ex.ver }, (_, v) => { const p = perm(q, v); return p.o.map((i, k) => toShown(q.ex.items[i].a || 0, p.c[k])); }); }
  /* แปลงคำตอบของชุดใดก็ได้กลับมาเป็นลำดับข้อต้นฉบับ */
  function normal(q, r) { const p = perm(q, r.ver < q.ex.ver ? r.ver : 0), a = []; p.o.forEach((i, k) => { a[i] = toOrig((r.ans[k] || 0) & ((1 << q.nc) - 1), p.c[k]); }); return a; }

  /* ---------- แยกข้อสอบจากข้อความ ---------- */
  function parse(text) {
    const S = ['กขคงจ', 'ABCDE', 'abcde'], out = []; let cur = null, num = 0, set = null, warn = [];
    const dig = s => +s.replace(/[๐-๙]/g, d => d.charCodeAt(0) - 3664);
    const findChoice = (l, from, k) => { // หา "ค." ตัวถัดไปตามลำดับ ไม่หลงกับ ค.ศ. หรือ จ.เลย
      for (const T of set ? [set] : S) { const re = new RegExp('(^|\\s)(\\*?)\\s*\\(?' + T[k] + '\\s*[.)](?![ก-ฮ]\\.)' + (k === 4 ? '(?:\\s+|$)' : '\\s*'), 'g'); re.lastIndex = from; const m = re.exec(l); if (m) return { at: m.index, end: re.lastIndex, star: !!m[2], T }; } return null; };
    for (const raw of text.replace(/\r/g, '').replace(/[\u200b\ufeff]/g, '').split('\n')) {
      const l = raw.replace(/\t/g, '  ').replace(/\u00a0/g, ' ').trimEnd(); if (!l.trim()) continue;
      const q = l.match(/^\s*(?:ข้อ(?:ที่)?\s*)?([0-9๐-๙]{1,3})\s*[.)]\s*(.*)$/);
      if (q && (!cur || (cur.ch.length >= 2 && dig(q[1]) === num + 1))) { num = dig(q[1]); cur = { t: '', ch: [], a: 0 }; set = null; out.push(cur); rest(q[2]); continue; }
      if (!cur) continue;
      const an = l.match(/^\s*(?:เฉลย|คำตอบ|ตอบ|answer|ans)\s*[:：.]?\s*(?:ข้อ\s*)?([กขคงจA-Ea-e])(?![ก-ฮะ-์\w])/i);
      if (an && cur.ch.length >= 2) { const T = S.find(t => t.includes(an[1])); cur.a = 1 << T.indexOf(an[1]); continue; }
      rest(l);
    }
    function rest(l) {
      let i = 0, first = true;
      while (i <= l.length) {
        const m = cur.ch.length < 5 ? findChoice(l, i, cur.ch.length) : null;
        const ok = m && (cur.ch.length || first && !l.slice(i, m.at).trim() || findNext(l, m));
        const part = l.slice(i, ok ? m.at : l.length).trim();
        if (part) { if (cur.ch.length) cur.ch[cur.ch.length - 1] += (cur.ch[cur.ch.length - 1] ? ' ' : '') + part; else cur.t += (cur.t ? '\n' : '') + part; }
        if (!ok) break; set = m.T; if (m.star) cur.a |= 1 << cur.ch.length; cur.ch.push(''); i = m.end; first = false;
      }
    }
    function findNext(l, m) { const s = set; set = m.T; const r = findChoice(l, m.end, 1); set = s; return r; } // ตัวเลือกแรกที่อยู่กลางบรรทัดต้องมีตัวที่สองตามมา
    out.forEach((c, i) => { c.ch = c.ch.map((x, j) => { if (/\*\s*$/.test(x)) { c.a |= 1 << j; x = x.replace(/\s*\*\s*$/, ''); } return x.trim(); }); if (c.ch.length < 2) warn.push(`ข้อ ${i + 1} หาตัวเลือกไม่เจอ`); else if (!c.a) warn.push(`ข้อ ${i + 1} ยังไม่มีเฉลย`); c.fix = c.ch.some(x => KEEP.test(x)); const m = c.t.match(/\s*\(\s*(\d*\.?\d+)\s*คะแนน\s*\)\s*$/); if (m && +m[1] <= 100) { c.p = Math.round(+m[1] * 100) / 100; c.t = c.t.slice(0, m.index); } });
    return { items: out, warn };
  }

  /* ---------- กระดาษคำตอบ: ตำแหน่งวงกลมและสี่เหลี่ยมเดียวกับฟอร์ม ZipGrade ---------- */
  function sheet(q, F, o = {}) {
    if (F.half) return half(q, F, o);
    const f = F.n, k = '#111', T = (x, y, s, z = 14, a = 'middle', b = 400) => `<text x="${x}" y="${y}" font-size="${z}" text-anchor="${a}" font-weight="${b}">${E(s)}</text>`, R = (x, y, w, h, sw = 1.2, c = k, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
    const sq = (p, a) => `<rect x="${p[0] - a / 2}" y="${p[1] - a / 2}" width="${a}" height="${a}" fill="#000"/>`, cw = f === 100 ? [18, 17.4] : f === 50 ? [15.3, 14.6] : [13.3, 13.3];
    const cir = (x, y, on) => `<circle cx="${x}" cy="${y}" r="${F.r - .4}" fill="${on ? '#000' : 'none'}" stroke="${on ? '#000' : '#a2a2a2'}" stroke-width="1.3"/>`;
    const st = o.student, no = st && st[2] || '', sid = st ? String(st[0] || no) : '', nm = st ? st[1] : '', cls = st && st[3] || o.cls || '', L = [...LAB[q.lab]], n = q.n || f, V = o.ver ?? F.ver.length;
    let s = F.out.map(p => sq(p, F.side)).join('') + F.inner.map(p => sq(p, F.iside)).join('') + F.code.d.map(p => `<rect x="${p[0] - cw[0] / 2 - .15}" y="${p[1] - cw[1] / 2 - .15}" width="${cw[0] + .3}" height="${cw[1] + .3}" fill="#000"/>`).join('');
    const mid = F.w / 2, ty = { 20: 72, 50: 46, 100: 34 }[f], tt = [o.school, q.name].filter(Boolean).join('  '), tz = Math.min(f === 20 ? 21 : 17, (F.w - 150) / Math.max(1, tt.length) * 1.95);
    s += T(mid, ty, tt, tz, 'middle', 700);
    if (f === 50) { s += R(161, 70, 485, 73, 2, k, 12) + `<path d="M161 106.5h485M310 106.5V143M420 106.5V143" stroke="${k}" stroke-width="1.2"/>` + T(171, 94, 'ชื่อ-สกุล', 14, 'start', 700) + T(235, 95, nm, 17, 'start') + T(171, 130, 'ชั้น', 14, 'start', 700) + T(200, 131, cls, 15, 'start') + T(320, 130, 'เลขที่', 14, 'start', 700) + T(364, 131, no, 17, 'start') + T(430, 130, 'วิชา', 14, 'start', 700) + T(462, 131, (o.subj || '').slice(0, 24), 14, 'start'); }
    if (f === 100) { s += [[155, 203, 'ชื่อ-สกุล', nm], [362, 157, 'ชั้น / เลขที่', cls + (no ? '  เลขที่ ' + no : '')], [523, 155, 'วิชา', (o.subj || '').slice(0, 22)]].map(b => R(b[0], 62, b[1], 30) + T(b[0], 57, b[2], 12, 'start', 700) + T(b[0] + 6, 82, b[3], 14, 'start')).join(''); }
    if (f === 20) { s += R(152, 101, 508, 122, 3, k, 22) + `<path d="M152 162h508M420 162v61" stroke="${k}" stroke-width="1.6"/>` + T(166, 140, 'ชื่อ-สกุล', 21, 'start', 700) + T(258, 141, nm, 24, 'start') + T(166, 201, 'ชั้น', 21, 'start', 700) + T(208, 202, cls, 22, 'start') + T(434, 201, 'เลขที่', 21, 'start', 700) + T(496, 202, no, 24, 'start'); }
    F.q.slice(0, n).forEach((r, i) => { const top = i % 10 === 0; if (top) s += r.slice(0, q.nc).map((p, j) => T(p[0], p[1] - (f === 20 ? 28 : f === 50 ? 19 : 13), L[j], f === 20 ? 28 : f === 50 ? 17 : 13, 'middle', 600)).join(''); s += T(r[0][0] - F.r - (f === 20 ? 14 : 6), r[0][1] + (f === 20 ? 9 : f === 50 ? 6 : 4.6), i + 1, f === 20 ? 26 : f === 50 ? 17 : 13, 'end', f === 20 ? 700 : 400) + r.slice(0, q.nc).map(p => cir(p[0], p[1])).join(''); });
    if (F.id) { const X = F.id.x, Y = F.id.y, g = f === 50 ? 13.5 : 10.4, x0 = X[0] - g, x1 = X[X.length - 1] + g, y0 = f === 50 ? 163 : 113, y1 = f === 50 ? 195 : 139; s += T(x0, y0 - 6, 'เลขประจำตัวนักเรียน', f === 50 ? 13 : 12, 'start', 700) + R(x0, y0, x1 - x0, Y[9] + F.r + 4 - y0, 1, '#b5b5b5') + X.slice(1).map((x, i) => `<path d="M${(x + X[i]) / 2} ${y0}V${y1}" stroke="#b5b5b5"/>`).join('') + `<path d="M${x0} ${y1}H${x1}" stroke="#b5b5b5"/>`; const fit = /^\d+$/.test(sid) && sid.length <= X.length; Y.forEach((y, d) => { const D = F.id.digits[d]; s += T(x0 - 6, y + 5, D, f === 50 ? 16 : 13, 'end') + X.map((x, j) => cir(x, y, fit && sid[j] === D)).join(''); }); if (fit) s += [...sid].map((d, j) => T(X[j], y1 - 8, d, f === 50 ? 19 : 15, 'middle', 700)).join(''); }
    if (V > 1) { const P = F.ver.slice(0, V); if (f === 20) s += T(P[0][0] - 48, P[0][1] + 6, 'ชุด', 17, 'end', 700) + P.map((p, i) => T(p[0] - 20, p[1] + 7, 'ABCDE'[i], 19, 'end') + cir(p[0], p[1])).join(''); if (f === 50) s += R(75, 160, 43, P[V - 1][1] - 143, 1, '#b5b5b5') + T(96.4, 176, 'ชุดที่', 13, 'middle', 700) + P.map((p, i) => T(p[0], p[1] - 14, 'ABCDE'[i], 13) + cir(p[0], p[1])).join(''); if (f === 100) s += T(379.7, 107, 'ชุด', 12, 'middle', 700) + R(368, 113, 23, P[V - 1][1] - 99, 1, '#b5b5b5') + P.map((p, i) => T(p[0] - 17, p[1] + 5, 'ABCDE'[i], 13, 'end') + cir(p[0], p[1])).join(''); }
    const fy = { 20: 902, 50: 946, 100: 958 }[f], fz = f === 20 ? 15 : 11.5; s += T(mid, fy, 'ฝนให้เต็มวงด้วยดินสอ 2B หรือปากกาดำ ลบให้สะอาด ห้ามขีดเขียนทับสี่เหลี่ยมดำ', fz) + `<text x="${mid}" y="${fy + fz * 1.45}" font-size="${fz * .72}" text-anchor="middle" fill="#555">Bubble layout adapted from ZipGrade answer sheets (zipgrade.com), CC BY-SA 3.0. This sheet: CC BY-SA 3.0. Not affiliated with ZipGrade.</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${F.w} ${F.h}" font-family="Sarabun,sans-serif" fill="#111">${s}</svg>`;
  }
  const doc = (title, css, body) => `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>${E(title)}</title><link rel="stylesheet" href="fonts.css"><style>*{box-sizing:border-box}html,body{margin:0;background:#fff;color:#000;font-family:Sarabun,"Noto Sans Thai",sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}${css}</style></head><body>${body}</body></html>`;
  /* แบบครึ่งหน้า: เลขอยู่ในวงกลม มีช่องเลขที่ 2 หลัก */
  function half(q, F, o = {}) {
    const st = o.student, no = st && st[2] || '', L = [...LAB[q.lab]], V = o.ver ?? 1, T = (x, y, s, z, a = 'middle', b = 400, c = '#111') => `<text x="${x}" y="${y}" font-size="${z}" text-anchor="${a}" font-weight="${b}" fill="${c}">${E(s)}</text>`;
    const cir = (p, t, on) => `<circle cx="${p[0]}" cy="${p[1]}" r="${F.r - .8}" fill="${on ? '#000' : 'none'}" stroke="${on ? '#000' : '#555'}" stroke-width="2"/>` + (on ? '' : T(p[0], p[1] + 7.5, t, 21, 'middle', 400, '#8a8a8a'));
    const box = (y, w, l, v) => T(132, y - 10, l, 30, 'start', 700) + `<rect x="132" y="${y}" width="${w}" height="78" fill="none" stroke="#111" stroke-width="3"/>` + T(146, y + 51, v, 33, 'start');
    const pad = no ? String(no).padStart(2, '0') : '', fit = pad.length === 2;
    let s = F.out.map(p => `<rect x="${p[0] - 19}" y="${p[1] - 19}" width="38" height="38" fill="#000"/>`).join('') + F.bars.map(b => `<rect x="60" y="${b[0] - b[1] / 2}" width="37" height="${b[1]}" fill="#000"/>`).join('');
    s += box(68, 720, 'ชื่อ-สกุล', st ? st[1] : '') + box(204, 400, 'ชั้น / ห้อง', st && st[3] || o.cls || '') + box(340, 400, 'เลขที่', no);
    F.q.slice(0, q.n || 20).forEach((r, i) => { s += T(r[0][0] - 36, r[0][1] + 11, i + 1, 31, 'end', 700) + r.slice(0, q.nc).map((p, j) => cir(p, L[j])).join(''); });
    s += T(813, F.id.y[0] - 38, 'เลขที่', 27, 'middle', 700) + `<rect x="755" y="${F.id.y[0] - 29}" width="117" height="${F.id.y[9] - F.id.y[0] + 58}" rx="8" fill="none" stroke="#999" stroke-width="1.5"/>` + F.id.x.map((x, j) => F.id.y.map((y, d) => cir([x, y], F.id.digits[d], fit && pad[j] === String(d))).join('')).join('');
    if (V > 1) s += T(F.ver[0][0] - 24, F.ver[0][1] - 40, 'ชุดข้อสอบ', 27, 'start', 700) + F.ver.slice(0, V).map((p, i) => cir(p, 'ABCD'[i])).join('');
    s += T(500, 1318, 'ฝนให้เต็มวงด้วยดินสอ 2B หรือปากกาดำ ห้ามขีดเขียนทับสี่เหลี่ยมดำ', 24);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 24 920 1302" font-family="Sarabun,sans-serif">${s}</svg>`;
  }
  const written = q => (q.wr || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/\s*\(\s*(\d*\.?\d+)\s*คะแนน\s*\)\s*$/); return { t: (m ? l.slice(0, m.index) : l).replace(/^\d{1,2}\s*[.)]\s*/, ''), p: m ? Math.round(+m[1] * 100) / 100 : 1 }; });
  function halfDoc(q, F, list, o) {
    const W = written(q), n = q.n || 20, sub = [q.subj && 'รายวิชา ' + q.subj, q.time && 'เวลา ' + q.time].filter(Boolean).join('  ');
    const hd = st => `<header>${o.logo ? `<img src="${E(o.logo)}" alt="">` : ''}<div><b>กระดาษคำตอบ ${E(q.name)}</b><p>${E([o.school, sub].filter(Boolean).join('  '))}</p>${W.length ? `<p class="nm">ชื่อ-นามสกุล <i style="flex:1">${E(st ? st[1] : '')}</i> ชั้น <i style="width:30mm">${E(st && st[3] || o.cls || '')}</i> เลขที่ <i style="width:16mm">${E(st ? st[2] : '')}</i></p>` : ''}</div></header>`;
    const sv = st => half(q, F, { ...o, student: st }), css = `@page{size:A4 landscape;margin:0}body{font-size:13pt;line-height:1.4}.p{width:297mm;height:199mm;overflow:hidden;break-after:page;display:flex}.p:last-child{break-after:auto}header{display:flex;gap:5mm;align-items:center;border-bottom:.5mm solid #000;padding-bottom:2mm}header>div{flex:1;text-align:center}header img{height:19mm;max-width:24mm;object-fit:contain}header p{margin:0}.nm{display:flex;gap:2mm;align-items:end;margin-top:1mm}.nm i{font-style:normal;border-bottom:.3mm dotted #000;min-height:1.3em}.one{flex-direction:column;padding:9mm 13mm 0}.cols{flex:1;min-height:0;display:flex;gap:8mm;padding-top:2.5mm}.l{width:106mm}.l svg{display:block;height:145mm;margin:1mm auto 0}.r{flex:1;display:flex;flex-direction:column;border-left:.2mm solid #999;padding-left:7mm}h3{margin:0;font-size:13pt}.w{flex:1;display:flex;flex-direction:column;min-height:0;overflow:hidden;margin-top:1.5mm}.ln{flex:1;min-height:8mm;background:repeating-linear-gradient(#0000 0 8.6mm,#0000 8.6mm 8.9mm)}.ln i{display:block;height:8.6mm;border-bottom:.35mm dotted #000}.h{width:148.5mm;padding:8mm 10mm 0;overflow:hidden}.h+.h{border-left:.3mm dashed #999}.h header{font-size:11.5pt}.h svg{display:block;height:165mm;margin:3mm auto 0}`;
    const lines = Math.max(1, Math.floor((138 - W.length * 9) / Math.max(1, W.length) / 8.6)), P = [];
    if (W.length) list.forEach(st => P.push(`<div class="p one">${hd(st)}<div class="cols"><div class="l"><h3>ตอนที่ 1 ข้อที่ 1 ถึง ${n}</h3>${sv(st)}</div><div class="r"><h3>ตอนที่ 2 ข้อเขียน</h3>${W.map((w, i) => `<div class="w"><div>${i + 1}. ${E(w.t)} (${w.p} คะแนน)</div><div>${'<div class="ln"><i></i></div>'.repeat(lines)}</div></div>`).join('')}</div></div></div>`));
    else for (let i = 0; i < list.length; i += 2) P.push(`<div class="p">${[list[i], i + 1 < list.length ? list[i + 1] : undefined].map(st => st === undefined ? '' : `<div class="h">${hd(st)}${sv(st)}</div>`).join('')}</div>`);
    return doc('กระดาษคำตอบ ' + q.name, css, P.join(''));
  }
  function sheetsDoc(q, F, list, o) {
    if (F.half) return halfDoc(q, F, list, o);
    const two = o.two && F.n === 20, S = list.map(st => sheet(q, F, { ...o, student: st }));
    const css = two ? '@page{size:A4 landscape;margin:0}.p{display:flex;width:297mm;height:199mm;overflow:hidden;break-after:page}.p:last-child{break-after:auto}.p>div{width:148.5mm;height:199mm;display:flex;align-items:center;justify-content:center}.p>div+div{border-left:.3mm dashed #999}.p svg{height:184mm}'
      : '@page{size:A4 portrait;margin:0}.p{width:210mm;height:284mm;overflow:hidden;display:flex;align-items:center;justify-content:center;break-after:page}.p:last-child{break-after:auto}.p svg{width:208mm}';
    const P = []; if (two) for (let i = 0; i < S.length; i += 2) P.push(`<div class="p"><div>${S[i]}</div><div>${S[i + 1] || ''}</div></div>`); else S.forEach(s => P.push(`<div class="p">${s}</div>`));
    return doc('กระดาษคำตอบ ' + q.name, css, P.join(''));
  }

  /* ---------- ตัวข้อสอบ ---------- */
  const vis = s => s.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '').length;
  function paper(q, v, o) {
    const p = perm(q, v), L = [...LAB[q.lab]], two = o.cols === 2, x = q.ex;
    const P = x.items.map(i => i.p ?? 1), sum = Math.round(P.reduce((a, b) => a + b, 0) * 100) / 100, even = P.every(a => a === P[0]), show = !q.full || q.full === sum;
    const items = p.o.map((i, k) => { const it = x.items[i], ch = p.c[k].map(c => it.ch[c] || ''), m = Math.max(...ch.map(vis)), g = two ? (m <= 5 ? q.nc : m <= 15 ? 2 : 1) : (m <= 14 ? q.nc : m <= 36 ? 2 : 1), key = toShown(it.a || 0, p.c[k]);
      return `<li><b class="no">${k + 1}.</b><div><div class="t">${E(it.t)}${show && !even ? ` (${it.p ?? 1} คะแนน)` : ''}</div>${it.img ? `<img src="${E(it.img)}" alt="">` : ''}<div class="c" style="grid-template-columns:repeat(${g},minmax(0,1fr))">${ch.map((c, j) => `<div class="${o.key && key >> j & 1 ? 'k' : ''}"><span>${L[j]}.</span> ${E(c)}</div>`).join('')}</div></div></li>`; }).join('');
    const h = [q.subj && 'วิชา ' + q.subj, q.lev && 'ชั้น ' + q.lev, q.time && 'เวลา ' + q.time, 'จำนวน ' + q.n + ' ข้อ', show && even && P[0] !== 1 && 'ข้อละ ' + P[0] + ' คะแนน', 'คะแนนเต็ม ' + (q.full || sum) + ' คะแนน'].filter(Boolean).map(E).join(' &nbsp; ');
    return `<section><header>${x.ver > 1 || o.key ? `<div class="v">${x.ver > 1 ? 'ชุด ' + 'ABCDE'[v] : ''}${o.key ? ' เฉลย' : ''}</div>` : ''}<h1>${E(o.school || '')}</h1><h2>${E(q.name)}</h2><p>${h}</p>${o.key ? '' : '<p class="nm">ชื่อ-สกุล <i style="flex:1"></i> ชั้น <i style="width:28mm"></i> เลขที่ <i style="width:18mm"></i></p>'}${q.note ? `<p class="nt"><b>คำชี้แจง</b> ${E(q.note)}${x.ver > 1 ? ' และฝนช่องชุดข้อสอบในกระดาษคำตอบเป็นชุด ' + 'ABCDE'[v] : ''}</p>` : ''}</header><ol data-cols="${two ? 2 : 1}">${items}</ol></section>`;
  }
  function paperDoc(q, vs, o) {
    const z = { s: 11, m: 12.5, l: 14.5 }[o.size] || 12.5;
    // จัดหน้าเองทีละแผ่น ไม่พึ่งระยะขอบของเครื่องพิมพ์ จึงได้หน้าตาเหมือนกันทุกเครื่อง
    const css = `@page{size:A4 portrait;margin:0}body{font-size:${z}pt;line-height:1.5}.pg{position:relative;width:210mm;height:284mm;padding:12mm 15mm 11mm 18mm;display:flex;flex-direction:column;overflow:hidden;break-after:page}.pg:last-child{break-after:auto}.no2{position:absolute;inset:auto 0 4mm;text-align:center;font-size:10pt}.cols{flex:1;min-height:0;display:flex;gap:8mm}.cols>ol{flex:1;min-width:0}.cols>ol+ol{border-left:.2mm solid #888;padding-left:4mm;margin-left:-4mm}h1,h2{margin:0;text-align:center;font-size:${z + 2.5}pt;line-height:1.4}header{position:relative;border-bottom:.4mm solid #000;padding-bottom:2.5mm;margin-bottom:4mm}header p{margin:1mm 0 0;text-align:center}.v{position:absolute;right:0;top:0;border:.4mm solid #000;padding:.5mm 3mm;font-weight:700}header .nm{display:flex;gap:2mm;align-items:end;margin-top:3mm}.nm i{border-bottom:.25mm dotted #000;height:1.1em}header .nt{text-align:start;margin-top:2.5mm}ol{list-style:none;margin:0;padding:0}li{display:flex;gap:2mm;break-inside:avoid;margin-bottom:3mm}li>div{flex:1;min-width:0}.no{min-width:7mm;text-align:end}.t{white-space:pre-wrap;overflow-wrap:anywhere}.c{display:grid;gap:.5mm 4mm;margin-top:.8mm}.c>div{padding-inline-start:6mm;text-indent:-6mm;overflow-wrap:anywhere}.c span{display:inline-block;width:6mm;text-indent:0}.k{font-weight:700;text-decoration:underline;text-underline-offset:.8mm}img{display:block;max-width:${o.cols === 2 ? '100%' : '110mm'};max-height:70mm;margin:1.5mm 0}`;
    const js = `self.paging=1;function run(){if(self.ready)return;document.querySelectorAll('section').forEach(function(s){var L=[].slice.call(s.querySelectorAll('li')),n=+s.querySelector('ol').dataset.cols,v=s.querySelector('.v'),P=[],box,col;function page(){var p=document.createElement('div');p.className='pg';if(!P.length)p.append(s.querySelector('header'));box=document.createElement('div');box.className='cols';p.append(box);s.before(p);P.push(p);for(var i=0;i<n;i++)box.append(document.createElement('ol'));col=0}page();L.forEach(function(x){for(;;){var c=box.children[col];c.append(x);if(x.getBoundingClientRect().bottom<=box.getBoundingClientRect().bottom+1||c.children.length===1&&(P.length>1||col>0))break;if(col+1<n)col++;else page()}});s.remove();P.forEach(function(p,i){var d=document.createElement('div');d.className='no2';d.textContent=(v&&v.textContent.trim()?v.textContent.trim()+'  ':'')+'หน้า '+(i+1)+' จาก '+P.length;p.append(d)})});self.ready=1}addEventListener('load',function(){var f=document.fonts?document.fonts.ready:Promise.resolve();f.then(run);setTimeout(run,2500)})`;
    return doc((o.key ? 'เฉลย ' : 'ข้อสอบ ') + q.name, css, vs.map(v => paper(q, v, o)).join('') + '<script>' + js + '</' + 'script>');
  }
  /* ใบสรุปคะแนน: parts = [{sub:[บรรทัด], head, w:[ความกว้าง มม. 0 = ที่เหลือ], rows, foot}] */
  function reportDoc(title, school, parts) {
    const PER = 40, pages = parts.flatMap(p => { const n = Math.max(1, Math.ceil(p.rows.length / PER)); return Array.from({ length: n }, (_, i) => `<div class="pg"><header><h1>${E(school)}</h1><h2>${E(title)}</h2>${p.sub.map(s => `<p>${E(s)}</p>`).join('')}</header><table><colgroup>${p.w.map(w => `<col${w ? ` style="width:${w}mm"` : ''}>`).join('')}</colgroup><thead><tr>${p.head.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${p.rows.slice(i * PER, i * PER + PER).map(r => `<tr>${r.map((c, j) => `<td${j === 2 ? ' class="l"' : ''}>${E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>${i === n - 1 ? `<p class="ft">${E(p.foot)}</p><p class="sg">ลงชื่อ <i></i> ครูผู้สอน</p>` : ''}<div class="no2">${n > 1 ? `หน้า ${i + 1} จาก ${n}` : ''}</div></div>`); });
    return doc(title, '@page{size:A4 portrait;margin:0}body{font-size:11pt;line-height:1.2}.pg{position:relative;width:210mm;height:284mm;padding:11mm 15mm 9mm 18mm;overflow:hidden;break-after:page}.pg:last-child{break-after:auto}h1,h2{margin:0;font-size:14pt;text-align:center}header{margin-bottom:3mm}header p{margin:0;text-align:center}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:.25mm solid #000;padding:0 1.5mm;height:5.2mm;text-align:center;overflow:hidden;white-space:nowrap}th{white-space:normal;padding-block:.8mm;font-size:10pt;line-height:1.2}.l{text-align:start}.ft{margin:3mm 0 0;font-size:10.5pt}.sg{margin:6mm 0 0;text-align:end}.sg i{display:inline-block;width:55mm;border-bottom:.25mm dotted #000}.no2{position:absolute;inset:auto 0 3mm;text-align:center;font-size:10pt}', pages.join(''));
  }
  root.EX = { written, reportDoc, perm, buildKeys, normal, toShown, toOrig, parse, sheet, sheetsDoc, paperDoc, KEEP, hash };
})(typeof window === 'undefined' ? module.exports : window);
