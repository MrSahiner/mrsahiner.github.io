// Ortak 3B katmanı: ahşap dokusu üretimi ve parça listesinden ağ (mesh) kurulumu.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../kutuphane/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from '../kutuphane/BufferGeometryUtils.js';
import { MALZEME } from './ayar.js';
import { profil, kayma } from './ayak.js';
import { desenCiz, dolular, kapladigi, DESEN_RENK } from './desen.js';

const TW = 0.9, TH = 2.4; // dokunun gerçek boyutu (m)

// Kenarları birleşen değer gürültüsü
function gurultu(tohum) {
  const t = new Float32Array(65536); let s = tohum;
  for (let i = 0; i < 65536; i++) { s = (s * 1664525 + 1013904223) >>> 0; t[i] = s / 4294967296; }
  return (x, y, px, py) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const h = (a, b) => t[((((a % px) + px) % px) * 251 + (((b % py) + py) % py) * 1009) & 65535];
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (h(x0, y0) * (1 - u) + h(x0 + 1, y0) * u) * (1 - v) + (h(x0, y0 + 1) * (1 - u) + h(x0 + 1, y0 + 1) * u) * v;
  };
}
const AHSAP = {
  mese:  { a: [214, 178, 132], b: [172, 128, 82], halka: 11, buk: 4.2, gozenek: 0.55, tohum: 11 },
  ceviz: { a: [134, 94, 65], b: [74, 47, 31], halka: 8, buk: 5.2, gozenek: 0.45, tohum: 29 },
  kayin: { a: [232, 200, 160], b: [212, 172, 128], halka: 10, buk: 3, gozenek: 0.25, tohum: 47 },
};
const dokular = {};
export function ahsapDoku(ad, W = 1024, H = 1024) {
  const k = ad + W; if (dokular[k]) return dokular[k];
  const { a, b, halka, buk, gozenek, tohum } = AHSAP[ad], n = gurultu(tohum);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    const w = n(u * 3, v * 2, 3, 2) * 0.65 + n(u * 7, v * 5, 7, 5) * 0.25 + n(u * 20, v * 9, 20, 9) * 0.1;
    let r = u * halka + w * buk; r -= Math.floor(r);
    const h = r < 0.82 ? (r / 0.82) ** 2.2 : 1 - (r - 0.82) / 0.18;
    const lif = n(u * 340, v * 14, 340, 14), ince = n(u * 700, v * 50, 700, 50), genis = n(u * 5, v * 2, 5, 2);
    let t = h * 0.52 + lif * 0.26 + genis * 0.24 - 0.06;
    if (ince > 0.78) t += (ince - 0.78) * 4 * gozenek * (0.35 + h);
    t = Math.min(1.25, Math.max(0, t));
    const i = (y * W + x) * 4;
    for (let e = 0; e < 3; e++) d[i + e] = a[e] + (b[e] - a[e]) * t;
    d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return dokular[k] = t;
}

const malzemeler = {};
export function malzeme(ad) {
  if (malzemeler[ad]) return malzemeler[ad];
  let m;
  if (ad === 'metal') m = new THREE.MeshStandardMaterial({ color: '#1d1e20', roughness: 0.5, metalness: 0.6 });
  else if (ad === 'celik') m = new THREE.MeshStandardMaterial({ color: '#b9bdc2', roughness: 0.32, metalness: 0.95 });
  else if (ad === 'bakir') m = new THREE.MeshStandardMaterial({ color: '#b5694a', roughness: 0.3, metalness: 1 });
  else if (ad === 'deri') m = new THREE.MeshStandardMaterial({ color: '#8a5230', roughness: 0.85 });
  else if (ad === 'oyuk') m = new THREE.MeshStandardMaterial({ color: '#24170f', roughness: 0.95 });
  else if (ad === 'pirinc') m = new THREE.MeshStandardMaterial({ color: '#c79a4e', roughness: 0.28, metalness: 1 });
  else if (MALZEME[ad].tur === 'ahsap') m = new THREE.MeshStandardMaterial({ map: ahsapDoku(ad), roughness: 0.55 });
  else m = new THREE.MeshStandardMaterial({ color: MALZEME[ad].renk, roughness: 0.42 });
  return malzemeler[ad] = m;
}

