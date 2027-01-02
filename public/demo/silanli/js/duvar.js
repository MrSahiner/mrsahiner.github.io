// "Duvarım": müşterinin duvar ölçüsü, kapı, pencere, priz ve mobilyanın duvardaki yeri. Arayüzden bağımsızdır.
// Yalnız bilgi ve uyarı üretir; parça listesine, fiyata, kesime ve CNC'ye girmez. Ölçüler mm.
// p.duvar = { en, boy, supurgelik?: { h, d }, x, sol?, acik: [{ id, t, x, y, g, h, yon? }] }
//   x: mobilyanın sol kenarının duvarın solundan uzaklığı; açıklıkta x, y: sol alt köşe
//   sol: yalnız serbest dolapta, x yazılırken en soldaki modülün yeri. Sola modül eklenince öbür modüller duvarda yerinde kalır (bk. olculeriYaz)
//   yon (kapı): 'sol' | 'sag' odaya açılır ve menteşesi o yanda; 'dis' dışarı açılır ya da sürgülü; yoksa bilinmiyor
import { kur, cm } from './mobilya.js';
import { izdusum } from './cizim.js';
import { SINIR, denetle, olculeriYaz } from './serbest-model.js';
import { govdeL, enazG } from './birlesik.js';
import { sinirla } from './fark.js';
import { duvarGor } from './kose.js';

export const DUVAR_SINIR = { en: [500, 12000], boy: [1000, 6000], sh: [10, 400], sd: [1, 100], adet: 12, x: 20000 };
export const ACIKLIK = {
  kapi: { ad: 'Kapı', g: [500, 4000], h: [1500, 4000], ilk: { g: 900, h: 2100, y: 0 } },
  pencere: { ad: 'Pencere', g: [200, 8000], h: [200, 4000], ilk: { g: 1200, h: 1200, y: 900 } },
  priz: { ad: 'Priz', g: [40, 500], h: [40, 300], ilk: { g: 80, h: 80, y: 260 } }
};
export const KANAT = { sol: 'Odaya açılır, menteşe solda', sag: 'Odaya açılır, menteşe sağda', dis: 'Dışarı açılır veya sürgülü' };
const KAPAK_ACI = 1.75; // 3B'de menteşeli kapağın tam açılışı (sahne.js grupAc)
const sik = (v, a, b) => Math.min(Math.max(a, b), Math.max(a, v)), nesne = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, tam = Number.isFinite, r1 = v => Math.round(v * 10) / 10;

