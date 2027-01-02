// Sayfa geçişleri, karşılaştırma sürgüsü, galeri, sipariş ve takip
import { FIRMA, MALZEME, MALZEME_GRUP, DURUMLAR, tarifeUygula } from './ayar.js';
import { NUMUNE_SINIR, TESLIM, tasarimRenkleri } from './guven.js';
import { anaYorumlar, yorumBolumu } from './yorum.js';
import * as M from './mobilya.js';
import { SAYFALAR } from './sayfalar.js';
import { kur, tipAdi, fiyat, tl, olcu, sureHafta, ekSecim } from './mobilya.js';
import { kenarVar, kenarYazi } from './tabla-kenar.js';
import { ISLER } from './isler.js';
import { sigarMi, sigarSatirlari } from './sigar.js';
import { sigarOku, ekIsler, siparisEkle, siparisBul, kesinCevap, taslakOku, sepet, sepetYaz, sepeteEkle, teklifler, teklifEkle } from './depo.js';
import { kodla, kodCoz, temizTasarim } from './dogrula.js';
import { gorunus } from './cizim.js';
import { desenUyarilari } from './isemri.js';
import { onResim } from './resim.js';
import { duvarKisa } from './duvar-cizim.js';
import { yazdir } from './yazdir.js';
import { yonetimCiz } from './yonetim.js';
import { anaKur } from './ana.js';
import { tasarimlarimKur } from './tasarimlarim.js';

const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
export const kac = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
$$('[data-firma]').forEach(e => e.textContent = FIRMA[e.dataset.firma]);
$$('[data-bolge]').forEach(e => e.innerHTML = FIRMA.bolge.map(i => `<li>${kac(i)}</li>`).join(''));
teklifler(); // süresi dolan teklif istekleri her açılışta silinir

// --- İletişim bağlantıları ---
const baglanti = (href, metin, yeniSekme) => Object.assign(document.createElement('a'), { href, textContent: metin }, yeniSekme ? { target: '_blank', rel: 'noopener' } : {});
$$('[data-firma=eposta]').forEach(e => e.replaceChildren(baglanti('mailto:' + FIRMA.eposta, FIRMA.eposta)));
$$('dd[data-firma=telefon]').forEach(e => {
  if (!/x/i.test(FIRMA.telefon)) e.replaceChildren(baglanti('tel:' + FIRMA.telefon.replace(/[^\d+]/g, ''), FIRMA.telefon)); // örnek numara düz metin kalır
  if (FIRMA.whatsapp) e.append(document.createElement('br'), baglanti('https://wa.me/' + FIRMA.whatsapp.replace(/\D/g, ''), 'WhatsApp’tan yazın', true));
});

// --- Karşılaştırma sürgüsü ---
const KARS = new Map(); // ekrandaki sürgüler; sayfadan kalkanlar listeden düşer
const karsYenile = yenile => KARS.forEach((yaz, el) => el.isConnected ? yenile && yaz() : KARS.delete(el));
addEventListener('resize', () => karsYenile(true));
function kars(el, cizim, foto, ad, ilk = 50, { boy = 875, oncelik = false } = {}) {
  el.classList.add('kars');
  const yukle = `width="1400" height="${boy}" ${oncelik ? 'fetchpriority="high"' : 'loading="lazy"'}`;
  el.innerHTML = `<img src="${kac(foto)}" alt="${kac(ad)}, bitmiş hali" ${yukle}><img class="ciz" src="${kac(cizim)}" alt="${kac(ad)}, teknik çizimi" ${yukle}><span class="sap" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span><input type="range" min="0" max="100" step="0.5" value="${ilk}" aria-label="${kac(ad)}: çizim ile bitmiş iş arasında kaydırın">`;
  const r = $('input', el), yaz = () => { const a = +getComputedStyle(el).getPropertyValue('--alt') || 0; el.style.setProperty('--k', a + r.value * (100 - a) / 100 + '%'); r.setAttribute('aria-valuetext', `Yüzde ${Math.round(r.value)} çizim`); };
  r.addEventListener('input', () => { el.classList.remove('kay'); yaz(); });
  karsYenile(false); KARS.set(el, yaz); yaz();
  return v => { r.value = v; yaz(); };
}

// --- Ana sayfa ---
let bekleyen = null, bekleyenNot = null;
const serbestTip = p => p.tip === 'smasa' || p.tip === 'sdolap';
const ac = p => { bekleyen = structuredClone(p); const hedef = serbestTip(p) ? 'serbest' : 'tasarla'; if (location.hash === '#' + hedef) yonlendir(); else location.hash = hedef; };
const anaFiyat = anaKur(ac); // fiyat panelden değişebilir; ana sayfaya her gelişte yeniden yazılır
anaFiyat();

// --- İşler ---
let tur = 'Tümü';
function islerCiz() {
  const ek = ekIsler().map(i => ({ ...i, tur: i.tur || 'Yeni eklenen', ek: true })), hep = [...ek, ...ISLER], turler = ['Tümü', ...new Set(hep.map(i => i.tur))];
  if (!turler.includes(tur)) tur = 'Tümü';
  $('#suzgec').innerHTML = turler.map(t => `<button aria-pressed="${t === tur}">${kac(t)}</button>`).join('');
  $$('#suzgec button').forEach(b => b.onclick = () => { tur = b.textContent; islerCiz(); $('#suzgec [aria-pressed=true]').focus(); });
  const l = hep.filter(i => tur === 'Tümü' || i.tur === tur);
  $('#is-izgara').innerHTML = l.map((i, n) => `<article><div data-n="${n}"></div><div class="is-alt"><div><h2>${kac(i.ad)}</h2><p class="soluk">${kac(i.aciklama)}</p></div>${i.p && !i.ozel ? `<button class="btn bos" data-uyarla="${i.id}">Kendi ölçünüze uyarlayın</button>` : `<a class="btn bos" href="#teklif" data-benzer="${kac(i.ad)}">Benzerini isteyin</a>`}</div></article>`).join('');
  l.forEach((i, n) => kars($(`#is-izgara [data-n="${n}"]`), i.ek ? i.cizim : `img/${i.id}-cizim.webp`, i.ek ? i.foto : `img/${i.id}-foto.webp`, i.ad, 50));
  $$('[data-uyarla]').forEach(b => b.onclick = () => ac(ISLER.find(i => i.id === b.dataset.uyarla).p));
}

