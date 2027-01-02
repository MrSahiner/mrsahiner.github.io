// Yaklaşık "ne kadar eşya alır" hesabı. Yalnız bilgidir; tasarımı, parçayı ve fiyatı etkilemez.
// Bölüm büyüdükçe (en, boy, derinlik) sayı azalmaz: eşyanın türünü bölümün türü belirler, ölçü yalnız sığıp sığmadığını ve adedi belirler.
import { BOLUM, secenek, SECENEK, kolDer } from './dolap.js';
import { bolmeler, egik } from './serbest-model.js';
import { kur } from './mobilya.js';

const T = 18;
// Varsayımlar (mm). Bütün sayılar buradan gelir
export const VARSAYIM = {
  gomlek: 30, elbise: 50, pantolon: 30, // askıda her parçanın boruda kapladığı yer
  gomlekBoy: 800, elbiseBoy: 1200, askiDerin: 530, // askının en küçük iç yüksekliği ve dolap derinliği
  ciftEn: 220, ciftDerin: 300, // bir çift ayakkabı
  kitapKalin: 30, kitapBoy: 250, // bir kitap
  yiginEn: 300, tisort: 25, yiginBoy: 400, // katlı yığın eni, tişört kalınlığı, en yüksek yığın
  ic: 30, // dolap derinliğinden iç derinliğe pay
};
const V = VARSAYIM, AD = { gomlek: 'gömlek', elbise: 'elbise ya da mont', pantolon: 'pantolon', cift: 'çift ayakkabı', kitap: 'kitap', tisort: 'katlı tişört' };
const cm = v => (Math.round(v) / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 }), kac = (a, b) => Math.max(0, Math.floor((a + 1e-6) / b));
export const yaz = t => Object.entries(AD).filter(([k]) => t[k]).map(([k, a]) => `${t[k]} ${a}`).join(', ');
const yok = neden => ({ neden }), olan = (ne, n, olcu, neden) => n ? { ne, n, olcu } : yok(neden);

function aski(ne, w, h, d) {
  if (d < V.askiDerin) return yok(`Askı için derinlik en az ${cm(V.askiDerin)} cm olmalı.`);
  const boy = ne === 'elbise' ? V.elbiseBoy : V.gomlekBoy;
  if (h < boy - 5) return yok(`${ne === 'elbise' ? 'Elbise' : 'Gömlek'} asmak için en az ${cm(boy)} cm yükseklik gerekir.`);
  const r = olan(ne, kac(w, V[ne]), `boru ${cm(w)} cm`, 'Boru çok kısa.');
  if (r.n && ne === 'gomlek' && h >= 1495) r.ya = `${kac(w, V.elbise)} ${AD.elbise}`;
  return r;
}
const ciftler = (w, d, kat) => d - V.ic < V.ciftDerin ? yok(`Ayakkabı için iç derinlik ${cm(V.ciftDerin)} cm olmalı.`) : olan('cift', kac(w, V.ciftEn) * kat, `en ${cm(w)} cm, ${kat} kat`, `Bir çift için en az ${cm(V.ciftEn)} cm en gerekir.`);
// n eşit göz; her gözün net yüksekliği a
const kitaplar = (w, a, n) => a < V.kitapBoy - 0.5 ? yok(`Kitap için raf arası en az ${cm(V.kitapBoy)} cm olmalı.`) : olan('kitap', kac(w, V.kitapKalin) * n, `en ${cm(w)} cm, ${n} göz`, 'Göz çok dar.');
const tisortler = (w, a, n) => olan('tisort', kac(w, V.yiginEn) * kac(Math.min(a, V.yiginBoy), V.tisort) * n, `en ${cm(w)} cm, ${n} göz, göz yüksekliği ${cm(a)} cm`, `Katlı yığın için en az ${cm(V.yiginEn)} cm en gerekir.`);

