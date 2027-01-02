// Serbest tasarım modeli. Masa: köşeleri çizilen tabla + istenen yere konan ayaklar.
// Dolap: yan yana ve üst üste dizilen, her biri ayrı ölçülü modüller. Ölçüler mm.
import { FIYAT, MALZEME } from './ayar.js';
import { T, kutu, cephe, arkaSabit, yedekNotu, modulP, camAyna, rafParca } from './mobilya.js';
import { kulpKoy } from './kulp.js';
import { ayakBoyu, tekerKoy, tekerMi, frenle, tablaSarkar } from './teker.js';
import { BOLUM, kapakBul, dolapUyari, duvaraSabit } from './dolap.js';
import { ESIK, askiSig, cekmeceYuksek, cekmeceUstte, rafSarkar, devrilir, SABIT_NOT } from './saglamlik.js';
import { degmeler, dilimKur, birlesikOzet, birlesikDenet, kolUzat, kolKapat, bagli, enazG } from './birlesik.js';
import { ayakR, tabanR, govdeMi, ayakFiyat, ayakParca } from './ayak.js';
import { kenarHesap } from './tabla-kenar.js';
import { kavisKur, kavisSabit, kavisAdi, kavisAyna, kavisDilim, yuzUydur } from './yan-kavis.js';
import { sekilYol, kesisiyor, bicimNeden, kavisli, kavKoy } from './kenar.js';

export const SINIR = { masaG: 2700, masaD: 1400, masaMin: 400, g: 3600, y: 2600, mg: [240, 1250], mh: [200, 2600], md: [200, 650], bolme: 120 };

// --- Masa geometrisi ---
// Köşe: { x, y, r, kav? } (y öne doğru artar, r: yuvarlama uzaklığı, kav: sonraki köşeye giden kenarın yayı). Kenar hesapları kenar.js'te
export { sekilYol, kesisiyor };
export const sinirlar = a => { const x = a.map(q => q[0]), y = a.map(q => q[1]); return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; };
export function icinde(yol, x, y) {
  let ic = false;
  for (let i = 0, j = yol.length - 1; i < yol.length; j = i++) { const [a, b] = yol[i], [c, d] = yol[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) ic = !ic; }
  return ic;
}
const cevre = (a, r) => [...Array(8).keys()].map(i => [a.x + Math.cos(i * Math.PI / 4) * r, a.y + Math.sin(i * Math.PI / 4) * r]);
// q: masanın ayak bilgisi { ayakBicim, ayakOzel }
export const ayakSigar = (yol, a, q) => cevre(a, ayakR(q) + 5).every(q => icinde(yol, ...q));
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
  const kh = kenarHesap(p, s[0].sekil, t);
  if (kh) { s[0].kenar = kh; if (kh.bicim === 'alt-pah' && p.ayaklar.some(a => !icinde(yol, a.x, a.y) || cevre(a, ayakR(p) + kh.w).some(q => !icinde(yol, ...q)))) kh.uyari = ['Bir ayak alttan pahlı yüzeye denk geliyor. Ayağı içeri alın ya da pahı daraltın.']; }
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
export const ayakPay = (p, m) => m.y > 0 ? 0 : ayakBoyu(p.ayak);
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
export const rafSikisik = (p, m) => bolmeler(p, m).some(b => b.h < SINIR.bolme - 1);
export const asili = (p, m) => { // yerde değilse ve altında yeterli destek yoksa duvara asılır
  if (m.y <= 0) return false;
  let u = 0; for (const n of p.moduller) if (n !== m && !egik(n) && Math.abs(n.y + n.h - m.y) < 6) u += Math.max(0, Math.min(m.x + m.g, n.x + n.g) - Math.max(m.x, n.x));
  return u < m.g * 0.6;
};
export const cakisiyor = (p, m) => p.moduller.some(n => n !== m && m.x < n.x + n.g - 1 && n.x < m.x + m.g - 1 && m.y < ust(n) - 1 && n.y < ust(m) - 1);

