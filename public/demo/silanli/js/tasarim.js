// Mobilya tasarım aracı
import * as THREE from 'three';
import { OrbitControls } from '../kutuphane/OrbitControls.js';
import { RoomEnvironment } from '../kutuphane/RoomEnvironment.js';
import { MALZEME } from './ayar.js';
import { TIPLER, ORNEKLER, KAPAKLAR, kur, fiyat, tl, cm, sureHafta, ACILIM, yedekNotu, siraSiniri, cekmeceYuzeyi, kalemHtml, yaziDesen, desenUyari, desenSigdir } from './mobilya.js';
import { mobilyaKur, cizgiKur, grupAc, temizle, desenKur, desenSil } from './sahne.js';
import { taslakOku, taslakYaz, turOku } from './depo.js';
import { KULP, KULP_RENK, kulpAyari } from './kulp.js';
import { dolular } from './desen.js';
import { yuzeyKur, yaziEni } from './yuzey.js';
import { serbestKur } from './serbest.js';
import { onResim } from './resim.js';
import { odaKur } from './oda.js';
import { masaBasla, olculeriYaz, serbesteCevir } from './serbest-model.js';

const SEC = {
  kapak: KAPAKLAR,
  kulp: Object.fromEntries(Object.entries(KULP).map(([k, m]) => [k, m.ad])),
  ayak: { baza: 'Baza', metal: 'Metal ayak', ahsap: 'Ahşap ayak' },
  masaAyak: { dort: 'Dört ayak', metal: 'Metal çerçeve', capraz: 'Çapraz ayak' },
};
const TUR = ['Açık', 'Kapaklı', 'Çekmeceli'];
let asama = 1, insan = false, yakin = 1;
let surum = 'hazir', serbest, yuzey, yuzde = false, yuva = {};
const serbestMi = () => surum === 'serbest';
let p, k, kok, gonder, r, sc, cam, kon, grup, cizgi, tuval, kutular = [], gecmis = [], ileri = [], mod = 'urun', acik = 0, hedefAcik = 0, secili = null, istek = 0, sonAlan = '', el = {};
const azHareket = matchMedia('(prefers-reduced-motion:reduce)');
const $ = s => kok.querySelector(s);

// isler: { siparis, sepet, paylas, yazdir } her biri tasarımı alır
export function goster(k0, yeni, isler, istenen) {
  gonder = isler; if (yeni) istenen = ['smasa', 'sdolap'].includes(yeni.tip) ? 'serbest' : 'hazir';
  if (!kok) {
    kok = k0; surum = istenen || 'hazir';
    yuva = { hazir: { p: hazirMi(taslakOku()) || structuredClone(ORNEKLER.kitaplik), gecmis: [], ileri: [] }, serbest: { p: serbestTur(taslakOku('serbest')) || masaBasla('dik'), gecmis: [], ileri: [] } };
    if (yeni) { const y = yuva[surum]; y.gecmis.push(y.p); y.p = yeni; } // kayıtlı tasarım silinmez, geri alınabilir
    ({ p, gecmis, ileri } = yuva[surum]); iskelet(); sahne(); surumYaz(); hepsi(true); document.fonts?.load('640 40px Archivo').then(() => dolular(p).length && desenYenile()); return;
  }
  if (istenen && istenen !== surum) surumSec(istenen);
  if (yeni) { yuzKapat(true); kaydet(); p = yeni; asama = 1; yakin = 1; hepsi(true); $('.tas-pan').scrollTop = 0; }
  else if (k) fiyatYaz(); // fiyat listesi panelden değişmiş olabilir
  boyut();
}
const hazirMi = t => t && TIPLER[t.tip] ? t : null, serbestTur = t => t && !TIPLER[t.tip] ? t : null;

// İki sürümün tasarımı ve geri alma geçmişi ayrı tutulur
function surumSec(s, yeni) {
  yuzKapat(true); yuva[surum] = { p, gecmis, ileri }; surum = s; ({ p, gecmis, ileri } = yuva[s]); sonAlan = ''; asama = 1; yakin = 1;
  if (yeni) { kaydet(); p = yeni; }
  acik = hedefAcik = 0; $('#t-ac').setAttribute('aria-pressed', false); $('#t-ac').textContent = 'Kapakları aç';
  serbest.birak(); surumYaz(); hepsi(true);
}
function surumYaz() {
  $('.tas').classList.toggle('serbest', serbestMi());
  kok.querySelectorAll('[data-surum]').forEach(b => b.setAttribute('aria-pressed', b.dataset.surum === surum));
  $('.tas').classList.toggle('yuzde', yuzde); $('.tas-form').hidden = yuzde || serbestMi(); $('.ser-form').hidden = $('.tas-ciz').hidden = yuzde || !serbestMi(); $('.yuz-form').hidden = $('.tas-yuz').hidden = !yuzde; $('.tas-son').hidden = $('.adimlik').hidden = $('.tas-sonraki').hidden = yuzde; $('.tas-pan').scrollTop = 0;
  $('[data-goz-sec=sekil]').textContent = yuzde ? 'Deseni çiz' : 'Şekli çiz';
  $('.tas').dataset.goz = 'sekil'; gozYaz();
}
const gozYaz = () => kok.querySelectorAll('[data-goz-sec]').forEach(b => b.setAttribute('aria-pressed', b.dataset.gozSec === $('.tas').dataset.goz));

