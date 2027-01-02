// Mobilya tasarım aracı
import { kenarHtml, kenarOlcuYaz, kesitSvg, kenarOlcuYazi } from './tabla-kenar.js';
import * as THREE from 'three';
import { OrbitControls } from '../kutuphane/OrbitControls.js';
import { RoomEnvironment } from '../kutuphane/RoomEnvironment.js';
import { MALZEME, MALZEME_GRUP } from './ayar.js';
import { TIPLER, ORNEKLER, yeniOrnek, KAPAKLAR, CNC_KAPAK, MENTESE, RAY_TURU, donanimAdedi, kur, fiyat, tl, cm, sureHafta, ACILIM, yedekNotu, cekmeceYuzeyi, kalemHtml, yaziDesen, desenUyari, malzemeUyari, desenSigdir } from './mobilya.js';
import { mobilyaKur, ledKur, cizgiKur, grupAc, temizle, desenKur, desenSil } from './sahne.js';
import { taslakOku, taslakYaz, turOku } from './depo.js';
import { KULP, KULP_RENK, kulpAyari } from './kulp.js';
import { dolular } from './desen.js';
import { yuzeyKur, yaziEni } from './yuzey.js';
import { serbestKur } from './serbest.js';
import { onResim } from './resim.js';
import { odaKur } from './oda.js';
import { duvarKur } from './duvar-arayuz.js';
import { duvarKopya, duvarTasi } from './duvar.js';
import { odaOku, duvarCizgisi, zeminCizgisi, KIRMIZI } from './oda-bilgi.js';
import { renkAc } from './oda-renk.js';
import { dahilHtml, waMesaj, waAdres, waNumara, WA_UZUN } from './guven.js';
import { kodla } from './dogrula.js';
import { rehberAc } from './rehber.js';
import { sigarAc } from './sigar-arayuz.js';
import { icGorKur } from './ic-gor.js';
import { baslaAc } from './basla.js';
import { fotoAc } from './foto.js';
import { renkUygula, renkAyni, renkAdi, renkStil, sasirt, modulRengiVar, SASIRT_HTML } from './renk.js';
import { SABIT_NOT } from './saglamlik.js';
import { yeniDuzen, duzelt, ayakKoy, yerler, dolapUyari, duvaraSabit } from './dolap.js';
import { duzenKur } from './duzen.js';
import { kolP, kolYap, kolCanli, konum, plana } from './kose.js';
import { koseFormKur } from './kose-form.js';
import { kabloHtml, kabloDegisti, kabloTikla, kabloSil, delikSec, seciliDelik } from './ekform.js';
import { kesonHtml, kesonDegisti, kesonTikla } from './keson.js';
import { kavisCizer } from './kavis-cizer.js';
import { TABLA, ayakBoyu } from './teker.js';
import { olcuKur } from './olcu.js';
import { giysiKur, giysiSil } from './giysi.js';
import { hazirSecim, kulpSec, sinirla as sinirKurali, secimFarki, farkYazi } from './fark.js';
import { masaBasla, olculeriYaz, serbesteCevir, dolapBasla } from './serbest-model.js';

const SEC = {
  kapak: KAPAKLAR,
  cnc: CNC_KAPAK,
  mentese: MENTESE,
  ray: RAY_TURU,
  kulp: Object.fromEntries(Object.entries(KULP).map(([k, m]) => [k, m.ad])),
  ayak: { baza: 'Baza', metal: 'Metal ayak', ahsap: 'Ahşap ayak', tekerlek: 'Tekerlekli' },
  masaAyak: { dort: 'Dört ayak', metal: 'Metal çerçeve', capraz: 'Çapraz ayak' },
};
const { tekerlek: _t, ...SEC_SABIT } = SEC.ayak; // çalışma masasının yan panelleri zemine bastığı için tekerlek takılmaz
let isikAcik = true, asama = 1, insan = false, giysili = true, giysi = null, yakin = 1;
let koseForm, yanKavis, kol = 1, kolTaban = [null, null]; // köşe dolapta düzenlenen kol
const kolNo = () => p.kosede ? kol : 1, kolGor = () => p.kosede ? kolP(p, kol) : p, kolK = () => k.kollar ? k.kollar[kol - 1].k : k; // düz dolapta tasarımın kendisi
let icg; // “İçinde ne var?” görünümü
let duvarim, surum = 'hazir', serbest, yuzey, duzen, olcu, yuzde = false, yuva = {};
const serbestMi = () => surum === 'serbest';
const acikKayit = { hazir: null, serbest: null }; // "Tasarımlarım"da her yüzeyde açık olan kayıt: { id, tip }
const taban = { hazir: 0, serbest: 0 }; // tasarım bütünüyle değiştiğinde geçmişin boyu: geri al bunun altına inerse başka tasarıma dönülmüştür, açık kayıt bırakılır
const acikId = () => acikKayit[surum]?.tip === p.tip ? acikKayit[surum].id : null; // tür değiştiyse üstüne yazma önerilmez
const kayitBilgi = m => { $('#t-kayit-bilgi').textContent = m || ''; };
// Liste ve kaydet penceresinin araçla bağı. Açılan kayıt geçmişe eklenerek açılır; önceki çalışma geri alınabilir.
const kayitBag = () => ({ p: structuredClone(p), id: acikId(),
  yazildi: (id, m) => { acikKayit[surum] = { id, tip: p.tip }; kayitBilgi(m); },
  ac: kayit => { const s = TIPLER[kayit.tasarim.tip] ? 'hazir' : 'serbest'; goster(kok, structuredClone(kayit.tasarim), gonder, s); acikKayit[s] = { id: kayit.id, tip: p.tip }; kayitBilgi(`“${kayit.ad}” açıldı. Önceki çalışmanız, sayfayı yenilemediğiniz sürece “Geri al” ile döner.`); if (innerWidth < 900) scrollTo(0, 0); } });
let p, k, kok, gonder, r, sc, cam, kon, grup, cizgi, tuval, kutular = [], gecmis = [], ileri = [], mod = 'urun', acik = 0, hedefAcik = 0, secili = null, istek = 0, sonAlan = '', el = {};
const azHareket = matchMedia('(prefers-reduced-motion:reduce)');
const $ = s => kok.querySelector(s);

// isler: { siparis, sepet, paylas, yazdir } her biri tasarımı alır
export function goster(k0, yeni, isler, istenen) {
  gonder = isler; if (yeni) istenen = ['smasa', 'sdolap'].includes(yeni.tip) ? 'serbest' : 'hazir';
  if (!kok) {
    kok = k0; surum = istenen || 'hazir';
    yuva = { hazir: { p: hazirMi(taslakOku()) || ornek('kitaplik'), gecmis: [], ileri: [] }, serbest: { p: serbestTur(taslakOku('serbest')) || masaBasla('dik'), gecmis: [], ileri: [] } };
    if (yeni) { const y = yuva[surum]; y.gecmis.push(y.p); y.p = yeniDuzen(yeni); taban[surum] = y.gecmis.length; } // kayıtlı tasarım silinmez, geri alınabilir
    ({ p, gecmis, ileri } = yuva[surum]); iskelet(); sahne(); surumYaz(); hepsi(true); document.fonts?.load('640 40px Archivo').then(() => dolular(p).length && desenYenile()); return;
  }
  icKapat(); if (istenen && istenen !== surum) surumSec(istenen);
  farkSifirla(); if (yeni) { acikKayit[surum] = null; kayitBilgi(); yuzKapat(true); kaydet(); taban[surum] = gecmis.length; p = yeniDuzen(yeni); asama = 1; yakin = 1; hepsi(true); $('.tas-pan').scrollTop = 0; }
  else if (k) fiyatYaz(); // fiyat listesi panelden değişmiş olabilir
  boyut();
}
export const bildir = m => kok && kayitBilgi(m);
const ornek = tip => yeniDuzen(yeniOrnek(tip)), hazirMi = t => t && TIPLER[t.tip] ? yeniDuzen(t) : null, // eski sütunlu tasarım açılınca yeni düzene çevrilir
  serbestTur = t => t && !TIPLER[t.tip] ? t : null;

// Ölçüyle ya da yazarak başlama. Yeni tasarım geçmişe eklenerek açılır, önceki çalışma geri al ile döner
export function basla(kip) {
  if (serbestMi()) surumSec('hazir');
  baslaAc($('.tas'), { p, sec(yeni) {
    const eski = yeni.tip !== p.tip && hazirMi(turOku(yeni.tip)), onceki = eski && JSON.stringify(eski) !== JSON.stringify(ornek(yeni.tip)) ? eski : null; // o türde saklanan tasarım da üstüne yazılmadan geçmişe girer
    acikKayit.hazir = null; yuzKapat(true); farkSifirla(); sonAlan = ''; kaydet(); if (onceki) kaydet('', onceki); taban.hazir = gecmis.length; duzen.bastan(); kol = 1; asama = 1; yakin = 1; neden([]);
    p = duvarTasi(p, yeniDuzen(structuredClone(yeni))); hepsi(true); $('.tas-pan').scrollTop = 0; if (innerWidth < 900) scrollTo(0, 0);
    kayitBilgi(onceki ? `Tasarım açıldı. “Geri al” önce kayıtlı ${TIPLER[yeni.tip].ad.toLocaleLowerCase('tr')} tasarımınızı, sonra önceki çalışmanızı getirir.` : 'Tasarım açıldı. Önceki çalışmanız, sayfayı yenilemediğiniz sürece “Geri al” ile döner.');
    $(kip === 'yaz' ? '#t-yazarak' : '#t-olcuyle')?.focus({ preventScroll: true });
  } }, kip);
}

