// engine/glbprop.js · Kara Koru
// Dünya nesnelerinin modelleri. Meshy: sandık, altın sandık, Ocak, Balbal, Boss Kapısı, cadı kazanı, tüccar. Tripo (13 Kasım 2026): kan sunağı,
// kara sunak, açgözlülük taşı, tabut, çömlek. Çizim Codex; tek resimden model, iskelet yok. Tripo modelinin önü +X'e bakar (don ile +Z'ye çevrilir). Oyun nesneyi hâlâ eski koduyla kurar (yeri, etkileşimi, ışıması ona bağlı);
// model inince eski ağ gizlenir ve GLB aynı yere, eski ağın boyuna göre ölçeklenip takılır. Yüklenemezse eski ağ kalır.
// Her model bir kez indirilip ayrıştırılır; sahnedeki kopyalar geometri ve malzemeyi paylaşır.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as T from 'three';
import { meshyOn } from './glbhero.js';

const U = n => new URL(`../assets/model/${n}.glb`, import.meta.url).href;
const TRIPO_ON = -Math.PI / 2;
// boy: eski ağın yüksekliğinin katı. don: y ekseninde dönüş (radyan; Meshy modelin önünü resimdeki bakışa göre kurar).
// yer: yerden pay (eski ağın boyunun oranı). gen: boy yerine genişliğe göre eşle (kapı: açıklık geçide uysun)
export const PROP = {
  sandik: { url: U('n_sandik'), boy: 1.25, don: 0, yer: 0 },
  altinsandik: { url: U('n_altinsandik'), boy: 1.3, don: 0, yer: 0 },
  ocak: { url: U('n_ocak'), boy: 2.3, don: 0, yer: 0 }, // eski ağ alçak bir taş kaideydi: aynı boyda model oyuncunun dizinde kalıyordu
  balbal: { url: U('n_balbal'), boy: 1, don: 0, yer: 0 },
  kapi: { url: U('n_kapi'), boy: 1, don: 0, yer: 0 },
  kazan: { url: U('n_kazan'), boy: 1, don: 0, yer: 0 },
  tuccar: { url: U('n_tuccar'), boy: 1.45, don: 0, yer: 0 }, // eski gövde ayakta duran bir adamdı; tezgâh ondan uzun
  kansunak: { url: U('n_kansunak'), boy: 1.25, don: TRIPO_ON, yer: 0 },
  karasunak: { url: U('n_karasunak'), boy: 1.25, don: TRIPO_ON, yer: 0 },
  acgozluluk: { url: U('n_acgozluluk'), boy: 1.6, don: TRIPO_ON, yer: 0 },
  tabut: { url: U('n_tabut'), boy: .9, don: TRIPO_ON, yer: 0 },
  ruzgar: { url: U('n_ruzgar'), boy: 1, don: TRIPO_ON, yer: 0 },
  haydut: { url: U('n_haydut'), boy: 1, don: TRIPO_ON, yer: 0 },
  meydan: { url: U('n_meydan'), boy: 1, don: TRIPO_ON, yer: 0 },
  mezartasi: { url: U('n_mezartasi'), boy: 2.6, don: TRIPO_ON, yer: 0 },
  kafes: { url: U('n_kafes'), boy: .8, don: TRIPO_ON, yer: 0 },
  yumurta: { url: U('n_yumurta'), boy: .8, don: TRIPO_ON, yer: 0 },
  iskeletkral: { url: U('n_iskeletkral'), boy: 1, don: TRIPO_ON, yer: 0 },
  mahzen: { url: U('n_mahzen'), boy: 1, don: TRIPO_ON, yer: 0 },
  // Tripo Stüdyo'dan (13 Kasım 2026)
  supheli: { url: U('n_supheli'), boy: 1, don: TRIPO_ON, yer: 0 },
  denge: { url: U('n_denge'), boy: 1, don: TRIPO_ON, yer: 0 },
  hediye: { url: U('n_hediye'), boy: 1, don: TRIPO_ON, yer: 0 },
  muz: { url: U('n_muz'), boy: 1, don: TRIPO_ON, yer: 0 },
  maske: { url: U('n_maske'), boy: 1, don: TRIPO_ON, yer: 0 },
  yilan: { url: U('n_yilan'), boy: 1, don: TRIPO_ON, yer: 0 }
};
// toplu çizilenler (çömlek, ruh kristali, kabak): yüzlercesi tek çizim çağrısı (InstancedMesh; game/objects.js potsBuild, brkBuild).
// Model inince ağ ve malzeme yerinde değiştirilir: geometri eski ağın kutusuna oturtulur (boyu boy katı), örneklerin yeri, ölçeği ve
// rengi aynen kalır. Geometri tür başına bir kez hazırlanır, bütün aşamalar paylaşır (her aşamada kopyalansa eskisi bellekte kalırdı)
export const TOPLU = {
  comlek: { url: U('n_comlek'), boy: 1.25 },
  kristal: { url: U('n_kristal'), boy: 1 },
  kabak: { url: U('n_kabak'), boy: 1.15 },
  cevher: { url: U('n_cevher'), boy: 1 },
  calitopu: { url: U('n_calitopu'), boy: 1 }
};
const topP = {}, topH = {};
export function glbInst(inst, k) {
  const t = TOPLU[k];
  if (!meshyOn() || !inst || !t) return;
  const eski = inst.geometry, tak = () => { if (inst.geometry === eski) { inst.geometry = topH[k].geo; inst.material = topH[k].mat; } };
  // hazırsa hemen: aşama yeniden kurulurken eski ağ bir kare bile görünmesin
  if (topH[k]) return tak();
  if (!topP[k]) topP[k] = LD.loadAsync(t.url).catch(e => { delete topP[k]; throw e; });
  topP[k].then(g => {
    if (!topH[k]) {
      g.scene.updateMatrixWorld(true);
      const aglar = [];
      g.scene.traverse(o => { if (o.isMesh) aglar.push(o); });
      const ag = aglar[0];
      if (!ag) return;
      malzeme(ag);
      eski.computeBoundingBox();
      const geo = ag.geometry.clone().applyMatrix4(ag.matrixWorld);
      geo.rotateY(TRIPO_ON);
      geo.computeBoundingBox();
      const b0 = eski.boundingBox, b1 = geo.boundingBox, s = (b0.max.y - b0.min.y) / Math.max(1e-4, b1.max.y - b1.min.y) * t.boy;
      geo.translate(-(b1.min.x + b1.max.x) / 2, -b1.min.y, -(b1.min.z + b1.max.z) / 2).scale(s, s, s).translate((b0.min.x + b0.max.x) / 2, b0.min.y, (b0.min.z + b0.max.z) / 2);
      topH[k] = { geo, mat: ag.material };
    }
    tak();
  }).catch(e => console.warn('Toplu nesne modeli yüklenemedi', k, e));
}
export const glbPot = inst => glbInst(inst, 'comlek');