function iskelet() {
  kok.innerHTML = `<div class="tas"><h1 class="gizli">Mobilyanızı tasarlayın</h1>
  <div class="tas-surum" role="group" aria-label="Tasarım sürümü"><button data-surum="hazir"><b>Hazır modeller</b><span>Modeli seçin, ölçüsünü ve rengini değiştirin</span></button><button data-surum="serbest"><b>Serbest tasarım</b><span>Şekli kendiniz çizin</span></button></div>
  <div class="tas-sahne"><div class="ikili goz" role="group" aria-label="Alan"><button data-goz-sec="sekil">Şekli çiz</button><button data-goz-sec="uc">3B gör</button></div>
  <div class="tas-gor"><canvas tabindex="0" aria-label="Mobilyanın üç boyutlu görünümü. Döndürmek için sürükleyin; ok tuşlarıyla da döner."></canvas>
    <div class="olculer" aria-hidden="true"><span></span><span></span><span></span></div>
    <div class="tas-ust"><div class="ikili" role="group" aria-label="Görünüm"><button data-mod="urun" aria-pressed="true">Ürün</button><button data-mod="cizim" aria-pressed="false">Teknik çizim</button></div><button class="cip" id="t-ac" aria-pressed="false">Kapakları aç</button></div>
    <button class="cip" id="t-insan" aria-pressed="false">İnsan boyu</button><p class="ipucu" id="t-ipucu"></p></div>
  <div class="tas-ciz"><svg tabindex="-1" aria-label="Çizim alanı"></svg><p class="ipucu" id="t-cizip"></p></div><div class="tas-ciz tas-yuz" hidden><svg tabindex="-1" aria-label="Desen ve kulp çizim alanı"></svg></div></div>
  <div class="tas-pan"><nav class="adimlik" aria-label="Tasarım adımları"></nav><div class="tas-form"></div><div class="tas-form ser-form" hidden></div><div class="tas-form yuz-form" hidden></div>
  <div class="tas-sonraki"><button type="button" class="btn bos"></button></div>
  <div class="tas-son" data-asama="4"><h2>Tasarımı sakla veya paylaş</h2><div class="ikili2"><button class="btn bos" id="t-sepet">Sepete ekle</button><button class="btn bos" id="t-paylas">Bağlantıyı paylaş</button><button class="btn bos" id="t-yazdir">Yazdır veya PDF al</button></div><p class="kucuk" id="t-son-bilgi" role="status"></p></div></div>
  <div class="tas-alt"><div><span class="soluk kucuk" id="t-sure"></span><strong id="t-fiyat" aria-live="polite"></strong></div><button class="btn" id="t-sip">Sipariş ver</button></div></div>`;
  tuval = $('canvas'); el.olcu = [...kok.querySelectorAll('.olculer span')];
  kok.querySelectorAll('[data-mod]').forEach(b => b.onclick = () => { mod = b.dataset.mod; kok.querySelectorAll('[data-mod]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('.tas-gor').classList.toggle('cizim', mod === 'cizim'); acDugme(); model(); });
  $('#t-ac').onclick = () => { hedefAcik = hedefAcik ? 0 : 1; $('#t-ac').setAttribute('aria-pressed', !!hedefAcik); $('#t-ac').textContent = hedefAcik ? 'Kapakları kapat' : 'Kapakları aç'; oynat(); };
  $('#t-insan').onclick = () => { insan = !insan; $('#t-insan').setAttribute('aria-pressed', insan); model(); kadraj(); ciz(); };
  $('.adimlik').onclick = e => { const b = e.target.closest('button'); if (b) asamaSec(+b.dataset.no, true); };
  $('.tas-sonraki button').onclick = () => { asamaSec(asama + 1, true); $('.adimlik [aria-current]').focus({ preventScroll: true }); };
  $('#t-sip').onclick = () => gonder.siparis(structuredClone(p));
  $('#t-sepet').onclick = () => { $('#t-son-bilgi').innerHTML = gonder.sepet(structuredClone(p)) ? 'Sepete eklendi. <a href="#sepet">Sepete gidin</a>' : 'Sepete eklenemedi: tarayıcı veri saklamaya izin vermiyor.'; };
  $('#t-paylas').onclick = () => gonder.paylas(structuredClone(p)); $('#t-yazdir').onclick = () => gonder.yazdir(structuredClone(p));
  kok.querySelectorAll('[data-surum]').forEach(b => b.onclick = () => b.dataset.surum !== surum && surumSec(b.dataset.surum));
  kok.querySelectorAll('[data-goz-sec]').forEach(b => b.onclick = () => { $('.tas').dataset.goz = b.dataset.gozSec; gozYaz(); boyut(); yuzde ? yuzey.ciz() : serbest.ciz(); });
  serbest = serbestKur($('.tas-ciz svg'), $('.ser-form'), { get p() { return p; }, set p(v) { p = v; }, kaydet, hafif, hepsi, geri, ileriAl, gecmisVar: () => gecmis.length > 0, ileriVar: () => ileri.length > 0, sakla, secim, renk, SEC, acGoster, ucGoster, asamaSec, asama: () => asama, yeniAdim, turOku, yuzAc, yaziKisa, yaziAl, kulpOzet, kulpSec, sigdir: desenlerSigdir });
  yuzey = yuzeyKur($('.tas-yuz svg'), $('.yuz-form'), { get p() { return p; }, kaydet, desen: desenYenile, hafif, hepsi, geri, ileriAl, sakla, yeniAdim, gecmisVar: () => gecmis.length > 0, ileriVar: () => ileri.length > 0, kapat: () => { yuzKapat(); ($(serbestMi() ? '.ser-form' : '.tas-form').querySelector('[data-yuzac]'))?.focus(); }, bak, basa: () => { $('.tas-pan').scrollTop = 0; if (innerWidth < 900) scrollTo(0, 0); }, cizimeGec: () => { $('.tas').dataset.goz = 'sekil'; gozYaz(); boyut(); } });
}

// --- Adımlar: hepsi aynı formdadır, yalnız seçilen adım görünür. Sırayla gitmek şart değildir. ---
const ASAMA = () => serbestMi() ? ['Şekil', p.tip === 'smasa' ? 'Ayaklar' : 'İç düzen', 'Renk ve malzeme', 'Ayrıntılar'] : ['Boyut', p.tip === 'masa' ? 'Ayak ve köşe' : 'İç düzen', 'Renk ve malzeme', 'Ayrıntılar'];
function asamaYaz() {
  const l = ASAMA(), n = $('.adimlik'), h = l.map((a, i) => `<button type="button" data-no="${i + 1}"${i + 1 === asama ? ' aria-current="step"' : ''}><i>${i + 1}</i> ${a}</button>`).join('');
  if (n._h !== h) { const odak = n.contains(document.activeElement); n.innerHTML = n._h = h; if (odak) n.querySelector('[aria-current]').focus({ preventScroll: true }); }
  $('.tas').dataset.adimno = asama; const s = $('.tas-sonraki'); s.hidden = yuzde || asama === 4; s.firstElementChild.textContent = 'Sonraki adım: ' + (l[asama] || '');
}
function asamaSec(n, basa) {
  if (n === asama) return; asama = n; asamaYaz();
  if (basa) { const pn = $('.tas-pan'); if (innerWidth < 900) { const u = pn.getBoundingClientRect().top + scrollY - $('.tas-sahne').offsetHeight - 68; if (scrollY > u) scrollTo(0, u); } else pn.scrollTop = 0; }
  const y = n === 4 && Object.keys(k.gruplar).length ? 0.74 : 1; if (y !== yakin) { yakin = y; if (mod === 'urun') kamKay(); }
  if (serbestMi() && innerWidth < 900 && n !== 4) { $('.tas').dataset.goz = n === 3 ? 'uc' : 'sekil'; gozYaz(); boyut(); } // telefonda renk seçerken ürün, şekil verirken çizim görünür
  if (serbestMi()) serbest.ciz();
}
function kamKay() { // ayrıntı adımında kamera yumuşakça yaklaşır
  const a = cam.position.clone(), t0 = performance.now(); kadraj(); const b = cam.position.clone(); if (azHareket.matches) return ciz();
  const f = t => { const e = Math.min(1, (t - t0) / 600), s = 1 - (1 - e) ** 3; if (!kay) return; cam.position.lerpVectors(a, b, s); kon.update(); ciz(); if (e < 1) requestAnimationFrame(f); else kay = false; };
  kay = true; requestAnimationFrame(f);
}
let kay = false;

// --- Desen ve kulp çizim alanı ---
function yuzAc(hedef) { yuzde = true; yuzey.ac(hedef); surumYaz(); hepsi(); bak(yuzey.yuz()); $('.yuz-form [data-is=kapat]').focus({ preventScroll: true }); if (innerWidth < 900) scrollTo(0, 0); }
function yuzKapat(sessiz) { if (!yuzde) return; yuzde = false; surumYaz(); if (!sessiz) hepsi(); }
function bak(yz) { // kamerayı işlenen yüze çevir
  const v = { on: [0.35, 0.22, 1], ust: [0.25, 1.3, 1], sag: [1.5, 0.3, 0.8], sol: [-1.5, 0.3, 0.8] }[yz]; cam.position.copy(kon.target).add(new THREE.Vector3(...v)); kadraj(); ciz();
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
function kulpSec(v) { p.kulp = v; delete p.kulpOzel; for (const a of Object.values(p.kulpAyar || {})) for (const b of ['model', 'boy', 'renk', 'yon']) delete a[b]; }
const kulpOzet = () => { const g = Object.values(k.gruplar).find(q => q.kulp && !q.kulpsuz)?.kulp; return g && g.model !== 'gizli' ? `Şu an ${KULP[g.model].ad.toLocaleLowerCase('tr')}${KULP_RENK[g.renk] ? ', ' + KULP_RENK[g.renk].toLocaleLowerCase('tr') : ''}, ${cm(g.boy)} cm${Object.keys(p.kulpOzel || {}).length ? '. Bazı kapaklar farklı' : ''}.` : 'Şu an kulp yok.'; };
export const yuzDugme = (kulpVar, ozet) => `<fieldset class="yuz-cagri"><legend>${kulpVar ? 'Kulp ayarı ve CNC deseni' : 'CNC deseni'}</legend><p class="soluk kucuk">${kulpVar ? ozet + ' Kulpların yerini, boyunu ve rengini değiştirin; ' : ''}${kulpVar ? 'k' : 'K'}apağa veya tablaya desen, yazı ve kendi çiziminizi yerleştirin.</p><div class="ikili2"><button type="button" class="btn" data-yuzac="desen">Desen ve yazı çiz</button>${kulpVar ? '<button type="button" class="btn bos" data-yuzac="kulp">Kulbu ayarla</button>' : ''}</div></fieldset>`;

// --- Geçmiş ---
function kaydet(alan = '') { if (alan && alan === sonAlan) return; sonAlan = alan; ileri = []; gecmis.push(structuredClone(p)); if (gecmis.length > 60) gecmis.shift(); }
const geri = () => adimla(gecmis, ileri, 'geri'), ileriAl = () => adimla(ileri, gecmis, 'ileri');
function adimla(al, ver, ad) {
  if (!al.length) return; const t = p.tip; ver.push(p); p = al.pop(); sonAlan = ''; yuzey.birak(); if (t !== p.tip) yuzKapat(true); hepsi(t !== p.tip);
  const on = '#' + (yuzde ? 'z' : serbestMi() ? 'f' : 't') + '-', b = $(on + ad); (b?.disabled ? $(on + (ad === 'geri' ? 'ileri' : 'geri')) : b)?.focus({ preventScroll: true });
}
// Yazı ve sayı kutusunda form yeniden çizilmez; yalnız düğmelerin durumu güncellenir
const gecmisDugme = () => { for (const a of ['t', 'f', 'z']) { const g = $(`#${a}-geri`), i = $(`#${a}-ileri`); if (g) g.disabled = !gecmis.length; if (i) i.disabled = !ileri.length; } };
export const gecmisHtml = (a, g, i) => `<div class="gecmis" role="group" aria-label="Geçmiş"><button type="button" class="btn bos" id="${a}-geri" ${g ? '' : 'disabled'}>Geri al</button><button type="button" class="btn bos" id="${a}-ileri" ${i ? '' : 'disabled'}>İleri al</button></div>`;
function degis(f, alan) { kaydet(alan); f(p); sinirla(); hepsi(); }
function sinirla() {
  if (serbestMi()) return olculeriYaz(p);
  const T = TIPLER[p.tip];
  for (const a of ['g', 'y', 'd']) p[a] = Math.min(T[a][1], Math.max(T[a][0], Math.round(p[a]) || T[a][0]));
  if (!T.sutun) return;
  // Bölme çok dar ya da çok geniş olamaz (raf sarkması)
  const [a, b] = sutunSinir(); p.sutun = Math.min(b, Math.max(a, p.sutun)); const [c, e] = siraSiniri(p); p.sira = Math.min(e, Math.max(c, p.sira));
  if (Object.values(p.hucre).includes(2)) for (const h of kur(p).hucreler) if (h.tur === 2 && h.h > 900) p.hucre[h.k] = 1; // boy bölmede çekmece olmaz, kapaklı olur
}
const sutunSinir = () => { const T = TIPLER[p.tip].sutun, a = Math.max(T[0], Math.ceil(p.g / 1250)); return [a, Math.max(a, Math.min(T[1], Math.floor(p.g / 240)))]; };

// --- Kontroller ---
const secim = (ad, alan, l, deger) => `<fieldset><legend>${ad}</legend><div class="secenek">${Object.entries(l).map(([v, a]) => `<label><input type="radio" name="t-${alan}" value="${v}" ${(deger || p[alan] || Object.keys(l)[0]) === v ? 'checked' : ''}><span>${a}</span></label>`).join('')}</div></fieldset>`;
const renk = (ad, alan) => `<fieldset><legend>${ad}: <span>${MALZEME[p[alan]].ad}</span></legend><div class="renkler">${Object.entries(MALZEME).map(([v, m]) => `<label title="${m.ad}"><input type="radio" name="t-${alan}" value="${v}" ${p[alan] === v ? 'checked' : ''} aria-label="${m.ad}"><span style="${m.tur === 'ahsap' ? `background-image:url(img/doku-${v}.webp)` : `background:${m.renk}`}"></span></label>`).join('')}</div></fieldset>`;
const surgu = (ad, alan) => { const [a, b] = TIPLER[p.tip][alan]; return `<div class="surgu"><label for="t-${alan}">${ad}</label><input type="range" id="t-${alan}" min="${a}" max="${b}" step="1" value="${p[alan]}"><span class="sayi"><input type="number" id="n-${alan}" min="${a / 10}" max="${b / 10}" step="0.1" value="${p[alan] / 10}" aria-label="${ad}, santimetre"> cm</span></div>`; };
const adim = (ad, alan, [a, b]) => `<div class="adim"><span id="a-${alan}">${ad}</span><div role="group" aria-labelledby="a-${alan}"><button data-adim="${alan}" data-y="-1" ${p[alan] <= a ? 'disabled' : ''} aria-label="${ad} azalt">−</button><output>${p[alan]}</output><button data-adim="${alan}" data-y="1" ${p[alan] >= b ? 'disabled' : ''} aria-label="${ad} artır">+</button></div></div>`;

function form() {
  const odak = document.activeElement, ok = kok.contains(odak) && (odak.id ? '#' + odak.id : odak.dataset?.adim ? `[data-adim=${odak.dataset.adim}][data-y="${odak.dataset.y}"]` : odak.dataset?.h ? `[data-h="${odak.dataset.h}"]` : odak.name ? `[name="${odak.name}"]:checked` : null);
  const T = TIPLER[p.tip], m = p.tip === 'masa', f = fiyat(p), kapakVar = k.hucreler.some(h => h.tur === 1), cepheVar = k.hucreler.some(h => h.tur);
  $('.tas-form').innerHTML = `
  <div class="tas-bas">${gecmisHtml('t', gecmis.length, ileri.length)}</div>
  <div class="t-uyari" role="status">${uyariHtml()}</div>
  <section data-asama="1"><fieldset><legend>Mobilya</legend><div class="modeller">${Object.entries(TIPLER).map(([v, t]) => `<label><input type="radio" name="t-tip" value="${v}" ${v === p.tip ? 'checked' : ''}><span>${onResim(ORNEKLER[v])}<b>${t.ad}</b></span></label>`).join('')}</div></fieldset>
  <fieldset><legend>Ölçü</legend>${surgu('Genişlik', 'g')}${surgu('Yükseklik', 'y')}${surgu('Derinlik', 'd')}</fieldset>
  <button class="btn bos" id="t-cevir">Şeklini de değiştir</button></section>
  <section data-asama="2">
  ${m ? '' : `<fieldset><legend>Bölmeler</legend><div class="adimlar2">${adim('Sütun', 'sutun', sutunSinir())}${adim('Sıra', 'sira', siraSiniri(p))}</div>
  <p class="soluk kucuk">Bölmeye dokundukça açık, kapaklı ve çekmeceli olur. Resmin üstünden de yapabilirsiniz.</p>
  <div class="hucreler" style="grid-template-columns:repeat(${p.sutun},minmax(0,1fr))">${[...Array(p.sira).keys()].reverse().map(r => [...Array(p.sutun).keys()].map(c => { const t = p.hucre[`${c}-${r}`] || 0; return `<button data-h="${c}-${r}" class="t${t}" aria-label="Alttan ${r + 1}. sıra, soldan ${c + 1}. bölme: ${TUR[t]}"></button>`; }).join('')).join('')}</div>
  <p class="aciklama kucuk"><i class="t0"></i>Açık <i class="t1"></i>Kapaklı <i class="t2"></i>Çekmeceli</p></fieldset>`}
  ${kapakVar ? secim('Kapak açılışı', 'acilim', ACILIM) + `<p class="not" role="status" id="t-not">${yedekNotu(k, p.acilim)}</p>` : ''}
  ${m ? secim('Ayak', 'masaAyak', SEC.masaAyak) + `<div class="surgu"><label for="t-kose">Köşe</label><input type="range" id="t-kose" min="0" max="400" step="10" value="${p.kose}"><span class="sayi">${cm(p.kose)} cm</span></div>` : secim('Ayak', 'ayak', SEC.ayak)}</section>
  <section data-asama="3">${renk(m ? 'Ahşap' : 'Gövde', 'malzeme')}
  ${cepheVar ? renk('Kapak ve çekmece', 'kapakMalzeme') : ''}</section>
  <section data-asama="4">${cepheVar ? (kapakVar ? p.acilim === 'kepenk' ? '<p class="soluk kucuk">Kepenk çıtalı ve düzdür, kapak yüzeyi seçilmez.</p>' : secim('Kapak yüzeyi (CNC)', 'kapak', SEC.kapak) : '') + (k.hucreler.some(h => h.tur === 2) ? secim('Çekmece yüzeyi (CNC)', 'cekmeceYuzey', SEC.kapak, cekmeceYuzeyi(p)) : '') + secim('Kulp', 'kulp', SEC.kulp, kulpAyari(p, kapakVar ? 'kapak' : 'cekmece').model) : ''}
  <div class="alan"><label for="t-yazi">CNC ile kazınacak yazı (isteğe bağlı)</label><input id="t-yazi" maxlength="60" value="${yaziAl().replace(/[&"<]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;' })[c])}" placeholder="Örneğin bir isim veya tarih" autocomplete="off"></div>
  ${yuzDugme(cepheVar, kulpOzet())}
  <details ${el.detay ? 'open' : ''}><summary>Fiyat nasıl oluşuyor?</summary><dl class="kalem">${kalemHtml(f)}</dl><p class="soluk kucuk">Montaj dahildir. Fiyat yerinde ölçüden sonra kesinleşir.</p></details>
  <button class="metin" id="t-sifir">Bu mobilyayı baştan başlat</button></section>`;
  if (ok) $(ok)?.focus({ preventScroll: true });
}
function baglan() {
  const f = $('.tas-form');
  f.addEventListener('input', e => {
    const t = e.target, id = t.id;
    if (/^t-[gyd]$/.test(id) || id === 't-kose') { const a = id.slice(2); kaydet(a); p[a] = +t.value; sinirla(); const n = $('#n-' + a); if (n) n.value = p[a] / 10; else t.nextElementSibling.textContent = cm(p[a]) + ' cm'; hafif(); }
    else if (id === 't-yazi') { kaydet('yazi'); yaziKisa(t.value); }
  });
  f.addEventListener('change', e => {
    const t = e.target, id = t.id;
    if (t.name === 't-tip') { kaydet(); p = turOku(t.value) || structuredClone(ORNEKLER[t.value]); hepsi(true); $('[name=t-tip]:checked')?.focus({ preventScroll: true }); } // o türde son yapılan tasarım geri gelir
    else if (/^n-/.test(id)) { // form yeniden çizilmez; aksi halde aynı anda tıklanan düğme kaybolur
      const a = id.slice(2), n = p.sutun + '-' + p.sira; if (!(+t.value > 0)) { t.value = p[a] / 10; return; } kaydet(); p[a] = t.value * 10; sinirla(); t.value = p[a] / 10; $('#t-' + a).value = p[a];
      if (p.sutun + '-' + p.sira !== n) hepsi(); else { hafif(); k = kur(p); sakla(); }
    } else if (id === 't-yazi') { sonAlan = ''; taslakYaz(p); gecmisDugme(); }
    else if (t.type === 'radio') { degis(q => t.name === 't-kulp' ? kulpSec(t.value) : q[t.name.slice(2)] = t.value); if (t.name === 't-acilim') acGoster(); }
    else if (t.type === 'range') { sonAlan = ''; hepsi(); }
  });
  f.addEventListener('focusin', e => { if (e.target.id === 't-yazi') bak(ilkYazi()?.yuzey || (p.y > 1100 ? 'sag' : 'ust')); }); // yazının kazınacağı yüzeyi göster
  f.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sigdir) desenlerSigdir();
    else if (b.dataset.adim) degis(q => q[b.dataset.adim] += +b.dataset.y);
    else if (b.dataset.h) hucreCevir(b.dataset.h);
    else if (b.dataset.yuzac) yuzAc(b.dataset.yuzac);
    else if (b.id === 't-geri') geri(); else if (b.id === 't-ileri') ileriAl();
    else if (b.id === 't-cevir') { surumSec('serbest', serbesteCevir(p)); $('[data-surum=serbest]').focus(); scrollTo(0, 0); serbest.not(p.tip === 'sdolap' ? 'Serbest tasarımda her sütun ayrı bir modül olur. Yan paneller iki kat olduğu ve modüller birleştirildiği için fiyat yükselebilir.' : 'Masa dört kare ayakla açıldı. Ayak modelini aşağıdan değiştirebilirsiniz.'); }
    else if (b.id === 't-sifir') { kaydet(); p = structuredClone(ORNEKLER[p.tip]); hepsi(true); }
  });
  f.addEventListener('toggle', e => el.detay = e.target.open, true);
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && ['z', 'y'].includes(e.key.toLowerCase()) && document.body.dataset.gor === 'tasarla' && e.target.type !== 'text' && e.target.type !== 'number' && !document.querySelector('dialog[open]')) { e.preventDefault(); e.shiftKey || e.key.toLowerCase() === 'y' ? ileriAl() : geri(); } });
}
// Boşa düşen veya taşan desenler formda söylenir, tek düğmeyle yerine alınır
const uyariHtml = () => { const l = desenUyari(p, k); return l.length ? `${l.map(t => `<p class="not">${kac(t)}</p>`).join('')}<button type="button" class="btn bos" data-sigdir="1">Desenleri yüzeye sığdır</button>` : ''; };
const kac = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function desenlerSigdir() { kaydet(); desenSigdir(p); hepsi(); }
function hucreCevir(h) {
  if (yuzde) return; // desen çizerken bölmeler değişmez
  if (serbestMi()) return serbest.bolmeCevir(h);
  degis(q => { const b = k.hucreler.find(x => x.k === h), t = ((q.hucre[h] || 0) + 1) % 3; q.hucre[h] = t === 2 && b.h > 900 ? 0 : t; }); } // Boy bölmeye çekmece yapılmaz

