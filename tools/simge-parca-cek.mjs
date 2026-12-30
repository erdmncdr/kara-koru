// Simge yapı parçaları denetimi (dikilitaş, dikili taş, yurt, Ulu Kayın, kervan arabası, kös, palmiye): üç diyarda sabit tohumla
// her parçanın yanına gidip iki yandan (biri yapının ortasından bakar: yüz ve kapı görünür) yakın kare, yapı başına bir geniş kare çeker.
// Eski ve yeni derlemede aynı parçalar aynı açıdan çekilir (yerler haritadan ve engel listesinden gelir, yeni koda bağlı değildir).
// node tools/simge-parca-cek.mjs <url> <klasör>   (CHROME: Chrome yolu; test derlemesi VITE_KOPRU=1; url'ye ?eski eklenirse modeller kapalı)
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
await pg.addInitScript(() => {
  Element.prototype.requestPointerLock = function () {};
  localStorage.setItem('kk_set', JSON.stringify({ q: 2 })); localStorage.setItem('kk_tut', '1');
  let s = 99; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 };
  window.__tohum = n => { s = n };
});
const errs = []; pg.on('pageerror', e => errs.push(e.message));
pg.on('console', m => { if (m.type() == 'warning' && /model/i.test(m.text())) errs.push(m.text()); });
await pg.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu', null, { timeout: 90000 });
await pg.addStyleTag({ content: '#tip{display:none!important}' });
await pg.evaluate(() => { window.__tohum(7); start(); P.inv = 1e9 });
await sleep(6000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(2000);
// kamera (sin yaw, cos yaw) yönünde cd uzakta durur, (x, y, z) noktasına bakar; kahramanın gövdesi boy ölçüsü olsun diye (kx, kz)'ye konur.
// Oyunun kamerası engele ve en çok uzaklığa takılır (yakın parçada içine girer, Ulu Kayın kareye sığmaz): çizimden hemen önce
// kamera elle yerine konur. Oyuncu parçanın yerinde durur (gölge ve uzaklık kırpması oraya göre)
await pg.evaluate(() => {
  const r0 = R.render.bind(R);
  R.render = (s, c) => { const k = window.__kam; if (k && c === cam) { c.position.set(k[0], k[1], k[2]); c.lookAt(k[3], k[4], k[5]); c.updateMatrixWorld(true); } r0(s, c); };
});
const koy = (x, y, z, yw, pt, cd, kx, kz) => pg.evaluate(([x, y, z, yw, pt, cd, kx, kz]) => {
  P.x = FX = x; P.z = FZ = z; P.vx = P.vz = 0; P.y = FY = HT(x, z) + .2; yaw = yawT = yw; pit = pitT = pt;
  const ky = Math.max(y + Math.sin(pt) * cd, HT(x + Math.sin(yw) * Math.cos(pt) * cd, z + Math.cos(yw) * Math.cos(pt) * cd) + 1);
  window.__kam = [x + Math.sin(yw) * Math.cos(pt) * cd, ky, z + Math.cos(yw) * Math.cos(pt) * cd, x, y, z];
  if (H && H.g) H.g.position.set(kx, HT(kx, kz) + .2, kz);
}, [x, y, z, yw, pt, cd, kx, kz]);
const kare = async (ad, bekle = 900) => { await sleep(bekle); await pg.screenshot({ path: `${out}/${ad}.png` }); };
// tür: [ad, yapı türü, boy, en, parçanın yapı içindeki yerleri (yapı merkezine göre, dönüşten önce)]
const halka = (n, r, f, sec) => sec.map(i => [Math.cos(i / n * 6.283 + f) * r, Math.sin(i / n * 6.283 + f) * r]);
const TUR = [
  ['menhir', 'stones', 2.8, 1.1, halka(9, 7.5, 0, [0, 4])],
  ['yurt', 'camp', 3.8, 6.5, halka(3, 8.6, .5, [0, 1])],
  ['kayin', 'bigtree', 24, 20, [[0, 0]]],
  ['dikilitas', 'obelisk', 10.5, 2.6, halka(3, 5, .5, [0, 1])],
  ['araba', 'lostcaravan', 2.6, 3.8, [[2, -3]]]
];
const rapor = {};
for (const [i, ad] of [[0, 'koru'], [1, 'bozkir'], [2, 'mezarlik']]) {
  if (i) {
    await pg.evaluate(([i, ad]) => { window.__tohum(7 + i); P.stage = i; P.map = ad; setupStage(); }, [i, ad]);
    await sleep(5000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(3000);
  } else await sleep(1500);
  await pg.evaluate(() => { for (const e of E) e.hp = 0; spT = 1e9; P.inv = 1e9; P.xp = 0; P.need = 1e9; }); await sleep(1200);
  await pg.evaluate(() => { for (const e of E) e.hp = 0; S = 'cek'; }); // oyun mantığı durur; kamera ve çizim sürer
  const D = await pg.evaluate(() => ({
    lm: MAP.lm.map(o => ({ t: o.t, x: o.x, z: o.z, ry: o.ry || 0, r: o.r })),
    palm: OBS.filter(o => o.r == .45).map(o => [o.x, o.z, o.t]),
    kos: KS.map(k => [k.m.position.x, k.m.position.z]),
    // çizim yükü: dünyadaki ağların üçgeni ve çizim çağrısı
    ucgen: (() => { let u = 0, n = 0; WG.traverse(c => { const g = c.geometry; if (!g || !c.visible) return; n++; u += (g.index ? g.index.count : g.attributes.position.count) / 3 * (c.isInstancedMesh ? c.count : 1); }); return { ucgen: u, ag: n }; })(),
    simge: (() => { const o = {}; WG.traverse(c => { if (c.userData.simge) o[c.userData.simge] = (o[c.userData.simge] || 0) + c.count * c.geometry.index.count / 3; }); return o; })()
  }));
  rapor[ad] = { ucgen: D.ucgen, simge: D.simge };
  const cek = async (tad, n, px, pz, cx, cz, boy, en) => {
    const y = await pg.evaluate(([x, z]) => HT(x, z), [px, pz]);
    // ortadan bakış (ortadaki parçada +z'den), sonra dışarıdan çapraz
    const a0 = Math.hypot(cx - px, cz - pz) > .5 ? Math.atan2(cx - px, cz - pz) : 0, cd = Math.max(4.5, Math.max(boy, en) * 1.5 + 2), yan = Math.min(en / 2, 4) + 1.1;
    for (const [k, a] of [[1, a0], [2, a0 + 2.3]]) {
      await koy(px, y + boy * .4, pz, a, boy > 8 ? .12 : .22, cd, px + Math.cos(a) * yan, pz - Math.sin(a) * yan);
      await kare(`${ad}_${tad}${n}_${k}`);
    }
  };
  for (const [tad, tur, boy, en, yer] of TUR) {
    const o = D.lm.find(l => l.t == tur); if (!o) continue;
    const c = Math.cos(o.ry), s = Math.sin(o.ry);
    for (const [n, [x, z]] of yer.entries()) await cek(tad, n, o.x + x * c + z * s, o.z - x * s + z * c, o.x, o.z, boy, en);
    await koy(o.x, await pg.evaluate(([x, z]) => HT(x, z), [o.x, o.z]) + 2, o.z, .7, .4, o.r * 1.7 + 8, o.x + o.r * .5, o.z + o.r * .5);
    await kare(`${ad}_${tad}_genis`, 1200);
  }
  const va = D.lm.find(l => l.t == 'oasis');
  if (va) {
    // ilk sekiz engel vahanın kendi palmiyeleri (yapının parçası; eski ve yeni derlemede aynı yerde), sonrakiler çevreye serpilenler
    // (yerleri rastgele sayı sırasına bağlı: three her yeni nesnede kimlik için Math.random çağırır, sıra derlemeler arasında kayar)
    for (const [n, p] of [D.palm[0], D.palm[5], D.palm.slice(8).sort((a, b) => b[2] - a[2])[0]].entries()) if (p) await cek('palmiye', n, p[0], p[1], va.x, va.z, 7.5, 5);
    await koy(va.x, await pg.evaluate(([x, z]) => HT(x, z), [va.x, va.z]) + 3, va.z, .7, .4, 46, va.x + va.r * 1.2, va.z + va.r * 1.2);
    await kare(`${ad}_palmiye_genis`, 1200);
  }
  if (D.kos[0]) await cek('kos', 0, D.kos[0][0], D.kos[0][1], D.kos[0][0], D.kos[0][1], 2.6, 2.7);
  await pg.evaluate(() => { S = 'play'; window.__kam = null; });
}
fs.writeFileSync(`${out}/rapor.json`, JSON.stringify(rapor, null, 1));
for (const ad in rapor) console.log(ad, JSON.stringify(rapor[ad]));
console.log('sayfa hatası / model uyarısı:', errs.length ? errs.slice(0, 8) : 'yok');
await br.close();