// Duvara dayanmayan masalarda duvar kullanılmaz
export const duvarli = p => p.tip !== 'masa' && p.tip !== 'smasa';
// Açıklığı duvarın içine alır
export function acikSigdir(a, D) { const S = ACIKLIK[a.t]; a.g = Math.round(sik(a.g, S.g[0], Math.min(S.g[1], D.en))); a.h = Math.round(sik(a.h, S.h[0], S.h[1])); a.h = Math.min(a.h, D.boy); a.x = Math.round(sik(a.x, 0, D.en - a.g)); a.y = a.t === 'kapi' ? 0 : Math.round(sik(a.y, 0, D.boy - a.h)); return a; }
// Saklanan duvar: ölçü ya da yer bozuksa bütünüyle, tek açıklık bozuksa yalnız o açıklık atılır
export function temizDuvar(ham) {
  const t = nesne(ham), S = DUVAR_SINIR; if (![t.en, t.boy, t.x].every(tam)) return undefined;
  const D = { en: Math.round(sik(t.en, ...S.en)), boy: Math.round(sik(t.boy, ...S.boy)) }, s = nesne(t.supurgelik), ids = new Set();
  if (tam(s.h) && tam(s.d)) D.supurgelik = { h: Math.round(sik(s.h, ...S.sh)), d: Math.round(sik(s.d, ...S.sd)) };
  D.x = r1(sik(t.x, -S.x, S.x)); if (tam(t.sol)) D.sol = sik(t.sol, -1e6, 1e6);
  D.acik = (Array.isArray(t.acik) ? t.acik : []).map(nesne).filter(a => typeof a.t === 'string' && Object.hasOwn(ACIKLIK, a.t) && Number.isInteger(a.id) && a.id >= 0 && a.id < 1000 && !ids.has(a.id) && [a.x, a.y, a.g, a.h].every(tam) && ids.add(a.id)).slice(0, S.adet)
    .map(a => acikSigdir({ id: a.id, t: a.t, x: a.x, y: a.y, g: a.g, h: a.h, ...(a.t === 'kapi' && typeof a.yon === 'string' && Object.hasOwn(KANAT, a.yon) && { yon: a.yon }) }, D));
  return D;
}
export const yeniDuvar = (p, en, boy) => temizDuvar({ en, boy, x: Math.max(0, (sik(en, ...DUVAR_SINIR.en) - p.g) / 2), acik: [] });
// Duvar odaya aittir: başka mobilyaya geçince taşınır. Yeni modüllerin yeri farklı olduğundan sol izi bırakılır
export const duvarKopya = p => { if (!p.duvar) return {}; const { sol, ...D } = structuredClone(p.duvar); return { duvar: D }; };
// Tür değişti: şimdiki duvar geçerlidir. Masada bu oturumda sessizce taşınır, saklanmaz; masadan dönüşte türün kendi duvarı da olabilir
export function duvarTasi(eski, yeni) { if (eski.duvar || duvarli(eski)) delete yeni.duvar; Object.assign(yeni, duvarKopya(eski)); return yeni.tip === 'sdolap' ? olculeriYaz(yeni) : yeni; }
export function acikEkle(D, t) {
  if (D.acik.length >= DUVAR_SINIR.adet) return `En fazla ${DUVAR_SINIR.adet} açıklık eklenebilir.`;
  const S = ACIKLIK[t].ilk, id = Math.max(-1, ...D.acik.map(a => a.id)) + 1, g = Math.min(S.g, D.en), bos = x => D.acik.every(a => x + g <= a.x || x >= a.x + a.g), l = [D.en - g - 100, 100, (D.en - g) / 2, ...D.acik.flatMap(a => [a.x + a.g + 100, a.x - g - 100])].filter(x => x >= 0 && x + g <= D.en);
  const a = acikSigdir({ id, t, ...S, x: l.find(bos) ?? l[0] ?? 0 }, D); D.acik.push(a); return a;
}

