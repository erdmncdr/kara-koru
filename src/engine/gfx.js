// engine/gfx.js · Kara Koru
// Bu dosya tek dosyalık sürümden (v22) otomatik ayrıldı. Ortak oyun durumu core/store.js içindeki $G nesnesinde.

import { $G } from '../core/store.js';
import { THREE } from './three.js';
import { SET } from '../core/settings.js';
import { R, VMAT, cam, envG, sc } from './renderer.js';
import { MODELS } from '../geo/models.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { grassGeo } from './realtrees.js';
import { BIO } from '../world/terrain.js';

export let GU, GLSLN, VMATT, VMATG, VMATB, ghash, gBeamC, GRADE;
let beamMats;

export function __init_32() {
  // ---- grafik: ışıma + renk düzenleme, zemin ayrıntısı, rüzgârda sallanan bitkiler, oyuncuyu izleyen çimen, yumuşak sandık huzmeleri
  GU = {
    t: {
      value: 0
    }
  };
  GLSLN = 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat vnz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}\n';
}

// zemin: dünya koordinatlı lekeler, kuru yamalar, ince doku, dik yamaçta koyulaşma
export function terrHook(m, bi) {
  // Zemin dokusu burada yok: renderer.js'teki döşenen ayrıntı dokusu (DET: çizgili örgü + 900 küçük açık/koyu dikdörtgen)
  // 3,7 m'de bir yinelenip "pirinç tanesi" benekleri ve ızgara deseni üretiyordu. Doku ve kabartması kapatıldı (4 doku
  // örneği eksildi); ortalama koyulaştırması (0,72) aşağıdaki ilk çarpanda duruyor.
  m.map = null;
  m.bumpMap = null;
  m.onBeforeCompile = sh => {
    sh.uniforms.uDry = {
      value: bi == 1 ? .45 : bi == 2 ? .3 : .5
    };
    sh.uniforms.uStrata = {
      value: bi == 1 ? 1 : 0
    };
    sh.uniforms.uT = GU.t;
    sh.uniforms.uFloor = {
      value: bi == 0 ? 1 : 0
    };
    sh.uniforms.uGrave = {
      value: bi == 2 ? 1 : 0
    };
    sh.uniforms.uMoss = {
      value: bi == 2 ? new THREE.Vector3(.11, .2, .16) : new THREE.Vector3(.15, .23, .09)
    };
    sh.vertexShader = 'varying vec3 vWP;varying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');
    // rp: döndürülmüş düzlem; değer gürültüsünün kare ızgarası dünya eksenlerine hizalı görünmesin
    const col = '{vec2 xz=vWP.xz,rp=vec2(.8*xz.x-.6*xz.y,.6*xz.x+.8*xz.y);float n1=vnz(xz*.09),n2=vnz(rp*.024+17.),n3=vnz(rp*.5+3.),n4=vnz(xz*1.9+9.);float sl=1.-clamp(vWN.y,0.,1.);vec3 c=diffuseColor.rgb;' +
      'c*=.55+.2*n2-.05*uStrata;float dry=smoothstep(.48,.95,n1+(n3-.5)*.12)*uDry;c=mix(c,c*vec3(1.07,1.01,.8),dry);c=mix(c,c*vec3(.86,.96,.84),smoothstep(.55,.2,n1)*uDry*.6);' + // geniş açık-koyu alanlar, kuru yamalar
      'float gr=1.-dry;c*=1.+gr*.14*(vnz(rp*1.3+5.)-.5);' + // metre ölçeğinde yumuşak ton oynaması
      'c=mix(c,c*vec3(.7,.52,.48),uStrata*smoothstep(.14,.4,sl)*smoothstep(.3,.7,fract(vWP.y*.55+n4*.25)));c=mix(c,c*vec3(1.22,1.18,1.1),uStrata*smoothstep(.7,.9,n2)*(1.-smoothstep(.05,.2,sl)));' +
      'float flat_=1.-smoothstep(.04,.18,sl);c*=1.+uStrata*flat_*.06*sin((vWP.x*.7+vWP.z*.35)*2.6+n3*5.);' +
      'float low=uStrata*smoothstep(4.6,2.8,vWP.y)*flat_;if(low>.01){vec2 cp=vWP.xz*1.4;vec2 ci=floor(cp),cf=fract(cp);float f1=8.,f2=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 q=o+vec2(h21(ci+o),h21(ci+o+7.))-cf;float d=dot(q,q);if(d<f1){f2=f1;f1=d;}else if(d<f2)f2=d;}float crack=1.-smoothstep(.0,.07,sqrt(f2)-sqrt(f1));c=mix(c,c*vec3(.55,.45,.4),low*crack*.8);c*=1.-low*.08;}' +
      'if(uStrata>.01){c*=.96+.08*vnz(rp*9.);' + // kum tanesi (tek kat, kaba)
      'float rip=smoothstep(.3,.7,abs(sin((vWP.x*.9+vWP.z*.45)*4.2+2.5*vnz(vWP.xz*.25+9.)+.6*(n3-.5))));c*=1.+flat_*(1.-dry)*.045*(rip-.5)*2.;' + // rüzgâr dalgacıkları (kumda)
      'vec2 gc=floor(vWP.xz*1.1+2.),gf=fract(vWP.xz*1.1+2.);float pav=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 q=o+vec2(.2+.6*h21(gc+o+1.),.2+.6*h21(gc+o+4.))-gf;float e=length(q*vec2(1.,1.4+.6*h21(gc+o+6.)));float rs=.1+.14*h21(gc+o+9.);pav=max(pav,(1.-smoothstep(rs,rs+.12,e))*step(.86,h21(gc+o+2.)));}' + // yassı taşlar (seyrek, iri, yumuşak kenarlı)
      'float pavA=flat_*smoothstep(.45,.85,n2)*pav;c=mix(c,mix(vec3(.4,.22,.14),vec3(.55,.33,.2),h21(gc+3.))*(.85+.25*n3),pavA*.5);kkLeaf+=pavA*.4;}' +
      'if(uGrave>.01){float wet=smoothstep(.35,.8,vnz(rp*.08+41.)+.2*(n3-.5))*flat_;c*=1.-.38*wet;' + // ıslak koyu toprak yamaları
      'vec2 rc=floor(rp*1.3+3.),rf=fract(rp*1.3+3.);float rot=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 q=o+vec2(h21(rc+o+1.),h21(rc+o+9.))-rf;float a=h21(rc+o+4.)*6.283;vec2 r=vec2(cos(a)*q.x+sin(a)*q.y,-sin(a)*q.x+cos(a)*q.y);float e=length(r*vec2(1.,1.5+h21(rc+o+2.)));float rr_=.14+.14*h21(rc+o+7.);rot=max(rot,(1.-smoothstep(rr_,rr_+.2,e))*step(.8,h21(rc+o+6.)));}' + // çürük yaprak öbekleri (seyrek, iri, yumuşak)
      'float rotA=rot*smoothstep(.35,.75,vnz(rp*.5+17.));c=mix(c,vec3(.2,.15,.1),rotA*.38*(1.-wet*.4));kkLeaf+=rotA*.25;' +
      'float gms=smoothstep(.38,.85,vnz(rp*.4+23.)+.15*(n3-.5))*flat_;c=mix(c,uMoss*(.85+.2*n3),gms*.6);' + // yosun
      'float ciplak=smoothstep(.5,.72,vnz(rp*.13+63.)+.16*(n3-.5))*flat_*(1.-wet);c=mix(c,vec3(.27,.235,.25)*(.88+.24*n3),ciplak*.55);' + // çıplak soğuk toprak: yosunla arasında renk geçişi
      'vec2 tc=floor(rp*.5+5.),tf=fract(rp*.5+5.);float tas=0.,tk=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 q=o+vec2(.3+.4*h21(tc+o+1.),.3+.4*h21(tc+o+4.))-tf;float a=(h21(tc+o+8.)-.5)*.7;vec2 r=vec2(cos(a)*q.x+sin(a)*q.y,-sin(a)*q.x+cos(a)*q.y);float e=max(abs(r.x),abs(r.y)*(1.15+.4*h21(tc+o+6.)));float rs=.3+.1*h21(tc+o+9.);float t=(1.-smoothstep(rs,rs+.06,e))*step(.2,h21(tc+o+2.));if(t>tas){tas=t;tk=h21(tc+o+3.);}}' + // eski mezarlık döşemesi: iri, köşeli yassı taşlar (1,2-1,6 m), yalnız dar öbeklerde
      'float tasA=tas*flat_*smoothstep(.66,.74,vnz(rp*.055+88.)+.06*(n3-.5));c=mix(c,vec3(.17,.185,.215)*(.74+.42*tk)*(.88+.24*vnz(rp*2.2+7.)),tasA*.72);}' +
      'if(uFloor>.01){vec3 c0=vColor.rgb;float lit=uFloor*smoothstep(1.02,1.24,c0.r/(c0.g+1e-4))*flat_;' + // orman içi: köşe rengi kahverengiye kaymış yerler
      'vec2 lp=rp*2.3,li=floor(lp),lf=fract(lp);float leaf=0.;vec3 lcol=vec3(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 cc=o+vec2(h21(li+o+3.),h21(li+o+5.));vec2 d=lf-cc;float a=h21(li+o+8.)*6.283;vec2 r=vec2(cos(a)*d.x+sin(a)*d.y,-sin(a)*d.x+cos(a)*d.y);float e=length(r*vec2(1.,1.9));float k=(1.-smoothstep(.16,.36,e))*step(.74,h21(li+o+13.));if(k>leaf){leaf=k;float hh=h21(li+o+11.);lcol=mix(vec3(.36,.24,.13),vec3(.52,.37,.19),hh);}}' + // yaprak döküntüsü (seyrek, iri, düşük karşıtlık)
      'c=mix(c,lcol*(.9+.2*n3),lit*leaf*.28);kkLeaf=lit*leaf*.25;' +
      'float ms=smoothstep(.4,.88,vnz(rp*.33+31.)+.18*(n3-.5));c=mix(c,uMoss*(.85+.25*n3),uFloor*ms*(.16+.3*lit)*flat_);}' + // yosun yamaları
      'c*=.94+.07*n3+.03*n4;c=mix(c,c*vec3(.62,.6,.62),smoothstep(.2,.55,sl));' +
      'float cs=vnz(vWP.xz*.012+vec2(uT*.006,uT*.0025))*.6+vnz(vWP.xz*.03+vec2(uT*.004,0.))*.4;c*=1.-.28*smoothstep(.5,.72,cs);' + // bulut gölgesi
      'diffuseColor.rgb=c;}';
    // yüzey kabartısı: yarım metrelik yumuşak tümsekler (dokulu kabartmanın yerine)
    const nrm = '{vec2 bp=vec2(.8*vWP.x-.6*vWP.z,.6*vWP.x+.8*vWP.z)*.55+2.;float b1=vnz(bp),b2=vnz(bp+vec2(.12,0.)),b3=vnz(bp+vec2(0.,.12));vec3 off=(viewMatrix*vec4((b1-b2)*.8,0.,(b1-b3)*.8,0.)).xyz;normal=normalize(normal+off*(1.-smoothstep(.2,.55,1.-clamp(vWN.y,0.,1.))));normal=normalize(normal+vec3(-dFdx(kkLeaf),-dFdy(kkLeaf),0.)*.8);}';
    sh.fragmentShader = 'varying vec3 vWP;varying vec3 vWN;uniform float uDry;uniform float uStrata;uniform float uT;uniform float uFloor;uniform float uGrave;uniform vec3 uMoss;float kkLeaf=0.;\n' + GLSLN + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + col).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + nrm);
  };
  m.customProgramCacheKey = () => 'terr' + bi;
}
// rüzgâr: nesne uzayında yüksekliğe göre salınım; kök sabit kalır

