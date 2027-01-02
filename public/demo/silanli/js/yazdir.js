// Tasarımın A4 dökümü: sayfaya gizli #baski alanı doldurulur, yalnızca o yazdırılır (css/ek.css)
import { kavisListe } from './kenar.js';
import { FIRMA, MALZEME } from './ayar.js';
import { kur, TIPLER, KAPAKLAR, ACILIM, tipAdi, fiyat, tl, olcu, cm, cekmeceYuzeyi, sureHafta, kapakDokumu, donanimAdedi, MENTESE, RAY_TURU } from './mobilya.js';
import { BOLUM, SECENEK, secenek, dizNet } from './dolap.js';
import { gorunus } from './cizim.js';
import { duvarKisa } from './duvar-cizim.js';
import { ekSatirlari } from './ekler.js';
import { AYAK_MODEL } from './ayak.js';
import { KULP } from './kulp.js';
import { kolP, kollu, koseSatirlari } from './kose.js';
import { dolular, desenAdi } from './desen.js';

const kac = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const AYAK = { baza: 'Baza', metal: 'Metal ayak', ahsap: 'Ahşap ayak', tekerlek: 'Tekerlekli, ikisi frenli' }, MASA_AYAK = { dort: 'Dört ayak', metal: 'Metal çerçeve', capraz: 'Çapraz ayak' };

