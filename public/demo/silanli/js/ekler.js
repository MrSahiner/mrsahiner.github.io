// Gövde ekleri: kablo geçiş deliği ve raf altı LED. Yeri kur(p)'nin parça listesinden bulunur; 3B, çizim, CNC, donanım ve fiyat aynı sonucu kullanır.
// Delik sahibinde saklanır (hazırda sütun, serbestte modül, masada tasarım): { s: 'arka' | 'ust' | 'raf' | 'tabla', r, u, v, cap }.
// u, v oran olarak saklanır ki mobilyanın ölçüsü değişince delik kaybolmasın. u: soldan. v: arkalıkta alttan, yatay yüzeyde arkadan.
// Yüzey koordinatı: arkalıkta (x, y), yatay yüzeyde (x, -z); CNC ve çizim de bunu kullanır.
import { kenarKisa, kenarYazi } from './tabla-kenar.js';
import { KABLO, LED, ISIK } from './ayar.js';
import { TABLA_NOT } from './teker.js';
import { kesonUyari, kesonYazi, kesonOlur } from './keson.js';
import { icinde } from './serbest-model.js';
import { kavisSatirlari } from './yan-kavis.js';
import { dolular, kapladigi } from './desen.js';
import { kolP, kollu, KOL2 } from './kose.js';