// --- Pencere (sipariş, paylaşım ve kısa mesajlar) ---
const dl = $('#siparis');
function pencere(html, genis) {
  dl.innerHTML = html; dl.classList.toggle('dl-genis', !!genis);
  $$('.kapat', dl).forEach(b => b.onclick = () => dl.close());
  if (!dl.open) dl.showModal();
}
const plBas = baslik => `<div class="dl-bas"><h2 id="siparis-bas">${baslik}</h2><button type="button" class="kapat" aria-label="Kapat">Kapat</button></div>`;
const mesajAc = (baslik, metin) => pencere(`<div class="tamam">${plBas(baslik)}<p>${metin}</p></div>`);
dl.addEventListener('keydown', e => { // Tab pencerenin içinde döner
  if (e.key !== 'Tab') return;
  const l = $$('button, input, select, textarea, a[href], summary, [tabindex="0"]', dl).filter(q => !q.disabled && q.getClientRects().length), [ilk, son] = [l[0], l.at(-1)];
  if (l.length && (e.shiftKey ? document.activeElement === ilk : document.activeElement === son)) { e.preventDefault(); (e.shiftKey ? son : ilk).focus(); }
});
const tasarimlarim = tasarimlarimKur({ dl, pencere, plBas: b => plBas(b) });
dl.addEventListener('click', e => { if (e.target === dl && !$('form', dl)) dl.close(); });

// --- Form yardımcıları ---
const TELEFON = /^(90)?0?5\d{9}$/;
const alanHtml = (id, ad, tur, oto) => `<div class="alan"><label for="${id}">${ad}</label><input id="${id}" type="${tur}" autocomplete="${oto}" aria-describedby="${id}-hata"><span class="hata" id="${id}-hata"></span></div>`;
// Metin formun içinde açılır; yazılanlar kaybolmaz
document.addEventListener('toggle', e => {
  const d = e.target, ic = d.matches?.('.onay-metin[open]') && d.querySelector('div'); if (!ic || ic.childElementCount) return;
  const y = $(`[data-sayfa="${d.dataset.metin}"]`).cloneNode(true); y.querySelectorAll('h1').forEach(h => h.remove()); y.querySelectorAll('[id]').forEach(q => q.removeAttribute('id'));
  y.querySelectorAll('h2').forEach(h => { const n = document.createElement('h3'); n.textContent = h.textContent; h.replaceWith(n); }); ic.append(...(y.querySelector('.metin-sayfa') || y).childNodes);
}, true);
const onayHtml = (id, metin, adres = '#kvkk', bag = 'Aydınlatma metnini okuyun') => `<div><label class="onay"><input type="checkbox" id="${id}" aria-describedby="${id}-hata"><span>${metin}</span></label><details class="onay-metin" data-metin="${adres.slice(1)}"><summary>${bag}</summary><div tabindex="0" role="region" aria-label="${bag}"></div></details><span class="hata" id="${id}-hata"></span></div>`;
function hataYaz(h) { // { alanKimliği: mesaj | false }; ilk hatalı alana odaklanır
  let ilk;
  for (const k in h) { $('#' + k + '-hata').textContent = h[k] || ''; const i = $('#' + k); i.setAttribute('aria-invalid', !!h[k]); if (h[k] && !ilk) ilk = i; }
  ilk?.focus(); return !ilk;
}

