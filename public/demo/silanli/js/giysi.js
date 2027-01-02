// Gardıropta örnek giysiler. Yalnız görünüş içindir: parça listesine, fiyata, kesime ve CNC'ye girmez.
// Geometri ve malzemeler bir kez kurulur, her biri tek InstancedMesh ile çizilir. Hesaplar mm, sahne metre.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from '../kutuphane/BufferGeometryUtils.js';
import { kapakBul, secenek } from './dolap.js';

const UCGEN = 40000, mm = v => v / 1000;
const RENK = ['#c9b393', '#e9e4d8', '#94a38a', '#27344f', '#4a4a4c', '#a9553c'].map(c => new THREE.Color(c)); // kum, kırık beyaz, adaçayı, lacivert, koyu gri, kiremit
const PABUC = ['#4a4a4c', '#7a4f35', '#27344f', '#e9e4d8', '#2b2a29', '#c9b393'].map(c => new THREE.Color(c));

// Aynı sayıda noktalı halkalardan kapalı gövde; ton: köşe renginin çarpanı
function govde(halkalar, ton = () => 1) {
  const v = [], c = [], n = halkalar[0].length, ucgen = (...q) => { for (const a of q) { v.push(...a); const t = ton(a); c.push(t, t, t); } };
  for (let i = 1; i < halkalar.length; i++) for (let j = 0; j < n; j++) { const a = halkalar[i - 1][j], b = halkalar[i - 1][(j + 1) % n], d = halkalar[i][j], e = halkalar[i][(j + 1) % n]; ucgen(a, b, d); ucgen(b, e, d); }
  for (let j = 1; j < n - 1; j++) { const a = halkalar[0], b = halkalar.at(-1); ucgen(a[0], a[j + 1], a[j]); ucgen(b[0], b[j], b[j + 1]); }
  let hacim = 0; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < v.length; i += 9) hacim += A.fromArray(v, i).dot(B.fromArray(v, i + 3).cross(C.fromArray(v, i + 6)));
  if (hacim < 0) for (let i = 0; i < v.length; i += 9) for (const l of [v, c]) for (let e = 0; e < 3; e++) [l[i + 3 + e], l[i + 6 + e]] = [l[i + 6 + e], l[i + 3 + e]]; // yüzler dışa baksın
  return { v, c };
}
function geo(...l) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap(q => q.v), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(l.flatMap(q => q.c), 3)); return toCreasedNormals(g, 0.7); }

// Askıdaki giysi: üstü y=0, eteği y=-1; en z'de, kalınlık x'te (hepsi -0.5..0.5). dalga: eteğe doğru artan kıvrım
const kesit = (kat, dalga, N = 12) => kat.map(([y, en, kal]) => [...Array(N).keys()].map(i => { const a = i / N * 2 * Math.PI, q = 1 - dalga * -y * (i % 2), s = Math.sin(a), c = Math.cos(a); return [kal / 2 * Math.sign(c) * Math.abs(c) ** 0.7 * q, y, en / 2 * Math.sign(s) * Math.abs(s) ** 0.8]; }));
const kol = yon => govde([[-0.09, 0.42, 0.1, 0.75], [-0.3, 0.43, 0.13, 0.9], [-0.82, 0.44, 0.1, 0.7]].map(([y, z, en, kal]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * kal / 2, y, yon * z + j * en / 2])), () => 0.86);
// Köşeleri pahlı kutu: x, z -0.5..0.5; y y0..y1
const pahli = (y0, y1, x = 0.5, z = 0.5, p = 0.09, ton) => govde([[y0, 0.93], [y0 + (y1 - y0) * 0.22, 1], [y1 - (y1 - y0) * 0.22, 1], [y1, 0.93]].map(([y, o]) => [[-x + p * x, -z], [x - p * x, -z], [x, -z + p * z], [x, z - p * z], [x - p * x, z], [-x + p * x, z], [-x, z - p * z], [-x, -z + p * z]].map(([a, b]) => [a * o, y, b * o])), ton);
// Ayakkabı: taban y=0, burun -z, topuk +z
const pabuc = () => govde([[-0.5, 0.28, 0.3], [-0.34, 0.5, 0.46], [-0.02, 0.48, 0.55], [0.2, 0.44, 1], [0.5, 0.36, 0.88]].map(([z, x, h]) => [[-x * 0.9, 0], [x * 0.9, 0], [x, 0.22 * h], [x * 0.75, 0.82 * h], [x * 0.3, h], [-x * 0.3, h], [-x * 0.75, 0.82 * h], [-x, 0.22 * h]].map(([a, b]) => [a, b, z])), a => a[1] < 0.15 ? 0.45 : 1);
// Askı kancası: merkez borunun ekseni, boyun 55 mm aşağı iner
function kanca() {
  const a = new THREE.TorusGeometry(mm(15), mm(1.8), 4, 10, Math.PI * 1.5).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2), b = new THREE.CylinderGeometry(mm(1.8), mm(1.8), mm(40), 4, 1, true).translate(0, mm(-35), 0);
  const g = mergeGeometries([a, b]); a.dispose(); b.dispose(); return g;
}