// rüzgâr: nesne uzayında yüksekliğe göre salınım; kök sabit kalır
export function swayMat(k1, k2) {
  if (!VMAT.clone) return VMAT;
  const m = VMAT.clone();
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = GU.t;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 ip=vec3(0.);\n#ifdef USE_INSTANCING\nip=instanceMatrix[3].xyz;\n#endif\nfloat h=max(transformed.y,0.),w=sin(uT*1.5+ip.x*.23+ip.z*.19)*.55+sin(uT*2.7+ip.x*.61-ip.z*.4)*.25+sin(uT*.6+ip.z*.04+ip.x*.03)*.45;float a=' + k1 + '*h+' + k2 + '*h*h;transformed.x+=w*a;transformed.z+=w*a*.55;}');
  };
  m.customProgramCacheKey = () => 'sway' + k1 + k2;
  return m;
}

export function __init_33() {
  VMATT = swayMat('0.0', '0.0045');
  VMATG = swayMat('0.2', '0.0');
  VMATB = swayMat('0.025', '0.0');
}

export function VEGM(geo) {
  if (geo.userData && geo.userData.mat) return geo.userData.mat; // gerçekçi ağaçlar: kabuk / yaprak malzemesi geometride
  const k = geo.userData && geo.userData.key || '';
  if (/^(grass|fern|flw|reed|gf)/.test(k)) return VMATG;
  if (/^(pine|oak|palm|dead)/.test(k)) return VMATT;
  if (/^(bush|dbush)/.test(k)) return VMATB;
  return VMAT;
}
// oyuncuyu izleyen gür çimen