// Damar yönüne göre gerçek ölçekli UV
let sayac = 0;
function uvYaz(geo, damar) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  sayac++; const ou = (sayac * 0.377) % 1, ov = (sayac * 0.613) % 1, D = 'xyz'.indexOf(damar);
  for (let i = 0; i < p.count; i++) {
    const N = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], P = [p.getX(i), p.getY(i), p.getZ(i)];
    const e = N.indexOf(Math.max(...N)), diger = [0, 1, 2].filter(q => q !== e);
    const v = diger.includes(D) ? D : diger[1], u = diger.find(q => q !== v);
    uv[i * 2] = P[u] / TW + ou; uv[i * 2 + 1] = P[v] / TH + ov;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const mm = v => v / 1000;
// Torna/CNC ayak gövdesi: profil boyunca halkalar. Aynı ayaklar tekrar hesaplanmaz.
const ayakBellek = new Map();
const KES = { yuvarlak: 28, kare: 4, sekizgen: 8, yivli: 64 };
function halka(m, [u, r], h, yon, ek = 0) { // bir yükseklikteki kesit noktaları (m)
  const n = KES[m.kesit], o = kayma(m, u, h), b = m.burgu * Math.PI / 180 * u + (m.kesit === 'kare' ? Math.PI / 4 : m.kesit === 'sekizgen' ? Math.PI / 8 : 0);
  return [...Array(n).keys()].map(i => { const t = i / n * 2 * Math.PI, q = r * (m.kesit === 'kare' ? Math.SQRT2 : m.kesit === 'yivli' ? 1 - 0.09 * (0.5 - 0.5 * Math.cos(t * 16)) : 1) + ek; return [mm(o * Math.cos(yon) + q * Math.cos(t + b)), mm((u - 0.5) * h), mm(o * Math.sin(yon) + q * Math.sin(t + b))]; });
}
function ayakGeo(s) {
  const k = JSON.stringify([s.ayak, s.b[1], s.ayak.egim || s.ayak.kavis ? s.yon : 0]); let g = ayakBellek.get(k);
  if (!g) {
    const hs = profil(s.ayak).map(q => halka(s.ayak, q, s.b[1], s.yon)), n = hs[0].length, v = hs.flat(2), ix = [];
    for (let i = 0; i < hs.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; ix.push(a, c, b, b, c, d); }
    for (const [i, t] of [[0, 1], [hs.length - 1, 0]]) { const o = v.length / 3; v.push(...[0, 1, 2].map(e => hs[i].reduce((a, q) => a + q[e], 0) / n)); for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; t ? ix.push(o, a, b) : ix.push(o, b, a); } }
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g = toCreasedNormals(g, 0.6);
    if (ayakBellek.size > 11) { const [e, q] = ayakBellek.entries().next().value; q.dispose(); ayakBellek.delete(e); } ayakBellek.set(k, g);
  }
  return g.clone();
}
export function parcaGeo(s, keskin = false) {
  let g;
  if (s.ayak) g = ayakGeo(s);
  else if (s.sekil) {
    const sh = new THREE.Shape(s.sekil.map(([x, y]) => new THREE.Vector2(mm(x), mm(y)))), pah = keskin ? 0 : mm(s.pah || 0);
    g = new THREE.ExtrudeGeometry(sh, { depth: mm(s.kal) - 2 * pah, bevelEnabled: pah > 0, bevelSize: pah, bevelOffset: -pah, bevelThickness: pah, bevelSegments: 2, steps: 1 });
    g.translate(0, 0, -mm(s.kal) / 2 + pah);
    if (s.eksen === 'y') g.rotateX(-Math.PI / 2); else if (s.eksen === 'x') g.rotateY(Math.PI / 2);
  } else if (s.boru) {
    g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(s.boru.map(q => new THREE.Vector3(...q.map(mm))), !!s.kapali), s.boru.length * 3, mm(s.cap), 8, !!s.kapali).toNonIndexed();
  } else if (s.silindir) {
    g = new THREE.CylinderGeometry(mm(s.silindir[0]), mm(s.silindir[1]), mm(s.b[s.eksen === 'y' ? 1 : 2]), s.eksen === 'y' ? 48 : 28); if (s.eksen !== 'y') g.rotateX(Math.PI / 2); g = g.toNonIndexed();
  } else {
    const [w, h, d] = s.b.map(mm);
    g = keskin ? new THREE.BoxGeometry(w, h, d).toNonIndexed() : new RoundedBoxGeometry(w, h, d, 1, Math.min(0.0016, Math.min(w, h, d) * 0.2));
    if (g.index) g = g.toNonIndexed();
  }
  uvYaz(g, s.damar);
  if (s.r) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...s.r)));
  if (s.egik) g.applyMatrix4(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(Math.sin(s.egik[0]), 0, -Math.cos(s.egik[0])), s.egik[1]));
  g.translate(...s.p.map(mm));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  return g;
}