// harita süsleri (kaya, mezar taşı, çit, fener, agav, kütük, mantar, kemik yığını, kuru ağaç; tek ağ olarak kös, sıçrama taşı, görev
// mezarı, meşale): world/build.js vegInst bunları tür başına parça parça örnekli çizer. Model inince
// her parçanın geometrisi ve malzemesi yerinde değişir; örneklerin yeri, dönüşü, ölçeği, rengi, gölgesi ve parça kırpması aynen kalır.
// Engel, çarpışma, harita işareti eski koddan gelir; buraya bağlı değildir. Yüklenemeyen modelin eski ağı kalır.
// k: eski geometrinin anahtarı (userData.key). model: dosya adları; birden çoksa her örnek yerine göre birini seçer (haritaSec).
// boy: ölçek katı. gen: 1 ise yatay genişliğe, değilse yüksekliğe göre eşlenir. yer: tabanı kaldır (eski ağın boyunun oranı).
// don: y dönüşü (modelin eski ağın bakışına gelmesi için). ayna: x'te aynalı kopya (geometride; örnek ölçeği eksi olsa ışık ters dönerdi).
// yari: modelin yalnız +z yarısı alınır (üçgenin ortası z ortasının önündeyse).
// kutu: eski ağın kutusu yerine kullanılacak ölçü [[x,y,z],[x,y,z]] (eski ağ bozuksa ya da ortası gövdede değilse).
// orta: modelin (dönüşten sonra) [x,z] noktası kutunun ortasına gelir; verilmezse modelin kutusunun ortası (gövdesi yana kaçık ağaç).
// tut: modelin [x,y,z] noktası eski ağın [x,y,z] noktasına gelir, ölçek o noktanın yüksekliğinden çıkar (fenerin camı ışığa).
// en: yatay ölçeğin katı (boya göre; sıçrama taşı eski taş kadar yassı kalsın diye yayılır); enz: z ölçeğinin katı (verilmezse en).
// gece: Mezarlık'ta örnek rengi çarpanı (build.js'in verdiği örnek rengiyle çarpılır); koru, bozkir: öbür iki diyarda aynısı
// (eski ağın örnek rengi düz renkli ağ içindi: dokulu modeli gereğinden çok karartıyorsa birden büyük çarpanla açılır).
// Tek ağda (haritaAg) örnek rengi yok: gece çarpanı malzemenin o diyara özel kopyasına işlenir.
// Modelin ham ağına (dönüşten ve oturtmadan önce) uygulananlar: kes: [[x0,y0,z0,x1,y1,z1], …] ortası bu kutulardan birine düşen
// üçgenler atılır; bic: (v) => köşe [x,y,z] yerinde değiştirilir (bölgesel esnetme); egik: x ekseninde eğim (radyan).
// Yeni model eklemek: dosyayı src/assets/model'e koy, adını ilgili satırın model listesine ekle (yeni tür için yeni satır).
const MEZAR = ['h_mezar1', 'h_mezar2'];
// kuru ağaç ölçüleri: kutu eski gövdenin tasarım ölçüsü (boy 3.6: ölçek 1'de ağaç 3.6 birim, kahraman 2.9)
// kuru ağaç ölçüleri: kutu eski gövdenin tasarım ölçüsü (boy 4.2: ölçek 1'de ağaç 4.2 birim, kahraman 2.9).
// Model tek çizimden üretildiği için dalları tek düzlemde (yandan bakınca tahta gibi ince): ham ağda dallar gövdenin (gx, gz)
// çevresinde döndürülür: bir yandakiler ileri, öbür yandakiler geri (ac), ayrıca yükseldikçe burulur (bur): tepeden bakınca
// dallar üç-dört yöne dağılır. Dönüş gövdeye yakın köşelerde ve köklerde sıfırdan başlar (yumuşak geçiş), yüzey yönü de döner.
const AGAC = { kutu: [[-.5, -.42, -.5], [.5, 3.78, .5]], en: .8, enz: .8, koru: [2.6, 2.8, 3], bozkir: [.85, .82, .84], gece: [.62, .66, .86],
  gx: -.13, gz: -.02, ac: [1, -.55], bur: 1.3 };
const yum = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function agacBur(v, n) {
  const dx = v[0] - AGAC.gx, dz = v[2] - AGAC.gz, w = yum(.1, .45, Math.hypot(dx, dz)) * yum(-.45, -.1, v[1]);
  if (!w) return;
  const a = w * (AGAC.ac[dx > 0 ? 0 : 1] + AGAC.bur * v[1]), c = Math.cos(a), s = Math.sin(a);
  v[0] = AGAC.gx + dx * c + dz * s; v[2] = AGAC.gz - dx * s + dz * c;
  const nx = n[0], nz = n[2]; n[0] = nx * c + nz * s; n[2] = -nx * s + nz * c;
}
// model rengi çarpanı: Mezarlık gecesinde kumtaşı mezarlar ve doygun mavi kaya sırıtıyordu (eski taşlar koyu griydi)
const HRENK = { h_mezar1: [.5, .54, .66], h_mezar2: [.5, .54, .66], h_kaya3: [.42, .42, .46], h_kule: [.72, .7, .7], // kule: çiğ turuncu ahşap çevresinden parlak duruyordu
  // Kızıl Bozkır kayaları: doygun turuncu doku zeminle ve düşmanlarla yarışıyordu; koyu, hafif mora çalan kızıl
  h_kaya2: [.62, .64, .84], h_kayakule: [.68, .68, .86] };
