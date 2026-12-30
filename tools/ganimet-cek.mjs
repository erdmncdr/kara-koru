// Ganimet denetimi (kristal, altın, gümüş, kalp, anahtar): Koru (alacakaranlık) ve Mezarlık'ta (gece) her türü kahramanın yanına
// sıra hâlinde dizip iki dönüş açısından yakın kare çeker; ardından 170 parçalık karışık yığın kurup geniş kare alır, ganimet
// ağlarının üçgen dökümünü ve kare süresini yazar. Eski ve yeni derlemede aynı tohum, aynı yer, aynı bakış.
// node tools/ganimet-cek.mjs <url> <klasör> [kalite=2]   (CHROME: Chrome yolu; OLC=1: kare hızı sınırı kalkar, 120 karelik süre ölçülür;
// HIZ=1: yakın kareler atlanır; url'ye ?eski eklenirse modeller kapalı)
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out, kalite = '2'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'].concat(process.env.OLC ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []) });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
await pg.addInitScript(q => {
  Element.prototype.requestPointerLock = function () {};
  localStorage.setItem('kk_set', JSON.stringify({ q })); localStorage.setItem('kk_tut', '1');
  let s = 99; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 };
  window.__tohum = n => { s = n };
}, +kalite);
const errs = []; pg.on('pageerror', e => errs.push(e.message));
pg.on('console', m => { if (m.type() == 'warning' && /model/i.test(m.text())) errs.push(m.text()); });
await pg.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu', null, { timeout: 90000 });
await pg.addStyleTag({ content: '#tip,#tt,#ov{display:none!important}' });
await pg.evaluate(() => { window.__tohum(7); start(); P.inv = 1e9; P.need = 1e12; });
await sleep(6000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(2000);
const temizle = () => pg.evaluate(() => { for (const e of E) { e.m.position.x += 600; e.hp = 0; } for (const o of G) o.c = 1; spT = 1e9; P.inv = 1e9; P.xp = 0; P.need = 1e12; P.hp = P.mh; });
// kamera oyuncunun arkasında (sin yaw, cos yaw) yönünde durur; cd kamera uzaklığı
const koy = (x, z, yw, pt, cd) => pg.evaluate(([x, z, yw, pt, cd]) => {
  SET.cd = cd; P.x = x; P.z = z; P.vx = P.vz = 0; P.y = HT(x, z) + .2; FX = P.x; FZ = P.z; FY = P.y; yaw = yawT = yw; pit = pitT = pt;
  if (H && H.g) H.g.position.set(x, P.y, z);
}, [x, z, yw, pt, cd]);
const kare = async (ad, bekle = 900) => { await sleep(bekle); await pg.screenshot({ path: `${out}/${ad}.png` }); };
// ganimet ağları: sahnenin doğrudan çocuğu, G_CAP (320) örnek sığalı, kırpmasız örnekli ağlar
const dokum = () => pg.evaluate(() => {
  const o = []; let top = 0;
  for (const c of sc.children) {
    if (!c.isInstancedMesh || c.frustumCulled || c.instanceMatrix.count != 320) continue;
    const g = c.geometry, u = (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (c.count) o.push({ ad: c.name || '', ornek: c.count, tekUcgen: u, ucgen: c.count * u, doku: !!c.material.map, tur: c.material.type });
    top += c.count * u;
  }
  return { top, o, yerde: G.filter(g => !g.c).length };
});
const YAW = .6, YER = { koru: [-30, 22], mezarlik: [20, 20] };
// yakın karede ot ve çiçek gizlenir (ganimetin önünü kapatmasın); yığın karesinde yerinde
const ot = gor => pg.evaluate(gor => WG.traverse(c => { if (c.isInstancedMesh && /^(rg_|fern|flw)/.test(c.geometry.userData && c.geometry.userData.key || '')) c.visible = gor; }) || (GF && GF.m && (GF.m.visible = gor)), gor);
const rapor = {};
for (const [i, ad] of [[0, 'koru'], [2, 'mezarlik']]) {
  const [X0, Z0] = YER[ad];
  if (i) {
    await pg.evaluate(([i, ad]) => { window.__tohum(7 + i); P.stage = i; P.map = ad; setupStage(); }, [i, ad]);
    await sleep(5000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(3000);
  } else await sleep(1500);
  // Mezarlık: mahzen mührü hemen kırılır (alan kilidi oyuncuyu geri çekmesin, olay düşmanı doğmasın)
  await pg.evaluate(() => { if (P.mz && !P.mz.open) P.mz.kills = P.mz.need; }); await sleep(500);
  await temizle(); await sleep(600);
  const R0 = rapor[ad] = {};
  if (!process.env.HIZ) {
    // 1) sıra: oyuncu uzakta (çekim alanı dışında) iken düşer, yere iner; sonra oyun mantığı durur, kahraman ve kamera yanına gelir
    await koy(X0 + 40, Z0 + 40, YAW, .3, 5); await sleep(300);
    await pg.evaluate(([x, z, yw]) => {
      const fx = -Math.sin(yw), fz = -Math.cos(yw), sx = -fz, sz = fx; // ileri ve sağ
      const L = [['xp', 1, 1], ['xp', 5, 6], ['au', 1, 1], ['au', 5, 6], ['sv', 1, 1], ['hl', 1, 1], ['ky', 1, 1]];
      L.forEach(([ty, v, mg], k) => {
        const d = (k - (L.length - 1) / 2) * 1.5, px = x + fx * 2.2 + sx * d, pz = z + fz * 2.2 + sz * d;
        drop(px, pz, ty, v);
        const o = G[G.length - 1]; o.sira = k + 1;
        if (mg > 1) { o.mg = mg; o.m.scale.setScalar(birlesOlcek(mg)); }
      });
    }, [X0, Z0, YAW]);
    await sleep(500); await ot(false);
    const sx = Math.cos(YAW), sz = -Math.sin(YAW);
    // kahraman sıranın sol ucuna konur (boy ölçüsü); kamera sıranın ortasına bakar
    const kahraman = d => pg.evaluate(([x, z]) => { if (H && H.g) H.g.position.set(x, HT(x, z) + .2, z); }, [X0 - Math.sin(YAW) * 2.2 + sx * d, Z0 - Math.cos(YAW) * 2.2 + sz * d]);
    for (const [n, rot] of [[1, .45], [2, 1.35]]) {
      await pg.evaluate(rot => { S = 'cek'; for (const o of G) if (o.sira) { o.m.rotation.set(0, rot, 0); o.om = 99; } gSync(); }, rot);
      await koy(X0, Z0, YAW, .42, 5.2); await kahraman(-5.6);
      await kare(`${ad}_sira${n}`, 900);
    }
    // yakın: sıranın iki yarısı
    await koy(X0 + sx * -2.3, Z0 + sz * -2.3, YAW, .3, 1.6); await kahraman(-5.6); await kare(`${ad}_yakin1`, 900);
    await koy(X0 + sx * 2.6, Z0 + sz * 2.6, YAW, .3, 1.6); await kahraman(-5.6); await kare(`${ad}_yakin2`, 900);
    // yüzden: sikkenin ve anahtarın yüzü kameraya dönük
    await pg.evaluate(() => { for (const o of G) if (o.sira) o.m.rotation.set(0, .6, 0); gSync(); }); await kare(`${ad}_yakin3`, 300);
    await ot(true);
    await pg.evaluate(() => { S = 'play' });
    await koy(X0 + 40, Z0 + 40, YAW, .3, 5);
    await temizle(); await sleep(500);
  }
  // 2) yığın: 170 parça, .95 aralıklı dama (aynı türden komşular birleşme yarıçapının dışında), çekim alanının (6) dışında
  await koy(X0, Z0, YAW, .5, 11); await sleep(300);
  await pg.evaluate(([x, z, yw]) => {
    const fx = -Math.sin(yw), fz = -Math.cos(yw), sx = -fz, sz = fx;
    let n = 0;
    for (let r = 0; r < 14 && n < 170; r++) for (let c = 0; c < 13 && n < 170; c++) {
      const ty = n == 84 ? 'ky' : (r + c) % 2 == 0 ? 'xp' : n % 31 == 5 ? 'hl' : r % 2 ? 'sv' : 'au';
      drop(x + fx * (7.5 + r * .95) + sx * (c - 6) * .95, z + fz * (7.5 + r * .95) + sz * (c - 6) * .95, ty, 1); n++;
    }
  }, [X0, Z0, YAW]);
  await sleep(1200);
  R0.yigin = await dokum();
  R0.cizim = await pg.evaluate(() => new Promise(res => { requestAnimationFrame(() => { R.info.autoReset = false; R.info.reset(); const f = () => { if (!R.info.render.calls) return requestAnimationFrame(f); const o = { ucgen: R.info.render.triangles, cagri: R.info.render.calls }; R.info.autoReset = true; res(o); }; requestAnimationFrame(f); }); }));
  await kare(`${ad}_yigin`, 300);
  if (process.env.OLC) {
    R0.kareMs = []; R0.cpuMs = [];
    for (let k = 0; k < 2; k++) {
      await pg.evaluate(() => { P.inv = 1e9; P.hp = P.mh; spT = 1e9; for (const e of E) e.hp = 0; });
      const o = await pg.evaluate(() => new Promise(res => {
        // her karenin sonunda GPU'nun bitirmesi beklenir (tek piksel okuma); oyunun kendi kare sınırı ölçüm boyunca kapalı
        const gl = R.getContext(), px = new Uint8Array(4), fps = SET.fps; SET.fps = 0;
        let n = 0, t0 = 0; const f = () => {
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); if (!n) t0 = t;
          if (++n > 120) {
            SET.fps = fps; const c = [];
            // elle 120 adım: salt güncelleme + çizim (gl.finish ile)
            for (let i = 0; i < 120; i++) { const a = performance.now(); upd(1 / 60); sc.updateMatrixWorld(); R.render(sc, cam); gl.finish(); c.push(performance.now() - a); P.inv = 1e9; P.xp = 0; }
            res({ kare: (t - t0) / 120, cpu: c.reduce((x, y) => x + y, 0) / c.length, yerde: G.filter(g => !g.c).length });
          } else requestAnimationFrame(f);
        }; requestAnimationFrame(f);
      }));
      R0.kareMs.push(+o.kare.toFixed(2)); R0.cpuMs.push(+o.cpu.toFixed(2)); R0.yerdeSon = o.yerde;
    }
  }
  await temizle(); await sleep(400);
}
fs.writeFileSync(`${out}/rapor.json`, JSON.stringify(rapor, null, 1));
for (const ad in rapor) {
  const r = rapor[ad];
  console.log(`${ad}: yerde ${r.yigin.yerde} parça, ganimet ${r.yigin.top} üçgen; sahne ${r.cizim.ucgen} üçgen ${r.cizim.cagri} çağrı` + (r.kareMs ? `; kare ${r.kareMs.join(' / ')} ms, güncelleme+çizim ${r.cpuMs.join(' / ')} ms (sonda yerde ${r.yerdeSon})` : ''));
  for (const e of r.yigin.o) console.log('  ', `${e.ad} ${e.ornek} × ${e.tekUcgen} = ${e.ucgen} üçgen, doku ${e.doku}, ${e.tur}`);
}
console.log('sayfa hatası / model uyarısı:', errs.length ? errs.slice(0, 8) : 'yok');
await br.close();
