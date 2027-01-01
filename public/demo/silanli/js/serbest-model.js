// Serbest tasarım modeli. Masa: köşeleri çizilen tabla + istenen yere konan ayaklar.
// Dolap: yan yana ve üst üste dizilen, her biri ayrı ölçülü modüller. Ölçüler mm.
import { FIYAT, MALZEME } from './ayar.js';
import { T, kutu, cephe, yedekNotu } from './mobilya.js';
import { kulpKoy } from './kulp.js';
import { BOLUM, kapakBul } from './dolap.js';
import { ayakR, tabanR, govdeMi, ayakFiyat, ayakParca } from './ayak.js';

export const SINIR = { masaG: 2700, masaD: 1400, masaMin: 400, g: 3600, y: 2600, mg: [240, 1250], mh: [200, 2600], md: [200, 650], bolme: 120 };

// --- Masa geometrisi ---
// Köşe: { x, y, r } (y öne doğru artar, r: yuvarlama uzaklığı)
export function sekilYol(n) {
  const s = [], ekle = (x, y) => { const o = s.at(-1); if (!o || Math.hypot(o[0] - x, o[1] - y) > 0.6) s.push([x, y]); };
  n.forEach((P, i) => {
    const A = n[(i + n.length - 1) % n.length], B = n[(i + 1) % n.length];
    if (P.r < 3) return ekle(P.x, P.y);
    const uc = Q => { const u = Math.hypot(Q.x - P.x, Q.y - P.y) || 1, t = Math.min(P.r / u, 0.5); return [P.x + (Q.x - P.x) * t, P.y + (Q.y - P.y) * t]; };
    const S = uc(A), E = uc(B);
    for (let q = 0; q <= 14; q++) { const t = q / 14, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; ekle(a * S[0] + b * P.x + c * E[0], a * S[1] + b * P.y + c * E[1]); }
  });
  if (s.length > 1 && Math.hypot(s[0][0] - s.at(-1)[0], s[0][1] - s.at(-1)[1]) < 0.6) s.pop();
  return s;
}
export const sinirlar = a => { const x = a.map(q => q[0]), y = a.map(q => q[1]); return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; };
export function icinde(yol, x, y) {
  let ic = false;
  for (let i = 0, j = yol.length - 1; i < yol.length; j = i++) { const [a, b] = yol[i], [c, d] = yol[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) ic = !ic; }
  return ic;
}
const cevre = (a, r) => [...Array(8).keys()].map(i => [a.x + Math.cos(i * Math.PI / 4) * r, a.y + Math.sin(i * Math.PI / 4) * r]);
// q: masanın ayak bilgisi { ayakBicim, ayakOzel }
export const ayakSigar = (yol, a, q) => cevre(a, ayakR(q) + 5).every(q => icinde(yol, ...q));
export function kesisiyor(n) { // Kenarlar birbirini kesiyor mu?
  const yon = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)), m = n.length;
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
    if (Math.hypot(n[i].x - n[j].x, n[i].y - n[j].y) < 40) return true;
    if (j === i + 1 || (i === 0 && j === m - 1)) continue;
    const [a, b, c, d] = [n[i], n[(i + 1) % m], n[j], n[(j + 1) % m]];
    if (yon(a, b, c) !== yon(a, b, d) && yon(c, d, a) !== yon(c, d, b)) return true;
  }
  return false;
}
function merkez(yol) { let A = 0, x = 0, y = 0; yol.forEach(([a, b], i) => { const [c, d] = yol[(i + 1) % yol.length], k = a * d - c * b; A += k; x += (a + c) * k; y += (b + d) * k; }); return { x: x / 3 / A, y: y / 3 / A, alan: Math.abs(A / 2) }; }
function zarf(ps) { // Dışbükey zarf
  const s = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]), c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const yari = l => { const h = []; for (const q of l) { while (h.length > 1 && c(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...yari(s), ...yari(s.reverse())];
}
export function otoAyak(n, q) { // Ayakları tablanın içine dengeli yerleştirir
  const yol = sekilYol(n), m = merkez(yol), b = sinirlar(yol);
  if (govdeMi(q) && b.x1 - b.x0 < 1500 && ayakSigar(yol, m, q)) return [{ x: Math.round(m.x), y: Math.round(m.y) }];
  const l = [];
  for (const [i, j] of govdeMi(q) ? [[-1, 0], [1, 0]] : [[-1, -1], [1, -1], [1, 1], [-1, 1]])
    for (let t = 0.92; t > 0.1; t -= 0.04) { const a = { x: Math.round((m.x + i * (i < 0 ? m.x - b.x0 : b.x1 - m.x) * t) / 10) * 10, y: Math.round((m.y + j * (j < 0 ? m.y - b.y0 : b.y1 - m.y) * t) / 10) * 10 }; if (ayakSigar(yol, a, q) && ayakSigar(yol, { x: a.x + i * 25, y: a.y + j * 25 }, q)) { l.push(a); break; } }
  return l;
}

export function serbestMasa(p) {
  const yol = sekilYol(p.kose), b = sinirlar(yol), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, t = p.kalinlik, h = p.y - t, s = [];
  s.push({ ad: 'Tabla', sekil: yol.map(([x, y]) => [x - cx, cy - y]), eksen: 'y', kal: t, pah: 3, b: [b.x1 - b.x0, t, b.y1 - b.y0], p: [0, p.y - t / 2, 0], m: 'govde', damar: 'x', sekilli: true });
  const m = p.ayakMetal ? 'metal' : 'govde';
  for (const a of p.ayaklar) {
    const x = a.x - cx, z = a.y - cy, o = { m, masif: true };
    if (p.ayakBicim === 'firkete') { // üç kollu bükme çelik
      const u = Math.atan2(z, x), H = h - 4;
      s.push(kutu('Bağlantı plakası', 110, 4, 110, x, h - 2, z, { m: 'metal', r: [0, -u, 0] }));
      for (const [i, j] of [[-42, -30], [-42, 30], [42, 0]]) { const X = i * Math.cos(u) - j * Math.sin(u), Z = i * Math.sin(u) + j * Math.cos(u), L = Math.hypot(H, X, Z), e = Math.atan2(Math.hypot(X, Z), H), w = Math.atan2(Z, X); s.push({ ad: 'Çubuk', silindir: [6, 6], eksen: 'y', b: [12, L, 12], p: [x + X / 2, H / 2, z + Z / 2], egik: [w, e], damar: 'y', m: 'metal', masif: true }); }
    } else if (!['kare', 'tambur', 'konik', 'yuvarlak'].includes(p.ayakBicim)) s.push(ayakParca(p, h, x, z, m));
    else if (p.ayakBicim === 'kare') s.push(kutu('Ayak', 60, h, 60, x, h / 2, z, o));
    else if (p.ayakBicim === 'tambur') {
      s.push({ ad: 'Tambur ayak', silindir: [190, 190], eksen: 'y', b: [380, h, 380], p: [x, h / 2, z], damar: 'y', ...o });
      for (let i = 0; i < 40; i++) { const q = i * Math.PI / 20; s.push({ ad: 'yiv', silindir: [13, 13], eksen: 'y', b: [26, h, 26], p: [x + Math.cos(q) * 190, h / 2, z + Math.sin(q) * 190], damar: 'y', m, sus: true }); }
    } else {
      const kon = p.ayakBicim === 'konik', u = Math.hypot(x, z) || 1, e = kon ? 0.13 : 0, ac = Math.atan(e), kay = e * h / 2;
      s.push({ ad: 'Ayak', silindir: kon ? [30, 17] : [28, 28], eksen: 'y', b: [60, h / Math.cos(ac) - (kon ? 6 : 0), 60], p: [x + x / u * kay, h / 2, z + z / u * kay], r: kon ? [-z / u * ac, 0, x / u * ac] : undefined, damar: 'y', ...o });
    }
  }
  return { yuz: [{ yuzey: 'ust', x: 0, y: 0, w: b.x1 - b.x0, h: b.y1 - b.y0, n: p.y, sekil: s[0].sekil }], parcalar: s, gruplar: {}, hucreler: [], ek: { 'Ayak ve kulp': p.ayaklar.length * ayakFiyat(p), 'Şekilli CNC kesim': FIYAT.sekilliKesim } };
}

// Tablanın kenarlara en uzak noktası (yazı ve desen buraya konur). y: arkaya doğru, tabla ortasına göre
export function icNokta(p) {
  const yol = sekilYol(p.kose), b = sinirlar(yol), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; let en = { x: 0, y: 0, r: 0 };
  const uzak = (x, y) => { let m = 1e9; yol.forEach(([a, c], i) => { const [e, f] = yol[(i + 1) % yol.length], u = (e - a) ** 2 + (f - c) ** 2, t = u ? Math.min(1, Math.max(0, ((x - a) * (e - a) + (y - c) * (f - c)) / u)) : 0; m = Math.min(m, Math.hypot(x - a - t * (e - a), y - c - t * (f - c))); }); return m; };
  for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) { const x = b.x0 + i / 24 * (b.x1 - b.x0), y = b.y0 + j / 24 * (b.y1 - b.y0); if (!icinde(yol, x, y)) continue; const r = uzak(x, y) - Math.hypot(x - cx, y - cy) * 1e-3; if (r > en.r) en = { x: x - cx, y: cy - y, r }; }
  return en;
}

// --- Dolap ---
// Modül: { x, y, g, h, h2, d, raf: [0..1], hucre: [tür], malzeme?, kapakMalzeme? }  h: sol boy, h2: sağ boy
export const ayakPay = (p, m) => m.y > 0 ? 0 : p.ayak === 'baza' ? 70 : 150;
export const ust = m => m.y + Math.max(m.h, m.h2);
export const egik = m => Math.abs(m.h - m.h2) > 5;
export function rafBoyu(p, m) { return Math.min(m.h, m.h2) - ayakPay(p, m) - 2 * T; } // rafların yayıldığı iç yükseklik
export function bolmeler(p, m) { // alttan üste iç bölmeler (modül tabanına göre)
  const IH = rafBoyu(p, m), t = ayakPay(p, m) + T, f = [0, ...m.raf, 1];
  return f.slice(1).map((b, i) => { const a = f[i] * IH + (i ? T / 2 : 0), c = b * IH - (i < m.raf.length ? T / 2 : 0); return { y: t + a, h: c - a, son: i === m.raf.length }; });
}
// Rafları en az bölme yüksekliği kadar aralar (modül alçalınca üst üste binmesinler). Sığmazsa false
export function raflariAyir(p, m) {
  const n = m.raf.length, IH = rafBoyu(p, m), e = (SINIR.bolme + T) / IH; if (!n) return true; if ((SINIR.bolme * (n + 1) + T * n) > IH + 0.5) return false; const uc = (SINIR.bolme + T / 2) / IH;
  for (let i = 0; i < n; i++) m.raf[i] = Math.max(m.raf[i], i ? m.raf[i - 1] + e : uc); for (let i = n - 1; i >= 0; i--) m.raf[i] = Math.min(m.raf[i], i < n - 1 ? m.raf[i + 1] - e : 1 - uc); return true;
}
export const asili = (p, m) => { // yerde değilse ve altında yeterli destek yoksa duvara asılır
  if (m.y <= 0) return false;
  let u = 0; for (const n of p.moduller) if (n !== m && !egik(n) && Math.abs(n.y + n.h - m.y) < 6) u += Math.max(0, Math.min(m.x + m.g, n.x + n.g) - Math.max(m.x, n.x));
  return u < m.g * 0.6;
};
export const cakisiyor = (p, m) => p.moduller.some(n => n !== m && m.x < n.x + n.g - 1 && n.x < m.x + m.g - 1 && m.y < ust(n) - 1 && n.y < ust(m) - 1);

function modulKur(p, m, mi, solda) {
  const s = [], gruplar = {}, hucreler = [], ay = ayakPay(p, m), { g, d } = m, iw = g - 2 * T, id = d - 30, e = egik(m), ac = Math.atan2(m.h2 - m.h, g), tk = T / Math.cos(ac);
  const altY = x => m.h + (m.h2 - m.h) * (x + g / 2) / g - tk; // eğimli üst tablanın alt yüzü
  if (e) {
    for (const i of [-1, 1]) { const h = altY(i * g / 2) - ay; s.push(kutu('Yan panel', T, h, d, i * (g - T) / 2, ay + h / 2, 0)); }
    s.push(kutu('Eğimli üst tabla', Math.hypot(g, m.h2 - m.h), T, d, 0, (m.h + m.h2) / 2 - tk / 2, 0, { damar: 'x', r: [0, 0, ac] }));
    const y0 = ay + T, sk = [[-iw / 2, y0], [iw / 2, y0], [iw / 2, altY(iw / 2)], [-iw / 2, altY(-iw / 2)]];
    s.push({ ad: 'Arkalık', sekil: sk, eksen: 'z', kal: 8, b: [iw, Math.max(sk[2][1], sk[3][1]) - y0, 8], p: [0, 0, -d / 2 + 6], m: 'arka', damar: 'y', sekilli: true });
  } else {
    const gh = m.h - ay;
    for (const i of [-1, 1]) s.push(kutu('Yan panel', T, gh, d, i * (g - T) / 2, ay + gh / 2, 0));
    s.push(kutu('Üst tabla', iw, T, d, 0, m.h - T / 2, 0, { damar: 'x' }), kutu('Arkalık', iw, gh - 2 * T, 8, 0, ay + gh / 2, -d / 2 + 6, { m: 'arka' }));
  }
  s.push(kutu('Alt tabla', iw, T, d, 0, ay + T / 2, 0, { damar: 'x' }));
  bolmeler(p, m).forEach((b, r) => {
    const k = `${mi}:${r}`, tur = m.hucre[r] || 0, egim = e && b.son, sol = altY(-iw / 2), sag = altY(iw / 2), h = egim ? Math.max(sol, sag) - b.y : b.h;
    hucreler.push({ k, x: 0, y: b.y + h / 2, w: iw, h, tur, d });
    if (!b.son) s.push(kutu('Raf', iw, T, id, 0, b.y + b.h + T / 2, -5, { damar: 'x' }));
    if (m.aski && h > 900 && tur !== 2) s.push(kutu('Askı borusu', iw, 24, 24, 0, b.y + (egim ? Math.min(sol, sag) - b.y : h) - 70, 0, { m: 'metal', damar: 'x' }));
    if (!egim) return cephe(s, gruplar, { k: k.replace(':', '_'), x: 0, y: b.y, cw: iw, h: b.h, tur, D: d, id, p: m.acilim ? { ...p, acilim: m.acilim } : p, solda });
    if (!tur) return;
    const n = iw > 620 ? 2 : 1, kw = (iw - 4 - (n - 1) * 3) / n; // eğimli bölmeye şekilli düz kapak
    for (let i = 0; i < n; i++) {
      const x0 = -iw / 2 + 2 + i * (kw + 3), x1 = x0 + kw, sm = n === 2 ? !i : solda, gr = `${mi}_${r}k${i}`, kz = d / 2 - 9, sk = [[x0, b.y + 2], [x1, b.y + 2], [x1, altY(x1) - 3], [x0, altY(x0) - 3]];
      const alcak = Math.max(60, Math.min(altY(x0), altY(x1)) - b.y - 5), uh = Math.max(sk[2][1], sk[3][1]) - b.y - 2, pan = { x: (x0 + x1) / 2, y: b.y + 2 + uh / 2, w: kw, h: uh, sekil: sk.map(([X, Y]) => [X - (x0 + x1) / 2, Y - b.y - 2 - uh / 2]) };
      gruplar[gr] = { tip: 'kapak', yuzey: 'duz', pan, n: kz + 9, x: sm ? x0 : x1, z: kz, yon: sm ? -1 : 1, mh: Math.min(...[5, 40].map(v => altY(sm ? x0 + v : x1 - v))) - b.y - 5, ...((m.acilim || p.acilim || 'mentese') !== 'mentese' && { yedek: true }) };
      s.push({ ad: 'Eğimli kapak', sekil: sk, eksen: 'z', kal: T, b: [kw, Math.max(sk[2][1], sk[3][1]) - b.y - 2, T], p: [0, 0, kz], m: 'kapak', damar: 'y', grup: gr, sekilli: true });
      kulpKoy(s, gruplar, p, { gr, tur: 'kapak', pan: { ...pan, h: alcak, y: b.y + 2 + alcak / 2 }, yan: sm ? 1 : -1, hx: sm ? x1 - 34 : x0 + 34, hy: b.y + Math.min(b.h * 0.5, 900), z: d / 2, boy: 160, yon: 'y' });
    }
  });
  if (!m.y) {
    if (p.ayak === 'baza') for (const z of [d / 2 - 40, -d / 2 + 30]) s.push(kutu('Baza', g - 4, 70, T, 0, 35, z, { damar: 'x' }));
    else { const mt = p.ayak === 'metal', k = mt ? 22 : 44; for (const i of [-1, 1]) for (const j of [-1, 1]) s.push(kutu('Ayak', k, ay, k, i * (g / 2 - 45), ay / 2, j * (d / 2 - 50), { m: mt ? 'metal' : 'govde', masif: true })); }
  }
  return { s, gruplar, hucreler };
}
export function serbestDolap(p) {
  const parcalar = [], gruplar = {}, hucreler = [], yuz = [], x0 = Math.min(...p.moduller.map(m => m.x)), x1 = Math.max(...p.moduller.map(m => m.x + m.g)), D = Math.max(...p.moduller.map(m => m.d));
  let yerde = 0, duvar = 0, sekilli = 0;
  p.moduller.forEach((m, i) => {
    const dx = m.x + m.g / 2 - (x0 + x1) / 2, dz = (m.d - D) / 2, k = modulKur(p, m, i, dx <= 0); // sırtlar duvarda hizalı
    for (const s of k.s) { s.p = [s.p[0] + dx, s.p[1] + m.y, s.p[2] + dz]; if (m.malzeme && s.m === 'arka') { s.arkalik = true; s.m = MALZEME[m.malzeme].tur === 'ahsap' ? m.malzeme : 'kayin'; } else if (m.malzeme && s.m === 'govde') s.m = m.malzeme; if (m.kapakMalzeme && s.m === 'kapak') s.m = m.kapakMalzeme; if (s.sekilli) sekilli++; parcalar.push(s); }
    for (const [a, g] of Object.entries(k.gruplar)) { if ('x' in g) { g.x += dx; g.z += dz; } if ('x0' in g) g.x0 += dx; if ('y' in g) g.y += m.y; if (g.pan) { g.pan = { ...g.pan, x: g.pan.x + dx, y: g.pan.y + m.y }; g.n += dz; } if (g.kulp) { g.kulp.hx += dx; g.kulp.hy += m.y; } gruplar[a] = g; }
    for (const h of k.hucreler) { h.x += dx; h.y += m.y; h.z = dz; hucreler.push(h); }
    for (const [yuzey, i, kenar, h] of [['sag', 1, m.x + m.g - x1, m.h2], ['sol', -1, m.x - x0, m.h]]) if (Math.abs(kenar) < 2) { const ay = ayakPay(p, m); yuz.push({ yuzey, x: -i * dz, y: m.y + (ay + h) / 2, w: m.d, h: h - ay, n: (x1 - x0) / 2 }); }
    if (!m.y) yerde++; if (asili(p, m)) duvar++;
  });
  const ek = { 'Ayak ve kulp': yerde * FIYAT.ayak[p.ayak] * 0.6, 'Modül birleştirme': p.moduller.length * FIYAT.modul };
  if (sekilli) ek['Şekilli CNC kesim'] = sekilli * FIYAT.sekilliKesim;
  if (duvar) ek['Duvar bağlantısı'] = duvar * FIYAT.duvar;
  return { parcalar, gruplar, hucreler, yuz, ek };
}

// Dış ölçüleri tasarımdan hesaplar (p.g, p.y, p.d)
export function olculeriYaz(p) {
  if (p.tip === 'smasa') { const b = sinirlar(sekilYol(p.kose)); p.g = Math.round(b.x1 - b.x0); p.d = Math.round(b.y1 - b.y0); }
  else { p.g = Math.max(...p.moduller.map(m => m.x + m.g)) - Math.min(...p.moduller.map(m => m.x)); p.y = Math.max(...p.moduller.map(ust)); p.d = Math.max(...p.moduller.map(m => m.d)); }
  return p;
}
// Üretilebilirlik: hata siparişi durdurur, bilgi yalnızca söyler
export function denetle(p) {
  const hata = [], bilgi = [];
  if (p.tip === 'smasa') {
    if (p.g > SINIR.masaG + 1 || p.d > SINIR.masaD + 1) hata.push(`Tabla en çok ${SINIR.masaG / 10} × ${SINIR.masaD / 10} cm olabilir. Ölçüyü küçültün.`);
    const yol = sekilYol(p.kose), m = merkez(yol), dis = p.ayaklar.filter(a => !ayakSigar(yol, a, p)).length;
    const ust2 = p.ayaklar.some((a, i) => p.ayaklar.some((b, j) => j > i && Math.hypot(a.x - b.x, a.y - b.y) < 2 * ayakR(p) - 4));
    if (ust2) hata.push('İki ayak üst üste geliyor. Birini kaydırın ya da silin.');
    if (dis) hata.push(`${dis} ayak tablanın dışına taşıyor. Çizimde içeri alın ya da “Ayakları yerleştir” düğmesine basın.`);
    else if (!p.ayaklar.length || !icinde(zarf(p.ayaklar.flatMap(a => cevre(a, tabanR(p)))), m.x, m.y)) hata.push('Masa bu ayaklarla devrilir. Ayakları tablanın ağırlık merkezinin çevresine yayın.');
    else if (p.ayaklar.length < 3 && !govdeMi(p)) hata.push('Masa için en az üç ayak gerekir.');
  } else { if (p.moduller.some(m => bolmeler(p, m).some(b => b.h < SINIR.bolme - 1))) hata.push('Bir modülde raflar birbirine çok yakın. Rafı kaydırın, silin ya da modülü yükseltin.');
    const n = p.moduller.filter(m => asili(p, m)).length; if (n) bilgi.push(`${n} modül duvara asılacak. Duvarın taşıyıp taşımayacağına yerinde bakılır.`); const y = yedekNotu(serbestDolap(p)); if (y) bilgi.push(y); }
  return { hata, bilgi };
}

// --- Başlangıç şekilleri ---
const K = (x, y, r = 40) => ({ x, y, r });
const cokgen = (n, rx, ry, r, b = 0) => [...Array(n).keys()].map(i => { const t = (b + i * 360 / n) * Math.PI / 180; return K(Math.round(Math.cos(t) * rx / 10) * 10, Math.round(Math.sin(t) * ry / 10) * 10, r); });
export const MASA_SEKIL = {
  dik: { ad: 'Dikdörtgen', kose: [K(-900, -450), K(900, -450), K(900, 450), K(-900, 450)] },
  yuvarlak: { ad: 'Yuvarlak', kose: cokgen(8, 650, 650, 1000, 22.5) },
  oval: { ad: 'Oval', kose: cokgen(8, 1050, 560, 1000, 22.5) },
  yarimay: { ad: 'Yarım ay', kose: [K(-700, -300, 20), K(700, -300, 20), K(700, 160, 1000), K(280, 420, 1000), K(-280, 420, 1000), K(-700, 160, 1000)] },
  altigen: { ad: 'Altıgen', kose: cokgen(6, 750, 650, 30) },
  l: { ad: 'L masa', kose: [K(-900, -700), K(900, -700), K(900, -50), K(-200, -50, 150), K(-200, 700), K(-900, 700)], ayaklar: [[-820, -620], [820, -620], [820, -130], [-280, 620], [-820, 620]] },
  damla: { ad: 'Damla', kose: [K(-1000, 0, 250), K(-200, -480, 1000), K(650, -500, 1000), K(950, 0, 1000), K(650, 500, 1000), K(-200, 480, 1000)] },
  dogal: { ad: 'Doğal', kose: [K(-950, -330, 1000), K(-300, -470, 1000), K(350, -360, 1000), K(960, -460, 1000), K(1040, 200, 1000), K(400, 470, 1000), K(-350, 360, 1000), K(-1010, 430, 1000)] },
};
export function masaBasla(k, q = {}) {
  const s = MASA_SEKIL[k], kose = structuredClone(s.kose), bicim = q.ayakBicim || (k === 'yuvarlak' ? 'tambur' : 'konik');
  return olculeriYaz({ tip: 'smasa', y: 750, kalinlik: 36, malzeme: 'mese', ayakMetal: false, yazi: '', simetri: k !== 'dogal' && k !== 'l' && k !== 'damla', ...q, ayakBicim: bicim, kose, ayaklar: s.ayaklar && !govdeMi({ ...q, ayakBicim: bicim }) ? s.ayaklar.map(([x, y]) => ({ x, y })) : otoAyak(kose, { ...q, ayakBicim: bicim }) });
}
const M = (x, y, g, h, d, raf = [], hucre = [0], o = {}) => ({ x, y, g, h, h2: h, d, raf, hucre, ...o });
export const DOLAP_SEKIL = {
  merdiven: { ad: 'Merdiven', moduller: [M(0, 0, 450, 700, 400, [0.5], [2, 0]), M(450, 0, 450, 1100, 400, [0.33, 0.66], [1, 0, 0]), M(900, 0, 450, 1500, 400, [0.25, 0.5, 0.75], [1, 0, 0, 0]), M(1350, 0, 450, 1900, 400, [0.2, 0.4, 0.6, 0.8], [1, 0, 0, 0, 0])] },
  cati: { ad: 'Çatı altı', moduller: [M(0, 0, 700, 900, 500, [0.5], [2, 1], { h2: 1400, egimli: true }), M(700, 0, 700, 1400, 500, [0.35], [1, 0], { h2: 1900, egimli: true }), M(1400, 0, 700, 1900, 500, [0.3], [2, 1], { h2: 2400, egimli: true })] },
  daginik: { ad: 'Asimetrik', moduller: [M(0, 0, 1000, 480, 420, [], [2]), M(1000, 0, 500, 1900, 420, [0.25, 0.5, 0.75], [1, 0, 0, 0]), M(0, 480, 450, 700, 300, [0.5], [0, 0], { malzeme: 'gece' }), M(300, 1500, 700, 320, 250, [], [0])] },
  tvduvar: { ad: 'TV duvarı', moduller: [M(0, 0, 450, 2200, 400, [0.2, 0.4, 0.6, 0.8], [1, 0, 0, 0, 1]), M(450, 0, 900, 450, 400, [], [2]), M(1350, 0, 900, 450, 400, [], [2]), M(2250, 0, 450, 2200, 400, [0.2, 0.4, 0.6, 0.8], [1, 0, 0, 0, 1]), M(450, 1850, 900, 350, 320, [], [1]), M(1350, 1850, 900, 350, 320, [], [1])] },
  tek: { ad: 'Tek modül', moduller: [M(0, 0, 600, 900, 400, [0.5], [1, 0])] },
};
export const dolapBasla = (k, q = {}) => olculeriYaz({ tip: 'sdolap', malzeme: 'mese', kapakMalzeme: k === 'cati' ? 'adacayi' : 'mese', kapak: 'duz', kulp: 'siyah', ayak: 'baza', yazi: '', ...q, moduller: structuredClone(DOLAP_SEKIL[k].moduller) });

// --- Bağımsız sütunlu hazır dolap (p.kolon) → modüller. Her sütun bir modül olur ---
const sikistir = (v, [a, b]) => Math.min(b, Math.max(a, v));
// Sütun enleri: her biri iki yan panelli modül olur, toplam p.g kalır (modül sınırları izin verdiği sürece)
function modulEnleri(p) {
  const n = p.kolon.length, ideal = p.kolon.map(k => k.w + T * (n + 1) / n), g = ideal.map(v => sikistir(v, SINIR.mg)), toplam = sikistir(p.g, SINIR.mg.map(v => v * n));
  for (let t = 0; t < 20; t++) {
    const f = toplam - g.reduce((a, b) => a + b, 0); if (Math.abs(f) < 0.005) break;
    const oynar = g.map((_, i) => i).filter(i => f > 0 ? g[i] < SINIR.mg[1] : g[i] > SINIR.mg[0]), S = oynar.reduce((a, i) => a + g[i], 0); if (!oynar.length) break;
    for (const i of oynar) g[i] = sikistir(g[i] + f * g[i] / S, SINIR.mg);
  }
  return g;
}
// Sütunun rafları (bölüm sınırları ve iç raflar) ve bölmeleri. Ölçüler alt tablanın üstünden, mm
function sutunCevir(p, k) {
  const h = sikistir(Math.round(k.h || p.y), SINIR.mh), IH = h - ayakPay(p, { y: 0 }) - 2 * T; let y = 0;
  const bol = k.bol.map((b, i) => { const s = { ...b, i, y, ic: BOLUM[b.t].ic, kapak: kapakBul(k, i) }; y += b.h + T; return s; });
  const araya = (s, parca) => [...Array(parca - 1).keys()].map(j => s.y + (s.h + T) * (j + 1) / parca - T / 2);
  // serbestte çekmece sayısı boydan bulunur: sayı tutmuyorsa her çekmece ayrı bölmeye konur
  const ayri = s => s.ic === 'cekmece' && !s.kapak && s.n > 1 && Math.max(1, Math.round(s.h / 260)) !== s.n && (s.h + T) / s.n - T >= SINIR.bolme;
  const aday = [...bol.slice(0, -1).map(s => s.y + s.h + T / 2), ...bol.flatMap(s => ayri(s) ? araya(s, s.n) : []), ...bol.flatMap(s => s.ic === 'raf' ? araya(s, s.n + 1) : s.ic === 'ayakkabi' ? araya(s, s.n) : [])];
  const raf = [], en = SINIR.bolme - 0.5; // en çok 16 raf, her bölme en az SINIR.bolme
  for (const v of aday) if (raf.length < 16 && v - T / 2 >= en && IH - v - T / 2 >= en && raf.every(q => Math.abs(q - v) - T >= en)) raf.push(v);
  raf.sort((a, b) => a - b);
  const bolme = [0, ...raf].map((lo, i) => { const hi = raf[i] ?? IH, l = bol.filter(s => s.y < hi && s.y + s.h > lo); return { lo, l, tur: l.some(s => s.kapak) ? 1 : l.some(s => s.ic === 'cekmece') ? 2 : 0 }; });
  return { h, IH, bol, bolme, raf: raf.map(v => v / IH), ayri };
}
// Tek bölmeye verilmiş kulp ayarları (sütun-bölüm kimliğiyle) yeni modül ve bölme sırasına taşınır
function kulpTasi(p, sutunlar) {
  return Object.fromEntries(Object.entries(structuredClone(p.kulpOzel)).flatMap(([a, v]) => {
    const [, kid, bid, son] = a.match(/^(\d+)-(\d+)(.*)$/) || [], c = p.kolon.findIndex(k => k.id === +kid), S = sutunlar[c], s = S?.bol.find(b => b.id === +bid); if (!s) return [];
    const kendi = S.bolme.flatMap((q, r) => q.l.includes(s) || s.kapak && q.l.some(b => b.kapak === s.kapak) ? [r] : []), cek = son.match(/^c(\d+)$/);
    if (cek) return s.kapak ? [] : [S.ayri(s) ? [`${c}_${kendi[+cek[1]]}c0`, v] : [`${c}_${kendi[0]}${son}`, v]];
    return son[0] === 'k' && s.kapak ? kendi.map(r => [`${c}_${r}${son}`, structuredClone(v)]) : [];
  }));
}
function kolonModulleri(p) {
  const sutunlar = p.kolon.map(k => sutunCevir(p, k)), g = modulEnleri(p); let t = 0;
  const xs = [0, ...g.map(v => t += v)].map(Math.round), genel = p.acilim || 'mentese';
  const moduller = p.kolon.map((k, c) => {
    const S = sutunlar[c], ac = k.kapak[0] && (k.kapak[0].ac || genel); // modülde tek açılış olur: ilk kapağınki
    return M(xs[c], 0, xs[c + 1] - xs[c], S.h, sikistir(Math.round(k.d || p.d), SINIR.md), S.raf, S.bolme.map(q => q.tur), { ...(S.bol.some(s => s.ic === 'aski' || s.ic === 'pantolon') && { aski: true }), ...(ac && ac !== genel && { acilim: ac }) });
  });
  return { moduller, kulpOzel: p.kulpOzel && kulpTasi(p, sutunlar) };
}
// Eski sütun ve sıra sayılı model
function sutunModulleri(p) {
  const xs = [...Array(p.sutun + 1).keys()].map(c => Math.round(p.g * c / p.sutun)), o = oran(p); let t = 0; const raf = o.slice(0, -1).map(a => t += a);
  return { moduller: [...Array(p.sutun).keys()].map(c => M(xs[c], 0, xs[c + 1] - xs[c], p.y, p.d, [...raf], o.map((_, r) => p.hucre[`${c}-${r}`] || 0), p.tip === 'dolap' ? { aski: true } : {})), kulpOzel: p.kulpOzel && Object.fromEntries(Object.entries(structuredClone(p.kulpOzel)).map(([a, b]) => [a.replace('-', '_'), b])) };
}

// Hazır modeli serbest tasarıma çevirir
export function serbesteCevir(p) {
  if (p.tip === 'masa') {
    const x = p.g / 2, y = p.d / 2, r = p.kose;
    return olculeriYaz({ tip: 'smasa', y: p.y, kalinlik: 36, malzeme: p.malzeme, ayakBicim: 'kare', ayakMetal: p.masaAyak === 'metal', yazi: '', ...(p.desen && { desen: structuredClone(p.desen) }), simetri: true, kose: [K(-x, -y, r), K(x, -y, r), K(x, y, r), K(-x, y, r)], ayaklar: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: i * (x - 110), y: j * (y - 100) })) });
  }
  const { moduller, kulpOzel } = p.kolon ? kolonModulleri(p) : sutunModulleri(p);
  return olculeriYaz({ tip: 'sdolap', malzeme: p.malzeme, kapakMalzeme: p.kapakMalzeme, kapak: p.kapak, kulp: p.kulp, ayak: p.ayak, ...(p.acilim && { acilim: p.acilim }), ...(p.cekmeceYuzey && { cekmeceYuzey: p.cekmeceYuzey }), ...(p.kulpAyar && { kulpAyar: structuredClone(p.kulpAyar) }), ...(kulpOzel && { kulpOzel }), ...(p.desen && { desen: p.desen.map(it => it.yuzey === 'ust' ? { ...structuredClone(it), yuzey: 'sag' } : structuredClone(it)) }), yazi: '', moduller });
}
const oran = p => p.tip === 'dolap' && p.sira === 2 ? [0.8, 0.2] : p.tip === 'dolap' && p.sira === 3 ? [0.2, 0.62, 0.18] : p.tip === 'konsol' && p.sira === 2 ? [0.68, 0.32] : Array(p.sira).fill(1 / p.sira);