let G, KUMAS, METAL;
function hazirla() {
  if (G) return;
  KUMAS = new THREE.MeshStandardMaterial({ roughness: 0.92, vertexColors: true }); METAL = new THREE.MeshStandardMaterial({ color: '#8d9094', roughness: 0.35, metalness: 0.9 });
  G = {
    ceket: geo(govde(kesit([[0, 0.24, 0.3], [-0.09, 0.86, 0.8], [-0.35, 0.72, 0.9], [-0.7, 0.74, 0.86], [-1, 0.8, 0.9]], 0.12)), kol(-1), kol(1)),
    elbise: geo(govde(kesit([[0, 0.22, 0.25], [-0.07, 0.72, 0.5], [-0.18, 0.62, 0.62], [-0.36, 0.5, 0.52], [-0.68, 0.76, 0.8], [-1, 1, 1]], 0.34, 14))),
    pantolon: geo(govde(kesit([[0, 0.8, 0.55], [-0.04, 0.96, 1], [-0.5, 0.9, 0.82], [-1, 1, 0.9]], 0.1, 10))),
    katli: geo(pahli(0, 1, 0.5, 0.5, 0.14)),
    pabuc: geo(pabuc()),
    valiz: geo(pahli(0, 0.9, 0.5, 0.5, 0.1), pahli(0.9, 1, 0.14, 0.09, 0.2, () => 0.35), pahli(0.43, 0.47, 0.5, 0.5, 0.1, () => 0.55)),
    kanca: kanca(),
  };
}
const ucgen = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

export function giysiKur(p, k) {
  const kok = new THREE.Group(); kok.name = 'giysi';
  if (p.tip !== 'dolap' || !p.kolon) return kok;
  if (k.kollar) { for (const q of k.kollar) if (q.no) { const g = giysiKur(q.p, q.k); g.position.set(mm(q.yer.x), 0, mm(q.yer.z)); g.rotation.y = q.yer.b; kok.add(g); } return kok; }
  hazirla();
  const isler = []; // her iş birlikte görünen örneklerdir (giysi + kancası)
  for (const h of k.hucreler) doldur(p, k, h, isler);
  const say = l => l.reduce((a, q) => a + q.reduce((t, o) => t + ucgen(G[o.tur]), 0), 0); let kalan = isler;
  for (let o = UCGEN / say(isler); say(kalan) > UCGEN; o *= 0.95) kalan = isler.filter((_, i) => Math.floor((i + 1) * o) > Math.floor(i * o)); // sınır aşılırsa eşit aralıkla seyreltilir
  const kova = {}; for (const o of kalan.flat()) (kova[o.tur] ??= []).push(o);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  for (const [tur, l] of Object.entries(kova)) {
    const m = new THREE.InstancedMesh(G[tur], tur === 'kanca' ? METAL : KUMAS, l.length); m.castShadow = m.receiveShadow = true; m.name = tur;
    l.forEach((o, i) => { m.setMatrixAt(i, M.compose(new THREE.Vector3(...o.p.map(mm)), q.setFromAxisAngle(X, o.e || 0), new THREE.Vector3(...(o.s || [1, 1, 1]).map(v => o.s ? mm(v) : v)))); if (o.renk) m.setColorAt(i, o.renk); m.userData.hucre ??= []; m.userData.hucre.push(o.h); });
    kok.add(m);
  }
  return kok;
}