// İki sürümün tasarımı ve geri alma geçmişi ayrı tutulur
function surumSec(s, yeni) {
  icKapat(); farkSifirla(); yuzKapat(true); yuva[surum] = { p, gecmis, ileri }; surum = s; ({ p, gecmis, ileri } = yuva[s]); sonAlan = ''; asama = 1; yakin = 1; kayitBilgi();
  if (yeni) { acikKayit[surum] = null; kaydet(); taban[surum] = gecmis.length; p = yeniDuzen(yeni); }
  acik = hedefAcik = 0; $('#t-ac').setAttribute('aria-pressed', false); $('#t-ac').textContent = 'Kapakları aç';
  serbest.birak(); surumYaz(); hepsi(true);
}
// Eğik tavan kısa yolu: serbest tasarım "Çatı altı" ile açılır, malzeme, kapak ve kulp seçimi taşınır
function egikTavan() {
  const onceki = yuva.serbest.gecmis.length || taslakOku('serbest'), q = {};
  for (const a of ['malzeme', 'kapakMalzeme', 'kapak', 'cekmeceYuzey', 'kulp', 'kulpAyar', 'ayak', 'acilim', 'mentese', 'ray']) if (p[a] !== undefined) q[a] = structuredClone(p[a]);
  Object.assign(q, duvarKopya(p)); surumSec('serbest', dolapBasla('cati', q)); $('[data-surum=serbest]').focus(); scrollTo(0, 0);
  serbest.not('Eğik tavan için “Çatı altı” başlangıcı açıldı. Her modülün sol ve sağ yüksekliğini tavanınıza göre ayarlayın. Malzeme, kapak ve kulp seçiminiz taşındı.' + (onceki ? ' Serbestteki önceki çalışmanız silinmedi: geri al ile döner.' : ''));
}
function surumYaz() {
  $('.tas').classList.toggle('serbest', serbestMi());
  kok.querySelectorAll('[data-surum]').forEach(b => b.setAttribute('aria-pressed', b.dataset.surum === surum));
  const ic = icte(), baska = yuzde || ic; $('.tas').classList.toggle('icte', ic); $('#t-icg').setAttribute('aria-pressed', ic); $('#t-icg').textContent = ic ? 'Tasarıma dön' : 'İçini gör'; $('.icg-form').hidden = !ic;
  $('.tas').classList.toggle('yuzde', yuzde); $('.tas-form').hidden = baska || serbestMi(); $('.ser-form').hidden = $('.tas-ciz').hidden = baska || !serbestMi(); $('.yuz-form').hidden = $('.tas-yuz').hidden = !yuzde; $('.tas-kayit').hidden = $('.tas-son').hidden = $('.adimlik').hidden = baska; $('.tas-sonraki').hidden = baska || asama === 4; $('.tas-pan').scrollTop = 0;
  $('[data-goz-sec=sekil]').textContent = yuzde ? 'Deseni çiz' : 'Şekli çiz';
  $('.tas').dataset.goz = 'sekil'; gozYaz();
}
// --- İçinde ne var? Form yerine parça listesi gelir, oda gizlenir; kapanınca model baştan kurulur ---
const icte = () => !!icg?.acik;
function icAc() { yuzKapat(); if (mod !== 'urun') return; oynuyor++; acik = hedefAcik; kay = 0; icg.ac(); surumYaz(); ucGoster(); boyut(); model(); icg.basla(); if (innerWidth < 900) scrollTo(0, 0); }
// Dar ekranda açılır menüler: seçince, dışına dokununca ya da Esc ile kapanır. Geniş ekranda düğmeler hep açıkta durur (ek.css)
function menuKapat(odak) { const m = $('.acilir.acik'); if (!m) return; const b = m.querySelector('.acilir-ac'); m.classList.remove('acik'); b.setAttribute('aria-expanded', false); if (odak) b.focus({ preventScroll: true }); }
function menuKur() {
  kok.addEventListener('click', e => {
    const b = e.target.closest?.('.acilir-ac'), m = b?.parentElement, ac = m && !m.classList.contains('acik'), secim = e.target.closest?.('.acilir.acik .acilir-ic :is(button,a)');
    if (b || secim) menuKapat(!!secim); // pencere kapanınca odak menü düğmesine dönsün diye odak önce oraya gider
    if (ac) { m.classList.add('acik'); b.setAttribute('aria-expanded', true); }
  }, true);
  addEventListener('pointerdown', e => { if (!e.target.closest?.('.acilir.acik')) menuKapat(); }, true);
  kok.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.acilir.acik')) { e.stopPropagation(); menuKapat(true); } }, true);
}
function icKapat(odak) { if (!icte()) return; icg.kapat(); surumYaz(); ucGoster(); model(); boyut(); icg.geriYukle(); ciz(); if (odak) { const b = $('#t-icg'); (b.offsetWidth ? b : $('.tas-ust .acilir-ac')).focus({ preventScroll: true }); } }
const gozYaz = () => kok.querySelectorAll('[data-goz-sec]').forEach(b => b.setAttribute('aria-pressed', b.dataset.gozSec === $('.tas').dataset.goz));