export const HARITA = [
  { k: /^rk_moss(?!7)/, model: ['h_kaya1'], gen: 1, boy: .9, yer: .15 },
  { k: /^rk_moss7/, model: ['h_kaya1'], gen: 1, boy: .9, yer: .15, ayna: 1 },
  { k: /^rk_red(?!7)/, model: ['h_kaya2'], gen: 1, boy: .95, yer: .15 },
  { k: /^rk_red7/, model: ['h_kaya2'], gen: 1, boy: .95, yer: .15, ayna: 1 },
  { k: /^rk_dark(?!7)/, model: ['h_kaya3'], gen: 1, boy: .85, yer: 0 },
  { k: /^rk_dark7/, model: ['h_kaya3'], gen: 1, boy: .85, yer: 0, ayna: 1 },
  { k: /^outcrop$/, model: ['h_kaya2'], gen: 1, boy: 1.1, don: Math.PI / 2 },
  { k: /^spire1$/, model: ['h_kayakule'], boy: 1, kutu: [[-1.55, -.5, -1.55], [1.55, 8.6, 1.55]] }, // eski ağ boş çıkıyordu (görünmez engel): tasarım ölçüsü
  { k: /^tomb0$/, model: MEZAR, boy: 1 },
  { k: /^tomb1$/, model: MEZAR, boy: 1 },
  { k: /^tomb2$/, model: MEZAR, boy: 1, yer: .15 }, // eski ağın gömülü taban levhası vardı
  { k: /^fence$/, model: ['h_cit'], gen: 1, boy: 1 }, // Meshy'de yeniden üretildi (tek sıra); Tripo çıktısı çift sıraydı
  { k: /^lantern$/, model: ['h_fener'], boy: 1, tut: { m: [.18, .52, -.01], e: [.55, 1.88, 0] } },
  { k: /^agave$/, model: ['h_agave'], gen: 1, boy: 1 },
  { k: /^cactus$/, model: ['h_kaktus'], boy: 1 },
  // kös davulu (game/features.js mkDrums; tek ağ, haritaAg). Eski ağın kutusu tokmaklar yüzünden öne kaçık: engelin ölçüsü kullanılır
  { k: /^kos$/, model: ['h_kos'], boy: 1, kutu: [[-1.35, 0, -1.35], [1.35, 2.6, 1.35]] },
  // kütük: eski ağın alt ve üst kapağı yuvarlak (kutusu -.44…1.06): gövdenin ölçüsü kullanılır; kökler engelin dışına taşar, gövde içinde
  { k: /^stump$/, model: ['h_kutuk'], boy: 1.2, yer: -.15, kutu: [[-.55, 0, -.55], [.55, .74, .55]] },
  // mantar: Mezarlık'ta örnek rengi zaten koyu gri (build.js); dokulu model gece ışığında kararıp kayboluyordu, gece çarpanı onu
  // soluk, mavimsi ama seçilir tutar (birden büyük: koyulaştırmaz, açar)
  { k: /^msh0$/, model: ['h_mantar'], boy: 1.7, yer: -.03, kutu: [[-.35, 0, -.35], [.35, .48, .35]], gece: [1.7, 1.6, 2] },
  // ışıklı mantar (Ulu Kayın'ın çevresi) ve billur kümesi (tapınak, taş çemberi): kendi ışıması var (ISIMA), gece ışığında da parlar
  { k: /^msh1$/, model: ['h_isikmantar'], boy: 1.5, yer: -.03, kutu: [[-.35, 0, -.35], [.35, .48, .35]] },
  { k: /^cry$/, model: ['h_billur'], boy: 1, yer: -.02, kutu: [[-.65, 0, -.65], [.65, 1.8, .65]] },
  // kemik: eski iki tür (dağınık dört kemik; boynuzlu kafalı öbek) aynı yığını alır, biri aynalı ve dönük, biraz küçük
  { k: /^bone0$/, model: ['h_kemik'], boy: .8, don: 2.2, ayna: 1, yer: -.03, kutu: [[-.5, 0, -.5], [.5, 1, .5]], gece: [.75, .77, .9] },
  { k: /^bone1$/, model: ['h_kemik'], boy: 1, yer: -.03, kutu: [[-.5, 0, -.5], [.5, 1, .5]], gece: [.75, .77, .9] },
  // sıçrama taşı (world/terrain.js pad; tek ağ, haritaAg): üstü eski taşın üstünde (.36), çapı eski taşın çapı (3,3)
  { k: /^pad\d$/, model: ['h_sicrama'], boy: 1, en: 1.655, kutu: [[-1.65, 0, -1.65], [1.65, .36, 1.65]] },
  // kuru ağaç (engine/realtrees.js deadTree; Koru 14, Bozkır 70, Mezarlık 130): eski ağ dört dallı ince bir çubuktu (kutusu dallara göre
  // kaçık): tasarım ölçüsü kullanılır. Model enine geniş, boyu kısa: yatayda daraltılır; dalları burulur (agacBur); ikinci
  // tür aynalı, dönük ve biraz uzun. Gövdenin ortası (orta) eski gövdenin yerine gelir: engel (yarıçap .4-.45 × ölçek) gövdenin içinde, kökler
  // engelin dışına yayılır. Taban yamaçta kökler havada kalmasın diye biraz gömülür. Eski örnek renkleri: Koru'da koyu kahve
  // (düz renkli çubuk içindi; dokuyu dörtte bire karartır), Mezarlık'ta açık gri-mor: çarpanlar dokuyu diyarın tonuna getirir
  { k: /^rt_dead1$/, model: ['h_kuruagac'], bic: agacBur, boy: 1, en: AGAC.en, enz: AGAC.enz, orta: [-.13, -.02], kutu: AGAC.kutu, koru: AGAC.koru, bozkir: AGAC.bozkir, gece: AGAC.gece },
  { k: /^rt_dead4$/, model: ['h_kuruagac'], bic: agacBur, boy: 1.08, en: AGAC.en * .92, enz: AGAC.enz, don: 2.2, ayna: 1, orta: [-.06, .117], kutu: AGAC.kutu, koru: AGAC.koru, bozkir: AGAC.bozkir, gece: AGAC.gece },
  // Dört Mezar'ın mezarı (game/features.js mkGraves; tek ağ, haritaAg): mezar taşının tepesi eski taşın tepesine (ruh ışığının altı,
  // engelin ortası: yerel 0, -.75), taşın yüzü tümseğe (+z, halkanın ortasına). Ortadaki taş: dikili taş modeli
  { k: /^grave\d\d$/, model: ['h_mezar'], boy: 1, tut: { m: [0, .684, -.64], e: [0, 1.82, -.75] }, kutu: [[-1.3, -.06, -1.1], [1.3, 1.82, 1.5]], gece: [.42, .46, .6] },
  { k: /^mzs\d$/, model: ['h_menhir'], boy: .95, yer: -.03, gece: [.56, .6, .72] },
  // meşale direği (world/build.js mkHearth; tek ağ, ortası y .8): alev konileri (ortası 1.6, tabanı 1-1.3 arasında oynar) çanağın
  // içinden çıksın diye çanağın tabanı 1.12'ye gelir (modelde çanak tabanı y .65, ağzı .95); çanak alevden dar kalmasın diye yatayda genişler
  { k: /^torch$/, model: ['h_mesale'], boy: 1, en: 1.2, tut: { m: [0, .65, 0], e: [0, 1.12 - .8, 0] }, kutu: [[-.1, -.8, -.1], [.1, .8, .1]], gece: [.7, .72, .85] }
];
// kendi dokusuyla ışıyan modeller (ışıma şiddeti)
const ISIMA = { h_isikmantar: .4, h_billur: .1 };
const harP = {}, harH = {}, harG = {}, hM = new T.Matrix4(), hC = new T.Color(), hV = new T.Vector3();
// model dosyası: bir kez iner; ağ dünya matrisine işlenir, malzeme çift yüzlü (düşük çokgenli ağdaki küçük delikler arkayı göstermesin)
function haritaYukle(m) {
  if (!harP[m]) harP[m] = LD.loadAsync(U(m)).then(g => {
    g.scene.updateMatrixWorld(true);
    /** @type {any} */ let ag = null;
    g.scene.traverse(o => { if (!ag && /** @type {any} */ (o).isMesh) ag = o; });
    if (!ag) throw new Error('ağ yok');
    const mt = ag.material;
    mt.metalness = 0;
    mt.roughness = .9;
    mt.side = T.DoubleSide;
    if (HRENK[m]) mt.color.setRGB(HRENK[m][0], HRENK[m][1], HRENK[m][2]);
    if (ISIMA[m] && mt.map) { mt.emissiveMap = mt.map; mt.emissive.setRGB(1, 1, 1); mt.emissiveIntensity = ISIMA[m]; }
    const geo = ag.geometry.clone().applyMatrix4(ag.matrixWorld);
    for (const a in geo.attributes) if (!/^(position|normal|uv)$/.test(a)) geo.deleteAttribute(a);
    return harH[m] = { geo, mat: ag.material };
  }).catch(e => { harH[m] = null; console.warn('Harita modeli yüklenemedi', m, e); return null; });
  return harP[m];
}
// modeli eski ağın kutusuna oturt: yatayda ortası, tabanı eski ağın tabanı; (anahtar, model) başına bir kez
function haritaGeo(t, m, eski, key) {
  const id = key + '|' + m;
  if (harG[id]) return harG[id];
  const geo = harH[m].geo.clone();
  if (t.kes || t.bic) haritaBic(geo, t);
  if (t.egik) geo.rotateX(t.egik);
  if (t.don) geo.rotateY(t.don);
  if (t.ayna) {
    geo.scale(-1, 1, 1);
    const ix = geo.index;
    if (ix) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); }
  }
  if (t.yari && geo.index) {
    geo.computeBoundingBox();
    const ix = geo.index, ps = geo.attributes.position, zo = (geo.boundingBox.min.z + geo.boundingBox.max.z) / 2, kal = [];
    for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (ps.getZ(a) + ps.getZ(b) + ps.getZ(c) > zo * 3) kal.push(a, b, c); }
    geo.setIndex(kal);
  }
  if (t.ham) { geo.computeBoundingSphere(); geo.userData = { key }; return harG[id] = geo; } // ağ zaten yapı ölçüsünde (bic kurdu)
  if (eski && !eski.boundingBox) eski.computeBoundingBox();
  haritaKutu(geo);
  const b0 = t.kutu ? new T.Box3(new T.Vector3(...t.kutu[0]), new T.Vector3(...t.kutu[1])) : eski.boundingBox, b1 = geo.boundingBox, h0 = b0.max.y - b0.min.y, h1 = Math.max(1e-4, b1.max.y - b1.min.y), boy = t.boy || 1;
  let s, ox = t.orta ? t.orta[0] : (b1.min.x + b1.max.x) / 2, oz = t.orta ? t.orta[1] : (b1.min.z + b1.max.z) / 2, hx = (b0.min.x + b0.max.x) / 2, hz = (b0.min.z + b0.max.z) / 2;
  if (t.tut) {
    s = (t.tut.e[1] - b0.min.y) / Math.max(1e-4, t.tut.m[1] - b1.min.y) * boy;
    ox = t.tut.m[0]; oz = t.tut.m[2]; hx = t.tut.e[0]; hz = t.tut.e[2];
  } else if (t.gen) s = Math.max(b0.max.x - b0.min.x, b0.max.z - b0.min.z) / Math.max(1e-4, b1.max.x - b1.min.x, b1.max.z - b1.min.z) * boy;
  else s = h0 / h1 * boy;
  geo.translate(-ox, -b1.min.y, -oz).scale(s * (t.en || 1), s, s * (t.enz || t.en || 1)).translate(hx, b0.min.y + (t.yer || 0) * h0, hz);
  geo.computeBoundingSphere();
  geo.userData = eski ? eski.userData : { key }; // anahtar aynı kalır (testler ve tür seçimi)
  return harG[id] = geo;
}
// ham ağda üçgen atma (kes) ve köşe oynatma (bic); yüzey yönleri yeniden hesaplanmaz (esnetme küçükse gölgelendirme farkı görünmez;
// büyük dönüşte bic yönü kendisi döndürür)
function haritaBic(geo, t) {
  const ps = geo.attributes.position, ix = geo.index, v = [0, 0, 0];
  if (t.kes && ix) {
    const kal = [];
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2), x = (ps.getX(a) + ps.getX(b) + ps.getX(c)) / 3, y = (ps.getY(a) + ps.getY(b) + ps.getY(c)) / 3, z = (ps.getZ(a) + ps.getZ(b) + ps.getZ(c)) / 3;
      if (!t.kes.some(k => x >= k[0] && x <= k[3] && y >= k[1] && y <= k[4] && z >= k[2] && z <= k[5])) kal.push(a, b, c);
    }
    geo.setIndex(kal);
  }
  // bic(köşe, yüzey yönü): yönü de döndüren biçimlendirme (ağacın burulması) ikinci diziyi değiştirir
  const ns = geo.attributes.normal, n = [0, 0, 0];
  if (t.bic) for (let i = 0; i < ps.count; i++) {
    v[0] = ps.getX(i); v[1] = ps.getY(i); v[2] = ps.getZ(i);
    if (ns) { n[0] = ns.getX(i); n[1] = ns.getY(i); n[2] = ns.getZ(i); }
    t.bic(v, n); ps.setXYZ(i, v[0], v[1], v[2]);
    if (ns) ns.setXYZ(i, n[0], n[1], n[2]);
  }
}
// kutu yalnız kullanılan köşelerden (yarısı atılmış modelde atılan köşeler sayılmaz)
function haritaKutu(geo) {
  const ix = geo.index, ps = geo.attributes.position, b = geo.boundingBox = new T.Box3();
  if (!ix) return b.setFromBufferAttribute(ps);
  for (let i = 0; i < ix.count; i++) b.expandByPoint(hV.fromBufferAttribute(ps, ix.getX(i)));
  return b;
}
// birden çok modeli olan türde örnek hangi modeli alır: yalnız yerine bağlı (rastgele sayı tüketmez, harita aynı kalır)
export const haritaSec = (x, z, n) => ((Math.imul(Math.round(x * 16), 73856093) ^ Math.imul(Math.round(z * 16), 19349663)) >>> 0) % n;
// parça geometrisi: köşe verisi paylaşılır, sınır küresi parçadaki örneklerin dünyadaki yerinden (vegInst ile aynı kural)
function haritaParca(im, geo) {
  const g = new T.BufferGeometry();
  for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
  if (geo.index) g.setIndex(geo.index);
  g.userData = geo.userData;
  const bs = geo.boundingSphere, gr = bs.radius + bs.center.length(), e = im.instanceMatrix.array;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, sm = 1;
  for (let i = 0; i < im.count; i++) {
    const o = i * 16, x = e[o + 12], y = e[o + 13], z = e[o + 14];
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    sm = Math.max(sm, Math.hypot(e[o], e[o + 1], e[o + 2]), Math.hypot(e[o + 4], e[o + 5], e[o + 6]), Math.hypot(e[o + 8], e[o + 9], e[o + 10]));
  }
  g.boundingSphere = new T.Sphere(new T.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + gr * sm);
  im.geometry = g;
  im.boundingSphere = g.boundingSphere; // örnekli ağın kendi küresi: yoksa three bunu geometri küresinden yanlış türetir
  im.boundingBox = null;
}
// im: vegInst'in bir parçası. yeni: tür birkaç modele bölünürse eklenen her yeni parça için çağrılır (uzaklık kırpma listesi)
// bi: diyar (0 Koru, 1 Bozkır, 2 Mezarlık): satırın o diyardaki çarpanı (koru, bozkir, gece) örnek renklerine işlenir
const DIYAR = ['koru', 'bozkir', 'gece'];
export function haritaInst(im, yeni, bi) {
  if (!meshyOn() || !im) return;
  const eski = im.geometry, key = eski.userData && eski.userData.key, t = key && HARITA.find(h => h.k.test(key));
  if (!t) return;
  const tak = () => {
    const L = t.model.filter(m => harH[m]);
    if (!L.length || im.geometry !== eski || !im.parent) return; // model yok ya da bu arada harita yeniden kuruldu
    const rk = t[DIYAR[bi]];
    if (rk && im.instanceColor) {
      for (let i = 0; i < im.count; i++) { im.getColorAt(i, hC); im.setColorAt(i, hC.setRGB(hC.r * rk[0], hC.g * rk[1], hC.b * rk[2])); }
      im.instanceColor.needsUpdate = true;
    }
    if (L.length == 1) { haritaParca(im, haritaGeo(t, L[0], eski, key)); im.material = harH[L[0]].mat; return; }
    const kume = L.map(() => []);
    for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, hM); kume[haritaSec(hM.elements[12], hM.elements[14], L.length)].push(i); }
    const ilk = kume.findIndex(k => k.length);
    L.forEach((m, j) => {
      if (j == ilk || !kume[j].length) return;
      const y = new T.InstancedMesh(eski, harH[m].mat, kume[j].length);
      kume[j].forEach((i, n) => { im.getMatrixAt(i, hM); y.setMatrixAt(n, hM); if (im.instanceColor) { im.getColorAt(i, hC); y.setColorAt(n, hC); } });
      y.castShadow = im.castShadow; y.receiveShadow = im.receiveShadow; y.visible = im.visible;
      haritaParca(y, haritaGeo(t, m, eski, key));
      im.parent.add(y);
      if (yeni) yeni(y);
    });
    kume[ilk].forEach((i, n) => { if (i == n) return; im.getMatrixAt(i, hM); im.setMatrixAt(n, hM); if (im.instanceColor) { im.getColorAt(i, hC); im.setColorAt(n, hC); } });
    im.count = kume[ilk].length;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    haritaParca(im, haritaGeo(t, L[ilk], eski, key));
    im.material = harH[L[ilk]].mat;
  };
  // hepsi inmiş (ya da inemeyeceği belli olmuş) ise hemen: aşama yeniden kurulurken eski ağ bir kare bile görünmesin
  if (t.model.every(m => m in harH)) return tak();
  Promise.all(t.model.map(haritaYukle)).then(tak);
}