// --- Mobilyanın izdüşümleri ---
const bellek = new WeakMap();
// Her parçanın önden hattı (x mobilyanın ortasından, y yerden) ve derinlik aralığı (z arkadan öne)
export function izler(p, k = kur(p)) {
  if (bellek.has(k)) return bellek.get(k);
  const l = k.parcalar.filter(s => s.ad !== 'kulp').map(s => { const o = izdusum(s, 'on'), z = izdusum(s, 'ust').yol.map(q => -q[1] + p.d / 2), xs = o.yol.map(q => q[0]), ys = o.yol.map(q => q[1]); return { yol: o.yol, acik: o.acik, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), z0: Math.min(...z), z1: Math.max(...z) }; });
  bellek.set(k, l); return l;
}
const kesit = (yol, x) => { const ys = []; yol.forEach((a, i) => { const b = yol[(i + 1) % yol.length]; if (a[0] <= x !== b[0] <= x) ys.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); }); ys.sort((a, b) => a - b); const l = []; for (let i = 0; i + 1 < ys.length; i += 2) l.push([ys[i], ys[i + 1]]); return l; };
// Dikdörtgenin parçalarla kapanan oranı: dik dilimlerin ortasından ölçülür, üst üste binen parça bir kez sayılır
export function kapanan(iz, dx, { x, y, g, h }) {
  const l = iz.filter(s => !s.acik && s.x1 + dx > x && s.x0 + dx < x + g && s.y1 > y && s.y0 < y + h); if (!l.length) return 0;
  const xs = [...new Set([x, x + g, ...l.flatMap(s => s.yol.map(q => r1(q[0] + dx)))])].filter(v => v >= x && v <= x + g).sort((a, b) => a - b); let t = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    const w = xs[i + 1] - xs[i], o = (xs[i] + xs[i + 1]) / 2 - dx; let son = y, n = 0;
    for (const [a, b] of l.flatMap(s => o > s.x0 && o < s.x1 ? kesit(s.yol, o) : []).sort((q, w) => q[0] - w[0])) { const u = Math.max(a, son), v = Math.min(b, y + h); if (v > u) { n += v - u; son = v; } }
    t += n * w;
  }
  return t / (g * h);
}
// Odaya açılan kapı: 90 dereceyi geçince kanat menteşe yanındaki mobilyaya dayanır. Dönen: en çok kaç derece açılır
function kapiAcisi(iz, dx, a, ayrik) {
  let f = Math.PI / 2;
  for (const s of iz) { if (s.y0 >= a.h) continue; const b = a.yon === 'sol' ? a.x - (s.x1 + dx) : s.x0 + dx - (a.x + a.g), D = s.z1 + ayrik; if (b < -0.5 || b >= a.g || D <= 0) continue; f = Math.min(f, Math.max(Math.atan(Math.max(0, b) / D), Math.asin(Math.max(0, b) / a.g))); }
  return 90 + f * 180 / Math.PI;
}
// Kapı ardına kadar açıkken hangi kapak ve çekmeceler kanada çarpar
function carpanlar(p, k, dx, a, aci, ayrik) {
  const f = (aci - 90) * Math.PI / 180, L = a.g, n = { kapak: 0, cekmece: 0 };
  for (const q of Object.values(k.gruplar)) {
    if (!q.pan || q.ic || !['kapak', 'cekmece', 'kat', 'devrik'].includes(q.tip) || q.pan.y - q.pan.h / 2 >= a.h) continue;
    const u = x => a.yon === 'sol' ? a.x - (x + dx) : x + dx - a.x - a.g, F = (q.n ?? p.d / 2) + p.d / 2 + ayrik, w = q.pan.w, uc = [u(q.pan.x - w / 2), u(q.pan.x + w / 2)].sort((s, t) => s - t), kap = q.tip === 'kapak', hu = kap ? u(q.x) : 0;
    if (uc[1] <= 0) continue; let var1 = false;
    if (kap && Math.abs(hu - uc[0]) < 30) { const t = w * Math.sin((q.aci || KAPAK_ACI) - Math.PI / 2); if (t > hu && F + w * Math.max(0, hu) / t < L) var1 = true; } // menteşesi kapı yanında: 90 dereceyi aşan kapak kapı boşluğuna taşar
    for (let i = 0; i <= 24 && !var1 && f > 0.01; i++) {
      const x = uc[0] + (uc[1] - uc[0]) * i / 24; if (x <= 0 || x >= L * Math.sin(f)) continue;
      const z0 = x / Math.tan(f), z1 = Math.sqrt(L * L - x * x), git = q.tip === 'cekmece' ? q.git : kap ? Math.sqrt(Math.max(0, w * w - (x - hu) ** 2)) : q.tip === 'devrik' ? q.pan.h : w;
      if (F + git > z0 && F < z1) var1 = true;
    }
    if (var1) n[q.tip === 'cekmece' ? 'cekmece' : 'kapak']++;
  }
  return n;
}
// Yerde yatık kurulup ayağa kaldırılacak gövdeler: [boy, derinlik]. Asılı modül kaldırılmaz, yerine asılır
function govdeler(p) {
  if (!p.moduller) return [[p.y, p.d]]; const g = new Set(), l = [];
  p.moduller.forEach((m, i) => { if (g.has(i)) return; const t = govdeL(p.moduller, i); t.forEach(j => g.add(j)); const M = t.map(j => p.moduller[j]); if (M.some(m => m.y === 0)) l.push([Math.max(...M.map(m => m.y + Math.max(m.h, m.h2 ?? m.h))), Math.max(...M.map(m => m.d))]); });
  return l;
}
const c = v => cm(Math.round(v)), yuzde = o => o > 0.995 ? 100 : Math.max(1, Math.round(o * 100));
const sayiAd = n => [n.kapak && `${n.kapak} kapak`, n.cekmece && `${n.cekmece} çekmece`].filter(Boolean).join(' ve ');
export const acikAd = (D, a) => { const l = D.acik.filter(q => q.t === a.t); return l.length > 1 ? `${l.indexOf(a) + 1}. ${ACIKLIK[a.t].ad.toLocaleLowerCase('tr')}` : ACIKLIK[a.t].ad; };