export function __init_34() {
  // oyuncuyu izleyen gür çimen
  $G.GF = null;
  ghash = (a, b) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
}

// yer sisi (Mezarlık): alçak, yavaş kayan yarı saydam levhalar; dünya grubuna eklenir, haritayla silinir
export function fogSheets(bi, M, WG) {
  if (bi == 1 || SET.q == 0) return;
  const river = bi == 0; // Koru: ırmak kıyısında soluk sabah sisi; Mezarlık: her çukurda mor sis
  const geo = new THREE.PlaneGeometry(64, 64, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      t: GU.t,
      col: {
        value: river ? sc.fog.color.clone().lerp(new THREE.Color(1, 1, 1), .4).multiplyScalar(1.3) : sc.fog.color.clone().multiplyScalar(1.9)
      },
      op: {
        value: river ? .2 : .3
      }
    },
    vertexShader: 'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: GLSLN + 'uniform float t;uniform vec3 col;uniform float op;varying vec2 vU;varying float vD;void main(){vec2 p=vU*5.;float n=vnz(p+vec2(t*.04,t*.015))*.6+vnz(p*2.3-vec2(t*.025,0.))*.4;float e=smoothstep(0.,.38,vU.x)*smoothstep(1.,.62,vU.x)*smoothstep(0.,.38,vU.y)*smoothstep(1.,.62,vU.y);float a=smoothstep(.42,.8,n)*e*op*smoothstep(3.,14.,vD);gl_FragColor=vec4(col,a);\n#include <colorspace_fragment>\n}',
    transparent: true,
    depthWrite: false,
    fog: false
  });
  mat.userData.own = 1;
  let n = 0;
  const fparts = [];
  for (let k = 0; k < 600 && n < (river ? 10 : 16); k++) {
    const x = Math.random() * 480 - 240,
      z = Math.random() * 480 - 240,
      h = M.ht(x, z);
    if (Math.hypot(x, z) < 20) continue;
    if (river ? !(M.flowD && M.flowD(x, z) < 15 && h < $G.WLV + 2.5) : h > 7.5) continue;
    // yalnız düz çukurlarda: kenarlar merkezden 1.2 m'den fazla sapmasın (yamaca saplanmasın)
    if ([[28, 0], [-28, 0], [0, 28], [0, -28], [20, 20], [-20, -20]].some(([dx, dz]) => Math.abs(M.ht(x + dx, z + dz) - h) > 1.2)) continue;
    const g2 = geo.clone();
    g2.rotateY(Math.random() * 6.28);
    g2.translate(x, h + 1.1, z);
    fparts.push(g2);
    n++;
  }
  geo.dispose();
  if (fparts.length) {
    const m = new THREE.Mesh(mergeGeometries(fparts, false), mat);
    fparts.forEach(p => p.dispose());
    m.renderOrder = 2;
    m.frustumCulled = false;
    m.userData.own = 1;
    WG.add(m);
  }
}