// Tek yan panel (p.tekPanel): yan yana iki modülden, yanı öbürünün yanını bütünüyle örten paneli tutar, öbürü kendi panelini bırakır.
// Birleşik gövdenin iç sınırında paylaşım olmaz, orayı birlesik.js kurar. Aynı gövde rengi ister; üstü eğimli modül tablası panele oturduğu için panelini bırakmaz. Dönen: her modül için { sol, sag } = paneli tutan modülün sırası
export function ortakYan(p) {
  const l = p.moduller, y = l.map(() => ({})); if (!p.tekPanel) return y;
  const renk = m => m.malzeme || p.malzeme, tepe = (m, i) => m.y + (egik(m) ? (i < 0 ? m.h : m.h2) - T / Math.cos(Math.atan2(m.h2 - m.h, m.g)) : m.h); // i: modülün hangi yanı
  const orter = (n, m, i) => !egik(m) && renk(n) === renk(m) && n.d >= m.d && n.y + ayakPay(p, n) <= m.y + ayakPay(p, m) && tepe(n, i) >= m.y + m.h - 0.5;
  // Kavisli yan ancak komşunun yanı da aynı eğriyse paylaşılır. Engeli olan modülde kavis uygulanmaz, yanı düz sayılır
  const eg = new Map(), egri = (m, yn) => { if (!m.yanKavis) return ''; if (!eg.has(m)) eg.set(m, !egik(m) && !m.birlik && !modulKur(p, m, 0, true).kavis.engel.length); const e = eg.get(m) && (m.yanKavis.iki || m.yanKavis[yn]); return e ? JSON.stringify([e, m.y, m.h, m.d]) : ''; };
  const D = degmeler(p), ic = (i, yn) => D.some(c => (yn < 0 ? c.j : c.i) === i), ayni = (i, j) => D.some(c => c.i === i && c.j === j);
  l.forEach((a, i) => l.forEach((b, j) => {
    if (i === j || ayni(i, j) || Math.abs(a.x + a.g - b.x) > 0.5 || a.y >= ust(b) - 1 || b.y >= ust(a) - 1 || egri(a, 'sag') !== egri(b, 'sol')) return;
    if (!ic(j, -1) && orter(a, b, 1) && y[i].sag === undefined) y[j].sol = i; else if (!ic(i, 1) && orter(b, a, -1) && y[j].sol === undefined) y[i].sag = j;
  }));
  return y;
}
export function govdeSay(p, y = ortakYan(p)) { // tek panelle birbirine bağlanan modüller tek gövdedir
  const k = y.map((_, i) => i), bul = i => k[i] === i ? i : bul(k[i]); y.forEach((q, i) => { for (const j of [q.sol, q.sag]) if (j !== undefined) k[bul(i)] = bul(j); }); for (const c of degmeler(p)) k[bul(c.i)] = bul(c.j);
  return k.filter((a, i) => a === i).length;
}
function modulKur(p, m, mi, solda, yan = {}) {
  const sol = yan.sol === undefined ? T : 0, sag = yan.sag === undefined ? T : 0, cx = (sol - sag) / 2; // panelini komşuya bırakan yanda iç genişlik panele kadar uzar
  const s = [], gruplar = {}, hucreler = [], ay = ayakPay(p, m), { g, d } = m, iw = g - sol - sag, id = d - 30, e = egik(m), ac = Math.atan2(m.h2 - m.h, g), tk = T / Math.cos(ac);
  const altY = x => m.h + (m.h2 - m.h) * (x + g / 2) / g - tk; // eğimli üst tablanın alt yüzü
  if (e) {
    for (const i of [-1, 1]) { const h = Math.max(altY(i * g / 2), altY(i * (g / 2 - T))) - ay; s.push( // üstü pahlı kesilir: boy, panelin uzun yüzüne göredir
      kutu('Yan panel', T, h, d, i * (g - T) / 2, ay + h / 2, 0)); }
    s.push(kutu('Eğimli üst tabla', Math.hypot(g, m.h2 - m.h), T, d, 0, (m.h + m.h2) / 2 - tk / 2, 0, { damar: 'x', r: [0, 0, ac] }));
    const y0 = ay + T, sk = [[-iw / 2, y0], [iw / 2, y0], [iw / 2, altY(iw / 2)], [-iw / 2, altY(-iw / 2)]];
    if (!m.arkaliksiz) s.push({ ad: 'Arkalık', sekil: sk, eksen: 'z', kal: 8, b: [iw, Math.max(sk[2][1], sk[3][1]) - y0, 8], p: [0, 0, -d / 2 + 6], m: 'arka', damar: 'y', sekilli: true });
  } else {
    const gh = m.h - ay;
    for (const i of [-1, 1]) if (i < 0 ? sol : sag) s.push(kutu('Yan panel', T, gh, d, i * (g - T) / 2, ay + gh / 2, 0));
    s.push(kutu('Üst tabla', iw, T, d, cx, m.h - T / 2, 0, { damar: 'x' }));
    if (!m.arkaliksiz) s.push(kutu('Arkalık', iw, gh - 2 * T, 8, cx, ay + gh / 2, -d / 2 + 6, { m: 'arka' }));
  }
  s.push(kutu('Alt tabla', iw, T, d, cx, ay + T / 2, 0, { damar: 'x' }));
  bolmeler(p, m).forEach((b, r) => {
    const k = `${mi}:${r}`, tur = m.hucre[r] || 0, egim = e && b.son, sol = altY(-iw / 2), sag = altY(iw / 2), h = egim ? Math.max(sol, sag) - b.y : b.h;
    hucreler.push({ k, x: cx, y: b.y + h / 2, w: iw, h, tur, d });
    if (!b.son) s.push(rafParca(m.camRaf && !tur && !m.hucre[r + 1], iw, id, cx, b.y + b.h + T / 2, -5));
    if (m.aski && h > 900 && tur !== 2) s.push(kutu('Askı borusu', iw, 24, 24, cx, b.y + (egim ? Math.min(sol, sag) - b.y : h) - 70, 0, { m: 'metal', damar: 'x' }));
    if (!egim) return cephe(s, gruplar, { k: k.replace(':', '_'), x: cx, y: b.y, cw: iw, en: g - 2 * T, h: b.h, tur, D: d, id, p: modulP(p, m), solda });
    if (!tur) return;
    const n = iw > 620 ? 2 : 1, kw = (iw - 4 - (n - 1) * 3) / n; // eğimli bölmeye şekilli düz kapak
    for (let i = 0; i < n; i++) {
      const x0 = -iw / 2 + 2 + i * (kw + 3), x1 = x0 + kw, sm = n === 2 ? !i : solda, gr = `${mi}_${r}k${i}`, kz = d / 2 - 9, sk = [[x0, b.y + 2], [x1, b.y + 2], [x1, altY(x1) - 3], [x0, altY(x0) - 3]];
      const alcak = Math.max(60, Math.min(altY(x0), altY(x1)) - b.y - 5), uh = Math.max(sk[2][1], sk[3][1]) - b.y - 2, pan = { x: (x0 + x1) / 2, y: b.y + 2 + uh / 2, w: kw, h: uh, sekil: sk.map(([X, Y]) => [X - (x0 + x1) / 2, Y - b.y - 2 - uh / 2]) };
      const istenen = m.kapakYuz || p.kapak; gruplar[gr] = { tip: 'kapak', yuzey: 'duz', ...(camAyna(istenen) && { yok: 'egimli' }), pan, n: kz + 9, x: sm ? x0 : x1, z: kz, yon: sm ? -1 : 1, mh: Math.min(...[5, 40].map(v => altY(sm ? x0 + v : x1 - v))) - b.y - 5, ...((m.acilim || p.acilim || 'mentese') !== 'mentese' && { yedek: true }) };
      s.push({ ad: 'Eğimli kapak', sekil: sk, eksen: 'z', kal: T, b: [kw, Math.max(sk[2][1], sk[3][1]) - b.y - 2, T], p: [0, 0, kz], m: 'kapak', damar: 'y', grup: gr, sekilli: true });
      kulpKoy(s, gruplar, p, { gr, tur: 'kapak', pan: { ...pan, h: alcak, y: b.y + 2 + alcak / 2 }, yan: sm ? 1 : -1, hx: sm ? x1 - 34 : x0 + 34, hy: b.y + Math.min(b.h * 0.5, 900), z: d / 2, boy: 160, yon: 'y' });
    }
  });
  if (!m.y) {
    if (p.ayak === 'baza') for (const z of [d / 2 - 40, -d / 2 + 30]) s.push(kutu('Baza', g - 4, 70, T, 0, 35, z, { damar: 'x' }));
    else { const mt = p.ayak === 'metal', k = mt ? 22 : 44; for (const i of [-1, 1]) for (const j of [-1, 1]) p.ayak === 'tekerlek' ? tekerKoy(s, i * (g / 2 - 45), j * (d / 2 - 50)) : s.push(kutu('Ayak', k, ay, k, i * (g / 2 - 45), ay / 2, j * (d / 2 - 50), { m: mt ? 'metal' : 'govde', masif: true })); }
  }
  const kavis = m.yanKavis && { bicim: kavisAdi(m.yanKavis), ...(e ? { engel: [{ ne: 'egik' }] } : kavisKur(m.yanKavis, { parcalar: s, gruplar, hucreler }, { alt: ay, ust: m.h, x0: sol - g / 2, x1: g / 2 - sag, d, der: () => d, z0: -d / 2, ayakIc: 50 })) };
  return { s, gruplar, hucreler, ...(kavis && { kavis }) };
}
export function serbestDolap(p) {
  const parcalar = [], gruplar = {}, hucreler = [], yuz = [], x0 = Math.min(...p.moduller.map(m => m.x)), x1 = Math.max(...p.moduller.map(m => m.x + m.g)), D = Math.max(...p.moduller.map(m => m.d));
  const yan = ortakYan(p), ozet = p.moduller.some(m => m.birlik) && birlesikOzet(p); let yerde = 0, duvar = 0, sekilli = 0; const kavis = [];
  p.moduller.forEach((m, i) => {
    const dx = m.x + m.g / 2 - (x0 + x1) / 2, dz = (m.d - D) / 2, k = ozet && m.birlik ? dilimKur(p, i, ozet, dx <= 0) : modulKur(p, m, i, dx <= 0, yan[i]); // sırtlar duvarda hizalı
    for (const s of k.s) { s.p = [s.p[0] + dx, s.p[1] + m.y, s.p[2] + dz]; if (m.malzeme && s.m === 'arka') { s.arkalik = true; s.m = MALZEME[m.malzeme].arkalik ? m.malzeme : 'kayin'; } else if (m.malzeme && s.m === 'govde') s.m = m.malzeme; if (m.kapakMalzeme && s.m === 'kapak') s.m = m.kapakMalzeme; if (s.sekilli) sekilli++; parcalar.push(s); }
    for (const [a, g] of Object.entries(k.gruplar)) { if ('x' in g) { g.x += dx; g.z += dz; } if ('x0' in g) g.x0 += dx; if ('y' in g) g.y += m.y; if (g.pan) { g.pan = { ...g.pan, x: g.pan.x + dx, y: g.pan.y + m.y }; g.n += dz; } if (g.kulp) { g.kulp.hx += dx; g.kulp.hy += m.y; } gruplar[a] = g; }
    for (const h of k.hucreler) { h.x += dx; h.y += m.y; h.z = dz; hucreler.push(h); }
    for (const [yuzey, i, kenar, h] of [['sag', 1, m.x + m.g - x1, m.h2], ['sol', -1, m.x - x0, m.h]]) if (Math.abs(kenar) < 2) { const ay = ayakPay(p, m); yuz.push({ yuzey, x: -i * dz, y: m.y + (ay + h) / 2, w: m.d, h: h - ay, n: (x1 - x0) / 2 }); if (k.kavis?.sekilli) yuz.push(yuzUydur(yuz.pop(), k.s.find(s => s.ad === 'Yan panel' && s.sekil && Math.abs(s.p[0] - dx - i * (m.g - T) / 2) < 1))); }
    if (m.yanKavis) kavis.push({ i, ad: `${i + 1}. modül`, yer: m.y, ...(k.kavis || { engel: [{ ne: 'birlik' }] }), ...(k.kavis?.z0 !== undefined && { z0: k.kavis.z0 + dz }) });
    if (!m.y) yerde++; if (asili(p, m)) duvar++;
  });
  frenle(parcalar);
  const ek = { 'Ayak ve kulp': p.ayak === 'tekerlek' ? Math.round(FIYAT.ayak.tekerlek / 4 * parcalar.filter(tekerMi).length) : yerde * FIYAT.ayak[p.ayak] * 0.6, 'Modül birleştirme': govdeSay(p, yan) * FIYAT.modul };
  if (sekilli) ek['Şekilli CNC kesim'] = sekilli * FIYAT.sekilliKesim;
  if (duvar) ek['Duvar bağlantısı'] = duvar * FIYAT.duvar;
  return { parcalar, gruplar, hucreler, yuz, ek, ...(kavis.length && { kavis }) };
}