// Bütün hesap. Dönen: { sol, sag, ust, alt, ayrik, kosegen, acik: [{ id, oran, aci?, carpan? }], uyari: [metin], bilgi: [metin] }
export function duvarHesap(p, k = kur(p)) {
  if (p.kosede && p.duvar) return duvarHesap(...duvarGor(p, k)); // köşe dolapta yalnız birinci duvar
  const D = p.duvar; if (!D || !duvarli(p)) return null;
  const iz = izler(p, k), dx = D.x + p.g / 2, x0 = D.x, x1 = D.x + p.g, tepe = p.y, alt = Math.min(...iz.map(s => s.y0)), uyari = [], bilgi = [];
  const s = D.supurgelik, yere = s ? iz.filter(q => q.y0 < s.h) : [], ayrik = yere.length ? Math.max(0, s.d - Math.min(...yere.map(q => q.z0))) : 0;
  const o = { sol: x0, sag: D.en - x1, ust: D.boy - tepe, alt, ayrik, x0, x1, tepe, uyari, bilgi };
  if (x1 - x0 > D.en + 0.5) uyari.push(`Mobilya (${c(x1 - x0)} cm) duvardan (${c(D.en)} cm) geniş.`);
  else if (o.sol < -0.5 || o.sag < -0.5) uyari.push(`Mobilya duvarın ${o.sol < 0 ? 'solundan' : 'sağından'} ${c(-Math.min(o.sol, o.sag))} cm taşıyor.`);
  if (o.ust < -0.5) uyari.push(`Mobilya tavandan ${c(-o.ust)} cm yüksek.`);
  else {
    const g = govdeler(p).map(([h, d]) => ({ h, d, k: Math.hypot(h, d) })).sort((a, b) => b.k - a.k)[0]; if (g) { o.kosegen = g.k; if (g.k >= D.boy) uyari.push(`Yerde yatık kurulursa ayağa kaldırılamaz: köşegeni ${c(g.k)} cm, tavan ${c(D.boy)} cm. Ayakta, yerinde kurulması gerekir.`); }
    if (o.ust < 30) bilgi.push(`Tavanla arada ${c(Math.max(0, o.ust))} cm kalıyor. Yaklaşık 3–5 cm pay önerilir.`);
  }
  if (ayrik > 0) bilgi.push(`Süpürgelik yüzünden yere basan gövde duvardan yaklaşık ${c(ayrik)} cm ayrık durur.`);
  if (p.moduller) { const sol = Math.min(...p.moduller.map(m => m.x)); o.moduller = p.moduller.map(m => ({ sol: D.x + m.x - sol, sag: D.en - D.x - m.x + sol - m.g, alt: m.y, ust: D.boy - m.y - Math.max(m.h, m.h2 ?? m.h) })); }
  o.acik = D.acik.map(a => {
    const ad = acikAd(D, a), r = { id: a.id, oran: kapanan(iz, dx, a) }; if (r.oran < 0.001) r.oran = 0;
    if (r.oran) uyari.push(a.t === 'kapi' ? `${ad} mobilyanın arkasında kalıyor (%${yuzde(r.oran)} kapalı), ${a.yon === 'sol' || a.yon === 'sag' ? 'kanat açılamaz' : 'geçiş daralır'}.` : a.t === 'pencere' ? `${ad} mobilyanın arkasında kalıyor (%${yuzde(r.oran)} kapalı). Kanadın açılıp açılmayacağına bakın.` : `${ad} mobilyanın arkasında kalıyor (%${yuzde(r.oran)} kapalı). Gerekirse kablo deliği ekleyin ya da mobilyayı kaydırın.`);
    else if (a.t === 'kapi' && (a.yon === 'sol' || a.yon === 'sag')) {
      r.aci = kapiAcisi(iz, dx, a, ayrik); const n = carpanlar(p, k, dx, a, r.aci, ayrik);
      if (r.aci < 179.5) bilgi.push(`${ad} en çok yaklaşık ${Math.floor(r.aci)}° açılır, sonra mobilyaya dayanır.`);
      if (n.kapak || n.cekmece) { r.carpan = n; uyari.push(`${ad} açıkken ${sayiAd(n)} kanada çarpabilir; aynı anda açmayın ya da mobilyayı kaydırın.`); }
    } else if (a.t === 'kapi' && !a.yon) bilgi.push(`${ad} için kanadın yönünü seçin; açılma payı ona göre hesaplanır.`);
    return r;
  });
  return o;
}

