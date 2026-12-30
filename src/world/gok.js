// world/gok.js · Kara Koru
// Gök kubbesinin biçimleri: üç katmanlı ufuk dağları (yön açısına göre yükseklik dokusu), döşenen bulut dokusu ve gök
// gölgelendiricisi. Renkler burada YOK: hepsi BIO paletinden (sky, zen, band, disc, halo, cloud, starA) ve sis renginden
// çalışma anında türetilir (terrain.js paintSky). Burada yalnız biçim sabitleri durur. Unity'deki Koru/Sky bunun aynasıdır.

import { THREE } from '../engine/three.js';

// kendi tohumlu rastgelesi: Math.random'a dokunmaz (harita üretiminin sırası değişmesin), her açılışta aynı ufuk çıkar
const hs = (i, f, s) => { const x = Math.sin(i * 127.1 + f * 311.7 + s * 74.7) * 43758.5453; return x - Math.floor(x); };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// u ∈ [0,1) çevrede f kez yinelenen (dikişsiz) değer gürültüsü
function nz(u, f, s) {
  const x = u * f, i = Math.floor(x), t = x - i, k = t * t * (3 - 2 * t);
  return hs(((i % f) + f) % f, f, s) * (1 - k) + hs((((i + 1) % f) + f) % f, f, s) * k;
}
const fbm = (u, f, o, s) => { let a = 0, w = 1, n = 0; for (let k = 0; k < o; k++, f *= 2, w *= .5) a += w * nz(u, f, s + k), n += w; return a / n; };
// sırt gürültüsü: tepeler sivri, vadiler yuvarlak
const sirt = (u, f, o, s) => { let a = 0, w = 1, n = 0; for (let k = 0; k < o; k++, f *= 2, w *= .5) a += w * (1 - Math.abs(2 * nz(u, f, s + k) - 1)), n += w; return a / n; };
const fark = (u, m) => { let d = Math.abs(u - m); return d > .5 ? 1 - d : d; }; // çevre üzerinde uzaklık

// Katman ölçekleri (yakın, orta, uzak): dokudaki 0..1 değeri bu sayıyla çarpılınca ufuk üstü yükseklik (h = yön.y) olur
export const DAG_OLCEK = [.21, .25, .35];
const DAG_N = 4096;

// Diyar başına üç sırt çizgisi (h cinsinden). u = atan2(z, x) / 2π + .5
const DAG = [
  // Kara Koru: uzakta kümelenmiş sivri doruklar, ortada yuvarlak tepeler, yakında çam dişli ormanlı sırt
  u => {
    const kume = ss(.3, .7, nz(u, 4, 11));
    const uzak = .165 + .03 * nz(u, 7, 12) + .15 * kume * (.3 * nz(u, 9, 13) + .7 * Math.pow(sirt(u, 11, 4, 14), 1.25));
    const orta = .135 + .08 * (.62 * fbm(u, 6, 4, 21) + .38 * sirt(u, 9, 3, 22) * nz(u, 5, 23));
    const x = u * 460, i = Math.floor(x), cam = (1 - Math.abs(2 * (x - i) - 1)) * (.35 + .65 * hs(i, 460, 31)) * (.4 + .6 * nz(u, 40, 32));
    const yakin = .112 + .045 * fbm(u, 5, 3, 33) + .0075 * cam;
    return [yakin, orta, uzak];
  },
  // Kızıl Bozkır: uzakta yumuşak sıradağ, ortada düz tepeli masa dağları, yakında kumul ve tek tük kaya kuleleri
  u => {
    const uzak = .165 + .12 * (.6 * fbm(u, 5, 3, 41) + .4 * sirt(u, 7, 2, 42) * nz(u, 3, 43));
    const n = fbm(u, 7, 3, 51);
    const orta = .134 + .012 * fbm(u, 11, 2, 52) + .014 * ss(.4, .5, n) + .034 * ss(.5, .555, n) * (.75 + .25 * nz(u, 5, 53)) + .014 * ss(.63, .665, n);
    let yakin = .108 + .022 * fbm(u, 6, 2, 61);
    for (let k = 0; k < 9; k++) { // masa kayalar
      const m = hs(k, 9, 62), w = .004 + .008 * hs(k, 9, 63), H = .018 + .024 * hs(k, 9, 64), d = fark(u, m);
      yakin += H * ss(w, w * .82, d) + H * .28 * ss(w * 2.2, w, d);
    }
    for (let k = 0; k < 7; k++) { // kaya kuleleri
      const m = hs(k, 7, 65), w = .0011 + .0008 * hs(k, 7, 66), H = .026 + .022 * hs(k, 7, 67), d = fark(u, m);
      yakin += H * ss(w, w * .55, d) + H * .2 * ss(w * 3.5, w, d);
    }
    return [yakin, orta, uzak];
  },
  // Mezarlık: sivri, dişli sarp doruklar; yakın sırtta kümeler hâlinde dikili taşlar, mezar taşları ve kuru ağaç gövdeleri
  u => {
    const kume = ss(.25, .75, nz(u, 5, 71));
    const uzak = .16 + .03 * nz(u, 6, 72) + .16 * (.35 + .65 * kume) * Math.pow(sirt(u, 10, 5, 73), 1.5);
    const orta = .132 + .1 * sirt(u, 14, 4, 81) * (.45 + .55 * nz(u, 6, 82));
    let yakin = .112 + .026 * fbm(u, 6, 3, 91);
    for (let k = 0; k < 54; k++) {
      // altı öbek: her öbekte dokuz parça
      const ob = hs(k % 6, 6, 92), m = (ob + (hs(k, 54, 93) - .5) * .05 + 1) % 1, d = fark(u, m), tur = hs(k, 54, 94);
      if (d > .004) continue;
      if (tur < .55) { // dikili taş: yuvarlak tepeli
        const w = .0007 + .0008 * hs(k, 54, 95), H = .011 + .017 * hs(k, 54, 96), q = d / w;
        if (q < 1) yakin += H * Math.pow(1 - q * q * q * q, .5);
      } else if (tur < .8) { // mezar taşı: geniş kaide, dar gövde
        const w = .0011, H = .017 + .008 * hs(k, 54, 96);
        yakin += .0055 * ss(w, w * .8, d) + H * ss(w * .38, w * .26, d);
      } else { // kuru ağaç: gövde ve iki kırık dal
        const H = .03 + .018 * hs(k, 54, 96), w = .00045;
        yakin += H * ss(w, w * .3, d);
        for (const [o, r] of [[-.0008, .6], [.0009, .42]]) yakin += H * r * ss(w * .9, 0, fark(u, (m + o + 1) % 1));
      }
    }
    return [yakin, orta, uzak];
  }
];