export const parcaMalzeme = (p, m) => m === 'kapak' ? p.kapakMalzeme || p.malzeme : m === 'arka' ? (MALZEME[p.malzeme].tur === 'lake' ? 'kayin' : p.malzeme) : m === 'ic' ? 'kayin' : m === 'govde' ? p.malzeme : m;

// Parçaları hareket grubu ve malzemeye göre birleştirir. Dönen grup: her kapak/çekmece ayrı alt grup.
export function mobilyaKur(p, k) {
  const kok = new THREE.Group(), kova = {};
  sayac = 0;
  for (const s of k.parcalar) (kova[`${s.grup || ''}|${parcaMalzeme(p, s.m)}`] ??= []).push(parcaGeo(s));
  const hareketli = {};
  for (const [ad, gs] of Object.entries(kova)) {
    const [gr, m] = ad.split('|'), geo = mergeGeometries(gs); gs.forEach(g => g.dispose());
    let ust = kok;
    if (gr) {
      ust = hareketli[gr];
      if (!ust) { ust = hareketli[gr] = new THREE.Group(); const b = k.gruplar[gr]; if (b.x !== undefined) ust.position.set(mm(b.x), mm(b.y || 0), mm(b.z)); ust.userData = b; kok.add(ust); }
      if (k.gruplar[gr].x !== undefined) geo.translate(-ust.position.x, -ust.position.y, -ust.position.z);
    }
    const me = new THREE.Mesh(geo, malzeme(m)); me.castShadow = me.receiveShadow = true; ust.add(me);
  }
  kok.userData.hareketli = hareketli;
  return kok;
}
export function grupAc(g, t) { // t: 0 kapalı, 1 açık
  const b = g.userData;
  if (b.tip === 'kapak') g.rotation.y = b.yon * t * (b.aci || 1.75);
  else if (b.tip === 'kat') { const a = t * 1.36; g.rotation.y = -b.yon * a; g.position.x = mm(b.x0 - b.yon * b.w * Math.cos(a)); g.position.z = mm(b.z + b.w * Math.sin(a)); } // ikinci kanat birincinin ucuna bağlı
  else if (b.tip === 'devrik') g.rotation.x = b.yon * t * 1.5;
  else if (b.tip === 'kepenk') g.scale.y = 1 - 0.94 * t;
  else if (b.tip === 'surgu') g.position.x = mm(b.git) * t;
  else g.position.z = mm(b.git) * t;
}
export function cizgiKur(k, renk) { // Teknik çizim çizgileri
  const ayak = []; // ayakta köşe çizgisi olmadığı için profil ve halkalar çizilir
  for (const s of k.parcalar) if (s.ayak) {
    const P = s.p.map(mm), it = (a, b) => ayak.push(...a.map((v, i) => v + P[i]), ...b.map((v, i) => v + P[i])), hs = profil(s.ayak).map(q => halka(s.ayak, q, s.b[1], s.yon, 0.6)), n = hs[0].length;
    for (let j = 0; j < 4; j++) for (let i = 1; i < hs.length; i++) it(hs[i - 1][j * n / 4], hs[i][j * n / 4]);
    for (let i = 0; i < hs.length; i += 6) for (let j = 0; j < n; j++) it(hs[i][j], hs[i][(j + 1) % n]);
  }
  const gs = k.parcalar.filter(s => !s.ayak).map(s => { const g = parcaGeo(s, true), e = new THREE.EdgesGeometry(g, 28); g.dispose(); return e; });
  const poz = ayak; for (const g of gs) { poz.push(...g.attributes.position.array); g.dispose(); }
  return new Float32Array(poz);
}
// Yazı ve desenler: her yüzün üstüne, yalnızca desenin kapladığı kadar saydam bir çizim konur. Kapaktaki çizim kapakla birlikte açılır.
export function desenKur(p, k, kok, teknik) {
  desenSil(kok); const l = dolular(p), ag = []; if (!l.length) return;
  for (const y of k.yuz) {
    const its = l.filter(it => it.yuzey === y.yuzey).map(it => [it, kapladigi(p, it)]).filter(([it, b]) => b.x0 - it.kal < y.x + y.w / 2 && b.x1 + it.kal > y.x - y.w / 2 && b.y0 - it.kal < y.y + y.h / 2 && b.y1 + it.kal > y.y - y.h / 2); if (!its.length) continue;
    const pay = 12, x0 = Math.max(y.x - y.w / 2, Math.min(...its.map(q => q[1].x0)) - pay), x1 = Math.min(y.x + y.w / 2, Math.max(...its.map(q => q[1].x1)) + pay), y0 = Math.max(y.y - y.h / 2, Math.min(...its.map(q => q[1].y0)) - pay), y1 = Math.min(y.y + y.h / 2, Math.max(...its.map(q => q[1].y1)) + pay), w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) continue;
    const c = document.createElement('canvas'), o = Math.min(3, 1536 / Math.max(w, h)); c.width = Math.ceil(w * o); c.height = Math.ceil(h * o); const x = c.getContext('2d'), sx = c.width / w, sy = c.height / h;
    x.setTransform(sx, 0, 0, -sy, -x0 * sx, y1 * sy); if (y.sekil) { x.beginPath(); y.sekil.forEach(([a, b], i) => i ? x.lineTo(a + y.x, b + y.y) : x.moveTo(a + y.x, b + y.y)); x.closePath(); x.clip(); }
    const ad = y.yuzey === 'on' ? p.kapakMalzeme || p.malzeme : p.malzeme, koyu = ['ceviz', 'gece'].includes(ad);
    for (const [it] of its) { const r = DESEN_RENK[it.renk]?.[1]; desenCiz(x, p, it, teknik ? '#fff' : r || (koyu ? 'rgba(10,5,2,.88)' : MALZEME[ad].tur === 'lake' ? 'rgba(45,42,40,.62)' : 'rgba(62,34,14,.86)'), teknik || r ? '' : koyu ? 'rgba(255,235,215,.5)' : 'rgba(255,255,255,.5)'); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(mm(w), mm(h)), teknik ? new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9 })); Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const X = mm((x0 + x1) / 2), Y = mm((y0 + y1) / 2), n = mm(y.n) + 0.0008;
    if (y.yuzey === 'on') m.position.set(X, Y, n); else if (y.yuzey === 'ust') { m.rotation.x = -Math.PI / 2; m.position.set(X, n, -Y); } else { const i = y.yuzey === 'sag' ? 1 : -1; m.rotation.y = i * Math.PI / 2; m.position.set(i * n, Y, -i * X); }
    const g = y.grup && kok.userData.hareketli[y.grup]; if (g) { const b = k.gruplar[y.grup]; if (b.x !== undefined) m.position.sub(new THREE.Vector3(mm(b.x), mm(b.y || 0), mm(b.z))); } (g || kok).add(m); ag.push(m);
  }
  kok.userData.desen = ag;
}
export function desenSil(kok) { for (const m of kok?.userData.desen || []) { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); m.removeFromParent(); } if (kok) kok.userData.desen = []; }
export function temizle(o) { o.traverse(x => x.geometry?.dispose()); o.removeFromParent(); }
