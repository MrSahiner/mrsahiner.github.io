// Birleşik gövde: birbirine değen modüller arasındaki yan panel kaldırılır (L, T, U biçimleri). Ölçüler mm.
// Aynı m.birlik numarasını taşıyan modüller tek gövdedir; her biri gövdenin dikey bir dilimidir. Dilimlerden biri öbürünü boydan karşılar (sahip),
// panel yalnız sahibin açıkta kalan boyunda durur. Çekmece ray istediği için onun yanında ara dikme kalır.
import { MALZEME } from './ayar.js';
import { tekerKoy } from './teker.js';
import { T, kutu, cephe, modulP, CAM_RAF } from './mobilya.js';
import { SINIR, ayakPay, ust, egik, bolmeler, enazBoy, yerNeden, olculeriYaz, ortakYan, icDoldur } from './serbest-model.js';

export const DILIM = 150, ACIKLIK = 1250; // en dar dilim ve desteksiz en geniş açıklık
const cm = v => (Math.round(v) / 10).toLocaleString('tr-TR'), es = (a, b) => Math.abs(a - b) < 0.5, kesis = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]);
export const enazG = m => m.birlik ? DILIM : SINIR.mg[0];
export const govdeL = (l, i) => l[i]?.birlik ? l.flatMap((m, k) => m.birlik === l[i].birlik ? [k] : []) : [i]; // aynı gövdedeki modüllerin sıraları
export const yeniNo = l => Math.max(0, ...l.map(m => m.birlik || 0)) + 1;

// Gövde içi değme yerleri. i: soldaki, j: sağdaki dilim; B: sınır; sagda: panel B'nin sağında mı; dik: çekmece yanındaki dikmeler; acik: panelsiz aralıklar (yerden)
export function degmeler(p) {
  const l = p.moduller, r = []; if (!l.some(m => m.birlik)) return r; const renk = m => m.malzeme || p.malzeme, alt = m => m.y + ayakPay(p, m);
  l.forEach((a, i) => a.birlik && l.forEach((b, j) => {
    if (i === j || a.birlik !== b.birlik || !es(a.x + a.g, b.x) || egik(a) || egik(b) || a.d !== b.d || renk(a) !== renk(b)) return;
    const a0 = alt(a), a1 = ust(a), b0 = alt(b), b1 = ust(b), lo = Math.max(a0, b0), hi = Math.min(a1, b1); if (hi - lo < 100) return;
    const bIcerir = b0 <= a0 + 0.5 && b1 >= a1 - 0.5, aIcerir = a0 <= b0 + 0.5 && a1 >= b1 - 0.5; if (!aIcerir && !bIcerir) return;
    const ic = [lo + T, hi - T], dik = []; for (const m of [a, b]) bolmeler(p, m).forEach((q, n) => { if (m.hucre[n] !== 2) return; const v = [Math.max(ic[0], m.y + q.y), Math.min(ic[1], m.y + q.y + q.h + T)]; if (v[1] - v[0] > 1) dik.push(v[1]); });
    const tepe = Math.max(ic[0], ...dik), D = tepe > ic[0] ? [[ic[0], tepe]] : [], acik = ic[1] - tepe > 1 ? [[tepe, ic[1]]] : []; // dikme boşta kalmasın diye en üstteki çekmeceden tabana iner
    const esit = aIcerir && bIcerir, sagda = bIcerir, B = b.x; r.push({ i, j, B, lo, hi, sahip: sagda ? j : i, sagda, yok: esit && !D.length, altOrtak: es(a0, b0), ustOrtak: es(a1, b1), dik: D, acik, tam: !acik.length });
  }));
  return r;
}
// Dilimleri kopan gövdelerin numarası silinir; yalnız birbirine değenler aynı gövdede kalır
export function birlikDuzelt(p) {
  const l = p.moduller; if (!l?.some(m => m.birlik)) return p; const k = l.map((_, i) => i), bul = i => k[i] === i ? i : bul(k[i]); for (const c of degmeler(p)) k[bul(c.i)] = bul(c.j);
  const no = new Map(); l.forEach((m, i) => { const b = bul(i), tek = l.every((_, j) => j === i || bul(j) !== b); if (tek) delete m.birlik; else { if (!no.has(b)) no.set(b, no.size + 1); m.birlik = no.get(b); } }); return p;
}
// Gövdenin dilimleri hâlâ birbirine bağlı mı? (önce ve sonra aynı gövdeler)
export const bagli = p => { const q = { ...p, moduller: p.moduller.map(m => ({ ...m })) }; birlikDuzelt(q); return q.moduller.every((m, i) => !m.birlik === !p.moduller[i].birlik) && new Set(q.moduller.map(m => m.birlik)).size === new Set(p.moduller.map(m => m.birlik)).size; };

