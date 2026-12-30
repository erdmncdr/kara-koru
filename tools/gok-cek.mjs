// Gök, ufuk ve ışık sütunu denetimi: üç diyarda sabit tohumla açık bir tepeden dört yöne ufuk, güneşe ve aya doğru yukarı bakış,
// süs huzmeleri (geniş, yakın), sandık sütunu (uzak, yakın) ve 90° dönüşte 8 kare çeker; ana menüyü de çeker. Çizim çağrısını,
// sahnenin ve yalnız göğün çizim süresini (readPixels ile GPU beklenerek) yazar.
// node tools/gok-cek.mjs <url> <klasör>   (CHROME: Chrome yolu; Q=0|1|2 kalite; OLC=1 kare hızı sınırı kalkar; SADE=1 yalnız ölçüm; BIY=0,1,2)
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const Q = +(process.env.Q ?? 2), BIY = (process.env.BIY || '0,1,2').split(',').map(Number);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'].concat(process.env.OLC ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []) });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
await pg.addInitScript(q => {
  Element.prototype.requestPointerLock = function () {};
  localStorage.setItem('kk_set', JSON.stringify({ q })); localStorage.setItem('kk_tut', '1');
  let s = 99; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 };
  window.__tohum = n => { s = n };
}, Q);
const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() == 'error') errs.push(m.text()) });
await pg.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu', null, { timeout: 90000 });
await pg.addStyleTag({ content: '#tip{display:none!important}' });
await sleep(3000); if (!process.env.SADE) await pg.screenshot({ path: `${out}/menu.png` });
await pg.evaluate(() => { window.__tohum(7); start(); P.inv = 1e9 });
await sleep(6000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(2000);
const temizle = () => pg.evaluate(() => { for (const e of E) e.hp = 0; spT = 1e9; P.inv = 1e9; P.xp = 0; P.need = 1e12; });
const koy = (x, z, yw, pt) => pg.evaluate(([x, z, yw, pt]) => {
  P.x = x; P.z = z; P.vx = P.vz = 0; P.y = HT(x, z) + .2; FX = P.x; FZ = P.z; FY = P.y; yaw = yawT = yw; pit = pitT = pt;
}, [x, z, yw, pt]);
const kare = async (ad, bekle = 900) => { await temizle(); await sleep(bekle); await pg.screenshot({ path: `${out}/${ad}.png` }); };
const sonuc = {};
for (const i of BIY) {
  const ad = ['koru', 'bozkir', 'mezarlik'][i];
  {
    await pg.evaluate(([i, ad]) => { window.__tohum(7 + i); P.stage = i; P.map = ad; setupStage(); }, [i, ad]);
    await sleep(5000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(2000);
  }
  await temizle();
  const yer = await pg.evaluate(() => {
    let en = null;
    for (let a = 0; a < 6.28; a += .05) for (let r = 20; r < 150; r += 5) { const x = Math.cos(a) * r, z = Math.sin(a) * r, h = HT(x, z); if (en && h <= en.h) continue; if (OBS.some(o => Math.hypot(o.x - x, o.z - z) < 16) || CH.some(c => Math.hypot(c.m.position.x - x, c.m.position.z - z) < 14)) continue; en = { x, z, h }; }
    const sh = []; let cizgi = 0;
    WG.traverse(m => { if (m.userData.beam && m.geometry.attributes.position) { const p = m.geometry.attributes.position, n = p.count, adim = n % 8 == 0 && n > 8 ? 8 : n; for (let k = 0; k < n; k += adim) { let b = null; for (let j = k; j < k + adim; j++) if (!b || p.getY(j) < b[1]) b = [p.getX(j), p.getY(j), p.getZ(j)]; sh.push([b[0], b[2]]); } } });
    const ch = (typeof CH != 'undefined' ? CH : []).map(c => [c.m.position.x, c.m.position.z, c.m.position.y]);
    return { en, sh, ch };
  });
  sonuc[ad] = { tepe: yer.en, huzme: yer.sh.length, sandik: yer.ch.length };
  if (!process.env.SADE) {
    for (let k = 0; k < 4; k++) { await koy(yer.en.x, yer.en.z, k * Math.PI / 2, .12); await kare(`${ad}_ufuk${k}`); }
    await koy(yer.en.x, yer.en.z, -Math.PI / 4, -.5); await kare(`${ad}_yukari_gunes`);
    await koy(yer.en.x, yer.en.z, 2.31, -.5); await kare(`${ad}_yukari_ay`);
    if (yer.sh.length) {
      // en kalabalık huzme
      let b = null; for (const s of yer.sh) { const n = yer.sh.filter(t => Math.hypot(t[0] - s[0], t[1] - s[1]) < 70).length; if (!b || n > b.n) b = { s, n }; }
      const [sx, sz] = b.s;
      for (const [et, d, pt] of [['genis', 45, .2], ['yakin', 12, .14]]) {
        // kamera oyuncunun (sin,cos)*14 gerisinde; oyuncu huzmeden d uzakta, güneye
        await koy(sx, sz + d, 0, pt); await kare(`${ad}_huzme_${et}`);
      }
    }
    if (yer.ch.length) {
      const c = yer.ch.slice().sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0];
      await koy(c[0], c[1] + 30, 0, .16); await kare(`${ad}_sandik_uzak`);
      await koy(c[0], c[1] + 5, 0, .2); await kare(`${ad}_sandik_yakin`);
    }
    for (let k = 0; k < 8; k++) { await koy(yer.en.x, yer.en.z, k / 7 * Math.PI / 2, .12); await kare(`${ad}_tur${k}`, 350); }
  }
  await koy(yer.en.x, yer.en.z, 0, .12); await temizle(); await sleep(1000);
  const ol = [];
  for (let t = 0; t < 3; t++) ol.push(await pg.evaluate(() => new Promise(res => {
    let n = 0, t0 = 0; const f = t => { if (!n) t0 = t; if (++n > 240) res((t - t0) / 240); else requestAnimationFrame(f); }; requestAnimationFrame(f);
  })));
  sonuc[ad].ms = ol.map(v => +v.toFixed(3));
  // doğrudan ölçüm: sahne N kez çizilir, sonda readPixels ile GPU beklenir (sınır ve rAF'tan bağımsız)
  sonuc[ad].gpu = await pg.evaluate(() => {
    const gl = R.getContext(), px = new Uint8Array(4), olc = n => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now(); for (let i = 0; i < n; i++) R.render(sc, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / n; };
    const med = a => a.sort((x, y) => x - y)[a.length >> 1];
    const sahne = med([0, 1, 2, 3, 4].map(() => olc(40)));
    const gz = sc.children.filter(c => c.visible && c !== skyD); gz.forEach(c => c.visible = false);
    const gok = med([0, 1, 2, 3, 4].map(() => olc(300)));
    gz.forEach(c => c.visible = true);
    const b = R.getDrawingBufferSize(new (cam.position.constructor)()); 
    return { sahne: +sahne.toFixed(3), gok: +gok.toFixed(4), cozunurluk: [b.x, b.y] };
  });
  sonuc[ad].cizim = await pg.evaluate(() => new Promise(res => { requestAnimationFrame(() => { R.info.autoReset = false; R.info.reset(); const f = () => { if (!R.info.render.calls) return requestAnimationFrame(f); const o = { ucgen: R.info.render.triangles, cagri: R.info.render.calls }; R.info.autoReset = true; res(o); }; requestAnimationFrame(f); }); }));
}
console.log(JSON.stringify(sonuc));
console.log('sayfa hatası:', errs.length ? errs.slice(0, 5) : 'yok');
await br.close();