// Işık sütunlarının ortak gölgelendiricisi (sandık sütunu ve süs huzmeleri). Toplamalı çizilir; sis sütunu sis rengine
// boyamaz, söndürür (toplamalı malzemede sis rengi eklenince uzak sütunlar soluk, düz renkli direklere dönüyordu).
// vK: enine yumuşak sönüm çarpanı (köşe gölgelendiricisi hesaplar), vUv.y: 0 dip, 1 tepe, vD: kameraya uzaklık.
// Çıkışa renk uzayı dönüşümü bilerek uygulanmaz: son işlemesiz kalitede (q ≤ 1) kare doğrudan sRGB yazılır ve dönüşümden
// geçmiş değer toplanınca sütunun soluk ucu bile parlar, sütun ekranın tepesine dek uzayan sert bir direğe dönerdi.
const ISIK_FS = (boy, ek) => `uniform vec3 col,fogColor;uniform float fogNear,fogFar,t,op;varying vec2 vUv;varying float vK,vD,vP;
void main(){float y=vUv.y;float a=${boy};a*=vK*op*(1.-smoothstep(mix(fogNear,fogFar,${ek}),fogFar,vD));gl_FragColor=vec4(col*a,1.);}`;
function isikMat(vs, fs, col, op) {
  const m = new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(col) }, op: { value: op }, t: GU.t, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 1000 } },
    vertexShader: vs,
    fragmentShader: fs,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: true
  });
  return m;
}