// Çizilen tablayı biçimini bozmadan istenen dış ölçüye getirir. ilk: { kose, ayaklar } (sürgü çekilirken başlangıç hali)
export function tablaOlcekle(p, ilk, g, d) {
  const s0 = sinirlar(sekilYol(ilk.kose)), cx = (s0.x0 + s0.x1) / 2, cy = (s0.y0 + s0.y1) / 2; let kx = g / (s0.x1 - s0.x0), ky = d / (s0.y1 - s0.y0), kose;
  for (let i = 0; i < 6; i++) { // yuvarlak köşeler doğrusal ölçeklenmediği için birkaç adımda oturur
    kose = ilk.kose.map(k => ({ x: Math.round(cx + (k.x - cx) * kx), y: Math.round(cy + (k.y - cy) * ky), r: k.r >= 1000 ? k.r : Math.round(k.r * Math.min(kx, ky)) }));
    const b = sinirlar(sekilYol(kose)), eg = g / (b.x1 - b.x0), ed = d / (b.y1 - b.y0); if (Math.abs(eg - 1) < 4e-4 && Math.abs(ed - 1) < 4e-4) break; kx *= eg; ky *= ed;
  }
  if (kesisiyor(kose)) return false;
  p.kose = kose; p.ayaklar = ilk.ayaklar.map(a => ({ x: Math.round(cx + (a.x - cx) * kx), y: Math.round(cy + (a.y - cy) * ky) }));
  ayaklariSigdir(p); olculeriYaz(p); return true;
}
export function ayaklariSigdir(p) { // tabladan taşan ayağı ortaya doğru çeker
  const yol = sekilYol(p.kose), m = merkez(yol);
  for (const q of p.ayaklar) for (let t = 0; t < 60 && !ayakSigar(yol, q, p); t++) { q.x = Math.round(q.x + (m.x - q.x) * 0.04); q.y = Math.round(q.y + (m.y - q.y) * 0.04); }
}