function iskelet() {
  kok.innerHTML = `<div class="tas"><h1 class="gizli">Mobilyanızı tasarlayın</h1>
  <div class="tas-surum" role="group" aria-label="Tasarım sürümü"><button data-surum="hazir"><b>Hazır modeller</b><span>Modeli seçin, ölçüsünü ve rengini değiştirin</span></button><button data-surum="serbest"><b>Serbest tasarım</b><span>Şekli kendiniz çizin</span></button></div>
  <div class="tas-sahne"><div class="ikili goz" role="group" aria-label="Alan"><button data-goz-sec="sekil">Şekli çiz</button><button data-goz-sec="uc">3B gör</button></div>
  <div class="tas-gor"><canvas tabindex="0" aria-label="Mobilyanın üç boyutlu görünümü. Döndürmek için sürükleyin; ok tuşlarıyla da döner."></canvas>
    <div class="olculer"></div>
    <div class="tas-ust"><div class="ikili" role="group" aria-label="Görünüm"><button data-mod="urun" aria-pressed="true">Ürün</button><button data-mod="cizim" aria-pressed="false">Teknik çizim</button></div><button class="cip" id="t-ac" aria-pressed="false">Kapakları aç</button><div class="acilir"><button type="button" class="cip acilir-ac" aria-expanded="false" aria-controls="t-gor-menu">Görünüm</button><div class="acilir-ic" id="t-gor-menu"><button class="cip" id="t-icg" aria-pressed="false">İçini gör</button><button class="cip" id="t-oda" aria-haspopup="dialog">Oda rengi</button><button class="cip" id="t-insan" aria-pressed="false">İnsan boyu</button><button class="cip" id="t-isik" aria-pressed="true" hidden>Işığı kapat</button><button class="cip" id="t-giysi" aria-pressed="true">Örnek giysiler</button></div></div></div>
    <p class="ipucu" id="t-ipucu"></p><div class="neden" id="t-neden" role="status"></div></div>
  <div class="tas-ciz"><svg tabindex="-1" aria-label="Çizim alanı"></svg><p class="ipucu" id="t-cizip"></p><div class="neden" id="c-neden" aria-hidden="true"></div></div><div class="tas-ciz tas-yuz" hidden><svg tabindex="-1" aria-label="Desen ve kulp çizim alanı"></svg></div></div>
  <div class="tas-pan"><div class="tas-kayit"><button type="button" class="btn bos foto-ac" id="t-foto" aria-haspopup="dialog">Odanızda görün</button><div class="acilir"><button type="button" class="btn bos acilir-ac" aria-expanded="false" aria-controls="t-kayit-menu">Kaydet, gönder</button><div class="acilir-ic" id="t-kayit-menu" role="group" aria-label="Tasarımı sakla ve gönder"><button type="button" class="btn bos" id="t-kaydet">Kaydet</button><button type="button" class="btn bos" id="t-liste">Tasarımlarım</button><a class="btn bos wa-sor" id="t-wa" target="_blank" rel="noopener">${waNumara() ? 'WhatsApp’tan sor' : 'WhatsApp’tan gönder'}</a><button type="button" class="btn bos" id="t-uzman">Uzman incelesin</button><p class="soluk kucuk" id="t-wa-not"></p></div></div><p class="kucuk" id="t-kayit-bilgi" role="status"></p></div><nav class="adimlik" aria-label="Tasarım adımları"></nav><div class="tas-form"></div><div class="tas-form ser-form" hidden></div><div class="tas-form yuz-form" hidden></div><div class="tas-form icg-form" hidden></div>
  <div class="tas-sonraki"><button type="button" class="btn bos"></button></div>
  <div class="tas-son" data-asama="4"><h2>Tasarımı sakla veya paylaş</h2><div class="ikili2"><button class="btn bos" id="t-sepet">Sepete ekle</button><button class="btn bos" id="t-paylas">Bağlantıyı paylaş</button><button class="btn bos" id="t-yazdir">Yazdır veya PDF al</button></div><button type="button" class="metin" id="t-glb" aria-describedby="t-glb-not">Mimarınız için 3B dosya indirin (GLB)</button><p class="soluk kucuk" id="t-glb-not">Gerçek ölçüdedir. Renkler düzdür; CNC yazı, desen ve kablo deliği bu dosyada görünmez.</p><p class="kucuk" id="t-son-bilgi" role="status"></p></div></div>
  <div class="tas-alt"><div><span class="soluk kucuk" id="t-sure"></span><span class="fiyat-satir"><strong id="t-fiyat"></strong><small id="t-fark" aria-hidden="true"></small></span><button type="button" class="metin dahil-ac" id="t-dahil" aria-expanded="false" aria-controls="t-dahil-kutu">Neler dahil?</button><span class="gizli" id="t-duyur" role="status"></span></div><button type="button" class="metin" id="t-nasil">Nasıl oluştu?</button><button class="btn" id="t-sip">Sipariş ver</button><div class="dahil-kutu" id="t-dahil-kutu" role="region" aria-labelledby="dahil-bas" hidden></div></div></div>`;
  tuval = $('canvas');
  kok.querySelectorAll('[data-mod]').forEach(b => b.onclick = () => { mod = b.dataset.mod; kok.querySelectorAll('[data-mod]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('.tas-gor').classList.toggle('cizim', mod === 'cizim'); acDugme(); model(); });
  $('#t-ac').onclick = () => { hedefAcik = hedefAcik ? 0 : 1; $('#t-ac').setAttribute('aria-pressed', !!hedefAcik); $('#t-ac').textContent = hedefAcik ? 'Kapakları kapat' : 'Kapakları aç'; oynat(); };
  $('#t-giysi').onclick = () => { giysili = !giysili; $('#t-giysi').setAttribute('aria-pressed', giysili); giysiYaz(); ciz(); };
  $('#t-isik').onclick = () => { isikAcik = !isikAcik; const b = $('#t-isik'); b.setAttribute('aria-pressed', isikAcik); b.textContent = isikAcik ? 'Işığı kapat' : 'Işığı aç'; model(); ciz(); };
  $('#t-insan').onclick = () => { insan = !insan; $('#t-insan').setAttribute('aria-pressed', insan); model(); kadraj(); ciz(); };
  $('.adimlik').onclick = e => { const b = e.target.closest('button'); if (b) asamaSec(+b.dataset.no, true); };
  $('.tas-sonraki button').onclick = () => { asamaSec(asama + 1, true); $('.adimlik [aria-current]').focus({ preventScroll: true }); };
  $('#t-nasil').onclick = dokumAc;
  menuKur();
  dahilKur();
  kok.addEventListener('click', e => e.target.closest?.('[data-numune-sec]') && gonder.numune(structuredClone(p)));
  addEventListener('storage', e => (e.key === null || e.key === 'sln-tarife') && waYaz());
  addEventListener('pointerdown', () => basili = true, true); for (const o of ['pointerup', 'pointercancel']) addEventListener(o, birak, true);
  addEventListener('keydown', e => { if (e.target.type === 'range') basili = true; }, true); addEventListener('keyup', e => { if (e.target.type === 'range') birak(); }, true);
  $('#t-sip').onclick = () => gonder.siparis(structuredClone(p));
  kok.addEventListener('click', e => e.target.closest?.('[data-rehber]') && rehberAc($('.tas')));
  $('#t-oda').onclick = () => renkAc($('.tas'), t => { oda.userData.boya(t); olcuYaz(); ciz(); });
  $('#t-icg').onclick = () => icte() ? icKapat(true) : icAc();
  kok.addEventListener('click', e => e.target.closest?.('[data-sigar]') && sigarAc($('.tas'), structuredClone(p)));
  $('#t-foto').onclick = () => fotoAc($('.tas'), () => ({ p: structuredClone(p), acik: acik * acik * (3 - 2 * acik), isik: isikAcik }), renkOner);
  $('#t-foto').addEventListener('click', () => $('.renk-oneri')?.remove());
  kok.addEventListener('click', e => e.target.closest?.('[data-sasirt]') && sasirtBas());
  $('#t-sepet').onclick = () => { $('#t-son-bilgi').innerHTML = gonder.sepet(structuredClone(p)) ? 'Sepete eklendi. <a href="#sepet">Sepete gidin</a>' : 'Sepete eklenemedi: tarayıcı veri saklamaya izin vermiyor.'; };
  $('#t-kaydet').onclick = () => gonder.kaydet(kayitBag()); $('#t-liste').onclick = () => gonder.liste(kayitBag()); $('#t-uzman').onclick = () => gonder.uzman(structuredClone(p));
  $('#t-glb').onclick = async () => { const b = $('#t-son-bilgi'); try { (await import('./glb.js')).glbIndir(structuredClone(p)); b.textContent = '3B dosya hazırlandı, indirilenlere kaydedilir.'; } catch (e) { console.error(e); b.textContent = '3B dosya hazırlanamadı. Sayfayı yenileyip yeniden deneyin.'; } };
  $('#t-paylas').onclick = () => gonder.paylas(structuredClone(p)); $('#t-yazdir').onclick = () => gonder.yazdir(structuredClone(p));
  kok.querySelectorAll('[data-surum]').forEach(b => b.onclick = () => b.dataset.surum !== surum && surumSec(b.dataset.surum));
  kok.querySelectorAll('[data-goz-sec]').forEach(b => b.onclick = () => { $('.tas').dataset.goz = b.dataset.gozSec; gozYaz(); boyut(); yuzde ? yuzey.ciz() : serbest.ciz(); });
  duvarim = duvarKur($('.tas-pan'), { get p() { return p; }, kaydet, hafif, hepsi, sakla, vazgec });
  duzen = duzenKur({ get p() { return kolGor(); }, get k() { return kolK(); }, uygula: (f, alan) => p.kosede ? uygula(q => kolYap(q, kol, f), alan && alan + kol) : uygula(f, alan),
    oynat: (f, alan, t) => { if (!p.kosede) return cek(f, alan, t); if (kolTaban[0] !== t) kolTaban = [t, structuredClone(p)]; cek(q => kolYap(q, kol, f), alan, kolTaban[1]); }, // sürükleme başındaki bütün tasarım saklanır
    bitir: () => { yeniAdim(); hepsi(); }, yenile: () => { form(); gorun(); }, iz: q => olcu?.iz(q) });
  yanKavis = kavisCizer($('.tas-form'), { al: () => p.kolon ? { hedef: p, bilgi: k.kavis?.[0], derin: Math.max(...yerler(p).map(q => q.d)), alt: ayakBoyu(p.ayak), ust: p.y, olmaz: p.kosede ? 'Köşe dolapta yan panel kavisli yapılmıyor.' : p.tip === 'calisma' ? 'Çalışma masasında yan panel kavisli yapılmıyor.' : '' } : null, kaydet, hafif, hepsi });
  koseForm = koseFormKur({ get p() { return p; }, get k() { return k; }, get kol() { return kol; }, set kol(v) { kol = v; duzen.sec.c = duzen.sec.i = 0; yuzey.birak(); }, uygula, yenile: () => { form(); gorun(); }, sakla, bitir: () => { sonAlan = ''; hepsi(); },
    sur: (f, alan) => { kaydet(alan); if (alan && sonAlan === alan) p = structuredClone(gecmis.at(-1)); f(p); neden(sinirla()); hafif(); k = kur(p); } });
  serbest = serbestKur($('.tas-ciz svg'), $('.ser-form'), { cizNeden: t => { const n = $('#c-neden'); if (n.textContent !== t) n.textContent = t; }, get p() { return p; }, set p(v) { p = v; }, kaydet, hafif, hepsi, geri, ileriAl, vazgec, duvar: () => duvarim.html(), duvarTasi, gecmisVar: () => gecmis.length > 0, ileriVar: () => ileri.length > 0, sakla, secim, renk, SEC, acGoster, ucGoster, asamaSec, asama: () => asama, yeniAdim, turOku, yuzAc, yaziKisa, yaziAl, kulpOzet, kulpSec: kulpDegis, sigdir: desenlerSigdir });
  yuzey = yuzeyKur($('.tas-yuz svg'), $('.yuz-form'), { get p() { return p.kosede ? kolCanli(() => p, kol) : p; }, kaydet, desen: desenYenile, hafif, hepsi, geri, ileriAl, sakla, yeniAdim, gecmisVar: () => gecmis.length > 0, ileriVar: () => ileri.length > 0, kapat: () => { yuzKapat(); ($(serbestMi() ? '.ser-form' : '.tas-form').querySelector('[data-yuzac]'))?.focus(); }, bak, basa: () => { $('.tas-pan').scrollTop = 0; if (innerWidth < 900) scrollTo(0, 0); }, cizimeGec: () => { $('.tas').dataset.goz = 'sekil'; gozYaz(); boyut(); } });
}

// --- Adımlar: hepsi aynı formdadır, yalnız seçilen adım görünür. Sırayla gitmek şart değildir. ---
const ASAMA = () => serbestMi() ? ['Şekil', p.tip === 'smasa' ? 'Ayaklar' : 'İç düzen', 'Renk ve malzeme', 'Ayrıntılar'] : ['Boyut', p.tip === 'masa' ? 'Ayak ve köşe' : 'İç düzen', 'Renk ve malzeme', 'Ayrıntılar'];
function asamaYaz() {
  const l = ASAMA(), n = $('.adimlik'), h = l.map((a, i) => `<button type="button" data-no="${i + 1}"${i + 1 === asama ? ' aria-current="step"' : ''}><i>${i + 1}</i> ${a}</button>`).join('');
  if (n._h !== h) { const odak = n.contains(document.activeElement); n.innerHTML = n._h = h; if (odak) n.querySelector('[aria-current]').focus({ preventScroll: true }); }
  $('.tas').dataset.adimno = asama; const s = $('.tas-sonraki'); s.hidden = yuzde || icte() || asama === 4; s.firstElementChild.textContent = 'Sonraki adım: ' + (l[asama] || '');
}
function asamaSec(n, basa) {
  if (n === asama) return; asama = n; if (n === 2 && p.kolon && !serbestMi()) form(); asamaYaz(); // boyut elle yazılınca iç düzen bilgisi tazelenir
 
  if (basa) { const pn = $('.tas-pan'); if (innerWidth < 900) { const u = pn.getBoundingClientRect().top + scrollY - $('.tas-sahne').offsetHeight - 68; if (scrollY > u) scrollTo(0, u); } else pn.scrollTop = 0; }
  farkPlanla(); gorun(); const y = n === 4 && Object.keys(k.gruplar).length ? 0.74 : 1; if (y !== yakin) { yakin = y; if (mod === 'urun') kamKay(); }
  if (serbestMi() && innerWidth < 900 && n !== 4) { $('.tas').dataset.goz = n === 3 ? 'uc' : 'sekil'; gozYaz(); boyut(); } // telefonda renk seçerken ürün, şekil verirken çizim görünür
  if (serbestMi()) serbest.ciz();
}
function kamKay() { // ayrıntı adımında kamera yumuşakça yaklaşır
  const a = cam.position.clone(), t0 = performance.now(); kadraj(); const b = cam.position.clone(); if (azHareket.matches) return ciz();
  const f = t => { const e = Math.min(1, (t - t0) / 600), s = 1 - (1 - e) ** 3; if (kay !== no) return; cam.position.lerpVectors(a, b, s); kon.update(); ciz(); if (e < 1) requestAnimationFrame(f); else kay = 0; };
  const no = kay = ++kaySay; requestAnimationFrame(f); // yeni hareket eskisini durdurur
}
let kay = 0, kaySay = 0;

// --- Desen ve kulp çizim alanı ---
function yuzAc(hedef) { icKapat(); yuzde = true; yuzey.ac(hedef); surumYaz(); hepsi(); bak(yuzey.yuz()); $('.yuz-form [data-is=kapat]').focus({ preventScroll: true }); if (innerWidth < 900) scrollTo(0, 0); }
function yuzKapat(sessiz) { if (!yuzde) return; yuzde = false; surumYaz(); if (!sessiz) hepsi(); }
function bak(yz) { // kamerayı işlenen yüze çevir
  const v = { on: [0.35, 0.22, 1], ust: [0.25, 1.3, 1], sag: [1.5, 0.3, 0.8], sol: [-1.5, 0.3, 0.8] }[yz]; if (kolNo() === 2) { const b = konum(p).b, [x, , z] = v; v[0] = x * Math.cos(b) + z * Math.sin(b); v[2] = z * Math.cos(b) - x * Math.sin(b); } cam.position.copy(kon.target).add(new THREE.Vector3(...v)); kadraj(); ciz();
}
let desenBekle = 0;
function desenYenile() { if (desenBekle) return; desenBekle = requestAnimationFrame(() => { desenBekle = 0; k = kur(p); desenKur(p, k, grup, mod === 'cizim'); fiyatYaz(); ciz(); }); }
const sakla = () => { sonAlan = ''; if (serbestMi()) olculeriYaz(p); taslakYaz(p, surum); fiyatYaz(); }, yeniAdim = () => { sonAlan = ''; };
// Formdaki kısa yol: ilk yazıyı ekler, değiştirir veya siler. Yeri ve boyu çizim alanından ayarlanır.
const ilkYazi = () => p.desen?.find(q => q.tur === 'yazi'), yaziAl = () => ilkYazi()?.yazi || '';
function yaziKisa(metin) {
  let it = ilkYazi(); if (!metin.trim()) { if (it) p.desen = p.desen.filter(q => q !== it); return desenYenile(); }
  if (!it) { const y = yaziDesen(p, metin); it = y; (p.desen ??= []).push(it); const sag = it.u + it.g / 2 / p.g, en = yaziEni(it), o = Math.min(1, it.g / en); it.h = Math.max(15, it.h * o); it.g = yaziEni(it); if (it.yuzey === 'ust' && p.tip !== 'smasa') it.u = sag - it.g / 2 / p.g; }
  else { const o = it.g / yaziEni(it); it.yazi = metin; it.g = Math.max(20, yaziEni(it) * o); const en = it.yuzey === 'sag' || it.yuzey === 'sol' ? p.d * 0.9 : p.g * 0.9; if (it.g > en) { it.h = Math.max(15, it.h * en / it.g); it.g = en; } }
  desenYenile();
}
const kulpOzet = () => { const g = Object.values(k.gruplar).find(q => q.kulp && !q.kulpsuz)?.kulp; return g && g.model !== 'gizli' ? `Şu an ${KULP[g.model].ad.toLocaleLowerCase('tr')}${KULP_RENK[g.renk] ? ', ' + KULP_RENK[g.renk].toLocaleLowerCase('tr') : ''}, ${cm(g.boy)} cm${Object.keys(p.kulpOzel || {}).length ? '. Bazı kapaklar farklı' : ''}.` : 'Şu an kulp yok.'; };
export const yuzDugme = (kulpVar, ozet) => `<fieldset class="yuz-cagri"><legend>${kulpVar ? 'Kulp ayarı ve CNC deseni' : 'CNC deseni'}</legend><p class="soluk kucuk">${kulpVar ? ozet + ' Kulpların yerini, boyunu ve rengini değiştirin; ' : ''}${kulpVar ? 'k' : 'K'}apağa veya tablaya desen, yazı ve kendi çiziminizi yerleştirin.</p><div class="ikili2"><button type="button" class="btn" data-yuzac="desen">Desen ve yazı çiz</button>${kulpVar ? '<button type="button" class="btn bos" data-yuzac="kulp">Kulbu ayarla</button>' : ''}</div></fieldset>`;

// --- Geçmiş ---
function kaydet(alan = '', e = structuredClone(p)) { if (alan && alan === sonAlan) return; sonAlan = alan; ileri = []; gecmis.push(e); if (gecmis.length > 60) { gecmis.shift(); if (taban[surum]) taban[surum]--; } }
const vazgec = () => { if (gecmis.length) p = gecmis.pop(); sonAlan = ''; };
const geri = () => adimla(gecmis, ileri, 'geri'), ileriAl = () => adimla(ileri, gecmis, 'ileri');
function adimla(al, ver, ad) {
  if (!al.length) return; const t = p.tip; ver.push(p); p = al.pop(); sonAlan = ''; yuzey.birak(); kayitBilgi(); if (gecmis.length < taban[surum]) { taban[surum] = 0; acikKayit[surum] = null; } if (t !== p.tip) yuzKapat(true); hepsi(t !== p.tip);
  const on = '#' + (yuzde ? 'z' : serbestMi() ? 'f' : 't') + '-', b = $(on + ad); (b?.disabled ? $(on + (ad === 'geri' ? 'ileri' : 'geri')) : b)?.focus({ preventScroll: true });
}
// Yazı ve sayı kutusunda form yeniden çizilmez; yalnız düğmelerin durumu güncellenir
const gecmisDugme = () => { for (const a of ['t', 'f', 'z']) { const g = $(`#${a}-geri`), i = $(`#${a}-ileri`); if (g) g.disabled = !gecmis.length; if (i) i.disabled = !ileri.length; } };
export const gecmisHtml = (a, g, i) => `<div class="gecmis" role="group" aria-label="Geçmiş"><button type="button" class="btn bos" id="${a}-geri" ${g ? '' : 'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3"/></svg><span>Geri al</span></button><button type="button" class="btn bos" id="${a}-ileri" ${i ? '' : 'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 5 5-5 5M20 10H10a5 5 0 0 0 0 10h3"/></svg><span>İleri al</span></button></div>`;
function degis(f, alan) { kaydet(alan); f(p); neden(sinirla()); hepsi(); }
// Dolap işlemi: olmazsa nedeni görünür ve geçmişe boş adım yazılmaz
function uygula(f, alan) {
  const e = structuredClone(p), r = f(p), l = [...(Array.isArray(r) ? r : [typeof r === 'string' ? r : r?.not]), ...sinirla()]; neden(l);
  if (JSON.stringify(e) !== JSON.stringify(p)) { kaydet(alan, e); hepsi(); } else { form(); gorun(); }
}
// Sürükleme: her kare baştaki halden hesaplanır, böylece geri çekince hiçbir bölüm bozulmaz
function cek(f, alan, taban) { kaydet(alan, structuredClone(taban)); p = structuredClone(taban); const r = f(p); neden([r, ...sinirla()]); hafif(); }
const sinirla = () => sinirKurali(p, serbestMi()), kulpDegis = v => kulpSec(p, v);
let nedenSil = 0;
// "Bu fiyata neler dahil?": fiyatın yanında açılan, pencere olmayan kutu
function dahilKur() {
  const d = $('#t-dahil'), kutu = $('#t-dahil-kutu'), kapat = () => { kutu.hidden = true; d.setAttribute('aria-expanded', false); };
  d.onclick = () => {
    if (!kutu.hidden) return kapat();
    kutu.innerHTML = `${dahilHtml()}<div class="dugmeler"><button type="button" class="btn bos" data-dahil="dokum">Fiyat dökümünü aç</button><button type="button" class="btn bos" data-dahil="kapat">Kapat</button></div>`;
    kutu.hidden = false; d.setAttribute('aria-expanded', true); kutu.scrollTop = 0;
  };
  kutu.onclick = e => { const b = e.target.closest('[data-dahil]'); if (!b) return; kapat(); if (b.dataset.dahil === 'dokum') dokumAc(); else d.focus(); };
  const disarida = e => !kutu.hidden && !kutu.contains(e.target) && !d.contains(e.target);
  addEventListener('pointerdown', e => disarida(e) && kapat(), true);
  addEventListener('focusin', e => disarida(e) && kapat());
  addEventListener('keydown', e => { if (e.key === 'Escape' && !kutu.hidden) { kapat(); d.focus(); } });
  addEventListener('hashchange', kapat);
}
// WhatsApp bağlantısı her değişiklikte hazırlanır; dokununca beklenen bir iş kalmaz, açılır pencere engeline takılmaz
let waSon = '', waNo = 0;
async function waYaz() {
  const a = $('#t-wa'); if (!a) return;
  const q = structuredClone(p), anahtar = JSON.stringify(q) + fiyat(q).toplam; if (anahtar === waSon) return;
  waSon = anahtar; const no = ++waNo;
  a.href = waAdres(waMesaj(q)); // bağlantı hazır olana kadar tasarım adresi olmadan
  let adres = '';
  try { adres = location.origin + location.pathname + '#t=' + await kodla(q); } catch (e) { console.error(e); }
  if (no !== waNo) return;
  a.href = waAdres(waMesaj(q, adres));
  $('#t-wa-not').textContent = !adres || adres.length > WA_UZUN ? 'Tasarım bağlantısı mesaja eklenemedi. “Bağlantıyı paylaş” ile ayrıca gönderin.' : q.yazi || q.desen?.some(d => d.tur === 'yazi') ? 'Tasarıma yazdığınız yazı, mesajdaki bağlantıyı açan herkese görünür.' : '';
}
function neden(l) { // değer değiştirildiyse veya işlem yapılamadıysa nedeni
  const t = [...new Set(l.filter(Boolean))].join(' '), n = $('#t-neden'); if (n.textContent !== t) n.textContent = t; clearTimeout(nedenSil); if (t) nedenSil = setTimeout(() => n.textContent = '', 9000);
}
// --- Kontroller ---
const secim = (ad, alan, l, deger) => `<fieldset><legend>${ad}</legend><div class="secenek">${Object.entries(l).map(([v, a]) => `<label><input type="radio" name="t-${alan}" value="${v}" ${(deger || p[alan] || Object.keys(l)[0]) === v ? 'checked' : ''}><span>${a}</span><small class="fark-sec"></small></label>`).join('')}</div></fieldset>`;
const renk = (ad, alan) => `<fieldset class="renk-sec"><legend>${ad}: <span>${MALZEME[p[alan]].ad}</span></legend>${MALZEME_GRUP.map(([g, l]) => `<div class="renk-grup" role="group" aria-label="${g}"><b aria-hidden="true">${g}</b><div class="renkler">${l.map(([v, m]) => `<label title="${m.ad}"><input type="radio" name="t-${alan}" value="${v}" ${p[alan] === v ? 'checked' : ''} aria-label="${m.ad}"><span style="${renkStil(m)}"></span><small class="fark-sec"></small></label>`).join('')}</div></div>`).join('')}</fieldset>`;
const surgu = (ad, alan) => { const [a, b] = TIPLER[p.tip][alan]; return `<div class="surgu"><label for="t-${alan}">${ad}</label><input type="range" id="t-${alan}" min="${a}" max="${b}" step="1" value="${p[alan]}"><span class="sayi"><input type="number" id="n-${alan}" min="${a / 10}" max="${b / 10}" step="0.1" value="${p[alan] / 10}" aria-label="${ad}, santimetre"> cm</span></div>`; };

function form() {
  const odak = document.activeElement, ok = kok.contains(odak) && (odak.id ? '#' + odak.id : odak.dataset?.dz ? `[data-dz="${odak.dataset.dz}"]` : odak.name ? `[name="${odak.name}"]:checked` : null);
  const T = TIPLER[p.tip], m = p.tip === 'masa', f = fiyat(p), kapakVar = k.hucreler.some(h => h.tur === 1), cepheVar = k.hucreler.some(h => h.tur) || p.tip === 'calisma' && !!p.keson;
  $('.tas-form').innerHTML = `
  <div class="tas-bas">${gecmisHtml('t', gecmis.length, ileri.length)}</div>
  <div class="t-uyari" role="status">${uyariHtml()}</div>
  <section data-asama="1"><fieldset><legend>Mobilya</legend><div class="basla-iki" role="group" aria-label="Başka başlama yolları"><button type="button" class="btn bos" id="t-olcuyle" aria-haspopup="dialog">Ölçünüzle başlayın</button><button type="button" class="btn bos" id="t-yazarak" aria-haspopup="dialog">Yazarak başlayın</button></div><div class="modeller">${Object.entries(TIPLER).map(([v, t]) => `<label><input type="radio" name="t-tip" value="${v}" ${v === p.tip ? 'checked' : ''}><span>${onResim(ORNEKLER[v])}<b>${t.ad}</b></span></label>`).join('')}</div></fieldset>
  <fieldset><legend>Ölçü</legend>${surgu(p.kosede ? '1. kolun eni' : 'Genişlik', 'g')}${surgu('Yükseklik', 'y')}${surgu(p.kosede ? '1. kolun derinliği' : 'Derinlik', 'd')}<button type="button" class="metin olc-ac" data-rehber aria-haspopup="dialog">Nasıl ölçerim?</button> <button type="button" class="metin olc-ac" data-sigar aria-haspopup="dialog">Evime girer mi?</button></fieldset>
  ${koseForm.html()}
  <div class="t-kontrol" role="status"></div>
  ${duvarim.html()}
  ${p.tip === 'calisma' ? '<p class="soluk kucuk">Çalışma masası “Şeklini de değiştir” ile serbest tasarıma çevrilemez: serbest modüllerde diz boşluğu ve tek parça tabla yoktur.</p>' : p.kosede ? '<button class="btn bos" id="t-cevir" disabled aria-describedby="t-cevir-ne">Şeklini de değiştir</button><p class="soluk kucuk" id="t-cevir-ne">Köşe dolap serbest tasarıma çevrilemez: serbest tasarımda modüller tek duvarda durur, 2. kol kaybolurdu. Önce köşeyi kaldırın.</p>' : '<button class="btn bos" id="t-cevir">Şeklini de değiştir</button>'}${['dolap', 'kitaplik', 'vestiyer'].includes(p.tip) ? '<button class="btn bos" id="t-egik">Tavanım eğik</button>' : ''}</section>
  <section data-asama="2">
  ${koseForm.kolSec()}${m ? '' : duzen.html()}
  ${kapakVar && (m || duzen.kapakli()) ? secim('Bütün kapakların açılışı', 'acilim', ACILIM) + `<p class="not" role="status" id="t-not">${yedek()}</p>` : ''}
  ${m || p.tip === 'calisma' ? secim('Tabla kalınlığı', 'tabla', TABLA, String(p.tabla || (m ? 36 : 18))) + '<p class="soluk kucuk">36 mm, iki kat 18 mm levhanın yapıştırılmasıdır. 30 mm ayrı levhadır, fiyatı örnektir.</p>' : ''}
  ${m ? secim('Ayak', 'masaAyak', SEC.masaAyak) + `<div class="surgu"><label for="t-kose">Köşe</label><input type="range" id="t-kose" min="0" max="400" step="10" value="${p.kose}"><span class="sayi">${cm(p.kose)} cm</span></div>${kenarHtml(p, k.parcalar[0].kenar, k.parcalar[0].kal, 't', MALZEME[p.malzeme])}` : secim('Ayak', 'ayak', p.tip === 'calisma' ? SEC_SABIT : SEC.ayak)}
  ${kesonHtml(p, k)}</section>
  <section data-asama="3">${SASIRT_HTML}${renk(m ? 'Ahşap' : 'Gövde', 'malzeme')}
  ${cepheVar ? renk('Kapak ve çekmece', 'kapakMalzeme') : ''}<button type="button" class="btn bos" data-numune-sec aria-haspopup="dialog">Renk numunesi isteyin</button></section>
  <section data-asama="4">${cepheVar ? (kapakVar ? p.acilim === 'kepenk' ? '<p class="soluk kucuk">Kepenk çıtalı ve düzdür, kapak yüzeyi seçilmez.</p>' : secim('Kapak yüzeyi', 'kapak', SEC.kapak) : '') + (k.hucreler.some(h => h.tur === 2) || p.keson ? secim('Çekmece yüzeyi (CNC)', 'cekmeceYuzey', SEC.cnc, cekmeceYuzeyi(p)) : '') + secim('Kulp', 'kulp', SEC.kulp, kulpAyari(p, kapakVar ? 'kapak' : 'cekmece').model) + (donanimAdedi(k).mentese ? secim('Menteşe', 'mentese', SEC.mentese) : '') + (donanimAdedi(k).ray ? secim('Çekmece rayı', 'ray', SEC.ray) : '') : ''}
  ${yanKavis.html()}
  <div class="alan"><label for="t-yazi">CNC ile kazınacak yazı (isteğe bağlı)</label><input id="t-yazi" maxlength="60" value="${yaziAl().replace(/[&"<]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;' })[c])}" placeholder="Örneğin bir isim veya tarih" autocomplete="off"></div>
  ${koseForm.kolSec('Desen ve kulp çizimi bu kolun kapaklarını açar.')}${yuzDugme(cepheVar, kulpOzet())}
  ${kabloHtml(p, k)}
  <details ${el.detay ? 'open' : ''}><summary>Fiyat nasıl oluşuyor?</summary><dl class="kalem">${kalemHtml(f)}</dl><p class="soluk kucuk">Montaj dahildir. Fiyat yerinde ölçüden sonra kesinleşir.</p></details>
  <button class="metin" id="t-sifir">Bu mobilyayı baştan başlat</button></section>`;
  if (p.kolon) { const s = $('.tas-form .dz-serit'); if (s) s.scrollLeft = el.serit || 0; duzen.semaYaz($('.tas-form')); } kontrolYaz();
  if (ok) { const h = $(ok); (h && !h.disabled ? h : $('.dz-b[aria-pressed=true]'))?.focus({ preventScroll: true }); }
}
const yedek = () => yedekNotu(k);
// Kullanışlılık ve sağlamlık uyarıları; seçim müşterinindir
const kontrolYaz = () => { const l = p.kolon ? dolapUyari(p) : [], h = (p.kosede ? koseForm.uyariHtml() : l.map(t => `<p class="not dikkat">${t}</p>`).join('')) + (duvaraSabit(p) && p.ayak !== 'tekerlek' ? `<p class="not">${SABIT_NOT}</p>` : ''); for (const e of kok.querySelectorAll('.t-kontrol')) if (e._u !== h) e.innerHTML = e._u = h; };
function baglan() {
  const f = $('.tas-form');
  f.addEventListener('input', e => {
    const t = e.target, id = t.id; if (koseForm.girdi(t)) return;
    if (/^t-[gyd]$/.test(id) || id === 't-kose') { const a = id.slice(2); kaydet(a); if (p.kolon && sonAlan === a) p = structuredClone(gecmis.at(-1)); p[a] = +t.value; neden(sinirla()); const n = $('#n-' + a); if (n) n.value = p[a] / 10; else t.nextElementSibling.textContent = cm(p[a]) + ' cm'; hafif(); }
    else if (id === 't-yazi') { kaydet('yazi'); yaziKisa(t.value); }
  });
  f.addEventListener('change', e => {
    const t = e.target, id = t.id;
    if (kesonDegisti(t, k, uygula) || kabloDegisti(t, k, uygula) || koseForm.degisti(t)) return;
    if (/^dz-/.test(t.name || id)) duzen.degisti(t);
    else if (t.name === 't-tip') { kaydet(); duzen.bastan(); kol = 1; neden([]); p = duvarTasi(p, yeniDuzen(turOku(t.value)) || ornek(t.value)); hepsi(true); $('[name=t-tip]:checked')?.focus({ preventScroll: true }); } // o türde son yapılan tasarım geri gelir
    else if (id === 't-kenarOlcu' || id === 't-kenarDerin') degis(q => kenarOlcuYaz(q, id.slice(2), +t.value));
    else if (/^n-/.test(id)) { // form yeniden çizilmez; aksi halde aynı anda tıklanan düğme kaybolur
      const a = id.slice(2); if (!(+t.value > 0)) { t.value = p[a] / 10; return; } kaydet(); p[a] = t.value * 10; neden(sinirla());
      for (const b of ['g', 'y', 'd']) { $('#n-' + b).value = p[b] / 10; $('#t-' + b).value = p[b]; } hafif(); k = kur(p); sakla();
    } else if (id === 't-yazi') { sonAlan = ''; taslakYaz(p); gecmisDugme(); }
    else if (t.type === 'radio') { const a = t.name.slice(2), f = q => hazirSecim(q, a, t.value); a === 'ayak' && p.kolon ? uygula(f) : degis(f); if (t.name === 't-acilim') acGoster(); }
    else if (t.type === 'range') { sonAlan = ''; hepsi(); }
  });
  f.addEventListener('focusin', e => { if (e.target.id === 't-yazi') bak(ilkYazi()?.yuzey || (p.y > 1100 ? 'sag' : 'ust')); }); // yazının kazınacağı yüzeyi göster
  f.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (kesonTikla(b, k, uygula) || kabloTikla(b, k, uygula)) return; if (b.dataset.ks) return koseForm.tikla(b);
    if (b.dataset.sigdir) desenlerSigdir();
    else if (b.dataset.dz) duzen.tikla(b);
    else if (b.dataset.yuzac) yuzAc(b.dataset.yuzac);
    else if (b.id === 't-geri') geri(); else if (b.id === 't-ileri') ileriAl();
    else if (b.id === 't-cevir') { const sade = p.kolon && (p.kolon.some(q => q.kapak.some(z => z.ac)) || k.parcalar.some(s => /Çekmece dikmesi|Pantolon askılığı|Eğimli raf/.test(s.ad))); surumSec('serbest', serbesteCevir(p)); $('[data-surum=serbest]').focus(); scrollTo(0, 0); serbest.not(p.tip === 'sdolap' ? 'Serbest tasarımda her sütun ayrı bir modül olur. Bitişik modüller tek yan panel paylaşır; isterseniz aşağıdan kapatabilirsiniz.' + (sade ? ' Kapak arkasındaki çekmeceler, pantolon askılığı, eğimli raflar ve farklı kapak açılışları sade hale geldi.' : '') : 'Masa dört kare ayakla açıldı. Ayak modelini aşağıdan değiştirebilirsiniz.'); }
    else if (b.id === 't-olcuyle') basla('olcu'); else if (b.id === 't-yazarak') basla('yaz');
    else if (b.id === 't-egik') egikTavan();
    else if (b.id === 't-sifir') { kaydet(); duzen.bastan(); kol = 1; p = duvarTasi(p, ornek(p.tip)); hepsi(true); }
  });
  f.addEventListener('pointerdown', duzen.basla); f.addEventListener('keydown', duzen.tus); for (const a of ['touchmove', 'contextmenu']) f.addEventListener(a, duzen.dokun, { passive: false });
  f.addEventListener('scroll', e => { if (e.target.classList?.contains('dz-serit')) el.serit = e.target.scrollLeft; }, true);
  f.addEventListener('toggle', e => { if (e.target.classList.contains('dz-hazir')) duzen.hazirAc(e.target.open); else if (e.target.classList.contains('kose-dolap')) koseForm.ac(e.target.open); else el.detay = e.target.open; }, true);
  // Seçili kablo deliği: başka yere dokununca seçim düşer; Delete ve Backspace deliği siler (seçili modülden önce)
  const birakDelik = e => { if (seciliDelik() && !e.target.closest?.('.kablo, [data-delik], .gecmis')) delikSec(''); };
  document.addEventListener('pointerdown', birakDelik, true); document.addEventListener('focusin', e => { const q = e.target.closest?.('[data-t]'); if (q) q.dataset.delik ? delikSec(q.dataset.delik) : birakDelik(e); }, true);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Delete' && e.key !== 'Backspace' || !seciliDelik() || e.repeat || e.ctrlKey || e.altKey || e.metaKey || yuzde || document.querySelector('dialog[open]')) return;
    const h = e.target; if (!kok.offsetParent || h.isContentEditable || h.closest?.('textarea, select, input:not([type=range], [type=checkbox], [type=radio])')) return;
    if (kabloSil(kur(p), serbestMi() ? serbest.islem : uygula)) e.preventDefault();
  }, true);
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && ['z', 'y'].includes(e.key.toLowerCase()) && document.body.dataset.gor === 'tasarla' && e.target.type !== 'text' && e.target.type !== 'number' && !document.querySelector('dialog[open]')) { e.preventDefault(); e.shiftKey || e.key.toLowerCase() === 'y' ? ileriAl() : geri(); } });
}
// Boşa düşen veya taşan desenler formda söylenir, tek düğmeyle yerine alınır
const uyariHtml = () => { const not = l => l.map(t => `<p class="not">${kac(t)}</p>`).join(''), l = desenUyari(p, k); return (l.length ? `${not(l)}<button type="button" class="btn bos" data-sigdir="1">Desenleri yüzeye sığdır</button>` : '') + not(malzemeUyari(p, k)); };
const kac = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function desenlerSigdir() { kaydet(); desenSigdir(p); hepsi(); }
function hucreCevir(h) {
  if (yuzde) return; // desen çizerken bölmeler değişmez
  if (serbestMi()) return serbest.bolmeCevir(h);
  const q = k.hucreler.find(x => x.k === h); if (!p.kolon || !q) return; if (p.kosede) kol = q.kol; duzen.sec.c = q.c; duzen.sec.i = q.i; if (asama !== 2) asamaSec(2); form(); gorun(); $('.dz-kutu')?.scrollIntoView({ block: 'start' });
}

