// Zemin ve çimen denetimi: üç diyarda sabit tohumla aynı noktalardan kare çeker (dururken, 2 sn yürüdükten sonra,
// yamaçtan aşağı bakarken, yere yakın bakışla) ve 120 karelik ortalama kare süresini ölçer. Ana menü de çekilir.
// node tools/zemin-cek.mjs <url> <klasör>   (CHROME ortam değişkeni Chrome yolunu verir; gerçek GPU ile çizer)
// OLC=1 verilirse kare hızı sınırı kaldırılır: kare süresi ekran yenilemesine değil çizim yüküne bağlı ölçülür.
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'].concat(process.env.OLC ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []) });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
await pg.addInitScript(() => {
  Element.prototype.requestPointerLock = function () {};
  localStorage.setItem('kk_set', JSON.stringify({ q: 2 })); localStorage.setItem('kk_tut', '1');
  let s = 99; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 };
  window.__tohum = n => { s = n }; // diyar kurulmadan önce yeniden tohumlanır: harita kare zamanlamasından bağımsız aynı çıksın
});
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu', null, { timeout: 90000 });
await pg.addStyleTag({ content: '#tip{display:none!important}' });
await sleep(3000); await pg.screenshot({ path: `${out}/menu.png` });
await pg.evaluate(() => { window.__tohum(7); start(); P.inv = 1e9 });
await sleep(6000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(2000);
const sure = {};
const temizle = () => pg.evaluate(() => { for (const e of E) e.hp = 0; spT = 1e9; P.inv = 1e9; P.xp = 0; P.need = 1e9; });
const koy = (x, z, yw, pt) => pg.evaluate(([x, z, yw, pt]) => {
  P.x = x; P.z = z; P.vx = P.vz = 0; P.y = HT(x, z) + .2; FX = P.x; FZ = P.z; FY = P.y; yaw = yawT = yw; pit = pitT = pt;
}, [x, z, yw, pt]);
const kare = async (ad, bekle = 1500) => { await temizle(); await sleep(bekle); await pg.screenshot({ path: `${out}/${ad}.png` }); };
for (const [i, ad] of [[0, 'koru'], [1, 'bozkir'], [2, 'mezarlik']]) {
  if (i) {
    await pg.evaluate(([i, ad]) => { window.__tohum(7 + i); P.stage = i; P.map = ad; setupStage(); }, [i, ad]);
    await sleep(5000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(2000);
  }
  await temizle();
  await koy(14, 14, .6, .45); await kare(ad + '_1dur');
  await pg.evaluate(() => { K.w = 1 }); await sleep(2000); await pg.evaluate(() => { K.w = 0 }); await kare(ad + '_2yuru', 600);
  // yamaç: 40-160 birim halkasında en dik, suyun üstündeki nokta; aşağı doğru bak
  const y = await pg.evaluate(() => {
    let en = null;
    for (let a = 0; a < 6.28; a += .05) for (let r = 40; r < 160; r += 6) {
      const x = Math.cos(a) * r, z = Math.sin(a) * r, h = HT(x, z);
      if (h < 2) continue;
      const gx = (HT(x + 2, z) - HT(x - 2, z)) / 4, gz = (HT(x, z + 2) - HT(x, z - 2)) / 4, g = Math.hypot(gx, gz);
      if (g > .25 && g < .7 && (!en || g > en.g)) en = { x, z, gx, gz, g };
    }
    return en;
  });
  if (y) {
    // kamera karakterin arkasında; karakter yokuş aşağı baksın (yaw adayları denenir: ekranda en alçak ufuk)
    await koy(y.x, y.z, Math.atan2(y.gx, y.gz), .5); await kare(ad + '_3yamac');
    await koy(y.x, y.z, Math.atan2(-y.gx, -y.gz), .5); await kare(ad + '_4yamac');
  }
  // yere yakın bakış: sıyırma açısında bulanma ve tekrar denetimi
  await koy(-30, 22, 2.2, .12); await kare(ad + '_5siyirma');
  await koy(14, 14, .6, .45); await temizle(); await sleep(800);
  sure[ad] = await pg.evaluate(() => new Promise(res => {
    let n = 0, t0 = 0; const f = t => { if (!n) t0 = t; if (++n > 120) res((t - t0) / 120); else requestAnimationFrame(f); }; requestAnimationFrame(f);
  }));
}
console.log('kare süresi (ms):', JSON.stringify(sure));
console.log('sayfa hatası:', errs.length ? errs.slice(0, 5) : 'yok');
await br.close();