const T = 18, sik = (v, a, b) => Math.min(b, Math.max(a, v)), cm = v => (Math.round(v) / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
export const masaMi = p => p.tip === 'masa' || p.tip === 'smasa';
// [anahtar, saklayan nesne, adı]
export const sahipler = p => p.kosede ? [1, 2].flatMap(n => sahipler(kolP(p, n))) : p._kose ? p.kolon.map((k, c) => ['k' + (c + (p._kose.no === 2 ? KOL2 : 0)), k, `${p._kose.no}. kol, ${c + 1}. sütun`]) : masaMi(p) ? [['p', p, 'Masa']] : p.moduller ? p.moduller.map((m, i) => ['m' + i, m, `${i + 1}. modül`]) : p.kolon ? p.kolon.map((k, c) => ['k' + c, k, `${c + 1}. sütun`]) : [];

const boy = s => s.sekil ? [Math.max(...s.sekil.map(q => q[0])) - Math.min(...s.sekil.map(q => q[0])), s.b[1], s.b[2]] : s.b;
// Parçanın kapladığı kutu. Öne arkaya yatık parça (çapraz ayak) için üst ucun yeri hesaplanır
function zarf(s) {
  let [w, h, d] = boy(s), [x, y, z] = s.p;
  if (s.sekil && s.eksen === 'z') { const X = s.sekil.map(q => q[0]), Y = s.sekil.map(q => q[1]); x += (Math.max(...X) + Math.min(...X)) / 2; y += (Math.max(...Y) + Math.min(...Y)) / 2; h = Math.max(...Y) - Math.min(...Y); d = s.kal; }
  if (s.r?.[0] && !s.sekil) { const a = s.r[0], L = h; z += Math.sin(a) * L / 2; y += Math.cos(a) * L / 2 - 20; h = 40; d = d / Math.cos(a); }
  return { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2, z0: z - d / 2, z1: z + d / 2 };
}
const degiyor = (x, y, r, q) => Math.hypot(x - sik(x, q.x0, q.x1), y - sik(y, q.y0, q.y1)) < r - 0.5;
const govdeParca = s => !s.sus && !s.grup;

// Köşe dolapta ikinci kolun sütunları k50'den başlar: sıra kolun içindedir, kol anahtardan bulunur
const sira = key => +key.slice(1) % KOL2, kolu = (p, k, key) => p.kosede ? kollu(p, k)[+key.slice(1) >= KOL2 ? 1 : 0] : [p, k];
// Sahibin iç hacmi
function bolge(p, k, key) {
  const i = sira(key), l = k.hucreler.filter(h => key[0] === 'm' ? h.k.startsWith(i + ':') : h.c === i); if (!l.length) return null;
  return { x0: Math.min(...l.map(h => h.x - h.w / 2)), x1: Math.max(...l.map(h => h.x + h.w / 2)), y0: Math.min(...l.map(h => h.y - h.h / 2)), y1: Math.max(...l.map(h => h.y + h.h / 2)), d: l[0].d, z: l[0].z || 0, hucre: l };
}
const raflar = (k, b) => k.parcalar.filter(s => /^(Raf|Cam raf)$/.test(s.ad) && !s.r && s.p[0] > b.x0 - 1 && s.p[0] < b.x1 + 1 && s.p[1] > b.y0 && s.p[1] < b.y1).sort((a, c) => a.p[1] - c.p[1]);
const egimli = (p, key) => key[0] === 'm' && Math.abs(p.moduller[+key.slice(1)].h - p.moduller[+key.slice(1)].h2) > 5;

// Delik açılabilecek yüzeyler: [değer, ad]
export function yuzeyler(p, k, key) {
  if (key === 'p') return [['tabla', 'Tabla']];
  [p, k] = kolu(p, k, key);
  const b = bolge(p, k, key); if (!b) return [];
  if (key[0] === 'k' && p.kolon[sira(key)].diz) return [['ust', 'Tabla']];
  return [['arka', 'Arkalık'], ...(egimli(p, key) ? [] : [['ust', 'Üst tabla']]), ...raflar(k, b).map((_, r) => ['raf:' + r, `Alttan ${r + 1}. raf`])];
}

// Saklanan deliğin yüzeyi: { yuz: 'on' | 'ust', parca, alan: konum sınırı, panel: parçanın kenarları, n: yüzün konumu }
function yuzey(p, k, key, q) {
  if (q.s === 'tabla') {
    const s = k.parcalar.find(s => s.ad === 'Tabla'), w = s.b[0], d = s.b[2], alan = { x0: -w / 2, x1: w / 2, y0: -d / 2, y1: d / 2 };
    return { yuz: 'ust', parca: s, alan, panel: alan, n: s.p[1] + s.b[1] / 2, yol: s.sekil };
  }
  const b = bolge(p, k, key); if (!b) return null;
  const kyol = s => s?.kavisli && { yol: s.sekil ? s.sekil.map(([a, b]) => [a + s.p[0], b - s.p[2]]) : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [s.p[0] + i * s.b[0] / 2, j * s.b[2] / 2 - s.p[2]]) }; // kavis yüzünden kısalan parçada delik parçanın dışına düşmesin
  const panel = s => { const z = zarf(s); return { x0: z.x0, x1: z.x1, y0: -z.z1, y1: -z.z0 }; };
  if (q.s === 'arka') {
    const n = b.z - b.d / 2 + 10, alan = { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1 };
    return { yuz: 'on', alan, n, panel: alan, bul: (x, y) => k.parcalar.filter(s => s.ad === 'Arkalık' && Math.abs(s.p[2] + 4 - n) < 3).filter(s => { const z = zarf(s); return x >= z.x0 - 0.5 && x <= z.x1 + 0.5 && y >= z.y0 - 0.5 && y <= z.y1 + 0.5; }) };
  }
  if (q.s === 'ust') {
    const alan = { x0: b.x0, x1: b.x1, y0: -(b.z + b.d / 2), y1: -(b.z - b.d / 2) }, l = k.parcalar.filter(s => /^(Üst|Alt) tabla$/.test(s.ad) && Math.abs(s.p[1] - s.b[1] / 2 - b.y1) < 3);
    const s = x => l.find(s => x >= zarf(s).x0 - 0.5 && x <= zarf(s).x1 + 0.5); // modülün üstünde tabla yoksa (eğimli üst) komşunun tablası delinmez
    return { yuz: 'ust', alan, n: b.y1 + T, sec: x => { const t = s(x); return t && { parca: t, panel: panel(t), n: t.p[1] + t.b[1] / 2, ...kyol(t) }; } };
  }
  const s = raflar(k, b)[q.r];
  if (!s) return { yuz: 'ust', alan: { x0: b.x0, x1: b.x1, y0: -(b.z + b.d / 2), y1: -(b.z - b.d / 2) }, n: (b.y0 + b.y1) / 2, yok: 'Bu raf artık yok' };
  const alan = panel(s); return { yuz: 'ust', alan, panel: alan, parca: s, n: s.p[1] + s.b[1] / 2, ...kyol(s) };
}