function ucGoster() { // telefonda çizim yerine 3B görünümü öne al
  if (serbestMi() && innerWidth < 900) { $('.tas').dataset.goz = 'uc'; gozYaz(); boyut(); }
}
function acGoster() { // seçilen açılış biçimini hareketle göster
  ucGoster();
  if (mod !== 'urun' || !Object.keys(k.gruplar).length) return;
  acik = 0; hedefAcik = 1; $('#t-ac').setAttribute('aria-pressed', true); $('#t-ac').textContent = 'Kapakları kapat'; oynat();
}
const acDugme = () => ($('#t-oda').hidden = mod === 'cizim', $('#t-isik').hidden = mod === 'cizim' || !k.led.length, $('#t-insan').hidden = mod === 'cizim', $('#t-giysi').hidden = mod === 'cizim' || p.tip !== 'dolap' || serbestMi(), $('#t-icg').hidden = mod === 'cizim', $('#t-ac').hidden = mod === 'cizim' || !Object.keys(k.gruplar).length);
let bekle = 0;
function hafif() { // Sürgü çekilirken kare başına bir kez yenile
  if (bekle) return; bekle = requestAnimationFrame(() => { bekle = 0; if (serbestMi()) olculeriYaz(p); model(); fiyatYaz(); if (p.kolon) duzen.semaYaz($('.tas-form')); koseForm.yenile(); });
}
function hepsi(yeniTip) { const oneri = $('.renk-oneri'); if (oneri && oneri.dataset.icin !== surum + p.tip) oneri.remove(); sinirla(); if (!p.kosede) kol = 1; if (p.kolon) duzen.toparla(); $('.tas').classList.toggle('yan', p.tip === 'sdolap'); $('.tas').classList.toggle('ayak-ozel', p.ayakBicim === 'ozel'); model(yeniTip); if (yuzde) { yuzey.ciz(); yuzey.form(); } else if (serbestMi()) { serbest.ciz(); serbest.form(); } else form(); fiyatYaz(); taslakYaz(p, surum); acDugme(); asamaYaz(); $('#t-ipucu').textContent = k.hucreler.length === 0 || yuzde ? 'Döndürmek için sürükleyin' : serbestMi() ? 'Döndürmek için sürükleyin, bölmeyi değiştirmek için dokunun' : 'Döndürmek için sürükleyin, bölüm seçmek için dokunun'; }

