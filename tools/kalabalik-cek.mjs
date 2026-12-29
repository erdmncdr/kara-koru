// Kalabalık dövüşte okunabilirlik denetimi: ganimet yığını, hasar sayıları, iri düşman arkasında kahraman; kare süresi.
// node tools/kalabalik-cek.mjs <url> <klasör> [kalite=2]   (CHROME; test derlemesi VITE_KOPRU=1)
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out, kalite = '2'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.addInitScript(q => {
  Element.prototype.requestPointerLock = function () {};
  localStorage.setItem('kk_tut', '1'); localStorage.setItem('kk_set', JSON.stringify({ q, bl: 1 }));
  let s = 99; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}, +kalite);
await pg.goto(url, { waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu' && !!window.MSEL, null, { timeout: 90000 });
await pg.evaluate(() => { start(); P.inv = 1e9; P.need = 1e12; });
await sleep(4500); await pg.evaluate(() => { if (S === 'ready') goReady(); }); await sleep(1500);
await pg.addStyleTag({ content: '#tip,#tt,#ov{display:none!important}' });
const tut = () => pg.evaluate(() => { P.inv = 1e9; P.need = 1e12; P.hp = P.mh; });
const temizle = async () => { await pg.evaluate(() => { for (const e of E) { e.m.position.x += 600; e.hp = 0; } for (const o of G) o.c = 1; }); await sleep(400); };
const kare = ad => pg.screenshot({ path: `${out}/${ad}.png` });
// 0) sabit ganimet yığını: çekim alanının (6) dışında, kahramanın önünde dar alana 70 kristal ve altın
await temizle();
await pg.evaluate(() => { const fx = -Math.sin(yaw), fz = -Math.cos(yaw); for (let i = 0; i < 70; i++) { const a = i * 2.4, r = .35 * Math.sqrt(i); drop(P.x + fx * 9 + Math.cos(a) * r, P.z + fz * 9 + Math.sin(a) * r, i % 3 ? 'xp' : 'au', 1); } });
await sleep(600); await kare('0_yigin');
// 1) 25 düşman kahramanın çevresinde
await temizle();
await pg.evaluate(() => { for (const w of ['orbit', 'fire', 'zap', 'nova']) run('silah ' + w); });
// can: düşman canı çarpanı (dövüş birkaç saniye sürsün, sayılar ve ganimet birlikte görünsün)
const dogur = (n, iri, can = 1) => pg.evaluate(([n, iri, can]) => {
  const n0 = E.length;
  const ks = ['gulyabani', 'hortlak', 'okcu', 'zombi', 'iskelet'], fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 * 3, r = 7 + i * .1; spawn(ks[i % ks.length], { x: P.x + Math.cos(a) * r, z: P.z + Math.sin(a) * r }); }
  // iri düşmanlar kamerayla kahraman arasında (kamera kahramanın arkasında)
  for (let i = 0; i < iri; i++) spawn('tasdev', { x: P.x - fx * (2.6 + (i >> 1) * 1.6) + fz * ((i % 3) - 1) * 1.7, z: P.z - fz * (2.6 + (i >> 1) * 1.6) - fx * ((i % 3) - 1) * 1.7 });
  for (let i = n0; i < E.length; i++) if (i % 3) { E[i].hp *= can; E[i].mh *= can; }
}, [n, iri, can]);
await dogur(25, 0); await tut();
await sleep(1500); await kare('1_25a'); await sleep(900); await kare('1_25b');
// 2) 100 düşman, 7'si taş dev
await temizle();
await dogur(93, 7, 12); await tut();
await sleep(1200); await kare('2_100a'); await sleep(1000); await kare('2_100b'); await sleep(1200); await kare('2_100c');
// kare süresi: sahne yeniden kurulur (aynı sayı), 120 kare. rAF ortalaması ekran yenilemesine kilitli; cpuMs güncelleme+çizim (gl.finish ile)
await temizle(); await dogur(93, 7, 40); await tut(); await sleep(1500);
const olc = await pg.evaluate(() => new Promise(res => {
  const t = [], c = []; let son = performance.now(), n = 0; const gl = R.getContext();
  const f = () => { const s = performance.now(); t.push(s - son); son = s; P.inv = 1e9;
    if (++n < 120) requestAnimationFrame(f); else {
      // elle 120 adım: oyun döngüsünün dışında, salt güncelleme + çizim süresi
      for (let i = 0; i < 120; i++) { const a = performance.now(); upd(1 / 60); sc.updateMatrixWorld(); iskinUpd(); R.render(sc, cam); gl.finish(); c.push(performance.now() - a); P.inv = 1e9; P.xp = 0; }
      const ort = a => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
      res({ dusman: E.filter(e => e.hp > 0).length, ganimet: G.length, rafMs: ort(t), cpuMs: ort(c), cizim: R.info.render.calls });
    } };
  requestAnimationFrame(f);
}));
await kare('3_olcum');
console.log('ölçüm', JSON.stringify(olc), 'hata:', errs.length ? errs.slice(0, 3) : 'yok');
await br.close();