// Bir dilimin kenar çizgileri. yan: tek yan panel bilgisi
function olcek(p, D, yan) {
  const l = p.moduller, yanlar = (i, y) => D.filter(c => y < 0 ? c.j === i : c.i === i);
  const kapaliX = (i, y) => { const c = yanlar(i, y)[0], m = l[i]; if (!c) return y < 0 ? m.x + (yan[i].sol === undefined ? T : 0) : m.x + m.g - (yan[i].sag === undefined ? T : 0); return y < 0 ? c.sagda ? c.B + T : c.B : c.sagda ? c.B : c.B - T; };
  const acikMi = (i, y, v) => yanlar(i, y).some(c => c.acik.some(a => kesis(a, v) > 1)); // bu yükseklikte panelsiz yer var mı
  const ekMi = (i, y, v) => yanlar(i, y).some(c => c.dik.length && !c.tam && !c.altOrtak && v[0] < c.lo + T - 0.5 && v[1] > c.lo + T + 0.5); // kolun paneliyle çekmece dikmesinin ek yeri; raf buraya oturmaz
  const cepheX = (i, y, v) => { const c = yanlar(i, y).find(c => kesis([c.lo + T, c.hi - T], v) > 1); if (!c) return kapaliX(i, y); if (c.yok) return c.B; return c.dik.some(a => kesis(a, v) > 1) ? kapaliX(i, y) : c.sagda ? c.B + T : c.B - T; }; // kapak ve bölme kenarı
  const uzan = (i, y, v) => { const c = yanlar(i, y).find(c => c.acik.some(a => a[0] <= v[0] + 0.5 && a[1] >= v[1] - 0.5)); return c ? uzan(y < 0 ? c.i : c.j, y, v) : { x: kapaliX(i, y), k: i }; }; // raf panelsiz yerde komşu dilimin paneline kadar uzar
  return { yanlar, kapaliX, acikMi, ekMi, cepheX, uzan };
}
// Gövdenin boydan boya rafları ve askı boruları; iki dilimde aynı hizadaki raf tek parçadır
function yatayLar(p, O) {
  const r = []; p.moduller.forEach((m, i) => m.birlik && bolmeler(p, m).forEach((b, n) => {
    const ekle = (tur, y0, y1) => { const v = [m.y + y0, m.y + y1], a = O.uzan(i, -1, v), z = O.uzan(i, 1, v), ayni = r.some(q => q.tur === tur && es(q.v[0], v[0]) && es(q.x0, a.x) && es(q.x1, z.x)); if (!ayni) r.push({ tur, i, v, x0: a.x, x1: z.x, kisman: O.acikMi(a.k, -1, v) || O.acikMi(z.k, 1, v) || O.ekMi(a.k, -1, v) || O.ekMi(z.k, 1, v) }); };
    if (!b.son) ekle('raf', b.y + b.h, b.y + b.h + T); if (m.aski && b.h > 900 && m.hucre[n] !== 2) ekle('aski', b.y + b.h - 82, b.y + b.h - 58);
  }));
  for (const q of r) q.arkada = p.moduller.some((m, i) => m.birlik === p.moduller[q.i].birlik && kesis([m.x, m.x + m.g], [q.x0, q.x1]) > T + 1 && bolmeler(p, m).some((b, n) => m.hucre[n] === 1 && kesis([m.y + b.y, m.y + b.y + b.h], q.v) > 1)); // komşu dilimin kapağı arkasından geçen raf içeri çekilir
  return r;
}
const zincir = (D, i, alan, y) => { const c = D.find(c => (y < 0 ? c.j : c.i) === i && c[alan] && !c.tam); return c ? zincir(D, y < 0 ? c.i : c.j, alan, y) : i; }; // üst ya da alt tablası birleşen dilimlerin ucu
// Çizim ve denetim için bütün gövdelerin özeti
export function birlesikOzet(p) {
  const D = degmeler(p), yan = ortakYan(p), O = olcek(p, D, yan), yatay = yatayLar(p, O), l = p.moduller;
  const tabla = l.flatMap((m, i) => m.birlik ? ['ustOrtak', 'altOrtak'].flatMap(a => { if (zincir(D, i, a, -1) !== i) return []; const s = zincir(D, i, a, 1); return [{ alan: a, i, son: s, x0: O.kapaliX(i, -1), x1: O.kapaliX(s, 1), y: a === 'ustOrtak' ? ust(m) - T : m.y + ayakPay(p, m) }]; }) : []);
  return { D, O, yatay, tabla };
}
// Kapağın menteşesi: { n: kanat, sol, sag } hangi yanda boydan panel var
export function kapakYeri(p, O, i, b) { const v = [p.moduller[i].y + b.y + 2, p.moduller[i].y + b.y + b.h - 2], w = O.cepheX(i, 1, v) - O.cepheX(i, -1, v); return { w, n: w > 620 ? 2 : 1, sol: !O.acikMi(i, -1, v), sag: !O.acikMi(i, 1, v) }; }
const kapakOlur = (p, m, q) => (m.acilim || p.acilim || 'mentese') !== 'mentese' || q.n === 2 ? q.sol && q.sag : q.sol || q.sag;

