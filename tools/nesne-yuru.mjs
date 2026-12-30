// Yürüme ve sıçrama denetimi (gözcü kulesi, yıkık sur, dev kafatası, sıçrama taşı; kuru ağaç, sütun, mezar taşı, kaburga, kuyu, gölgelik): görünen ağ değişse de engel, basamak ve fırlatma
// aynı kalmalı. Sabit tohumla Koru'da kulenin ayağına iki yönden yürür, önündeki taştan sıçrayıp döşemeye çıkar, sura yüzünden yürür ve
// boyunca yürür, serpilmiş bir sıçrama taşına basar; Bozkır'da kafatasına önünden yürür, üstüne ve omurgaya bırakılır. Sayıları yazar; eski ve yeni
// derlemede aynı çıkmalı (yerler haritadan gelir; serpilmiş taşın yeri rastgele sayı sırasına bağlıdır, yükseklik farkı bağlı değildir).
// node tools/nesne-yuru.mjs <url>   (CHROME: Chrome yolu; test derlemesi VITE_KOPRU=1; url'ye ?eski eklenirse modeller kapalı)
import { chromium } from 'playwright';
const [url] = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 960, height: 540 } });
await pg.addInitScript(() => {
  Element.prototype.requestPointerLock = function () {};
  localStorage.setItem('kk_set', JSON.stringify({ q: 2 })); localStorage.setItem('kk_tut', '1');
  let s = 99; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 };
  window.__tohum = n => { s = n };
});
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu', null, { timeout: 90000 });
await pg.evaluate(() => { window.__tohum(7); start(); P.inv = 1e9 });
await sleep(6000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(3000);
const sus = () => pg.evaluate(() => { for (const e of E) e.hp = 0; spT = 1e9; P.inv = 1e9; P.xp = 0; P.need = 1e9; });
// oyuncuyu (x, z)'ye koy, (hx, hz)'ye doğru çevir (W ileri: kameranın baktığı yön)
const koy = (x, z, hx, hz, y) => pg.evaluate(([x, z, hx, hz, y]) => {
  P.x = FX = x; P.z = FZ = z; P.vx = P.vz = P.vy = 0; P.y = FY = (y == null ? HT(x, z) : y) + 1.05; yaw = yawT = Math.atan2(x - hx, z - hz); pit = pitT = .3;
}, [x, z, hx, hz, y]);
// W basılı ms kadar yürü; yol boyunca en yüksek ayak kotu ve son yer
// birak: 1 ise fırlayınca tuş bırakılır; [x, z] ise o noktanın 1 birim yakınına gelince bırakılır (döşemenin ortası)
const yuru = async (ms, birak) => {
  await pg.evaluate(() => { window.__iz = { ymax: -1e9 }; window.__izT = setInterval(() => { if (P.y - 1 > __iz.ymax) __iz.ymax = P.y - 1; }, 8); });
  await pg.keyboard.down('w');
  if (Array.isArray(birak)) { await pg.waitForFunction(([x, z]) => Math.hypot(P.x - x, P.z - z) < 1, birak, { timeout: ms, polling: 16 }).catch(() => {}); await pg.keyboard.up('w'); await pg.evaluate(() => { P.vx = P.vz = 0; }); await sleep(ms); }
  else if (birak) { await pg.waitForFunction(() => P.vy > 20, null, { timeout: ms }).catch(() => {}); await pg.keyboard.up('w'); await sleep(ms); } else { await sleep(ms); await pg.keyboard.up('w'); }
  await sleep(500);
  return pg.evaluate(() => { clearInterval(__izT); return { x: P.x, z: P.z, ayak: P.y - 1, ymax: __iz.ymax }; });
};
const yerel = (o, x, z) => { const c = Math.cos(o.ry), s = Math.sin(o.ry); return [o.x + x * c + z * s, o.z - x * s + z * c]; };
const R = {}, f = v => +v.toFixed(2);
await sus();
let D = await pg.evaluate(() => ({ lm: MAP.lm.map(o => ({ t: o.t, x: o.x, z: o.z, ry: o.ry || 0, y0: HT(o.x, o.z) })), jp: JP.map(p => [p.x, p.z, p.y]) }));
const kule = D.lm.find(l => l.t == 'tower');
if (kule) {
  // ayak engeli yereldeki (1.95, 1.95)'te, yarıçapı .35: +x'ten ve +z'den üstüne yürü; durduğu yerin ayak merkezine uzaklığı
  const [ax, az] = yerel(kule, 1.95, 1.95);
  for (const [ad, dx, dz] of [['ayakX', 4, 0], ['ayakZ', 0, 4]]) {
    const [bx, bz] = yerel(kule, 1.95 + dx, 1.95 + dz);
    await koy(bx, bz, ax, az); await sleep(200); await sus();
    const s = await yuru(1600);
    R['kule ' + ad + ' durdugu uzaklik'] = f(Math.hypot(s.x - ax, s.z - az));
  }
  // öndeki taş (yerel 0, 4.6): dışından üstüne yürü, fırlayınca kuleye doğru sürmeye devam et; döşemede durduğu kot (yapı tabanına göre)
  const [px, pz] = yerel(kule, 0, 4.6), [bx, bz] = yerel(kule, 0, 8);
  await koy(bx, bz, kule.x, kule.z); await sleep(200); await sus();
  const s = await yuru(3200, [kule.x, kule.z]);
  R['kule doseme ayak kotu (tabana gore; beklenen 7.25)'] = f(s.ayak - kule.y0);
  R['kule sicrama tepe kotu (tabana gore)'] = f(s.ymax - kule.y0);
  R['kule dosemede durdugu yer (yerel uzaklik)'] = f(Math.hypot(s.x - kule.x, s.z - kule.z));
  void px; void pz;
}
const sur = D.lm.find(l => l.t == 'wall');
if (sur) {
  // surun basamağı yerelde x ortası -.8, kalınlığı 1.35: yüzüne +z'den yürü (durduğu yerel z), sonra yanından boyunca yürü (aldığı yol)
  const [ax, az] = yerel(sur, -.8, 0), [bx, bz] = yerel(sur, -.8, 4);
  await koy(bx, bz, ax, az); await sleep(200); await sus();
  const s = await yuru(1600);
  R['sur yuzune yurume: durdugu uzaklik (orta cizgiye)'] = f(Math.hypot(s.x - ax, s.z - az));
  const [cx, cz] = yerel(sur, -4, 1.6), [dx, dz] = yerel(sur, 6, 1.6);
  await koy(cx, cz, dx, dz); await sleep(200); await sus();
  const s2 = await yuru(1200);
  R['sur boyunca yurume: alinan yol'] = f(Math.hypot(s2.x - cx, s2.z - cz));
  // üstüne konunca durduğu kot (basamak 2.79)
  const [ux, uz] = yerel(sur, -1.5, 0);
  await koy(ux, uz, ax, az, sur.y0 + 4); await sleep(1500);
  R['sur ustunde ayak kotu (tabana gore; beklenen 2.79)'] = f(await pg.evaluate(() => P.y - 1) - sur.y0);
}
// engele yürü: (bx, bz)'den (ax, az)'deki engele doğru; durduğu yerin engel merkezine uzaklığı
const engele = async (ad, ax, az, bx, bz, y, ms = 1600) => {
  await koy(bx, bz, ax, az, y); await sleep(200); await sus();
  const s = await yuru(ms);
  R[ad + ': durdugu uzaklik (merkeze)'] = f(Math.hypot(s.x - ax, s.z - az));
};
// kuru ağaç: engelinin boyu / yarıçapı sabit (Koru 3.6/.4, öbürleri 3.6/.45); merkeze en yakın (doğuş alanı dışındaki) ağaca +x'ten yürü
const agac = async (oran, ad) => {
  const a = await pg.evaluate(oran => OBS.filter(o => o.t != null && Math.abs((o.t - HT(o.x, o.z)) / o.r - oran) < .02 && Math.hypot(o.x, o.z) > 14).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).map(o => [o.x, o.z, o.r])[0], oran);
  if (!a) return;
  await engele(ad, a[0], a[1], a[0] + 3.5, a[1]);
  R[ad + ': engel yaricapi'] = f(a[2]);
};
await agac(9, 'kuru agac (Koru)');
// tapınak sütunu (yerel 5.4, 5.4; engel .65; alt basamağın üstü 1.7): basamağın üstünde yanından yürü
const tap = D.lm.find(l => l.t == 'temple');
if (tap) { const [ax, az] = yerel(tap, 5.4, 5.4), [bx, bz] = yerel(tap, 2.6, 5.4); await engele('tapinak sutunu', ax, az, bx, bz, tap.y0 + 1.7); }
// Dört Mezar: ilk mezarın taşına (engel .5; yerel 0, -.75) arkasından yürü
{
  const m = await pg.evaluate(() => MZ.filter(g => g.i < 9).map(g => [g.m.position.x, g.m.position.z, g.m.rotation.y])[0]);
  if (m) { const ax = m[0] - Math.sin(m[2]) * .75, az = m[1] - Math.cos(m[2]) * .75; await engele('mezar tasi', ax, az, m[0] - Math.sin(m[2]) * 3.8, m[1] - Math.cos(m[2]) * 3.8); }
}
// serpilmiş taş (son): dışından üstüne yürü, fırlayınca bırak; taşın kotuna göre en yüksek ayak kotu
if (D.jp.length) {
  const p = D.jp[D.jp.length - 1];
  await koy(p[0] + 3, p[1], p[0], p[1]); await sleep(200); await sus();
  const s = await yuru(2600, 1);
  R['sicrama tasi: en yuksek ayak kotu (tasin zeminine gore)'] = f(s.ymax - p[2]);
  R['sicrama tasi: firladi mi'] = s.ymax - p[2] > 5;
}
// Bozkır: kafatası (yerel 15, 0; engel yarıçapı 3.4, tepesi 7)
await pg.evaluate(() => { window.__tohum(8); P.stage = 1; P.map = 'bozkir'; setupStage(); });
await sleep(5000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(3000); await sus();
D = await pg.evaluate(() => ({ lm: MAP.lm.map(o => ({ t: o.t, x: o.x, z: o.z, ry: o.ry || 0, y0: HT(o.x, o.z) })) }));
const isk = D.lm.find(l => l.t == 'skeleton');
if (isk) {
  const [ax, az] = yerel(isk, 15, 0), [bx, bz] = yerel(isk, 23, 0);
  await koy(bx, bz, ax, az); await sleep(200); await sus();
  const s = await yuru(2000);
  R['kafatasi onden yurume: durdugu uzaklik (merkeze)'] = f(Math.hypot(s.x - ax, s.z - az));
  await koy(ax, az, bx, bz, isk.y0 + 9); await sleep(1500);
  // kafa silindir engel (basamak değil): üstüne bırakılan oyuncu içinden yere iner ve dışarı itilir; son kotu ve merkeze uzaklığı
  R['kafatasi ustune birakilinca: ayak kotu (tabana gore)'] = f(await pg.evaluate(() => P.y - 1) - isk.y0);
  R['kafatasi ustune birakilinca: merkeze uzaklik'] = f(await pg.evaluate(([x, z]) => Math.hypot(P.x - x, P.z - z), [ax, az]));
  // omurga basamağı (yerel 0, 0; üstü 6.9): üstüne bırakılınca durduğu kot
  await koy(isk.x, isk.z, bx, bz, isk.y0 + 8.5); await sleep(1500);
  R['iskelet omurgasinda ayak kotu (tabana gore; beklenen 6.9)'] = f(await pg.evaluate(() => P.y - 1) - isk.y0);
}
if (isk) {
  // kaburga ayağı (yerel .3, 6; engel .55): dışından yürü
  const [ax, az] = yerel(isk, .3, 6), [bx, bz] = yerel(isk, .3, 10);
  await engele('kaburga ayagi', ax, az, bx, bz);
}
await agac(8, 'kuru agac (Bozkir)');
const kv = D.lm.find(l => l.t == 'caravan');
if (kv) { const [bx, bz] = yerel(kv, 0, 5); await engele('kuyu (engel 1.3)', kv.x, kv.z, bx, bz); }
// vaha gölgeliği (engel 2): dışından yürü; mesa sütunu (engel .6): mesanın üstünde yanından
const D2 = await pg.evaluate(() => ({ vaha: MAP.lm.filter(l => l.t == 'oasis').map(l => [l.x, l.z, l.r])[0],
  sutun: OBS.filter(o => o.r === .6 && MAP.lm.some(l => l.t == 'mesa' && Math.abs(Math.hypot(l.x - o.x, l.z - o.z) - l.r * .45) < .1)).map(o => [o.x, o.z])[0] }));
if (D2.vaha) { const [x, z, r] = D2.vaha, ax = x + Math.cos(.8) * (r + 5), az = z + Math.sin(.8) * (r + 5); await engele('golgelik (engel 2)', ax, az, x + Math.cos(.8) * (r + 10), z + Math.sin(.8) * (r + 10)); }
if (D2.sutun) await engele('mesa sutunu (engel .6)', D2.sutun[0], D2.sutun[1], D2.sutun[0] + 2.6, D2.sutun[1]);
for (const k in R) console.log(k + ':', R[k]);
console.log('sayfa hatası:', errs.length ? errs.slice(0, 5) : 'yok');
await br.close();
