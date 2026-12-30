// game/loot.js · Kara Koru
// Toplanabilirler (kristal, altın, gümüş, can, kafes anahtarı) tek tek mesh yerine türe göre InstancedMesh ile çizilir,
// parıltıları tek Points nesnesiyle. Ağlar: modeller açıksa ve kalite en düşük değilse engine/glbloot.js modelleri, yoksa vfx.js'in elle kurulan ağları. $G.G içindeki her kayıt hafif bir m nesnesi taşır
// ({ position, rotation, scale }); gSync her kare bunları instance matrislerine yazar.

import { $G } from '../core/store.js';
import { THREE } from '../engine/three.js';
import { HALO, sc } from '../engine/renderer.js';
import { gCoin, gHeart, gXp, mGem, mGold, mHeal, mSilv, matcap } from '../engine/vfx.js';
import { ganimetModel } from '../engine/glbloot.js';
import { SET } from '../core/settings.js';

export const G_CAP = 320;
const TYPES = ['xp', 'au', 'sv', 'hl', 'ky'];
// tür → temel ölçek, çizim yüksekliği kayması ve parıltı (renk, boyut, saydamlık).
// Kristal ve sikke eski boyun %60'ı (xp .75, au 1, sv .85 idi), yere daha yakın (dy) ve parıltısı daha küçük ve soluk:
// kalabalık dövüşte düşman boyunda görünüp dövüşün önüne duvar çekiyorlardı. Kalp %85. dy yalnız çizimdir; toplama
// yüksekliği ve çekim (update.js) eski konumla hesaplanır.
const SPEC = {
  xp: { s: .45, dy: -.38, gc: 0x7fe8d6, gs: .7, go: .32 },
  au: { s: .6, dy: -.38, gc: 0xf0b040, gs: .8, go: .3 },
  sv: { s: .51, dy: -.38, gc: 0xdfeaff, gs: .8, go: .28 },
  hl: { s: .85, dy: -.15, gc: 0xff8a9c, gs: 1.5, go: .45 },
  // kafes anahtarı: altınla aynı ölçü ve parıltı (modeli yokken altın sikke olarak çizilir; eskiden hep öyleydi)
  ky: { s: .6, dy: -.38, gc: 0xf0b040, gs: .8, go: .3 }
};
// Model malzemesi: doku × yansız matcap. Sahne ışığından bağımsızdır (eski ağlar gibi gece de aynı parlaklıkta okunur),
// parlama ve kenar ışığı matcap'ten gelir (ortam haritası gerekmez). matcap(gölge, orta, açık, parlama, kenar); renk: doku çarpanı
const MODEL_MAT = {
  xp: { mc: [0x6f8f96, 0xd6ecee, 0xffffff, 0xffffff, 0xffffff], renk: [1.5, 1.3, 1.25] },
  au: { mc: [0x8a6a4a, 0xe6dcc8, 0xffffff, 0xffffff, 0xfff4d8], renk: [1.2, 1.85, 1.15] }, // yeşil kanal yukarı: doku turuncuya kaçıyordu, altın sarısı
  sv: { mc: [0x55606e, 0xc4ccd6, 0xffffff, 0xffffff, 0xffffff], renk: [1, 1, 1] },
  hl: { mc: [0x4a2a30, 0xb89a9e, 0xffffff, 0xffffff, 0xffe6ea], renk: [1.3, 1.6, 1.6] },
  ky: { mc: [0x6a5a4a, 0xdcd2c4, 0xffffff, 0xffffff, 0xfff0d0], renk: [1.9, 1.7, 1.3] }
};
// Yakın düşen aynı türden ganimet tek parçada birleşir: değer toplanır (kazanç aynı), parça biraz büyür.
// BIRLES_R: birleşme yarıçapı; büyüme objects.js drop() ile aynı eğri (en çok 2,2 kat).
export const BIRLES_R = 1.3;
export const birlesOlcek = mg => Math.min(2.2, 1 + Math.log2(mg) * .3);
// (x, z) yakınında yerde duran aynı türden parça varsa değeri ona ekler; eklediyse true. kendi: aranan parçanın kendisi (atlanır)
export function gBirles(ty, x, z, v, kendi) {
  let b = null,
    bd = BIRLES_R * BIRLES_R;
  for (const o of $G.G) {
    if (o === kendi || o.ty != ty || o.air || o.pull || o.c) continue;
    const q = o.m.position,
      dd = (q.x - x) ** 2 + (q.z - z) ** 2;
    if (dd < bd) {
      bd = dd;
      b = o;
    }
  }
  if (!b) return false;
  b.v += v;
  b.mg = (b.mg || 1) + (kendi && kendi.mg || 1);
  b.m.scale.setScalar(birlesOlcek(b.mg));
  return true;
}
let IM = null, GLOW = null;
// tür → { eski: [geo, mat], yeni: [geo, mat] | null }; MOD: şu an takılı olan (0 eski, 1 model)
const AG = {};
let MOD = 0;
function agTak() {
  MOD = SET.q > 0 ? 1 : 0; // en düşük kalitede eski, ucuz ağlar
  for (const t of TYPES) {
    const a = MOD && AG[t].yeni || AG[t].eski;
    IM[t].geometry = a[0];
    IM[t].material = a[1];
  }
}
const dummy = new THREE.Object3D();

