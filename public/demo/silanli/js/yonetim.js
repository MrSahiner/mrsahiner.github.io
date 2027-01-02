// Atölye paneli: siparişler, yapılan işler, teklif istekleri ve fiyatlar
import { siparisler, siparisGecerli, onayGecerli, durumYaz, siparisSil, siparisGuncelle, kesinGonder, kalemTasarim, ekIsler, isEkle, isGuncelle, isSil, teklifler, teklifYaz, teklifSil, yorumOnay, yorumSil, stok, stokGecerli } from './depo.js';
import { numuneTemiz, yorumTemiz, yildiz, TESLIM } from './guven.js';
import * as KAYIT from './liste.js';
import { onResim } from './resim.js';
import { temizKayit, temizTasarim } from './dogrula.js';
import { duvarBolumu, duvarKisa } from './duvar-cizim.js';
import { ACILIM, KAPAKLAR, TIPLER, tipAdi, kur, kesimListesi, yerlestir, fiyat, kalemHtml, camListesi, siraSiniri, tl, olcu, cm } from './mobilya.js';
import { duzelt } from './dolap.js';
import { DURUMLAR, MALZEME, tarifeListe, tarifeYaz, tarifeUygula } from './ayar.js';
import { gorunus, donanim } from './cizim.js';
import { KULP } from './kulp.js';
import { YUZEY, DESEN_RENK, desenAdi, desenUzunluk, dolular, merkezi, kopyaYerleri } from './desen.js';
import { cncParcalar, cncDxf, cncSvg } from './cnc.js';
import { numarala } from './parca-no.js';
import { levhalar } from './levha.js';
import { atolyeCiz } from './atolye.js';
import { indir } from './indir.js';
import { k, tarih, sayi, kucukHarf, masaMi, randevuYazi, desenUyarilari, tablo, tanim, ozetSatirlari, yerlesimTablosu, birlesikCam, camTablosu, camSatir, CAM_BASLIK,
  parcaAdi, bantYazi, bantToplam, plakaOzeti, stokluPlaka, plakaTablosu, parcaOzeti, isEmriYazdir, YENIDEN_ONAY, onayYazi } from './isemri.js';