// --- Yerleştirme ---
export const ortala = p => { p.duvar.x = r1((p.duvar.en - p.g) / 2); };
// Genişliği duvara getirir. Sınırı aşarsa en yakın ölçüde kalır, nedeni döner; serbestte olmuyorsa tasarım değişmez
export function doldur(p) {
  const D = p.duvar, en = D.en; let l = [];
  if (p.moduller) {
    const S = Math.min(en, SINIR.g), f = S / p.g, x = Math.min(...p.moduller.map(m => m.x)), M = p.moduller.map(m => { const a = Math.round((m.x - x) * f), b = Math.round((m.x + m.g - x) * f); return { ...m, x: x + a, g: b - a }; });
    if (M.some(m => m.g > SINIR.mg[1])) return `Duvarı doldurmak için bir modül ${cm(SINIR.mg[1])} cm’den geniş olmalıydı; raf bu açıklıkta eğilir. Önce modül ekleyin.`;
    if (M.some(m => m.g < enazG(m))) return `Bu duvara sığmak için bir modül ${cm(SINIR.mg[0])} cm’den dar olmalıydı. Önce modül çıkarın.`;
    const q = { ...p, moduller: M, duvar: undefined }, e = denetle(olculeriYaz(q)).hata; if (e.length && !denetle(p).hata.length) return 'Modüller bu genişlikte kurallara uymuyor, genişlik değiştirilmedi.';
    p.moduller = M; delete D.sol; olculeriYaz(p); if (S < en) l.push(`Serbest dolap en çok ${cm(SINIR.g)} cm geniş olabilir.`);
  } else { p.g = en; l = sinirla(p); }
  p.duvar.x = p.g < en ? r1((en - p.g) / 2) : 0; return l.length ? l.join(' ') + (p.g < en ? ' Kalan boşluk iki yana bölündü.' : '') : '';
}
// Kenara, ortaya, açıklık ve mobilya kenarına yumuşak yapışma. ad: 'm' (mobilya) ya da açıklığın kimliği
export function yapis(p, ad, x, esik) {
  if (p.kosede) p = duvarGor(p)[0];
  const D = p.duvar, g = ad === 'm' ? p.g : D.acik.find(a => a.id === ad).g, l = [0, D.en - g, (D.en - g) / 2], yan = (a, w) => l.push(a + w, a - g);
  for (const a of D.acik) if (a.id !== ad) yan(a.x, a.g); if (ad !== 'm') yan(D.x, p.g);
  const e = l.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a); return Math.abs(e - x) <= esik ? e : Math.round(x / 5) * 5;
}
export const yerSinir = (p, ad) => { const D = p.duvar, g = ad === 'm' ? p.g : D.acik.find(a => a.id === ad).g; return [Math.min(0, D.en - g), Math.max(0, D.en - g)]; };