// tek ağ (kös): model inince geometri ve malzeme yerinde değişir. Ağın kendisi aynı kalır: yeri, gölgesi, vurulunca ölçek oynaması,
// etkileşimi eski koddan gelir. Yüklenemezse eski ağ kalır. sonra: model takılınca çağrılır. gece: Mezarlık (satırın gece çarpanı
// malzemenin kopyasına işlenir; kopya model ve renk başına bir kez yapılır, dokuyu paylaşır)
const geceM = {};
function geceMat(m, r) {
  const id = m + r.join();
  if (!geceM[id]) { geceM[id] = harH[m].mat.clone(); geceM[id].color.setRGB(geceM[id].color.r * r[0], geceM[id].color.g * r[1], geceM[id].color.b * r[2]); }
  return geceM[id];
}
export function haritaAg(ag, sonra, gece) {
  if (!meshyOn() || !ag) return;
  const eski = ag.geometry, key = eski.userData && eski.userData.key, t = key && HARITA.find(h => h.k.test(key));
  if (!t) return;
  const m = t.model[0], tak = () => { if (harH[m] && ag.geometry === eski) { ag.geometry = haritaGeo(t, m, eski, key); ag.material = gece && t.gece ? geceMat(m, t.gece) : harH[m].mat; if (sonra) sonra(); } };
  if (m in harH) return tak();
  haritaYukle(m).then(tak);
}

