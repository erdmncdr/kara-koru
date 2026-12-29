// Tripo nesne modelini (GLB) harita nesnesi olarak oyuna hazırlar: üçgen sayısı hedefe sadeleştirilir (meshoptimizer), normal ve
// metalik/pürüz dokuları ile tanjantlar atılır (oyun malzemeyi kendisi kurar), renk dokusu küçültülür. WebP ve nicemleme ayrıca
// gltf-transform CLI ile.   GLTFT=<@gltf-transform node_modules> node tools/nesne-sik.mjs <giriş.glb> <çıkış.glb> <hedef üçgen> [doku=512]
import { createRequire } from 'node:module';
import path from 'node:path';
const kok = process.env.GLTFT; if (!kok) { console.error('GLTFT ortam değişkeni gerekli'); process.exit(2); }
const req = createRequire(path.join(path.resolve(kok), 'x.js')), { NodeIO } = req('@gltf-transform/core'), F = req('@gltf-transform/functions'), { MeshoptSimplifier } = req('meshoptimizer'), sharp = req('sharp');
const [giris, cikis, hedef, doku = '512'] = process.argv.slice(2);
const io = new NodeIO(), doc = await io.read(giris), root = doc.getRoot();
const say = () => root.listMeshes().reduce((a, m) => a + m.listPrimitives().reduce((b, p) => b + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0), 0);
const n0 = say();
for (const m of root.listMaterials()) { m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null).setMetallicFactor(0).setRoughnessFactor(.9); }
for (const me of root.listMeshes()) for (const p of me.listPrimitives()) p.setAttribute('TANGENT', null);
await MeshoptSimplifier.ready;
await doc.transform(F.weld(), F.simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, +hedef / n0), error: .05, lockBorder: false }), F.prune());
for (const t of root.listTextures()) { const b = await sharp(Buffer.from(t.getImage())).resize(+doku, +doku, { fit: 'inside' }).png().toBuffer(); t.setImage(new Uint8Array(b)).setMimeType('image/png'); }
await io.write(cikis, doc);
console.log(`→ ${cikis}: ${n0} → ${say()} üçgen`);
