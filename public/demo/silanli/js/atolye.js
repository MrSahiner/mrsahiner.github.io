// Panelde "Atölye dosyaları": parça etiketi, montaj föyü, levha levha kesim dosyası ve kalan levha stoğu. Hepsi siparişin bütünü içindir
import { numarala, siraYazi } from './parca-no.js';
import { levhalar, kalanlar, levhaDxf, levhaSvg, levhaResmi, levhaAdi, stokOner, dizilimImza, damarli } from './levha.js';
import { etiketHtml, ETIKET_BOY } from './etiket.js';
import { montajHtml } from './montaj.js';
import { stok, stokEkle, stokEkleGeri, stokKullan, stokGeriAl, stokSil, stokEnaz } from './depo.js';
import { k, tarih, tablo, yazdirHtml } from './isemri.js';
import { tipAdi, cm } from './mobilya.js';
import { BICAK, MALZEME } from './ayar.js';
import { indir } from './indir.js';

const YAZDIRMA = 'Yazdırma penceresi açılamadı. Tarayıcı menüsündeki Yazdır seçeneğini kullanın.';
const KATMAN = [['LEVHA', 'Levha sınırı, kesilmez'], ['DIS_HAT', 'Parçanın dış kesimi'], ['KESICI_x, CEP_x', 'Oyma, x mm uçla'], ['DELIK_x', 'Boydan delik'], ['DELIK_ARKA_x', 'Arka yüzden delik, levha çevrilince'], ['YAZI', 'Oyulacak yazı'], ['NUMARA', 'Parça numarası ve adet sırası, kesilmez']];
const dosyaAdi = s => String(s).replace(/[^A-Za-z0-9_-]+/g, '-');
const kalanYazi = t => `${k(MALZEME[t.mal].ad)}, ${t.kal} mm`, olcuYazi = t => `${t.boy} × ${t.en} mm`;

