// Masa ayağı modelleri. Her ayak bir profildir: tabandan tablaya noktalar { u: 0..1 yükseklik, r: yarıçap mm }.
// kesit: yuvarlak | kare | sekizgen | yivli; burgu: derece; egim: dışa açılma (derece); kavis: S kıvrımı (mm)
import { FIYAT } from './ayar.js';

const N = (...a) => a.map(([u, r]) => ({ u, r }));
const M = (ad, nokta, o = {}) => ({ ad, nokta, kesit: 'yuvarlak', burgu: 0, egim: 0, kavis: 0, yumusak: true, ...o });
export const AYAK_MODEL = {
  konik: M('Konik', N([0, 17], [1, 30]), { egim: 7.5, sade: true }),
  yuvarlak: M('Yuvarlak', N([0, 28], [1, 28]), { sade: true }),
  kare: M('Kare', N([0, 30], [1, 30]), { kesit: 'kare', sade: true }),
  tambur: M('Tambur gövde', N([0, 203], [1, 203]), { kesit: 'yivli', sade: true }),
  firkete: M('Firkete metal', N([0, 10], [1, 50]), { sade: true, metal: true }),
  torna: M('Klasik torna', N([0, 20], [0.05, 27], [0.09, 19], [0.14, 17], [0.45, 30], [0.62, 36], [0.68, 24], [0.71, 39], [0.75, 39], [0.78, 27], [0.81, 41], [1, 41])),
  boncuk: M('Boncuklu', N([0, 22], [0.07, 36], [0.14, 18], [0.23, 38], [0.32, 18], [0.41, 40], [0.5, 18], [0.59, 40], [0.68, 18], [0.78, 42], [0.87, 26], [1, 38])),
  vazo: M('Vazo', N([0, 32], [0.05, 34], [0.09, 18], [0.3, 48], [0.52, 30], [0.7, 19], [0.77, 35], [0.82, 22], [0.88, 40], [1, 40])),
  burgu: M('Burgulu', N([0, 24], [1, 30]), { kesit: 'kare', burgu: 270, yumusak: false }),
  sutun: M('Yivli sütun', N([0, 42], [0.05, 42], [0.08, 30], [0.88, 34], [0.92, 44], [1, 44]), { kesit: 'yivli', yumusak: false }),
  lukens: M('Lükens', N([0, 26], [0.05, 30], [0.11, 18], [0.3, 20], [0.6, 28], [0.82, 42], [1, 42]), { kavis: 34 }),
  elmas: M('Elmas', N([0, 15], [0.36, 40], [0.5, 21], [0.66, 42], [1, 27]), { kesit: 'sekizgen', yumusak: false }),
  kumsaati: M('Kum saati gövde', N([0, 230], [0.04, 230], [0.5, 88], [0.95, 200], [1, 200])),
  kadeh: M('Kadeh gövde', N([0, 220], [0.05, 214], [0.14, 72], [0.6, 60], [0.9, 150], [1, 190])),
};
export const KESIT = { yuvarlak: 'Yuvarlak', kare: 'Kare', sekizgen: 'Sekizgen', yivli: 'Yivli' };
export const AYAK_SINIR = { r: [10, 250], nokta: 14, ara: 0.02 };

export const ayakModel = p => p.ayakBicim === 'ozel' && p.ayakOzel ? { ...M('Kendi tasarımı', p.ayakOzel.nokta), ...p.ayakOzel, ad: 'Kendi tasarımı' } : AYAK_MODEL[p.ayakBicim] || AYAK_MODEL.konik;
export const kopyaAyak = p => { const { nokta, kesit, burgu, egim, kavis, yumusak } = structuredClone(ayakModel(p)); return { nokta, kesit, burgu, egim, kavis, yumusak }; };
const kare = m => m.kesit === 'kare' ? Math.SQRT2 : 1; // karede köşeye uzaklık
const ESKI = { kare: 32, yuvarlak: 30, konik: 32, tambur: 210, firkete: 55 };
export const ayakR = p => { const m = ayakModel(p); return ESKI[p.ayakBicim] || Math.max(...m.nokta.map(n => n.r)) * (m.burgu ? kare(m) : 1) + m.kavis * 0.3; };
export const tabanR = p => p.ayakBicim in ESKI ? ESKI[p.ayakBicim] : ayakModel(p).nokta[0].r; // devrilmede yere basan yarıçap
export const govdeMi = p => tabanR(p) >= 120; // tek başına durabilen kalın gövde

// Profili ara noktalarla örnekler: [u, r]. Yumuşakta taşma yapmayan (tekdüze) kübik geçiş.
export function profil(m, adim = 6) {
  const a = m.nokta, n = a.length, e = a.slice(1).map((q, i) => (q.r - a[i].r) / (q.u - a[i].u)), t = a.map((_, i) => !i || i === n - 1 ? 0 : e[i - 1] * e[i] <= 0 ? 0 : 2 * e[i - 1] * e[i] / (e[i - 1] + e[i])), s = [];
  if (n === 2) t[0] = t[1] = e[0];
  for (let i = 0; i < n - 1; i++) for (let q = 0; q < adim; q++) {
    const v = q / adim, h = a[i + 1].u - a[i].u, u = a[i].u + v * h;
    s.push([u, m.yumusak ? (2 * v ** 3 - 3 * v * v + 1) * a[i].r + (v ** 3 - 2 * v * v + v) * h * t[i] + (3 * v * v - 2 * v ** 3) * a[i + 1].r + (v ** 3 - v * v) * h * t[i + 1] : a[i].r + v * (a[i + 1].r - a[i].r)]);
  }
  s.push([1, a[n - 1].r]); return s;
}
// Ayağın dışa kayması (mm): kıvrım + eğim
export const kayma = (m, u, h) => -m.kavis * Math.sin(2 * Math.PI * u) + Math.tan(m.egim * Math.PI / 180) * h * (1 - u);

export function ayakFiyat(p) { // adet fiyatı, kuruş
  const F = FIYAT.serbestAyak; if (AYAK_MODEL[p.ayakBicim]?.sade) return F[p.ayakBicim];
  const m = ayakModel(p), r = Math.max(...m.nokta.map(n => n.r));
  return Math.round((F.profil + m.nokta.length * F.nokta + (m.kesit === 'yivli' ? F.yiv : 0) + (m.burgu ? F.burgu : 0) + (m.kavis ? F.kavis : 0)) * (r > 100 ? F.govdeKat : 1));
}
export function ayakParca(p, h, x, z, m) { // x, z: masa ortasına göre yer
  const a = ayakModel(p), yon = Math.hypot(x, z) < 5 ? null : Math.atan2(z, x), R = Math.max(...a.nokta.map(n => n.r));
  const duz = yon === null ? { ...a, egim: 0, kavis: 0 } : a; // ortadaki ayağın dışı yoktur
  return { ad: `Ayak, ${a.ad.toLocaleLowerCase('tr')}`, ayak: duz, yon: yon || 0, b: [2 * R, h, 2 * R], p: [x, h / 2, z], m, damar: 'y', masif: true };
}
