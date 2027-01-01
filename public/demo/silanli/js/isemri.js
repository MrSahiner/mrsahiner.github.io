// Atölye iş emri ve panelle ortak kullanılan liste yardımcıları
import * as M from './mobilya.js';
import { FIRMA, MALZEME, PLAKA } from './ayar.js';
import { gorunus, donanim } from './cizim.js';
import { ayakModel } from './ayak.js';
import { KULP, KULP_RENK, kulpAyari } from './kulp.js';
import { bolmeler, egik, sekilYol, sinirlar } from './serbest-model.js';
import { cncParcalar } from './cnc.js';
import { dokumuBirak, kolonOzeti } from './yazdir.js';

export const k = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const tarih = t => new Date(t).toLocaleDateString('tr-TR');
export const sayi = (v, b = 0) => (Number(v) || 0).toLocaleString('tr-TR', { maximumFractionDigits: b });
export const kucukHarf = s => String(s ?? '').toLocaleLowerCase('tr');
export const masaMi = p => p.tip === 'masa' || p.tip === 'smasa';
export const randevuYazi = r => r?.gun ? `${new Date(r.gun + 'T00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}, saat ${r.saat || 'belirtilmemiş'}` : '';
export const desenUyarilari = p => M.desenUyari?.(p) || [];
// Yatay kayan tablo; hücreler hazır (kaçışlı) HTML olarak verilir
export const tablo = (etiket, basliklar, satirlar) => `<div class="yon-tablo" tabindex="0" role="region" aria-label="${k(etiket)}"><table>
  <thead><tr>${basliklar.map(b => `<th scope="col">${b}</th>`).join('')}</tr></thead>
  <tbody>${satirlar.map(r => `<tr>${r.map(h => `<td>${h}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export const tanim = a => `<dl>${a.map(([b, c]) => `<dt>${b}</dt><dd>${k(c || 'Yok')}</dd>`).join('')}</dl>`;

// --- Tasarım özeti ---
const AYAK = { baza: 'Baza', metal: 'Metal', ahsap: 'Ahşap' };
const KESIT = { yuvarlak: 'yuvarlak kesit', kare: 'kare kesit', sekizgen: 'sekizgen kesit', yivli: 'yivli kesit' };
const MASA_AYAK = { dort: 'Dört ayak', metal: 'Metal', capraz: 'Çapraz' };
// Tornacının işleyeceği profil: yerden yükseklik ve çap
const ayakOlcu = p => { const m = ayakModel(p), h = p.y - p.kalinlik; return m.sade ? [] : [['Ayak profili', `${m.nokta.map(n => `${Math.round(n.u * h)} mm: çap ${2 * n.r}`).join('; ')}. ${[KESIT[m.kesit], m.burgu && `burgu ${m.burgu}°`, m.egim && `dışa eğim ${m.egim}°`, m.kavis && `kıvrım ${m.kavis} mm`].filter(Boolean).join(', ')}`]]; };
// Kulp ayarının okunur hali
function kulpYazi(p, tur) {
  const a = kulpAyari(p, tur), K = KULP[a.model];
  if (a.model === 'gizli') return K.ad;
  const renk = !K.sabitRenk && KULP_RENK[a.renk || K.renk];
  return [K.ad, renk && kucukHarf(renk), a.boy && a.model !== 'boydan' && `${Math.round(a.boy)} mm`].filter(Boolean).join(', ');
}
export function ozetSatirlari(p) {
  const masa = masaMi(p), ozel = Object.keys(p.kulpOzel || {}).length;
  const tipler = masa ? [] : Object.values(M.kur(p).gruplar).filter(g => !g.ic).map(g => g.tip); // kapak arkasındaki çekmecenin kulbu ve yüzey seçimi yoktur
  return [
    ['Mobilya', `${M.tipAdi(p)}, ${M.olcu(p)}`],
    ['Gövde', MALZEME[p.malzeme]?.ad],
    ...(masa ? [['Ayak', p.tip === 'smasa' ? `${p.ayaklar.length} adet ${kucukHarf(ayakModel(p).ad)}${p.ayakMetal && p.ayakBicim !== 'firkete' ? ', siyah metal' : ''}` : MASA_AYAK[p.masaAyak]],
      ...(p.tip === 'smasa' ? ayakOlcu(p) : [['Köşe yarıçapı', `${M.cm(p.kose)} cm`]])] : [
      ['Kapak malzemesi', MALZEME[p.kapakMalzeme || p.malzeme]?.ad],
      ['Kapak açılışı', M.ACILIM[p.acilim || 'mentese']], ['Kapak stili', M.KAPAKLAR[p.kapak]],
      ['Kapak kulpu', kulpYazi(p, 'kapak')],
      ...(tipler.includes('cekmece') ? [['Çekmece yüzeyi', M.KAPAKLAR[M.cekmeceYuzeyi(p)]], ['Çekmece kulpu', kulpYazi(p, 'cekmece')]] : []),
      ...(ozel ? [['Özel kulp', `${ozel} kapakta özel kulp`]] : []),
      ['Ayak', AYAK[p.ayak]]]),
    ...kolonOzeti(p),
    ...(p.yazi ? [['CNC yazı', p.yazi]] : []),
  ];
}

// Serbest dolapta modül, serbest masada ayak konumları
export function yerlesimTablosu(p) {
  if (p.tip === 'sdolap') {
    const sol = Math.min(...p.moduller.map(m => m.x));
    return `<h4>Modüller</h4>
      <p class="kucuk soluk">Ölçüler mm. Soldan ölçüsü en soldaki modüle göredir. Raf yüksekliği, modül tabanından rafın alt yüzüne kadardır.</p>
      ${tablo('Modül tablosu', ['Sıra', 'Soldan (x)', 'Yerden (y)', 'Genişlik', 'Yükseklik', 'Derinlik', 'Raf yükseklikleri', 'Malzeme', 'Açılış'],
        p.moduller.map((m, i) => [i + 1, Math.round(m.x - sol), Math.round(m.y), Math.round(m.g),
          egik(m) ? `sol ${Math.round(m.h)}, sağ ${Math.round(m.h2)}` : Math.round(m.h), Math.round(m.d),
          k(bolmeler(p, m).slice(0, -1).map(b => Math.round(b.y + b.h)).join(', ') || 'Raf yok'),
          k(`${MALZEME[m.malzeme || p.malzeme]?.ad}, kapak ${MALZEME[m.kapakMalzeme || p.kapakMalzeme || p.malzeme]?.ad}`),
          k(m.hucre.includes(1) ? M.ACILIM[m.acilim || p.acilim || 'mentese'] : 'Kapaksız')]))}`;
  }
  if (p.tip === 'smasa') {
    const b = sinirlar(sekilYol(p.kose));
    return `<h4>Ayak konumları</h4>
      <p class="kucuk soluk">Ayak merkezi, tablanın sol arka köşesine göre. x sağa, y öne doğru, mm.</p>
      ${tablo('Ayak konumları tablosu', ['Ayak', 'x', 'y'], p.ayaklar.map((a, i) => [i + 1, Math.round(a.x - b.x0), Math.round(a.y - b.y0)]))}`;
  }
  return '';
}

// --- Kesim listesi ---
export const parcaAdi = r => r.masif ? `${r.ad} (masif)` : r.yol ? `${r.ad} (şekilli kesim)` : r.ad;
export const bantYazi = r => String(r.bant || '') || 'Yok';
// Bir parçanın bantlanacak kenar boyu (mm). Değerler mobilya.js'teki bantYeri ile aynıdır.
export function bantMm(r) {
  if (r.bant === 'Ön kenar') return r.boy; // ön kenar damar yönündedir
  if (r.bant === 'Bütün çevre' && r.yol) return r.yol.reduce((t, a, i) => { const b = r.yol[(i + 1) % r.yol.length]; return t + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
  return r.bant ? 2 * (r.boy + r.en) : 0; // Dört kenar
}
export const bantMetre = l => l.reduce((t, r) => t + bantMm(r) * r.adet, 0) / 1000;
export const bantToplam = l => `<p class="kucuk">Toplam kenar bandı yaklaşık ${sayi(bantMetre(l), 1)} m. Fire payı eklenmemiştir.</p>`;

// Siparişin bütün kalemleri: adetle çarpılır, aynı parçalar birleştirilir
export function birlesikKesim(kalemler) {
  const L = new Map();
  for (const q of kalemler) for (const r of M.kesimListesi(q.tasarim)) {
    const { adet, ...o } = r, a = JSON.stringify(o), n = adet * (Number(q.adet) || 1);
    L.has(a) ? L.get(a).adet += n : L.set(a, { ...o, adet: n });
  }
  return [...L.values()].sort((a, b) => a.malzeme.localeCompare(b.malzeme, 'tr') || b.kal - a.kal || b.boy - a.boy);
}
// Plaka sayısı: mobilya.js'teki raf yöntemiyle, birleşik parçalar üzerinden. Damar yönü korunur.
export function plakaOzeti(liste) {
  const gr = {};
  for (const r of liste) if (!r.masif) (gr[`${r.malzeme}, ${r.kal} mm`] ??= []).push(...Array(r.adet).fill(r));
  return Object.entries(gr).map(([ad, ps]) => {
    const plakalar = [];
    let alan = 0;
    for (const q of ps.sort((a, b) => b.en - a.en || b.boy - a.boy)) {
      const w = q.boy + PLAKA.bicak, h = q.en + PLAKA.bicak;
      let tamam = false;
      alan += q.boy * q.en;
      for (const pl of plakalar) {
        const raf = pl.raflar.find(r => r.h >= h && r.x + w <= PLAKA.boy + PLAKA.bicak);
        if (raf) { raf.x += w; tamam = true; break; }
        if (pl.alt + h <= PLAKA.en + PLAKA.bicak) { pl.raflar.push({ h, x: w }); pl.alt += h; tamam = true; break; }
      }
      if (!tamam) plakalar.push({ alt: h, raflar: [{ h, x: w }] });
    }
    return { ad, plaka: plakalar.length, parca: ps.length, doluluk: alan / (plakalar.length * PLAKA.boy * PLAKA.en) };
  });
}
export const plakaTablosu = l => l.length ? tablo('Plaka sayısı tablosu', ['Levha', 'Plaka', 'Parça', 'Ortalama doluluk'],
  l.map(g => [k(g.ad), g.plaka, g.parca, `%${Math.round(g.doluluk * 100)}`])) : '<p class="soluk">Plakadan kesilecek parça yok.</p>';

// --- CNC parçaları ---
export function delikOzeti(delikler = []) {
  if (!delikler.length) return '';
  const g = new Map();
  for (const d of delikler) { const a = `${sayi(d.cap, 1)} mm${d.arka ? ' arkadan' : ''}`; g.set(a, (g.get(a) || 0) + 1); }
  return `${delikler.length} delik (${[...g].map(([a, n]) => `${n} × ${a}`).join(', ')})`;
}
export function parcaOzeti(pa) {
  const yollar = pa.yollar || [], adlar = [...new Set(yollar.map(y => y.ad).filter(Boolean))];
  const cep = yollar.filter(y => y.tip === 'cep').length, cizgi = yollar.length - cep;
  return [pa.islem, adlar.join(', '), cizgi && `${cizgi} çizgi yolu`, cep && `${cep} cep`, pa.yazilar?.length && `${pa.yazilar.length} yazı`, delikOzeti(pa.delikler)].filter(Boolean).join(', ') || 'Düz kesim';
}
const islemli = pa => pa.islem || pa.yollar?.length || pa.yazilar?.length || pa.delikler?.length;

// --- İş emri ---
const bos = '<span class="ie-bos"></span>';
function kalemBolumu(q, i) {
  const p = q.tasarim, adet = Number(q.adet) || 1;
  const kesim = M.kesimListesi(p), donan = donanim(p), parcalar = cncParcalar(p).filter(islemli);
  const notlar = [...desenUyarilari(p), M.yedekNotu(M.kur(p), p.acilim)].filter(Boolean);
  const gor = (yz, ad, sinif = '') => `<figure${sinif}>${gorunus(p, yz).svg}<figcaption>${ad}, ölçüler cm</figcaption></figure>`;
  return `<section class="ie-kalem">
    <h2>${i + 1}. kalem: ${k(M.tipAdi(p))}, ${k(M.olcu(p))}, ${adet} adet</h2>
    <div class="baski-cizim">${gor('on', 'Önden görünüş', ' class="genis"')}${gor('ust', 'Üstten görünüş')}${gor('sag', 'Yandan görünüş')}</div>
    <h3>Tasarım</h3>${tanim(ozetSatirlari(p))}
    ${yerlesimTablosu(p)}
    <h3>Kesim listesi (bir mobilya için, ${adet} adet üretilecek)</h3>
    ${tablo('Kesim listesi', ['Parça', 'Boy', 'En', 'Kalınlık', 'Adet', 'Malzeme', 'Kenar bandı'], kesim.map(r => [k(parcaAdi(r)), r.boy, r.en, r.kal, r.adet, k(r.malzeme), k(bantYazi(r))]))}
    ${bantToplam(kesim)}
    <h3>Delikli ve desenli parçalar</h3>
    ${parcalar.length ? tablo('Delikli ve desenli parçalar', ['Parça', 'En × boy (mm)', 'Kalınlık', 'Adet', 'İşlem', 'Uyarı'],
      parcalar.map(pa => [k(pa.ad), `${sayi(pa.en, 1)} × ${sayi(pa.boy, 1)}`, sayi(pa.kal, 1), pa.adet, k(parcaOzeti(pa)), k((pa.uyari || []).join(' '))])) : '<p>Delik veya desen işlenecek parça yok.</p>'}
    <h3>Donanım (bir mobilya için)</h3>
    ${donan.length ? tablo('Donanım listesi', ['Parça', 'Ölçü', 'Adet'], donan.map(d => [k(d.ad), k(d.olcu || 'Standart'), d.adet])) : '<p>Hazır alınacak donanım yok.</p>'}
    ${notlar.length ? `<h3>Dikkat edilecekler</h3>${notlar.map(n => `<p>${k(n)}</p>`).join('')}` : ''}
    <h3>Kontrol</h3>
    ${tablo('Kontrol satırları', ['Aşama', 'Yapan', 'İmza', 'Tarih'], ['Kesim', 'Montaj', 'Yüzey', 'Kalite'].map(a => [a, bos, bos, bos]))}
  </section>`;
}
export function isEmriHtml(s) {
  const m = s.musteri, randevu = randevuYazi(s.randevu);
  const notlar = [['Müşteri notu', m.not], ['Atölye notu', s.kesin?.not], ['Müşteri cevabı', s.kesin?.mesaj]].filter(q => q[1]);
  const liste = birlesikKesim(s.kalemler);
  return `<header><b>${k(FIRMA.tam)}</b><span>${tarih(Date.now())}</span></header>
  <h1>İş emri ${k(s.no)}</h1>
  ${tanim([['Müşteri', m.ad], ['İlçe', m.ilce], ['Yerinde ölçü', randevu || 'Randevu yok'], ['Sipariş tarihi', tarih(s.tarih)]])}
  <h3>Notlar</h3>${notlar.length ? notlar.map(([a, n]) => `<p><b>${a}:</b> ${k(n)}</p>`).join('') : '<p>Not yok.</p>'}
  <h3>Plaka özeti (bütün sipariş)</h3>${plakaTablosu(plakaOzeti(liste))}
  ${bantToplam(liste)}
  ${s.kalemler.map(kalemBolumu).join('')}`;
}
// Yazdırma penceresi açılamazsa false döner
export function isEmriYazdir(siparis) {
  return new Promise(bitti => {
    let acildi = false;
    const once = () => { acildi = true; };
    try {
      const html = isEmriHtml(siparis);
      let alan = document.getElementById('baski');
      if (!alan) { alan = document.createElement('div'); alan.id = 'baski'; document.body.append(alan); }
      alan.innerHTML = html;
      document.body.classList.add('baski-var');
      addEventListener('beforeprint', once);
      window.print();
      dokumuBirak();
    } catch (e) { console.error(e); removeEventListener('beforeprint', once); return bitti(false); }
    setTimeout(() => { removeEventListener('beforeprint', once); bitti(acildi); }, 800);
  });
}
