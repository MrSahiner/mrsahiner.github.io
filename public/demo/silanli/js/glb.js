// Mimara verilecek 3B dosya (GLB 2.0). Gerçek ölçüde: birim metre, y yukarı, zemin y = 0, ön yüz +z. Dosya cihazda üretilir.
// Her parça kendi adıyla ayrı düğümdür, malzemesi düz renktir. Kişisel bilgi, yazı ve desen dosyaya girmez.
import { kur, tipAdi } from './mobilya.js';
import { MALZEME } from './ayar.js';
import { parcaGeo, parcaMalzeme } from './sahne.js';
import { indir } from './indir.js';

const dogrusal = v => { v /= 255; return Math.round((v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 1e4) / 1e4; };
const renk = h => [1, 3, 5].map(i => dogrusal(parseInt(h.slice(i, i + 2), 16)));
function gorunum(m) {
  const M = MALZEME[m]; if (!M) return { renk: [0.35, 0.35, 0.36], metal: 0.85, puruz: 0.4, ad: 'Metal' };
  return { ad: M.ad, renk: renk(M.renk), metal: M.tur === 'ayna' ? 1 : 0, puruz: { ayna: 0.05, cam: 0.1, mdflam: 0.25, lake: 0.45 }[M.tur] ?? 0.65, saydam: M.tur === 'cam' ? m === 'camBuzlu' ? 0.7 : 0.35 : 1 };
}
// parcalar: [{ ad, mal: gorunum, konum: Float32Array, normal: Float32Array }] → ArrayBuffer
export function glbYaz(ad, parcalar) {
  const bin = [], bv = [], ac = [], ag = [], dugum = [], mal = [], malNo = new Map(); let bas = 0;
  const koy = (d, kutu) => { bv.push({ buffer: 0, byteOffset: bas, byteLength: d.byteLength, target: 34962 }); bin.push(d); bas += d.byteLength; ac.push({ bufferView: bv.length - 1, componentType: 5126, count: d.length / 3, type: 'VEC3', ...(kutu && { min: [0, 1, 2].map(i => uc(d, i, Math.min)), max: [0, 1, 2].map(i => uc(d, i, Math.max)) }) }); return ac.length - 1; };
  for (const q of parcalar) {
    const a = JSON.stringify(q.mal); if (!malNo.has(a)) { malNo.set(a, mal.length); mal.push({ name: q.mal.ad, pbrMetallicRoughness: { baseColorFactor: [...q.mal.renk, q.mal.saydam ?? 1], metallicFactor: q.mal.metal, roughnessFactor: q.mal.puruz }, ...(q.mal.saydam < 1 && { alphaMode: 'BLEND', doubleSided: true }) }); }
    ag.push({ name: q.ad, primitives: [{ attributes: { POSITION: koy(q.konum, true), NORMAL: koy(q.normal) }, material: malNo.get(a) }] }); dugum.push({ name: q.ad, mesh: ag.length - 1 });
  }
  dugum.push({ name: ad, children: parcalar.map((_, i) => i) });
  const js = new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0', generator: 'Mobilya tasarim' }, scene: 0, scenes: [{ name: ad, nodes: [dugum.length - 1] }], nodes: dugum, meshes: ag, materials: mal, accessors: ac, bufferViews: bv, buffers: [{ byteLength: bas }] })), jn = Math.ceil(js.length / 4) * 4;
  const b = new ArrayBuffer(28 + jn + bas), v = new DataView(b), u = new Uint8Array(b); [0x46546C67, 2, b.byteLength, jn, 0x4E4F534A].forEach((x, i) => v.setUint32(i * 4, x, true)); u.fill(32, 20, 20 + jn); u.set(js, 20); v.setUint32(20 + jn, bas, true); v.setUint32(24 + jn, 0x004E4942, true);
  let o = 28 + jn; for (const d of bin) { u.set(new Uint8Array(d.buffer, d.byteOffset, d.byteLength), o); o += d.byteLength; }
  return b;
}
const uc = (d, i, f) => { let m = d[i]; for (let j = i; j < d.length; j += 3) m = f(m, d[j]); return m; };
export function glbUret(p) {
  const k = kur(p), l = [], ekle = (s, pp, yer) => {
    const g = parcaGeo(s, !s.kenar?.w), ham = g.index ? g.toNonIndexed() : g; if (yer) { ham.rotateY(yer.b); ham.translate(yer.x / 1000, 0, yer.z / 1000); }
    if (!ham.attributes.normal) ham.computeVertexNormals();
    l.push({ ad: s.ad === 'kulp' ? 'Kulp' : s.ad, mal: gorunum(parcaMalzeme(pp, s.m)), konum: new Float32Array(ham.attributes.position.array), normal: new Float32Array(ham.attributes.normal.array) }); g.dispose(); if (ham !== g) ham.dispose();
  };
  if (k.kollar) for (const q of k.kollar) for (const s of q.k.parcalar) ekle(s, q.p, q.yer); else for (const s of k.parcalar) ekle(s, p);
  return glbYaz(tipAdi(p), l);
}
export const GLB_AD = 'silanli-mobilya.glb';
export const glbIndir = p => indir(GLB_AD, glbUret(p), 'model/gltf-binary');