// Yeni dolap modelinde sütun sütun iç düzen: [başlık, metin] çiftleri, bölümler alttan üste
export function kolonOzeti(p) {
  const kucuk = s => s.toLocaleLowerCase('tr');
  if (p.kosede) return [...koseSatirlari(p), ...[1, 2].flatMap(n => kolonOzeti(kolP(p, n)).map(([a, b]) => [`${n}. kol, ${a}`, b]))];
  return (p.kolon || []).map((q, c) => {
    if (q.diz) return [`${c + 1}. sütun`, `${cm(q.w)} cm genişliğinde diz boşluğu, zeminden tabla altına ${cm(dizNet(p))} cm`];
    const olculer = [`${cm(q.w)} cm`, q.h && `boy ${cm(q.h)} cm`, q.d && `derinlik ${cm(q.d)} cm`].filter(Boolean).join(', ');
    const bolumler = q.bol.map(b => {
      const s = secenek(b), adet = b.n && `${b.n} ${BOLUM[b.t].ic === 'cekmece' ? 'çekmece' : s === 'duz' ? 'kat' : 'raf'}`;
      return [BOLUM[b.t].ad, s && `(${kucuk(SECENEK[b.t][s].ad)})`, adet, `${cm(b.h)} cm`].filter(Boolean).join(' ');
    });
    const kapaklar = q.kapak.map(x => `${x.a === x.b ? x.a + 1 : `${x.a + 1}–${x.b + 1}`}. bölüm${x.ac ? ` (${kucuk(ACILIM[x.ac])})` : ''}`);
    return [`${c + 1}. sütun`, `${olculer}: ${bolumler.join(', ')}. Kapak: ${kapaklar.join(', ') || 'yok'}`];
  });
}
function secenekler(p) { // [ad, değer] çiftleri
  const l = [], ekle = (a, d) => d !== undefined && d !== '' && l.push([a, d]);
  if (p.tip === 'masa') { ekle('Tabla kalınlığı', `${cm(p.tabla || 36)} cm`); ekle('Ayak', MASA_AYAK[p.masaAyak]); ekle('Köşe yuvarlaklığı', `${cm(p.kose)} cm`); }
  else if (p.tip === 'smasa') { ekle('Tabla kalınlığı', `${cm(p.kalinlik)} cm`); ekle('Ayak', p.ayakBicim === 'ozel' ? 'Özel çizim' : AYAK_MODEL[p.ayakBicim]?.ad); ekle('Ayak sayısı', p.ayaklar?.length); for (const q of kavisListe(p.kose)) ekle(`${q.no}. kenar`, `${cm(Math.round(q.c))} cm, ${cm(Math.round(Math.abs(q.h)))} cm ${q.h > 0 ? 'dışa' : 'içe'} kavisli`); }
  else {
    if (p.moduller) ekle('Modül sayısı', p.moduller.length);
    else if (p.kolon) for (const [a, d] of kolonOzeti(p)) ekle(a, d);
    else if (TIPLER[p.tip]?.sutun) { ekle('Yan yana bölme', p.sutun); ekle('Üst üste bölme', p.sira); }
    ekle('Kapak ve çekmece', MALZEME[p.kapakMalzeme]?.ad); ekle('Kapak yüzeyi', KAPAKLAR[p.kapak]); ekle('Kapak yüzleri', kapakDokumu(p)); const ad = donanimAdedi(kur(p)); if (ad.mentese && p.mentese) ekle('Menteşe', MENTESE[p.mentese]); if (ad.ray && p.ray) ekle('Çekmece rayı', RAY_TURU[p.ray]); if (!p.kolon || Object.values(kur(p).gruplar).some(g => g.tip === 'cekmece' && !g.ic)) ekle('Çekmece yüzeyi', KAPAKLAR[cekmeceYuzeyi(p)]); // kapak arkasındaki çekmece hep düzdür
    ekle('Kapak açılışı', ACILIM[p.acilim]); ekle('Kulp', [...new Set(Object.values(kur(p).gruplar).filter(g => g.kulp && !g.kulpsuz).map(g => KULP[g.kulp.model].ad))].join(', ')); ekle('Ayak', AYAK[p.ayak]);
  }
  for (const [a, d] of ekSatirlari(p, kur(p))) ekle(a, d);
  const desen = kollu(p).flatMap(q => dolular(q[0])); if (desen.length) ekle('CNC yazı ve desen', desen.map(desenAdi).join(', '));
  return l;
}
export function dokumHtml(p) {
  const ciz = yz => gorunus(p, yz).svg;
  return `<header><b>${kac(FIRMA.tam)}</b><span>${new Date().toLocaleDateString('tr-TR')}</span></header>
  <h1>${kac(tipAdi(p))}, ${olcu(p)}</h1>
  <p class="baski-fiyat">${kac(MALZEME[p.malzeme]?.ad)}. Fiyat ${tl(fiyat(p).toplam)}, yaklaşık ${sureHafta(p)} haftada teslim.</p>
  <p>Fiyat tahminidir, yerinde ölçüden sonra kesinleşir. Ölçüler genişlik, yükseklik, derinlik sırasıyladır.</p>
  <div class="baski-cizim"><figure class="genis">${ciz('on')}<figcaption>Önden görünüş</figcaption></figure><figure>${ciz('ust')}<figcaption>Üstten görünüş</figcaption></figure><figure>${ciz('sag')}<figcaption>Yandan görünüş</figcaption></figure></div>
  <dl>${secenekler(p).map(([a, d]) => `<div><dt>${a}</dt><dd>${kac(d)}</dd></div>`).join('')}</dl>${p.duvar ? `<p class="duvar-not"><b>Duvarınız:</b> ${duvarKisa(p)}</p>` : ''}`;
}
function doldur(p) {
  let alan = document.getElementById('baski');
  if (!alan) { alan = document.createElement('div'); alan.id = 'baski'; document.body.append(alan); }
  alan.innerHTML = dokumHtml(p);
}
// Döküm bir kez basılır: sonraki dokunuşta kalkar, tarayıcıdan yazdırınca eski ölçüler çıkmaz
export function dokumuBirak() {
  const birak = () => { document.body.classList.remove('baski-var'); removeEventListener('pointerdown', birak, true); removeEventListener('keydown', birak, true); };
  addEventListener('pointerdown', birak, true); addEventListener('keydown', birak, true);
}
// Yazdırma penceresi açılamazsa false döner (ör. yazdırmaya izin vermeyen çerçeve içinde)
export function yazdir(p) {
  return new Promise(bitti => {
    let acildi = false;
    const once = () => { acildi = true; };
    try {
      doldur(p);
      document.body.classList.add('baski-var'); // sayfa değişince kaldırılır
      addEventListener('beforeprint', once);
      window.print();
      dokumuBirak();
    } catch (e) { console.error(e); removeEventListener('beforeprint', once); return bitti(false); }
    setTimeout(() => { removeEventListener('beforeprint', once); bitti(acildi); }, 800);
  });
}
