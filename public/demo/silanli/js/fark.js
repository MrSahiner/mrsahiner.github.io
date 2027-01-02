// Seçimlerin tasarıma uygulanışı: gerçek tıklama ile "+₺" önizlemesi aynı kodu kullanır
import { fiyat, tl, cm, TIPLER } from './mobilya.js';
import { ayakKoy, duzelt } from './dolap.js';
import * as S from './serbest-model.js';
import { kenarSec } from './tabla-kenar.js';
import { govdeMi } from './ayak.js';

export function kulpSec(q, v) { q.kulp = v; delete q.kulpOzel; for (const a of Object.values(q.kulpAyar || {})) for (const b of ['model', 'boy', 'renk', 'yon']) delete a[b]; }

export function sinirla(q, serbest) { // ölçüleri kurallara uydurur, değiştirdiklerinin nedenini döndürür
  if (serbest) { S.olculeriYaz(q); return []; }
  if (q.kolon) return duzelt(q);
  const T = TIPLER[q.tip], l = []; for (const [a, ne] of [['g', 'genişliği'], ['y', 'yüksekliği'], ['d', 'derinliği']]) { const v = Math.round(q[a]) || T[a][0], [u, w] = T[a]; q[a] = Math.min(w, Math.max(u, v)); if (v > w) l.push(`${T.ad} ${ne} en çok ${cm(w)} cm olabilir.`); if (v < u) l.push(`${T.ad} ${ne} en az ${cm(u)} cm olabilir.`); }
  return l;
}

// Standart donanım tasarımda saklanmaz; eski tasarımla aynı kalır
const yaz = (q, alan, v) => { if ((alan === 'mentese' || alan === 'ray') && v === 'standart' || alan === 'isik' && v === 'sicak') delete q[alan]; else q[alan] = v; };
export function hazirSecim(q, alan, v) {
  if (alan === 'ayak' && q.kolon) return ayakKoy(q, v);
  if (alan === 'tabla') { if (q.tip === 'calisma' && +v === 18) delete q.tabla; else q.tabla = +v; return; } // 18 mm çalışma masasının varsayılanıdır, saklanmaz
  if (alan === 'kulp') kulpSec(q, v); else if (alan === 'kenarBicim') kenarSec(q, v); else yaz(q, alan, v);
}
// boyYenile: serbest dolapta ayak değişince yere basan modülün boyunu kurallara uydurur
export function serbestSecim(q, alan, v, boyYenile) {
  if (alan === 'akesit') q.ayakOzel.kesit = v; else if (alan === 'kulp') kulpSec(q, v); else if (alan === 'kenarBicim') kenarSec(q, v); else yaz(q, alan, v);
  if (alan === 'ayak') q.moduller.forEach((m, i) => m.y || boyYenile(i, m)); // ayak yükselince alçak modül büyür
  if (alan === 'acilim') q.moduller.forEach(m => delete m.acilim);
  if (alan === 'kapak') q.moduller?.forEach(m => delete m.kapakYuz);
}
// Seçili modüle özel seçim; boş değer genel seçime döner
export function modulSecim(m, alan, v) { if (v) m[alan] = ['camRaf', 'arkaliksiz', 'led'].includes(alan) ? true : v; else delete m[alan]; }
// Masa ayağının modeli değişti: gövde/dört ayak düzeni gerekiyorsa ayaklar yenilenir
export function ayakYerlestir(q, eskiGovde) {
  const yol = S.sekilYol(q.kose);
  if (eskiGovde === govdeMi(q) && q.ayaklar.every(a => S.ayakSigar(yol, a, q))) return false;
  q.ayaklar = S.otoAyak(q.kose, q); return true;
}
export function ayakBicimSec(q, v) { const eski = govdeMi(q); q.ayakBicim = v; ayakYerlestir(q, eski); }

// Seçim kopya üstünde uygulanır; asıl tasarım değişmez
export function secimFarki(p, uygula, taban = fiyat(p).toplam) { const q = structuredClone(p); uygula(q); return fiyat(q).toplam - taban; }
export const farkYazi = n => Math.round(n / 100) ? (n > 0 ? '+' : '−') + tl(Math.abs(n)) : '';
