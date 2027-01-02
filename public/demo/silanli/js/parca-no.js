// Parça numarası: kesim listesi, etiket, montaj föyü, plaka dosyası ve iş emri aynı numarayı buradan alır. Saf hesaptır.
// Kesim listesinde tek satır olan (adı, ölçüsü, kalınlığı, malzemesi ve bandı aynı) parçalar bir numaradır; her birinin adet sırası ayrıdır (7, 2/4).
// Ölçüsü aynı ama deliği ya da deseni farklı olanlar harfle ayrılır (7A, 7B): ör. sağa ve sola açılan iki kapak.
import { kur, kesimListesi, kesimParcalari } from './mobilya.js';
import { cncHam } from './cnc.js';

const anahtar = ({ adet, no, ...r }) => JSON.stringify(r);
// Siparişin bütün kalemleri: adetle çarpılır, aynı parçalar birleştirilir
export function birlesikKesim(kalemler) {
  const L = new Map();
  for (const q of kalemler) for (const r of kesimListesi(q.tasarim)) { const a = anahtar(r), n = r.adet * (Number(q.adet) || 1); L.has(a) ? L.get(a).adet += n : L.set(a, { ...r, adet: n }); }
  return [...L.values()].sort((a, b) => a.malzeme.localeCompare(b.malzeme, 'tr') || b.kal - a.kal || b.boy - a.boy);
}
const yuvarla = (a, v) => typeof v === 'number' ? Math.round(v) : a === 'kenar' ? undefined : v;

// Dönen: satirlar: birleşik kesim listesi, 'no' ile; parcalar: siparişteki her parça tek tek
// { no, harf, etiket ('7B'), sira, adet, kalem (0'dan), kopya (aynı kalemin kaçıncı mobilyası, 0'dan), s (kur'un parçası), kat, r (kesim satırı), cnc (dış hat ve işlem; masifte yok) }
// kurulu[kalem]: parçaların geldiği kur() sonucu. no(r): kesim satırının numarası; cncEtiket(pa, kalem): cncParcalar satırının etiketi
export function numarala(kalemler) {
  const satirlar = birlesikKesim(kalemler).map((r, i) => ({ ...r, no: i + 1 })), no = new Map(satirlar.map(r => [anahtar(r), r.no])), parcalar = [], tekler = [], kurulu = [], cesit = new Map(), cncNo = [];
  kalemler.forEach((q, kalem) => {
    const k = kurulu[kalem] = kur(q.tasarim), ham = cncHam(q.tasarim, k), tek = kesimParcalari(q.tasarim, k).map(({ s, kat, r }) => ({ no: no.get(anahtar(r)), s, kat, r, cnc: ham.find(h => h.s === s && h.kat === kat)?.o })), m = cncNo[kalem] = new Map();
    for (const a of tek) { // delik ve desen imzası tam mm ile: hesap küsuratı ayrı harf doğurmasın
      const iz = a.cnc ? JSON.stringify([a.cnc.yollar, a.cnc.yazilar, a.cnc.delikler, a.cnc.islem, a.r.yol ? 0 : a.cnc.dis], yuvarla) : '', l = cesit.get(a.no) || cesit.set(a.no, []).get(a.no); if (!l.includes(iz)) l.push(iz); a.iz = l.indexOf(iz);
      if (a.cnc) { const c = JSON.stringify(a.cnc); (m.get(c) || m.set(c, []).get(c)).push(a); }
    }
    tekler.push(...tek); for (let kopya = 0; kopya < (Number(q.adet) || 1); kopya++) for (const a of tek) parcalar.push({ ...a, kalem, kopya });
  });
  const harfi = a => { const n = cesit.get(a.no).length; return n < 2 ? '' : n > 26 ? '-' + (a.iz + 1) : String.fromCharCode(65 + a.iz); }, sira = {};
  for (const a of tekler) a.etiket = a.no + harfi(a);
  for (const a of parcalar) { a.harf = harfi(a); delete a.iz; a.etiket = a.no + a.harf; a.sira = sira[a.no] = (sira[a.no] || 0) + 1; a.adet = satirlar[a.no - 1].adet; }
  return { kalemler, kurulu, satirlar, parcalar, no: r => no.get(anahtar(r)), cncEtiket: ({ id, adet, ...o }, kalem) => [...new Set((cncNo[kalem].get(JSON.stringify(o)) || []).map(a => a.etiket))].join(', ') }; // köşe dolapta iki kolun eş parçaları tek CNC dosyasıdır, numaraları ayrıdır
}
export const siraYazi = a => `${a.etiket}, ${a.sira}/${a.adet}`;