// Tablayı sağ sol simetrik yapar: köşesi çok olan yarı öbür tarafa yansıtılır
export function simetrikYap(p) {
  const b = sinirlar(sekilYol(p.kose)), cx = (b.x0 + b.x1) / 2, k = p.kose.map(q => ({ ...q, x: Math.round(q.x - cx) })), n = k.length;
  const say = i => k.filter(q => q.x * i > 5).length, yan = say(1) >= say(-1) ? 1 : -1, ic = q => q.x * yan >= -5;
  let bas = k.findIndex((q, i) => ic(q) && !ic(k[(i + n - 1) % n])); if (bas < 0) bas = 0;
  const l = []; for (let i = 0; i < n && ic(k[(bas + i) % n]); i++) { const q = k[(bas + i) % n]; l.push(Math.abs(q.x) <= 5 ? { ...q, x: 0 } : q); }
  const ayna = l.filter(q => q.x !== 0).reverse().map(q => ({ ...q, x: -q.x }));
  const kose = [...l, ...ayna], g = sinirlar(sekilYol(kose));
  if (l.length < 2 || kose.length > 16 || kesisiyor(kose) || g.x1 - g.x0 < SINIR.masaMin || g.x1 - g.x0 > SINIR.masaG) return false;
  const a = p.ayaklar.map(q => ({ x: Math.round(q.x - cx), y: q.y })).filter(q => q.x * yan >= -5), ay = a.flatMap(q => Math.abs(q.x) <= 5 ? [{ x: 0, y: q.y }] : [q, { x: -q.x, y: q.y }]).slice(0, 8);
  p.kose = kose; p.ayaklar = ay; ayaklariSigdir(p); if (denetle(p).hata.length) p.ayaklar = otoAyak(kose, p); return true;
}