// simge yapıların parçaları (world/mapm.js: dikilitaş, dikili taş, yurt, Ulu Kayın, devrik araba, palmiye, gözcü kulesi, dev kafatası,
// kırık sütun, kuyu, dev kaburga, gölgelik;
// world/build.js: devrik kütük). Yapının geometrisi tek ağda
// birleşir; yeni modeli olan parçalar birleşime girmez, ayrı döner (mapm.js yp). Model inmişse parçalar model başına tek örnekli ağla
// çizilir; inmemişse eski geometrileri ayrı bir ağda çizilir, model inince o ağ kaldırılıp yerine örnekli ağ konur. Dosya yüklenemezse
// eski ağ kalır (parça hiç boş kalmaz); yüklenemeyeceği belliyse parçalar baştan yapının ağına katılır (simgeVar yanlış döner).
// Engel, basamak, ödül yeri, harita işareti yapının c listesinden gelir; buraya bağlı değildir.
// boy: eski parçanın boyunun katı. en: yatay ölçeğin katı (boya göre; model eski parçadan tıknazsa engelin içinde kalsın diye inceltilir).
// gen: sayı ise boy yerine yatay genişlik bu kadar birim olur (× boy). don: y dönüşü (modelin önü +z'ye: yapının ortasına bakan yüz, kapı).
// yer: tabanı kaldır (parça boyunun oranı; eksi: göm). orta: modelin gövdesinin [x,z] yeri (dönüşten sonra; kutusunun ortası değilse).
// gece: Mezarlık'ta örnek rengi çarpanı (aynı model Koru ya da Bozkır'da da var: orada dokunulmaz; HRENK modelin her yerdeki rengidir).
// enz: z ölçeğinin katı (verilmezse en). kes, bic, egik: HARITA'daki gibi ham ağa uygulanır.
// ham: ağ bic ile doğrudan yapı ölçüsünde kurulmuş, kutuya oturtulmaz ve ölçeklenmez (parçanın yalnız yeri ve dönüşü işler).
// yatay: [en az, en çok] yatay ölçek (boyu parçadan parçaya değişen türde en bu aralıkta kalır). Parça kendi rengini verebilir
// (p.c: örnek rengi çarpanı; aynı model başka diyarda başka taşın yanında duruyorsa), gece çarpanıyla çarpılır.
// Parçanın kendi uzunluğu varsa (p.w: devrik kütük) model x'te o kadar uzar (× uz), kalınlığı sabit kalır (kalin: [y, z] ölçeği).
// kule ölçüleri (ham model birimi; tools/simge-parca-cek.mjs dökümüyle doğrulanır): yb döşemenin altı, ya modelin tabanı, k alt bölümün
// boyuna esneme katı, dar ayakların yerde içe çekilme payı (ayaklar eski engellerin üstüne), oz döşemenin z ortası (merdiven öne taşık)
// dev kaburga: model tek bir C eğrisi (x-y düzleminde; ayağı x .2, karnı x .5, ucu x -.6); kalın ve kısa. Eski kaburga ince ve
// uzundu, ayağı karnının altındaydı. Modelin köşeleri kendi orta çizgisine (MK: ayaktan uca) göre ölçülür (çizgi boyunca yer + çizgiye
// dik sapma), sonra eski kaburganın orta çizgisine (EK: omurgadan uzaklık, yükseklik; mapm.js skeleton'daki limb noktaları) aynı
// oranda taşınır; sapma kalin katıyla büyür (uzama 4 kat, kalınlık 2,3 kat: kaburga incelir). kum: ayaktaki kum yığını (bu kotun altı)
// atılır: yığın bükülünce yayılıyordu, ayak eskisi gibi yere gömülür. Sonuç doğrudan yapı ölçüsündedir (SIMGE ham: oturtma ve ölçek yok).
const KAB = { kum: -.855, kalin: 2.3,
  MK: [[.15, -.86], [.21, -.7], [.3, -.55], [.42, -.4], [.48, -.2], [.5, 0], [.47, .2], [.4, .38], [.3, .55], [.15, .7], [-.05, .8], [-.3, .82], [-.5, .76], [-.66, .66]],
  EK: [[6, -.4], [6.2, 1.6], [5.4, 4.2], [3.2, 6], [.5, 6.1]] };