// --- Desen uyarıları ve ölçü randevusu ---
function uyariHtml(p) {
  let l = [];
  try { l = desenUyarilari(p); } catch (e) { console.error(e); }
  return l.length ? `<ul class="not uyari">${l.map(u => `<li>${kac(u)}</li>`).join('')}</ul>` : '';
}
const gunYaz = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const gunOku = s => { const [y, a, g] = s.split('-').map(Number); return new Date(y, a - 1, g); };
const gunMetni = s => gunOku(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
const tarihMetni = s => new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
function gunSinirlari() { // en erken yarından sonraki gün, en geç 45 gün sonrası
  const g = n => { const d = new Date(); d.setDate(d.getDate() + n); return gunYaz(d); };
  return { min: g(2), max: g(45) };
}
function gunHatasi(s) {
  const { min, max } = gunSinirlari();
  if (!s) return 'Ölçü için bir gün seçin.';
  if (s < min || s > max) return `${gunMetni(min)} ile ${gunMetni(max)} arasında bir gün seçin.`;
  return gunOku(s).getDay() === 0 && 'Pazar günü ölçüye gelmiyoruz. Başka bir gün seçin.';
}
const KAYIT_HATASI = 'Tarayıcınızda bu siteye ayrılan alan dolu ya da veri saklama kapalı olabilir (gizli pencerede böyle olur).';
const BASKA_ILCE = 'Bu ilçe için önce sizi arayıp uygunluğu söyleriz.';

// --- Sipariş ---
const malzemeAdi = p => MALZEME[p.malzeme]?.ad ?? '';
const kalemBaslik = p => `${kac(tipAdi(p))}, ${olcu(p)}`;
export function siparisAc(girdi, kaydedilince) {
  const liste = (Array.isArray(girdi) ? girdi : [{ tasarim: girdi, adet: 1 }]).map(q => ({ tasarim: structuredClone(q.tasarim), adet: q.adet || 1 }));
  if (!liste.length) return;
  const toplamHesapla = () => liste.reduce((t, q) => t + fiyat(q.tasarim).toplam * q.adet, 0);
  const ozet = () => `<ul class="ozet-liste">${liste.map(q => `<li><b>${kalemBaslik(q.tasarim)}</b><span>${malzemeAdi(q.tasarim)}, ${q.adet} adet, ${tl(fiyat(q.tasarim).toplam * q.adet)}</span>${ekSecim(q.tasarim) ? `<span class="soluk kucuk">${ekSecim(q.tasarim)}</span>` : ''}${uyariHtml(q.tasarim)}</li>`).join('')}</ul>
  <span>Toplam</span><strong>${tl(toplamHesapla())}</strong><span class="soluk kucuk">Tahmini fiyat. Yerinde ölçüden sonra kesinleşir, onayınız olmadan üretim başlamaz. Tahmini teslim ${Math.max(...liste.map(q => sureHafta(q.tasarim)))} hafta.</span>`;
  let toplam = toplamHesapla();
  const sinir = gunSinirlari(), ev = sigarOku();
  pencere(`<form novalidate>${plBas('Siparişi gönder')}
  <div class="ozet">${ozet()}</div>
  ${alanHtml('s-ad', 'Ad soyad', 'text', 'name')}${alanHtml('s-telefon', 'Cep telefonu', 'tel', 'tel')}
  <div class="alan"><label for="s-ilce">İlçe</label><select id="s-ilce" aria-describedby="s-ilce-hata"><option value="">İlçe seçin</option>${FIRMA.bolge.map(i => `<option>${kac(i)}</option>`).join('')}<option value="diger">Başka ilçe</option></select><span class="hata" id="s-ilce-hata"></span></div>
  <div class="alan" id="s-diger-alan" hidden><label for="s-ilce-diger">İlçenizin adı</label><input id="s-ilce-diger" autocomplete="address-level2" maxlength="60" aria-describedby="s-diger-not s-ilce-diger-hata"><span class="soluk kucuk" id="s-diger-not">${BASKA_ILCE}</span><span class="hata" id="s-ilce-diger-hata"></span></div>
  <fieldset class="randevu"><legend>Yerinde ölçü randevusu</legend>
  <div class="alan"><label for="s-gun">Gün</label><input id="s-gun" type="date" min="${sinir.min}" max="${sinir.max}" aria-describedby="s-randevu-not s-gun-hata"><span class="hata" id="s-gun-hata"></span></div>
  <div class="alan"><label for="s-saat">Saat aralığı</label><select id="s-saat" aria-describedby="s-saat-hata"><option value="">Saat seçin</option>${FIRMA.olcuSaat.map(s => `<option>${kac(s)}</option>`).join('')}</select><span class="hata" id="s-saat-hata"></span></div>
  <p class="soluk kucuk" id="s-randevu-not">Pazar günü ölçüye gelmiyoruz. Seçtiğiniz gün ve saat telefonla kesinleşir.</p></fieldset>
  <div class="alan"><label for="s-not">Ustaya not (isteğe bağlı)</label><textarea id="s-not" rows="2" maxlength="400"></textarea></div>
  ${Object.keys(ev).length ? '<label class="onay"><input type="checkbox" id="s-sigar"><span>“Evime girer mi?” için yazdığım kapı, asansör ve merdiven ölçülerini de ekle (isteğe bağlı)</span></label>' : ''}
  ${onayHtml('s-onay', 'Aydınlatma metnini okudum.')}
  ${onayHtml('s-kosul', 'Ön bilgilendirme ve iptal koşullarını okudum, kabul ediyorum.', '#kosullar', 'Koşulları okuyun')}
  <button class="btn">Siparişi gönder</button><p class="hata" id="s-genel" role="alert"></p><p class="soluk kucuk">Demo: bilgiler hiçbir yere gönderilmez, yalnızca bu tarayıcıda durur.</p></form>`);
  $('#s-ilce').onchange = e => { $('#s-diger-alan').hidden = e.target.value !== 'diger'; };
  $('form', dl).onsubmit = e => {
    e.preventDefault();
    const v = k => $('#s-' + k).value.trim(), diger = v('ilce') === 'diger';
    if (!hataYaz({
      's-ad': v('ad').length < 3 && 'Adınızı ve soyadınızı yazın.', 's-telefon': !TELEFON.test(v('telefon').replace(/\D/g, '')) && 'Cep numaranızı 05XX XXX XX XX biçiminde yazın.',
      's-ilce': !v('ilce') && 'Montaj yapılacak ilçeyi seçin.', 's-ilce-diger': diger && !v('ilce-diger') && 'İlçenizin adını yazın.',
      's-gun': gunHatasi(v('gun')), 's-saat': !v('saat') && 'Bir saat aralığı seçin.',
      's-onay': !$('#s-onay').checked && 'Aydınlatma metnini okuduğunuzu işaretleyin.', 's-kosul': !$('#s-kosul').checked && 'Sipariş için koşulları kabul etmeniz gerekiyor.' })) return;
    if (toplamHesapla() !== toplam) { // pencere açıkken fiyat listesi değişti
      toplam = toplamHesapla(); $('.ozet', dl).innerHTML = ozet();
      $('#s-genel').textContent = `Fiyat listesi güncellendi, yeni toplam ${tl(toplam)}. Kontrol edip yeniden gönderin.`; return;
    }
    const ilce = diger ? v('ilce-diger') : v('ilce');
    const s = siparisEkle({ ad: v('ad'), telefon: v('telefon'), ilce, not: v('not') }, liste, { randevu: { gun: v('gun'), saat: v('saat') }, ...($('#s-sigar')?.checked && { sigar: sigarSatirlari(ev, liste.map(q => [`${tipAdi(q.tasarim)}, ${olcu(q.tasarim)}`, sigarMi(q.tasarim, ev)])) }) });
    if (!s) { $('#s-genel').textContent = `Sipariş kaydedilemedi. ${KAYIT_HATASI} Normal bir pencere açın veya tarayıcı ayarlarından bu sitenin veri saklamasına izin verip yeniden gönderin. Olmazsa siparişinizi telefonla verin.`; return; }
    const son4 = v('telefon').replace(/\D/g, '').slice(-4);
    kaydedilince?.();
    pencere(`<div class="tamam"><h2 id="siparis-bas" tabindex="-1">Siparişiniz alındı</h2><p class="no">${kac(s.no)}</p><p>Siparişinizi takip etmek için bu numarayı ve telefonunuzun son 4 hanesini (${son4}) yazmanız yeter.</p>
    <p>Seçtiğiniz ölçü zamanı: <b>${gunMetni(s.randevu.gun)}, ${kac(s.randevu.saat)}</b>. Gün ve saati telefonla kesinleştireceğiz.</p>${diger ? `<p class="not">${BASKA_ILCE}</p>` : ''}<div class="dugmeler"><a class="btn" href="#takip">Siparişi takip et</a><a class="btn bos" href="#panel">Atölye panelinde gör</a></div></div>`);
    $('h2', dl).focus(); $$('a', dl).forEach(a => a.onclick = () => dl.close()); $('#takip-no').value = s.no; $('#takip-son4').value = son4;
  };
}

// --- Sepet ---
function sepetSayisi() {
  const n = sepet().reduce((t, q) => t + q.adet, 0), a = $('#sepet-bag');
  a.hidden = !n; a.textContent = `Sepet (${n})`;
}
function onizleme(p) {
  try { return gorunus(p, p.tip === 'masa' || p.tip === 'smasa' ? 'ust' : 'on', { olcu: false }).svg; } catch (e) { console.error(e); return ''; }
}
function sepetCiz() {
  sepetSayisi();
  const l = sepet(), kok = $('#sepet-ic');
  if (!l.length) {
    kok.innerHTML = '<div class="sepet-bos"><p>Sepetiniz boş. Bir mobilya tasarlayıp “Sepete ekle” düğmesine basın; birden fazla parçayı tek seferde sipariş verebilirsiniz.</p><div class="dugmeler"><a class="btn" href="#tasarla">Tasarlamaya başla</a><a class="btn bos" href="#isler">Yaptığımız işler</a></div></div>';
    return;
  }
  const birim = l.map(q => fiyat(q.tasarim).toplam);
  kok.innerHTML = `<ul class="sepet-liste">${l.map((q, i) => {
    const ad = kac(tipAdi(q.tasarim));
    return `<li data-id="${kac(q.id)}"><div class="sepet-resim">${onizleme(q.tasarim)}</div>
    <div class="sepet-bilgi"><h2>${ad}</h2><p class="soluk">${olcu(q.tasarim)}, ${malzemeAdi(q.tasarim)}</p>${kenarVar(q.tasarim) ? `<p class="soluk sepet-kenar">Tabla kenarı: ${kenarYazi(kur(q.tasarim).parcalar.find(s => s.kenar).kenar)}</p>` : ''}${uyariHtml(q.tasarim)}
    <div class="sepet-satir"><div class="alan"><label for="adet-${i}">Adet</label><select id="adet-${i}">${Array.from({ length: 20 }, (_, n) => `<option ${n + 1 === q.adet ? 'selected' : ''}>${n + 1}</option>`).join('')}</select></div>
    <p><span class="soluk kucuk">Birim fiyat ${tl(birim[i])}</span><strong>${tl(birim[i] * q.adet)}</strong></p></div>
    <div class="sepet-satir"><button type="button" class="btn bos" data-is="duzenle" aria-label="Düzenle: ${ad}, ${i + 1}. kalem">Düzenle</button><button type="button" class="metin" data-is="kaldir" aria-label="Kaldır: ${ad}, ${i + 1}. kalem">Kaldır</button></div></div></li>`;
  }).join('')}</ul>
  <div class="sepet-toplam"><p><span>Toplam</span><strong aria-live="polite">${tl(l.reduce((t, q, i) => t + birim[i] * q.adet, 0))}</strong></p><button type="button" class="btn" id="sepet-siparis">Hepsini sipariş ver</button></div>
  <p class="soluk kucuk">Fiyatlar tahminidir, yerinde ölçüden sonra kesinleşir. Düzenlediğiniz tasarımı sepete eklerseniz ayrı bir kalem olur; eskisini buradan kaldırabilirsiniz.</p>`;
  $('#sepet-siparis').onclick = () => {
    const simdi = sepet(), kimlik = new Set(simdi.map(q => q.id));
    siparisAc(simdi, () => { sepetYaz(sepet().filter(q => !kimlik.has(q.id))); sepetCiz(); });
  };
}
const sepetHata = () => mesajAc('Sepet güncellenemedi', `${KAYIT_HATASI} Yer açın veya veri saklamaya izin verip yeniden deneyin.`);
$('#sepet-ic').addEventListener('change', e => {
  const li = e.target.closest('li[data-id]'); if (!li || e.target.tagName !== 'SELECT') return;
  const adet = Math.min(20, Math.max(1, +e.target.value || 1)), odak = e.target.id;
  if (!sepetYaz(sepet().map(q => q.id === li.dataset.id ? { ...q, adet } : q))) sepetHata();
  sepetCiz(); $('#' + odak)?.focus();
});
$('#sepet-ic').addEventListener('click', e => {
  const b = e.target.closest('button[data-is]'); if (!b) return;
  const id = b.closest('li').dataset.id, q = sepet().find(x => x.id === id);
  if (b.dataset.is === 'duzenle') { if (q) ac(q.tasarim); return; }
  if (!sepetYaz(sepet().filter(x => x.id !== id))) return sepetHata();
  sepetCiz(); ($('#sepet-ic button[data-is=duzenle]') || $('#sepet-ic a'))?.focus();
});
addEventListener('storage', e => { // başka sekmede değişirse
  const gor = document.body.dataset.gor;
  if (e.key === null || e.key === 'sln-tarife') {
    tarifeUygula(); anaFiyat();
    const t = gor === 'tasarla' && $('#t-fiyat') && taslakOku($('[data-surum=serbest][aria-pressed=true]') ? 'serbest' : 'hazir');
    if (t) $('#t-fiyat').textContent = tl(fiyat(t).toplam);
  }
  if (gor === 'sepet') sepetCiz(); else sepetSayisi();
  if (gor === 'isler' && e.key === 'sln-isler') islerCiz();
  // Müşteri mesaj yazarken görünüm yenilenmez
  if (gor === 'takip' && e.key === 'sln-siparis' && $('#takip-sonuc h2') && !$('#kesin-mesaj-alan:not([hidden])') && !$('#yorum-form')) takipAra();
  if (gor === 'ana' && (e.key === null || e.key === 'sln-siparis')) anaYorumlar($('#yorumlar'));
});

// --- Paylaşım ---
async function paylas(p) {
  const nerede = location.hash;
  let adres;
  try { adres = location.href.split('#')[0] + '#t=' + await kodla(p); }
  catch (e) { console.error(e); return mesajAc('Bağlantı hazırlanamadı', 'Bu tarayıcı paylaşım bağlantısı üretemiyor. Güncel bir tarayıcıyla yeniden deneyin.'); }
  if (location.hash !== nerede) return; // bu arada başka sayfaya geçildi
  pencere(`<div class="tamam">${plBas('Tasarımı paylaşın')}
  <div class="alan"><label for="pay-adres">Tasarımın bağlantısı</label><input id="pay-adres" readonly value="${kac(adres)}"></div>
  <div class="dugmeler"><button type="button" class="btn" id="pay-kopyala">Kopyala</button>${navigator.share ? '<button type="button" class="btn bos" id="pay-gonder">Paylaş</button>' : ''}</div>
  <p id="pay-durum" role="status"></p>
  ${adres.length > 7000 ? '<p class="not">Bu bağlantı çok uzun. Bazı uygulamalar sonunu kesebilir; gönderdikten sonra açılıp açılmadığını deneyin.</p>' : ''}
  <p class="soluk kucuk">Bağlantıda adınız veya telefonunuz gibi kişisel bilgiler yoktur. Tasarıma yazdığınız yazılar bağlantıyı açan herkese görünür.</p></div>`);
  const alan = $('#pay-adres'), durum = $('#pay-durum');
  $('#pay-kopyala').onclick = async () => {
    try { await navigator.clipboard.writeText(adres); durum.textContent = 'Bağlantı kopyalandı.'; }
    catch { alan.focus(); alan.select(); durum.textContent = 'Kendiliğinden kopyalanamadı. Bağlantı seçili; klavyeden Ctrl+C ile ya da basılı tutup kopyalayın.'; }
  };
  const g = $('#pay-gonder');
  if (g) g.onclick = async () => {
    try { await navigator.share({ title: `${FIRMA.ad}: ${tipAdi(p)}`, url: adres }); }
    catch (e) { if (e.name !== 'AbortError') durum.textContent = 'Paylaşım açılamadı. Bağlantıyı kopyalayıp gönderin.'; }
  };
}

// --- Uzman incelesin: tasarım, sipariş vermeden bir soruyla atölyeye gider (teklif isteği olarak) ---
function uzman(p) {
  const tasarim = temizTasarim(p);
  if (!tasarim) return mesajAc('Tasarım gönderilemedi', 'Bu tasarım şu haliyle okunamıyor. Önce çizimdeki uyarıyı giderin.');
  const tutar = fiyat(tasarim).toplam;
  pencere(`<form novalidate>${plBas('Uzman incelesin')}
  <div class="uzman-ozet"><div class="uzman-resim">${onResim(tasarim)}</div><p><b>${kac(tipAdi(tasarim))}</b><br>${olcu(tasarim)}<br><strong>${tl(tutar)}</strong> <span class="soluk kucuk">tahmini</span></p></div>
  <p class="soluk kucuk">Sipariş değildir. Atölye çiziminize bakıp sorunuz için sizi arar.</p>
  ${alanHtml('u-ad', 'Ad soyad', 'text', 'name')}${alanHtml('u-telefon', 'Cep telefonu', 'tel', 'tel')}
  <div class="alan"><label for="u-soru">Sorunuz</label><textarea id="u-soru" rows="3" maxlength="1000" aria-describedby="u-soru-hata"></textarea><span class="hata" id="u-soru-hata"></span></div>
  ${onayHtml('u-onay', 'Aydınlatma metnini okudum.')}
  <button class="btn">Atölyeye gönder</button><p class="hata" id="u-genel" role="alert"></p><p class="soluk kucuk">Demo: bilgiler hiçbir yere gönderilmez, yalnızca bu tarayıcıda durur.</p></form>`);
  $('#u-ad').focus();
  $('form', dl).onsubmit = e => {
    e.preventDefault();
    const v = k => $('#u-' + k).value.trim();
    if (!hataYaz({
      'u-ad': v('ad').length < 3 && 'Adınızı ve soyadınızı yazın.', 'u-telefon': !TELEFON.test(v('telefon').replace(/\D/g, '')) && 'Cep numaranızı 05XX XXX XX XX biçiminde yazın.',
      'u-soru': !v('soru') && 'Sorunuzu kısaca yazın.', 'u-onay': !$('#u-onay').checked && 'Aydınlatma metnini okuduğunuzu işaretleyin.' })) return;
    if (!teklifEkle({ ad: v('ad'), telefon: v('telefon'), not: v('soru').slice(0, 1000), tasarim, tutar })) { $('#u-genel').textContent = `Gönderilemedi. ${KAYIT_HATASI}`; return; }
    pencere(`<div class="tamam"><h2 id="siparis-bas" tabindex="-1">İsteğiniz alındı</h2><p>Tasarımınızı ve sorunuzu inceleyip sizi arayacağız.</p><p class="soluk kucuk">Demo: bilgiler yalnızca bu tarayıcıda durur, atölye panelinde görebilirsiniz.</p><button type="button" class="btn kapat-uzman">Tasarıma dön</button></div>`);
    $('h2', dl).focus(); $('.kapat-uzman', dl).onclick = () => dl.close();
  };
}
// --- Renk numunesi: seçilen levha renkleri, teklif isteği kaydıyla panele düşer ---
function numune(p) {
  let secili = [];
  try { if (p) secili = tasarimRenkleri(p).slice(0, NUMUNE_SINIR); } catch (e) { console.error(e); }
  const stil = m => m.doku ? `background-color:${m.doku.carpan || '#fff'};background-image:url(img/doku-${m.doku.ad}.webp)` : `background-color:${m.renk}`;
  pencere(`<form novalidate>${plBas('Renk numunesi isteyin')}
  <fieldset class="numune-renk" id="n-renk" tabindex="-1" aria-describedby="n-renk-hata"><legend>Renkler (en çok ${NUMUNE_SINIR})</legend><p class="kucuk soluk" id="n-adet" role="status"></p>
  ${MALZEME_GRUP.map(([g, l]) => `<div role="group" aria-label="${g}"><b aria-hidden="true">${g}</b><div class="numune-liste">${l.map(([k, m]) => `<label><input type="checkbox" value="${k}" ${secili.includes(k) ? 'checked' : ''}><i style="${stil(m)}" aria-hidden="true"></i><span>${m.ad}</span></label>`).join('')}</div></div>`).join('')}
  <span class="hata" id="n-renk-hata"></span></fieldset>
  ${alanHtml('n-ad', 'Ad soyad', 'text', 'name')}${alanHtml('n-telefon', 'Cep telefonu', 'tel', 'tel')}
  <div class="alan"><label for="n-ilce">İlçe</label><select id="n-ilce" aria-describedby="n-ilce-hata"><option value="">İlçe seçin</option>${FIRMA.bolge.map(i => `<option>${kac(i)}</option>`).join('')}<option value="diger">Başka ilçe</option></select><span class="hata" id="n-ilce-hata"></span></div>
  <div class="alan" id="n-diger-alan" hidden><label for="n-ilce-diger">İlçenizin adı</label><input id="n-ilce-diger" autocomplete="address-level2" maxlength="60" aria-describedby="n-diger-not n-ilce-diger-hata"><span class="soluk kucuk" id="n-diger-not">${BASKA_ILCE}</span><span class="hata" id="n-ilce-diger-hata"></span></div>
  <fieldset class="numune-teslim" id="n-teslim" tabindex="-1" aria-describedby="n-teslim-hata"><legend>Numuneyi nasıl alırsınız?</legend>${Object.entries(TESLIM).map(([k, a]) => `<label class="onay"><input type="radio" name="n-teslim" value="${k}"><span>${a}</span></label>`).join('')}<span class="hata" id="n-teslim-hata"></span></fieldset>
  ${onayHtml('n-onay', 'Aydınlatma metnini okudum.')}
  <button class="btn">Numune isteyin</button><p class="hata" id="n-genel" role="alert"></p><p class="soluk kucuk">Ekrandaki renk gerçeğinden farklı görünebilir. Demo: bilgiler hiçbir yere gönderilmez, yalnızca bu tarayıcıda durur.</p></form>`);
  const kutular = $$('#n-renk input', dl), say = () => {
    const n = kutular.filter(k => k.checked).length;
    kutular.forEach(k => k.disabled = !k.checked && n >= NUMUNE_SINIR);
    $('#n-adet').textContent = `${n} / ${NUMUNE_SINIR} renk seçildi.`;
  };
  $('#n-renk').onchange = say; say();
  $('#n-ilce').onchange = e => { $('#n-diger-alan').hidden = e.target.value !== 'diger'; };
  $('.kapat', dl).focus(); dl.scrollTop = 0;
  $('form', dl).onsubmit = e => {
    e.preventDefault();
    const v = k => $('#n-' + k).value.trim(), diger = v('ilce') === 'diger', renkler = kutular.filter(k => k.checked).map(k => k.value), teslim = $('[name=n-teslim]:checked', dl)?.value;
    if (!hataYaz({
      'n-renk': !renkler.length && 'En az bir renk seçin.', 'n-ad': v('ad').length < 3 && 'Adınızı ve soyadınızı yazın.', 'n-telefon': !TELEFON.test(v('telefon').replace(/\D/g, '')) && 'Cep numaranızı 05XX XXX XX XX biçiminde yazın.',
      'n-ilce': !v('ilce') && 'İlçenizi seçin.', 'n-ilce-diger': diger && !v('ilce-diger') && 'İlçenizin adını yazın.',
      'n-teslim': !teslim && 'Numuneyi nasıl alacağınızı seçin.', 'n-onay': !$('#n-onay').checked && 'Aydınlatma metnini okuduğunuzu işaretleyin.' })) return;
    if (!teklifEkle({ ad: v('ad'), telefon: v('telefon'), not: '', numune: { renkler, ilce: diger ? v('ilce-diger') : v('ilce'), teslim } })) { $('#n-genel').textContent = `Gönderilemedi. ${KAYIT_HATASI}`; return; }
    pencere(`<div class="tamam"><h2 id="siparis-bas" tabindex="-1">Numune isteğiniz alındı</h2><p>${renkler.map(m => kac(MALZEME[m].ad)).join(', ')}</p><p>${teslim === 'olcu' ? 'Ölçüye gelmeden önce sizi arayacağız.' : 'Numuneler hazır olunca sizi arayacağız.'}</p><p class="soluk kucuk">Demo: bilgiler yalnızca bu tarayıcıda durur, atölye panelinde görebilirsiniz.</p><button type="button" class="btn kapat-numune">Kapat</button></div>`);
    $('h2', dl).focus(); $('.kapat-numune', dl).onclick = () => dl.close();
  };
}
document.addEventListener('click', e => { const a = e.target.closest?.('a[data-numune]'); if (a) { e.preventDefault(); numune(); } });
// Paneldeki "Tasarımı aç": tasarım araçta geçmişe eklenerek açılır, eldeki taslak geri alınabilir
addEventListener('sln-tasarim-ac', e => {
  const p = temizTasarim(e.detail); if (!p) return;
  bekleyen = p; bekleyenNot = 'İnceleme isteğindeki tasarım açıldı. Önceki çalışmanız, sayfayı yenilemediğiniz sürece “Geri al” ile döner.';
  location.hash = serbestTip(p) ? 'serbest' : 'tasarla';
});

// Tasarım aracındaki düğmelerin işleri
const ISLEMLER = {
  siparis: p => siparisAc(p),
  sepet: p => { const oldu = sepeteEkle(p); sepetSayisi(); return oldu; },
  paylas,
  uzman,
  numune,
  kaydet: tasarimlarim.kaydet,
  liste: tasarimlarim.liste,
  yazdir: async p => { if (!await yazdir(p)) mesajAc('Yazdırma açılamadı', 'Bu ortamda yazdırma penceresi açılmadı. Sayfayı tarayıcınızda açıp yeniden deneyin ya da tarayıcı menüsündeki Yazdır seçeneğini kullanın.'); },
};

// --- Teklif isteği ---
let fotoVeri = null, fotoIs = Promise.resolve(), fotoNo = 0;
async function kucult(dosya) { // en çok 1000 px, JPEG
  const adres = URL.createObjectURL(dosya);
  try {
    const img = new Image(); img.src = adres; await img.decode();
    const o = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * o)); c.height = Math.max(1, Math.round(img.naturalHeight * o));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); // saydam krokiler beyaz zemine
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(adres); }
}
function teklifForm() {
  const kok = $('#teklif');
  fotoVeri = null; fotoNo++; fotoIs = Promise.resolve();
  kok.innerHTML = `<form novalidate aria-labelledby="tk-bas"><h3 id="tk-bas" tabindex="-1">Teklif isteyin</h3>
  ${alanHtml('tk-ad', 'Ad soyad', 'text', 'name')}${alanHtml('tk-telefon', 'Cep telefonu', 'tel', 'tel')}
  <div class="alan"><label for="tk-not">Ne istiyorsunuz?</label><textarea id="tk-not" rows="4" maxlength="1000" aria-describedby="tk-not-hata"></textarea><span class="hata" id="tk-not-hata"></span></div>
  <div class="alan"><label for="tk-foto">Fotoğraf veya kroki (isteğe bağlı)</label><input id="tk-foto" type="file" accept="image/*" aria-describedby="tk-foto-hata"><span class="hata" id="tk-foto-hata" role="alert"></span></div>
  <div class="tk-onizleme" hidden><img alt="Eklediğiniz görsel"><button type="button" class="metin">Görseli kaldır</button></div>
  ${onayHtml('tk-onay', 'Aydınlatma metnini okudum.')}
  <button class="btn">Teklif isteyin</button><p class="hata" id="tk-genel" role="alert"></p>
  <p class="soluk kucuk">Demo: bilgiler hiçbir yere gönderilmez, yalnızca bu tarayıcıda durur.</p></form>`;
  const dosya = $('#tk-foto'), onizle = $('.tk-onizleme', kok), hata = $('#tk-foto-hata');
  const goster = veri => { fotoVeri = veri; onizle.hidden = !veri; if (veri) $('img', onizle).src = veri; };
  dosya.onchange = () => {
    const no = ++fotoNo, f = dosya.files[0];
    goster(null); hata.textContent = ''; dosya.removeAttribute('aria-invalid');
    fotoIs = !f ? Promise.resolve() : kucult(f).then(v => { if (no === fotoNo) goster(v); }, () => {
      if (no !== fotoNo) return;
      dosya.value = ''; dosya.setAttribute('aria-invalid', true); hata.textContent = 'Bu dosya açılamadı. JPEG veya PNG bir görsel seçin ya da görsel eklemeden gönderin.';
    });
  };
  $('button', onizle).onclick = () => { fotoNo++; fotoIs = Promise.resolve(); goster(null); dosya.value = ''; dosya.focus(); };
  const form = $('form', kok);
  let gidiyor = false;
  form.onsubmit = async e => {
    e.preventDefault();
    if (gidiyor) return;
    const v = k => $('#tk-' + k).value.trim();
    if (!hataYaz({
      'tk-ad': v('ad').length < 3 && 'Adınızı ve soyadınızı yazın.', 'tk-telefon': !TELEFON.test(v('telefon').replace(/\D/g, '')) && 'Cep numaranızı 05XX XXX XX XX biçiminde yazın.',
      'tk-not': !v('not') && 'Ne istediğinizi kısaca yazın.', 'tk-onay': !$('#tk-onay').checked && 'Aydınlatma metnini okuduğunuzu işaretleyin.' })) return;
    gidiyor = true; await fotoIs; gidiyor = false; // görsel hâlâ küçültülüyorsa beklenir
    if (!form.isConnected) return;
    if (!teklifEkle({ ad: v('ad'), telefon: v('telefon'), not: v('not').slice(0, 1000), ...(fotoVeri && { foto: fotoVeri }) })) {
      const g = $('#tk-genel');
      if (!fotoVeri) g.textContent = `Kaydedilemedi. ${KAYIT_HATASI} Normal bir pencerede yeniden deneyin ya da bizi arayın.`;
      else {
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn bos', id: 'tk-fotosuz', textContent: 'Görseli çıkarıp yeniden gönder' });
        b.onclick = () => { $('button', onizle).click(); g.textContent = ''; form.requestSubmit(); };
        g.replaceChildren('Kaydedilemedi: görsel için tarayıcıda yer kalmamış olabilir. Görseli çıkarıp gönderin, fotoğrafı görüşürken bize iletirsiniz. ', b);
      }
      return;
    }
    kok.innerHTML = '<div class="tk-tamam"><h3 tabindex="-1">İsteğiniz alındı</h3><p>Ölçüyü ve ayrıntıları konuşmak için sizi arayacağız.</p><p class="soluk kucuk">Demo: bilgiler yalnızca bu tarayıcıda durur, atölye panelinde görebilirsiniz.</p><button type="button" class="btn bos">Yeni istek yaz</button></div>';
    $('h3', kok).focus();
    $('button', kok).onclick = () => { teklifForm(); $('#tk-ad').focus(); };
  };
}
teklifForm();
$('#is-izgara').addEventListener('click', e => { // "Benzerini isteyin": iş adı nota yazılır
  const a = e.target.closest('[data-benzer]'); if (!a) return;
  if (!$('#tk-not')) teklifForm();
  const not = $('#tk-not'), satir = `“${a.dataset.benzer}” işinin benzerini istiyorum.`;
  if (!not.value.includes(satir)) not.value = [satir, not.value.replace(/^“.*” işinin benzerini istiyorum\.\n?/, '')].join('\n').slice(0, 1000);
  e.preventDefault(); if (location.hash === '#teklif') yonlendir(); else location.hash = 'teklif';
});