export function kapakKonur(p, i, r) { const m = p.moduller[i]; return !m.birlik || kapakOlur(p, m, kapakYeri(p, birlesikOzet(p).O, i, bolmeler(p, m)[r])); }

// Bir dilimin parçaları, modülün kendi merkezine göre (serbestDolap yerine koyar)
export function dilimKur(p, i, ozet, solda) {
  const { D, O, yatay, tabla } = ozet, l = p.moduller, m = l[i], { g, d } = m, ox = m.x + g / 2, oy = m.y, ay = ayakPay(p, m), a0 = oy + ay, a1 = ust(m), s = [], gruplar = {}, hucreler = [], yatik = (ad, q, y, h, dd, z, o) => s.push(kutu(ad, q.x1 - q.x0, h, dd, (q.x0 + q.x1) / 2 - ox, y + h / 2 - oy, z, o));
  for (const y of [-1, 1]) {
    const c = O.yanlar(i, y), x = y < 0 ? O.kapaliX(i, -1) - T / 2 : O.kapaliX(i, 1) + T / 2, dik = (v, dd, z, ad = 'Yan panel') => s.push(kutu(ad, T, v[1] - v[0], dd, x - ox, (v[0] + v[1]) / 2 - oy, z));
    if (!c.length) { if (y < 0 ? O.kapaliX(i, -1) > m.x + 1 : O.kapaliX(i, 1) < m.x + g - 1) dik([a0, a1], d, 0); continue; }
    if (c[0].sahip !== i) continue; let b = a0; // panel sahibin açıkta kalan boyunda
    for (const q of [...c].sort((v, w) => v.lo - w.lo)) { if (q.tam) continue; if (!q.altOrtak) dik([b, q.lo + T], d, 0); b = q.ustOrtak ? a1 : q.hi - T; for (const v of q.dik) dik(v, d - 10, 5, 'Ara dikme'); }
    if (a1 - b > 1) dik([b, a1], d, 0);
  }
  for (const q of tabla) if (q.i === i) yatik(q.alan === 'ustOrtak' ? 'Üst tabla' : 'Alt tabla', q, q.y, T, d, 0, { damar: 'x' });
  const arka = y => { const c = O.yanlar(i, y)[0]; return !c || c.tam ? O.kapaliX(i, y) : c.yok ? c.B : c.sagda ? c.B + T : c.B - T; }; if (!m.arkaliksiz) yatik('Arkalık', { x0: arka(-1), x1: arka(1) }, a0 + T, a1 - a0 - 2 * T, 8, -d / 2 + 6, { m: 'arka' });
  for (const q of yatay) if (q.i === i) q.tur === 'raf' ? m.camRaf && !m.hucre.some(Boolean) ? yatik('Cam raf', q, q.v[0] + (T - CAM_RAF) / 2, CAM_RAF, d - (q.arkada ? 60 : 30), q.arkada ? -20 : -5, { m: 'camRaf', damar: 'x' }) : yatik('Raf', q, q.v[0], T, d - (q.arkada ? 60 : 30), q.arkada ? -20 : -5, { damar: 'x' }) : yatik('Askı borusu', q, q.v[0], 24, 24, 0, { m: 'metal', damar: 'x' });
  bolmeler(p, m).forEach((b, r) => {
    const v = [oy + b.y + 2, oy + b.y + b.h - 2], x0 = O.cepheX(i, -1, v), x1 = O.cepheX(i, 1, v), x = (x0 + x1) / 2 - ox, w = x1 - x0, tur = m.hucre[r] || 0, q = kapakYeri(p, O, i, b); hucreler.push({ k: `${i}:${r}`, x, y: b.y + b.h / 2, w, h: b.h, tur, d });
    cephe(s, gruplar, { k: `${i}_${r}`, x, y: b.y, cw: w, h: b.h, tur, D: d, p: modulP(p, m), solda: q.sol && q.sag ? solda : q.sol }); // menteşe boydan panel olan yana gelir
  });
  if (!m.y) {
    if (p.ayak === 'baza') for (const z of [d / 2 - 40, -d / 2 + 30]) s.push(kutu('Baza', g - 4, 70, T, 0, 35, z, { damar: 'x' }));
    else { const mt = p.ayak === 'metal', k = mt ? 22 : 44; for (const a of [-1, 1]) for (const b of [-1, 1]) p.ayak === 'tekerlek' ? tekerKoy(s, a * (g / 2 - 45), b * (d / 2 - 50)) : s.push(kutu('Ayak', k, ay, k, a * (g / 2 - 45), ay / 2, b * (d / 2 - 50), { m: mt ? 'metal' : 'govde', masif: true })); }
  }
  return { s, gruplar, hucreler };
}
// Üretilebilirlik: { hata, bilgi }
export function birlesikDenet(p) {
  const hata = new Set(), bilgi = new Set(), l = p.moduller; if (!l.some(m => m.birlik)) return { hata: [], bilgi: [] }; const { O, yatay, tabla } = birlesikOzet(p);
  l.forEach((m, i) => m.birlik && bolmeler(p, m).forEach((b, r) => { if (m.hucre[r] === 1) { const q = kapakYeri(p, O, i, b); if (!kapakOlur(p, m, q)) hata.add(`${i + 1}. kısımdaki kapağın menteşesine yan panel gerekir${q.n === 2 ? ' (bu genişlikte iki kanat, iki yanda da panel ister)' : ''}. Kapağı kaldırın, yana açılan yapın ya da paneli geri koyun.`); } }));
  yatay.forEach((a, i) => { if (a.kisman) hata.add('Birleşik gövdede bir raf, yanındaki panelin bittiği yere yarım denk geliyor. Rafı kaydırın ya da aynı hizaya getirin.'); yatay.forEach((b, j) => { if (j > i && l[a.i].birlik === l[b.i].birlik && kesis([a.x0, a.x1], [b.x0, b.x1]) > 1 && !es(a.v[0], b.v[0]) && (a.tur === b.tur ? Math.abs(a.v[0] - b.v[0]) < T + SINIR.bolme - 1 : kesis(a.v, b.v) > 0)) hata.add('Birleşik gövdede yan yana rafların yüksekliği birbirine çok yakın. Aynı hizaya getirin ya da birini silin.'); }); });
  for (const q of [...tabla, ...yatay.filter(q => q.tur === 'raf')]) { const w = q.x1 - q.x0, yerde = q.alan === 'altOrtak' && !l[q.i].y, { boy } = MALZEME[l[q.i].malzeme || p.malzeme].plaka; if (w > boy) hata.add(`Tek parça ${q.alan ? 'tabla' : 'raf'} ${cm(w)} cm oluyor, levha en çok ${cm(boy)} cm. Bir paneli geri koyun.`); else if (w > ACIKLIK && !yerde) bilgi.add(`Panel kalkınca ${cm(w)} cm’lik desteksiz açıklık kaldı; ${cm(ACIKLIK)} cm’den genişi ağır yükte sarkabilir. Sağlam olması için bir paneli geri koyabilirsiniz.`); }
  return { hata: [...hata], bilgi: [...bilgi] };
}