// Başka sekmede yapılan değişiklikleri açık panele taşır; dinleyici bir kez bağlanır
let acikPanel = null, dinliyor = false;
const yaziliyor = kok => {
  const a = document.activeElement;
  if (a && kok.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
  // Odak ayrılmış olsa da kaydedilmemiş yazı silinmesin
  return [...kok.querySelectorAll('input, textarea')].some(g => !g.readOnly && g.id !== 'yon-ara' && (g.type === 'file' ? g.files?.length : g.value !== g.defaultValue));
};
function depoDegisti(e) {
  if (e.key !== null && !['sln-siparis', 'sln-teklif', 'sln-tarife', 'sln-stok'].includes(e.key)) return;
  if (e.key === null || e.key === 'sln-tarife') tarifeUygula(); // panel sonra açılınca eski fiyat kalmasın
  const d = acikPanel;
  if (!d || !d.kok.isConnected || document.body.dataset.gor !== 'panel') return;
  if (yaziliyor(d.kok)) d.bekleyen(); else d.yenile(e.key);
}

export function yonetimCiz(kok) {
  const BOLUM = ['Siparişler', 'Yapılan işler', 'Teklif istekleri', 'Fiyatlar'];
  kok.classList.add('yon');
  kok.innerHTML = `<div class="kap">
    <h1>Atölye paneli</h1>
    <p class="soluk kucuk">Demo panelidir. Gerçek sürümde parola ile girilir; buradaki kayıtlar yalnızca bu tarayıcıda durur.</p>
    <div class="yon-sekmeler" role="tablist" aria-label="Panel bölümleri">${BOLUM.map((ad, i) => `<button type="button" role="tab" id="yon-s${i}" aria-controls="yon-p${i}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''}>${ad}</button>`).join('')}</div>
    <div role="status" class="yon-yenile"><button type="button" class="btn" hidden>Yeni kayıt var, yenileyin</button></div>
    ${BOLUM.map((_, i) => `<div role="tabpanel" id="yon-p${i}" aria-labelledby="yon-s${i}"${i ? ' hidden' : ''}></div>`).join('')}
  </div>`;
  const sekmeler = [...kok.querySelectorAll('[role=tab]')], n = sekmeler.length;
  const sec = i => sekmeler.forEach((s, j) => {
    s.setAttribute('aria-selected', i === j);
    s.tabIndex = i === j ? 0 : -1;
    kok.querySelector('#yon-p' + j).hidden = i !== j;
  });
  sekmeler.forEach((s, i) => {
    s.onclick = () => sec(i);
    s.onkeydown = e => {
      const j = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault(); sec(j); sekmeler[j].focus();
    };
  });
  const siparisYenile = siparisBolumu(kok.querySelector('#yon-p0'));
  const isYenile = isBolumu(kok.querySelector('#yon-p1'));
  const teklifYenile = teklifBolumu(kok.querySelector('#yon-p2'), okunmamis => { sekmeler[2].textContent = okunmamis ? `${BOLUM[2]} (${okunmamis} okunmamış)` : BOLUM[2]; });
  const fiyatYenile = fiyatBolumu(kok.querySelector('#yon-p3'), siparisYenile);
  const yenileDugme = kok.querySelector('.yon-yenile button');
  const yenile = anahtar => {
    const hepsi = !anahtar;
    if (hepsi || anahtar === 'sln-siparis' || anahtar === 'sln-tarife' || anahtar === 'sln-stok') siparisYenile();
    if (hepsi || anahtar === 'sln-teklif') teklifYenile();
    if (hepsi || anahtar === 'sln-tarife') fiyatYenile();
    if (hepsi) { isYenile(); yenileDugme.hidden = true; }
  };
  yenileDugme.onclick = () => { yenile(); sekmeler.find(s => s.tabIndex === 0)?.focus(); };
  yedekBolumu(kok.querySelector('#yon-p0'), () => { tarifeUygula(); yenile(); });
  acikPanel = { kok, yenile, bekleyen: () => { yenileDugme.hidden = false; } };
  if (!dinliyor) { dinliyor = true; addEventListener('storage', depoDegisti); }
}

// İlk tıkta onay ister, ikincide uygular; odak ayrılınca vazgeçer
function ikiAsamali(dugme, uygula, onayYazisi = 'Silmeyi onayla') {
  const ilk = dugme.textContent;
  let onay = false;
  const geri = () => { onay = false; dugme.textContent = ilk; };
  dugme.onclick = () => {
    if (onay) { geri(); return uygula(); }
    onay = true; dugme.textContent = onayYazisi; dugme.focus();
  };
  dugme.onblur = geri;
}

// Stoktan kalan levha kullanan sipariş silinirken bilinmesi gereken
const stokNotu = no => { const n = stok().liste.filter(t => t.kullanim?.no === no).length; return n ? `<p class="kucuk">Bu siparişte stoktan ${n} kalan levha kullanılıyor. Sipariş silinince stokta boşa çıkar; levhayı kestiyseniz stoktan da silin.</p>` : ''; };

// Telefonu arama ve WhatsApp biçimine çevirir: 0(5xx), 90, 0090 veya başsız yazım
function telefonBag(ham) {
  let r = String(ham ?? '').replace(/\D/g, '').replace(/^00/, '');
  if (r.length === 11 && r[0] === '0') r = '90' + r.slice(1);
  else if (r.length === 10 && r[0] !== '0') r = '90' + r;
  const gecerli = /^90\d{10}$/.test(r);
  if (!gecerli && r.length < 7) return '';
  return `<div class="yon-dugmeler yon-ara-bag"><a class="btn bos" href="tel:${gecerli ? '+' : ''}${r}">Telefonla ara</a>${gecerli ? `<a class="btn bos" href="https://wa.me/${r}" target="_blank" rel="noopener">WhatsApp ile yaz</a>` : ''}</div>`;
}
const cevapYazi = x => x.tasarimDegisti && !x.kesin ? 'Yeniden onay gerekli' : !x.kesin ? '' : !x.kesin.cevap ? 'Cevap bekliyor' : x.kesin.cevap === 'onay' ? 'Fiyat onaylandı' : 'Değişiklik istedi';
function kesinDurum(x) {
  const q = x.kesin, yeniden = x.tasarimDegisti ? `<p class="not kotu">${YENIDEN_ONAY}.</p>` : '';
  if (!q) return yeniden || '<p class="not">Henüz kesin fiyat gönderilmedi.</p>';
  if (q.cevap === 'onay') return `${onayYazi(x) ? `<p class="not">${onayYazi(x)}.</p>` : ''}<p class="not">Müşteri ${k(tl(q.tutar))} tutarını onayladı (${tarih(q.cevapTarih)}).</p>`;
  if (q.cevap === 'degisiklik') return `<p class="not kotu">Müşteri değişiklik istedi (${tarih(q.cevapTarih)}): ${k(q.mesaj || 'Mesaj yazılmamış.')}</p>`;
  return `${yeniden}<p class="not">Cevap bekleniyor. ${k(tl(q.tutar))}, gönderim tarihi ${tarih(q.tarih)}.</p>`;
}
const yorumBekliyor = x => !!x.yorum?.izin && x.yorum.onay === undefined && x.durum === 4;
function yorumHtml(x) {
  const y = x.yorum; if (!y) return '';
  const hal = !y.izin ? 'Yayın izni yok, sitede gösterilemez.' : y.onay === true ? (x.durum === 4 ? 'Ana sayfada yayında.' : 'Onaylı; sipariş “Teslim edildi” olmadığı için sitede görünmüyor.') : y.onay === false ? 'Gizli.' : 'Onay bekliyor.';
  return `<section class="yon-yorum"><h3>Müşteri yorumu</h3><p class="yorum-puan" role="img" aria-label="5 üzerinden ${y.puan} puan">${yildiz(y.puan)}</p><p class="yorum-metni">${k(y.metin)}</p><p class="kucuk">${k(y.ad)}, ${tarih(y.tarih)}</p>${y.foto ? `<img src="${k(y.foto)}" alt="${k(y.ad)} tarafından eklenen fotoğraf">` : ''}<p class="not">${hal}</p>
    <div class="yon-dugmeler">${y.izin && y.onay !== true ? '<button type="button" class="btn" id="yon-yorum-onay">Yorumu onayla</button>' : ''}${y.onay === true ? '<button type="button" class="btn bos" id="yon-yorum-gizle">Yorumu gizle</button>' : ''}<button type="button" class="btn bos yon-tehlike" id="yon-yorum-sil">Yorumu sil</button></div></section>`;
}
const bugunToplam = x => x.kalemler.reduce((t, q) => t + fiyat(q.tasarim).toplam * (Number(q.adet) || 1), 0);

function siparisBolumu(el) {
  el.innerHTML = `<div class="yon-iki"><div>
      <div class="yon-suz">
        <div class="alan"><label for="yon-ara">Sipariş arayın</label><input type="search" id="yon-ara" placeholder="Numara, ad veya ilçe" autocomplete="off"></div>
        <div class="alan"><label for="yon-suzgec">Duruma göre süzün</label><select id="yon-suzgec"><option value="">Tüm durumlar</option>${DURUMLAR.map((d, i) => `<option value="${i}">${k(d)}</option>`).join('')}</select></div>
      </div>
      <p class="kucuk soluk" role="status" id="yon-adet"></p>
      <ul class="yon-liste"></ul></div>
    <section class="yon-ayrinti" aria-label="Sipariş ayrıntısı"></section></div>`;
  const liste = el.querySelector('ul'), ayr = el.querySelector('section'), ara = el.querySelector('#yon-ara'), suzgec = el.querySelector('#yon-suzgec');
  let secili = siparisler()[0]?.no;

  function listeCiz() {
    const hepsi = siparisler(), aranan = kucukHarf(ara.value.trim()), durum = suzgec.value;
    const s = hepsi.filter(x => (durum === '' || x.durum === +durum) && (!aranan || [x.no, x.musteri.ad, x.musteri.ilce].some(v => kucukHarf(v).includes(aranan))));
    liste.innerHTML = s.map(x => `<li><button type="button" data-no="${k(x.no)}" aria-pressed="${x.no === secili}">
      <span><b>${k(x.no)}</b> ${k(x.musteri.ad)}</span><span>${k(tl(x.toplam))}</span>
      <span class="soluk">${k(x.kalemler.map(q => `${q.adet > 1 ? q.adet + ' adet ' : ''}${tipAdi(q.tasarim)}, ${olcu(q.tasarim)}`).join('; '))}</span>
      <span class="soluk">${k(DURUMLAR[x.durum])}, ${tarih(x.tarih)}</span>
      ${x.tasarimDegisti && !x.kesin || x.kesin && x.kesin.cevap !== 'onay' ? `<b class="yon-bekle${x.kesin?.cevap ? ' yon-degisik' : ''}">${cevapYazi(x)}</b>` : ''}${yorumBekliyor(x) ? '<b class="yon-bekle">Yorum onay bekliyor</b>' : ''}</button></li>`).join('')
      || `<li class="soluk yon-bos">${hepsi.length ? 'Aramanıza veya seçtiğiniz duruma uyan sipariş yok.' : 'Henüz sipariş yok.'}</li>`;
    el.querySelector('#yon-adet').textContent = aranan || durum !== '' ? `${hepsi.length} siparişten ${s.length} tanesi gösteriliyor.` : '';
  }
  ara.oninput = suzgec.onchange = listeCiz;

  liste.onclick = e => {
    const b = e.target.closest('button[data-no]');
    if (!b) return;
    secili = b.dataset.no;
    liste.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    ayrintiCiz();
    if (matchMedia('(max-width: 899px)').matches) ayr.scrollIntoView({ behavior: 'smooth' });
  };

  function ayrintiCiz() {
    const x = siparisler().find(y => y.no === secili);
    if (!x) { ayr.innerHTML = '<p class="soluk">Ayrıntı için listeden bir sipariş seçin.</p><section class="yon-kalem yon-atolye" aria-label="Atölye dosyaları"></section>'; atolyeCiz(ayr.querySelector('.yon-atolye'), null, { ikiAsamali }); return; }
    const m = x.musteri, silinmis = m.ad === 'Silindi';
    ayr.innerHTML = `<h2>${k(x.no)}</h2>
      <p>Sipariş tarihi ${tarih(x.tarih)}, toplam <b>${k(tl(x.toplam))}</b></p>
      <h3>Müşteri</h3>${tanim([['Ad', m.ad], ['Telefon', m.telefon], ['İlçe', m.ilce], ['Not', m.not], ['Yerinde ölçü', randevuYazi(x.randevu) || 'Randevu yok']])}
      ${telefonBag(m.telefon)}
      ${silinmis && !x.sigar ? '' : '<button type="button" class="btn bos yon-tehlike yon-kisisel">Kişisel bilgileri sil</button>'}
      <p class="kucuk" role="status" id="yon-musteri-bilgi"></p>
      <div class="alan"><label for="yon-durum">Durum</label>
        <select id="yon-durum">${DURUMLAR.map((d, i) => `<option value="${i}"${i === x.durum ? ' selected' : ''}>${k(d)}</option>`).join('')}</select></div>
      <p class="kucuk" aria-live="polite" id="yon-durum-bilgi"></p>
      <div id="yon-onaysiz" hidden>
        <p class="not kotu" role="alert">Müşteri kesin fiyatı henüz onaylamadı. Üretime almadan önce onay bekleyin.</p>
        <div class="yon-dugmeler"><button type="button" class="btn bos yon-tehlike" id="yon-onaysiz-al">Onaysız üretime al</button>
          <button type="button" class="btn bos" id="yon-onaysiz-vazgec">Vazgeç</button></div>
      </div>
      ${yorumHtml(x)}
      <p class="kucuk" role="status" id="yon-yorum-bilgi"></p>
      <h3>Ölçü sonrası kesin fiyat</h3>
      ${kesinDurum(x)}
      <form class="yon-kesin" novalidate>
        <p class="kucuk soluk">Bugünkü tarifeyle bütün sipariş ${k(tl(bugunToplam(x)))} eder.</p>
        <div class="alan"><label for="yon-kesin-tutar">Kesin tutar (TL)</label>
          <input id="yon-kesin-tutar" inputmode="decimal" autocomplete="off" aria-describedby="yon-kesin-hata" value="${k(sayi((x.kesin?.tutar ?? x.toplam) / 100, 2))}">
          <span class="hata" id="yon-kesin-hata"></span></div>
        <div class="alan"><label for="yon-kesin-not">Müşteriye not</label>
          <textarea id="yon-kesin-not" rows="3" maxlength="500">${k(x.kesin?.not)}</textarea></div>
        <button class="btn">Müşteriye gönder</button>
        <p class="kucuk" role="status" id="yon-kesin-bilgi"></p>
      </form>
      <h3>İş emri</h3>
      <button type="button" class="btn bos" id="yon-isemri">İş emrini yazdır</button>
      <p class="hata" role="alert" id="yon-isemri-bilgi"></p>
      <section class="yon-kalem yon-atolye" aria-label="Atölye dosyaları"></section>
      ${x.kalemler.map((_, i) => `<section class="yon-kalem" data-kalem="${i}"></section>`).join('')}
      <section class="yon-kalem yon-butun" aria-label="Bütün sipariş"></section>
      ${stokNotu(x.no)}<button type="button" class="btn bos yon-sil">Siparişi sil</button>
      <p class="hata" role="alert" id="yon-sil-bilgi"></p>`;

    const yorumIs = (tamam, mesaj, hata) => tamam ? yeniden('#yon-yorum-bilgi', mesaj) : void (ayr.querySelector('#yon-yorum-bilgi').textContent = hata);
    const yOnay = ayr.querySelector('#yon-yorum-onay'), yGizle = ayr.querySelector('#yon-yorum-gizle'), yKaldir = ayr.querySelector('#yon-yorum-sil');
    if (yOnay) yOnay.onclick = () => yorumIs(yorumOnay(x.no, true), 'Yorum onaylandı.', 'Yorum onaylanamadı.');
    if (yGizle) yGizle.onclick = () => yorumIs(yorumOnay(x.no, false), 'Yorum gizlendi.', 'Yorum gizlenemedi.');
    if (yKaldir) ikiAsamali(yKaldir, () => yorumIs(yorumSil(x.no), 'Yorum silindi.', 'Yorum silinemedi.'));

    let N; try { N = numarala(x.kalemler); } catch (hata) { console.error(hata); }
    const butun = () => { try { butunCiz(ayr.querySelector('.yon-butun'), x, N); } catch (hata) { console.error(hata); ayr.querySelector('.yon-butun').innerHTML = '<p class="hata">Birleşik kesim listesi hazırlanamadı.</p>'; } };
    const atolye = ayr.querySelector('.yon-atolye'); try { atolyeCiz(atolye, x, { ikiAsamali, yenile: butun }); } catch (hata) { console.error(hata); atolye.innerHTML = '<h3>Atölye dosyaları</h3><p class="hata">Atölye dosyaları hazırlanamadı.</p>'; }
    x.kalemler.forEach((q, i) => {
      const bolum = ayr.querySelector(`[data-kalem="${i}"]`);
      try { kalemCiz(bolum, x, q, i, yeniden, N); }
      catch (hata) {
        console.error(hata);
        bolum.innerHTML = `<h3>${i + 1}. kalem</h3><p class="hata">Bu kalemin ayrıntısı okunamadı.</p>`;
      }
    });
    butun();

    const secim = ayr.querySelector('#yon-durum'), bilgi = ayr.querySelector('#yon-durum-bilgi'), onaysiz = ayr.querySelector('#yon-onaysiz');
    const durumKaydet = d => {
      const tamam = durumYaz(x.no, d);
      listeCiz();
      onaysiz.hidden = true;
      if (tamam) x.durum = d; else secim.value = x.durum;
      bilgi.textContent = tamam ? 'Durum güncellendi.' : 'Durum kaydedilemedi.';
    };
    secim.onchange = () => {
      const d = +secim.value, guncel = siparisler().find(y => y.no === x.no);
      // Üretimde (2) ve sonrası: onaysız ilerletmeden önce ikinci onay
      if (d >= 2 && d > x.durum && guncel?.kesin?.cevap !== 'onay') { onaysiz.hidden = false; bilgi.textContent = ''; return; }
      durumKaydet(d);
    };
    ayr.querySelector('#yon-onaysiz-al').onclick = () => { durumKaydet(+secim.value); secim.focus(); };
    ayr.querySelector('#yon-onaysiz-vazgec').onclick = () => { onaysiz.hidden = true; secim.value = x.durum; secim.focus(); };

    ayr.querySelector('.yon-kesin').onsubmit = e => {
      e.preventDefault();
      const giris = ayr.querySelector('#yon-kesin-tutar'), v = sayiCoz(giris.value);
      const mesaj = typeof v === 'string' ? v : !(v > 0) ? 'Tutar sıfırdan büyük olmalı.' : v > TARIFE_SINIR.kesin ? `En çok ${sayi(TARIFE_SINIR.kesin)} TL yazılabilir.` : '';
      ayr.querySelector('#yon-kesin-hata').textContent = mesaj;
      giris.setAttribute('aria-invalid', !!mesaj);
      if (mesaj) return giris.focus();
      if (!kesinGonder(x.no, Math.round(v * 100), ayr.querySelector('#yon-kesin-not').value.trim())) { ayr.querySelector('#yon-kesin-bilgi').textContent = 'Kesin fiyat kaydedilemedi.'; return; }
      yeniden('#yon-kesin-bilgi', 'Kesin fiyat gönderildi. Müşteri takip sayfasından cevap verebilir.');
    };
    ayr.querySelector('#yon-isemri').onclick = async () => {
      const uyari = ayr.querySelector('#yon-isemri-bilgi');
      uyari.textContent = '';
      if (!await isEmriYazdir(siparisler().find(y => y.no === x.no) || x, stok().liste.filter(t => t.kullanim?.no === x.no))) uyari.textContent = 'Yazdırma penceresi açılamadı. Tarayıcı menüsündeki Yazdır seçeneğini kullanın.';
    };
    const kisisel = ayr.querySelector('.yon-kisisel');
    if (kisisel) ikiAsamali(kisisel, () => {
      const S = 'Silindi', son = String(x.musteri.telefon).replace(/\D/g, '').slice(-10), istek = son.length === 10 ? teklifler().filter(t => String(t.telefon).replace(/\D/g, '').endsWith(son)).length : 0;
      const yazili = x.kalemler.some(q => dolular(q.tasarim).some(d => d.tur === 'yazi'));
      const tamam = siparisGuncelle(x.no, y => ({ musteri: { ad: S, telefon: S, ilce: S, not: S }, randevu: undefined, yorum: undefined, sigar: undefined, ...(y.kesin && { kesin: { ...y.kesin, not: '', mesaj: '' } }) }));
      if (!tamam) { ayr.querySelector('#yon-musteri-bilgi').textContent = 'Kişisel bilgiler silinemedi.'; return; }
      yeniden('#yon-musteri-bilgi', ['Kişisel bilgiler silindi.', yazili && 'Mobilyaya kazınacak yazı tasarımın parçasıdır, silinmedi.', istek && `Aynı telefonla gönderilmiş ${istek} istek var; onları teklif isteklerinden ayrıca silin.`].filter(Boolean).join(' '));
    });
    ikiAsamali(ayr.querySelector('.yon-sil'), () => {
      if (!siparisSil(x.no)) { ayr.querySelector('#yon-sil-bilgi').textContent = 'Sipariş silinemedi.'; return; }
      secili = siparisler()[0]?.no;
      listeCiz(); ayrintiCiz(); ara.focus();
    });
  }
  // Kayıttan sonra listeyi ve ayrıntıyı tazeler, sonucu ilgili yerde bildirir
  function yeniden(secici, mesaj) {
    listeCiz(); ayrintiCiz();
    const hedef = ayr.querySelector(secici);
    if (!hedef) return;
    hedef.tabIndex = -1; hedef.textContent = mesaj; hedef.focus();
  }

  listeCiz(); ayrintiCiz();
  return () => {
    const hepsi = siparisler();
    if (!hepsi.some(x => x.no === secili)) secili = hepsi[0]?.no;
    listeCiz(); ayrintiCiz();
  };
}

// Masalarda önce üstten görünüş verilir
function cizimler(p) {
  const ad = { on: 'Önden görünüş', ust: 'Üstten görünüş', sag: 'Sağdan görünüş' };
  return `<div class="yon-cizimler">${(masaMi(p) ? ['ust', 'on', 'sag'] : ['on', 'ust', 'sag']).map(yz => `<figure class="yon-cizim">${gorunus(p, yz).svg}<figcaption class="kucuk">${ad[yz]}, ölçüler cm</figcaption></figure>`).join('')}</div>`;
}

function desenBolumu(p) {
  const l = dolular(p);
  if (!l.length && !p.yazi) return '';
  const satir = l.map(it => {
    const [cx, cy] = merkezi(p, it), n = kopyaYerleri(it).length;
    return [k(desenAdi(it)), k(YUZEY[it.yuzey]), `x ${sayi(cx)}, y ${sayi(cy)}`, `${sayi(it.g)} × ${sayi(it.h)}`, `${sayi(it.aci)}°`, `${sayi(it.kal, 1)} mm`,
      (it.tur === 'yazi' ? it.dolu !== false : it.dolu) ? 'Oyulacak' : 'Yalnız çizgi', k(DESEN_RENK[it.renk]?.[0] || DESEN_RENK.dogal[0]), it.tur === 'yazi' ? 'Yazı tipine bağlı' : `${sayi(desenUzunluk(it), 1)} m`,
      n > 1 ? `${n} adet ${it.tekrar.yon === 'y' ? 'alt alta' : 'yan yana'}, ara ${sayi(it.tekrar.ara)} mm` : 'Tek'];
  });
  if (p.yazi) satir.push([k(`Yazı: ${p.yazi}`), ...Array(9).fill('Belirtilmemiş')]);
  return `<h4>CNC desenleri</h4>
    <p class="kucuk soluk">Merkez mm cinsindendir. Ön yüzde x orta eksenden, y zeminden; üst tablada x ve y tabla ortasından (y arkaya doğru); yan yüzlerde x yüzün ortasından, y zeminden ölçülür.</p>
    ${tablo('CNC desenleri tablosu', ['Desen', 'Yüzey', 'Merkez', 'Genişlik × yükseklik (mm)', 'Açı', 'Kesici çapı', 'İçi', 'Dolgu', 'Yol uzunluğu', 'Tekrar'], satir)}`;
}

const KATMANLAR = [['DIS_HAT', 'Dış kesim'], ['KESICI_x', 'Çizgi yolu, x mm uçla'], ['CEP_x', 'İçi boşaltılacak alan'], ['DELIK_ARKA_x', 'Arka yüzden delik'], ['DELIK_x', 'Boydan delik'], ['YAZI', 'Yazı, CNC programında eğriye çevrilir']];
const dosyaAdi = s => String(s).replace(/[^A-Za-z0-9_-]+/g, '-');
// Küçük önizlemede çizgiler ölçeklenince kaybolmasın
const onizleme = svg => svg.replace(/<svg[^>]*>/, m => `${m}<style>path,circle{vector-effect:non-scaling-stroke;stroke-width:1px}</style>`);
function cncBolumu(parcalar, no) {
  if (!parcalar.length) return '<h4>CNC parça dosyaları</h4><p class="soluk">CNC ile kesilecek parça yok.</p>';
  const satirlar = parcalar.map((pa, j) => [
    `<img class="yon-onizleme" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(onizleme(cncSvg(pa)))}" alt="${k(pa.ad)} önizlemesi">`,
    no(pa), k(pa.ad), pa.adet, `${sayi(pa.en, 1)} × ${sayi(pa.boy, 1)}`, sayi(pa.kal, 1), k(pa.malzeme),
    `<span class="yon-uzun">${k(parcaOzeti(pa))}</span>`,
    pa.uyari?.length ? `<span class="yon-uzun hata">${k(pa.uyari.join(' '))}</span>` : 'Yok',
    `<span class="yon-satir-dugme">${['dxf', 'svg'].map(t => `<button type="button" class="btn bos" data-cnc="${t}" data-parca="${j}" aria-label="${k(pa.ad)}, ${j + 1}. satır, ${t.toUpperCase()} indir">${t.toUpperCase()}</button>`).join('')}</span>`]);
  const liste = tablo('CNC parça tablosu', ['Önizleme', 'No', 'Parça', 'Adet', 'En × boy (mm)', 'Kalınlık (mm)', 'Malzeme', 'Desen ve delik', 'Uyarı', 'Dosya'], satirlar);
  const uyarili = parcalar.filter(pa => pa.uyari?.length).length;
  return `<h4>CNC parça dosyaları</h4>
    <p class="kucuk soluk">Ölçüler mm, parçaya önden bakıştır. Dosyadaki katmanlar:</p>
    <dl class="kucuk">${KATMANLAR.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
    ${uyarili ? `<p class="not kotu">${uyarili} parçada uyarı var, listeden kontrol edin.</p>` : ''}
    <div class="yon-indir"><button type="button" class="btn" data-cnc="hepsi">Bütün parçalar (DXF)</button></div>
    ${parcalar.length > 4 ? `<details class="yon-ac"><summary>Parça parça göster (${parcalar.length} satır)</summary>${liste}</details>` : liste}`;
}

