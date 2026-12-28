/* web.js: ส่วนที่ใช้เฉพาะเวอร์ชันเบราว์เซอร์ เก็บข้อมูลใน IndexedDB ของผู้ใช้แต่ละคน ไม่ส่งออกนอกเครื่อง */
(() => {
  const mem = new Map(), pics = new Set(); let db = null;
  const open = () => new Promise((ok, no) => { const r = indexedDB.open('exam-omr', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = (mode, f) => new Promise((ok, no) => { const t = db.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); });
  const warn = m => self.onNative && self.onNative('err', m);
  self.NativeReady = (async () => {
    try {
      db = await open();
      const keys = await run('readonly', s => s.getAllKeys());
      for (const k of keys) if (k[0] === 'p') pics.add(k);
      await Promise.all(keys.filter(k => k[0] !== 'p').map(async k => mem.set(k, await run('readonly', s => s.get(k)))));
      db.onversionchange = () => db.close();
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) { db = null; setTimeout(() => warn('เบราว์เซอร์นี้ไม่ยอมให้เก็บข้อมูล (อาจเปิดโหมดไม่ระบุตัวตน) ข้อมูลจะหายเมื่อปิดหน้า'), 600); }
  })();
  const write = f => { if (db) run('readwrite', f).catch(() => warn('บันทึกไม่สำเร็จ พื้นที่เก็บของเบราว์เซอร์อาจเต็ม ให้สำรองข้อมูลก่อน')); };
  self.Native = {
    keys: () => [...mem.keys(), ...pics].join('\n'),
    get: k => k[0] === 'p' ? (mem.get(k) || (db ? run('readonly', s => s.get(k)) : null)) : mem.get(k) || 'null',
    put: (k, v) => { if (k[0] === 'p') { pics.add(k); if (!db) mem.set(k, v); } else mem.set(k, v); write(s => s.put(v, k)); return true; },
    del: k => { mem.delete(k); pics.delete(k); write(s => s.delete(k)); },
    copy: t => navigator.clipboard.writeText(t).catch(() => warn('คัดลอกไม่ได้ ใช้บันทึก CSV แทน')),
    saveFile: (name, mime, text) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: mime })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); },
    saveBase64: (name, mime, b64) => { const t = atob(b64), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); self.Native.saveFile(name, mime, b); },
    print: (title, html) => { // เปิดแท็บใหม่แล้วสั่งพิมพ์ ใช้ได้ทั้งมือถือและคอม
      const go = '<script>addEventListener("load",function(){var n=0,t=setInterval(function(){if((!self.paging||self.ready)||++n>40){clearInterval(t);(document.fonts?document.fonts.ready:Promise.resolve()).then(function(){setTimeout(function(){print()},250)})}},100)})</' + 'script>';
      const doc = html.replace('<head>', '<head><base href="' + new URL('./', location.href).href + '"><meta name="viewport" content="width=device-width">').replace('</body>', go + '</body>');
      const w = window.open('', '_blank'); if (!w) return warn('เบราว์เซอร์บล็อกหน้าต่างพิมพ์ อนุญาตป๊อปอัปของเว็บนี้ก่อน'); w.document.open(); w.document.write(doc); w.document.close();
    }
  };
  // ปุ่มย้อนกลับของเบราว์เซอร์ทำงานเหมือนปุ่มกลับในแอป
  history.pushState({ omr: 1 }, '');
  addEventListener('popstate', () => { if (self.appBack && self.appBack()) history.pushState({ omr: 1 }, ''); else history.back(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
