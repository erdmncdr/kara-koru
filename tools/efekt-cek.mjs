// Silah efekti çekimi: her silahı tek başına verir, çevreye 12 ölümsüz düşman koyar, oyun döngüsünü durdurup kareleri elle
// adımlar (1/60 sn) ve atış anından sonraki altı kareyi çeker (2, 5, 8, 12, 17, 25. adım); silah başına 3×2'lik bir tablo yazar.
// node tools/efekt-cek.mjs <url> <klasör> <kalite 0|1|2> <diyar 0|1|2> <hepsi | silah,silah | karma | olc>
//   karma: altı silah + 100 düşman, tam ekran altı kare · olc: aynı sahnede 300 güncelleme ve 240 güncelleme+çizim adımının süresi
//   olum: 12 düşman (ikisi seçkin) aynı anda ölür · olumcok: 60 düşman aynı karede ölür · seviye: seviye atlama anı · hasar: darbe alma anı
//   kalkan: Kalkan dalgası · kapan: Kapan'ın gövdesi ve patlaması · q0: mermiler havadayken kalite 0'a iner · olc2: olc + girdap, kapan, şok dalgası ve sürekli ölen düşman
//   (OLC=1: kare sınırı kalkar). CHROME: Chrome yolu; test derlemesi (VITE_KOPRU=1) gerekir.
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out, kalite = '2', diyar = '0', mod = 'hepsi'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'].concat(process.env.OLC ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []) });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.addInitScript(q => {
  Element.prototype.requestPointerLock = function () {};
  localStorage.setItem('kk_tut', '1'); localStorage.setItem('kk_set', JSON.stringify({ q, bl: 1 })); localStorage.setItem('kk_ci', '0');
  let s = 99; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  window.__tohum = n => { s = n };
}, +kalite);
await pg.goto(url, { waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => typeof S !== 'undefined' && S === 'menu', null, { timeout: 90000 });
// gölgelendirici ön derlemesi bitsin: yoksa 'program' sayımı ön derlemenin kalanını efekt derlemesi sanır
await pg.waitForFunction(() => warmMs != null && !WARMG, null, { timeout: 60000 }).catch(() => {});
await pg.evaluate(() => { window.__tohum(7); start(); P.inv = 1e9; P.need = 1e12; });
await sleep(5000); await pg.evaluate(() => { if (S === 'ready') goReady(); }); await sleep(1500);
if (+diyar) {
  await pg.evaluate(([i, ad]) => { window.__tohum(7 + i); P.stage = i; P.map = ad; setupStage(); }, [+diyar, ['koru', 'bozkir', 'mezarlik'][+diyar]]);
  await sleep(5000); await pg.evaluate(() => { if (S === 'ready') goReady() }); await sleep(3000);
}
await pg.addStyleTag({ content: '#tip,#tt,#ov,#hud,#wls,.mb,#joy,.dnum{display:none!important}' });
const prog0 = await pg.evaluate(() => { window.__p0 = new Set(R.info.programs.map(p => p.cacheKey)); return R.info.programs.length; });
if (process.env.PROGDOK) fs.writeFileSync(process.env.PROGDOK, (await pg.evaluate(() => R.info.programs.map(p => p.name + ' ' + p.cacheKey.replace(/\s+/g, ' ').slice(0, 600)))).sort().join('\n'));
// oyun döngüsü durur; kareler elle adımlanır
const adim = n => pg.evaluate(n => { S = 'play'; for (let i = 0; i < n; i++) { P.inv = 1e9; P.need = 1e12; P.hp = P.mh; upd(1 / 60); if (S != 'play') { if (typeof back == 'function') try { back() } catch (e) {} S = 'play'; } } S = 'cek'; }, n);
const temizle = async () => { await pg.evaluate(() => { spT = 1e9; for (const e of E) { e.m.position.x += 600; e.hp = 0; } for (const z of ZN2) z.l = 0; for (const b of B2) b.l = 0; for (const v of VXS) v.l = 0; }); await adim(40); };
const dogur = (n, r0 = 6, can = 1e9) => pg.evaluate(([n, r0, can]) => {
  const ks = ['zombi', 'iskelet', 'hortlak', 'gulyabani'].filter(k => KINDS[k]); const n0 = E.length;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 * (n > 20 ? 3 : 1) + .3, r = r0 + (i % 3) * 1.5 + (n > 20 ? i * .08 : 0); spawn(ks[i % ks.length] || Object.keys(KINDS)[0], { x: P.x + Math.cos(a) * r, z: P.z + Math.sin(a) * r }); }
  for (let i = n0; i < E.length; i++) { E[i].hp = E[i].mh = can; }
}, [n, r0, can]);
const kirp = { x: 380, y: 190, width: 540, height: 338 };
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const p2 = await br.newPage({ viewport: { width: 1600, height: 668 } });
const dizi = async (fs_, cikis, sut = 3) => {
  await p2.setViewportSize({ width: 1600, height: Math.ceil(fs_.length / sut) * 334 });
  await p2.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${sut},1fr);gap:1px">${fs_.map(f => `<img src="${b64(f)}" style="width:100%;display:block">`).join('')}</body>`);
  await p2.screenshot({ path: cikis });
};
if (mod == 'karma' || mod == 'olc') {
  await temizle();
  await pg.evaluate(() => { P.W = ['orbit', 'fire', 'zap', 'aura', 'bone', 'tornado'].map(k => newW(k)); calc(); });
  await dogur(100, 6);
  await adim(60);
  if (mod == 'karma') {
    const fl = [];
    for (let i = 0; i < 6; i++) { await adim(i ? 9 : 1); await sleep(120); const f = `${out}/karma_${i}.png`; await pg.screenshot({ path: f }); fl.push(f); }
    await dizi(fl, `${out}/karma.png`);
  } else {
    for (let t = 0; t < 3; t++) {
      const olc = await pg.evaluate(() => {
        const c = [], u = [], gl = R.getContext(); let cz = 0; S = 'play';
        for (let i = 0; i < 300; i++) { const a = performance.now(); P.inv = 1e9; P.need = 1e12; P.hp = P.mh; upd(1 / 60); if (S != 'play') S = 'play'; u.push(performance.now() - a); }
        u.sort((a, b) => a - b);
        for (let i = 0; i < 240; i++) { const a = performance.now(); P.inv = 1e9; P.need = 1e12; P.hp = P.mh; upd(1 / 60); if (S != 'play') S = 'play'; sc.updateMatrixWorld(); iskinUpd(); R.render(sc, cam); gl.finish(); c.push(performance.now() - a); cz += R.info.render.calls; }
        S = 'cek'; c.sort((a, b) => a - b);
        const ort = +(c.reduce((x, y) => x + y, 0) / c.length).toFixed(3);
        return { dusman: E.filter(e => e.hp > 0).length, updMed: +u[150].toFixed(3), updOrt: +(u.reduce((x, y) => x + y, 0) / 300).toFixed(3), ortMs: ort, medMs: +c[120].toFixed(3), p95: +c[228].toFixed(3), cizim: +(cz / 240).toFixed(1), mermi: B2.length, prog: R.info.programs.length };
      });
      console.log('ölçüm', JSON.stringify(olc));
    }
  }
} else if (/^(olum|olumcok|seviye|hasar|kalkan|kapan|q0|olc2)$/.test(mod)) {
  await temizle();
  const cek = async (ad, adimlar, tam) => {
    const fl = [];
    for (const n of adimlar) { await adim(n); await sleep(90); const f = `${out}/${ad}_${fl.length}.png`; await pg.screenshot(tam ? { path: f } : { path: f, clip: kirp }); fl.push(f); }
    await dizi(fl, `${out}/_${ad}.png`);
  };
  if (mod == 'olum' || mod == 'olumcok') {
    const cok = mod == 'olumcok';
    await pg.evaluate(() => { P.W = []; calc(); });
    await dogur(cok ? 60 : 10, 5, 1e9);
    if (!cok) await pg.evaluate(() => { for (let i = 0; i < 2; i++) spawn('gulyabani', { x: P.x + (i ? 4 : -4), z: P.z - 6, el: 1 }); for (const e of E) e.hp = e.mh = 1e9; });
    await adim(20);
    await pg.evaluate(() => { window.__ol = () => { for (const e of E.slice()) if (!e.dead) hurtE(e, 1e12, 0, { w: 'nova' }); }; });
    await pg.evaluate(() => window.__ol());
    await cek(mod, [1, 2, 2, 3, 5, 9]);
    console.log('ölüm havuzları', JSON.stringify(await pg.evaluate(() => ({ dy: DY.length, alp: VFX.ALP.a, deb: VFX.DEB.a, str: VFX.STR.a, add: VFX.ADD.a }))));
  } else if (mod == 'seviye') {
    await pg.evaluate(() => { P.W = []; calc(); });
    await dogur(8, 7);
    await adim(20);
    // seviye kartı açılınca sahne durur; efekt kart seçilince oynar. Burada kart hemen kapatılır (adim) ve sonraki kareler çekilir.
    await pg.evaluate(() => { P.need = 5; P.xp = 5; S = 'play'; upd(1 / 60); try { back() } catch (e) {} S = 'cek'; P.need = 1e12; });
    await cek('seviye', [1, 3, 5, 8, 12, 20]);
  } else if (mod == 'hasar') {
    await dogur(8, 7);
    await adim(20);
    await pg.evaluate(() => { P.inv = 0; P.hp = P.mh; hurtP(12); });
    const fl = [];
    for (const n of [1, 3, 5, 8, 12, 20]) {
      await pg.evaluate(n => { S = 'play'; for (let i = 0; i < n; i++) { P.need = 1e12; upd(1 / 60); if (S != 'play') S = 'play'; } S = 'cek'; }, n);
      await sleep(120); const f = `${out}/hasar_${fl.length}.png`; await pg.screenshot({ path: f }); fl.push(f);
    }
    await dizi(fl, `${out}/_hasar.png`);
  } else if (mod == 'kalkan') {
    await pg.evaluate(() => { P.W = [newW('aegis')]; calc(); P.W[0].ch = 3; });
    await dogur(12, 5.5);
    await adim(14);
    await pg.evaluate(() => aegisHit());
    await cek('kalkan', [1, 2, 2, 3, 4, 6]);
  } else if (mod == 'kapan') {
    // kapan bırakılır, oyuncu yana çekilir (gövde görünsün), sonra üstüne bir düşman konur
    await pg.evaluate(() => { P.W = [newW('mines')]; calc(); P.W[0].t = .05; });
    await adim(6);
    await pg.evaluate(() => { P.W = []; const a = yaw; P.x += Math.cos(a) * 3.2; P.z -= Math.sin(a) * 3.2; });
    const fl = [];
    for (const n of [20, 26, 30]) { await adim(n); await sleep(90); const f = `${out}/kapan_${fl.length}.png`; await pg.screenshot({ path: f, clip: kirp }); fl.push(f); }
    await pg.evaluate(() => { const z = ZN2.find(z => z.mine); if (z) { spawn('gulyabani', { x: z.x + .5, z: z.z }); for (let i = 0; i < 5; i++) spawn('gulyabani', { x: z.x + 2 + i * .3, z: z.z + 1 - i * .5 }); for (const e of E) e.hp = e.mh = 1e9; } });
    for (const n of [2, 4, 10]) { await adim(n); await sleep(90); const f = `${out}/kapan_${fl.length}.png`; await pg.screenshot({ path: f, clip: kirp }); fl.push(f); }
    await dizi(fl, `${out}/_kapan.png`);
  } else if (mod == 'q0') {
    // mermiler havadayken kalite 0'a iner: izler kaybolmamalı
    await pg.evaluate(() => { P.W = ['bolt', 'fire', 'bone', 'orbit'].map(k => newW(k)); calc(); for (const w of P.W) w.t = .1; });
    await dogur(12, 14);
    await adim(8);
    await pg.evaluate(() => { SET.q = 0; });
    await cek('q0', [1, 2, 3, 4, 6, 9]);
  } else {
    await pg.evaluate(() => { P.W = ['orbit', 'fire', 'zap', 'aura', 'bone', 'tornado', 'nova', 'vortex', 'mines'].map(k => newW(k)); calc(); });
    await dogur(100, 6);
    await dogur(60, 9, 1);
    await adim(60);
    for (let t = 0; t < 3; t++) {
      const olc = await pg.evaluate(() => {
        const c = [], gl = R.getContext(); let cz = 0, ol = 0; S = 'play';
        const k0 = kills;
        for (let i = 0; i < 240; i++) {
          // her karede iki zayıf düşman doğar: saniyede yüzden çok ölüm
          for (let j = 0; j < 2; j++) { const a = Math.random() * 6.283; spawn('gulyabani', { x: P.x + Math.cos(a) * 7, z: P.z + Math.sin(a) * 7 }); E[E.length - 1].hp = 1; }
          const a = performance.now(); P.inv = 1e9; P.need = 1e12; P.hp = P.mh; upd(1 / 60); if (S != 'play') S = 'play'; sc.updateMatrixWorld(); iskinUpd(); R.render(sc, cam); gl.finish(); c.push(performance.now() - a); cz += R.info.render.calls;
        }
        ol = kills - k0;
        S = 'cek'; c.sort((a, b) => a - b);
        return { dusman: E.filter(e => !e.dead).length, olum: ol, ortMs: +(c.reduce((x, y) => x + y, 0) / c.length).toFixed(3), medMs: +c[120].toFixed(3), p95: +c[228].toFixed(3), cizim: +(cz / 240).toFixed(1), prog: R.info.programs.length };
      });
      console.log('ölçüm2', JSON.stringify(olc));
    }
  }
} else {
  const hepsi = mod == 'hepsi' ? ['slash', 'fire', 'katana', 'axe', 'bone', 'tornado', 'sniper', 'dagger', 'zap', 'orbit', 'aura', 'ice', 'bolt', 'rocket', 'shotgun', 'noodle', 'mines', 'nova', 'vortex', 'blood', 'flask', 'dexe', 'rifle', 'boom', 'dragon', 'scythe'] : mod.split(',');
  for (const k of hepsi) {
    await temizle();
    await pg.evaluate(k => { P.W = [newW(k)]; if (k == 'orbit') { P.W[0].s.cnt = 4; } calc(); P.W[0].t = .25; }, k);
    await dogur(12, +process.env.UZAK || (/^(slash|katana|orbit|aura|ice|nova|zap|mines|vortex|scythe|dragon)$/.test(k) ? 5.5 : 10)); // UZAK=20: düşmanlar uzakta doğar (uzun uçuş, iz denetimi)
    await adim(k == 'mines' ? 100 : 14);
    const fl = [];
    for (const n of [2, 3, 3, 4, 5, 8]) { await adim(n); await sleep(90); const f = `${out}/${k}_${fl.length}.png`; await pg.screenshot({ path: f, clip: kirp }); fl.push(f); }
    await dizi(fl, `${out}/_${k}.png`);
  }
}
const prog1 = await pg.evaluate(() => R.info.programs.length);
// PROG=1: koşu sırasında derlenen programlar ve onları kullanan (hâlâ sahnedeki) nesneler
if (process.env.PROG) console.log('yeni programlar', JSON.stringify(await pg.evaluate(() => { const ps = R.info.programs.filter(p => !window.__p0.has(p.cacheKey)), kim = ps.map(() => []); sc.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { const pr = R.properties.get(m), i = ps.indexOf(pr && pr.currentProgram); if (i >= 0 && kim[i].length < 2) kim[i].push([o.type, o.name, o.geometry && o.geometry.type, m.type, 'saydam ' + m.transparent, 'yüz ' + m.side, 'doku ' + !!m.map, 'sis ' + m.fog, 'örnekli ' + !!o.isInstancedMesh].join(' ')); } }); return ps.map((p, i) => [p.cacheKey.split(',')[0], kim[i]]); })));
console.log('program', prog0, '→', prog1, 'hata:', errs.length ? errs.slice(0, 4) : 'yok');
await br.close();
