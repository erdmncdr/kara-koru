// Dört Mezar görevinin akış sınaması: dört mezarı sırayla uyandırır, kalkan ruhu devirir, sayacın ilerlediğini ve sonda altın
// sandığın çıktığını denetler; ilk mezarın uyanmadan önceki, ruh kalkmışkenki ve görev bitmişkenki karesini alır.
// node tools/mezar-gorev-cek.mjs <url> <klasör> [diyar 0|1|2]   (CHROME; test derlemesi VITE_KOPRU=1)
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out, diyar = '0'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.addInitScript(() => {
  Element.prototype.requestPointerLock = function () {};
  localStorage.setItem('kk_tut', '1'); localStorage.setItem('kk_set', JSON.stringify({ q: 2, bl: 1 })); localStorage.setItem('kk_ci', '0');
  let s = 99; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  window.__tohum = n => { s = n };
});
await pg.goto(url, { waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu', null, { timeout: 90000 });
await pg.evaluate(() => { window.__tohum(7); start(); P.inv = 1e9; P.need = 1e12; });
await sleep(5000); await pg.evaluate(() => { if (S === 'ready') goReady(); }); await sleep(1500);
if (+diyar) {
  await pg.evaluate(([i, ad]) => { window.__tohum(7 + i); P.stage = i; P.map = ad; setupStage(); }, [+diyar, ['koru', 'bozkir', 'mezarlik'][+diyar]]);
  await sleep(5000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(3000);
}
await pg.addStyleTag({ content: '#tip,#tt,.dnum{display:none!important}' });
const n = await pg.evaluate(() => MZ.filter(g => g.i < 4).length);
if (n != 4) { console.log('SONUÇ: bu diyarda görev mezarı yok (' + n + ')'); await br.close(); process.exit(1); }
// oyuncu ilk mezarın önüne (halkanın ortasına doğru), yüzü mezara
const yanas = i => pg.evaluate(i => {
  spT = 1e9; for (const e of E) if (!e.grave) { e.m.position.x += 600; e.hp = 0; }
  const g = MZ.find(g => g.i == i), q = g.m.position, ry = g.m.rotation.y;
  P.x = q.x + Math.sin(ry) * 6; P.z = q.z + Math.cos(ry) * 6; P.y = HT(P.x, P.z); P.vy = 0; yaw = ry; P.inv = 1e9; P.hp = P.mh;
}, i);
const sonuc = [];
for (let i = 0; i < 4; i++) {
  await yanas(i); await sleep(900);
  if (!i) await pg.screenshot({ path: `${out}/1_once.png` });
  await pg.evaluate(i => wakeGrave(MZ.find(g => g.i == i)), i);
  await sleep(1400);
  const ruh = await pg.evaluate(() => { const e = E.find(e => e.grave && !e.dead); return e ? { ad: e.nm, can: Math.round(e.mh) } : null; });
  if (!i) await pg.screenshot({ path: `${out}/2_ruh.png` });
  if (!ruh) { sonuc.push(`mezar ${i}: ruh kalkmadı`); break; }
  // ikinci uyandırma denemesi reddedilmeli (önceki ruh dolaşıyor)
  const red = i < 3 ? await pg.evaluate(i => { const g = MZ.find(g => g.i == i + 1); wakeGrave(g); return g.st == 0; }, i) : true;
  await pg.evaluate(() => { const e = E.find(e => e.grave && !e.dead); hurtE(e, e.hp * 10 + 1e6); });
  const tamam = await pg.waitForFunction(k => !P.mzA && P.mzN == k, i + 1, { timeout: 8000 }).then(() => 1, () => 0);
  sonuc.push(`mezar ${i}: ${ruh.ad} (can ${ruh.can}), ikinci uyandırma ${red ? 'reddedildi' : 'KABUL EDİLDİ'}, sayaç ${tamam ? 'ilerledi' : 'İLERLEMEDİ'}`);
  if (!tamam) break;
}
await sleep(1500);
const bitis = await pg.evaluate(() => ({ mzN: P.mzN, mzD: P.mzD, durum: MZ.filter(g => g.i < 4).map(g => g.st).join('') }));
await pg.evaluate(() => { const c = MZC; P.x = c.x - 7; P.z = c.z; P.y = HT(P.x, P.z); yaw = Math.atan2(P.x - c.x, P.z - c.z) + Math.PI; });
await sleep(1200); await pg.screenshot({ path: `${out}/3_bitis.png` });
console.log(sonuc.join('\n')); console.log('bitiş', JSON.stringify(bitis), 'hata:', errs.length ? errs.join(' | ') : 'yok');
console.log('SONUÇ:', bitis.mzN == 4 && bitis.mzD == 1 && bitis.durum == '2222' && !errs.length ? 'geçti' : 'KALDI');
await br.close();
