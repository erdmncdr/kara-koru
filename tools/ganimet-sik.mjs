// Ganimet modelini (h_kristal, h_altin, h_kalp, h_anahtar; WebP dokulu GLB) yüzlercesi birden çizilecek boya indirir: üçgen sayısı
// hedefe sadeleştirilir (meshoptimizer), renk dokusu küçültülür ve yine WebP yazılır. Sonucu tools/model-bak.mjs ile gözden geçir
// (doku dikişlerinde yırtılma olabilir).   GLTFT=<@gltf-transform node_modules> node tools/ganimet-sik.mjs <giriş.glb> <çıkış.glb> <hedef üçgen> [doku=256] [hata=.05]
import { createRequire } from 'node:module';
import path from 'node:path';
const kok = process.env.GLTFT; if (!kok) { console.error('GLTFT ortam değişkeni gerekli'); process.exit(2); }
const req = createRequire(path.join(path.resolve(kok), 'x.js')), { NodeIO } = req('@gltf-transform/core'), { EXTTextureWebP } = req('@gltf-transform/extensions'), F = req('@gltf-transform/functions'), { MeshoptSimplifier } = req('meshoptimizer'), sharp = req('sharp');
const [giris, cikis, hedef, doku = '256', hata = '.05'] = process.argv.slice(2);
const io = new NodeIO().registerExtensions([EXTTextureWebP]), doc = await io.read(giris), root = doc.getRoot();
const say = () => root.listMeshes().reduce((a, m) => a + m.listPrimitives().reduce((b, p) => b + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0), 0);
const n0 = say();
await MeshoptSimplifier.ready;
if (+hedef < n0) await doc.transform(F.weld(), F.simplify({ simplifier: MeshoptSimplifier, ratio: +hedef / n0, error: +hata, lockBorder: false }), F.prune());
for (const t of root.listTextures()) { const b = await sharp(Buffer.from(t.getImage())).resize(+doku, +doku, { fit: 'inside' }).webp({ quality: 88 }).toBuffer(); t.setImage(new Uint8Array(b)).setMimeType('image/webp'); }
await io.write(cikis, doc);
console.log(`→ ${cikis}: ${n0} → ${say()} üçgen`);