function fiyatYaz() {
  const h = serbestMi() ? serbest.hata() : [];
  const f = fiyat(p); $('#t-fiyat').textContent = tl(f.toplam); toplamFarki(f.toplam); farkPlanla(); $('#t-sip').disabled = $('#t-sepet').disabled = h.length > 0;
  kok.querySelectorAll('.kalem').forEach(e => e.innerHTML = kalemHtml(f)); const n = $('#t-not'); if (n && !serbestMi()) n.textContent = yedek(); if (serbestMi()) serbest.durum();
  for (const e of kok.querySelectorAll('.t-uyari')) { const u = uyariHtml(); if (e._u !== u) e.innerHTML = e._u = u; } kontrolYaz(); duvarim.yenile(); gecmisDugme();
  $('#t-sure').textContent = h.length ? 'Önce uyarıyı giderin' : `Yaklaşık ${sureHafta(p)} haftada teslim`;
  waYaz();
  $('#t-cizip').textContent = p.tip === 'smasa' ? 'Üstten görünüş. Kare araları 10 cm.' : 'Önden görünüş. Kare araları 10 cm.';
}

// --- Renk kolaylığı ---
let sonCift = null;
function sasirtBas() { // uyumlu bir çift uygular; tek “Geri al” ile döner
  const c = sasirt(p, sonCift); if (c) { sonCift = c; kaydet(); p = renkUygula(p, c); hepsi(); }
  const alan = kok.querySelector(serbestMi() ? '.ser-form' : '.tas-form'), not = alan.querySelector('.sasirt-not');
  not.textContent = !c ? 'Bu tasarımda denenecek başka uyumlu renk yok.' : `Yeni renk: ${renkAdi(p)}.` + (modulRengiVar(p) ? ' Yalnız genel renk değişti; modüllere ayrıca verdiğiniz renkler aynı kaldı.' : '');
  alan.querySelector('[data-sasirt]').focus({ preventScroll: true });
}
// Odada denenen renk kendiliğinden geçmez; pencere kapanınca sorulur
function renkOner(c) {
  $('.renk-oneri')?.remove(); const q = renkUygula(p, c); if (renkAyni(q, p)) return;
  const d = document.createElement('div'); d.className = 'renk-oneri'; d.dataset.icin = surum + p.tip;
  d.innerHTML = `<p class="kucuk">Odada denediğiniz renk: ${renkAdi(q)}. Tasarımınız değişmedi.</p><button type="button" class="btn">Bu rengi tasarıma uygula</button><button type="button" class="btn bos">Vazgeç</button>`;
  const [uygulaD, vazgecD] = d.querySelectorAll('button'), bitir = () => { d.remove(); $('#t-foto').focus({ preventScroll: true }); };
  uygulaD.onclick = () => { kaydet(); p = renkUygula(p, c); bitir(); hepsi(); kayitBilgi('Renk tasarıma uygulandı. Beğenmezseniz “Geri al”.'); };
  vazgecD.onclick = bitir; $('#t-foto').after(d); uygulaD.focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest' });
}