// --- Takip ---
const YENIDEN = '<p class="not kotu">Tasarım değişti, yeniden onay gerekli.</p>';
// Onaylanacak her kalemin ölçülü çizimi; masada önce üstten. Çizilemeyen varsa boş döner, onay istenmez
function onayCizimleri(s) {
  try {
    return `<ol class="onay-cizim">${s.kalemler.map(({ tasarim: p, adet }) => {
      const masa = p.tip === 'masa' || p.tip === 'smasa', l = (masa ? ['ust', 'on'] : ['on', 'ust']).map(yz => [yz === 'on' ? 'Önden' : 'Üstten', gorunus(p, yz).svg]);
      const sekil = ([ad, svg]) => `<figure>${svg}<figcaption>${ad} görünüş, ölçüler cm</figcaption></figure>`;
      return `<li><h4>${kac(tipAdi(p))}</h4><p class="soluk kucuk">Dış ölçü ${olcu(p)}, ${!masa && p.kapakMalzeme && p.kapakMalzeme !== p.malzeme ? `gövde ${kac(malzemeAdi(p))}, kapak ${kac(MALZEME[p.kapakMalzeme]?.ad)}` : kac(malzemeAdi(p))}, ${kac(adet)} adet${ekSecim(p) ? `, ${kac(ekSecim(p))}` : ''}</p><div class="onay-gorunus">${l.map(sekil).join('')}</div>${p.duvar ? `<p class="kucuk duvar-not"><b>Duvarınız:</b> ${duvarKisa(p)}</p>` : ''}
        <details><summary>Çizimi büyüt</summary><div class="onay-buyuk" tabindex="0" role="region" aria-label="Büyütülmüş çizim, kaydırılabilir">${l.map(sekil).join('')}</div></details></li>`;
    }).join('')}</ol>`;
  } catch (e) { console.error(e); return ''; }
}
function kesinHtml(s) {
  const k = s.kesin;
  if (!k && s.tasarimDegisti) return `${YENIDEN}<p class="soluk kucuk">Yeni fiyat ve çizim gönderildiğinde burada onaylayabilirsiniz.</p>`;
  if (!k) return s.durum === 1 ? '<p class="not">Ölçüden sonra kesin fiyat burada görünecek. Siz onaylamadan üretim başlamaz.</p>' : '';
  const cizim = onayCizimleri(s), cevap = k.cevap === 'onay' ? `<p class="not" id="kesin-durum" tabindex="-1">${k.cevapTarih ? tarihMetni(k.cevapTarih) + ' tarihinde ' : ''}bu ${s.onay ? 'çizimi ve ' : ''}fiyatı onayladınız. Onayınız atölyeye iletildi.</p>`
    : k.cevap === 'degisiklik' ? `<p class="not" id="kesin-durum" tabindex="-1">Değişiklik isteğiniz atölyeye iletildi: “${kac(k.mesaj)}”. Sizi arayacağız; yeni fiyat gönderildiğinde burada onaylayabilirsiniz.</p>`
    : s.durum < 4 ? `<p>${s.durum < 2 ? 'Siz onaylamadan üretim başlamaz.' : 'Fiyat ölçüye göre güncellendi. Onayınızı veya isteğinizi atölyeye buradan iletin.'}</p>
      <div class="dugmeler">${cizim ? '<button type="button" class="btn" id="kesin-onay">Çizimi ve fiyatı onaylıyorum</button>' : '<p class="not kotu">Çizim gösterilemedi. Onay vermeden önce bizi arayın.</p>'}<button type="button" class="btn bos" id="kesin-degisiklik" aria-expanded="false" aria-controls="kesin-mesaj-alan">Değişiklik istiyorum</button></div>
      <div id="kesin-mesaj-alan" hidden><div class="alan"><label for="kesin-mesaj">Neyin değişmesini istiyorsunuz?</label><textarea id="kesin-mesaj" rows="3" maxlength="500" aria-describedby="kesin-mesaj-hata"></textarea><span class="hata" id="kesin-mesaj-hata" role="alert"></span></div><button type="button" class="btn" id="kesin-gonder">Mesajı gönder</button></div>
      <p class="hata" id="kesin-genel" role="alert"></p>` : '';
  return `<section class="kesin" aria-labelledby="kesin-bas"><h3 id="kesin-bas">Kesin fiyat</h3><p class="takip-toplam"><strong>${tl(k.tutar)}</strong></p>${k.not ? `<p class="kesin-not">Atölyenin notu: ${kac(k.not)}</p>` : ''}${k.tarih ? `<p class="soluk kucuk">${tarihMetni(k.tarih)} tarihinde gönderildi.</p>` : ''}${s.tasarimDegisti ? YENIDEN : ''}${cizim}${cevap}</section>`;
}
function takipCiz(s, son4) {
  const kok = $('#takip-sonuc'), r = s.randevu;
  // Fiyatlar sipariş günündeki kayıtlı değerlerdir, yeniden hesaplanmaz
  kok.innerHTML = `<h2>${kac(s.no)} numaralı sipariş</h2><ul class="takip-kalem">${s.kalemler.map(k => `<li><b>${kalemBaslik(k.tasarim)}</b><span class="soluk">${malzemeAdi(k.tasarim)}, ${kac(k.adet)} adet, ${tl(k.birim * k.adet)}</span></li>`).join('')}</ul><p class="takip-toplam">${s.kesin ? 'Sipariş günündeki tahmin' : 'Toplam'} <strong>${tl(s.toplam)}</strong></p>
  ${r?.gun ? `<p>Seçtiğiniz ölçü randevusu: <b>${gunMetni(r.gun)}, ${kac(r.saat)}</b>.${s.durum < 1 ? ' Gün ve saat telefonla kesinleşir.' : ''}</p>` : ''}
  ${kesinHtml(s)}
  <ol class="durum">${DURUMLAR.map((d, i) => `<li class="${i < s.durum ? 'bitti' : i === s.durum ? 'simdi' : ''}"${i === s.durum ? ' aria-current="step"' : ''}>${d}</li>`).join('')}</ol>`;
  yorumBolumu(kok, s, { alanHtml, onayHtml, hataYaz, kucult, kayitHatasi: KAYIT_HATASI });
  const onay = $('#kesin-onay'); if (!$('#kesin-degisiklik')) return;
  const alan = $('#kesin-mesaj-alan'), mesaj = $('#kesin-mesaj'), ac = $('#kesin-degisiklik');
  const gonder = (cevap, metin) => {
    // Atölye bu arada yeni fiyat göndermiş olabilir; eski fiyata cevap yazılmaz
    const g = siparisBul(s.no, son4);
    if (g?.kesin?.tarih !== s.kesin.tarih || g.kesin.tutar !== s.kesin.tutar) { takipAra(); $('#takip-hata').textContent = 'Fiyat bu arada güncellendi. Yeni bilgiyi kontrol edip yeniden seçin.'; return; }
    if (!kesinCevap(s.no, cevap, metin)) { $('#kesin-genel').textContent = `Cevabınız kaydedilemedi. ${KAYIT_HATASI} Yeniden deneyin ya da bizi arayın.`; return; }
    takipAra(); $('#kesin-durum')?.focus();
  };
  if (onay) onay.onclick = () => gonder('onay', '');
  ac.onclick = () => { alan.hidden = false; ac.setAttribute('aria-expanded', true); mesaj.focus(); };
  $('#kesin-gonder').onclick = () => {
    const m = mesaj.value.trim();
    $('#kesin-mesaj-hata').textContent = m ? '' : 'Neyin değişmesini istediğinizi kısaca yazın.';
    mesaj.setAttribute('aria-invalid', !m);
    if (m) gonder('degisiklik', m.slice(0, 500)); else mesaj.focus();
  };
}
function takipAra() {
  const no = $('#takip-no').value.trim(), son4 = $('#takip-son4').value.trim(), bos = !no || !son4;
  const s = bos ? null : siparisBul(no, son4);
  $('#takip-hata').textContent = s ? '' : bos ? 'Sipariş numarasını ve telefonunuzun son 4 hanesini yazın.' : 'Bu bilgilerle eşleşen sipariş bulunamadı. Sipariş numarasını ve son 4 haneyi kontrol edin.';
  $$('#takip-form input').forEach(i => i.setAttribute('aria-invalid', !s));
  if (s) takipCiz(s, son4); else $('#takip-sonuc').innerHTML = '';
}
$('#takip-form').onsubmit = e => { e.preventDefault(); takipAra(); };