// Süs huzmeleri (oyun anlamı yok): güneş/ay yönünde eğik, çapraz iki levha; Koru'da koru içinde gün batımı ışığı, Mezarlık'ta
// ay demeti. Enine ve boyuna yumuşak söner, ağır ağır titreşir, yandan görülen levha ve kameraya çok yakın huzme silinir,
// sisin yarısında kaybolur. Bozkır'da ve en düşük kalitede yok. Hepsi tek çizim çağrısı.
export function lightShafts(bi, M, WG, pts) {
  if (bi == 1 || SET.q == 0 || !pts.length) return;
  pts = pts.filter((_, i) => i % 2 == 0); // yarısı: seyrek dururlarsa ışık gibi okunur
  const W = bi == 0 ? 5 : 5.6, L = 30;
  const geo = new THREE.PlaneGeometry(W, L, 1, 1);
  geo.translate(0, L / 2, 0); // uv.y: 0 dip, 1 tepe
  const mat = isikMat(
    `attribute float aP;varying vec2 vUv;varying float vK,vD,vP;
void main(){vUv=uv;vP=aP;vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal),e=normalize(cameraPosition-w.xyz);
vec4 mv=viewMatrix*w;vD=-mv.z;vK=smoothstep(.12,.6,abs(dot(n,e)))*smoothstep(7.,24.,vD);gl_Position=projectionMatrix*mv;}`,
    ISIK_FS('pow(sin(vUv.x*3.14159),2.)*smoothstep(0.,.3,y)*smoothstep(1.,.55,y)*(.4+.6*y)*(.78+.22*sin(t*.7+vP)+.1*sin(vUv.x*23.+vP*3.+t*.4))', '.25'),
    bi == 0 ? 0xffd8a0 : 0xaab4ff, bi == 0 ? .16 : .13);
  mat.userData.own = 1;
  // bütün huzmeler tek geometri + tek mesh (önce nokta başına 2 mesh = 52 çizim çağrısıydı)
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(250, 180, -250).normalize()),
    parts = [], mt = new THREE.Matrix4(), mr = new THREE.Matrix4();
  pts.forEach(([x, z], i) => {
    for (let k = 0; k < 2; k++) {
      const g2 = geo.clone();
      g2.setAttribute('aP', new THREE.Float32BufferAttribute([i * 2.4, i * 2.4, i * 2.4, i * 2.4], 1));
      mr.makeRotationY(k * Math.PI / 2 + i * .7);
      g2.applyMatrix4(mr);
      mt.makeRotationFromQuaternion(q);
      mt.setPosition(x, M.ht(x, z) - 2, z);
      g2.applyMatrix4(mt);
      parts.push(g2);
    }
  });
  geo.dispose();
  const mg = mergeGeometries(parts, false);
  parts.forEach(p => p.dispose());
  const m = new THREE.Mesh(mg, mat);
  m.userData.beam = 1;
  m.userData.own = 1;
  m.frustumCulled = false;
  WG.add(m);
}