const kavisDer = (p, k, b) => kur(p).hucreler?.find(h => h.k === `${k.id}-${b.id}`)?.dar || kolDer(p, k); // kavisli yanda bölümde kalan en dar derinlik
// Hazır dolapta bir bölüm: { ne, n, olcu } | { neden } | null (bu bölüm için hesap yapılmaz)
export function bolumKapasite(p, k, b) {
  if (k.diz || p.tip === 'tv' || p.tip === 'konsol') return null;
  const w = k.w, h = b.h, d = p.yanKavis ? kavisDer(p, k, b) : kolDer(p, k), ic = BOLUM[b.t].ic;
  if (ic === 'aski') return aski(b.t === 'elbise' ? 'elbise' : 'gomlek', w, h, d);
  if (ic === 'pantolon') {
    const s = secenek(b), enaz = SECENEK.pantolon[s].enaz;
    if (d < V.askiDerin) return yok(`Askı için derinlik en az ${cm(V.askiDerin)} cm olmalı.`);
    if (h < enaz - 5) return yok(`Pantolon için en az ${cm(enaz)} cm yükseklik gerekir.`);
    return s === 'askilik' ? olan('pantolon', Math.max(2, kac(w - 60, 62)), `${cm(w)} cm askılık, çubuk başına bir`) : olan('pantolon', kac(w, V.pantolon), `boru ${cm(w)} cm`);
  }
  if (ic === 'ayakkabi') return ciftler(w, d, b.n);
  const raf = ic === 'raf', n = raf ? b.n + 1 : 1, a = raf ? (h - b.n * T) / n : h;
  if (p.tip === 'ayakkabilik') return raf ? ciftler(w, d, n) : null;
  if (p.tip === 'dolap' || p.tip === 'vestiyer') return raf ? tisortler(w, a, n) : null;
  return raf || b.t === 'bos' && p.tip === 'kitaplik' ? kitaplar(w, a, n) : null;
}
const topla = l => l.reduce((t, r) => { if (r?.n) t[r.ne] = (t[r.ne] || 0) + r.n; return t; }, {});
export const sutunToplam = (p, k) => topla(k.bol.map(b => bolumKapasite(p, k, b)));
export const dolapToplam = p => topla([...p.kolon, ...(p.kosede?.kolon || [])].flatMap(k => k.bol.map(b => bolumKapasite(p, k, b))));

// Serbest tasarımda bir modül: askı borulu bölmede gömlek, öbür açık ve kapaklı bölmelerde kitap. Çekmece sayılmaz
export function modulKapasite(p, m) {
  const w = m.g - 2 * T;
  return topla(bolmeler(p, m).map((b, r) => {
    const tur = m.hucre[r] || 0, h = egik(m) && b.son ? Math.min(m.h, m.h2) - b.y - T : b.h; // eğimli gözde alçak yan sayılır
    if (tur === 2) return null;
    return m.aski && h > 900 ? aski('gomlek', w, h, m.d) : kitaplar(w, h, 1);
  }));
}

export const ACIKLAMA = `Askıda gömlek ${cm(V.gomlek)} cm, elbise ve mont ${cm(V.elbise)} cm, boruda pantolon ${cm(V.pantolon)} cm yer tutar; çekmeli askılıkta çubuk başına bir pantolon. Bir çift ayakkabı ${cm(V.ciftEn)} cm en ve ${cm(V.ciftDerin)} cm derinlik ister. Kitap ${cm(V.kitapKalin)} cm kalın sayılır ve ${cm(V.kitapBoy)} cm raf arası ister. Katlı yığın ${cm(V.yiginEn)} cm en, tişört ${cm(V.tisort)} cm, yığın en çok ${cm(V.yiginBoy)} cm sayılır. Çekmeceler hesaba girmez. 3B’deki örnek giysiler temsilîdir; sayıları bu hesapla aynı olmayabilir.`;
export const satir = (bas, t) => yaz(t) ? `<p class="kucuk">${bas}: yaklaşık ${yaz(t)}.</p>` : '';
export const nasil = `<details class="kap-nasil"><summary class="kucuk">Nasıl hesaplandı?</summary><p class="soluk kucuk">${ACIKLAMA}</p></details>`;