// --- Fiyat farkı: toplamın yanında, işlemin başındaki fiyata göre ---
// tabanP: son biten işlemdeki tasarım; fiyatı o anki tarifeyle hesaplanır
let tabanP = null, tabanF = 0, sonF = 0, basili = false, surukluyor = false, farkSil = 0, duyurIs = 0;
const farkSifirla = () => { tabanP = null; onbellek.clear(); };
function birak() { basili = false; setTimeout(() => { if (surukluyor) fiyatYaz(); }); }
function farkGoster(n, kalici) {
  const e = $('#t-fark'), y = farkYazi(n); clearTimeout(farkSil);
  if (y) e.textContent = y; e.classList.toggle('acik', !!y); e.dataset.yon = n > 0 ? 'arti' : 'eksi'; if (!y) e.textContent = '';
  if (y && !kalici) farkSil = setTimeout(() => { e.classList.remove('acik'); e.textContent = ''; }, 4000);
}
const duyur = t => { clearTimeout(duyurIs); duyurIs = setTimeout(() => $('#t-duyur').textContent = t, 100); };
function toplamFarki(toplam) {
  if (!tabanP || tabanP.tip !== p.tip) { // açılış, tür veya sürüm değişimi: fark yazılmaz
    const ilk = !sonF; tabanP = structuredClone(p); sonF = toplam; surukluyor = false; farkGoster(0); if (!ilk) duyur(tl(toplam)); return;
  }
  if (basili) { if (!surukluyor) { tabanF = fiyat(tabanP).toplam; surukluyor = true; } sonF = toplam; return farkGoster(toplam - tabanF, true); } // sürerken susar
  if (!surukluyor && toplam === sonF) { tabanP = structuredClone(p); return; }
  const n = toplam - (surukluyor ? tabanF : fiyat(tabanP).toplam); tabanP = structuredClone(p); sonF = toplam; surukluyor = false;
  farkGoster(n); duyur(farkYazi(n) ? `${tl(toplam)}, ${farkYazi(n)}` : tl(toplam));
}
// --- Seçmeden önce fark: her seçenek kopyada gerçek seçim koduyla uygulanır; yalnız görünen adımda ve boşta ---
const onbellek = new Map(); let onAnahtar = '', farkBekle = 0;
function farkPlanla() { clearTimeout(farkBekle); farkBekle = setTimeout(() => window.requestIdleCallback ? requestIdleCallback(secenekFarklari, { timeout: 500 }) : secenekFarklari(), 120); }
function secenekUygulama(g) { // kopyada uygulanamayan seçenek için boş döner
  const [on, alan] = [g.name?.slice(0, 2), g.name?.slice(g.name.indexOf('-') + 1)], v = g.value;
  if (g.dataset.ayak) return q => serbest.onizle(q, 'ayakbicim', g.dataset.ayak);
  const ad = { ac: 'acilimUygula', yuz: 'yuzUygula', raf: 'rafUygula', arka: 'arkaUygula', arkahepsi: 'arkaHepsiUygula', led: 'ledUygula', isik: 'isikUygula' };
  if (on === 'ks') return alan === 'tur' ? q => { q.kosede.tur = v; sinirKurali(q); } : null;
  if (on === 'dz') return ad[alan] && (q => { kolYap(q, kolNo(), y => duzen[ad[alan]](y, v)); sinirKurali(q); });
  if (on !== 't-' && on !== 'f-' || alan === 'tip') return null;
  return q => { serbestMi() ? serbest.onizle(q, alan, v) : hazirSecim(q, alan, v); sinirKurali(q, serbestMi()); };
}
function secenekFarklari() {
  if (basili) return farkPlanla();
  if (yuzde || !kok.offsetParent) return;
  const an = JSON.stringify(p) + fiyat(p).toplam; if (an !== onAnahtar) { onAnahtar = an; onbellek.clear(); }
  let taban; const basla = performance.now();
  for (const g of $(serbestMi() ? '.ser-form' : '.tas-form').querySelectorAll('input[type=radio], [data-ayak]')) {
    const kutu = g.dataset.ayak ? g : g.closest('label'); if (!kutu.offsetParent) continue;
    const uygula = secenekUygulama(g); if (!uygula) continue;
    const secili = g.checked || g.getAttribute('aria-pressed') === 'true', ad = g.name + g.value + (g.dataset.ayak || '') + (g.dataset.i || '');
    let y = kutu.querySelector('.fark-sec'); if (!y) { y = document.createElement('small'); y.className = 'fark-sec'; kutu.append(y); }
    if (!secili && !onbellek.has(ad)) {
      if (taban !== undefined && performance.now() - basla > 12) return void (farkBekle = setTimeout(secenekFarklari, 16)); // kalanı sonraki dilimde; ekran donmasın
      try { onbellek.set(ad, farkYazi(secimFarki(p, uygula, taban ??= fiyat(p).toplam))); } catch { onbellek.set(ad, ''); }
    }
    const t = secili ? '' : onbellek.get(ad); if (y.textContent !== t) y.textContent = t;
    if (g.type === 'radio' && g.getAttribute('aria-label')) { y.id = 'fark-' + g.name + '-' + g.value; g.setAttribute('aria-describedby', y.id); }
  }
}
// Fiyat çubuğundan döküme kısa yol: son adım, döküm açık, odak başlıkta
function dokumAc() {
  yuzKapat(); asamaSec(4);
  const d = $(serbestMi() ? '.ser-form' : '.tas-form').querySelector('.kalem').closest('details'); d.open = true;
  d.scrollIntoView({ block: 'start' }); d.querySelector('summary').focus({ preventScroll: true });
}