const ENGEL = [[/Raf|raf/, 'rafa'], [/dikme|Yan panel/i, 'dikmeye'], [/ayak|Profil|Tambur|Çubuk/i, 'ayağa'], [/Kayıt|kayıt|kiriş|Kuşak/, 'kayda'], [/Arkalık/, 'arkalığa'], [/tabla/i, 'tablaya']];
const uzaklik = (x, y, yol) => Math.min(...yol.map((a, i) => { const c = yol[(i + 1) % yol.length], dx = c[0] - a[0], dy = c[1] - a[1], t = sik(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }));

function delik(p, k, key, sahip, sAd, q, i) {
  let y = yuzey(p, k, key, q); if (!y) return null;
  const r = q.cap / 2, a = y.alan, w = a.x1 - a.x0, h = a.y1 - a.y0, x = sik(a.x0 + q.u * w, a.x0 + r, Math.max(a.x0 + r, a.x1 - r)), Y = sik(y.yuz === 'on' ? a.y0 + q.v * h : a.y1 - q.v * h, a.y0 + r, Math.max(a.y0 + r, a.y1 - r));
  if (y.sec) y = { ...y, ...y.sec(x) };
  const ad = q.s === 'tabla' ? 'Masa tablası' : `${sAd}, ${q.s === 'arka' ? 'arkalık' : q.s === 'ust' ? 'üst tabla' : `alttan ${q.r + 1}. raf`}`;
  const d = { key: `${key}.${i}`, sahip: key, i, s: q.s, r: q.r, cap: q.cap, ad, yuz: y.yuz, x, y: Y, n: y.n, alan: a, parca: y.parca, neden: [], uretim: false };
  const dur = t => (d.neden.push(t), d);
  if (y.yok) return dur(`${y.yok}: delik üretime geçmez, tasarımda saklanır.`);
  if (q.s === 'arka') {
    const l = sahip.arkaliksiz ? [] : y.bul(x, Y);
    if (!l.length) return dur('Arkalık yok: delik üretime geçmez, tasarımda saklanır.');
    d.parca = l[0]; y.panel = (z => ({ x0: z.x0, x1: z.x1, y0: z.y0, y1: z.y1 }))(zarf(l[0]));
  }
  if (!d.parca) return dur('Bu yüzeyde delinecek parça yok: delik üretime geçmez.');
  if (d.parca.ad === 'Cam raf') return dur('Cam rafa delik açılmaz: camcıdan ölçüyle gelir, kırılabilir. Delik üretime geçmez.');
  if (y.yol && !icinde(y.yol, x, Y)) return dur(d.parca.kavisli ? 'Delik kavisin dışında kalıyor: üretime geçmez. Deliği geriye alın.' : 'Delik tablanın dışında kalıyor: üretime geçmez.');
  d.uretim = true; d.panel = y.panel;
  const P = y.panel, kenar = (y.yol ? uzaklik(x, Y, y.yol) : Math.min(x - P.x0, P.x1 - x, Y - P.y0, P.y1 - Y)) - r;
  if (kenar < -0.5) { d.uretim = false; return dur('Delik panelin kenarından taşıyor: üretime geçmez. Deliği içeri alın.'); }
  if (kenar < KABLO.kenar - 0.5) d.neden.push(`Panel kenarına ${cm(Math.max(0, kenar))} cm kalıyor; en az ${cm(KABLO.kenar)} cm önerilir.`);
  const engel = new Set(), hz = zarf(d.parca);
  for (const s of k.parcalar) {
    if (s === d.parca || !govdeParca(s)) continue; const z = zarf(s);
    if (y.yuz === 'on') { if (s.ad === 'Arkalık') { if (Math.abs(s.p[2] - d.parca.p[2]) < 1 && degiyor(x, Y, r, z)) engel.add('arkalığın ek yerine'); continue; } if (!(z.z0 <= y.n + 1 && z.z1 > y.n - 1)) continue; }
    else if (!(z.y1 >= hz.y1 - (y.parca?.kal || d.parca.kal || d.parca.b[1]) - 1.5 && z.y0 < hz.y0 - 0.5)) continue;
    if (degiyor(x, Y, r, y.yuz === 'on' ? z : { x0: z.x0, x1: z.x1, y0: -z.z1, y1: -z.z0 })) engel.add(ENGEL.find(e => e[0].test(s.ad))?.[1] || 'başka bir parçaya');
  }
  if (y.yuz === 'ust' && k.yuz.some(f => f.yuzey === 'ust' && Math.abs(f.n - y.n) < 3) && dolular(p).some(it => { if (it.yuzey !== 'ust') return false; const b = kapladigi(p, it); return degiyor(x, Y, r, b); })) engel.add('oyma desene');
  if (engel.size) d.neden.push(`Delik ${[...engel].join(' ve ')} denk geliyor.`);
  return d;
}

// Aynı parçadaki delikler birbirine karşı denetlenir: üst üste binen üretime geçmez, arada az malzeme kalan uyarılır
function delikArasi(l) {
  const uret = l.filter(d => d.uretim), dus = new Set(), dar = new Set();
  uret.forEach((a, i) => uret.slice(i + 1).forEach(b => { if (a.parca !== b.parca) return; const v = Math.hypot(a.x - b.x, a.y - b.y) - (a.cap + b.cap) / 2; if (v < 0) dus.add(a).add(b); else if (v < KABLO.ara - 0.05) dar.add([a, b, v]); }));
  for (const d of dus) { d.uretim = false; d.neden.push('Delik başka bir delikle üst üste biniyor: ikisi de üretime geçmez. Birini kaydırın ya da silin.'); }
  for (const [a, b, v] of dar) if (!dus.has(a) && !dus.has(b)) for (const d of [a, b]) d.neden.push(`Yanındaki deliğe ${cm(v)} cm kalıyor; arada en az ${cm(KABLO.ara)} cm önerilir.`);
  return l;
}

// Raf altı LED: sahibin içindeki her ahşap yatay yüzeyin altına. Cam rafa takılmaz, altı çekmece olan yüzeye konmaz.
// boy: profilin boyu (bölme iç eni eksi pay)
function ledYerleri(p, k, key) {
  const b = bolge(p, k, key); if (!b) return []; const cx = (b.x0 + b.x1) / 2;
  return k.parcalar.filter(s => /^(Raf|Üst tabla|Alt tabla)$/.test(s.ad) && !s.r && !s.grup).flatMap(s => {
    const z = zarf(s), alt = z.y0; if (z.x0 > cx || z.x1 < cx || alt <= b.y0 + 1 || alt > b.y1 + 1) return [];
    const h = b.hucre.find(h => alt - 1 > h.y - h.h / 2 && alt - 1 <= h.y + h.h / 2); if (!h || h.tur === 2) return [];
    const L = Math.round(Math.min(h.w, z.x1 - z.x0) - LED.pay); return L > 0 ? [{ sahip: key, x: h.x, y: alt - 5, z: (s.dar ? z.z0 + s.dar : z.z1) - 35, boy: L }] : [];
  });
}
export const ledVar = p => sahipler(p).some(q => q[1].led);
// Toplam profil boyu (m, bir ondalığa yukarı yuvarlanır) ve trafo adedi
export const ledToplam = k => { const m = Math.ceil(k.led.reduce((t, q) => t + q.boy, 0) / 100) / 10; return { metre: m, trafo: Math.ceil(m / LED.trafoMetre) }; };
const metre = m => m.toLocaleString('tr-TR', { maximumFractionDigits: 1 });

export function ekKur(p, k) {
  k.led = masaMi(p) ? [] : sahipler(p).flatMap(([key, o]) => o.led ? ledYerleri(p, k, key) : []);
  k.delikler = delikArasi(sahipler(p).flatMap(([key, o, ad]) => (o.kablo || []).map((q, i) => delik(p, k, key, o, ad, q, i)).filter(Boolean)));
  return k;
}

// --- Düzenleme. Değişmezse nedenini döndürür ---
const nesne = (p, key) => sahipler(p).find(q => q[0] === key)?.[1];
export const delikSayisi = p => sahipler(p).reduce((t, q) => t + (q[1].kablo?.length || 0), 0);
export function delikEkle(p, key, yer) {
  const o = nesne(p, key); if (!o) return 'Delik eklenecek yer bulunamadı.';
  if ((o.kablo?.length || 0) >= KABLO.enCok) return `Bir yüzey grubuna en çok ${KABLO.enCok} delik açılır.`;
  const [s, r] = yer.split(':'), l = (o.kablo ??= []), n = l.filter(q => q.s === s && q.r === (r === undefined ? undefined : +r)).length;
  l.push({ s, ...(r !== undefined && { r: +r }), u: Math.min(0.9, 0.5 + n * 0.15), v: s === 'arka' ? 0.3 : 0.3, cap: KABLO.cap });
  return '';
}
const bul = (p, d) => { const o = nesne(p, d.sahip); return o?.kablo?.[d.i] && [o, o.kablo[d.i]]; };
export function delikSil(p, d) { const q = bul(p, d); if (!q) return; q[0].kablo.splice(d.i, 1); if (!q[0].kablo.length) delete q[0].kablo; }
export function delikCap(p, d, cap) { const q = bul(p, d); if (q && KABLO.caplar.includes(cap)) q[1].cap = cap; }
// x, y: yüzey koordinatı (mm)
export function delikTasi(p, d, x, y) {
  const q = bul(p, d); if (!q) return; const a = d.alan, r = d.cap / 2, w = a.x1 - a.x0, h = a.y1 - a.y0, yuv = v => Math.round(v * 1e5) / 1e5;
  const X = sik(Math.round(x - a.x0), r, Math.max(r, w - r)), Y = sik(Math.round(d.yuz === 'on' ? y - a.y0 : a.y1 - y), r, Math.max(r, h - r));
  q[1].u = yuv(X / w); q[1].v = yuv(Y / h);
}
export const delikKenar = d => d.panel || d.alan; // ölçüler delinen panelin kenarından; üretilmeyende bölümün sınırından
export const delikKonum = d => ({ sol: d.x - delikKenar(d).x0, diger: d.yuz === 'on' ? d.y - delikKenar(d).y0 : delikKenar(d).y1 - d.y, digerAd: d.yuz === 'on' ? 'Alttan' : 'Arkadan' });
export const delikYazi = d => { const k = delikKonum(d); return `${d.ad}: Ø${d.cap}, soldan ${cm(k.sol)} cm, ${k.digerAd.toLocaleLowerCase('tr')} ${cm(k.diger)} cm`; };

// Müşteriye ve atölyeye söylenecekler
export function ekUyari(p, k) {
  if (p.kosede) return [...new Set(kollu(p, k).flatMap(q => ekUyari(...q)))];
  const l = [...kesonUyari(p, k), ...new Set((k.delikler || []).flatMap(d => d.neden.map(t => `Kablo deliği (${d.ad}): ${t}`)))];
  if (!ledVar(p)) return l; const ledli = sahipler(p).filter(q => q[1].led);
  if (!k.led.length) return [...l, 'LED takılacak açık ya da kapaklı bölme yok.'];
  if (ledli.some(([key]) => { const b = bolge(p, k, key); return b && raflar(k, b).some(s => s.ad === 'Cam raf'); })) l.push('Cam rafın altına LED profili takılmaz; ışık üstteki ahşap yüzeyden gelir.');
  if (ledli.some(([key, o]) => !o.arkaliksiz && !k.delikler.some(d => d.sahip === key && d.s === 'arka' && d.uretim))) l.push('LED kablosunun çıkışı için arkalığa bir kablo deliği ekleyebilirsiniz.');
  l.push('Elektrik bağlantısını yetkili elektrikçi yapar.'); // varsayım: atölye şebeke bağlantısı yapmaz
  return l;
}
// Seçilmiş tabla kalınlığı; seçilmemişse boş. Çizilen masada kalınlık ayrıca yazıldığı için burada geçmez
const tablaKalin = p => p.tip === 'masa' || p.tip === 'calisma' ? p.tabla : 0;
const tablaYazi = p => p.tip === 'smasa' ? p.kalinlik === 36 ? '36 mm, iki kat 18 mm levha yapıştırılabilir; kesim listesinde tek parça yazar' : '' : tablaKalin(p) ? TABLA_NOT[p.tabla] || `${p.tabla} mm` : '';
// Sipariş özetindeki kısa ifadeler
export function ekKisa(p, k) {
  const n = k.delikler.filter(d => d.uretim).length, a = sahipler(p).filter(q => q[1].arkaliksiz).length;
  const kh = k.parcalar.find(s => s.kenar)?.kenar;
  return [tablaKalin(p) && `${tablaKalin(p)} mm tabla`, p.keson && kesonOlur(p) && 'tekerlekli keson', p.ayak === 'tekerlek' && p.tip !== 'keson' && 'tekerlekli', kh && kenarKisa(kh), a && (a === sahipler(p).length ? 'arkalıksız' : `${a} bölüm arkalıksız`), n && `${n} kablo deliği`, k.led.length && `raf altı LED (${ISIK[p.isik || 'sicak'].toLocaleLowerCase('tr')})`].filter(Boolean);
}
// İş emri ve döküm satırları: [ad, değer]
export function ekSatirlari(p, k) {
  const a = sahipler(p).filter(q => q[1].arkaliksiz);
  const t = ledToplam(k), ll = sahipler(p).filter(q => q[1].led);
  const kh = k.parcalar.find(s => s.kenar)?.kenar;
  return [...(tablaYazi(p) ? [['Tabla levhası', tablaYazi(p)]] : []), ...(p.keson && kesonOlur(p) ? [['Tekerlekli keson', kesonYazi(p)]] : []), ...(kh ? [['Tabla kenarı', kenarYazi(kh)]] : []), ...(k.led.length ? [['Raf altı LED', `${ll.map(q => q[2]).join(', ')}; ${ISIK[p.isik || 'sicak'].toLocaleLowerCase('tr')}; ${metre(t.metre)} m profil, ${t.trafo} trafo`]] : []), ...(a.length ? [['Arkalık', a.length === sahipler(p).length ? 'Yok' : `Yok: ${a.map(q => q[2]).join(', ')}`]] : []),
    ...kavisSatirlari(k), ...k.delikler.map((d, i) => [`Kablo deliği ${i + 1}`, delikYazi(d) + (d.uretim ? '' : ' (üretime geçmiyor)')])];
}
