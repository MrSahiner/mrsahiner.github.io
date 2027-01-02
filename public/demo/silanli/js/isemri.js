// Atölye iş emri ve panelle ortak kullanılan liste yardımcıları
import { kenarSatirlari } from './tabla-kenar.js';
import * as M from './mobilya.js';
import { FIRMA, MALZEME } from './ayar.js';
import { gorunus, donanim } from './cizim.js';
import { ekSatirlari } from './ekler.js';
import { ayakModel } from './ayak.js';
import { KULP, KULP_RENK, kulpAyari } from './kulp.js';
import { bolmeler, egik, kullanimNotlari, ortakYan, sekilYol, sinirlar } from './serbest-model.js';
import { kavisListe, koseListe, aciYazi } from './kenar.js';
import { cncParcalar } from './cnc.js';
import { numarala, birlesikKesim } from './parca-no.js';
import { levhalar } from './levha.js';
import { duvarBolumu } from './duvar-cizim.js';
import { dokumuBirak, kolonOzeti } from './yazdir.js';
import { koseNotlari, birlesmeSirasi } from './kose.js';

export const k = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const tarih = t => new Date(t).toLocaleDateString('tr-TR');
export const sayi = (v, b = 0) => (Number(v) || 0).toLocaleString('tr-TR', { maximumFractionDigits: b });
export const kucukHarf = s => String(s ?? '').toLocaleLowerCase('tr');
export const YENIDEN_ONAY = 'Tasarım değişti, yeniden onay gerekli';
export const onayYazi = s => s.onay && s.kesin?.cevap === 'onay' ? `Çizim ve fiyat ${tarih(s.onay.tarih)} tarihinde onaylandı` : '';
export const masaMi = p => p.tip === 'masa' || p.tip === 'smasa';
export const randevuYazi = r => r?.gun ? `${new Date(r.gun + 'T00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}, saat ${r.saat || 'belirtilmemiş'}` : '';
export const desenUyarilari = p => [...new Set([...M.desenUyari(p), ...M.malzemeUyari(p), ...kullanimNotlari(p)])]; // devrilme ve sarkma da atölyeye ulaşır
// Yatay kayan tablo; hücreler hazır (kaçışlı) HTML olarak verilir
export const tablo = (etiket, basliklar, satirlar) => `<div class="yon-tablo" tabindex="0" role="region" aria-label="${k(etiket)}"><table>
  <thead><tr>${basliklar.map(b => `<th scope="col">${b}</th>`).join('')}</tr></thead>
  <tbody>${satirlar.map(r => `<tr>${r.map(h => `<td>${h}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export const tanim = a => `<dl>${a.map(([b, c]) => `<dt>${b}</dt><dd>${k(c || 'Yok')}</dd>`).join('')}</dl>`;

// --- Tasarım özeti ---
const AYAK = { baza: 'Baza', metal: 'Metal', ahsap: 'Ahşap', tekerlek: 'Tekerlekli, ikisi frenli' };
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
      ['Kapak açılışı', M.ACILIM[p.acilim || 'mentese']], ['Kapak stili', M.KAPAKLAR[p.kapak]], ...(M.kapakDokumu(p) ? [['Kapak yüzleri', M.kapakDokumu(p)]] : []),
      ['Kapak kulpu', kulpYazi(p, 'kapak')],
      ...(tipler.includes('cekmece') ? [['Çekmece yüzeyi', M.KAPAKLAR[M.cekmeceYuzeyi(p)]], ['Çekmece kulpu', kulpYazi(p, 'cekmece')]] : []),
      ...(p.mentese && M.donanimAdedi(M.kur(p)).mentese ? [['Menteşe', M.MENTESE[p.mentese]]] : []), ...(p.ray && M.donanimAdedi(M.kur(p)).ray ? [['Çekmece rayı', M.RAY_TURU[p.ray]]] : []),
      ...(ozel ? [['Özel kulp', `${ozel} kapakta özel kulp`]] : []),
      ['Ayak', AYAK[p.ayak]]]),
    ...kolonOzeti(p), ...ekSatirlari(p, M.kur(p)),
    ...(p.yazi ? [['CNC yazı', p.yazi]] : []),
  ];
}

// Serbest dolapta modül, serbest masada ayak konumları
export function yerlesimTablosu(p) {
  if (p.tip === 'sdolap') {
    const birlik = p.moduller.some(m => m.birlik), sol = Math.min(...p.moduller.map(m => m.x)), yan = ortakYan(p), yanYaz = q => [['sol', q.sol], ['sağ', q.sag]].filter(a => a[1] !== undefined).map(([a, i]) => `${a} yan ${i + 1}. modülde`).join(', ') || 'İki yan kendinde';
    return `<h4>Modüller</h4>
      <p class="kucuk soluk">Ölçüler mm. Soldan ölçüsü en soldaki modüle göredir. Raf yüksekliği, modül tabanından rafın alt yüzüne kadardır.${p.tekPanel ? ' Bitişik modüller tek yan panel paylaşır: “sol yan 1. modülde” yazan modülün sol paneli ayrıca kesilmez.' : ''}${birlik ? ' “Gövde” sütununda aynı harfi taşıyan satırlar tek gövdedir: aralarında yan panel yoktur, aynı hizadaki üst tabla, taban ve raflar tek parça kesilir. Kesin boylar kesim listesindedir.' : ''}${p.moduller.some(egik) ? ' Eğimli üst tablanın uçları ile yan panellerin üstü tabloda yazan eğim açısında pahlı kesilir; yan panel boyu uzun yüze göredir.' : ''}</p>
      ${tablo('Modül tablosu', ['Sıra', 'Soldan (x)', 'Yerden (y)', 'Genişlik', 'Yükseklik', 'Derinlik', 'Raf yükseklikleri', 'Malzeme', 'Açılış', ...(p.tekPanel ? ['Yan panel'] : []), ...(birlik ? ['Gövde'] : [])],
        p.moduller.map((m, i) => [i + 1, Math.round(m.x - sol), Math.round(m.y), Math.round(m.g),
          egik(m) ? `sol ${Math.round(m.h)}, sağ ${Math.round(m.h2)}, eğim ${(Math.atan2(Math.abs(m.h2 - m.h), m.g) * 180 / Math.PI).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}°` : Math.round(m.h), Math.round(m.d),
          k(bolmeler(p, m).slice(0, -1).map(b => Math.round(b.y + b.h)).join(', ') || 'Raf yok'),
          k(`${MALZEME[m.malzeme || p.malzeme]?.ad}, kapak ${MALZEME[m.kapakMalzeme || p.kapakMalzeme || p.malzeme]?.ad}`),
          k(m.hucre.includes(1) ? M.ACILIM[m.acilim || p.acilim || 'mentese'] : 'Kapaksız'), ...(p.tekPanel ? [yanYaz(yan[i])] : []), ...(birlik ? [m.birlik ? `Birleşik ${String.fromCharCode(64 + m.birlik)}` : 'Ayrı'] : [])]))}`;
  }
  if (p.tip === 'smasa') {
    const b = sinirlar(sekilYol(p.kose));
    const kv = kavisListe(p.kose), v = Math.round;
    return `${kv.length ? `<h4>Kavisli kenarlar</h4>
      <p class="kucuk soluk">Kenar numaraları üstten görünüşteki numaralarla aynıdır. Kiriş köşeden köşeyedir, köşe yuvarlaması düşülmemiştir. mm.</p>
      ${tablo('Kavisli kenarlar tablosu', ['Kenar', 'Kiriş', 'Derinlik', 'Yön', 'Yarıçap', 'Yay boyu'], kv.map(q => [q.no, v(q.c), v(Math.abs(q.h)), q.h > 0 ? 'dışa' : 'içe', v(q.R), v(q.boy)]))}` : ''}<h4>Köşeler</h4>
      <p class="kucuk soluk">Yuvarlatılmadan önceki köşe noktası, tablanın sol arka köşesine göre; x sağa, y öne doğru, mm. İç açı köşeden köşeye düz kirişler arasındadır; kavis ve yuvarlama açıyı değiştirmez.</p>
      ${tablo('Köşeler tablosu', ['Köşe', 'x', 'y', 'İç açı', 'Yuvarlaklık'], koseListe(p.kose).map(q => [q.no, v(q.x - b.x0), v(q.y - b.y0), aciYazi(q.aci), q.r ? v(q.r) + (q.tam ? ' (tam yuvarlak)' : '') : 'Yok']))}<h4>Ayak konumları</h4>
      <p class="kucuk soluk">Ayak merkezi, tablanın sol arka köşesine göre. x sağa, y öne doğru, mm.</p>
      ${tablo('Ayak konumları tablosu', ['Ayak', 'x', 'y'], p.ayaklar.map((a, i) => [i + 1, Math.round(a.x - b.x0), Math.round(a.y - b.y0)]))}`;
  }
  return '';
}

// --- Kesim listesi ---
export const parcaAdi = r => r.masif ? `${r.ad} (masif)` : r.yol ? `${r.ad} (şekilli kesim)` : r.ad;
export const bantYazi = r => String(r.bant || '') || 'Yok';
// L rafın görünen iki ön kenarı: içe dönen köşeye bağlı kenarlar
function icKose(l) {
  const n = l.length, don = i => { const [a, b, c] = [l[(i + n - 1) % n], l[i], l[(i + 1) % n]]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); }, yon = Math.sign(l.reduce((t, _, i) => t + don(i), 0)), i = l.findIndex((_, i) => don(i) * yon < 0), b = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]);
  return i < 0 ? 0 : b(l[(i + n - 1) % n], l[i]) + b(l[i], l[(i + 1) % n]);
}
// Bir parçanın bantlanacak kenar boyu (mm). Değerler mobilya.js'teki bantYeri ile aynıdır.
export function bantMm(r) {
  if (r.bant === 'Ön kenar') return r.bantBoy || r.boy; // ön kenar damar yönündedir
  if (r.bant === 'İç köşe, iki kenar' && r.yol) return icKose(r.yol);
  if (r.bant === 'Bütün çevre' && r.yol) return r.yol.reduce((t, a, i) => { const b = r.yol[(i + 1) % r.yol.length]; return t + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
  return r.bant ? 2 * (r.boy + r.en) : 0; // Dört kenar
}
export const bantMetre = l => l.reduce((t, r) => t + bantMm(r) * r.adet, 0) / 1000;
export const bantToplam = l => `<p class="kucuk">Toplam kenar bandı yaklaşık ${sayi(bantMetre(l), 1)} m. Fire payı eklenmemiştir.</p>`;

export { birlesikKesim };
export function birlesikCam(kalemler) { // siparişin cam ve ayna ölçüleri, adetle çarpılır
  const L = new Map();
  for (const q of kalemler) for (const r of M.camListesi(q.tasarim)) { const { adet, ...o } = r, a = JSON.stringify(o), n = adet * (Number(q.adet) || 1); L.has(a) ? L.get(a).adet += n : L.set(a, { ...o, adet: n }); }
  return [...L.values()].sort((a, b) => a.tur.localeCompare(b.tur, 'tr') || b.boy - a.boy);
}
export const CAM_BASLIK = ['Parça', 'Boy (mm)', 'En (mm)', 'Kalınlık (mm)', 'Adet', 'Tür', 'Not'];
export const camSatir = r => [r.ad, r.boy, r.en, r.kal, r.adet, r.tur, r.not];
export const camTablosu = (l, baslik, h = 'h3') => l.length ? `<${h}>${baslik}</${h}>${tablo('Cam ve ayna siparişi tablosu', CAM_BASLIK, l.map(r => camSatir(r).map(v => typeof v === 'string' ? k(v) : v)))}` : ''; // cam ve ayna yoksa hiç görünmez
// Plaka sayısı: birleşik parçalar, mobilya.js'teki yerleşimle
export const plakaOzeti = liste => M.yerlestir(liste).map(({ ad, plaka, plakalar: l }) => ({ ad, olcu: `${plaka.boy} × ${plaka.en}`, plaka: l.length, parca: l.reduce((t, q) => t + q.parcalar.length, 0), doluluk: l.reduce((t, q) => t + q.doluluk, 0) / l.length }));
// Stoktan kalan levha kullanılıyorsa: önce onlar, sonra yeni levhalar
export function stokluPlaka(l) {
  const g = new Map(); for (const L of l) { const a = `${L.ad}|${L.olcu.boy} × ${L.olcu.en}|${L.stok ? 1 : ''}`, e = g.get(a) || g.set(a, { ad: L.ad + (L.stok ? ', stoktan kalan' : ''), olcu: `${L.olcu.boy} × ${L.olcu.en}`, plaka: 0, parca: 0, doluluk: 0 }).get(a); e.plaka++; e.parca += L.dolu.length; e.doluluk += L.doluluk; }
  return plakaTablosu([...g.values()].map(e => ({ ...e, doluluk: e.doluluk / e.plaka })));
}
export const plakaTablosu = l => l.length ? tablo('Plaka sayısı tablosu', ['Levha', 'Ölçüsü (mm)', 'Plaka', 'Parça', 'Ortalama doluluk'],
  l.map(g => [k(g.ad), g.olcu, g.plaka, g.parca, `%${Math.round(g.doluluk * 100)}`])) : '<p class="soluk">Plakadan kesilecek parça yok.</p>';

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
const islemli = pa => pa.islem || pa.yollar?.length || pa.yazilar?.length || pa.delikler?.length || pa.uyari?.length;

// --- İş emri ---
function kenarBolumu(p) {
  const h = M.kur(p).parcalar.find(s => s.kenar)?.kenar, l = kenarSatirlari(h, MALZEME[p.malzeme]);
  return l.length ? `<h3>Tabla kenar işlemi</h3>${tanim(l)}` : '';
}
const bos = '<span class="ie-bos"></span>';
function kalemBolumu(q, i, N) {
  const p = q.tasarim, adet = Number(q.adet) || 1;
  const kesim = M.kesimListesi(p), donan = donanim(p), parcalar = cncParcalar(p).filter(islemli);
  const notlar = [...new Set([...desenUyarilari(p), M.yedekNotu(M.kur(p)), ...(p.kosede ? koseNotlari(p).map(q => q.t) : [])])].filter(Boolean);
  const gor = (yz, ad, sinif = '') => `<figure${sinif}>${gorunus(p, yz).svg}<figcaption>${ad}, ölçüler cm</figcaption></figure>`;
  return `<section class="ie-kalem">
    <h2>${i + 1}. kalem: ${k(M.tipAdi(p))}, ${k(M.olcu(p))}, ${adet} adet</h2>
    <div class="baski-cizim">${gor('on', 'Önden görünüş', ' class="genis"')}${gor('ust', 'Üstten görünüş')}${gor('sag', 'Yandan görünüş')}</div>
    <h3>Tasarım</h3>${tanim(ozetSatirlari(p))}
    ${yerlesimTablosu(p)}
    ${duvarBolumu(p, { tablo, tanim })}
    ${p.kosede ? `<h3>Köşede birleştirme sırası</h3><ol>${birlesmeSirasi(p).map(t => `<li>${k(t)}</li>`).join('')}</ol>` : ''}
    <h3>Kesim listesi (bir mobilya için, ${adet} adet üretilecek)</h3>
    ${tablo('Kesim listesi', ['No', 'Parça', 'Boy', 'En', 'Kalınlık', 'Adet', 'Malzeme', 'Kenar bandı'], kesim.map(r => [N.no(r), k(parcaAdi(r)), r.boy, r.en, r.kal, r.adet, k(r.malzeme), k(bantYazi(r))]))}
    ${bantToplam(kesim)}
    ${camTablosu(M.camListesi(p), 'Cam ve ayna siparişi (bir mobilya için)')}
    ${kenarBolumu(p)}<h3>Delikli ve desenli parçalar</h3>
    ${parcalar.length ? tablo('Delikli ve desenli parçalar', ['No', 'Parça', 'En × boy (mm)', 'Kalınlık', 'Adet', 'İşlem', 'Uyarı'],
      parcalar.map(pa => [N.cncEtiket(pa, i), k(pa.ad), `${sayi(pa.en, 1)} × ${sayi(pa.boy, 1)}`, sayi(pa.kal, 1), pa.adet, k(parcaOzeti(pa)), k((pa.uyari || []).join(' '))])) : '<p>Delik veya desen işlenecek parça yok.</p>'}
    <h3>Donanım (bir mobilya için)</h3>
    ${donan.length ? tablo('Donanım listesi', ['Parça', 'Ölçü', 'Adet'], donan.map(d => [k(d.ad), k(d.olcu || 'Standart'), d.adet])) : '<p>Hazır alınacak donanım yok.</p>'}
    ${notlar.length ? `<h3>Dikkat edilecekler</h3>${notlar.map(n => `<p>${k(n)}</p>`).join('')}` : ''}
    <h3>Kontrol</h3>
    ${tablo('Kontrol satırları', ['Aşama', 'Yapan', 'İmza', 'Tarih'], ['Kesim', 'Montaj', 'Yüzey', 'Kalite'].map(a => [a, bos, bos, bos]))}
  </section>`;
}
// stokta: bu siparişte kullanılması onaylanmış kalan levhalar
export function isEmriHtml(s, stokta = []) {
  const m = s.musteri, randevu = randevuYazi(s.randevu);
  const notlar = [['Müşteri notu', m.not], ['Atölye notu', s.kesin?.not], ['Müşteri cevabı', s.kesin?.mesaj]].filter(q => q[1]);
  const N = numarala(s.kalemler), liste = N.satirlar;
  return `<header><b>${k(FIRMA.tam)}</b><span>${tarih(Date.now())}</span></header>
  <h1>İş emri ${k(s.no)}</h1>
  ${tanim([['Müşteri', m.ad], ['İlçe', m.ilce], ['Yerinde ölçü', randevu || 'Randevu yok'], ['Sipariş tarihi', tarih(s.tarih)]])}
  ${s.tasarimDegisti ? `<p><b>${YENIDEN_ONAY}.</b></p>` : onayYazi(s) ? `<p><b>${onayYazi(s)}.</b></p>` : ''}
  <h3>Notlar</h3>${notlar.length ? notlar.map(([a, n]) => `<p><b>${a}:</b> ${k(n)}</p>`).join('') : '<p>Not yok.</p>'}
  ${Array.isArray(s.sigar) && s.sigar.length ? `<h3>Taşıma yolu (müşterinin yazdığı ölçüler, ön hesap)</h3><ul>${s.sigar.slice(0, 20).map(t => `<li>${k(String(t).slice(0, 300))}</li>`).join('')}</ul>` : ''}
  <h3>Plaka özeti (bütün sipariş)</h3>${stokta.length ? stokluPlaka(levhalar(N, stokta)) : plakaTablosu(plakaOzeti(liste))}
  ${bantToplam(liste)}
  ${camTablosu(birlesikCam(s.kalemler), 'Cam ve ayna siparişi (bütün sipariş)')}
  ${s.kalemler.map((q, i) => kalemBolumu(q, i, N)).join('')}`;
}
export const isEmriYazdir = (siparis, stokta) => { let html; try { html = isEmriHtml(siparis, stokta); } catch (e) { console.error(e); return Promise.resolve(false); } return yazdirHtml(html); };
// Verilen içeriği #baski alanında yazdırır. Yazdırma penceresi açılamazsa false döner
export function yazdirHtml(html) {
  return new Promise(bitti => {
    let acildi = false;
    const once = () => { acildi = true; };
    try {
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