// Hazır modellerde yerinde alınan ölçüye göre düzeltme
const EKSEN = [['g', 'Genişlik'], ['y', 'Yükseklik'], ['d', 'Derinlik']];
function olcuBolumu(p, i) {
  const T = TIPLER[p.tip];
  if (!T) return '<h4>Ölçü düzeltme</h4><p class="kucuk soluk">Serbest tasarımın ölçüsü panelden değiştirilemez. Müşteriyle yeni ölçüyü kararlaştırın, tasarım sayfasında düzeltip kesin fiyatı buradan gönderin.</p>';
  return `<h4>Ölçü düzeltme</h4>
    <form class="yon-olcu" novalidate>
      <div class="yon-alanlar">${EKSEN.map(([a, ad]) => `<div class="alan"><label for="yon-o${i}${a}">${ad} (cm)</label>
        <input id="yon-o${i}${a}" data-eksen="${a}" inputmode="decimal" autocomplete="off" value="${cm(p[a]).replace(/\./g, '')}" aria-describedby="yon-o${i}${a}-hata">
        <span class="soluk kucuk">${cm(T[a][0])} ile ${cm(T[a][1])} arası</span>
        <span class="hata" id="yon-o${i}${a}-hata"></span></div>`).join('')}</div>
      <button class="btn bos">Ölçüyü kaydet</button>
      <p class="kucuk" role="status" id="yon-o${i}-bilgi"></p>
    </form>`;
}
// Yeni ölçüyü kurallara uydurur (tasarım sayfasındaki kural). Dönen: panelde söylenecek not
export function sigdir(p) {
  if (p.kolon) return duzelt(p).map(n => ' ' + n).join('');
  const T = TIPLER[p.tip], { sutun, sira } = p;
  if (!T.sutun) return '';
  const a = Math.max(T.sutun[0], Math.ceil(p.g / 1250)), b = Math.max(a, Math.min(T.sutun[1], Math.floor(p.g / 240)));
  p.sutun = Math.min(b, Math.max(a, p.sutun));
  const [c, e] = siraSiniri(p); p.sira = Math.min(e, Math.max(c, p.sira));
  if (Object.values(p.hucre).includes(2)) for (const h of kur(p).hucreler) if (h.tur === 2 && h.h > 900) p.hucre[h.k] = 1;
  return p.sutun !== sutun || p.sira !== sira ? ` Bölme sayısı ${p.sutun} sütun, ${p.sira} sıra oldu.` : '';
}

