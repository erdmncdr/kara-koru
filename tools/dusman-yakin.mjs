// Düşman türlerini oyuncunun hemen önünde, ölümsüz olarak doğurup yakından çeker (yeni gövdelerin denetimi).
// Her tür için üç kare: geliş, yürüyüş, yakın dövüş. Model takılmış mı (glb) ve havuz anahtarı da yazılır.
//   node tools/dusman-yakin.mjs <url> <klasör> <tür> [tür ...]   (CHROME; test derlemesi VITE_KOPRU=1)   BI=1|2: Bozkır / Mezarlık
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out, ...turler] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (/yüklenemedi/.test(m.text())) errs.push(m.text().slice(0, 160)); });
await pg.addInitScript(() => { Element.prototype.requestPointerLock = function () {}; localStorage.setItem('kk_tut', '1'); localStorage.setItem('kk_ci', '0'); localStorage.setItem('kk_set', JSON.stringify({ q: 2 })); });
await pg.goto(url, { waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu', null, { timeout: 90000 });
await pg.evaluate(() => { start(); P.inv = 1e9; });
await pg.waitForFunction(() => S === 'ready' || S === 'play', null, { timeout: 60000 });
await pg.keyboard.press('KeyW'); await pg.waitForTimeout(1500);
const bi = +(process.env.BI || 0);
if (bi) { await pg.evaluate(n => { P.stage = n; P.map = ['koru', 'bozkir', 'mezarlik'][n]; setupStage(); P.inv = 1e9; }, bi); await pg.waitForTimeout(3000); }
await pg.waitForTimeout(2500); // model dosyaları insin
for (const k of turler) {
  const bilgi = await pg.evaluate(k => {
    P.need = 1e12; P.xp = 0; // seviye ekranı kareyi kapatmasın
    for (const e of E) rmE(e.m, e.u); E.length = 0; // öncekiler sahneden kalkar (öldürmek ganimet ve tecrübe bırakır)
    const f = { x: -Math.sin(P.yaw || 0), z: -Math.cos(P.yaw || 0) }, a = [];
    for (let i = 0; i < 3; i++) { spawn(k, { x: P.x + f.x * (6 + i * 1.5) + f.z * (i - 1) * 2.2, z: P.z + f.z * (6 + i * 1.5) - f.x * (i - 1) * 2.2 }); const e = E[E.length - 1]; e.hp = e.mh = e.mhp = 1e12; a.push(e); }
    const e = a[0];
    return { glb: !!(e.u && e.u.d && e.u.d.glb), tur: e.kind, canli: a.filter(x => !x.dead).length };
  }, k);
  for (const [i, ms] of [[1, 500], [2, 900], [3, 1600]]) { await pg.waitForTimeout(ms); await pg.screenshot({ path: `${out}/${k}_${i}.png`, clip: { x: 340, y: 160, width: 600, height: 400 } }); }
  console.log(k, JSON.stringify(bilgi));
}
console.log('hata', JSON.stringify(errs.slice(0, 5)));
await br.close();
