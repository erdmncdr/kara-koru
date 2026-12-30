// Simge yapı parçaları denetimi (dikilitaş, dikili taş, yurt, Ulu Kayın, kervan arabası, kös, palmiye, gözcü kulesi, dev kafatası,
// yıkık sur, devrik kütük, sıçrama taşı): üç diyarda sabit tohumla
// her parçanın yanına gidip iki yandan (biri yapının ortasından bakar: yüz ve kapı görünür) yakın kare, yapı başına bir geniş kare çeker.
// Eski ve yeni derlemede aynı parçalar aynı açıdan çekilir (yerler haritadan ve engel listesinden gelir, yeni koda bağlı değildir).
// node tools/simge-parca-cek.mjs <url> <klasör>   (CHROME: Chrome yolu; test derlemesi VITE_KOPRU=1; url'ye ?eski eklenirse modeller kapalı;
// TUR=gozcu|kafatasi gibi bir düzenli ifade verilirse yalnız o türler çekilir)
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
  ['araba', 'lostcaravan', 2.6, 3.8, [[2, -3]]],
  ['gozcu', 'tower', 12, 7, [[0, 0]]],
  ['kafatasi', 'skeleton', 7.5, 8, [[15, 0]]],
  ['sur', 'wall', 3, 11, [[0, 0]]],
  // tapınak sütunları (sağlam ve kırık), kervansaray kuyusu, dev kaburga (iki yandan birer), vaha gölgeliği, kurgan taşı
  ['kuyu', 'caravan', 2.4, 2.6, [[0, 0]]],
  ['kaburga', 'skeleton', 7, 6, [[.3, 6], [2.6, -6]]],
  ['golgelik', 'oasis', 3, 4, 'golgelik'],
  ['kurgantas', 'kurgan', 3, 1.2, [[0, 0]]]
];
const SEC = process.env.TUR ? new RegExp(process.env.TUR) : null, sec = ad => !SEC || SEC.test(ad); // TUR=gozcu|sur: yalnız bu türler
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
    // Dört Mezar (ilk ikisi ve ortadaki taş), meşaleler (ilk yapınınkiler), mesa sütunları (engel yarıçapı .6, mesa ortasına yakın)
    mezar: MZ.map(g => [g.m.position.x, g.m.position.z, g.i]), mzc: MZC ? [MZC.x, MZC.z] : null,
    mesale: FIRES.filter(f => f.k == 3).map(f => [f.x, f.z]),
    mesasutun: OBS.filter(o => o.r === .6 && MAP.lm.some(l => l.t == 'mesa' && Math.abs(Math.hypot(l.x - o.x, l.z - o.z) - l.r * .45) < .1)).map(o => [o.x, o.z, o.t]),
    // devrik kütük: üç engelli (r .55) dizinin ortadaki engeli ve kütüğün yönü; yanında zeminin eğimi
    kutuk: OBS.filter(o => o.r === .55).reduce((L, o, i, A) => { if (i % 3 == 1 && A[i + 1]) L.push([o.x, o.z, Math.atan2(A[i + 1].x - o.x, A[i + 1].z - o.z), Math.abs(HT(A[i + 1].x, A[i + 1].z) - HT(A[i - 1].x, A[i - 1].z))]); return L; }, []),
    jp: JP.map(p => [p.x, p.z, p.y]),
    // çizim yükü: dünyadaki ağların üçgeni ve çizim çağrısı
    ucgen: (() => { let u = 0, n = 0; WG.traverse(c => { const g = c.geometry; if (!g || !c.visible) return; n++; u += (g.index ? g.index.count : g.attributes.position.count) / 3 * (c.isInstancedMesh ? c.count : 1); }); return { ucgen: u, ag: n }; })(),
    // gözcü kulesi modeli: döşemenin üstü (yukarı bakan yüzlerin alan ağırlıklı kotu, yapı tabanına göre; eski basamak 7,25) ve
    // döşemenin yapı içindeki kapsamı (eski basamak ±2,35)
    kule: (() => {
      const o = MAP.lm.find(l => l.t == 'tower'); let ag = null; WG.traverse(c => { if (c.userData.simge == 'h_kule') ag = c; });
      if (!o || !ag) return null;
      const m = new ag.matrix.constructor(); ag.getMatrixAt(0, m); const e = m.elements, ps = ag.geometry.attributes.position, ix = ag.geometry.index, y0 = HT(o.x, o.z), cs = Math.cos(o.ry || 0), sn = Math.sin(o.ry || 0);
      const nk = i => { const x = ps.getX(i), y = ps.getY(i), z = ps.getZ(i), wx = e[0] * x + e[4] * y + e[8] * z + e[12] - o.x, wy = e[1] * x + e[5] * y + e[9] * z + e[13] - y0, wz = e[2] * x + e[6] * y + e[10] * z + e[14] - o.z; return [wx * cs - wz * sn, wy, wx * sn + wz * cs]; };
      let A = 0, Y = 0, k = [9, -9, 9, -9], ust = -9;
      for (let i = 0; i < ix.count; i += 3) {
        const p = [nk(ix.getX(i)), nk(ix.getX(i + 1)), nk(ix.getX(i + 2))], u = p[1].map((v, j) => v - p[0][j]), w = p[2].map((v, j) => v - p[0][j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(n[0], n[1], n[2]), y = (p[0][1] + p[1][1] + p[2][1]) / 3;
        for (const q of p) ust = Math.max(ust, q[1]);
        if (n[1] / L > .95 && y > 6.6 && y < 7.8 && L > .1) { A += L; Y += y * L; for (const q of p) { k[0] = Math.min(k[0], q[0]); k[1] = Math.max(k[1], q[0]); k[2] = Math.min(k[2], q[2]); k[3] = Math.max(k[3], q[2]); } }
      }
      return { dosemeUstu: +(Y / A).toFixed(3), dosemeKapsami: k.map(v => +v.toFixed(2)), tepe: +ust.toFixed(2) };
    })(),
    simge: (() => { const o = {}; WG.traverse(c => { if (c.userData.simge) o[c.userData.simge] = (o[c.userData.simge] || 0) + c.count * c.geometry.index.count / 3; }); return o; })()
  }));
  rapor[ad] = { ucgen: D.ucgen, simge: D.simge, kule: D.kule };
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
    if (!sec(tad)) continue;
    // sur haritada birkaç yerde: ilk üçü (b, c ekiyle); öbür yapıların ilki
    for (const [k, o] of D.lm.filter(l => l.t == tur).slice(0, tur == 'wall' ? 3 : 1).entries()) {
      const c = Math.cos(o.ry), s = Math.sin(o.ry), ek = k ? 'abc'[k] : '';
      // vaha gölgelikleri: yapı dönmez (ry 0), yerleri vahanın yarıçapına bağlı
      const yerler = yer == 'golgelik' ? [.8, 3.9].map(a => [Math.cos(a) * (o.r + 5), Math.sin(a) * (o.r + 5)]) : yer;
      for (const [n, [x, z]] of yerler.entries()) await cek(tad + ek, n, o.x + x * c + z * s, o.z - x * s + z * c, o.x, o.z, boy, en);
      // sur ve kule yapının ortasında: iki karşı yan daha (surun iki yüzü, kulenin merdiven yüzü)
      // kaburga: omurga boyunca, kuyruktan kafaya (kaburga yayları üst üste) ve tepeden
      if (tur == 'skeleton') {
        const y = await pg.evaluate(([x, z]) => HT(x, z), [o.x, o.z]);
        await koy(o.x, y + 3.5, o.z, o.ry - Math.PI / 2, .25, 24, o.x + c * 3 + s * 8, o.z - s * 3 + c * 8); await kare(`${ad}_${tad}_boyuna`);
        await koy(o.x, y + 3, o.z, o.ry + .9, 1.2, 26, o.x + c * 3 + s * 8, o.z - s * 3 + c * 8); await kare(`${ad}_${tad}_tepe`);
      }
      if (tur == 'wall' || tur == 'tower') for (const [n, a] of [[3, o.ry], [4, o.ry + Math.PI]]) {
        const y = await pg.evaluate(([x, z]) => HT(x, z), [o.x, o.z]);
        await koy(o.x, y + boy * .4, o.z, a, .15, Math.max(boy, en) * 1.5 + 2, o.x + Math.cos(a) * 4.5, o.z - Math.sin(a) * 4.5);
        await kare(`${ad}_${tad}${ek}_${n}`);
      }
      // kule: kahraman döşemede (basamağın üstü tabandan 7,25), merdiven yüzünden ve çaprazdan yakın kare
      if (tur == 'tower') for (const [n, a] of [[5, o.ry + .5], [6, o.ry + 2.4]]) {
        const y = await pg.evaluate(([x, z]) => HT(x, z), [o.x, o.z]);
        await koy(o.x, y + 7.6, o.z, a, .2, 9, o.x, o.z);
        await pg.evaluate(([x, y, z]) => { if (H && H.g) H.g.position.set(x, y, z); }, [o.x + .8, y + 7.25 + .2, o.z + .8]);
        await kare(`${ad}_${tad}${ek}_${n}`);
      }
      await koy(o.x, await pg.evaluate(([x, z]) => HT(x, z), [o.x, o.z]) + 2, o.z, .7, .4, o.r * 1.7 + 8, o.x + o.r * .5, o.z + o.r * .5);
      await kare(`${ad}_${tad}${ek}_genis`, 1200);
    }
  }
  // devrik kütük: merkeze en yakını ve uçları arasında en çok kot farkı olanı (yamaç); kamera kütüğe dik
  if (!i && D.kutuk.length && sec('devrik')) { // yalnız Koru'da (öbür diyarlarda aynı yarıçaplı başka engeller var)
    const yk = D.kutuk.slice().sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0], eg = D.kutuk.slice().sort((a, b) => b[3] - a[3])[0];
    for (const [n, p] of [yk, eg].entries()) await cek('devrik', n, p[0], p[1], p[0] + Math.cos(p[2]) * 3, p[1] - Math.sin(p[2]) * 3, 1.2, 3.4);
  }
  // sıçrama taşı: bir yapınınki (ilk) ve haritaya serpilenlerden biri (son)
  if (sec('sicrama')) for (const [n, p] of (D.jp.length > 1 ? [D.jp[0], D.jp[D.jp.length - 1]] : D.jp).entries()) await cek('sicrama', n, p[0], p[1], p[0], p[1] + 1, 1, 3.3);
  const va = D.lm.find(l => l.t == 'oasis');
  if (va && sec('palmiye')) {
    // ilk sekiz engel vahanın kendi palmiyeleri (yapının parçası; eski ve yeni derlemede aynı yerde), sonrakiler çevreye serpilenler
    // (yerleri rastgele sayı sırasına bağlı: three her yeni nesnede kimlik için Math.random çağırır, sıra derlemeler arasında kayar)
    for (const [n, p] of [D.palm[0], D.palm[5], D.palm.slice(8).sort((a, b) => b[2] - a[2])[0]].entries()) if (p) await cek('palmiye', n, p[0], p[1], va.x, va.z, 7.5, 5);
    await koy(va.x, await pg.evaluate(([x, z]) => HT(x, z), [va.x, va.z]) + 3, va.z, .7, .4, 46, va.x + va.r * 1.2, va.z + va.r * 1.2);
    await kare(`${ad}_palmiye_genis`, 1200);
  }
  if (D.kos[0] && sec('kos')) await cek('kos', 0, D.kos[0][0], D.kos[0][1], D.kos[0][0], D.kos[0][1], 2.6, 2.7);
  // Dört Mezar: iki mezar (halkanın ortasından ve dışından) ve ortadaki taş; meşale: ilk ikisi; mesa sütunları
  if (sec('mezar') && D.mzc) {
    for (const [n, p] of D.mezar.filter(m => m[2] < 9).slice(0, 2).entries()) await cek('mezar', n, p[0], p[1], D.mzc[0], D.mzc[1], 2.2, 2.6);
    await cek('mezartas', 0, D.mzc[0], D.mzc[1], D.mzc[0], D.mzc[1] + 1, 2.6, 1.2);
    await koy(D.mzc[0], await pg.evaluate(([x, z]) => HT(x, z), D.mzc) + 1.5, D.mzc[1], .7, .45, 26, D.mzc[0] + 2, D.mzc[1] + 2); await kare(`${ad}_mezar_genis`, 1200);
  }
  if (sec('mesale')) for (const [n, p] of D.mesale.slice(0, 2).entries()) await cek('mesale', n, p[0], p[1], p[0], p[1] + 1, 2.4, 1);
  if (sec('mesasutun')) for (const [n, p] of D.mesasutun.slice(0, 3).entries()) await cek('mesasutun', n, p[0], p[1], p[0], p[1] + 1, 3.4, 1.4);
  // tapınak sütunları (alt basamağın üstünde, 1.7): dışarıdan bakılır (ortadan bakınca kamera tapınağın içinde kalır); kahraman basamakta
  const tp = D.lm.find(l => l.t == 'temple');
  if (tp && sec('sutun')) {
    const c = Math.cos(tp.ry), s = Math.sin(tp.ry), y0 = await pg.evaluate(([x, z]) => HT(x, z), [tp.x, tp.z]);
    for (const [n, [x, z]] of [[-5.4, 5.4], [5.4, 5.4], [-5.4, -5.4], [5.4, -5.4]].entries()) {
      const px = tp.x + x * c + z * s, pz = tp.z - x * s + z * c, a = Math.atan2(px - tp.x, pz - tp.z) + .5, kx = tp.x + (x * c + z * s) * .72, kz = tp.z + (-x * s + z * c) * .72;
      await koy(px, y0 + 3, pz, a, .2, 8, kx, kz); await pg.evaluate(([x, y, z]) => { if (H && H.g) H.g.position.set(x, y, z); }, [kx, y0 + 1.9, kz]);
      await kare(`${ad}_sutun${n}_1`);
    }
    await koy(tp.x, y0 + 3, tp.z, tp.ry + .6, .35, 26, tp.x, tp.z + 40); await kare(`${ad}_sutun_genis`, 1200);
  }
  await pg.evaluate(() => { S = 'play'; window.__kam = null; });
}
fs.writeFileSync(`${out}/rapor.json`, JSON.stringify(rapor, null, 1));
for (const ad in rapor) console.log(ad, JSON.stringify(rapor[ad]));
console.log('sayfa hatası / model uyarısı:', errs.length ? errs.slice(0, 8) : 'yok');
await br.close();