// Dış ölçüleri tasarımdan hesaplar (p.g, p.y, p.d)
export function olculeriYaz(p) {
  if (p.tip === 'smasa') { const b = sinirlar(sekilYol(p.kose)); p.g = Math.round(b.x1 - b.x0); p.d = Math.round(b.y1 - b.y0); }
  else { p.g = Math.max(...p.moduller.map(m => m.x + m.g)) - Math.min(...p.moduller.map(m => m.x)); p.y = Math.max(...p.moduller.map(ust)); p.d = Math.max(...p.moduller.map(m => m.d));
    if (p.duvar) { const sol = Math.min(...p.moduller.map(m => m.x)), e = p.duvar.sol; if (e !== sol) p.duvar = { ...p.duvar, x: p.duvar.x + (Number.isFinite(e) ? sol - e : 0), sol }; } } // sola modül eklenince öbürleri duvarda yerinde kalır
  return p;
}
// Köşe listesi tabla olamıyorsa nedeni: kesişen, kırılacak kadar ince ya da ölçü sınırını aşan biçim
export function tablaNeden(n) {
  const k = bicimNeden(n); if (k) return k; const b = sinirlar(sekilYol(n)), L = SINIR, g = b.x1 - b.x0, d = b.y1 - b.y0, c = v => v / 10;
  return g > L.masaG + 0.5 ? `Tabla genişliği en çok ${c(L.masaG)} cm olabilir.` : d > L.masaD + 0.5 ? `Tabla derinliği en çok ${c(L.masaD)} cm olabilir.` : g < L.masaMin - 0.5 ? `Tabla genişliği en az ${c(L.masaMin)} cm olabilir.` : d < L.masaMin - 0.5 ? `Tabla derinliği en az ${c(L.masaMin)} cm olabilir.` : '';
}
// --- Kullanışlılık ve sağlamlık bilgisi: eşikler hazır dolapla ortaktır (saglamlik.js), hiçbiri siparişi durdurmaz ---
// Çizilen masada dıştaki ayaklar arasında desteksiz kalan en geniş yer. Kenara en çok 30 cm uzaktaki ayak da o kenarı taşır sayılır (varsayım)
export function ayakAcikligi(p) {
  const A = p.ayaklar.map(a => [a.x, a.y]), z = A.length > 1 ? zarf(A) : []; let en = 0;
  z.forEach((a, i) => { const b = z[(i + 1) % z.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const t = A.map(q => [(q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1], Math.abs((q[1] - a[1]) * u[0] - (q[0] - a[0]) * u[1])]).filter(q => q[1] <= 300 && q[0] > -1 && q[0] < L + 1).map(q => q[0]).sort((x, y) => x - y); for (let j = 1; j < t.length; j++) en = Math.max(en, t[j] - t[j - 1]); });
  return Math.max(0, Math.round(en - 2 * tabanR(p)));
}
// Yerden başlayan modülün ya da altındakinin derinliği: üst üste dizide devrilmeyi en alttaki taban belirler
function tabanDer(p, m, n = 0) { const alt = m.y > 0 && n < 14 ? p.moduller.filter(q => q !== m && Math.abs(ust(q) - m.y) < 6 && q.x < m.x + m.g - 1 && m.x < q.x + q.g - 1) : []; return alt.length ? Math.max(...alt.map(q => tabanDer(p, q, n + 1))) : m.d; }
const serbestSabit = p => { const l = p.moduller.filter(m => !asili(p, m)), y = Math.max(0, ...l.map(ust)); return l.some(m => devrilir(y, ust(m), tabanDer(p, m))); };
function serbestUyari(p) {
  const l = [], uzun = [], oz = p.moduller.some(m => m.birlik) && birlesikOzet(p);
  p.moduller.forEach((m, i) => {
    const B = bolmeler(p, m), ad = `${i + 1}. modül: `, ekle = t => t && l.push(ad + t), ahsap = m.raf.some((_, r) => !(m.camRaf && !m.hucre[r] && !m.hucre[r + 1])); // cam rafın uyarısı ayrıdır
    const w = !ahsap ? 0 : m.birlik ? Math.max(0, ...oz.yatay.filter(q => q.tur === 'raf' && q.i === i).map(q => q.x1 - q.x0)) : m.g - 2 * T; if (w > ESIK.raf && !(m.birlik && w > SINIR.mg[1])) uzun.push(i + 1); // birleşik gövdede daha genişini birlesikDenet söyler
    if (m.aski && B.some((b, r) => b.h > 900 && m.hucre[r] !== 2)) ekle(askiSig(m.d));
    const c = B.filter((_, r) => m.hucre[r] === 2); ekle(c.map(b => cekmeceYuksek(b.h / Math.max(1, Math.round(b.h / 260)))).find(Boolean)); ekle(c.map(b => cekmeceUstte(m.y + b.y + b.h)).find(Boolean));
  });
  return [...l, rafSarkar(uzun, 'modülde', 'Modülü ikiye bölmek daha sağlam olur.'), p.ayak !== 'tekerlek' && serbestSabit(p) && SABIT_NOT].filter(Boolean);
}
// Yüksek ve sığ mobilya; sıra sayılı eski modelde ölçüler bütün dolabındır
const yuksekSig = p => p.moduller ? serbestSabit(p) : p.kolon ? duvaraSabit(p) : !!p.sutun && devrilir(p.y, p.y, p.d);
// Montajda duvara sabitlenecek mi: araçta "sabitlenir" denen her durum (yüksek ve sığ, arkalıksız, üstü altından derin kavis). Tekerlekli mobilya sabitlenmez
export const sabitlenir = (p, k) => p.ayak !== 'tekerlek' && (yuksekSig(p) || arkaSabit(p) || kavisSabit(k));
// Sipariş penceresi, sepet, panel ve iş emrinde gösterilen kullanım uyarıları
export function kullanimNotlari(p) {
  if (p.moduller || p.tip === 'smasa') { const n = denetle(p); return [...n.hata, ...n.bilgi]; }
  return [...(p.kolon ? dolapUyari(p) : []), ...(p.ayak !== 'tekerlek' && yuksekSig(p) ? [SABIT_NOT] : [])];
}
// Üretilebilirlik: hata siparişi durdurur, bilgi yalnızca söyler
export function denetle(p) {
  const hata = [], bilgi = [];
  if (p.tip === 'smasa') {
    if (p.g > SINIR.masaG + 1 || p.d > SINIR.masaD + 1) hata.push(`Tabla en çok ${SINIR.masaG / 10} × ${SINIR.masaD / 10} cm olabilir. Ölçüyü küçültün.`);
    const bn = kavisli(p.kose) && bicimNeden(p.kose); if (bn) hata.push(bn);
    const yol = sekilYol(p.kose), m = merkez(yol), dis = p.ayaklar.filter(a => !ayakSigar(yol, a, p)).length;
    const ust2 = p.ayaklar.some((a, i) => p.ayaklar.some((b, j) => j > i && Math.hypot(a.x - b.x, a.y - b.y) < 2 * ayakR(p) - 4));
    if (ust2) hata.push('İki ayak üst üste geliyor. Birini kaydırın ya da silin.');
    if (dis) hata.push(`${dis} ayak tablanın dışına taşıyor. Çizimde içeri alın ya da “Ayakları yerleştir” düğmesine basın.`);
    else if (!p.ayaklar.length || !icinde(zarf(p.ayaklar.flatMap(a => cevre(a, tabanR(p)))), m.x, m.y)) hata.push('Masa bu ayaklarla devrilir. Ayakları tablanın ağırlık merkezinin çevresine yayın.');
    else if (p.ayaklar.length < 3 && !govdeMi(p)) hata.push('Masa için en az üç ayak gerekir.');
    const t = tablaSarkar(ayakAcikligi(p), p.kalinlik); if (t) bilgi.push(`${t} Tablayı kalınlaştırın ya da araya ayak ekleyin.`);
  } else { if (p.moduller.some(m => rafSikisik(p, m))) hata.push('Bir modülde raflar birbirine çok yakın. Rafı kaydırın, silin ya da modülü yükseltin.');
    const n = p.moduller.filter(m => asili(p, m)).length; if (n) bilgi.push(`${n} modül duvara asılacak. Duvarın taşıyıp taşımayacağına yerinde bakılır.`); const y = yedekNotu(serbestDolap(p)); if (y) bilgi.push(y); if (p.moduller.some(m => cakisiyor(p, m))) hata.push('İki modül üst üste biniyor. Birini kaydırın ya da silin.'); bilgi.push(...serbestUyari(p)); const b = birlesikDenet(p); hata.push(...b.hata); bilgi.push(...b.bilgi); }
  return { hata, bilgi };
}

// --- Başlangıç şekilleri ---
const K = (x, y, r = 40) => ({ x, y, r });
const on10 = v => Math.sign(v) * Math.round(Math.abs(v) / 10 + 1e-9) * 10 + 0; // artı ve eksi yarımlar aynı yöne yuvarlanır, karşılıklı köşeler tam eş olur
const cokgen = (n, rx, ry, r, b = 0) => [...Array(n).keys()].map(i => { const t = (b + i * 360 / n) * Math.PI / 180; return K(on10(Math.cos(t) * rx), on10(Math.sin(t) * ry), r); });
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

// --- Parça rafı, çizilen kutu ve yerleştirme ---
// Modülün içini türüne göre doldurur. Olmazsa nedenini döndürür.
export const PARCA = { dolap: { ad: 'Dolap', g: 600, h: 720, d: 400 }, cekmece: { ad: 'Çekmeceli', g: 600, h: 720, d: 400 }, raf: { ad: 'Açık raf', g: 600, h: 1800, d: 350 }, aski: { ad: 'Askılı', g: 900, h: 2000, d: 550 } };
export function icDoldur(p, m, tur) {
  const IH = rafBoyu(p, m), bol = n => { m.raf = [...Array(n - 1).keys()].map(i => (i + 1) / n); };
  if (tur === 'aski' && IH <= 900) return `Askı için en az 90 cm iç yükseklik gerekir, burada ${Math.floor(IH / 10)} cm var.`;
  if (tur === 'cekmece' && egik(m)) return 'Üstü eğimli modüle çekmece konmaz. Önce üstünü düz yapın.';
  delete m.aski; bol(tur === 'raf' ? Math.max(1, Math.min(8, Math.round(IH / 360))) : tur === 'cekmece' ? Math.max(1, Math.ceil(IH / 880)) : 1);
  m.hucre = Array(m.raf.length + 1).fill(tur === 'dolap' ? 1 : tur === 'cekmece' ? 2 : 0); if (tur === 'aski') m.aski = true; return '';
}
export function parcaModul(p, tur, o = {}) { const q = PARCA[tur], m = M(0, 0, q.g, q.h, q.d, [], [0], o); m.h2 = m.h; icDoldur(p, m, tur); return m; }
export const enazBoy = (p, m) => Math.max(SINIR.mh[0], ayakPay(p, m) + 2 * T + (m.raf.length + 1) * SINIR.bolme + m.raf.length * T);
// Listedeki modüller sınırların içinde ve çakışmasız mı? Değilse nedeni
export function yerNeden(p, l = p.moduller) {
  if (Math.max(...l.map(m => m.x + m.g)) - Math.min(...l.map(m => m.x)) > SINIR.g) return `Toplam genişlik ${SINIR.g / 10} cm’yi geçemez.`;
  if (Math.max(...l.map(ust)) > SINIR.y) return `Toplam yükseklik ${SINIR.y / 10} cm’yi geçemez.`;
  return l.some(m => m.y < 0 || cakisiyor({ moduller: l }, m)) ? 'Buraya sığmıyor, yanındaki modüle çarpıyor.' : '';
}
// Komşu kenarlara ve orta çizgilerine yapışma. q: { g, H, egik }, l: öbür modüller, E: yapışma uzaklığı
export function yapis(l, q, x, y, E) {
  const bx = [E, x], by = [E, y], dene = (b, v, h) => { if (Math.abs(v - h) < b[0]) { b[0] = Math.abs(v - h); b[1] = h; } };
  for (const n of l) { for (const h of [n.x, n.x + n.g, n.x - q.g, n.x + n.g - q.g, Math.round(n.x + (n.g - q.g) / 2)]) dene(bx, x, h); if (!egik(n)) dene(by, y, n.y + n.h); dene(by, y, n.y); if (!q.egik) dene(by, y, ust(n) - q.H); }
  dene(by, y, 0); return [bx[1], by[1], bx[0] < E, by[0] < E];
}
// Henüz konmamış modüle (x, y) noktasına en yakın geçerli yer; yoksa null. hazir: yalnız yere basan veya altı dolu yerler
export function enYakinYer(p, m, x, y, E = 0, hazir) {
  const l = p.moduller, H = Math.max(m.h, m.h2), [X, Y] = yapis(l, { g: m.g, H, egik: egik(m) }, x, Math.max(0, y), E), olur = q => !yerNeden(p, [...l, { ...m, ...q }]) && (!hazir || !asili({ moduller: l }, { ...m, ...q }));
  if (olur({ x: X, y: Y })) return { x: X, y: Y };
  const xs = new Set([X, ...l.flatMap(n => [n.x - m.g, n.x + n.g, n.x])]), ys = new Set([Y, 0, ...l.flatMap(n => [ust(n), n.y - H, n.y])]); if (l.length) xs.add(Math.min(...l.map(n => n.x)) + SINIR.g - m.g).add(Math.max(...l.map(n => n.x + n.g)) - SINIR.g);
  const uzak = q => Math.hypot(q.x - x, (q.y - y) * (hazir ? 3 : 1)); // hazır yerde önce yan yana, sonra üst üste
  return [...xs].flatMap(a => [...ys].filter(b => b >= 0).map(b => ({ x: a, y: b }))).sort((a, b) => uzak(a) - uzak(b)).find(olur) || null;
}
// (x, y) noktasının sağındaki ve solundaki modüller arasında kalan boşluk; iki yanı da kapalı değilse null
export function bosluk(p, x, y, H = 0) {
  let a = -Infinity, b = Infinity; for (const n of p.moduller) { if (n.y >= y + H || ust(n) <= y) continue; if (n.x + n.g <= x) a = Math.max(a, n.x + n.g); else if (n.x >= x) b = Math.min(b, n.x); else return null; }
  return Number.isFinite(a) && Number.isFinite(b) ? { x: a, g: b - a } : null;
}
// Çizilen kutuyu modüllere çarpmayacak kadar kırpar. (x0, y0): ilk basılan köşe, yerinden oynamaz
export function kutuKirp(l, x0, y0, x1, y1) {
  for (let t = 0; t < 40; t++) {
    const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1), n = l.find(n => a < n.x + n.g - 0.5 && n.x < b - 0.5 && c < ust(n) - 0.5 && n.y < d - 0.5); if (!n) break;
    const X = x1 >= x0 ? n.x : n.x + n.g, Y = y1 >= y0 ? n.y : ust(n), ox = x1 >= x0 ? X >= x0 : X <= x0, oy = y1 >= y0 ? Y >= y0 : Y <= y0; if (!ox && !oy) return null; // ilk köşe modülün içinde
    if (ox && (!oy || Math.abs(X - x0) * (d - c) >= Math.abs(Y - y0) * (b - a))) x1 = X; else y1 = Y;
  }
  return { x: Math.min(x0, x1), y: Math.min(y0, y1), g: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
}
// Kutudan modül: geniş kutu yan yana eşit modüllere bölünür. Dönen: modül dizisi ya da neden metni
export function kutudanModul(p, k, tur = 'raf') {
  const ayak = ayakPay(p, k), enaz = Math.max(SINIR.mh[0], ayak + 2 * T + SINIR.bolme); if (k.g < SINIR.mg[0] || k.h < enaz) return `Kutu çok küçük. Modül en az ${SINIR.mg[0] / 10} × ${enaz / 10} cm olabilir.`;
  const n = Math.ceil(k.g / SINIR.mg[1]); if (p.moduller.length + n > 14) return 'En fazla 14 modül eklenebilir.';
  const l = [...Array(n).keys()].map(i => { const a = Math.round(k.x + k.g * i / n), b = Math.round(k.x + k.g * (i + 1) / n), m = M(a, Math.round(k.y), b - a, Math.round(k.h), 400); return m; });
  for (const m of l) { const n = icDoldur(p, m, tur); if (n) return n; }
  return yerNeden(p, [...p.moduller, ...l]) || l;
}
// Modülün altındaki boş aralıklar: [{ x, g, alt, tam }]. alt: inilebilecek en düşük yer. Altında dayandığı modül yoksa tek ve tam aralık döner
export function altBosluk(p, i) {
  const m = p.moduller[i], son = m.x + m.g, l = p.moduller.filter((n, k) => k !== i && n.x < son - 1 && n.x + n.g > m.x + 1 && ust(n) <= m.y + 1), dayanak = m.y > 0 ? l.filter(n => ust(n) > m.y - 5).sort((a, b) => a.x - b.x) : [];
  const alt = (a, b) => Math.max(0, ...l.filter(n => n.x < b - 1 && n.x + n.g > a + 1).map(ust)); if (!dayanak.length) return [{ x: m.x, g: m.g, alt: Math.min(m.y, alt(m.x, son)), tam: true }];
  const r = []; let a = m.x; for (const n of [...dayanak, { x: son, g: 0 }]) { if (n.x - a > 1) r.push({ x: a, g: n.x - a, alt: alt(a, n.x) }); a = Math.max(a, n.x + n.g); } return r;
}
// Modülün alt kenarını y'ye getirir; üst kenarı yerinde kalır. Altı kısmen doluysa aşağı yönde yalnız bos aralığı uzar (kolUzat): gövde tek parça L olur.
// Dönen: { moduller, sec, sil?, not?, neden }. Olmuyorsa moduller aynı kalır; kotu kolun sığmayan hali hayalet olarak döner
export function altKenar(p, i, bos, y) {
  const m = p.moduller[i], cm = v => (Math.round(v) / 10).toLocaleString('tr-TR'), ayni = neden => ({ moduller: p.moduller, sec: i, neden });
  if (y < m.y && !bos) return ayni('Bu modülün altı dolu, aşağı uzamaz.');
  if (y < m.y && !bos.tam) { const r = kolUzat(p, i, bos, y); return r.kotu ? { ...ayni(r.neden), kotu: true, hayalet: r.hayalet } : { ...r, neden: '' }; }
  const alt = bos?.tam ? bos.alt : m.y, tepe = m.y + Math.min(m.h, m.h2), az = enazBoy(p, { ...m, y: 1 }), komsu = degmeler(p).filter(c => c.i === i || c.j === i).map(c => p.moduller[c.i === i ? c.j : c.i].y).filter(v => v > m.y), ustY = Math.min(...komsu);
  if (y > ustY - ayakPay(p, m) - 50) return kolKapat(p, i) ? { ...kolKapat(p, i), neden: '', kapandi: true } : ayni('Gövdenin bu kısmı daha kısa olamaz, yanındaki kısım ona dayanıyor.'); // kol tümüyle geri çekildi
  const Y = Math.round(Math.max(alt, Math.min(y, tepe - az))), q = { ...m, y: Y, h: m.y + m.h - Y, h2: m.y + m.h2 - Y, raf: [...m.raf] }, l = p.moduller.map((n, k) => k === i ? q : n); if (Y === m.y) return ayni(y > tepe - az + 1 ? `Modül yüksekliği en az ${cm(az)} cm olabilir.` : '');
  if (Math.min(q.h, q.h2) < enazBoy(p, q)) return ayni(`Yere basan modül ayağıyla birlikte en az ${cm(enazBoy(p, q))} cm yüksek olmalı.`);
  raflariAyir(p, q); if (m.birlik && !bagli({ ...p, moduller: l })) return ayni('Gövdenin kısımları birbirinden kopar. Önce paneli geri koyun.');
  const tasan = alt > 0 && y < alt - 20 && altBosluk({ ...p, moduller: l }, i).some(b => b.g >= SINIR.mg[0]);
  return { moduller: l, sec: i, neden: y > tepe - az + 1 ? `Modül yüksekliği en az ${cm(az)} cm olabilir.` : alt > 0 && y < alt - 20 ? `Altındaki modüle dayandı.${tasan ? ' Taşan kısmı uzatmak için bırakıp boşluktaki tutamağı çekin.' : ''}` : '' };
}
// Hizalama çizgileri: q kenarları veya ortası başka modüllerinkiyle aynı hizada olan yerler. Dönen: [{ yon: 'x' | 'y', v, a, b }]
export function hizaBul(l, q) {
  const r = m => ({ x: [m.x, m.x + m.g / 2, m.x + m.g], y: [m.y, m.y + (m.H ?? Math.max(m.h, m.h2))] }), A = r(q), L = new Map();
  for (const n of l) { const B = r(n);
    A.x.forEach((v, i) => B.x.forEach((w, j) => { if ((i === 1) !== (j === 1) || Math.abs(v - w) > 0.6) return; const k = 'x' + Math.round(w * 2), o = L.get(k) || { yon: 'x', v: w, a: A.y[0], b: A.y[1] }; o.a = Math.min(o.a, B.y[0]); o.b = Math.max(o.b, B.y[1]); L.set(k, o); }));
    A.y.forEach(v => B.y.forEach(w => { if (w < 1 || Math.abs(v - w) > 0.6) return; const k = 'y' + Math.round(w * 2), o = L.get(k) || { yon: 'y', v: w, a: A.x[0], b: A.x[2] }; o.a = Math.min(o.a, B.x[0]); o.b = Math.max(o.b, B.x[2]); L.set(k, o); })); }
  return [...L.values()];
}
// Modülleri x ekseninde çevirir: dizilişleri ve eğimleri ters döner. e: çevirme ekseninin iki katı
export const aynaModul = (m, e) => ({ ...structuredClone(m), x: e - m.x - m.g, h: m.h2, h2: m.h, ...(m.kablo && { kablo: m.kablo.map(q => ({ ...q, u: 1 - q.u })) }), ...(m.yanKavis && { yanKavis: kavisAyna(m.yanKavis) }) });
// Bütün dolabı istenen dış ölçüye oranlar. Sınıra gelince en yakın ölçüde durur ve nedenini döndürür
export function toplamOlcekle(p, a, v) {
  const l = p.moduller, L = SINIR, ad = { g: 'genişlik', y: 'yükseklik', d: 'derinlik' }[a], x0 = Math.min(...l.map(m => m.x)), eski = a === 'g' ? Math.max(...l.map(m => m.x + m.g)) - x0 : a === 'y' ? Math.max(...l.map(ust)) : Math.max(...l.map(m => m.d));
  const yeni = k => l.map(m => { const n = { ...m, raf: [...m.raf] }, R = Math.round; if (a === 'g') { n.x = R((m.x - x0) * k) + x0; n.g = R((m.x - x0 + m.g) * k) + x0 - n.x; } else if (a === 'y') { n.y = R(m.y * k); n.h = R((m.y + m.h) * k) - n.y; n.h2 = R((m.y + m.h2) * k) - n.y; } else n.d = R(m.d * k); return n; });
  const olur = q => !yerNeden(p, q) && q.every(m => (a !== 'g' || m.g >= enazG(m) && m.g <= L.mg[1]) && (a !== 'd' || m.d >= L.md[0] && m.d <= L.md[1]) && (a !== 'y' || Math.min(m.h, m.h2) >= enazBoy(p, m) && Math.max(m.h, m.h2) <= L.mh[1]) && Math.abs(m.h - m.h2) <= m.g * 1.2) && bagli({ ...p, moduller: q });
  let k = v / eski, q = yeni(k), neden = '';
  if (!olur(q)) { // geçerli en yakın orana ikiye bölerek iner
    let iyi = 1, kotu = k; if (!olur(yeni(1))) return yerNeden(p) || 'Önce modüllerin ölçüsünü düzeltin.'; for (let t = 0; t < 24; t++) { const o = (iyi + kotu) / 2; if (olur(yeni(o))) iyi = o; else kotu = o; }
    q = yeni(iyi); const son = Math.round(eski * iyi); if (Math.abs(son - v) > 0.5) neden = `Bu düzende toplam ${ad} en ${v > eski ? 'çok' : 'az'} ${(son / 10).toLocaleString('tr-TR')} cm olabilir.`;
  }
  for (const m of q) raflariAyir(p, m); p.moduller = q; olculeriYaz(p); return neden;
}

// --- Bağımsız sütunlu hazır dolap (p.kolon) → modüller. Her sütun bir modül olur ---
const sikistir = (v, [a, b]) => Math.min(b, Math.max(a, v));
// Sütun enleri: iç genişlikler korunur (ideal: iç genişlik ve modülde kalan paneller), toplam p.g kalır (modül sınırları izin verdiği sürece)
function modulEnleri(p, ideal) {
  const n = p.kolon.length, g = ideal.map(v => sikistir(v, SINIR.mg)), toplam = sikistir(p.g, SINIR.mg.map(v => v * n));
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
  const sutunlar = p.kolon.map(k => sutunCevir(p, k)), der = k => sikistir(Math.round(k.d || p.d), SINIR.md);
  const yan = ortakYan({ tekPanel: true, ayak: p.ayak, malzeme: p.malzeme, moduller: p.kolon.map((k, c) => ({ x: c, y: 0, g: 1, h: sutunlar[c].h, h2: sutunlar[c].h, d: der(k) })) });
  const g = modulEnleri(p, p.kolon.map((k, c) => k.w + (yan[c].sol === undefined ? T : 0) + (yan[c].sag === undefined ? T : 0))); let t = 0;
  const xs = [0, ...g.map(v => t += v)].map(Math.round), genel = p.acilim || 'mentese';
  const moduller = p.kolon.map((k, c) => {
    const S = sutunlar[c], ac = k.kapak[0] && (k.kapak[0].ac || genel), yuz = k.kapak.find(q => q.yuz)?.yuz; // modülde tek açılış olur: ilk kapağınki
    return M(xs[c], 0, xs[c + 1] - xs[c], S.h, der(k), S.raf, S.bolme.map(q => q.tur), { ...(S.bol.some(s => s.ic === 'aski' || s.ic === 'pantolon') && { aski: true }), ...(yuz && { kapakYuz: yuz }), ...(k.cam && { camRaf: true }), ...(k.arkaliksiz && { arkaliksiz: true }), ...(k.led && { led: true }), ...(k.kablo && { kablo: structuredClone(k.kablo) }), ...(ac && ac !== genel && { acilim: ac }) });
  });
  if (p.yanKavis) { // kavis her modüle kendi payıyla geçer, komşu yanlar aynı eğride kalır
    const ay = ayakBoyu(p.ayak), ic = p.g - 2 * T; let x = -T / 2; p.kolon.forEach((k, c) => { const t = x / ic; x += k.w + T; const e = kavisDilim(p.yanKavis, Math.max(0, t), Math.min(1, x / ic), (moduller[c].h - ay) / (p.y - ay)); if (e) moduller[c].yanKavis = e; });
  }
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
    return olculeriYaz({ tip: 'smasa', y: p.y, kalinlik: p.tabla || 36, ...(p.keson && { keson: { ...p.keson } }), malzeme: p.malzeme, ayakBicim: 'kare', ayakMetal: p.masaAyak === 'metal', yazi: '', ...(p.desen && { desen: structuredClone(p.desen) }), ...(p.kablo && { kablo: structuredClone(p.kablo) }), ...(p.kenarBicim && { kenarBicim: p.kenarBicim }), ...(p.kenarOlcu && { kenarOlcu: p.kenarOlcu }), ...(p.kenarDerin && { kenarDerin: p.kenarDerin }), simetri: true, kose: [K(-x, -y, r), K(x, -y, r), K(x, y, r), K(-x, y, r)], ayaklar: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: i * (x - 110), y: j * (y - 100) })) });
  }
  const { moduller, kulpOzel } = p.kolon ? kolonModulleri(p) : sutunModulleri(p);
  return olculeriYaz({ tip: 'sdolap', tekPanel: true, malzeme: p.malzeme, kapakMalzeme: p.kapakMalzeme, kapak: p.kapak, kulp: p.kulp, ayak: p.ayak, ...(p.duvar && { duvar: structuredClone(p.duvar) }), ...(p.acilim && { acilim: p.acilim }), ...(p.cekmeceYuzey && { cekmeceYuzey: p.cekmeceYuzey }), ...(p.kulpAyar && { kulpAyar: structuredClone(p.kulpAyar) }), ...(p.mentese && { mentese: p.mentese }), ...(p.ray && { ray: p.ray }), ...(p.isik && { isik: p.isik }), ...(kulpOzel && { kulpOzel }), ...(p.desen && { desen: p.desen.map(it => it.yuzey === 'ust' ? { ...structuredClone(it), yuzey: 'sag' } : structuredClone(it)) }), yazi: '', moduller });
}
const oran = p => p.tip === 'dolap' && p.sira === 2 ? [0.8, 0.2] : p.tip === 'dolap' && p.sira === 3 ? [0.2, 0.62, 0.18] : p.tip === 'konsol' && p.sira === 2 ? [0.68, 0.32] : Array(p.sira).fill(1 / p.sira);