// çizgi: noktalar arası uzunluklar ve toplam; yer(L, u): çizgi boyunca u (0-1) oranındaki nokta ve yönü
function cizgi(P) { const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, d, L: d[d.length - 1] }; }
// yumuşak eğri (Catmull-Rom) üstünden sık örnekleme: eski kaburga da beş noktadan geçen eğriydi
function egri(P, n) {
  const o = [], q = i => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2);
    o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - 3 * c[j] + d[j] - a[j]) * t * t * t)));
  }
  o.push(P[P.length - 1]);
  return o;
}
let kabM = null, kabE = null;
function kaburgaBuk(v, n) {
  if (!kabM) { kabM = cizgi(egri(KAB.MK, 4)); kabE = cizgi(egri(KAB.EK, 12)); }
  // modelin orta çizgisinde en yakın nokta: parça parça izdüşüm
  const P = kabM.P; let en = 1e9, u = 0, sap = 0, ya = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const ax = P[i][0], ay = P[i][1], bx = P[i + 1][0] - ax, by = P[i + 1][1] - ay, L2 = bx * bx + by * by,
      t = Math.max(i ? 0 : -9, Math.min(i < P.length - 2 ? 1 : 9, ((v[0] - ax) * bx + (v[1] - ay) * by) / L2)), dx = v[0] - ax - bx * t, dy = v[1] - ay - by * t, d = dx * dx + dy * dy;
    if (d < en) { en = d; const L = Math.sqrt(L2); u = (kabM.d[i] + t * L) / kabM.L; sap = (dx * by - dy * bx) / L; ya = Math.atan2(by, bx); } // sap: çizginin sağına (dışa) artı
  }
  // eski çizgide aynı oran: nokta ve yön
  const Q = kabE.P, s = Math.max(0, Math.min(1, u)) * kabE.L; let j = 0;
  while (j < Q.length - 2 && kabE.d[j + 1] < s) j++;
  const tx = Q[j + 1][0] - Q[j][0], ty = Q[j + 1][1] - Q[j][1], L = Math.hypot(tx, ty), f = (s - kabE.d[j]) / L + (u - Math.max(0, Math.min(1, u))) * kabM.L * KAB.kalin / L, k = sap * KAB.kalin;
  v[0] = Q[j][0] + tx * f + ty / L * k;
  v[1] = Q[j][1] + ty * f - tx / L * k;
  v[2] *= KAB.kalin;
  // yüzey yönü: çizginin yönü ne kadar döndüyse o kadar döner
  const a = Math.atan2(ty, tx) - ya, c = Math.cos(a), sn = Math.sin(a), nx = n[0], ny = n[1];
  n[0] = nx * c - ny * sn; n[1] = nx * sn + ny * c;
}
const KULE = { yb: -.134, ya: -.952, k: 1.5765, dar: .15, boy: 1.1765, en: .963, enz: 1.1296, oz: -.103, yer: -.0275 },
  KAFA = { boy: 1, en: .714, enz: .806, yer: -.02 };