function ucGoster() { // telefonda çizim yerine 3B görünümü öne al
  if (serbestMi() && innerWidth < 900) { $('.tas').dataset.goz = 'uc'; gozYaz(); boyut(); }
}
function acGoster() { // seçilen açılış biçimini hareketle göster
  ucGoster();
  if (mod !== 'urun' || !Object.keys(k.gruplar).length) return;
  acik = 0; hedefAcik = 1; $('#t-ac').setAttribute('aria-pressed', true); $('#t-ac').textContent = 'Kapakları kapat'; oynat();
}
const acDugme = () => ($('#t-insan').hidden = mod === 'cizim', $('#t-ac').hidden = mod === 'cizim' || !Object.keys(k.gruplar).length);
let bekle = 0;
function hafif() { // Sürgü çekilirken kare başına bir kez yenile
  if (bekle) return; bekle = requestAnimationFrame(() => { bekle = 0; if (serbestMi()) olculeriYaz(p); model(); fiyatYaz(); });
}
function hepsi(yeniTip) { sinirla(); $('.tas').classList.toggle('yan', p.tip === 'sdolap'); $('.tas').classList.toggle('ayak-ozel', p.ayakBicim === 'ozel'); model(yeniTip); if (yuzde) { yuzey.ciz(); yuzey.form(); } else if (serbestMi()) { serbest.ciz(); serbest.form(); } else form(); fiyatYaz(); taslakYaz(p, surum); acDugme(); asamaYaz(); $('#t-ipucu').textContent = k.hucreler.length === 0 || yuzde ? 'Döndürmek için sürükleyin' : 'Döndürmek için sürükleyin, bölmeyi değiştirmek için dokunun'; }

