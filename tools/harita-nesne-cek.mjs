// Harita süsleri denetimi (kaya, mezar taşı, çit, fener, agav, kaya kulesi, kütük, mantar, kemik): üç diyarda sabit tohumla her türün merkeze en yakın
// örneğinin yanına gidip iki açıdan kare çeker, diyar başına bir geniş kare alır; tür başına örnek ve üçgen sayısını, çizim çağrısını
// ve 120 karelik ortalama kare süresini yazar. Eski ve yeni derlemede aynı örnekler aynı açıdan çekilir (yer tohumdan gelir).
// node tools/harita-nesne-cek.mjs <url> <klasör>   (CHROME: Chrome yolu; OLC=1: kare hızı sınırı kalkar, kare süresi çizim yükünü gösterir;
// KALITE=0|1|2 (varsayılan 2) · HIZ=1: yakın kareler atlanır, yalnız döküm ve ölçüm; url'ye ?eski eklenirse modeller kapalı)
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'].concat(process.env.OLC ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []) });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
await pg.addInitScript(q => {
  Element.prototype.requestPointerLock = function () {};
  localStorage.setItem('kk_set', JSON.stringify({ q })); localStorage.setItem('kk_tut', '1');
  let s = 99; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 };
  window.__tohum = n => { s = n };
}, +(process.env.KALITE ?? 2));
const errs = []; pg.on('pageerror', e => errs.push(e.message));
pg.on('console', m => { if (m.type() == 'warning' && /model/i.test(m.text())) errs.push(m.text()); });
await pg.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu', null, { timeout: 90000 });
await pg.addStyleTag({ content: '#tip{display:none!important}' });
await pg.evaluate(() => { window.__tohum(7); start(); P.inv = 1e9 });
await sleep(6000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(2000);
const temizle = () => pg.evaluate(() => { for (const e of E) e.hp = 0; spT = 1e9; P.inv = 1e9; P.xp = 0; P.need = 1e9; });
// kamera oyuncunun arkasında (sin yaw, cos yaw) yönünde durur; cd kamera uzaklığı
const koy = (x, z, yw, pt, cd) => pg.evaluate(([x, z, yw, pt, cd]) => {
  SET.cd = cd; P.x = x; P.z = z; P.vx = P.vz = 0; P.y = HT(x, z) + .2; FX = P.x; FZ = P.z; FY = P.y; yaw = yawT = yw; pit = pitT = pt;
  if (H && H.g) H.g.position.set(x, P.y, z); // oyun dururken kahraman kendiliğinden taşınmaz: boy ölçüsü olsun diye yanına konur
}, [x, z, yw, pt, cd]);
const kare = async (ad, bekle = 1200) => { await sleep(bekle); await pg.screenshot({ path: `${out}/${ad}.png` }); };
// türler: [ad, eski geometrinin anahtarı]
const TUR = [
  [['kaya', /^rk_moss1$/], ['kayabuyuk', /^rk_moss7$/], ['kutuk', /^stump$/], ['mantar', /^msh0$/], ['kuruagac', /^rt_dead1$/], ['isikmantar', /^msh1$/], ['billur', /^cry$/]],
  [['kaya', /^rk_red1$/], ['kayabuyuk', /^rk_red7$/], ['kayadere', /^rk_red3$/], ['cikinti', /^outcrop$/], ['kule', /^spire1$/], ['agav', /^agave$/], ['kemik0', /^bone0$/], ['kemik1', /^bone1$/], ['kuruagac', /^rt_dead1$/], ['kuruagac4', /^rt_dead4$/]],
  [['kaya', /^rk_dark1$/], ['kayabuyuk', /^rk_dark7$/], ['mezar0', /^tomb0$/], ['mezar1', /^tomb1$/], ['mezar2', /^tomb2$/], ['cit', /^fence$/], ['fener', /^lantern$/], ['mantar', /^msh0$/], ['kemik0', /^bone0$/], ['kemik1', /^bone1$/], ['kuruagac', /^rt_dead1$/], ['kuruagac4', /^rt_dead4$/]]
];
const EGIM = /^(kutuk|mantar|kemik0|kemik1|kuruagac|kuruagac4)$/;
const SEC = process.env.TUR ? new RegExp(process.env.TUR) : null; // TUR=kuruagac: yalnız bu türlerin yakın kareleri (döküm hepsinin)
const rapor = {};
for (const [i, ad] of [[0, 'koru'], [1, 'bozkir'], [2, 'mezarlik']]) {
  if (i) {
    await pg.evaluate(([i, ad]) => { window.__tohum(7 + i); P.stage = i; P.map = ad; setupStage(); }, [i, ad]);
    await sleep(5000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(3000);
  } else await sleep(1500);
  await temizle(); await sleep(1200);
  // oyun mantığı durur (düşman, olay, alan kilidi oyuncuyu oynatmasın); kamera ve çizim sürer
  await pg.evaluate(() => { for (const e of E) e.hp = 0; S = 'cek'; });
  // örnekli ağların dökümü: anahtar başına örnek, üçgen, parça sayısı ve örneklerin yeri
  const dok = await pg.evaluate(() => {
    const o = {}; let top = 0, cag = 0;
    WG.traverse(c => {
      if (!c.isInstancedMesh) return;
      const g = c.geometry, k = g.userData && g.userData.key || '?', ucg = (g.index ? g.index.count : g.attributes.position.count) / 3;
      const e = o[k] || (o[k] = { ornek: 0, ucgen: 0, parca: 0, tekUcgen: [], doku: !!c.material.map, ciftYuz: c.material.side == 2, golge: c.castShadow, yer: [] });
      e.ornek += c.count; e.ucgen += c.count * ucg; e.parca++; if (!e.tekUcgen.includes(ucg)) e.tekUcgen.push(ucg); top += c.count * ucg; cag++;
      if (!g.boundingBox) g.computeBoundingBox();
      e.kutu = [g.boundingBox.min.toArray().map(v => +v.toFixed(2)), g.boundingBox.max.toArray().map(v => +v.toFixed(2))];
      const a = c.instanceMatrix.array;
      for (let n = 0; n < c.count; n++) { const q = n * 16; e.yer.push([a[q + 12], a[q + 13], a[q + 14], Math.hypot(a[q], a[q + 1], a[q + 2]), Math.atan2(a[q + 8], a[q + 10])]); }
    });
    return { o, top, cag };
  });
  const R0 = { toplamUcgen: dok.top, parca: dok.cag, tur: {} };
  for (const [tad, re] of TUR[i]) {
    const k = Object.keys(dok.o).find(k => re.test(k)); if (!k) { R0.tur[tad] = null; continue; }
    const e = dok.o[k];
    R0.tur[tad] = { anahtar: k, ornek: e.ornek, ucgen: e.ucgen, parca: e.parca, tekUcgen: e.tekUcgen, doku: e.doku, ciftYuz: e.ciftYuz, golge: e.golge, kutu: e.kutu };
    // merkeze en yakın (ama doğuş alanının dışındaki) örnek
    const y = e.yer.filter(p => Math.hypot(p[0], p[2]) > 14).sort((a, b) => Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2]))[0]; if (!y) continue;
    // (kaya kulesinin eski ağı boş: kutusu yok; tasarım ölçüsü kullanılır)
    const [x, , z, s, ry] = y, boy = ((e.kutu[1][1] - e.kutu[0][1]) || 9) * s, gen = (Math.max(e.kutu[1][0] - e.kutu[0][0], e.kutu[1][2] - e.kutu[0][2]) || 3.1) * s;
    const cd = Math.min(16, Math.max(4.5, Math.max(boy, gen) * 1.5 + 2)), yan = gen / 2 + 1.1;
    // oyuncu nesnenin yanında (bakışa dik), kamera nesnenin önünde: iki açı (ön ve yandan-arkadan)
    const cekme = process.env.HIZ || SEC && !SEC.test(tad);
    if (!cekme) for (const [n, a] of [[1, ry], [2, ry + 2.3]]) {
      await koy(x + Math.cos(a) * yan, z - Math.sin(a) * yan, a, .28, cd);
      await kare(`${ad}_${tad}_${n}`, 900);
    }
    R0.tur[tad].ornekYeri = [+x.toFixed(1), +z.toFixed(1), +s.toFixed(2)];
    // yamaçtaki örnek (EGIM'deki türler): zemini en eğimli yerdeki örnek, tabanın yere oturuşu için tek kare
    if (!cekme && EGIM.test(tad)) {
      const eg = await pg.evaluate(L => L.map(p => Math.hypot(HT(p[0] + .6, p[2]) - HT(p[0] - .6, p[2]), HT(p[0], p[2] + .6) - HT(p[0], p[2] - .6)) / 1.2), e.yer);
      const j = eg.indexOf(Math.max(...eg)), [ex, , ez, es, ery] = e.yer[j];
      await koy(ex + Math.cos(ery) * yan, ez - Math.sin(ery) * yan, ery, .2, cd);
      await kare(`${ad}_${tad}_e`, 900);
      R0.tur[tad].egimli = [+ex.toFixed(1), +ez.toFixed(1), +es.toFixed(2), +eg[j].toFixed(2)];
    }
  }
  // geniş kare ve çizim yükü (sabit bakış)
  await koy(14, 14, .6, .45, 14); await kare(`${ad}_genis`, 1500);
  await koy(-30, 22, 2.2, .2, 14); await kare(`${ad}_genis2`, 1500);
  await koy(14, 14, .6, .45, 14); await pg.evaluate(() => { S = 'play' }); await temizle(); await sleep(800);
  R0.kareMs = +(await pg.evaluate(() => new Promise(res => {
    // her karenin sonunda GPU'nun bitirmesi beklenir (tek piksel okuma): sınır kalkınca süre çizim yükünü göstersin
    // oyunun kendi kare sınırı (SET.fps) ölçüm boyunca kapatılır: her tarayıcı karesi bir oyun karesi olsun
    const gl = R.getContext(), px = new Uint8Array(4), fps = SET.fps; SET.fps = 0;
    let n = 0, t0 = 0; const f = () => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); if (!n) t0 = t; if (++n > 120) { SET.fps = fps; res((t - t0) / 120); } else requestAnimationFrame(f); }; requestAnimationFrame(f);
  }))).toFixed(2);
  // bu bakışta kırpmadan geçen örnekli bitki/süs parçaları (görünür ve küresi görüş kesiğinde)
  R0.gorunenParca = await pg.evaluate(() => {
    // görüş kesiği düzlemleri (izdüşüm × görüş matrisinden); küre: three'nin kırpmada kullandığı (örnekli ağın kendi küresi)
    const m = new cam.matrixWorld.constructor().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, D = [];
    for (const [i, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const p = [m[3] + sg * m[i], m[7] + sg * m[4 + i], m[11] + sg * m[8 + i], m[15] + sg * m[12 + i]], l = Math.hypot(p[0], p[1], p[2]); D.push(p.map(v => v / l)); }
    let n = 0, u = 0;
    WG.traverse(c => {
      if (!c.isInstancedMesh || !c.visible) return;
      if (c.boundingSphere === null) c.computeBoundingSphere();
      const b = c.boundingSphere, q = b.center;
      if (D.every(p => p[0] * q.x + p[1] * q.y + p[2] * q.z + p[3] > -b.radius)) { n++; u += c.count * (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; }
    });
    return { parca: n, ucgen: u };
  });
  rapor[ad] = R0;
}
fs.writeFileSync(`${out}/rapor.json`, JSON.stringify(rapor, null, 1));
for (const ad in rapor) {
  const r = rapor[ad];
  console.log(`${ad}: örnekli toplam ${r.toplamUcgen} üçgen, ${r.parca} parça; görüşte ${r.gorunenParca.parca} parça ${r.gorunenParca.ucgen} üçgen; kare ${r.kareMs} ms`);
  for (const t in r.tur) { const e = r.tur[t]; console.log('  ', t, e ? `${e.anahtar}: ${e.ornek} örnek × ${e.tekUcgen.join('/')} = ${e.ucgen} üçgen, ${e.parca} parça, doku ${e.doku}, çift yüz ${e.ciftYuz}, gölge ${e.golge}, kutu ${JSON.stringify(e.kutu)}` : 'yok'); }
}
console.log('sayfa hatası / model uyarısı:', errs.length ? errs.slice(0, 8) : 'yok');
await br.close();
