// Tasarımın A4 dökümü: sayfaya gizli #baski alanı doldurulur, yalnızca o yazdırılır (css/ek.css)
import { FIRMA, MALZEME } from './ayar.js';
import { kur, TIPLER, KAPAKLAR, ACILIM, tipAdi, fiyat, tl, olcu, cm, cekmeceYuzeyi, sureHafta } from './mobilya.js';
import { gorunus } from './cizim.js';
import { AYAK_MODEL } from './ayak.js';
import { KULP } from './kulp.js';
import { dolular, desenAdi } from './desen.js';

const kac = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const AYAK = { baza: 'Baza', metal: 'Metal ayak', ahsap: 'Ahşap ayak' }, MASA_AYAK = { dort: 'Dört ayak', metal: 'Metal çerçeve', capraz: 'Çapraz ayak' };

function secenekler(p) { // [ad, değer] çiftleri
  const l = [], ekle = (a, d) => d !== undefined && d !== '' && l.push([a, d]);
  if (p.tip === 'masa') { ekle('Ayak', MASA_AYAK[p.masaAyak]); ekle('Köşe yuvarlaklığı', `${cm(p.kose)} cm`); }
  else if (p.tip === 'smasa') { ekle('Tabla kalınlığı', `${cm(p.kalinlik)} cm`); ekle('Ayak', p.ayakBicim === 'ozel' ? 'Özel çizim' : AYAK_MODEL[p.ayakBicim]?.ad); ekle('Ayak sayısı', p.ayaklar?.length); }
  else {
    if (p.moduller) ekle('Modül sayısı', p.moduller.length);
    else if (TIPLER[p.tip]?.sutun) { ekle('Yan yana bölme', p.sutun); ekle('Üst üste bölme', p.sira); }
    ekle('Kapak ve çekmece', MALZEME[p.kapakMalzeme]?.ad); ekle('Kapak yüzeyi', KAPAKLAR[p.kapak]); ekle('Çekmece yüzeyi', KAPAKLAR[cekmeceYuzeyi(p)]);
    ekle('Kapak açılışı', ACILIM[p.acilim]); ekle('Kulp', [...new Set(Object.values(kur(p).gruplar).filter(g => g.kulp && !g.kulpsuz).map(g => KULP[g.kulp.model].ad))].join(', ')); ekle('Ayak', AYAK[p.ayak]);
  }
  const desen = dolular(p); if (desen.length) ekle('CNC yazı ve desen', desen.map(desenAdi).join(', '));
  return l;
}
function doldur(p) {
  let alan = document.getElementById('baski');
  if (!alan) { alan = document.createElement('div'); alan.id = 'baski'; document.body.append(alan); }
  const ciz = yz => gorunus(p, yz).svg;
  alan.innerHTML = `<header><b>${kac(FIRMA.tam)}</b><span>${new Date().toLocaleDateString('tr-TR')}</span></header>
  <h1>${kac(tipAdi(p))}, ${olcu(p)}</h1>
  <p class="baski-fiyat">${kac(MALZEME[p.malzeme]?.ad)}. Fiyat ${tl(fiyat(p).toplam)}, yaklaşık ${sureHafta(p)} haftada teslim.</p>
  <p>Fiyat tahminidir, yerinde ölçüden sonra kesinleşir. Ölçüler genişlik, yükseklik, derinlik sırasıyladır.</p>
  <div class="baski-cizim"><figure class="genis">${ciz('on')}<figcaption>Önden görünüş</figcaption></figure><figure>${ciz('ust')}<figcaption>Üstten görünüş</figcaption></figure><figure>${ciz('sag')}<figcaption>Yandan görünüş</figcaption></figure></div>
  <dl>${secenekler(p).map(([a, d]) => `<div><dt>${a}</dt><dd>${kac(d)}</dd></div>`).join('')}</dl>`;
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