// Çizilen tablayı biçimini bozmadan istenen dış ölçüye getirir. ilk: { kose, ayaklar } (sürgü çekilirken başlangıç hali)
export function tablaOlcekle(p, ilk, g, d) {
  const s0 = sinirlar(sekilYol(ilk.kose)), cx = (s0.x0 + s0.x1) / 2, cy = (s0.y0 + s0.y1) / 2; let kx = g / (s0.x1 - s0.x0), ky = d / (s0.y1 - s0.y0), kose;
  const kv = kavisli(ilk.kose), on = kv ? 10 : 1, yv = v => Math.round(v * on) / on, pay = kv ? 1e-4 : 4e-4, boy = (l, i) => { const a = l[i], b = l[(i + 1) % l.length]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  for (let i = 0; i < (kv ? 60 : 6); i++) { // yuvarlak köşeler doğrusal ölçeklenmediği için birkaç adımda oturur
    kose = ilk.kose.map(k => ({ x: yv(cx + (k.x - cx) * kx), y: yv(cy + (k.y - cy) * ky), r: k.r >= 1000 ? k.r : Math.round(k.r * Math.min(kx, ky)) }));
    if (kv) kose.forEach((k, j) => kavKoy(k, (ilk.kose[j].kav || 0) * boy(kose, j) / boy(ilk.kose, j))); // yay kendi kenarıyla orantılı büyür, biçimi değişmez
    const b = sinirlar(sekilYol(kose)), eg = g / (b.x1 - b.x0), ed = d / (b.y1 - b.y0); if (Math.abs(eg - 1) < pay && Math.abs(ed - 1) < pay) break; kx *= eg; ky *= ed;
  }
  if (kesisiyor(kose)) return false; if (kv) { const b = sinirlar(sekilYol(kose)); if (bicimNeden(kose) || Math.abs(b.x1 - b.x0 - g) > 0.9 || Math.abs(b.y1 - b.y0 - d) > 0.9) return false; }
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
  const kv = kavisli(k), once = k[(bas + n - 1) % n].kav || 0, son = l.length - 1, kavi = l.map(q => q.kav || 0); // aynalanan kenar ters yönde dolaşılır, yayı bir önceki köşeden gelir
  const ayna = l.map((q, j) => ({ ...q, x: -q.x, ...(kv && { kav: j ? kavi[j - 1] : once }) })).filter(q => q.x !== 0).reverse(); if (kv) { if (l[son].x === 0 && son) l[son].kav = kavi[son - 1]; for (const q of [...l, ...ayna]) kavKoy(q, q.kav || 0); }
  const kose = [...l, ...ayna], g = sinirlar(sekilYol(kose));
  if (l.length < 2 || kose.length > 16 || kesisiyor(kose) || kv && tablaNeden(kose) || g.x1 - g.x0 < SINIR.masaMin || g.x1 - g.x0 > SINIR.masaG) return false;
  const a = p.ayaklar.map(q => ({ x: Math.round(q.x - cx), y: q.y })).filter(q => q.x * yan >= -5), ay = a.flatMap(q => Math.abs(q.x) <= 5 ? [{ x: 0, y: q.y }] : [q, { x: -q.x, y: q.y }]).slice(0, 8);
  p.kose = kose; p.ayaklar = ay; ayaklariSigdir(p); if (denetle(p).hata.length) p.ayaklar = otoAyak(kose, p); return true;
}