// --- İşlemler ---
// Menteşesi panelsiz kalan kapakları ve dar yerdeki çekmeceleri açık yapar. Dönen: müşteriye söylenecekler
function onUydur(p, ids) {
  const n = []; for (let t = 0; t < 3; t++) { const { O } = birlesikOzet(p); let d = false; for (const i of ids) { const m = p.moduller[i]; bolmeler(p, m).forEach((b, r) => {
    if (m.hucre[r] === 1 && !kapakOlur(p, m, kapakYeri(p, O, i, b))) { m.hucre[r] = 0; d = true; n.push(`${cm(m.g)} cm’lik kısmın kapağı kaldırıldı, menteşesine panel kalmıyor.`); }
    if (m.hucre[r] === 2 && m.g < SINIR.mg[0]) { m.hucre[r] = 0; d = true; n.push(`${cm(m.g)} cm’lik kısım çekmeceye dar geldi, açık yapıldı.`); } }); } if (!d) break; } return [...new Set(n)];
}
// Yalnız i. kısmın içini doldurur, gövdenin öbür kısımları aynı kalır. Dönen: olmuyorsa nedeni ('' ise p değişti)
export function kisimDoldur(p, i, tur) {
  const m = structuredClone(p.moduller[i]), neden = icDoldur(p, m, tur); if (neden) return neden;
  const q = { ...p, moduller: p.moduller.map((n, k) => k === i ? m : n) }, once = birlesikDenet(p).hata; if (m.hucre.some((t, r) => t === 1 && !kapakKonur(q, i, r))) return 'Bu kısma kapak konmaz, menteşesi için yanında boydan panel yok. Çekmeceli ya da açık yapabilir, paneli geri koyabilirsiniz.';
  const yeni = birlesikDenet(q).hata.find(h => !once.includes(h)); if (yeni) return yeni; p.moduller[i] = m; return '';
}
// İç düzeni değişen kısım için ekranda söylenecekler: çekmecenin paneli, arada panel olmadığı için yandaki kısımdan da geçen raf
export function kisimNotu(p, i) {
  const m = p.moduller[i]; if (!m.birlik) return ''; const uzun = m.raf.length && birlesikOzet(p).yatay.some(q => q.tur === 'raf' && q.x1 - q.x0 > m.g + T && q.x0 < m.x + m.g && q.x1 > m.x && p.moduller[q.i].birlik === m.birlik && m.raf.some((_, r) => Math.abs(m.y + bolmeler(p, m)[r].y + bolmeler(p, m)[r].h - q.v[0]) < 1));
  return [m.hucre.includes(2) ? cekmeceNotu(p, m.birlik) : '', uzun ? 'Arada panel olmadığı için raf yandaki kısmın içinden de geçip karşı panele oturur.' : ''].filter(Boolean).join(' ');
}
export const cekmeceNotu = (p, no) => { const c = degmeler(p).filter(c => p.moduller[c.i].birlik === no && c.dik.length); return c.length ? 'Çekmeceler kendi kısmında kalır; rayları için yanına, tabana kadar dikey panel konur. Panelsiz isterseniz o kısmı seçip iç düzeninden Boş ya da Dolap’a dokunun.' : ''; };
// Modülün altındaki boş aralığı aşağı uzatır: gövde tek parça kalır, kol yerden tepeye kesintisizdir. bos: altBosluk aralığı
export function kolUzat(p, i, bos, y) {
  const m = p.moduller[i], Y = Math.round(Math.max(bos.alt, y)), x = Math.round(bos.x), g = Math.round(bos.x + bos.g) - x, hayalet = { x, y: Y, g, h: m.y - Y, h2: m.y - Y }, red = neden => ({ hayalet, kotu: true, neden }); if (egik(m)) return red('Üstü eğimli modül aşağı kol uzatmaz. Önce üstünü düz yapın.');
  if (g < SINIR.mg[0]) return red(`Boşta kalan kısım ${cm(g)} cm. Aşağı uzaması için en az ${cm(SINIR.mg[0])} cm olmalı; üstteki modülü biraz kaydırın.`);
  const sol = x - m.x, sag = m.x + m.g - x - g; for (const w of [sol, sag]) if (w > 1 && w < DILIM) return red(`Komşunun üstünde kalan kısım ${cm(w)} cm, en az ${cm(DILIM)} cm olmalı. Üstteki modülü biraz kaydırın.`);
  const ayak = ayakPay(p, { y: Y }), az = ayak + 50; if (m.y - Y < az) return red(m.y - bos.alt < ayakPay(p, { y: bos.alt }) + 50 ? `Altında yalnız ${cm(m.y - bos.alt)} cm boşluk var.` : `En az ${cm(az)} cm aşağı çekin.`);
  const no = m.birlik || yeniNo(p.moduller), kalan = [[m.x, sol], [x + g, sag]].filter(q => q[1] > 1).sort((a, b) => b[1] - a[1]).map(([a, w]) => ({ ...structuredClone(m), x: a, g: w, birlik: no })); kalan.slice(1).forEach(n => delete n.kablo); // delikler tek parçada kalır
  if (p.moduller.length + kalan.length > 14) return red('Bu kadar parçalı gövde yapılamaz, en fazla 14 modül olabilir.');
  const kol = { ...structuredClone(m), x, y: Y, g, h: m.y + m.h - Y, h2: m.y + m.h - Y, raf: [], hucre: [m.hucre.every(t => t === 1) ? 1 : 0], birlik: no }; delete kol.aski; delete kol.kablo;
  const q = { ...p, moduller: [...p.moduller.map((n, k) => k === i ? kalan[0] : n), ...kalan.slice(1), kol] }, sec = q.moduller.length - 1, n = yerNeden(p, q.moduller); if (n) return red(n); if (!bagli(q)) return red('Bu kısım gövdeye bağlı kalmıyor.');
  const notlar = onUydur(q, govdeL(q.moduller, sec)); return { moduller: q.moduller, sec, not: [`${cm(g)} cm’lik kol ${Y ? 'aşağı' : 'yere kadar'} indi; gövde tek parça, arada taban yok.`, cekmeceNotu(q, no), ...notlar].filter(Boolean).join(' ') };
}
// Kol, üstündeki kısmın tabanına kadar geri çekilince gövde yeniden dikdörtgen olur. Olmuyorsa null
export function kolKapat(p, i) {
  const l = p.moduller, m = l[i], k = degmeler(p).filter(c => c.sahip === i || c.yok || c.tam).map(c => c.i === i ? c.j : c.i).filter(j => l[j].y > m.y && es(ust(l[j]), ust(m))); if (!k.length || new Set(k.map(j => l[j].y)).size > 1) return null;
  const a = k.reduce((x, j) => l[j].g > l[x].g ? j : x, k[0]), hep = [i, ...k], x0 = Math.min(...hep.map(j => l[j].x)), g = Math.max(...hep.map(j => l[j].x + l[j].g)) - x0; if (g > SINIR.mg[1]) return null;
  const q = { ...p, moduller: l.map((n, j) => j === a ? { ...structuredClone(n), x: x0, g } : structuredClone(n)) }, sil = hep.filter(j => j !== a).sort((b, c) => c - b); for (const j of sil) q.moduller.splice(j, 1); birlikDuzelt(q);
  return yerNeden(p, q.moduller) || q.moduller.some(n => n.g < enazG(n)) ? null : { moduller: q.moduller, sil, sec: a - sil.filter(j => j < a).length };
}
// İki dilim arasındaki sınırı kaydırır (kolun genişliği). Dönen: neden ya da ''
export function araKaydir(p, i, yon, x) {
  const l = p.moduller, c = degmeler(p).filter(c => yon < 0 ? c.j === i : c.i === i); if (!c.length) return null; const B = c[0].B, oynar = new Set(c.flatMap(q => [q.i, q.j])); for (let n = -1; n !== oynar.size;) { n = oynar.size; for (const q of degmeler(p)) if (es(q.B, B) && (oynar.has(q.i) || oynar.has(q.j))) oynar.add(q.i).add(q.j); }
  const sol = [...oynar].filter(j => es(l[j].x + l[j].g, B)), sag = [...oynar].filter(j => es(l[j].x, B)), a = Math.max(...sol.map(j => Math.max(l[j].x + DILIM, 0 + l[j].x + DILIM)), ...sag.map(j => l[j].x + l[j].g - SINIR.mg[1])), z = Math.min(...sag.map(j => l[j].x + l[j].g - DILIM), ...sol.map(j => l[j].x + SINIR.mg[1])), X = Math.round(Math.min(z, Math.max(a, x)));
  const y = l.map((m, j) => sol.includes(j) ? { ...m, g: X - m.x } : sag.includes(j) ? { ...m, x: X, g: m.x + m.g - X } : m), n = yerNeden(p, y); if (n) return 'Kol bu yöne genişleyemiyor, yanındaki modüle çarpıyor.'; p.moduller = y; return Math.abs(X - x) > 15 ? `Gövdenin her kısmı ${cm(DILIM)} ile ${cm(SINIR.mg[1])} cm arasında olabilir.` : '';
}
// Üst üste duran iki modülü dikey dilimlere çevirir; aradaki tabla ve taban kalkar. Dönen: dilimler ya da neden
function dikeyDilim(p, u, w) {
  const alinan = new Set(); // bölünen modülün delikleri tek dilimde kalır
  const xs = [...new Set([u.x, u.x + u.g, w.x, w.x + w.g].map(Math.round))].sort((a, b) => a - b), r = []; if (xs.some((x, i) => i && x - xs[i - 1] < DILIM)) return `Modüllerin kenarları arasında ${cm(DILIM)} cm’den dar parça kalıyor. Kenarlarını aynı hizaya getirin.`;
  for (let i = 1; i < xs.length; i++) {
    const x = xs[i - 1], g = xs[i] - x, ic = m => m.x < x + g - 1 && m.x + m.g > x + 1; if (!ic(u) && !ic(w)) return 'Modüller üst üste değmiyor.';
    if (!ic(u) || !ic(w)) { const k = ic(u) ? u : w, n = { ...structuredClone(k), x, g }; if (alinan.has(k)) delete n.kablo; alinan.add(k); r.push(n); continue; }
    const m = { ...structuredClone(w), x, g, h: ust(u) - w.y, h2: ust(u) - w.y }, t0 = ayakPay(p, m) + T, IH = m.h - t0 - T, bw = bolmeler(p, w), bu = bolmeler(p, u), raf = [...bw.slice(0, -1).map(b => b.y + b.h + T / 2), ...bu.slice(0, -1).map(b => u.y - w.y + b.y + b.h + T / 2)];
    m.raf = raf.map(v => (v - t0) / IH); const a = w.hucre.at(-1) || 0, c = u.hucre[0] || 0, orta = a === c && (a !== 2 || bw.at(-1).h + bu[0].h < 860) ? a : 0; m.hucre = [...w.hucre.slice(0, -1), orta, ...u.hucre.slice(1)]; if (u.aski) m.aski = true;
    const delik = [w, u].flatMap(k => alinan.has(k) ? [] : (alinan.add(k), (k.kablo || []).map(q => ({ ...q, ...(q.s === 'arka' && { v: (k.y - w.y + q.v * (ust(k) - k.y)) / m.h }), ...(q.s === 'raf' && k === u && { r: q.r + w.raf.length + 1 }) })))); if (delik.length) m.kablo = delik; else delete m.kablo; r.push(m);
  }
  return r;
}
// Seçilen modüller arasındaki panelleri kaldırır. Dönen: neden metni ya da { moduller, sec, sil, not }
export function panelKaldir(p, ids) {
  let l = p.moduller.map((m, k) => ({ ...structuredClone(m), eski: k })), S = l.filter((_, k) => ids.includes(k)); if (S.length < 2) return 'Aralarındaki paneli kaldırmak için birbirine değen iki modül seçin.';
  if (S.some(egik)) return 'Üstü eğimli modülün paneli kaldırılamaz, üst tablası panele oturur.'; if (new Set(S.map(m => m.d)).size > 1) return 'Modüllerin derinliği aynı olmalı. Önce derinliklerini eşitleyin.'; if (new Set(S.map(m => m.malzeme || p.malzeme)).size > 1) return 'Modüllerin gövde rengi aynı olmalı.';
  const no = yeniNo(l); const eski = new Set(S.map(m => m.birlik).filter(Boolean)); for (const m of l) if (S.includes(m) || eski.has(m.birlik)) m.birlik = no; S = l.filter(m => m.birlik === no); const sil = new Set();
  for (let t = 0; t < 14; t++) { let c = null; for (const u of S) for (const w of S) if (u !== w && Math.abs(ust(w) - u.y) < 1.5 && kesis([u.x, u.x + u.g], [w.x, w.x + w.g]) > 1) c = [u, w]; if (!c) break; const r = dikeyDilim(p, ...c); if (typeof r === 'string') return r; for (const m of c) if (m.eski !== undefined) sil.add(m.eski); r.forEach(m => { delete m.eski; }); S = [...S.filter(m => !c.includes(m)), ...r]; l = [...l.filter(m => !c.includes(m)), ...r]; }
  if (l.length > 14) return 'Bu kadar parçalı gövde yapılamaz, en fazla 14 modül olabilir.'; const q = { ...p, moduller: l }; if (S.length > 1 && !bagli(q)) return 'Seçtiğiniz modüller birleşmiyor: yan yana değmeli ve biri öbürünün boyunu bütünüyle karşılamalı.';
  const ilk = l.indexOf(S.reduce((a, m) => ust(m) - m.y > ust(a) - a.y ? m : a)); l.forEach(m => delete m.eski); birlikDuzelt(q); const n = yerNeden(p, l); if (n) return n; const notlar = onUydur(q, govdeL(l, ilk)), h = birlesikDenet(q).hata[0]; if (h) return h; if (l.some(m => Math.min(m.h, m.h2) < enazBoy(p, m) || bolmeler(p, m).some(b => b.h < SINIR.bolme - 1))) return 'Panel kalkınca raflar birbirine çok yaklaşıyor. Önce rafları kaydırın.';
  const ct = degmeler(q).filter(c => l[c.i].birlik === l[ilk].birlik), hepTam = ct.length && ct.every(c => c.tam); return { moduller: l, sec: ilk, sil: [...sil].sort((a, b) => b - a), not: [hepTam ? 'Gövde birleşti ama çekmece rayları için aradaki dikey panel duruyor; bir yanı açık ya da kapaklı yapınca kalkar.' : 'Aradaki panel kaldırıldı, gövde tek parça oldu.', hepTam ? '' : cekmeceNotu(q, l[ilk].birlik), ...notlar].filter(Boolean).join(' ') };
}
// Gövdeyi yeniden ayrı modüllere böler
export function panelKoy(p, i) {
  const k = govdeL(p.moduller, i), dar = k.map(j => p.moduller[j].g).find(g => g < SINIR.mg[0]); if (dar) return `Gövdenin bir kısmı ${cm(dar)} cm. Ayrı modül olması için en az ${cm(SINIR.mg[0])} cm olmalı.`;
  return { moduller: p.moduller.map((m, j) => { if (!k.includes(j)) return m; const n = structuredClone(m); delete n.birlik; return n; }) };
}