// --- 3B sahne ---
let oda, isik, vurgu, secim3, cizMat, dolgu, olcuCiz;
function sahne() {
  r = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.55;
  isik = new THREE.DirectionalLight('#fff4e4', 2.6); isik.position.set(-3, 4.5, 4); isik.castShadow = true; isik.shadow.mapSize.set(2048, 2048); isik.shadow.bias = -0.0004; isik.shadow.normalBias = 0.01; isik.shadow.radius = 9;
  Object.assign(isik.shadow.camera, { left: -2.6, right: 2.6, top: 2.8, bottom: -2, near: 1, far: 12 }); sc.add(isik);
  oda = odaKur(); sc.add(oda);
  vurgu = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#d9331f', transparent: true, opacity: 0.22, depthTest: false })); vurgu.visible = false; vurgu.renderOrder = 9; sc.add(vurgu);
  secim3 = new THREE.LineSegments(new THREE.EdgesGeometry(vurgu.geometry), new THREE.LineBasicMaterial({ color: '#d19e2e', depthTest: false, toneMapped: false })); secim3.visible = false; secim3.renderOrder = 10; sc.add(secim3);
  cizMat = new THREE.LineBasicMaterial({ color: '#dfe7ff', toneMapped: false }); dolgu = new THREE.MeshBasicMaterial({ color: '#1d3f9e', toneMapped: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
  olcuCiz = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false })); sc.add(olcuCiz);
  olcu = olcuKur($('.olculer'), { cam, tuval, yaz: olcuGir, surukle: duzen.surukle });
  kon = new OrbitControls(cam, tuval); kon.enablePan = false; kon.minPolarAngle = 0.5; kon.maxPolarAngle = Math.PI / 2 - 0.02; kon.enableZoom = true; kon.addEventListener('change', ciz); kon.addEventListener('start', () => kay = 0);
  tuval.style.touchAction = 'pan-y'; // telefonda sayfa dikey kayabilsin
  let bx, by; const isin = new THREE.Raycaster();
  icg = icGorKur($('.icg-form'), { al: () => ({ p, k, grup }), sc, cam, kon, tuval, ciz });
  const bul = e => { const b = tuval.getBoundingClientRect(); isin.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); return isin.intersectObjects(kutular)[0]?.object; };
  let parmak = 0;
  tuval.addEventListener('pointerdown', e => { parmak = e.isPrimary ? 1 : 2; bx = e.clientX; by = e.clientY; });
  tuval.addEventListener('pointerup', e => { if (!e.button && e.isPrimary && parmak === 1 && Math.hypot(e.clientX - bx, e.clientY - by) < 6) { if (icte()) return icg.tikla(e); const h = bul(e); if (h) hucreCevir(h.userData.k); } });
  tuval.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || yuzde || icte()) return; const h = bul(e); if (h !== secili) { secili = h; vurgu.visible = !!h; if (h) { vurgu.position.copy(h.position); vurgu.rotation.copy(h.rotation); vurgu.scale.copy(h.scale); } tuval.style.cursor = h ? 'pointer' : 'grab'; ciz(); } });
  tuval.addEventListener('pointerleave', () => { secili = null; vurgu.visible = false; ciz(); });
  $('.tas').addEventListener('keydown', e => { if (e.key === 'Escape' && icte() && !document.querySelector('dialog[open]') && $('#t-dahil-kutu').hidden) icKapat(true); });
  tuval.addEventListener('keydown', e => { const a = { ArrowLeft: -0.15, ArrowRight: 0.15 }[e.key]; if (a) { e.preventDefault(); const v = cam.position.clone().sub(kon.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); cam.position.copy(kon.target).add(v); kon.update(); ciz(); } });
  new ResizeObserver(boyut).observe($('.tas-gor')); baglan();
}
function boyut() {
  const b = $('.tas-gor').getBoundingClientRect(); if (!b.width || !b.height) return;
  r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.updateProjectionMatrix(); if (icte()) { if (icg.hazir) icg.kadraj(); } else if (p) kadraj(); ciz();
}
let sonKadraj = '';
function kadraj(sifirla) { // Mobilyayı ekrana sığdır, bakış açısını koru
  if (icte()) return; // ayrılmış parçaların kadrajı ic-gor.js'tedir
  const ks = p.kosede && konum(p), g = (ks ? ks.duvar1 : p.g) / 1000, y = p.y / 1000, d = (ks ? ks.duvar2 : p.d) / 1000, yon = sifirla ? new THREE.Vector3(ks ? -0.5 * ks.s : 0.5, 0.28, 1) : cam.position.clone().sub(kon.target); yon.normalize();
  const t = Math.tan(cam.fov * Math.PI / 360), dar = innerWidth < 900, en = g * 0.9 + d * 0.6 + (insan ? 1.7 : 0.42), boy = (Math.max(y, insan ? 1.75 : 0) + d * 0.35 + 0.42) * (dar ? 1.22 : 1); // darda üstteki düğmelere pay
  const u = Math.max(boy / 2 / t, en / 2 / t / cam.aspect) * (insan ? 1 : yakin) + d / 2;
  kon.target.set(ks ? ks.s * (ks.duvar1 - p.g) / 2000 : 0, y / 2 - 0.02 + (dar ? boy * 0.07 : 0), ks ? (ks.duvar2 - p.d) / 2000 : 0); cam.position.copy(kon.target).addScaledVector(yon, u); kon.minDistance = u * 0.5; kon.maxDistance = u * 1.5; kon.update();
}
// Teknik görünümde masa tablasının ölçülü kenar kesiti
function kesitYaz(teknik) {
  const s = teknik && k.parcalar.find(q => q.kenar); let e = kok.querySelector('.tk-kesit');
  if (!s) return void e?.remove();
  if (!e) { e = document.createElement('figure'); e.className = 'tk-kesit'; kok.querySelector('.tas-gor').append(e); }
  e.innerHTML = `${kesitSvg(s.kenar, s.kal, { olculu: true })}<figcaption>Kenar kesiti: ${kenarOlcuYazi(s.kenar)}, mm</figcaption>`;
}
function model(yeniTip) {
  k = kur(p);
  if (grup) { desenSil(grup); temizle(grup); } if (cizgi) temizle(cizgi); kutular.forEach(temizle); kutular = [];
  grup = mobilyaKur(p, k); sc.add(grup); cizgi = null;
  giysiYaz(); const teknik = mod === 'cizim'; oda.visible = !teknik && !icte(); oda.userData.yerlestir(p, insan, k);
  if (teknik) {
    grup.traverse(o => { if (o.isMesh) o.material = dolgu; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(cizgiKur(k), 3)); cizgi = new THREE.LineSegments(g, cizMat); sc.add(cizgi);
  }
  for (const h of k.hucreler) { const m = new THREE.Mesh(vurgu.geometry, new THREE.MeshBasicMaterial({ visible: false })); m.position.set(h.x / 1000, h.y / 1000, (h.z || 0) / 1000 + 0.004); m.scale.set(h.w / 1000, h.h / 1000, (h.d || p.d) / 1000); if (h.kol === 2) { const [x, z] = plana(p, 2, h.x, h.z || 0); m.position.set(x / 1000, h.y / 1000, z / 1000); m.rotation.y = konum(p).b; } m.userData = h; m.updateMatrixWorld(); sc.add(m); kutular.push(m); }
  vurgu.visible = false; secili = null;
  desenKur(p, k, grup, teknik);
  kesitYaz(teknik);
  if (!teknik) grup.add(ledKur(k, p.isik, isikAcik));
  if (!teknik) Object.values(grup.userData.hareketli).forEach(g => grupAc(g, icte() ? 0 : acik));
  const a = [p.g, p.y, p.d, ...(p.kosede ? [konum(p).duvar1, konum(p).duvar2, p.kosede.yon] : [])].join(); if (p.kosede && !sonKadraj.endsWith(p.kosede.yon) || !p.kosede && /s[ao][gl]$/.test(sonKadraj)) yeniTip = true; if (yeniTip || a !== sonKadraj) { kadraj(yeniTip); sonKadraj = a; }
  if (icte()) icg.yenile();
  gorun();
}
function giysiYaz() { if (giysi) giysiSil(giysi); giysi = null; if (giysili && !icte() && mod === 'urun' && p.tip === 'dolap' && p.kolon) sc.add(giysi = giysiKur(p, k)); } // yalnız görünüştür; fiyata ve kesime girmez
// Ölçü çizgileri, etiketler ve seçili sütunun tutamakları
const duzenMi = () => !!p.kolon && !serbestMi() && !yuzde && !icte() && asama === 2;
function olcuYaz() {
  const g = p.g / 2000, y = p.y / 1000, d = p.d / 2000, f = 0.11, V = (...a) => new THREE.Vector3(...a), sabit = yuzde, c = 0.025, n = [], l = [], t = [], rk = [], oz = odaOku();
  const renkAl = k => new THREE.Color(mod === 'cizim' ? '#ffffff' : (k === 'g' && !p.kosede) || k === 'd' || k === 'd2' ? zeminCizgisi(oz) : k === 'y' || k === 'g' || k === 'g2' ? duvarCizgisi(oz) : KIRMIZI);
  const cizgi = (k, ad, v, a, b, ek, ic) => { const rc = renkAl(k); for (let j = 0; j < 6; j++) rk.push(rc.r, rc.g, rc.b); n.push(a, b); for (const q of [a, b]) n.push(q.clone().add(ek), q.clone().sub(ek)); l.push({ k, ad, v, yer: a.clone().add(b).multiplyScalar(0.5), sabit, ic }); };
  if (p.kosede) koseOlcu(cizgi, V, c); else {
  cizgi('g', 'Genişlik', p.g, V(-g, 0, d + f), V(g, 0, d + f), V(0, 0, c)); cizgi('y', 'Yükseklik', p.y, V(-g - f, 0, d), V(-g - f, y, d), V(c, 0, 0)); cizgi('d', 'Derinlik', p.d, V(g + f, 0, d), V(g + f, 0, -d), V(c, 0, 0)); }
  secim3.visible = false; olcuCiz.visible = !icte();
  if (duzenMi()) {
    duzen.toparla(); const { c: C, i } = duzen.sec, P = kolGor(), no = kolNo(), Y = yerler(P), D = Math.max(...Y.map(q => q.d)), yn = no === 2 ? (a => V(a.x, a.y, a.z).applyAxisAngle(V(0, 1, 0), konum(p).b)) : a => a, W = (x, y, z) => { if (no !== 2) return V(x, y, z); const [a, b] = plana(p, 2, x * 1000, z * 1000); return V(a / 1000, y, b / 1000); }, on = q => (q.d - D / 2) / 1000 + 0.012, q = Y[C], r = q.bol[i], z = on(q), x0 = (q.x - q.w / 2) / 1000, x1 = (q.x + q.w / 2) / 1000, u = q.ay / 2000;
    if (P.kolon.length > 1) cizgi('w', `${C + 1}. sütunun iç genişliği`, q.w, W(x0, u, z), W(x1, u, z), V(0, c, 0), true);
    if (q.bol.length > 1) { const x = x0 + (x1 - x0) * 0.34; cizgi('h', 'Seçili bölümün iç yüksekliği', r.h, W(x, r.y / 1000, z), W(x, (r.y + r.h) / 1000, z), yn(V(c, 0, 0)), true); }
    secim3.visible = true; secim3.position.copy(W(q.x / 1000, (r.y + r.h / 2) / 1000, (q.d - D) / 2000 + 0.004)); secim3.rotation.y = no === 2 ? konum(p).b : 0; secim3.scale.set(q.w / 1000, r.h / 1000, q.d / 1000);
    if (!duzen.kapakli()) { q.bol.slice(1).forEach((_, j) => t.push({ tur: 'raf', c: C, i: j, yer: W(x0 + (x1 - x0) * 0.72, (q.bol[j + 1].y - 9) / 1000, z) })); Y.slice(1).forEach((b, j) => { if (j !== C && j !== C - 1) return; const a = Y[j], h = Math.min(a.h, b.h); t.push({ tur: 'dikme', c: j, yon: yn(V(1, 0, 0)), yer: W((a.x + a.w / 2 + 9) / 1000, (a.ay + (h - a.ay) * 0.5) / 1000, Math.max(on(a), on(b))) }); }); }
  }
  olcuCiz.geometry.dispose(); olcuCiz.geometry = new THREE.BufferGeometry().setFromPoints(n); olcuCiz.geometry.setAttribute('color', new THREE.Float32BufferAttribute(rk, 3)); olcu.guncelle(l, t);
}
function olcuGir(a, v) { if (serbestMi()) return neden([serbest.olc(a, v)]); if (a === 'w' || a === 'h') return duzen.olc(a, v); uygula(q => { if (a === 'g2' || a === 'd2') q.kosede[a[0]] = v; else q[a] = v; }); }
// Köşe dolapta iki kolun eni duvar üstünde, derinliği açık uçlarında yazılır
function koseOlcu(cizgi, V, c) {
  const K = p.kosede, n = konum(p), s = n.s, m = v => v / 1000, y = m(p.y), x = -s * m(p.g) / 2, z = m(p.d) / 2, X = m(n.xc), u = m(n.z + K.g / 2), f = 0.11;
  cizgi('g', '1. kolun eni', p.g, V(x, y + 0.07, -z), V(-x, y + 0.07, -z), V(0, 0.025, 0)); cizgi('g2', '2. kolun eni', K.g, V(X, y + 0.07, m(n.z - K.g / 2)), V(X, y + 0.07, u), V(0, 0.025, 0)); cizgi('y', 'Yükseklik', p.y, V(x - s * f, 0, z), V(x - s * f, y, z), V(c, 0, 0));
  cizgi('d', '1. kolun derinliği', p.d, V(x - s * f, 0, z), V(x - s * f, 0, -z), V(c, 0, 0)); cizgi('d2', '2. kolun derinliği', K.d, V(X - s * m(K.d), 0, u + f), V(X, 0, u + f), V(0, 0, c));
} // etikete yazılan değer
function gorun() { // iç düzen adımında kapaklar gizlenir, içerisi görünür
  const gizli = duzenMi() && !duzen.kapakli() && mod === 'urun'; for (const g of Object.values(grup.userData.hareketli)) if (g.userData.tip !== 'cekmece') g.visible = !gizli; $('#t-ac').disabled = gizli && !k.hucreler.some(h => h.tur === 2); olcuYaz(); ciz();
}
function ciz() {
  if (istek) return;
  istek = requestAnimationFrame(() => {
    istek = 0; if (kok.closest('[hidden]') || !tuval.clientWidth) return; r.render(sc, cam);
    olcu.yerles();
  });
}
let sonT = 0, oynuyor = 0;
function oynat() {
  const no = ++oynuyor; // yeni hareket eskisini durdurur
  if (azHareket.matches) acik = hedefAcik; sonT = performance.now();
  const f = t => { if (no !== oynuyor) return; const dt = Math.min(0.05, (t - sonT) / 1000); sonT = t; acik += Math.sign(hedefAcik - acik) * Math.min(Math.abs(hedefAcik - acik), dt * 1.8); const e = acik * acik * (3 - 2 * acik); if (mod === 'urun') Object.values(grup.userData.hareketli).forEach(g => grupAc(g, e)); ciz(); if (acik !== hedefAcik) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