// Bütün siparişin birleşik kesim listesi ve plaka sayısı
function butunCiz(el, x, N) {
  const liste = N.satirlar, stokta = stok().liste.filter(t => t.kullanim?.no === x.no);
  el.innerHTML = `<h3>Bütün sipariş</h3>
    <p class="kucuk soluk">Adetler çarpılmış, aynı ölçülü parçalar birleştirilmiştir.</p>
    <h4>Plaka sayısı</h4>${stokta.length ? stokluPlaka(levhalar(N, stokta)) : plakaTablosu(plakaOzeti(liste))}
    <details class="yon-ac"><summary>Birleşik kesim listesi (${liste.length} satır)</summary>${kesimBolumu(liste, N)}</details>
    ${camBolumu(birlesikCam(x.kalemler), 'Cam ve ayna siparişi (bütün sipariş)')}`;
  kopyaBagla(el, liste, N); camBagla(el, birlesikCam(x.kalemler));
}

const kesimBolumu = (kesim, N) => `${tablo('Kesim listesi tablosu', ['No', 'Parça', 'Boy', 'En', 'Kalınlık (mm)', 'Adet', 'Malzeme', 'Kenar bandı'],
    kesim.map(r => [`<b>${N.no(r)}</b>`, k(r.ad) + (r.masif ? ' <span class="soluk">(masif)</span>' : r.yol ? ' <span class="soluk">(şekilli kesim)</span>' : ''), r.boy, r.en, r.kal, r.adet, k(r.malzeme), k(bantYazi(r))]))}
    ${bantToplam(kesim)}
    <button type="button" class="btn bos yon-kopyala">Kesim listesini kopyala</button>
    <p class="kucuk yon-kopya-bilgi" aria-live="polite"></p>
    <textarea class="yon-csv" rows="8" readonly hidden aria-label="Kesim listesi (CSV)"></textarea>`;
const camBolumu = (l, baslik) => l.length ? `<div class="yon-cam">${camTablosu(l, baslik, 'h4')}
    <button type="button" class="btn bos yon-cam-kopyala">Cam listesini kopyala</button>
    <p class="kucuk yon-cam-bilgi" aria-live="polite"></p>
    <textarea class="yon-csv yon-cam-csv" rows="6" readonly hidden aria-label="Cam ve ayna siparişi (CSV)"></textarea></div>` : '';
