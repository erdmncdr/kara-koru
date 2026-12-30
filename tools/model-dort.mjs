// GLB modelini dik izdüşümle beş yönden çeker (+z'den, +x'ten, -z'den, -x'ten, tepeden): geniş nesnelerde (kuyu, gölgelik, ağaç)
// model-bak.mjs'in dar kareleri modeli kırpar. Eksenler çizilir (x kırmızı, z mavi), kutu ölçüsü yazılır.
// node tools/model-dort.mjs <model.glb> <çıkış.png>   (CHROME ortam değişkeni Chrome yolunu verir)
import { chromium } from 'playwright';
import path from 'node:path';
const [src, out] = process.argv.slice(2);
const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1500, height: 300 } });
const kok = path.resolve('node_modules/three');
await pg.route('**/three/**', r => { const u = new URL(r.request().url()); return r.fulfill({ path: path.join(kok, u.pathname.replace(/^\/three\//, '')), contentType: 'text/javascript' }); });
await pg.route('**/model.glb', r => r.fulfill({ path: path.resolve(src), contentType: 'model/gltf-binary' }));
await pg.route('http://x/', r => r.fulfill({ contentType: 'text/html', body: `<!doctype html><body style="margin:0;background:#6d7f8c">
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">
import * as T from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(1500, 300); R.outputColorSpace = T.SRGBColorSpace; document.body.appendChild(R.domElement);
R.setScissorTest(true); R.setClearColor(0x6d7f8c);
const g = await new GLTFLoader().loadAsync('/model.glb'); const m = g.scene;
m.traverse(o => { if (o.isMesh) o.material.side = 2; });
const sc = new T.Scene(); sc.add(m); sc.add(new T.HemisphereLight(0xffffff, 0x8a7a6a, 2)); const d = new T.DirectionalLight(0xffffff, 1.2); d.position.set(2, 4, 3); sc.add(d);
const b = new T.Box3().setFromObject(m), c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()), k = Math.max(s.x, s.y, s.z) * .56;
sc.add(new T.AxesHelper(k * 1.6));
[[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 1, 0]].forEach((v, i) => {
  const cam = new T.OrthographicCamera(-k, k, k, -k, .01, 100);
  if (v[1]) cam.up.set(0, 0, -1);
  cam.position.set(c.x + v[0] * 10, c.y + v[1] * 10, c.z + v[2] * 10); cam.lookAt(c);
  R.setViewport(i * 300, 0, 300, 300); R.setScissor(i * 300, 0, 300, 300); R.render(sc, cam);
});
window.bilgi = { min: b.min.toArray().map(v => +v.toFixed(3)), max: b.max.toArray().map(v => +v.toFixed(3)) }; window.hazir = 1;
</script></body>` }));
await pg.goto('http://x/');
await pg.waitForFunction(() => window.hazir, null, { timeout: 60000 });
console.log(JSON.stringify(await pg.evaluate(() => window.bilgi)));
await pg.screenshot({ path: out });
await br.close();