export function __init_59b() {
  IM = {};
  const geo = { xp: gXp, au: gCoin, sv: gCoin, hl: gHeart, ky: gCoin },
    mat = { xp: mGem, au: mGold, sv: mSilv, hl: mHeal, ky: mGold };
  for (const t of TYPES) {
    AG[t] = { eski: [geo[t], mat[t]], yeni: null };
    // model: iner inmez takılır; inemezse (ya da ?eski / kk_meshy=0) eski ağ kalır
    ganimetModel(t, geo[t]).then(h => {
      if (!h) return;
      const mm = MODEL_MAT[t], m = new THREE.MeshMatcapMaterial({ matcap: matcap(...mm.mc), map: h.map, flatShading: true });
      m.color.setRGB(mm.renk[0], mm.renk[1], mm.renk[2]);
      AG[t].yeni = [h.geo, m];
      agTak();
    });
    const m = new THREE.InstancedMesh(geo[t], mat[t], G_CAP);
    m.frustumCulled = false;
    m.castShadow = false;
    m.count = 0;
    m.name = 'ganimet_' + t;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    sc.add(m);
    IM[t] = m;
  }
  GLOW = {};
  for (const t of TYPES) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(G_CAP * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    const p = new THREE.Points(g, new THREE.PointsMaterial({
      map: HALO,
      color: SPEC[t].gc,
      size: SPEC[t].gs * 1.6,
      transparent: true,
      opacity: SPEC[t].go,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: true
    }));
    p.frustumCulled = false;
    sc.add(p);
    GLOW[t] = p;
  }
}

// Sahneye girmeyen hafif dönüşüm nesnesi
export function fakeM(x, y, z) {
  return {
    position: new THREE.Vector3(x, y, z),
    rotation: new THREE.Euler(),
    scale: new THREE.Vector3(1, 1, 1)
  };
}

export function gSync() {
  if (!IM) return;
  if (MOD != (SET.q > 0 ? 1 : 0)) agTak(); // kalite ayarı oyun içinde değişti
  const n = { xp: 0, au: 0, sv: 0, hl: 0, ky: 0 };
  for (const o of $G.G) {
    if (o.c) continue;
    const t = SPEC[o.ty] ? o.ty : 'hl',
      i = n[t];
    if (i >= G_CAP) continue;
    if (t == 'hl' && !o.air && o.om != null && o.om < 5 && Math.sin(o.om * 14) < -.2) continue; // ömrü bitmek üzere: yanıp söner (update.js YER_SON)
    n[t] = i + 1;
    const m = o.m,
      s = SPEC[t].s;
    dummy.position.copy(m.position);
    dummy.position.y += SPEC[t].dy;
    dummy.rotation.copy(m.rotation);
    dummy.scale.set(m.scale.x * s, m.scale.y * s, m.scale.z * s);
    if (t == 'hl' && !o.air) {
      // kalp dönmez: yüzü kameraya bakar, hafifçe salınır ve kalp atışıyla büyür; biçimi her an okunur
      const ph = $G.T * 5 + m.position.x,
        k = s * (1 + .1 * Math.max(0, Math.sin(ph)) ** 6 + .06 * Math.max(0, Math.sin(ph - .9)) ** 6);
      dummy.rotation.set(0, $G.yaw + Math.sin($G.T * 1.7 + m.position.z) * .4, 0);
      dummy.scale.set(m.scale.x * k, m.scale.y * k, m.scale.z * k);
    }
    dummy.updateMatrix();
    IM[t].setMatrixAt(i, dummy.matrix);
    const gl = GLOW[t];
    if (gl) {
      const a = gl.geometry.attributes.position.array;
      a[i * 3] = m.position.x;
      a[i * 3 + 1] = m.position.y + SPEC[t].dy;
      a[i * 3 + 2] = m.position.z;
    }
  }
  for (const t of TYPES) {
    IM[t].count = n[t];
    IM[t].instanceMatrix.needsUpdate = true;
    const gl = GLOW[t];
    if (gl) {
      gl.geometry.setDrawRange(0, n[t]);
      gl.geometry.attributes.position.needsUpdate = true;
    }
  }
}