const dagCache = [];
// 4096×1 RGBA: R yakın, G orta, B uzak sırt yüksekliği (DAG_OLCEK ile ölçekli)
export function dagDoku(bi) {
  if (dagCache[bi]) return dagCache[bi];
  const px = new Uint8Array(DAG_N * 4);
  for (let i = 0; i < DAG_N; i++) {
    const h = DAG[bi](i / DAG_N);
    for (let k = 0; k < 3; k++) px[i * 4 + k] = Math.round(255 * Math.min(1, Math.max(0, h[k] / DAG_OLCEK[k])));
    px[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(px, DAG_N, 1, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return dagCache[bi] = t;
}

// Bulut dokusu 256×256, döşenir: R yoğunluk (rüzgâr yönünde uzamış, eğrilmiş gürültü), G güneşe bakan kenar (yoğunluğun
// güneş yönündeki farkı; güneşin yatay yönü bütün diyarlarda aynı olduğu için dokuya gömülü)
let bulut = null;
export function bulutDoku() {
  if (bulut) return bulut;
  const N = 256, D = new Float32Array(N * N);
  const h2 = (x, y, px, py, s) => hs(((x % px) + px) % px + (((y % py) + py) % py) * 57, px, s);
  const n2 = (u, v, px, py, s) => {
    const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, ka = a * a * (3 - 2 * a), kb = b * b * (3 - 2 * b);
    return (h2(i, j, px, py, s) * (1 - ka) + h2(i + 1, j, px, py, s) * ka) * (1 - kb) + (h2(i, j + 1, px, py, s) * (1 - ka) + h2(i + 1, j + 1, px, py, s) * ka) * kb;
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let u = i / N, v = j / N;
    const wu = n2(u, v, 3, 3, 5) - .5, wv = n2(u, v, 3, 3, 6) - .5;
    u += wu * .22; v += wv * .12;
    let a = 0, w = 1, n = 0, px = 2, py = 5;
    for (let k = 0; k < 5; k++, px *= 2, py *= 2, w *= .52) a += w * n2(u, v, px, py, 7 + k), n += w;
    D[j * N + i] = a / n;
  }
  let mn = 1, mx = 0;
  for (const d of D) mn = Math.min(mn, d), mx = Math.max(mx, d);
  const px = new Uint8Array(N * N * 4), at = (i, j) => (D[((j % N + N) % N) * N + (i % N + N) % N] - mn) / (mx - mn);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const d = at(i, j), o = (j * N + i) * 4;
    px[o] = 255 * d;
    px[o + 1] = 255 * Math.min(1, Math.max(0, .5 + 3.2 * (d - at(i + 5, j - 5)))); // güneş (+x, −z) yönünde
    px[o + 2] = 0;
    px[o + 3] = 255;
  }
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return bulut = t;
}

// Diyar başına bulut biçimi: [yoğunluk eşiği alt, üst, en çok örtme]
export const BULUT = [[.44, .74, .8], [.5, .8, .6], [.46, .76, .75]];

export const GOK_VS = 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// Sıra: zirve→ufuk geçişi, güneş tarafında ışık bandı, yıldızlar, güneş/ay tekeri ve halesi, bulutlar, üç dağ katmanı (uzaktan yakına),
// en sonda ufuk pusu: h ≤ .07'de tam sis rengi, .2'ye doğru söner.
// Haritanın sise gömülmüş kenar dağları (sis renginde düz bir kesit) bu pusun içinde erir; dağlar pusun üstünden yükselir.
// Kare başına 3 doku örneği (2 bulut + 1 sırt), döngü yok.
export const GOK_FS = `uniform vec3 zen,hor,band,sunCol,discC,moonCol,sunDir,moonDir,cloudC,litC,mS;
uniform vec4 cl;
uniform float t;
uniform sampler2D rdg,cld;
varying vec3 vD;
void main(){
  vec3 d=normalize(vD);
  float h=d.y,g=clamp(h,0.,1.);
  float sa=dot(normalize(d.xz+vec2(1e-5,0.)),normalize(sunDir.xz))*.5+.5,sa2=sa*sa;
  vec3 c=mix(hor,zen,1.-exp(-g*2.8));
  c*=1.-.22*(1.-sa)*exp(-g*5.);
  c+=band*(exp(-g*g*28.)*(.28+.72*sa2)+exp(-g*6.)*sa2*sa*.3);
  vec3 q=d*80.,ip=floor(q),fp=fract(q)-.5;
  float hs=fract(sin(dot(ip,vec3(12.9898,78.233,37.719)))*43758.5453),sb=clamp((hs-.88)*8.33,0.,1.);
  c+=mix(vec3(.75,.85,1.),vec3(1.,.9,.78),fract(hs*37.))*(smoothstep(.17,.03,length(fp))*(.12+.88*sb*sb)*step(.88,hs)*smoothstep(.06,.3,h)*(.78+.22*sin(t*1.7+hs*90.))*cl.w);
  float s=max(dot(d,sunDir),0.);
  c+=sunCol*(pow(s,6.)*.26+pow(s,60.)*.45+pow(s,500.)*.5);
  c=mix(c,discC,smoothstep(.99795,.9987,s));
  float m=max(dot(d,moonDir),0.);
  c+=moonCol*(pow(m,24.)*.16+pow(m,220.)*.42);
  vec2 cp=d.xz/(g+.14);
  vec4 k1=texture2D(cld,cp*.11+vec2(t*.0035,t*.0012)),k2=texture2D(cld,cp*.31+vec2(.37+t*.006,.11));
  float ca=smoothstep(cl.x,cl.y,k1.r*.7+k2.r*.3)*smoothstep(.03,.2,h)*cl.z;
  float li=clamp((k1.g-.5)*2.4+(k2.g-.5)*1.2+.4,0.,1.);
  vec3 cc=mix(cloudC,cloudC*.55+litC,li*(.3+.7*sa2))+sunCol*pow(s,8.)*.22;
  c=mix(c,mix(c,cc,.5+.5*smoothstep(.05,.45,h)),ca);
  vec3 rd=texture2D(rdg,vec2(atan(d.z,d.x)*.15915494+.5,.5)).rgb*mS,shd=hor*.28+zen*.55;
  float rs=.25+.75*sa2;
  c=mix(c,mix(hor,shd,.36)+band*sa2*.1+sunCol*rs*.3*exp(min(h-rd.b,0.)*160.),smoothstep(rd.b+.006,rd.b-.006,h));
  c=mix(c,mix(hor,shd,.62)+band*sa2*.05+sunCol*rs*.22*exp(min(h-rd.g,0.)*220.),smoothstep(rd.g+.004,rd.g-.004,h));
  c=mix(c,mix(hor,shd,.9)+sunCol*rs*.16*exp(min(h-rd.r,0.)*300.),smoothstep(rd.r+.0025,rd.r-.0025,h));
  c=mix(c,hor,1.-smoothstep(.07,.2,h));
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/400.;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;
