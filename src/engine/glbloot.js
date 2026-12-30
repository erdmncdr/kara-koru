// engine/glbloot.js · Kara Koru
// Ganimet modelleri (Tripo, 30 Aralık 2026): tecrübe kristali, altın (gümüş aynı ağ, gri dokuyla), can kalbi, kafes anahtarı.
// Yüzlercesi birden örnekli çizildiği için kristal, kalp ve sikke çevrimdışı sadeleştirildi (tools/ganimet-sik.mjs: 200, 240, 339
// üçgen, 256 px doku); anahtar haritada tektir, olduğu gibi (869). Oyun ganimeti hâlâ eski koduyla kurar (game/loot.js);
// model inince ağ eski ağın kutusuna oturtulur: yerdeki boy, çizim yüksekliği ve dönüş aynı kalır. Yüklenemeyen türün eski ağı kalır.
// Model ekseni eskisiyle aynıdır: sikkenin ve kalbin yüzü +Z'ye bakar, hepsi Y boyunca diktir.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as T from 'three';
import { meshyOn } from './glbhero.js';

const U = n => new URL(`../assets/model/${n}.glb`, import.meta.url).href;
// boy: eski ağın yüksekliğinin katı. egim: z çevresinde yatıklık (radyan; ölçüden önce uygulanır). kalin: z'de (kalınlık) çarpan.
// kutu: eski ağ yoksa hedef ölçü [[x,y,z],[x,y,z]] (anahtar eskiden altın sikke çiziliyordu; kendi ağı yoktu)
export const GANIMET = {
  xp: { model: 'h_kristal', boy: 1, egim: .2 }, // eski kristal de hafif yatıktı
  au: { model: 'h_altin', boy: 1, kalin: .7 }, // model çapının yarısı kalınlığında: yandan teker gibi duruyordu
  sv: { model: 'h_altin', boy: 1, kalin: .7, gri: 1 },
  hl: { model: 'h_kalp', boy: 1 },
  ky: { model: 'h_anahtar', boy: 1, egim: .3, kutu: [[-.4, -.75, -.2], [.4, 1.1, .2]] } // .6 ölçekte 1,1 birim boy: sikke boyunda (0,55) seçilmiyordu
};
const LD = new GLTFLoader(), dosya = {};
function indir(m) {
  if (!dosya[m]) dosya[m] = LD.loadAsync(U(m)).then(g => {
    g.scene.updateMatrixWorld(true);
    /** @type {any} */ let ag = null;
    g.scene.traverse(o => { if (!ag && /** @type {any} */ (o).isMesh) ag = o; });
    if (!ag) throw new Error('ağ yok');
    const geo = ag.geometry.clone().applyMatrix4(ag.matrixWorld);
    for (const a in geo.attributes) if (!/^(position|normal|uv)$/.test(a)) geo.deleteAttribute(a);
    return { geo, map: ag.material.map };
  });
  return dosya[m];
}
// gümüş: altının dokusu griye çevrilir (parlaklık korunur, hafif soğuk); renk çarpanıyla altın gümüşe dönmez (turuncu × mavi = kahverengi)
function griDoku(map) {
  const im = map.image, c = document.createElement('canvas');
  c.width = im.width; c.height = im.height;
  const x = c.getContext('2d');
  if (!x) throw new Error('tuval yok');
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    // altının sarısı zaten açık; kabartmanın koyu turuncusu gri tonda da koyu kalsın diye en parlak kanal değil ağırlıklı ortalama
    const l = Math.min(255, (p[i] * .45 + p[i + 1] * .45 + p[i + 2] * .1) * 1.5);
    p[i] = l * .9; p[i + 1] = l * .95; p[i + 2] = l;
  }
  x.putImageData(d, 0, 0);
  const t = new T.CanvasTexture(c);
  t.flipY = map.flipY; t.colorSpace = map.colorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT;
  t.minFilter = map.minFilter; t.magFilter = map.magFilter; t.generateMipmaps = map.generateMipmaps; t.channel = map.channel;
  return t;
}
// tür için { geo, map } (eski ağın kutusuna oturtulmuş geometri, renk dokusu); modeller kapalıysa ya da dosya inemezse null
export function ganimetModel(k, eski) {
  const t = GANIMET[k];
  if (!meshyOn() || !t) return Promise.resolve(null);
  return indir(t.model).then(h => {
    const geo = h.geo.clone();
    if (t.kalin) geo.scale(1, 1, t.kalin);
    if (t.egim) geo.rotateZ(t.egim);
    geo.computeBoundingBox();
    let b0;
    if (t.kutu) b0 = new T.Box3(new T.Vector3(...t.kutu[0]), new T.Vector3(...t.kutu[1]));
    else {
      if (!eski.boundingBox) eski.computeBoundingBox();
      b0 = eski.boundingBox;
    }
    const b1 = geo.boundingBox, s = (b0.max.y - b0.min.y) / Math.max(1e-4, b1.max.y - b1.min.y) * t.boy,
      c0 = b0.getCenter(new T.Vector3()), c1 = b1.getCenter(new T.Vector3());
    geo.translate(-c1.x, -c1.y, -c1.z).scale(s, s, s).translate(c0.x, c0.y, c0.z);
    geo.computeBoundingSphere();
    return { geo, map: t.gri ? griDoku(h.map) : h.map, olcek: s };
  }).catch(e => { console.warn('Ganimet modeli yüklenemedi', k, e); return null; });
}
