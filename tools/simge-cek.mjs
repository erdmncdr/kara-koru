// Simge yapıları (world/mapm.js: tapınak, kule, dikilitaş ...) üç diyarda tek tek, yakından çeker: çizim ve model için başvuru,
// model takıldıktan sonra da denetim.   node tools/simge-cek.mjs <url> <klasör> [uzaklık çarpanı=1]   (CHROME; test derlemesi VITE_KOPRU=1)
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out, kat = '1'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.addInitScript(() => { Element.prototype.requestPointerLock = function () {}; localStorage.setItem('kk_tut', '1'); localStorage.setItem('kk_ci', '0'); localStorage.setItem('kk_set', JSON.stringify({ q: 2 })); let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
await pg.goto(url, { waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu', null, { timeout: 90000 });
await pg.evaluate(() => { start(); P.inv = 1e9; });
await pg.waitForFunction(() => S === 'ready' || S === 'play', null, { timeout: 60000 });
await pg.keyboard.press('KeyW'); await pg.waitForTimeout(1500);
for (const [bi, ad] of ['koru', 'bozkir', 'mezarlik'].entries()) {
  if (bi) { await pg.evaluate(n => { P.stage = n; P.map = ['koru', 'bozkir', 'mezarlik'][n]; setupStage(); P.inv = 1e9; }, bi); await pg.waitForTimeout(3000); }
  const lm = await pg.evaluate(() => LMS.map(l => ({ t: l.t, x: l.x, z: l.z, r: l.r })));
  const gorulen = {};
  for (const l of lm) {
    if (gorulen[l.t]) continue; gorulen[l.t] = 1;
    const d = Math.max(13, (l.r || 10) * 1.5) * +kat;
    await pg.evaluate(([l, d]) => { for (const e of E) rmE(e.m, e.u); E.length = 0; P.need = 1e12; P.inv = 1e9; P.hp = P.mhp = 1e9; P.x = l.x; P.z = l.z + d; P.y = (typeof groundAt == 'function' ? groundAt(P.x, P.z, 99) : P.y) + .2; P.vy = 0; yaw = 0; }, [l, d]);
    await pg.waitForTimeout(1600);
    await pg.evaluate(() => { for (const e of E) rmE(e.m, e.u); E.length = 0; });
    await pg.waitForTimeout(150);
    await pg.screenshot({ path: `${out}/${ad}_${l.t}.png` });
  }
  console.log(ad, Object.keys(gorulen).join(' '));
}
console.log('hata', JSON.stringify(errs.slice(0, 4)));
await br.close();