// --- Yönlendirme ---
const SAYFA = ['ana', 'isler', 'tasarla', 'takip', 'sepet', 'hakkimizda', 'sorular', 'kosullar', 'kvkk', 'panel'];
const BOLUM = ['ornekler', 'cizim', 'atolye']; // ana sayfanın içindeki yerler
// Menü ve alt bağlantılar gerçek dosyaya gider; tıklanınca sayfa yenilenmeden hash'e çevrilir
const DOSYA = { './': 'ana', 'index.html': 'ana', ...Object.fromEntries(BOLUM.map(b => ['index.html#' + b, b])), ...Object.fromEntries(Object.entries(SAYFALAR).filter(q => q[1].dosya).map(([k, q]) => [q.dosya, k])) };
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]');
  if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target) return;
  const h = DOSYA[a.getAttribute('href')]; if (!h) return;
  e.preventDefault(); if (location.hash === '#' + h) yonlendir(); else location.hash = h;
});
let arac = null, sira = 0;
async function yonlendir() {
  const ilk = document.body.dataset.ilk || 'ana';
  let h = location.hash.slice(1) || ilk;
  if (h === 'icerik') { if (document.body.dataset.gor) return; h = ilk; }
  const basla = { olcu: 'olcu', yaz: 'yaz' }[h]; if (basla) { h = 'tasarla'; history.replaceState(null, '', '#tasarla'); } // ana sayfadan ölçüyle ya da yazarak başlama
  const no = ++sira;
  $$('dialog[open]').forEach(d => d.close()); document.body.classList.remove('baski-var'); menu(false);
  if (h.startsWith('t=')) { // paylaşılan tasarım
    const p = await kodCoz(h.slice(2));
    if (no !== sira) return;
    if (p) { bekleyen = p; history.replaceState(null, '', serbestTip(p) ? '#serbest' : '#tasarla'); return yonlendir(); }
    history.replaceState(null, '', '#ana'); await yonlendir();
    return mesajAc('Bağlantı açılamadı', 'Paylaşılan tasarım okunamadı. Bağlantı eksik kopyalanmış veya bozulmuş olabilir; gönderen kişiden yeniden isteyin.');
  }
  // İletişim ve teklif her sayfanın altındadır; alt bölüm gizliyken ana sayfaya geçilir
  const altta = h === 'iletisim' || h === 'teklif', gor = document.body.dataset.gor, bolum = BOLUM.includes(h) ? 'ana' : h === 'serbest' ? 'tasarla' : h;
  const onceki = gor || ilk, s = altta ? (onceki !== 'tasarla' ? onceki : 'ana') : SAYFA.includes(bolum) ? bolum : 'ana';
  $$('#gezinme a').forEach(a => { const k = a.getAttribute('href'); (DOSYA[k] ?? k.slice(1)) === h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const bilgi = SAYFALAR[h === 'serbest' ? 'serbest' : s];
  document.title = bilgi.baslik ? `${bilgi.baslik} | ${FIRMA.tam}` : FIRMA.tam;
  $('meta[name=description]')?.setAttribute('content', bilgi.aciklama);
  if (!altta || s !== gor) {
    $$('[data-sayfa]').forEach(e => e.hidden = e.dataset.sayfa !== s);
    document.body.dataset.gor = s; delete document.documentElement.dataset.dogrudan;
    if (BOLUM.includes(h)) $('#' + h).scrollIntoView(); else scrollTo(0, 0);
    if (s === 'ana') { anaFiyat(); anaYorumlar($('#yorumlar')); }
    if (s === 'isler') islerCiz();
    if (s === 'sepet') sepetCiz();
    if (s === 'panel') { const k = document.createElement('div'); $('#panel').replaceChildren(k); yonetimCiz(k); }
    if (s === 'takip' && $('#takip-no').value && $('#takip-son4').value) takipAra();
  }
  if (altta) requestAnimationFrame(() => { $('#' + h).scrollIntoView(); if (h === 'teklif') $('#teklif h3')?.focus({ preventScroll: true }); });
  if (s === 'tasarla' && !altta) {
    try {
      if (!arac) window.aracOnYukle?.(); // dosyalar zincirleme değil, birlikte insin
      arac ??= await import('./tasarim.js');
      if (no !== sira) return;
      const p = bekleyen; bekleyen = null;
      arac.goster($('#tasarim'), p, ISLEMLER, p ? (serbestTip(p) ? 'serbest' : 'hazir') : h === 'serbest' ? 'serbest' : undefined);
      if (basla) arac.basla(basla);
      if (p && bekleyenNot) arac.bildir(bekleyenNot); bekleyenNot = null;
    } catch (e) { console.error(e); $('#tasarim').innerHTML = '<p class="kap yukleniyor">Tasarım aracı açılamadı. Bağlantınızı kontrol edip sayfayı yenileyin. Yine açılmazsa tarayıcınızda donanım hızlandırmayı açın ya da bizi arayın.</p>'; }
  }
}
const mb = $('.menu'); function menu(a) { mb.setAttribute('aria-expanded', a); $('.ust').classList.toggle('acik', a); }
mb.onclick = () => menu(mb.getAttribute('aria-expanded') !== 'true');
$('#gezinme').addEventListener('click', () => menu(false));
sepetSayisi();
addEventListener('hashchange', yonlendir); yonlendir();