function fiyatYaz() {
  const h = serbestMi() ? serbest.hata() : [];
  const f = fiyat(p); $('#t-fiyat').textContent = tl(f.toplam); $('#t-sip').disabled = $('#t-sepet').disabled = h.length > 0;
  kok.querySelectorAll('.kalem').forEach(e => e.innerHTML = kalemHtml(f)); const n = $('#t-not'); if (n && !serbestMi()) n.textContent = yedekNotu(k, p.acilim); if (serbestMi()) serbest.durum();
  for (const e of kok.querySelectorAll('.t-uyari')) { const u = uyariHtml(); if (e._u !== u) e.innerHTML = e._u = u; } gecmisDugme();
  $('#t-sure').textContent = h.length ? 'Önce uyarıyı giderin' : `Yaklaşık ${sureHafta(p)} haftada teslim`;
  $('#t-cizip').textContent = p.tip === 'smasa' ? 'Üstten görünüş. Kare araları 10 cm.' : 'Önden görünüş. Kare araları 10 cm.';
}

// --- 3B sahne ---
let oda, isik, vurgu, cizMat, dolgu, olcuCiz;
function sahne() {
  r = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.55;
  isik = new THREE.DirectionalLight('#fff4e4', 2.6); isik.position.set(-3, 4.5, 4); isik.castShadow = true; isik.shadow.mapSize.set(2048, 2048); isik.shadow.bias = -0.0004; isik.shadow.normalBias = 0.01; isik.shadow.radius = 9;
  Object.assign(isik.shadow.camera, { left: -2.6, right: 2.6, top: 2.8, bottom: -2, near: 1, far: 12 }); sc.add(isik);
  oda = odaKur(); sc.add(oda);
  vurgu = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#d9331f', transparent: true, opacity: 0.22, depthTest: false })); vurgu.visible = false; vurgu.renderOrder = 9; sc.add(vurgu);
  cizMat = new THREE.LineBasicMaterial({ color: '#dfe7ff', toneMapped: false }); dolgu = new THREE.MeshBasicMaterial({ color: '#1d3f9e', toneMapped: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
  olcuCiz = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#d9331f', toneMapped: false })); sc.add(olcuCiz);
  kon = new OrbitControls(cam, tuval); kon.enablePan = false; kon.minPolarAngle = 0.5; kon.maxPolarAngle = Math.PI / 2 - 0.02; kon.enableZoom = true; kon.addEventListener('change', ciz); kon.addEventListener('start', () => kay = false);
  tuval.style.touchAction = 'pan-y'; // telefonda sayfa dikey kayabilsin
  let bx, by; const isin = new THREE.Raycaster();
  const bul = e => { const b = tuval.getBoundingClientRect(); isin.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); return isin.intersectObjects(kutular)[0]?.object; };
  let parmak = 0;
  tuval.addEventListener('pointerdown', e => { parmak = e.isPrimary ? 1 : 2; bx = e.clientX; by = e.clientY; });
  tuval.addEventListener('pointerup', e => { if (!e.button && e.isPrimary && parmak === 1 && Math.hypot(e.clientX - bx, e.clientY - by) < 6) { const h = bul(e); if (h) hucreCevir(h.userData.k); } });
  tuval.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || yuzde) return; const h = bul(e); if (h !== secili) { secili = h; vurgu.visible = !!h; if (h) { vurgu.position.copy(h.position); vurgu.scale.copy(h.scale); } tuval.style.cursor = h ? 'pointer' : 'grab'; ciz(); } });
  tuval.addEventListener('pointerleave', () => { secili = null; vurgu.visible = false; ciz(); });
  tuval.addEventListener('keydown', e => { const a = { ArrowLeft: -0.15, ArrowRight: 0.15 }[e.key]; if (a) { e.preventDefault(); const v = cam.position.clone().sub(kon.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); cam.position.copy(kon.target).add(v); kon.update(); ciz(); } });
  new ResizeObserver(boyut).observe($('.tas-gor')); baglan();
}
function boyut() {
  const b = $('.tas-gor').getBoundingClientRect(); if (!b.width || !b.height) return;
  r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.updateProjectionMatrix(); if (p) kadraj(); ciz();
}
let sonKadraj = '';
function kadraj(sifirla) { // Mobilyayı ekrana sığdır, bakış açısını koru
  const g = p.g / 1000, y = p.y / 1000, d = p.d / 1000, yon = sifirla ? new THREE.Vector3(0.5, 0.28, 1) : cam.position.clone().sub(kon.target); yon.normalize();
  const t = Math.tan(cam.fov * Math.PI / 360), dar = innerWidth < 900, en = g * 0.9 + d * 0.6 + (insan ? 1.7 : 0.42), boy = (Math.max(y, insan ? 1.75 : 0) + d * 0.35 + 0.42) * (dar ? 1.22 : 1); // darda üstteki düğmelere pay
  const u = Math.max(boy / 2 / t, en / 2 / t / cam.aspect) * (insan ? 1 : yakin) + d / 2;
  kon.target.set(0, y / 2 - 0.02 + (dar ? boy * 0.07 : 0), 0); cam.position.copy(kon.target).addScaledVector(yon, u); kon.minDistance = u * 0.5; kon.maxDistance = u * 1.5; kon.update();
}
function model(yeniTip) {
  k = kur(p);
  if (grup) { desenSil(grup); temizle(grup); } if (cizgi) temizle(cizgi); kutular.forEach(temizle); kutular = [];
  grup = mobilyaKur(p, k); sc.add(grup); cizgi = null;
  const teknik = mod === 'cizim'; oda.visible = !teknik; oda.userData.yerlestir(p, insan);
  if (teknik) {
    grup.traverse(o => { if (o.isMesh) o.material = dolgu; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(cizgiKur(k), 3)); cizgi = new THREE.LineSegments(g, cizMat); sc.add(cizgi);
  }
  for (const h of k.hucreler) { const m = new THREE.Mesh(vurgu.geometry, new THREE.MeshBasicMaterial({ visible: false })); m.position.set(h.x / 1000, h.y / 1000, (h.z || 0) / 1000 + 0.004); m.scale.set(h.w / 1000, h.h / 1000, (h.d || p.d) / 1000); m.userData = h; m.updateMatrixWorld(); sc.add(m); kutular.push(m); }
  vurgu.visible = false; secili = null;
  desenKur(p, k, grup, teknik);
  olcuCiz.material.color.set(teknik ? '#ffffff' : '#d9331f');
  if (!teknik) Object.values(grup.userData.hareketli).forEach(g => grupAc(g, acik));
  const a = [p.g, p.y, p.d].join(); if (yeniTip || a !== sonKadraj) { kadraj(yeniTip); sonKadraj = a; }
  olcuYaz(); ciz();
}
let uclar = [];
function olcuYaz() {
  const g = p.g / 2000, y = p.y / 1000, d = p.d / 2000, f = 0.11, V = (...a) => new THREE.Vector3(...a);
  uclar = [[V(-g, 0, d + f), V(g, 0, d + f)], [V(-g - f, 0, d), V(-g - f, y, d)], [V(g + f, 0, d), V(g + f, 0, -d)]];
  const n = [], c = 0.025, ek = [V(0, 0, c), V(c, 0, 0), V(c, 0, 0)];
  uclar.forEach(([a, b], i) => { n.push(a, b); for (const q of [a, b]) n.push(q.clone().add(ek[i]), q.clone().sub(ek[i])); });
  olcuCiz.geometry.dispose(); olcuCiz.geometry = new THREE.BufferGeometry().setFromPoints(n);
  [p.g, p.y, p.d].forEach((v, i) => el.olcu[i].textContent = cm(v));
}
function ciz() {
  if (istek) return;
  istek = requestAnimationFrame(() => {
    istek = 0; if (kok.closest('[hidden]') || !tuval.clientWidth) return; r.render(sc, cam);
    const w = tuval.clientWidth, h = tuval.clientHeight;
    uclar.forEach(([a, b], i) => { const v = a.clone().add(b).multiplyScalar(0.5).project(cam); el.olcu[i].style.transform = `translate(${Math.round((v.x + 1) / 2 * w)}px,${Math.round((1 - v.y) / 2 * h)}px) translate(-50%,-50%)`; });
  });
}
let sonT = 0, oynuyor = 0;
function oynat() {
  const no = ++oynuyor; // yeni hareket eskisini durdurur
  if (azHareket.matches) acik = hedefAcik; sonT = performance.now();
  const f = t => { if (no !== oynuyor) return; const dt = Math.min(0.05, (t - sonT) / 1000); sonT = t; acik += Math.sign(hedefAcik - acik) * Math.min(Math.abs(hedefAcik - acik), dt * 1.8); const e = acik * acik * (3 - 2 * acik); if (mod === 'urun') Object.values(grup.userData.hareketli).forEach(g => grupAc(g, e)); ciz(); if (acik !== hedefAcik) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