export const SIMGE = {
  // model eski dikilitaştan tıknaz (boy/en 2,3; eskisi 4): boyu eskiye yakın, eni engelin içinde kalsın diye yatayda inceltildi
  h_dikilitas: { boy: .92, en: .65, gece: [.62, .56, .66] },
  h_menhir: { boy: .92, yer: -.03, gece: [.56, .6, .72] },
  h_yurt: { boy: 1.2, don: .45 }, // model eski yurttan dik: duvar yarıçapı engelin içinde kalsın diye boyu %20 uzun; kapı ortaya
  // gövde engeli 3 birim yarıçap: model geniş gövdeli, yatayda inceltildi. don: köklerin arası sandığın (0, 5.2) önüne gelsin
  h_ulukayin: { boy: 1.05, en: .62, yer: -.02, don: 4, orta: [-.003, -.036] },
  h_araba: { gen: 3.8, boy: 1, don: -.5, yer: -.04 }, // genişlik engelin çapı; gövdesi eski arabanın uzandığı yöne
  h_palmiye: { boy: 1, yer: -.03 },
  // devrik kütük (world/build.js): eski kütük 5-8 birim uzun, .9 kalın; engelleri uçlara varmaz, model biraz kısa tutuldu
  h_devrikkutuk: { gen: 1, uz: .9, kalin: [4.2, 4.6] },
  // gözcü kulesi (mapm.js tower): döşemenin üstü eski basamağın üstünde (7,25), döşeme 4,7 birimlik basamağa, ayaklar eski ayak
  // engellerine denk gelsin diye model üç yönde ayrı ölçeklenir ve ham ağda döşemenin altı (ayaklar, çaprazlar, merdiven) boyuna
  // esnetilir: modelin ayakları kısa, eski kulenin döşemesi yüksek. Merdivenin ayağı öndeki sıçrama taşına basmasın diye dikleştirilir.
  // Tepedeki bayrak bezi atılır: dalgalanan bayrak oyunun kendisinden gelir (build.js mkFlag, direğin tepesine)
  h_kule: {
    boy: KULE.boy, en: KULE.en, enz: KULE.enz, yer: KULE.yer, orta: [0, KULE.oz],
    kes: [[.07, .68, -1, 1, 1, 1]],
    bic: v => {
      if (v[2] > .3 && Math.abs(v[0] - .04) < .24 && v[1] < 0) v[2] = .3 + (v[2] - .3) * .4;
      if (v[1] < KULE.yb) {
        const g = 1 - KULE.dar * (KULE.yb - v[1]) / (KULE.yb - KULE.ya);
        v[0] *= g; v[2] = KULE.oz + (v[2] - KULE.oz) * g; v[1] = KULE.yb + (v[1] - KULE.yb) * KULE.k;
      }
    }
  },
  // dev kafatası (mapm.js skeleton): yüzü +x'e (eski kafanın göz çukurları); tepesi engelin tepesinde (7), eni boyu engelin çapında
  h_kafatasi: { boy: KAFA.boy, en: KAFA.en, enz: KAFA.enz, yer: KAFA.yer, don: Math.PI / 2, gece: [.6, .62, .74] },
  // kırık sütun (mapm.js pillar: tapınakta dört, mesada üç; boyları 1,2-3): boyu parçanın boyu, kare kaidesi engelin (yarıçap .6-.65)
  // içinde kalsın diye yatay ölçek sınırlı (yatay: en az, en çok; kısa sütun cüceleşmez, biraz basık kalır)
  h_sutun: { boy: 1, yatay: [1.9, 2.25], yer: -.02, gece: [.62, .62, .7] },
  // kervansaray kuyusu: bilezik eski bileziğin çapında (2,5; engel 1,3), ağzı engelin tepesinde (~1); çıkrık üstte kalır
  h_kuyu: { gen: 2.62, boy: 1, yer: -.02 },
  // vaha gölgeliği: direkler eski dört çubuğun (±1.7, ±1.5) biraz dışında, engelin (yarıçap 2) çevresinde; açık yüzü suya bakar
  h_golgelik: { gen: 3.7, boy: 1, yer: -.02 },
  // dev kaburga (mapm.js skeleton): ham ağ eski kaburganın eğrisine yeniden bükülür (KABURGA): ayağı eski ayak engelinde, ucu omurgada
  h_kaburga: { ham: 1, kes: [[-1, -1, -1, 1, KAB.kum, 1]], bic: kaburgaBuk, gece: [.6, .62, .74] }
};
const BIRIM = [[-.5, 0, -.5], [.5, 1, .5]], sP = new T.Vector3(), sQ = new T.Quaternion(), sS = new T.Vector3(), sY = new T.Vector3(0, 1, 0), sM = new T.Matrix4();
export const simgeVar = m => meshyOn() && !!SIMGE[m] && harH[m] !== null;
// L: bir yapının parçaları { m: model, g: eski geometri (GEO), x, y, z: tabanının yapı içindeki yeri, ry: y dönüşü,
// h: boyu (verilmezse eski geometrinin tepesinden), w: uzunluğu (yalnız uzunluğu parçadan parçaya değişen tür) };
// M: yapının dünya matrisi; kok: ağların ekleneceği grup; eskiAg(parçalar): eski geometrileri tek ağ yapıp kok'a ekler, ağı döndürür;
// gece: Mezarlık (gece rengi çarpanı uygulanır)
export function simgeKur(L, M, kok, eskiAg, gece) {
  const tur = {};
  for (const p of L) (tur[p.m] || (tur[p.m] = [])).push(p);
  for (const m in tur) {
    const ps = tur[m], t = SIMGE[m];
    // eski parçanın boyu geometrisinden (tabanından en üst köşesine)
    for (const p of ps) if (p.h == null) { let u = -1e9; for (let i = 1; i < p.g.p.length; i += 3) u = Math.max(u, p.g.p[i]); p.h = u - p.y; }
    const kur = () => {
      const geo = haritaGeo({ don: t.don, orta: t.orta, gen: t.gen ? 1 : 0, boy: 1, kutu: BIRIM, kes: t.kes, bic: t.bic, egik: t.egik, ham: t.ham }, m, null, 'simge'),
        im = new T.InstancedMesh(geo, harH[m].mat, ps.length);
      ps.forEach((p, i) => {
        const uz = p.w != null && t.kalin, sy = uz ? t.kalin[0] : (t.gen || p.h) * (t.boy || 1), sy2 = t.yatay ? Math.max(t.yatay[0], Math.min(t.yatay[1], sy)) : sy,
          sx = uz ? p.w * (t.uz || 1) : sy2 * (t.en || 1), sz = uz ? t.kalin[1] : sy2 * (t.enz || t.en || 1);
        if (t.ham) sS.set(1, 1, 1); else sS.set(sx, sy, sz);
        sM.compose(sP.set(p.x, p.y + (t.yer || 0) * p.h, p.z), sQ.setFromAxisAngle(sY, p.ry || 0), sS).premultiply(M);
        im.setMatrixAt(i, sM);
        const g = gece && t.gece;
        if (g || p.c) im.setColorAt(i, hC.setRGB((g ? g[0] : 1) * (p.c ? p.c[0] : 1), (g ? g[1] : 1) * (p.c ? p.c[1] : 1), (g ? g[2] : 1) * (p.c ? p.c[2] : 1)));
        else if (ps.some(q => q.c)) im.setColorAt(i, hC.setRGB(1, 1, 1));
      });
      im.castShadow = im.receiveShadow = true;
      im.userData.own = 1;
      im.userData.simge = m;
      im.computeBoundingSphere();
      kok.add(im);
    };
    if (harH[m]) { kur(); continue; }
    const eski = eskiAg(ps);
    haritaYukle(m).then(h => {
      if (!h || !kok.children.includes(eski)) return; // yüklenemedi (eski ağ kalır) ya da bu arada dünya yeniden kuruldu
      kur();
      kok.remove(eski);
      eski.geometry.dispose();
    });
  }
}