function stokListesi(s, no) {
  return s.liste.length ? tablo('Kalan levha stoğu tablosu', ['Levha', 'Ölçüsü (boy × en)', 'Nereden', 'Durum', 'İşlem'], s.liste.map(t => [kalanYazi(t), `${olcuYazi(t)}${damarli(t.mal) ? '<br><span class="soluk">damar boy yönünde</span>' : ''}`, `${k(t.siparis)}, ${tarih(t.tarih)}`, t.kullanim ? `${k(t.kullanim.no)} siparişinde${t.kullanim.no === no ? ' (bu sipariş)' : ''}` : 'Boşta',
    t.kullanim ? `<button type="button" class="btn bos" data-at="geri" data-id="${k(t.id)}">Kullanımı geri al</button>` : `<button type="button" class="btn bos yon-tehlike" data-at="sil" data-id="${k(t.id)}">Stoktan sil</button>`])) : '<p class="soluk">Stokta kalan levha yok.</p>';
}
// x: sipariş (yoksa yalnız stok listesi). ikiAsamali: paneldeki iki dokunuşlu silme onayı
export function atolyeCiz(el, x, { ikiAsamali, yenile = () => {} }, mesaj = '', odak = false) {
  const s = stok(), N = x && numarala(x.kalemler), onayli = x ? s.liste.filter(t => t.kullanim?.no === x.no) : [], L = x ? levhalar(N, onayli) : [], bos = L.map(l => kalanlar(l, s.enaz)), kalan = L.flatMap((l, i) => bos[i].map(q => ({ mal: l.mal, kal: l.kal, boy: q.boy, en: q.en })));
  const ekli = x && Object.hasOwn(s.eklenen, x.no), eski = ekli && s.eklenen[x.no] !== dizilimImza(L), oneri = x && !ekli ? stokOner(N, s.liste.filter(t => !t.kullanim && t.siparis !== x.no), onayli).slice(0, 8) : [], boy = el.querySelector('#at-boy')?.value || 'a24', acik = el.querySelector('.at-stok')?.open, sigmaz = L.flatMap(l => l.sigmayan.map(q => [l, q]));
  el.innerHTML = `<h3>Atölye dosyaları</h3>
    ${x ? `<p class="kucuk soluk">Bütün sipariş içindir. Parça numarası kesim listesi, etiket, montaj föyü ve levha dosyasında aynıdır; harf (7A, 7B) ölçüsü aynı ama deliği ya da deseni farklı parçaları ayırır.</p>
    <h4>Parça etiketi ve montaj föyü</h4>
    <div class="yon-indir at-sira"><div class="alan"><label for="at-boy">Etiket ölçüsü</label><select id="at-boy">${Object.entries(ETIKET_BOY).map(([a, b]) => `<option value="${a}"${a === boy ? ' selected' : ''}>${b.ad}</option>`).join('')}</select></div>
      <button type="button" class="btn bos" data-at="etiket">${N.parcalar.length} etiketi yazdır</button>${x.kalemler.map((q, i) => `<button type="button" class="btn bos" data-at="foy" data-foy="${i}">Montaj föyünü yazdır${x.kalemler.length > 1 ? ` (${i + 1}. kalem, ${k(tipAdi(q.tasarim))})` : ''}</button>`).join('')}</div>
    <p class="kucuk soluk">Etikette müşteri bilgisi yoktur. Yazdırırken ölçek yüzde 100, kenar boşluğu “yok” ya da “varsayılan” olmalı.</p>
    <h4>Levha kesim dosyaları</h4>
    <p class="kucuk soluk">Dosya aşağıdaki çizimin aynısıdır. Parçalar arasında ${BICAK} mm kesici payı vardır; levha kenarında ayrıca tıraş payı bırakılmamıştır. Kesik çizgili yerler kalan levhadır.</p>
    ${sigmaz.length ? `<p class="not kotu">Levhaya sığmayan parça var, dosyada yer almaz: ${sigmaz.map(([l, q]) => `${siraYazi(q.parca)} ${k(q.ad)} ${q.boy} × ${q.en} mm (levha ${l.olcu.boy} × ${l.olcu.en})`).join('; ')}. Bu parçayı iki parçadan yapın ya da daha büyük levha kullanın.</p>` : ''}
    ${L.length ? `<div class="yon-plakalar at-levhalar">${L.map((l, i) => `<figure class="yon-plaka${l.stok ? ' at-stoktan' : ''}">${levhaResmi(l, bos[i])}<figcaption class="kucuk">${k(levhaAdi(l))}, ${l.olcu.boy} × ${l.olcu.en} mm, ${l.parcalar.length} parça, doluluk %${Math.round(l.doluluk * 100)}</figcaption>
      ${l.parcalar.length ? `<div class="yon-satir-dugme">${['dxf', 'svg'].map(t => `<button type="button" class="btn bos" data-at="${t}" data-levha="${i}" aria-label="${k(levhaAdi(l))}, ${t.toUpperCase()} indir">${t.toUpperCase()}</button>`).join('')}</div>` : ''}</figure>`).join('')}</div>
    <details class="yon-ac"><summary>Dosyadaki katmanlar</summary><dl class="kucuk">${KATMAN.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details>` : '<p class="soluk">Levhadan kesilecek parça yok.</p>'}` : ''}
    <h4>Kalan levha</h4>
    ${x ? `${oneri.length ? `<p class="kucuk">Stokta bu siparişe yarayan kalan var. Onayladığınız parça önce kullanılır; müşterinin fiyatı değişmez.</p>
      <ul class="at-oneri">${oneri.map(o => `<li><span><b>${kalanYazi(o.stok)}, ${olcuYazi(o.stok)}</b><br><span class="kucuk soluk">${o.parca} parça sığar, doluluk %${Math.round(o.doluluk * 100)}${o.levha[1] < o.levha[0] ? `; yeni levha ${o.levha[0]} yerine ${o.levha[1]}` : '; levha sayısı aynı kalır'}</span></span><button type="button" class="btn bos" data-at="kullan" data-id="${k(o.stok.id)}">Bu siparişte kullan</button></li>`).join('')}</ul>` : ''}
    <form class="yon-olcu at-enaz" novalidate><p class="kucuk soluk">Varsayım: bundan küçük artık stoğa değmez.</p><div class="yon-alanlar">${[['kisa', 'En az kısa kenar (cm)'], ['uzun', 'En az uzun kenar (cm)']].map(([a, ad]) => `<div class="alan"><label for="at-${a}">${ad}</label><input id="at-${a}" inputmode="decimal" autocomplete="off" value="${cm(s.enaz[a]).replace(/\./g, '')}"></div>`).join('')}</div><button class="btn bos">Ölçüyü uygula</button></form>
    <p>${kalan.length ? `Bu siparişten ${kalan.length} parça kalıyor: ${kalan.map(t => `${kalanYazi(t)}, ${olcuYazi(t)}`).join('; ')}.` : 'Bu siparişten stoğa değecek büyüklükte parça kalmıyor.'}</p>
    ${eski ? '<p class="not kotu">Sipariş, kalanı stoğa eklendikten sonra değişmiş. Levhalar kesilmediyse eklemeyi geri alıp yeniden ekleyin.</p>' : ''}
    <div class="yon-dugmeler">${ekli ? '<button type="button" class="btn bos" data-at="ekle-geri">Stoğa eklemeyi geri al</button>' : kalan.length ? '<button type="button" class="btn" data-at="ekle">Kalanı stoğa ekle</button>' : ''}</div>` : ''}
    <p class="kucuk" role="status" id="at-bilgi" tabindex="-1">${k(mesaj)}</p>
    <details class="yon-ac at-stok"${acik || !x ? ' open' : ''}><summary>Kalan levha stoğu (${s.liste.filter(t => !t.kullanim).length} boşta, ${s.liste.filter(t => t.kullanim).length} kullanımda)</summary>${stokListesi(s, x?.no)}</details>`;
  if (odak) el.querySelector('#at-bilgi').focus();
  const bilgi = t => { el.querySelector('#at-bilgi').textContent = t; }, yeniden = (hata, tamam) => { atolyeCiz(el, x, { ikiAsamali, yenile }, hata || tamam, true); if (!hata) yenile(); }, bas = async (html, sinif) => { bilgi(''); if (!await yazdirHtml(html, sinif)) bilgi(YAZDIRMA); };
  const IS = {
    etiket: () => bas(etiketHtml(N, x.no, el.querySelector('#at-boy').value)), foy: b => bas(montajHtml(N, x.no, +b.dataset.foy)),
    dxf: b => { const l = L[b.dataset.levha]; indir(`${x.no}-levha${+b.dataset.levha + 1}-${dosyaAdi(l.mal)}-${dosyaAdi(l.kal)}mm.dxf`, levhaDxf(l), 'application/dxf'); },
    svg: b => { const l = L[b.dataset.levha]; indir(`${x.no}-levha${+b.dataset.levha + 1}-${dosyaAdi(l.mal)}-${dosyaAdi(l.kal)}mm.svg`, levhaSvg(l), 'image/svg+xml'); },
    ekle: () => yeniden(stokEkle(x.no, kalan, dizilimImza(L)), `${kalan.length} parça stoğa eklendi.`), 'ekle-geri': () => yeniden(stokEkleGeri(x.no), 'Ekleme geri alındı.'),
    kullan: b => yeniden(stokKullan(b.dataset.id, x.no), 'Kalan parça bu siparişe ayrıldı. Levha dosyaları yeniden dizildi.'), geri: b => yeniden(stokGeriAl(b.dataset.id), 'Kullanım geri alındı, parça yeniden boşta.'),
  };
  el.querySelectorAll('[data-at]').forEach(b => b.dataset.at === 'sil' ? ikiAsamali(b, () => yeniden(stokSil(b.dataset.id), 'Parça stoktan silindi.')) : b.onclick = () => IS[b.dataset.at](b));
  const f = el.querySelector('.at-enaz'); if (f) f.onsubmit = e => { e.preventDefault(); const [kisa, uzun] = ['kisa', 'uzun'].map(a => { const v = f.querySelector('#at-' + a).value.trim().replace(',', '.'); return v ? Math.round(Number(v) * 10) : NaN; }), h = stokEnaz({ kisa, uzun }); h ? bilgi(h) : yeniden('', 'En küçük ölçü kaydedildi.'); };
}