export function grassField(bi) {
  if ($G.GF) {
    sc.remove($G.GF.m);
    $G.GF.m.dispose();
    $G.GF = null;
  }
  if (SET.q == 0) return;
  const N = bi ? 22 : 46,
    sp = bi ? 3.4 : 1.6,
    geo = grassGeo(bi ? 5 : 3, bi == 1 ? 'dry' : bi == 2 ? 'gray' : 'green');
  const m = new THREE.InstancedMesh(geo, geo.userData.mat, N * N);
  m.castShadow = false;
  m.frustumCulled = false;
  m.receiveShadow = true;
  const c = new THREE.Color(1, 1, 1);
  for (let i = 0; i < N * N; i++) m.setColorAt(i, c);
  sc.add(m);
  $G.GF = {
    m,
    N,
    sp,
    cx: 1e9,
    cz: 1e9,
    bi,
    d: new THREE.Object3D(),
    c
  };
}

// yumuşak değer gürültüsü (0..1): çimenin sıklığı kare kare değil, yumuşak öbekler halinde değişsin
function gnz(x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  let u = x - i, v = z - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = ghash(i, j), b = ghash(i + 1, j), c = ghash(i, j + 1), d = ghash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function grassUpd() {
  if (!$G.GF || !$G.P || !$G.MAP) return;
  const g = $G.GF,
    cx = Math.floor($G.P.x / g.sp),
    cz = Math.floor($G.P.z / g.sp);
  if (cx == g.cx && cz == g.cz) return;
  g.cx = cx;
  g.cz = cz;
  const h = g.N >> 1,
    d = g.d,
    col = g.c,
    m = g.m,
    M = $G.MAP,
    C = M.C, CG = M.CG, NN = M.NN,
    thr = g.bi ? .45 : .3; // sıklık eşiği: Koru'da çayırın çoğu, öbür diyarlarda seyrek öbekler
  let k = 0;
  for (let i = 0; i < g.N; i++) for (let j = 0; j < g.N; j++, k++) {
    const ix = cx + i - h,
      iz = cz + j - h,
      r1 = ghash(ix, iz),
      r2 = ghash(iz + 7.3, ix - 3.1),
      r3 = ghash(ix * 3.1, iz * 5.7),
      x = (ix + r1) * g.sp,
      z = (iz + r2) * g.sp,
      y = $G.HT(x, z);
    let s = 0;
    if (!(y < $G.WLV + .25 || Math.hypot(x, z) < 9 || Math.abs(x) > 268 || Math.abs(z) > 268)) {
      // öbek örtüsü: iki ölçekli yumuşak gürültü; kenarda tutamlar küçülür ve seyrelir, yol kenarında da öyle
      const pt = gnz(x / 14 + 3.7, z / 14 - 1.3) * .65 + gnz(x / 4.3 - 8.1, z / 4.3 + 5.9) * .35,
        pm = M.pm ? M.pm(x, z) : 0;
      let cov = Math.min(1, Math.max(0, (pt - thr) / .16)) * Math.min(1, Math.max(0, (.34 - pm) / .22));
      if (cov > .05 && r3 < cov * 2.5) s = ((g.bi ? .75 : .85) + .7 * ghash(ix * 1.9 + .3, iz * 2.7)) * (.55 + .45 * cov);
    }
    d.position.set(x, y - .04, z);
    d.rotation.set(0, r1 * 6.283, 0);
    d.scale.set(s * (.85 + .4 * r3), s * (.7 + .6 * r2), s * (.85 + .4 * r3));
    d.updateMatrix();
    m.setMatrixAt(k, d.matrix);
    // renk: altındaki zemin köşesinin rengine doğru çekilir (kuru yamada sararır, koru içinde kahverengileşir)
    const v = (g.bi == 1 ? .95 : g.bi ? .95 : 1.08) + .22 * ghash(ix + .5, iz - .5);
    let tr = 1, tg = 1, tb = 1;
    if (C && s) {
      const q = (Math.round((z + M.O) / M.S) * NN + Math.round((x + M.O) / M.S)) * 3, w = g.bi == 1 ? .45 : .6;
      tr = 1 + (Math.min(1.5, Math.max(.6, C[q] / CG[0])) - 1) * w;
      tg = 1 + (Math.min(1.5, Math.max(.6, C[q + 1] / CG[1])) - 1) * w;
      tb = 1 + (Math.min(1.5, Math.max(.6, C[q + 2] / CG[2])) - 1) * w;
    }
    col.setRGB(v * tr, v * tg, v * tb);
    m.setColorAt(k, col);
  }
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
}
// Sandık sütunu: sandığın yerini uzaktan gösterir (oyuncu buna güvenir). Yukarı daralan koni; ortası parlak, kenarı yumuşak
// (yüzey normali ile bakış yönünün yatay açısı), dipte parlak, tepeye doğru söner, hafifçe titreşir. Sis onu sis rengine
// boyamaz, sisin son üçte birinde söndürür. Renk başına tek malzeme (önce sandık başına ayrı malzemeydi).

export function __init_35() {
  gBeamC = new THREE.CylinderGeometry(.16, .42, 12, 14, 1, true);
  gBeamC.translate(0, 6, 0);
  beamMats = {};
}

export function chestBeam(col, parent) {
  const mat = beamMats[col] || (beamMats[col] = isikMat(
    `varying vec2 vUv;varying float vK,vD,vP;
void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vec3 n=mat3(modelMatrix)*normal,e=cameraPosition-w.xyz;
float f=abs(dot(normalize(n.xz),normalize(e.xz)));vK=f*f;vP=modelMatrix[3].x*.7+modelMatrix[3].z*.9;
vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    ISIK_FS('pow(1.-y,1.7)*smoothstep(0.,.03,y)*(.84+.16*sin(y*11.-t*2.4+vP))', '.66'),
    col, .34));
  mat.uniforms.op.value = SET.q == 2 ? .34 : .52; // son işlemesiz kalitede toplama sRGB uzayında olur ve ışıma yoktur: biraz güçlü
  const m = new THREE.Mesh(gBeamC, mat);
  m.castShadow = false;
  m.receiveShadow = false;
  m.userData.beam = 1;
  parent.add(m);
  return m;
}
// son işleme: ışıma + doygunluk + vinyet + sRGB

export function __init_36() {
  // son işleme: ışıma + doygunluk + vinyet + sRGB
  GRADE = {
    uniforms: {
      tDiffuse: {
        value: null
      },
      uSat: {
        value: 1.02
      },
      uVig: {
        value: .42
      },
      uTint: {
        value: new THREE.Vector3(1, 1, 1)
      },
      uHurt: {
        value: 0
      },
      uLow: {
        value: 0
      }
    },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D tDiffuse;uniform float uSat,uVig,uHurt,uLow;uniform vec3 uTint;varying vec2 vUv;void main(){vec3 c=clamp(texture2D(tDiffuse,vUv).rgb,0.,1.);c=mix(c,c*c*(3.-2.*c),.35);c=c*.97+.012;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat*(1.-.35*uLow))*uTint;vec2 d=vUv-.5;float r2=dot(d,d);c*=1.-uVig*r2*1.5;float edge=smoothstep(.08,.5,r2);c=mix(c,vec3(.55,.05,.03),edge*clamp(uHurt*.9+uLow*.7,0.,1.));gl_FragColor=vec4(max(c,vec3(0.)),1.);}'
  };
  $G.COMP = null;
  $G.BLOOM = null;
  $G.compFail = 0;
}

export function gfxInit() {
  if ($G.COMP || $G.compFail || !THREE.EffectComposer || !THREE.UnrealBloomPass) return;
  try {
    // HDR ara tampon + MSAA. Ton eşleme ve sRGB dönüşümü en sonda OutputPass ile yapılır.
    const w = innerWidth, h = innerHeight, pr = R.getPixelRatio();
    const rt = new THREE.WebGLRenderTarget(Math.floor(w * pr), Math.floor(h * pr), { type: THREE.HalfFloatType, samples: 4 });
    $G.COMP = new THREE.EffectComposer(R, rt);
    // Composer ikinci hedefi klonlar; ışıma ve renk düzenleme için MSAA gereksiz.
    $G.COMP.renderTarget2.dispose();
    $G.COMP.renderTarget2 = new THREE.WebGLRenderTarget(rt.width, rt.height, { type: THREE.HalfFloatType });
    $G.COMP.renderTarget2.texture.name = 'EffectComposer.rt2';
    $G.COMP.readBuffer = $G.COMP.renderTarget2;
    $G.COMP.addPass(new THREE.RenderPass(sc, cam));
    // hareket bulanıklığı: artık görüntü geçişi (ayar: mb)
    if (THREE.AfterimagePass) {
      $G.AIP = new THREE.AfterimagePass(.78);
      $G.AIP.enabled = !!SET.mb;
      $G.COMP.addPass($G.AIP);
    }
    $G.BLOOM = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), .42, .5, BLOOM_TH);
    $G.COMP.addPass($G.BLOOM);
    $G.GRP = new THREE.ShaderPass(GRADE);
    $G.GRP.uniforms.uTint.value.fromArray(BIO[$G.BI].tint || [1, 1, 1]);
    $G.COMP.addPass($G.GRP);
    $G.COMP.addPass(new THREE.OutputPass());
    gfxSize();
  } catch (e) {
    console.warn('Son işleme kapatıldı:', e);
    $G.COMP = null;
    $G.compFail = 1;
  }
}

// ışıma eşiği: ışıma artık ton eşlemeden önce HDR değerler üzerinde çalışıyor
export const BLOOM_TH = 1.05;

let szT = 0;
export function gfxSize() {
  if (!$G.COMP) return;
  // Yeniden boyutlandırma art arda gelir; hedefleri yalnızca sakinleşince ayır.
  clearTimeout(szT);
  szT = setTimeout(() => {
    if (!$G.COMP) return;
    $G.COMP.setPixelRatio(R.getPixelRatio());
    $G.COMP.setSize(innerWidth, innerHeight);
  }, 120);
}

export function gfxFree() {
  if (!$G.COMP) return;
  $G.COMP.dispose();
  $G.COMP = null;
  $G.BLOOM = null;
  $G.AIP = null;
}

// ayar menüsünden: hareket bulanıklığı geçişini anında uygula
export function mbApply() {
  if ($G.AIP) $G.AIP.enabled = !!SET.mb;
}

export function gfxOn() {
  return SET.q == 2 && SET.bl !== 0 && $G.DRK > .75 && !$G.compFail;
}

export function gfxRender(dt) {
  GU.t.value += dt || 0;
  grassUpd();
  if (gfxOn()) {
    if (!$G.COMP) gfxInit();
    if ($G.COMP) {
      if ($G.AIP) $G.AIP.enabled = !!SET.mb;
      if ($G.GRP && $G.P) {
        const u = $G.GRP.uniforms, hp = $G.P.mh ? $G.P.hp / $G.P.mh : 1;
        u.uHurt.value = $G.S == 'play' ? Math.max(0, Math.min(1, ($G.P.hit || 0) / .45)) : 0;
        u.uLow.value = $G.S == 'play' && hp < .3 && $G.P.hp > 0 ? (1 - hp / .3) * (.6 + .4 * Math.sin(GU.t.value * 7)) : 0;
      }
      try {
        $G.COMP.render();
        return;
      } catch (e) {
        $G.compFail = 1;
        $G.COMP = null;
      }
    }
  } else if ($G.COMP) gfxFree();
  R.render(sc, cam);
}

// ---- veri
