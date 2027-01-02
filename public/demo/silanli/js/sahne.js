// Ortak 3B katmanı: ahşap dokusu üretimi ve parça listesinden ağ (mesh) kurulumu.
import * as THREE from 'three';
import { duzYol, disYon, icHat, profil as kenarProfil } from './tabla-kenar.js';
import { RoundedBoxGeometry } from '../kutuphane/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from '../kutuphane/BufferGeometryUtils.js';
import { MALZEME, parlaklik, LED } from './ayar.js';
import { malz } from './mobilya.js';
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
function aynaOrtami() { // tavan, duvar, iki pencere ve zemin
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
  for (const [a, r] of [[0, '#ffffff'], [0.45, '#d9dee0'], [0.64, '#b9bfc2'], [0.68, '#a98b6c'], [1, '#6e5842']]) g.addColorStop(a, r);
  x.fillStyle = g; x.fillRect(0, 0, 256, 128); x.fillStyle = '#ffffff'; for (const a of [30, 160]) x.fillRect(a, 36, 26, 40);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function malzeme(ad) {
  if (malzemeler[ad]) return malzemeler[ad];
  let m;
  if (ad === 'metal') m = new THREE.MeshStandardMaterial({ color: '#1d1e20', roughness: 0.5, metalness: 0.6 });
  else if (ad === 'celik') m = new THREE.MeshStandardMaterial({ color: '#b9bdc2', roughness: 0.32, metalness: 0.95 });
  else if (ad === 'bakir') m = new THREE.MeshStandardMaterial({ color: '#b5694a', roughness: 0.3, metalness: 1 });
  else if (ad === 'deri') m = new THREE.MeshStandardMaterial({ color: '#8a5230', roughness: 0.85 });
  else if (ad === 'oyuk') m = new THREE.MeshStandardMaterial({ color: '#24170f', roughness: 0.95 });
  else if (ad === 'pirinc') m = new THREE.MeshStandardMaterial({ color: '#c79a4e', roughness: 0.28, metalness: 1 });
  else if (ad === 'ayna') m = new THREE.MeshStandardMaterial({ color: '#e4edf0', roughness: 0.04, metalness: 1, envMap: aynaOrtami() }); // canlı yansıtma yok; küçük, sabit bir aydınlık oda resmi yansır
  else if (ad === 'camSeffaf') m = new THREE.MeshStandardMaterial({ color: '#bfe0e6', roughness: 0.04, metalness: 0.35, transparent: true, opacity: 0.2, depthWrite: false });
  else if (ad === 'camRaf') m = new THREE.MeshStandardMaterial({ color: '#a9d8dc', roughness: 0.04, metalness: 0.35, transparent: true, opacity: 0.42, depthWrite: false });
  else if (ad === 'camBuzlu') m = new THREE.MeshStandardMaterial({ color: '#eef4f4', roughness: 0.75, transparent: true, opacity: 0.74, depthWrite: false });
  else if (MALZEME[ad].doku) m = new THREE.MeshStandardMaterial({ map: ahsapDoku(MALZEME[ad].doku.ad), color: MALZEME[ad].doku.carpan || '#fff', roughness: 0.55 });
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
    if (geo.userData.yuzUV) { // profilli kenarda izdüşüm yüz başına seçilir; 45° yüz üstle aynı yöne döşenir, doku bölünmez
      const t = i - i % 3, [a, b, c] = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(p, t + j)), f = b.sub(a).cross(c.sub(a)).normalize();
      N.splice(0, 3, Math.abs(f.x), Math.abs(f.y) > 0.6 ? 2 : Math.abs(f.y), Math.abs(f.z));
    }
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
// Kenar profilli tabla: üst ve alt kenar ayrı kesitle kurulur. Dönen geometri dizinsizdir; eksen y
function kenarGeo(s) {
  const l = duzYol(s.sekil), n = disYon(l), pr = kenarProfil(s.kenar, s.kal), N = l.length, halkalar = pr.map(([ic]) => icHat(l, ic, n)), v = [], nl = [];
  // Dış hattın noktadaki yönü: kavisin parçaları yumuşatılır, keskin köşe keskin kalır
  const yon = (i, j) => { const a = n[j], b = n[(j + (i === j ? N - 1 : 1)) % N]; if (a[0] * b[0] + a[1] * b[1] < 0.87) return a; const x = a[0] + b[0], y = a[1] + b[1], u = Math.hypot(x, y); return [x / u, y / u]; };
  const koy = (q, y, N3) => { v.push(mm(q[0]), mm(y), mm(-q[1])); nl.push(...N3); };
  for (let k = 0; k < pr.length - 1; k++) {
    const [i0, y0, a0] = pr[k], [i1, y1, a1] = pr[k + 1], u = Math.hypot(i1 - i0, y1 - y0) || 1, duz = [(y1 - y0) / u, (i1 - i0) / u], yay = a1 !== undefined; // normalin yatay ve düşey payı
    const P = [a0, a1].map(a => yay ? [Math.cos(a || 0), Math.sin(a || 0)] : duz), sivri = (i, j) => [halkalar[k], halkalar[k + 1]].some(h => h[i][0] === h[j][0] && h[i][1] === h[j][1]);
    const egim = (i, q, p) => { const t = (halkalar[k][i][0] - halkalar[k + 1][i][0]) * q[0] + (halkalar[k][i][1] - halkalar[k + 1][i][1]) * q[1], b = Math.hypot(t, y1 - y0); return yay ? p : [(y1 - y0) / b, t / b]; }; // sivri köşeye toplanan yayda yüz daha yatıktır
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, u0 = yon(i, i), u1 = yon(j, i), tek = sivri(i, j), normal = (q, p, t) => { const [h, d] = tek ? egim(t, q, p) : p; return [q[0] * h, d, -q[1] * h]; };
      const A = [halkalar[k][i], y0, normal(u0, P[0], i)], B = [halkalar[k][j], y0, normal(u1, P[0], j)], C = [halkalar[k + 1][j], y1, normal(u1, P[1], j)], D = [halkalar[k + 1][i], y1, normal(u0, P[1], i)], ayni = (q, t) => q[0][0] === t[0][0] && q[0][1] === t[0][1];
      for (const t of [[A, B, C], [A, C, D]]) if (!tek || !ayni(t[0], t[1]) && !ayni(t[1], t[2])) for (const q of t) koy(...q); // birleşen noktada alansız üçgen konmaz
    }
  }
  for (const [hm, [, y], yuz] of [[halkalar.at(-1), pr.at(-1), 1], [halkalar[0], pr[0], -1]]) for (const halka of [hm.filter((q, i) => { const o = hm[(i + N - 1) % N]; return q[0] !== o[0] || q[1] !== o[1]; })]) for (const t of THREE.ShapeUtils.triangulateShape(halka.map(q => new THREE.Vector2(...q)), [])) {
    const [a, b, c] = t.map(i => halka[i]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
    for (const q of ccw === (yuz > 0) ? [a, b, c] : [a, c, b]) koy(q, y, [0, yuz, 0]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nl, 3)); g.userData.yuzUV = true;
  return g;
}
export function parcaGeo(s, keskin = false) {
  let g;
  if (s.ayak) g = ayakGeo(s);
  else if (s.sekil && s.kenar?.w && !keskin) g = kenarGeo(s);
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

export const parcaMalzeme = (p, m) => ['govde', 'kapak', 'arka', 'ic'].includes(m) ? malz(p, m) : m; // kulp ve metal parçanın kendi adı kalır

// Parçaları hareket grubu ve malzemeye göre birleştirir. Dönen grup: her kapak/çekmece ayrı alt grup.
// Köşe dolapta kolu kendi yerine koyar (bk. kose.js konum)
const yerine = (g, y) => { g.position.set(mm(y.x), 0, mm(y.z)); g.rotation.y = y.b; return g; };
export function mobilyaKur(p, k) {
  if (k.kollar) { const kok = new THREE.Group(); kok.userData.kollar = k.kollar.map(q => yerine(mobilyaKur(q.p, q.k), q.yer)); kok.add(...kok.userData.kollar); kok.userData.hareketli = Object.assign({}, ...kok.userData.kollar.map(g => g.userData.hareketli)); return kok; }
  const kok = new THREE.Group(), kova = {};
  sayac = 0;
  for (const s of k.parcalar) (kova[`${s.grup || ''}|${parcaMalzeme(p, s.m)}`] ??= []).push([s, parcaGeo(s)]);
  const hareketli = {};
  for (const [ad, l] of Object.entries(kova)) {
    const gs = l.map(q => q[1]); let bas = 0; const aralik = l.map(([s, g]) => { const n = g.attributes.position.count, q = [s, bas, n]; bas += n; return q; }); // birleşen ağda her parçanın yeri; iç görünüm parçaları buradan ayırır
    const [gr, m] = ad.split('|'), geo = mergeGeometries(gs); gs.forEach(g => g.dispose());
    let ust = kok;
    if (gr) {
      ust = hareketli[gr];
      if (!ust) { ust = hareketli[gr] = new THREE.Group(); const b = k.gruplar[gr]; if (b.x !== undefined) ust.position.set(mm(b.x), mm(b.y || 0), mm(b.z)); ust.userData = b; kok.add(ust); }
      if (k.gruplar[gr].x !== undefined) geo.translate(-ust.position.x, -ust.position.y, -ust.position.z);
    }
    const me = new THREE.Mesh(geo, malzeme(m)); me.castShadow = me.receiveShadow = !me.material.transparent; me.userData.aralik = aralik; ust.add(me);
  }
  for (const d of k.delikler || []) if (d.uretim) for (const q of delikAglari(d)) kok.add(q);
  kok.userData.hareketli = hareketli;
  return kok;
}
// Kablo deliği: koyu yuva ve halka kapak. Gerçek oyma yoktur; yatayda üst ve alt yüze, arkalıkta ön ve arka yüze konur
function delikAglari(d) {
  const kn = d.parca.kenar, altPah = kn?.bicim === 'alt-pah' && d.parca.sekil.some((a, i, l) => { const b = l[(i + 1) % l.length], x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((d.x - a[0]) * x + (d.y - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(d.x - a[0] - x * t, d.y - a[1] - y * t) < kn.w + d.cap * 0.6; }); // alttaki halka pahlı yüzeyde boşta kalmasın
  const r = mm(d.cap / 2), X = mm(d.x), yat = d.yuz === 'ust', kal = yat ? d.parca.sekil ? d.parca.kal : d.parca.b[1] : 8;
  return (altPah ? [0] : [0, 1]).map(i => {
    const g = new THREE.Group(), yon = i ? -1 : 1; g.userData.delik = true;
    g.add(new THREE.Mesh(new THREE.CircleGeometry(r, 32), malzeme('oyuk')), new THREE.Mesh(new THREE.RingGeometry(r * 0.82, r * 1.14, 32), malzeme('metal')));
    g.children[1].position.z = 0.0004;
    if (yat) { g.rotation.x = -Math.PI / 2 * yon; g.position.set(X, mm(d.n - (i ? kal : 0)) + yon * 0.0008, mm(-d.y)); }
    else { g.rotation.y = i ? Math.PI : 0; g.position.set(X, mm(d.y), mm(d.n - (i ? kal : 0)) + yon * 0.0008); }
    return g;
  });
}
// Raf altı LED: ince parlak şerit ve altında sönümlenen yarı saydam parlama; gerçek ışık kaynağı yoktur. Görünüm nesneleridir, parça sayılmaz
let parlamaDoku;
function parlama() {
  if (parlamaDoku) return parlamaDoku; const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64);
  return parlamaDoku = new THREE.CanvasTexture(c);
}
export function ledKur(k, isik, acik) {
  const g = new THREE.Group(); if (!k.led.length) return g; if (k.kollar) { g.add(...k.kollar.map(q => yerine(ledKur(q.k, isik, acik), q.yer))); return g; } const renk = LED.renk[isik || 'sicak'];
  const serit = new THREE.MeshBasicMaterial({ color: acik ? new THREE.Color(renk).lerp(new THREE.Color('#ffffff'), 0.55) : '#c9cbce', toneMapped: false }), hale = new THREE.MeshBasicMaterial({ map: parlama(), color: renk, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (const q of k.led) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(mm(q.boy), mm(9), mm(14)), serit); s.position.set(mm(q.x), mm(q.y), mm(q.z)); g.add(s);
    if (!acik) continue; const h = new THREE.Mesh(new THREE.PlaneGeometry(mm(q.boy), 0.16), hale); h.position.set(mm(q.x), mm(q.y) - 0.081, mm(q.z) - 0.006); g.add(h);
  }
  return g;
}
export function grupAc(g, t) { // t: 0 kapalı, 1 açık
  const b = g.userData; if (b.bekler) t = 0; else if (b.sira) t = b.sira === 1 ? Math.min(1, 2 * t) : Math.max(0, 2 * t - 1); // köşede çarpan bekler, yolu kesişen sırayla açılır
  if (b.tip === 'kapak') g.rotation.y = b.yon * t * (b.aci || 1.75);
  else if (b.tip === 'kat') { const a = t * 1.36; g.rotation.y = -b.yon * a; g.position.x = mm(b.x0 - b.yon * b.w * Math.cos(a)); g.position.z = mm(b.z + b.w * Math.sin(a)); } // ikinci kanat birincinin ucuna bağlı
  else if (b.tip === 'devrik') g.rotation.x = b.yon * t * 1.5;
  else if (b.tip === 'kepenk') g.scale.y = 1 - 0.94 * t;
  else if (b.tip === 'surgu') g.position.x = mm(b.git) * t;
  else g.position.z = mm(b.git) * t;
}
export function cizgiKur(k, renk) { // Teknik çizim çizgileri
  if (k.kollar) { const l = k.kollar.map(q => { const a = cizgiKur(q.k, renk), C = Math.cos(q.yer.b), S = Math.sin(q.yer.b); for (let i = 0; i < a.length; i += 3) { const [x, z] = [a[i], a[i + 2]]; a[i] = x * C + z * S + mm(q.yer.x); a[i + 2] = z * C - x * S + mm(q.yer.z); } return a; }), t = new Float32Array(l.reduce((n, a) => n + a.length, 0)); let n = 0; for (const a of l) { t.set(a, n); n += a.length; } return t; }
  const ayak = []; // ayakta köşe çizgisi olmadığı için profil ve halkalar çizilir
  for (const s of k.parcalar) if (s.ayak) {
    const P = s.p.map(mm), it = (a, b) => ayak.push(...a.map((v, i) => v + P[i]), ...b.map((v, i) => v + P[i])), hs = profil(s.ayak).map(q => halka(s.ayak, q, s.b[1], s.yon, 0.6)), n = hs[0].length;
    for (let j = 0; j < 4; j++) for (let i = 1; i < hs.length; i++) it(hs[i - 1][j * n / 4], hs[i][j * n / 4]);
    for (let i = 0; i < hs.length; i += 6) for (let j = 0; j < n; j++) it(hs[i][j], hs[i][(j + 1) % n]);
  }
  const gs = k.parcalar.filter(s => !s.ayak).map(s => { const g = parcaGeo(s, true), e = new THREE.EdgesGeometry(g, 28); g.dispose(); return e; });
  for (const d of k.delikler || []) if (d.uretim) for (let i = 0; i < 32; i++) for (const j of [i, i + 1]) {
    const a = j / 32 * 2 * Math.PI, u = d.x + Math.cos(a) * d.cap / 2, v = d.y + Math.sin(a) * d.cap / 2;
    ayak.push(...(d.yuz === 'on' ? [u, v, d.n] : [u, d.n, -v]).map(mm));
  }
  const poz = ayak; for (const g of gs) { poz.push(...g.attributes.position.array); g.dispose(); }
  return new Float32Array(poz);
}
// Yazı ve desenler: her yüzün üstüne, yalnızca desenin kapladığı kadar saydam bir çizim konur. Kapaktaki çizim kapakla birlikte açılır.
export function desenKur(p, k, kok, teknik) {
  if (k.kollar) return k.kollar.forEach((q, i) => q.no && desenKur(q.p, q.k, kok.userData.kollar[i], teknik));
  desenSil(kok); const l = dolular(p), ag = []; if (!l.length) return;
  for (const y of k.yuz) {
    if (y.yasak) continue; // cama ve aynaya desen işlenmez
    const its = l.filter(it => it.yuzey === y.yuzey).map(it => [it, kapladigi(p, it)]).filter(([it, b]) => b.x0 - it.kal < y.x + y.w / 2 && b.x1 + it.kal > y.x - y.w / 2 && b.y0 - it.kal < y.y + y.h / 2 && b.y1 + it.kal > y.y - y.h / 2); if (!its.length) continue;
    const pay = 12, x0 = Math.max(y.x - y.w / 2, Math.min(...its.map(q => q[1].x0)) - pay), x1 = Math.min(y.x + y.w / 2, Math.max(...its.map(q => q[1].x1)) + pay), y0 = Math.max(y.y - y.h / 2, Math.min(...its.map(q => q[1].y0)) - pay), y1 = Math.min(y.y + y.h / 2, Math.max(...its.map(q => q[1].y1)) + pay), w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) continue;
    const c = document.createElement('canvas'), o = Math.min(3, 1536 / Math.max(w, h)); c.width = Math.ceil(w * o); c.height = Math.ceil(h * o); const x = c.getContext('2d'), sx = c.width / w, sy = c.height / h;
    x.setTransform(sx, 0, 0, -sy, -x0 * sx, y1 * sy); if (y.sekil) { x.beginPath(); y.sekil.forEach(([a, b], i) => i ? x.lineTo(a + y.x, b + y.y) : x.moveTo(a + y.x, b + y.y)); x.closePath(); x.clip(); }
    const ad = y.yuzey === 'on' ? p.kapakMalzeme || p.malzeme : p.malzeme, koyu = parlaklik(ad) < 120;
    for (const [it] of its) { const r = DESEN_RENK[it.renk]?.[1]; desenCiz(x, p, it, teknik ? '#fff' : r || (koyu ? 'rgba(10,5,2,.88)' : !MALZEME[ad].doku ? 'rgba(45,42,40,.62)' : 'rgba(62,34,14,.86)'), teknik || r ? '' : koyu ? 'rgba(255,235,215,.5)' : 'rgba(255,255,255,.5)'); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(mm(w), mm(h)), teknik ? new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9 })); Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const X = mm((x0 + x1) / 2), Y = mm((y0 + y1) / 2), n = mm(y.n) + 0.0008;
    if (y.yuzey === 'on') m.position.set(X, Y, n); else if (y.yuzey === 'ust') { m.rotation.x = -Math.PI / 2; m.position.set(X, n, -Y); } else { const i = y.yuzey === 'sag' ? 1 : -1; m.rotation.y = i * Math.PI / 2; m.position.set(i * n, Y, -i * X); }
    const g = y.grup && kok.userData.hareketli[y.grup]; if (g) { const b = k.gruplar[y.grup]; if (b.x !== undefined) m.position.sub(new THREE.Vector3(mm(b.x), mm(b.y || 0), mm(b.z))); } (g || kok).add(m); ag.push(m);
  }
  kok.userData.desen = ag;
}
export function desenSil(kok) { kok?.userData.kollar?.forEach(desenSil); for (const m of kok?.userData.desen || []) { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); m.removeFromParent(); } if (kok) kok.userData.desen = []; }
export function temizle(o) { o.traverse(x => x.geometry?.dispose()); o.removeFromParent(); }
