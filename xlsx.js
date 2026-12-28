/* xlsx.js: สร้างไฟล์ Excel (.xlsx) เอง ไม่พึ่งไลบรารี  XLSX1.make([{name, rows, widths}]) -> Uint8Array
   เซลล์เป็นค่า หรือ {v, s} โดย s: 1 หัวตาราง 2 ตอบถูก 3 ตอบผิด 4 กึ่งกลาง */
(function (root) {
  const enc = new TextEncoder(), X = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
  const crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
  const col = n => { let s = ''; for (n++; n; n = (n - 1) / 26 | 0) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  function zip(files) {
    const out = [], cen = []; let at = 0, cs = 0;
    const hd = (sig, n, f) => { const b = new Uint8Array(n), d = new DataView(b.buffer); d.setUint32(0, sig, true); f((o, v) => d.setUint16(o, v, true), (o, v) => d.setUint32(o, v, true)); return b; };
    for (const [name, text] of files) {
      const nb = enc.encode(name), d = enc.encode(text), c = crc(d);
      const l = hd(0x04034b50, 30, (h, w) => { h(4, 20); h(6, 0x800); h(12, 0x21); w(14, c); w(18, d.length); w(22, d.length); h(26, nb.length); });
      cen.push([hd(0x02014b50, 46, (h, w) => { h(4, 20); h(6, 20); h(8, 0x800); h(14, 0x21); w(16, c); w(20, d.length); w(24, d.length); h(28, nb.length); w(42, at); }), nb]); out.push(l, nb, d); at += 30 + nb.length + d.length;
    }
    for (const [h, n] of cen) { out.push(h, n); cs += h.length + n.length; }
    out.push(hd(0x06054b50, 22, (h, w) => { h(8, files.length); h(10, files.length); w(12, cs); w(16, at); }));
    const r = new Uint8Array(out.reduce((a, b) => a + b.length, 0)); let p = 0; for (const b of out) { r.set(b, p); p += b.length; } return r;
  }
  function make(sheets) {
    const used = new Set(), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = 'http://schemas.openxmlformats.org/', R = M + 'officeDocument/2006/relationships';
    const names = sheets.map(s => { const b = String(s.name).replace(/[\\/?*[\]:]/g, '-').replace(/^'+|'+$/g, '').slice(0, 27) || 'Sheet'; let n = b, i = 2; while (used.has(n.toLowerCase())) n = b + ' ' + i++; used.add(n.toLowerCase()); return n; });
    const cell = (c, r, j) => { const o = c && typeof c === 'object' ? c : { v: c }, a = `r="${col(j)}${r + 1}"${o.s ? ` s="${o.s}"` : ''}`; return o.v === '' || o.v == null ? (o.s ? `<c ${a}/>` : '') : typeof o.v === 'number' && isFinite(o.v) ? `<c ${a}><v>${o.v}</v></c>` : `<c ${a} t="inlineStr"><is><t xml:space="preserve">${X(o.v)}</t></is></c>`; };
    const sheet = s => `${H}<worksheet xmlns="${M}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${s === sheets[0] ? ' tabSelected="1"' : ''}><pane${s.freeze ? ` xSplit="${s.freeze}" topLeftCell="${col(s.freeze)}2"` : ' topLeftCell="A2"'} ySplit="1" activePane="${s.freeze ? 'bottomRight' : 'bottomLeft'}" state="frozen"/></sheetView></sheetViews><cols>${s.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r, i) => `<row r="${i + 1}">${r.map((c, j) => cell(c, i, j)).join('')}</row>`).join('')}</sheetData></worksheet>`;
    const fill = c => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`, xf = (f, l, a) => `<xf numFmtId="0" fontId="${f}" fillId="${l}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">${a ? `<alignment horizontal="center" vertical="center" wrapText="${a}"/>` : ''}</xf>`;
    return zip([
      ['[Content_Types].xml', `${H}<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `${H}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${H}<workbook xmlns="${M}spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${names.map((n, i) => `<sheet name="${X(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${M}package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${names.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${H}<styleSheet xmlns="${M}spreadsheetml/2006/main"><fonts count="4"><font><sz val="11"/><name val="Tahoma"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Tahoma"/></font><font><sz val="11"/><color rgb="FF0B7A4B"/><name val="Tahoma"/></font><font><sz val="11"/><color rgb="FFA11D14"/><name val="Tahoma"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('17573B')}${fill('FDE4E1')}</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5">${xf(0, 0)}${xf(1, 2, 1)}${xf(2, 0, '0')}${xf(3, 3, '0')}${xf(0, 0, '0')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(s)])]);
  }
  root.XLSX1 = { make };
})(typeof window === 'undefined' ? module.exports : window);