const LD = new GLTFLoader(), cache = {};
function malzeme(o) {
  if (!o.isMesh) return;
  const mt = o.material;
  mt.metalness = 0;
  mt.roughness = .8;
  mt.color.multiplyScalar(1.1);
  if (mt.map) {
    mt.emissiveMap = mt.map;
    mt.emissive.setRGB(1, 1, 1);
    mt.emissiveIntensity = .16;
  }
}
function yukle(k) {
  if (!cache[k]) {
    cache[k] = LD.loadAsync(PROP[k].url).then(g => {
      g.scene.traverse(malzeme);
      g.scene.updateMatrixWorld(true);
      const b = new T.Box3().setFromObject(g.scene);
      return { scene: g.scene, b };
    }).catch(e => {
      delete cache[k];
      throw e;
    });
  }
  return cache[k];
}
export function glbPropHazirla(...ks) {
  if (!meshyOn()) return;
  for (const k of ks) if (PROP[k]) yukle(k).catch(() => {});
}

// grup: nesnenin grubu; eski: gizlenecek eski ağ(lar); k: PROP anahtarı. sonra: model takılınca çağrılır (kopya, ölçek)
// ek: fazladan y dönüşü (eski ağın dönüşü geometrisine işlenmişse: mahzen)
export function glbProp(grup, eski, k, sonra, ek = 0) {
  if (!meshyOn() || !PROP[k] || !grup) return;
  const L = Array.isArray(eski) ? eski : [eski], p = PROP[k];
  // eski ağın yerel kutusu (grubun uzayında): boy ve taban
  const b0 = new T.Box3();
  grup.updateMatrixWorld(true);
  const ters = new T.Matrix4().copy(grup.matrixWorld).invert();
  for (const m of L) { if (!m) continue; const bb = new T.Box3().setFromObject(m); if (!bb.isEmpty()) b0.union(bb.applyMatrix4(ters)); }
  if (b0.isEmpty()) return;
  yukle(k).then(M => {
    if (!grup.parent && !grup.userData.glbBekle) return; // bu arada kaldırıldı
    const kop = M.scene.clone(true), h0 = b0.max.y - b0.min.y, h1 = Math.max(1e-4, M.b.max.y - M.b.min.y),
      w0 = Math.max(b0.max.x - b0.min.x, b0.max.z - b0.min.z), w1 = Math.max(M.b.max.x - M.b.min.x, M.b.max.z - M.b.min.z),
      s = (p.gen ? w0 / Math.max(1e-4, w1) : h0 / h1) * p.boy;
    kop.scale.setScalar(s);
    const don = p.don + ek;
    kop.rotation.y = don;
    // taban eski ağın tabanına, yatayda eski ağın ortasına
    const ox = (M.b.min.x + M.b.max.x) / 2, oz = (M.b.min.z + M.b.max.z) / 2, c = Math.cos(don), sn = Math.sin(don);
    kop.position.set((b0.min.x + b0.max.x) / 2 - (ox * c + oz * sn) * s, b0.min.y - M.b.min.y * s + p.yer * h0, (b0.min.z + b0.max.z) / 2 - (-ox * sn + oz * c) * s);
    kop.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    kop.userData.glbprop = k;
    for (const m of L) if (m) m.visible = false;
    grup.add(kop);
    if (sonra) sonra(kop, s, h0);
  }).catch(e => console.warn('Nesne modeli yüklenemedi', k, e));
}