const csvMetni = l => l.map(r => r.map(v => /[;"\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v).join(';')).join('\n');
function camBagla(el, liste) {
  const d = el.querySelector('.yon-cam-kopyala'); if (!d) return;
  d.onclick = async () => {
    const csv = csvMetni([CAM_BASLIK, ...liste.map(camSatir)]), bilgi = el.querySelector('.yon-cam-bilgi'), alan = el.querySelector('.yon-cam-csv');
    try { await navigator.clipboard.writeText(csv); alan.hidden = true; bilgi.textContent = 'Cam listesi kopyalandı.'; }
    catch { alan.value = csv; alan.hidden = false; alan.select(); bilgi.textContent = 'Otomatik kopyalanamadı. Aşağıdaki metni seçip kopyalayın.'; }
  };
}
function kopyaBagla(el, kesim, N) {
  el.querySelector('.yon-kopyala').onclick = async () => {
    const hucre = v => /[;"\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v;
    const csv = [['No', 'Parça', 'Boy (mm)', 'En (mm)', 'Kalınlık (mm)', 'Adet', 'Malzeme', 'Kenar bandı'],
      ...kesim.map(r => [N.no(r), parcaAdi(r), r.boy, r.en, r.kal, r.adet, r.malzeme, bantYazi(r)])]
      .map(r => r.map(hucre).join(';')).join('\n');
    const bilgi = el.querySelector('.yon-kopya-bilgi'), alan = el.querySelector('.yon-csv');
    try {
      await navigator.clipboard.writeText(csv);
      alan.hidden = true; bilgi.textContent = 'Kesim listesi kopyalandı.';
    } catch {
      alan.value = csv; alan.hidden = false; alan.select();
      bilgi.textContent = 'Otomatik kopyalanamadı. Aşağıdaki metni seçip kopyalayın.';
    }
  };
}

function kalemCiz(el, x, q, i, yeniden, N) {
  const p = q.tasarim, adet = Number(q.adet) || 1, f = fiyat(p), kesim = kesimListesi(p), parca = donanim(p);
  const parcalar = cncParcalar(p), uyarilar = desenUyarilari(p);
  const baslik = `${i + 1}. kalem: ${tipAdi(p)}`;
  el.setAttribute('aria-label', baslik);
  el.innerHTML = `<h3>${k(baslik)}</h3>
    <p>${adet} adet, birim ${k(tl(q.birim))}, tutar <b>${k(tl(q.birim * adet))}</b></p>
    ${uyarilar.map(u => `<p class="not">${k(u)}</p>`).join('')}
    <h4>Tasarım</h4>${tanim(ozetSatirlari(p))}
    ${olcuBolumu(p, i)}
    ${yerlesimTablosu(p)}
    ${duvarBolumu(p, { tablo, tanim }, 'h4')}
    <h4>Ölçekli çizim</h4>${cizimler(p)}
    <h4>Bugünkü tarifeyle döküm</h4>
    <p class="kucuk soluk">Bir mobilya içindir.${f.toplam !== q.birim ? ` Bugünkü birim fiyat sipariş günündekinden farklı; bu siparişte ${k(tl(q.birim))} geçerlidir.` : ''}</p>
    <dl class="yon-dokum">${kalemHtml(f)}<dt><b>Bugünkü toplam</b></dt><dd><b>${k(tl(f.toplam))}</b></dd></dl>
    <h4>CNC plaka yerleşimi</h4>
    ${adet > 1 ? '<p class="kucuk soluk">Yerleşim bir mobilya içindir.</p>' : ''}
    <div class="yon-plakalar">${yerlestir(kesim.map(r => ({ ...r, no: N.no(r) }))).map(g => g.plakalar.map((pl, j) => plaka(g, pl, j)).join('')).join('')}</div>
    ${desenBolumu(p)}
    ${cncBolumu(parcalar, pa => N.cncEtiket(pa, i))}
    <h4>Kesim listesi</h4>
    ${adet > 1 ? `<p><b>Bu liste bir mobilya içindir, ${adet} adet üretilecek.</b></p>` : ''}
    ${kesimBolumu(kesim, N)}
    ${camBolumu(camListesi(p), adet > 1 ? 'Cam ve ayna siparişi (bir mobilya için)' : 'Cam ve ayna siparişi')}
    <h4>Donanım listesi</h4>
    ${adet > 1 ? '<p class="kucuk soluk">Adetler bir mobilya içindir.</p>' : ''}
    ${parca.length ? tablo('Donanım listesi tablosu', ['Parça', 'Ölçü', 'Adet'], parca.map(d => [k(d.ad), k(d.olcu || 'Standart'), d.adet])) : '<p class="soluk">Hazır alınacak donanım yok.</p>'}`;

  el.querySelectorAll('[data-cnc]').forEach(b => b.onclick = () => {
    const tur = b.dataset.cnc, pa = parcalar[b.dataset.parca], kok = `${x.no}-kalem${i + 1}`;
    if (tur === 'hepsi') return indir(`${kok}-butun-parcalar.dxf`, cncDxf(parcalar), 'application/dxf');
    const ad = `${kok}-${dosyaAdi(pa.id)}.${tur}`;
    indir(ad, tur === 'svg' ? cncSvg(pa) : cncDxf([pa]), tur === 'svg' ? 'image/svg+xml' : 'application/dxf');
  });
  kopyaBagla(el, kesim, N); camBagla(el, camListesi(p));

  const form = el.querySelector('.yon-olcu');
  if (form) form.onsubmit = e => {
    e.preventDefault();
    const T = TIPLER[p.tip], yeni = structuredClone(p);
    let ilkHatali;
    for (const g of form.querySelectorAll('[data-eksen]')) {
      const a = g.dataset.eksen, v = sayiCoz(g.value), mm = Math.round(v * 10);
      const mesaj = typeof v === 'string' ? v : mm < T[a][0] || mm > T[a][1] ? `${cm(T[a][0])} ile ${cm(T[a][1])} cm arasında olmalı.` : '';
      el.querySelector(`#${g.id}-hata`).textContent = mesaj;
      g.setAttribute('aria-invalid', !!mesaj);
      if (mesaj) ilkHatali ||= g; else yeni[a] = mm;
    }
    if (ilkHatali) return ilkHatali.focus();
    const bilgi = el.querySelector(`#yon-o${i}-bilgi`);
    if (['g', 'y', 'd'].every(a => yeni[a] === p[a])) { bilgi.textContent = 'Ölçü değişmedi.'; return; }
    const not = sigdir(yeni);
    if (!kalemTasarim(x.no, i, yeni)) { bilgi.textContent = 'Ölçü kaydedilemedi.'; return; }
    yeniden(`#yon-o${i}-bilgi`, `Ölçü kaydedildi.${not} Bugünkü birim fiyat ${tl(fiyat(yeni).toplam)}. Kesin fiyatı müşteriye yeniden göndermeniz gerekir.`);
  };
}

// Tek plakanın çizimi; yazı yalnızca sığan parçaya konur
function plaka({ ad, plaka: o }, pl, i) {
  const parcalar = pl.parcalar.map(q => {
    const [b, n] = q.don ? [q.en, q.boy] : [q.boy, q.en], no = q.no, bilgi = `${no}. parça: ${q.ad}, ${b} × ${n} mm${q.don ? ', döndürüldü' : ''}`, olc = `${b}×${n}`;
    const sigar = q.boy > Math.max(q.ad.length + 4, olc.length) * 36 + 30 && q.en > 150;
    return `<g><title>${k(bilgi)}</title>${q.yol ? `<path d="M${q.yol.map(([a, b]) => `${q.x + a} ${q.y + b}`).join('L')}Z"/>` : `<rect x="${q.x}" y="${q.y}" width="${q.boy}" height="${q.en}"/>`}${sigar
      ? `<text x="${q.x + 20}" y="${q.y + 70}">${no}. ${k(q.ad)}</text><text x="${q.x + 20}" y="${q.y + 135}">${olc}</text>` : ''}</g>`;
  }).join('');
  const yazi = `${ad}, ${o.boy} × ${o.en} plaka ${i + 1}, doluluk %${Math.round(pl.doluluk * 100)}`;
  return `<figure class="yon-plaka"><svg viewBox="0 0 ${o.boy} ${o.en}" role="img" aria-label="${k(yazi)}">${parcalar}</svg><figcaption class="kucuk">${k(yazi)}</figcaption></figure>`;
}

// Görseli en fazla 1200 px'e küçültüp JPEG data URL yapar
async function kucult(dosya) {
  const url = URL.createObjectURL(dosya);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const o = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * o); c.height = Math.round(img.naturalHeight * o);
    const x = c.getContext('2d');
    x.fillStyle = 'white'; x.fillRect(0, 0, c.width, c.height); // saydam alanlar JPEG'de siyah olmasın
    x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

// Galerideki iş türleri
const IS_TURLERI = ['Kitaplık', 'TV ünitesi', 'Konsol', 'Masa', 'Gardırop', 'Komodin', 'Vestiyer', 'Ayakkabılık', 'Çalışma masası', 'CNC özel iş', 'Raf'];

function isBolumu(el) {
  const alan = (id, etiket, giris) => `<div class="alan"><label for="${id}">${etiket}</label>${giris}<span class="hata" id="${id}-hata"></span></div>`;
  const dosya = id => `<input type="file" accept="image/*" id="${id}" aria-describedby="${id}-hata">`;
  el.innerHTML = `<form novalidate>
      <h2>Yeni iş ekle</h2>
      <p class="kucuk soluk" id="yon-duzen-not" hidden>Görselleri değiştirmek istemiyorsanız dosya alanlarını boş bırakın.</p>
      ${alan('yon-ad', 'İş adı', '<input id="yon-ad" maxlength="80" aria-describedby="yon-ad-hata">')}
      ${alan('yon-tur', 'İşin türü', `<select id="yon-tur" aria-describedby="yon-tur-hata"><option value="">Tür seçin</option>${IS_TURLERI.map(t => `<option>${k(t)}</option>`).join('')}</select>`)}
      ${alan('yon-aciklama', 'Kısa açıklama', '<textarea id="yon-aciklama" rows="3" maxlength="300" aria-describedby="yon-aciklama-hata"></textarea>')}
      ${alan('yon-cizim', 'Tasarım görseli', dosya('yon-cizim'))}
      ${alan('yon-foto', 'Gerçek fotoğraf', dosya('yon-foto'))}
      <div class="yon-dugmeler"><button class="btn">İşi kaydet</button>
        <button type="button" class="btn bos" id="yon-vazgec" hidden>Düzenlemeden vazgeç</button></div>
      <p role="status" id="yon-sonuc"></p>
    </form>
    <h2>Eklenen işler</h2><div class="yon-isler"></div>`;
  const form = el.querySelector('form'), dugme = form.querySelector('.btn'), vazgec = el.querySelector('#yon-vazgec'), sonuc = el.querySelector('#yon-sonuc'), kutu = el.querySelector('.yon-isler');
  let duzenlenen = null;

  // is verilirse form düzenleme kipine geçer, verilmezse boşalır
  function kip(is) {
    duzenlenen = is?.id ?? null;
    form.reset();
    form.querySelectorAll('.hata').forEach(x => x.textContent = '');
    form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    form.querySelector('h2').textContent = is ? 'İşi düzenle' : 'Yeni iş ekle';
    dugme.textContent = is ? 'Değişiklikleri kaydet' : 'İşi kaydet';
    vazgec.hidden = el.querySelector('#yon-duzen-not').hidden = !is;
    if (!is) return;
    el.querySelector('#yon-ad').value = is.ad;
    el.querySelector('#yon-tur').value = IS_TURLERI.includes(is.tur) ? is.tur : '';
    el.querySelector('#yon-aciklama').value = is.aciklama;
  }
  vazgec.onclick = () => { sonuc.textContent = ''; kip(); el.querySelector('#yon-ad').focus(); };

  function listeCiz() {
    const isler = ekIsler();
    kutu.innerHTML = isler.length ? `<ul>${isler.map(i => `<li>
      <div class="yon-cift"><img src="${k(i.cizim)}" alt="${k(i.ad)}, tasarım görseli"><img src="${k(i.foto)}" alt="${k(i.ad)}, gerçek fotoğraf"></div>
      <div><h3>${k(i.ad)}</h3><p class="kucuk">${k(i.tur || 'Türü seçilmemiş')}</p><p class="soluk kucuk">${k(i.aciklama)}</p></div>
      <div class="yon-dugmeler"><button type="button" class="btn bos" data-duzen="${k(i.id)}">İşi düzenle</button>
        <button type="button" class="btn bos yon-tehlike" data-id="${k(i.id)}">İşi sil</button></div></li>`).join('')}</ul>`
      : '<p class="soluk">Henüz iş eklemediniz. Yukarıdaki formla bir tasarım görseli ve fotoğrafını ekleyin.</p>';
    kutu.querySelectorAll('[data-duzen]').forEach(b => b.onclick = () => {
      sonuc.textContent = '';
      kip(ekIsler().find(i => i.id === b.dataset.duzen));
      el.querySelector('#yon-ad').focus();
    });
    kutu.querySelectorAll('[data-id]').forEach(b => ikiAsamali(b, () => {
      isSil(b.dataset.id); sonuc.textContent = '';
      if (duzenlenen === b.dataset.id) kip();
      listeCiz(); el.querySelector('#yon-ad').focus();
    }));
  }

  form.onsubmit = async e => {
    e.preventDefault();
    sonuc.textContent = ''; sonuc.className = '';
    const id0 = duzenlenen;
    let ilkHatali;
    const hata = (id, mesaj) => {
      const g = el.querySelector('#' + id);
      el.querySelector(`#${id}-hata`).textContent = mesaj;
      g.setAttribute('aria-invalid', !!mesaj);
      if (mesaj) ilkHatali ||= g;
    };
    const ad = el.querySelector('#yon-ad').value.trim(), tur = el.querySelector('#yon-tur').value, aciklama = el.querySelector('#yon-aciklama').value.trim();
    hata('yon-ad', ad ? '' : 'İşe bir ad verin.');
    hata('yon-tur', tur ? '' : 'İşin türünü seçin.');
    hata('yon-aciklama', aciklama ? '' : 'Kısa bir açıklama yazın.');
    dugme.disabled = vazgec.disabled = true;
    const gorsel = {};
    for (const [id, anahtar, adi] of [['yon-cizim', 'cizim', 'Tasarım görselini'], ['yon-foto', 'foto', 'Gerçek fotoğrafı']]) {
      const f = el.querySelector('#' + id).files[0];
      let mesaj = f || id0 ? '' : `${adi} seçin.`;
      if (f) try { gorsel[anahtar] = await kucult(f); } catch { mesaj = 'Bu dosya açılamadı. JPEG veya PNG bir görsel seçin.'; }
      hata(id, mesaj);
    }
    dugme.disabled = vazgec.disabled = false;
    if (ilkHatali) return ilkHatali.focus();
    const veri = { ad, tur, aciklama, ...gorsel };
    if (!(id0 ? isGuncelle(id0, veri) : isEkle(veri))) {
      sonuc.className = 'hata'; sonuc.textContent = 'Tarayıcı belleği doldu, önce eski bir işi silin.';
      return;
    }
    kip();
    sonuc.innerHTML = `${id0 ? 'İş güncellendi.' : 'İş kaydedildi.'} <a href="#isler">Yapılan işlerde görün</a>`;
    listeCiz();
  };
  listeCiz();
  return listeCiz;
}

function teklifBolumu(el, sayacYaz) {
  el.innerHTML = `<h2 tabindex="-1">Teklif istekleri</h2><p class="kucuk" role="status"></p><div class="yon-teklifler"></div>`;
  const kutu = el.querySelector('.yon-teklifler'), bilgi = el.querySelector('[role=status]'), baslik = el.querySelector('h2');

  function ciz() {
    const l = teklifler();
    sayacYaz(l.filter(t => !t.okundu).length);
    kutu.innerHTML = l.length ? `<ul>${l.map((t, i) => `<li>
      <div><h3>${k(t.ad)}</h3>
        <p class="kucuk">${t.okundu ? '<span class="soluk">Okundu</span>' : '<b class="yon-yeni">Okunmadı</b>'}, ${tarih(t.tarih)}</p></div>
      ${t.numune ? `<p><b>Renk numunesi</b></p>${tanim([['Telefon', t.telefon], ['İlçe', t.numune.ilce], ['Renkler', t.numune.renkler.map(m => MALZEME[m].ad).join(', ')], ['Teslim', TESLIM[t.numune.teslim]], ['Durum', t.numune.verildi ? 'Verildi' : 'Verilmedi']])}` : tanim([['Telefon', t.telefon], [t.tasarim ? 'Soru' : 'Not', t.not]])}
      ${t.tasarim ? `<div class="uzman-ozet"><div class="uzman-resim">${onResim(t.tasarim)}</div><p><b>Uzman incelemesi: ${k(tipAdi(t.tasarim))}</b><br>${olcu(t.tasarim)}<br>${t.tutar === undefined ? '' : `Gönderildiğinde <strong>${tl(t.tutar)}</strong><br>`}${t.tutar === fiyat(t.tasarim).toplam ? '' : `Güncel fiyat <strong>${tl(fiyat(t.tasarim).toplam)}</strong>`}</p></div>${t.tasarim.duvar ? `<p class="kucuk">${duvarKisa(t.tasarim)}</p>` : ''}
      <div class="yon-dugmeler"><button type="button" class="btn" data-ac="${i}">Tasarımı aç</button></div>` : ''}
      ${/^data:image\//.test(t.foto) ? `<img src="${k(t.foto)}" alt="${k(t.ad)} tarafından gönderilen fotoğraf">` : ''}
      <div class="yon-dugmeler">${t.numune && !t.numune.verildi ? `<button type="button" class="btn" data-verildi="${k(t.id)}">Numune verildi</button>` : ''}${t.okundu ? '' : `<button type="button" class="btn bos" data-oku="${k(t.id)}">Okundu olarak işaretle</button>`}
        <button type="button" class="btn bos yon-tehlike" data-sil="${k(t.id)}">İsteği sil</button></div></li>`).join('')}</ul>`
      : '<p class="soluk">Henüz teklif isteği yok.</p>';
    kutu.querySelectorAll('[data-ac]').forEach(b => b.onclick = () => dispatchEvent(new CustomEvent('sln-tasarim-ac', { detail: l[+b.dataset.ac].tasarim })));
    kutu.querySelectorAll('[data-oku]').forEach(b => b.onclick = () => {
      const tamam = teklifYaz(b.dataset.oku, { okundu: true });
      ciz(); baslik.focus();
      bilgi.textContent = tamam ? 'İstek okundu olarak işaretlendi.' : 'İşaret kaydedilemedi.';
    });
    kutu.querySelectorAll('[data-verildi]').forEach(b => b.onclick = () => {
      const t = teklifler().find(q => q.id === b.dataset.verildi);
      const tamam = !!t?.numune && teklifYaz(t.id, { okundu: true, numune: { ...t.numune, verildi: true } });
      ciz(); baslik.focus();
      bilgi.textContent = tamam ? 'Numune verildi olarak işaretlendi.' : 'İşaret kaydedilemedi.';
    });
    kutu.querySelectorAll('[data-sil]').forEach(b => ikiAsamali(b, () => {
      const tamam = teklifSil(b.dataset.sil);
      ciz(); baslik.focus();
      bilgi.textContent = tamam ? 'İstek silindi.' : 'İstek silinemedi.';
    }));
  }
  ciz();
  return ciz;
}

// --- Veri yedeği ---
const dizi = v => Array.isArray(v) && v.every(q => q && typeof q === 'object');
const nesne = v => !!v && typeof v === 'object' && !Array.isArray(v);
const resim = v => typeof v === 'string' && /^data:image\//.test(v);
// Bilinen anahtarlar ve her birinin beklenen biçimi
const YEDEK = {
  'sln-siparis': v => dizi(v) && v.every(x => siparisGecerli(x) && onayGecerli(x.onay) && (x.yorum === undefined || !!yorumTemiz(x.yorum)) && [undefined, true, false].includes(x.tasarimDegisti)),
  'sln-teklif': v => dizi(v) && v.every(t => (!t.foto || resim(t.foto)) && (t.tasarim === undefined || !!temizTasarim(t.tasarim)) && (t.tutar === undefined || Number.isFinite(t.tutar)) && (t.numune === undefined || !!numuneTemiz(t.numune))),
  'sln-isler': v => dizi(v) && v.every(i => resim(i.cizim) && resim(i.foto)),
  'sln-sepet': dizi, 'sln-tarife': nesne, 'sln-taslak': nesne, 'sln-serbest': nesne, 'sln-tur': nesne,
  'sln-no': v => Number.isFinite(v),
  'sln-kayit': v => dizi(v) && v.every(temizKayit),
  'sln-stok': stokGecerli,
};
export function yedekAl() {
  const veri = {};
  for (const a of Object.keys(YEDEK)) {
    const ham = localStorage.getItem(a);
    if (ham === null) continue;
    try { const v = JSON.parse(ham); veri[a] = a === KAYIT.ANAHTAR ? KAYIT.ayikla(v) : v; } catch { /* bozuk kayıt yedeğe alınmaz */ }
  }
  return JSON.stringify({ tarih: new Date().toISOString(), veri }, null, 1);
}
// Geçerliyse { veri }, değilse { hata } döner
export function yedekCoz(metin) {
  let v;
  try { v = JSON.parse(metin)?.veri; } catch { return { hata: 'Dosya geçerli bir JSON değil.' }; }
  if (!nesne(v) || !Object.keys(v).length) return { hata: 'Dosyada yedek verisi yok.' };
  for (const [a, d] of Object.entries(v)) {
    if (!Object.hasOwn(YEDEK, a)) return { hata: `Dosyada tanınmayan bir kayıt var: ${a}` };
    if (!YEDEK[a](d)) return { hata: `Dosyadaki ${a} kaydı bozuk.` };
  }
  return { veri: v };
}
// Yarıda kalırsa eski kayıtlar geri konur
export function yedekYukle(veri) {
  const eski = Object.keys(veri).map(a => [a, localStorage.getItem(a)]);
  try { for (const [a, d] of Object.entries(veri)) localStorage.setItem(a, JSON.stringify(a === KAYIT.ANAHTAR ? KAYIT.birlestir(KAYIT.kayitlar(), KAYIT.ayikla(d)) : d)); return true; }
  catch {
    for (const [a, d] of eski) try { d === null ? localStorage.removeItem(a) : localStorage.setItem(a, d); } catch { /* yer yok */ }
    return false;
  }
}
function yedekBolumu(el, degisti) {
  const bolum = document.createElement('section');
  bolum.className = 'yon-yedek';
  bolum.innerHTML = `<h2>Veri yedeği</h2>
    <p class="kucuk soluk">Yedek dosyasında müşteri bilgileri de bulunur, güvenli bir yerde saklayın.</p>
    <div class="yon-dugmeler"><button type="button" class="btn bos" id="yon-yedek-al">Yedek indir</button></div>
    <div class="alan"><label for="yon-yedek-dosya">Yedek dosyası</label><input type="file" id="yon-yedek-dosya" accept=".json,application/json"></div>
    <div class="yon-dugmeler"><button type="button" class="btn bos" id="yon-yedek-yukle">Yedekten geri yükle</button></div>
    <p class="kucuk" role="status" id="yon-yedek-bilgi"></p>
    <div class="yon-dugmeler" id="yon-yedek-onay" hidden><button type="button" class="btn bos yon-tehlike">Mevcut kayıtların üzerine yaz</button>
      <button type="button" class="btn bos">Vazgeç</button></div>`;
  el.append(bolum);
  const al = s => bolum.querySelector(s), dosya = al('#yon-yedek-dosya'), bilgi = al('#yon-yedek-bilgi'), onay = al('#yon-yedek-onay');
  const [uygula, vazgec] = onay.querySelectorAll('button');
  let bekleyen = null;
  const sifirla = () => { bekleyen = null; onay.hidden = true; };
  al('#yon-yedek-al').onclick = () => { indir(`atolye-yedek-${new Date().toISOString().slice(0, 10)}.json`, yedekAl(), 'application/json'); bilgi.textContent = 'Yedek dosyası hazırlandı.'; };
  dosya.onchange = () => { sifirla(); bilgi.textContent = ''; };
  al('#yon-yedek-yukle').onclick = async () => {
    sifirla();
    const f = dosya.files?.[0];
    if (!f) { bilgi.textContent = 'Önce bir yedek dosyası seçin.'; return; }
    if (f.size > 2e7) { bilgi.textContent = 'Dosya çok büyük, bu bir yedek dosyası olamaz.'; return; }
    let sonuc;
    try { sonuc = yedekCoz(await f.text()); } catch { sonuc = { hata: 'Dosya okunamadı.' }; }
    if (sonuc.hata) { bilgi.textContent = sonuc.hata; return; }
    bekleyen = sonuc.veri;
    const say = a => bekleyen[a]?.length;
    const ozet = [['sipariş', say('sln-siparis')], ['teklif isteği', say('sln-teklif')], ['iş', say('sln-isler')], ['kayıtlı tasarım', say('sln-kayit')], ['kalan levha', bekleyen['sln-stok']?.liste.length]].filter(q => q[1] !== undefined).map(([a, n]) => `${n} ${a}`).join(', ');
    bilgi.textContent = `Dosya uygun${ozet ? `: ${ozet}` : ''}. Yüklerseniz bu tarayıcıdaki aynı türden kayıtların yerine geçer; Tasarımlarım listesi silinmez, birleştirilir.`;
    onay.hidden = false;
  };
  uygula.onclick = () => {
    if (!bekleyen) return;
    const tamam = yedekYukle(bekleyen);
    sifirla(); dosya.value = '';
    if (tamam) degisti();
    bilgi.textContent = tamam ? 'Yedek geri yüklendi.' : 'Yedek yüklenemedi, tarayıcı belleği yetmedi. Kayıtlarınız değişmedi.';
    al('#yon-yedek-yukle').focus();
  };
  vazgec.onclick = () => { sifirla(); bilgi.textContent = 'Geri yükleme iptal edildi.'; al('#yon-yedek-yukle').focus(); };
}

// --- Fiyat tarifesi ---
const FIYAT_GRUP = ['Levha fiyatları (m²)', 'Kapak yüzeyi', 'Kulp', 'Ayak', 'Kapak mekanizması', 'Serbest masa ayakları', 'CNC yazı ve desen', 'Diğer'];
const kapakAdi = a => kucukHarf(KAPAKLAR[a] || a);
const SABIT_AD = {
  arkalikM2: [0, 'Arkalık levhası'], cekmece: [1, 'Çekmece, ray dahil'], yazi: [6, 'CNC yazı, adet başına'],
  taban: [7, 'Proje ve montaj hazırlığı'], 'donanim.yavasMentese': [4, 'Yavaş kapanan menteşe farkı, kapak başına'], 'donanim.yavasRay': [4, 'Yavaş kapanan çekmece rayı farkı, çekmece başına'], 'donanim.tamRay': [4, 'Tam açılan çekmece rayı farkı, çekmece başına'],
  kablo: [4, 'Kablo geçiş deliği ve kapağı, adet'],
  ledMetre: [4, 'LED profil, metre'], ledTrafo: [4, 'LED trafosu, adet'],
  sekilliKesim: [7, 'Şekilli kesim, parça başına'], 'kenarIslem.ust-pah': [7, 'Tabla kenarı, üstten pah, metre'], 'kenarIslem.ust-yuvarlak': [7, 'Tabla kenarı, üstten yuvarlatma, metre'], 'kenarIslem.alt-pah': [7, 'Tabla kenarı, alttan pah, metre'], modul: [7, 'Modül birleştirme, modül başına'], duvar: [7, 'Duvara asma, modül başına'],
  'ayak.baza': [3, 'Baza'], 'ayak.metal': [3, 'Metal mobilya ayağı'], 'ayak.ahsap': [3, 'Ahşap mobilya ayağı'], 'ayak.tekerlek': [3, 'Dört tekerlek, ikisi frenli (fazlası oranla eklenir)'],
  'tabla.otuzKat': [0, '30 mm tabla çarpanı (18 mm levhaya göre)'], 'tabla.ciftKat': [0, '36 mm, iki kat tabla çarpanı (18 mm levhaya göre)'],
  'masaAyak.dort': [3, 'Masa, dört ahşap ayak'], 'masaAyak.metal': [3, 'Masa, metal ayak'], 'masaAyak.capraz': [3, 'Masa, çapraz ayak'],
  'serbestAyak.kare': [5, 'Kare ayak, adet'], 'serbestAyak.yuvarlak': [5, 'Yuvarlak ayak, adet'], 'serbestAyak.konik': [5, 'Konik ayak, adet'],
  'serbestAyak.tambur': [5, 'Tambur ayak, adet'], 'serbestAyak.firkete': [5, 'Firkete ayak, adet'], 'serbestAyak.profil': [5, 'Profilli ayak, adet'],
  'serbestAyak.nokta': [5, 'Profildeki her nokta farkı'], 'serbestAyak.yiv': [5, 'Yivli kesit farkı'], 'serbestAyak.burgu': [5, 'Burgu farkı'], 'serbestAyak.kavis': [5, 'Kıvrım farkı'],
  'serbestAyak.govdeKat': [5, 'Kalın gövdeli ayak çarpanı'],
  'desen.motif': [6, 'Hazır motif hazırlığı'], 'desen.cizim': [6, 'Özel çizim hazırlığı'], 'desen.metre': [6, 'Kesici yolunun metresi'], 'desen.dolgu': [6, 'Renkli dolgu'],
};
// Tarife yolundan grup sırası ve okunur ad
function fiyatAdi(yol) {
  const [kume, a, b] = yol.split('.');
  if (kume === 'MALZEME') return b === 'm2' ? [0, MALZEME[a]?.ad || a] : [7, `Diğer ayar (${yol})`];
  const kisa = b === undefined ? a : `${a}.${b}`;
  if (Object.hasOwn(SABIT_AD, kisa)) return SABIT_AD[kisa];
  if (a === 'kapak') return [1, `Kapak, ${kapakAdi(b)}`];
  if (a === 'cekmeceYuzey') return [1, `Çekmece önü farkı, ${kapakAdi(b)}`];
  if (a === 'kulp') return [2, KULP[b]?.ad || b];
  if (a === 'acilim') return [4, ACILIM[b] || b];
  return [{ ayak: 3, masaAyak: 3, serbestAyak: 5, desen: 6 }[a] ?? 7, `Diğer ayar (${yol})`];
}
const carpanMi = yol => /\.(govdeKat|otuzKat|ciftKat)$/.test(yol);
const girisYazi = (yol, v) => String(carpanMi(yol) ? v : v / 100).replace('.', ',');
// "1250", "1250,50", "1.250,50" ve "1.250 TL" yazımlarını kabul eder; hatada metin döner
// carpan: katsayı alanı. Orada "1.700" hem 1,7 hem 1700 okunabilir, bu yüzden reddedilir
export function sayiCoz(ham, carpan = false) {
  let m = String(ham).replace(/\s|tl|₺/gi, '');
  if (!m) return 'Bir değer yazın.';
  if (m.startsWith('-')) return 'Değer negatif olamaz.';
  if (carpan && /^\d+[.,]\d{3,}$/.test(m)) return `“${m}” iki türlü okunabilir. Ondalığı virgülle ve en çok iki haneyle yazın, örneğin 1,7.`;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(m)) m = m.replace(/\./g, '');
  return /^\d+([.,]\d{1,2})?$/.test(m) ? Number(m.replace(',', '.')) : 'Yalnızca sayı yazın, örneğin 1250 veya 1250,50.';
}

// Varsayım: TL alanında en çok 1.000.000, kesin fiyatta 100.000.000; çarpan 0,5 ile 5 arası
export const TARIFE_SINIR = { tl: 1e6, kesin: 1e8, carpan: [0.5, 5] };
// Formdaki metinleri denetler. l: tarifeListe() satırları, yazilan: aynı sırada metinler.
// Dönen: { hata: { sıra: metin }, yeni: { yol: değer }, sifir: [yeni 0 yazılan satırların sırası] }. Değişmeyen alan sınanmaz: eski kayıtlı tarife bozulmaz
export function tarifeDene(l, yazilan) {
  const hata = {}, yeni = {}, sifir = [];
  l.forEach((t, i) => {
    const c = carpanMi(t.yol), ayni = yazilan[i].trim() === girisYazi(t.yol, t.deger), v = ayni ? 0 : sayiCoz(yazilan[i], c), [a, u] = TARIFE_SINIR.carpan;
    if (typeof v === 'string') { hata[i] = v; return; }
    const deger = ayni ? t.deger : c ? v : Math.round(v * 100);
    if (deger !== t.deger && c && (v < a || v > u)) { hata[i] = `Çarpan ${sayi(a, 1)} ile ${u} arasında olmalı.`; return; }
    if (deger !== t.deger && !c && v > TARIFE_SINIR.tl) { hata[i] = `En çok ${sayi(TARIFE_SINIR.tl)} TL yazılabilir.`; return; }
    if (deger === 0 && t.deger !== 0 && t.ilk !== 0) sifir.push(i);
    if (deger !== t.ilk) yeni[t.yol] = deger; // yalnızca örnek fiyattan farklı olanlar saklanır
  });
  return { hata, yeni, sifir };
}

function fiyatBolumu(el, degisti) {
  function ciz(mesaj = '') {
    const l = tarifeListe().map((t, i) => ({ ...t, i, b: fiyatAdi(t.yol) }));
    el.innerHTML = `<h2>Fiyatlar</h2>
      <p>Fiyatlar TL olarak yazılır. Değişiklik yeni hesaplamalarda geçerlidir, verilmiş siparişlerin tutarını değiştirmez.</p>
      <form class="yon-tarife" novalidate>
        ${FIYAT_GRUP.map((ad, g) => {
          const alanlar = l.filter(t => t.b[0] === g);
          return alanlar.length ? `<fieldset><legend>${ad}</legend><div class="yon-alanlar">${alanlar.map(t => `<div class="alan">
            <label for="yon-f${t.i}">${k(t.b[1])} <span class="soluk">${carpanMi(t.yol) ? '(kat)' : '(TL)'}</span></label>
            <input id="yon-f${t.i}" data-yol="${k(t.yol)}" inputmode="decimal" autocomplete="off" value="${girisYazi(t.yol, t.deger)}" aria-describedby="yon-f${t.i}-hata">
            <span class="hata" id="yon-f${t.i}-hata"></span></div>`).join('')}</div></fieldset>` : '';
        }).join('')}
        <div id="yon-sifir" hidden><p class="not kotu" role="alert" id="yon-sifir-metin"></p>
          <div class="yon-dugmeler"><button type="button" class="btn bos yon-tehlike" id="yon-sifir-kaydet">0 TL olarak kaydet</button>
            <button type="button" class="btn bos" id="yon-sifir-vazgec">Vazgeç</button></div></div>
        <div class="yon-dugmeler"><button class="btn">Fiyatları kaydet</button>
          <button type="button" class="btn bos" id="yon-ornek">Örnek fiyatlara dön</button></div>
        <p role="status" id="yon-tarife-bilgi"></p>
      </form>`;
    const form = el.querySelector('form'), bilgi = el.querySelector('#yon-tarife-bilgi');
    bilgi.textContent = mesaj;
    const sifirKutu = el.querySelector('#yon-sifir'), alan = i => el.querySelector('#yon-f' + i);
    form.oninput = () => { sifirKutu.hidden = true; }; // onaydan sonra değişen değer yeniden sorulur
    el.querySelector('#yon-sifir-kaydet').onclick = () => kaydet(true);
    el.querySelector('#yon-sifir-vazgec').onclick = () => { sifirKutu.hidden = true; el.querySelector('form .yon-dugmeler > .btn:not([type])').focus(); };
    form.onsubmit = e => { e.preventDefault(); kaydet(false); };
    function kaydet(sifirOnayli) {
      bilgi.textContent = ''; bilgi.className = ''; sifirKutu.hidden = true;
      const { hata, yeni, sifir } = tarifeDene(l, l.map(t => alan(t.i).value));
      let ilkHatali;
      for (const t of l) {
        el.querySelector(`#yon-f${t.i}-hata`).textContent = hata[t.i] || '';
        alan(t.i).setAttribute('aria-invalid', !!hata[t.i]);
        if (hata[t.i]) ilkHatali ||= alan(t.i);
      }
      if (ilkHatali) {
        bilgi.className = 'hata'; bilgi.textContent = 'Fiyatlar kaydedilmedi. İşaretli alanları düzeltin.';
        return ilkHatali.focus();
      }
      if (sifir.length && !sifirOnayli) {
        el.querySelector('#yon-sifir-metin').textContent = `Şunlar 0 TL olacak ve fiyata eklenmeyecek: ${sifir.map(i => l[i].b[1]).join(', ')}.`;
        sifirKutu.hidden = false; return el.querySelector('#yon-sifir-kaydet').focus();
      }
      if (!tarifeYaz(yeni)) { bilgi.className = 'hata'; bilgi.textContent = 'Fiyatlar kaydedilemedi.'; return; }
      degisti();
      ciz('Fiyatlar kaydedildi.');
      el.querySelector('form .yon-dugmeler > .btn:not([type])').focus();
    }
    ikiAsamali(el.querySelector('#yon-ornek'), () => {
      if (!tarifeYaz({})) { bilgi.className = 'hata'; bilgi.textContent = 'Örnek fiyatlara dönülemedi.'; return; }
      degisti();
      ciz('Örnek fiyatlara dönüldü.');
      el.querySelector('#yon-ornek').focus();
    }, 'Sıfırlamayı onayla');
  }
  ciz();
  return () => ciz();
}