// Bir bölümün içeriği. Raf ve boru yerleri parça listesinden okunur
function doldur(p, k, h, isler) {
  const kl = p.kolon[h.c], b = kl.bol[h.i], x = h.x, y0 = h.y - h.h / 2, y1 = h.y + h.h / 2, z = h.z || 0, kp = kapakBul(kl, h.i);
  const arka = z - h.d / 2 + 12, on = z - h.d / 2 + (h.dar || h.d) - (kp && (kp.ac || p.acilim) === 'surgu' ? 75 : 45), orta = (arka + on) / 2; // kapağa ve arkalığa değmeyen derinlik
  const parca = ad => k.parcalar.filter(s => (s.ad === ad || ad === 'Raf' && s.ad === 'Cam raf') && Math.abs(s.p[0] - x) < h.w / 2 && s.p[1] > y0 && s.p[1] < y1 && Math.abs(s.p[2] - z) < h.d / 2).sort((a, b) => a.p[1] - b.p[1] || a.p[0] - b.p[0]);
  const bz = h.dar ? z - h.d / 2 + h.dar / 2 : z; // boru kalan derinliğin ortasındadır
  const sira = j => h.c * 2 + h.i * 3 + j, renk = j => RENK[(h.c * 2 + h.i * 3 + j * 5) % 6], oyna = j => (sira(j) * 7 % 5) / 4; // konumdan gelen sabit dizi
  const ekle = (...l) => isler.push(l.map(o => ({ ...o, h })));
  // Yan yana n tane, aralık gap; ortalanmış x konumları
  const dizi = (n, gap) => [...Array(n).keys()].map(i => x + (i - (n - 1) / 2) * gap);
  const asili = (boru, tur, boy, en, kal, gap) => { // tur(j): [geometri, boy]
    const ust = boru - 50, yer = ust - y0 - 15, n = Math.floor((h.w - 20) / gap); if (yer < 200 || en < 120) return;
    dizi(n, gap).forEach((xi, j) => { const [g, L] = tur(j); ekle({ tur: g, p: [xi, ust, bz], s: [kal * (0.85 + 0.15 * oyna(j + 2)), Math.min(L, yer), en * (0.9 + 0.1 * oyna(j))], renk: renk(j) }, { tur: 'kanca', p: [xi, boru, bz] }); });
  };
  const omuz = Math.min(440, 2 * Math.min(on - bz, bz - arka) - 10);
  if (b.t === 'ceket' || b.t === 'elbise') {
    const [boru] = parca('Askı borusu'); if (!boru) return;
    asili(boru.p[1], j => b.t === 'ceket' ? ['ceket', 900 + 80 * oyna(j + 1)] : sira(j) % 3 ? ['elbise', 1300 + 150 * oyna(j + 1)] : ['ceket', 1300 + 100 * oyna(j)], 0, omuz, b.t === 'ceket' ? 58 : 66, b.t === 'ceket' ? 82 : 92);
  } else if (b.t === 'pantolon') {
    if (secenek(b) !== 'askilik') { const [boru] = parca('Askı borusu'); if (boru) asili(boru.p[1], j => ['pantolon', (secenek(b) === 'boy' ? 1080 : 580) + 50 * oyna(j)], 0, Math.min(360, omuz), 40, 68); return; }
    parca('kol').filter(s => s.b[0] === 8).forEach((s, j) => { const ust = s.p[1] + s.b[1] / 2 + 6, boy = Math.min(600 + 40 * oyna(j), ust - y0 - 15); if (boy > 150) ekle({ tur: 'pantolon', p: [s.p[0], ust, s.p[2]], s: [30, boy, Math.min(340, s.b[2] - 40)], renk: renk(j) }); });
  } else if (b.t === 'katli') {
    const raf = parca('Raf'), taban = [y0, ...raf.map(s => s.p[1] + s.b[1] / 2)], tavan = [...raf.map(s => s.p[1] - s.b[1] / 2), y1], n = Math.max(1, Math.floor(h.w / 340)), en = Math.min(300, h.w / n - 36), der = Math.min(330, on - arka - 20);
    if (der < 80) return;
    taban.forEach((t, j) => dizi(n, h.w / n).forEach((xi, i) => {
      const yer = tavan[j] - t - 20, kalin = Math.min(52, yer); if (kalin < 25) return; const adet = Math.max(1, Math.min(2 + sira(i + j * 2) % 3, Math.floor(yer / kalin)));
      ekle(...[...Array(adet).keys()].map(a => ({ tur: 'katli', p: [xi, t + a * kalin, orta], s: [en - 8 * ((a + i) % 2), kalin - 3, der - 10 * (a % 2)], renk: renk(i + j * 2 + (a > 1 ? 1 : 0)) })));
    }));
  } else if (b.t === 'ayakkabi') {
    const cift = Math.min(3, Math.max(1, Math.floor((h.w - 10) / 235))), gap = Math.min(260, (h.w - 10) / cift), en = Math.min(96, gap / 2 - 10);
    const koy = (j, f) => dizi(cift, gap).forEach((xi, i) => { const r = PABUC[sira(i + j * 5) % 6]; ekle(...[-1, 1].map(s => ({ tur: 'pabuc', renk: r, ...f(xi + s * (en / 2 + 4)) }))); });
    const egik = parca('Eğimli raf');
    if (egik.length) egik.forEach((s, j) => {
      const e = s.r[0], L = s.b[2], boy = Math.min(265, L - 45), u = L / 2 - 25 - boy / 2, py = s.p[1] - Math.sin(e) * u + Math.cos(e) * 10, pz = s.p[2] + Math.cos(e) * u + Math.sin(e) * 10;
      const ust = (y1 - py - Math.sin(e) * boy / 2) / Math.cos(e) - 4, ara = egik[j + 1] ? (egik[j + 1].p[1] - s.p[1]) * Math.cos(e) - 26 : ust, yuk = Math.min(105, ust, ara);
      if (boy > 100 && yuk > 35) koy(j, xi => ({ p: [xi, py, pz], e, s: [en, yuk, boy] }));
    });
    else { const raf = parca('Raf'), taban = [y0, ...raf.map(s => s.p[1] + s.b[1] / 2)], tavan = [...raf.map(s => s.p[1] - s.b[1] / 2), y1], boy = Math.min(265, on - arka - 20);
      if (boy > 100) taban.forEach((t, j) => { const yuk = Math.min(105, tavan[j] - t - 12); if (yuk > 35) koy(j, xi => ({ p: [xi, t, on - 10 - boy / 2], s: [en, yuk, boy] })); }); }
  } else if (b.t === 'valiz') {
    const yer = h.h - 20, der = Math.min(460, on - arka - 20); if (yer < 60 || der < 80) return;
    const n = h.w > 620 ? 2 : 1, pay = h.w / n;
    dizi(n, pay).forEach((xi, i) => sira(i) % 2 ? ekle({ tur: 'katli', p: [xi, y0, orta], s: [Math.min(560, pay - 40), Math.min(240, yer), der], renk: RENK[sira(i) % 3] }) // yorgan
      : ekle({ tur: 'valiz', p: [xi, y0, orta], s: [Math.min(520, pay - 40), Math.min(380, yer), Math.min(300, der)], renk: RENK[3 + sira(i) % 3] }));
  }
}

// Yalnız örnek tamponlarını bırakır; ortak geometri ve malzemeler durur
export function giysiSil(g) { if (!g) return; for (const m of [...g.children]) m.dispose ? m.dispose() : giysiSil(m); g.clear(); g.removeFromParent(); }
