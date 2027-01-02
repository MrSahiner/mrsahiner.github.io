// "Tasarımlarım" pencereleri: kaydet ve liste. Saklama liste.js'tedir.
import * as L from './liste.js';
import { tipAdi, fiyat, tl, olcu, TIPLER } from './mobilya.js';
import { onResim, resimEni } from './resim.js';

const kac = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tarih = s => new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

// o: { dl, pencere(html, genis), plBas(baslik) }
export function tasarimlarimKur({ dl, pencere, plBas }) {
  const $ = s => dl.querySelector(s), $$ = s => [...dl.querySelectorAll(s)];
  let bag, secili = [], silinen = null, gorunum = ''; // gorunum: açık olan pencere ('liste' veya 'kiyas')
  dl.addEventListener('close', () => { gorunum = ''; });

  // bag: { p, id (açık kayıt), yazildi(id, mesaj), ac(kayit) }
  function kaydet(b) {
    const acikKayit = L.kayitlar().find(k => k.id === b.id), sayi = L.kayitlar().length;
    let n = sayi + 1; while (L.kayitlar().some(k => k.ad === `${tipAdi(b.p)} ${n}`)) n++;
    gorunum = '';
    pencere(`<form novalidate>${plBas('Tasarımı kaydet')}
    <div class="alan"><label for="ky-ad">Tasarımın adı</label><input id="ky-ad" maxlength="60" autocomplete="off" value="${kac(acikKayit?.ad ?? `${tipAdi(b.p)} ${n}`)}" aria-describedby="ky-ad-hata"></div>
    <p class="hata" id="ky-ad-hata" role="alert"></p>
    ${acikKayit ? `<p class="kucuk">Açık kayıt: <b>${kac(acikKayit.ad)}</b></p><div class="dugmeler"><button class="btn">Üstüne yaz</button><button type="button" class="btn bos" id="ky-yeni">Yeni olarak kaydet</button></div>` : '<div class="dugmeler"><button class="btn">Kaydet</button></div>'}
    <p class="soluk kucuk">Kayıtlar yalnızca bu tarayıcıda durur.</p></form>`);
    const yap = ustune => {
      const ad = $('#ky-ad').value, r = ustune ? L.kayitDegistir(acikKayit.id, { ad, tasarim: b.p }) : L.kayitEkle(ad, b.p);
      if (r.hata) { $('#ky-ad-hata').textContent = r.hata; return; }
      dl.close(); b.yazildi(r.kayit.id, `“${r.kayit.ad}” ${ustune ? 'güncellendi' : 'Tasarımlarım’a kaydedildi'}.`);
    };
    $('form').onsubmit = e => { e.preventDefault(); yap(!!acikKayit); };
    if (acikKayit) $('#ky-yeni').onclick = () => yap(false);
    $('#ky-ad').select();
  }

  const satir = k => {
    const p = k.tasarim, ad = kac(k.ad), d = (is, yazi, sinif = 'btn bos') => `<button type="button" class="${sinif}" data-is="${is}" aria-label="${yazi}: ${ad}">${yazi}</button>`;
    return `<li data-id="${kac(k.id)}"><div class="kayit-resim">${onResim(p)}</div>
    <div class="kayit-bilgi"><h3>${ad}</h3><p>${kac(tipAdi(p))}, ${TIPLER[p.tip] ? 'hazır model' : 'serbest tasarım'}</p><p>${olcu(p)}</p><p><strong>${tl(fiyat(p).toplam)}</strong></p>
    <p class="soluk kucuk">${k.tarih.degisme === k.tarih.olusma ? `Oluşturuldu: ${tarih(k.tarih.olusma)}` : `Değiştirildi: ${tarih(k.tarih.degisme)}`}</p></div>
    <div class="kayit-dugmeler">${d('ac', 'Aç', 'btn')}${d('adla', 'Yeniden adlandır')}${d('kopya', 'Kopyala')}${d('sil', 'Sil')}
    <label class="kayit-sec"><input type="checkbox" data-sec ${secili.includes(k.id) ? 'checked' : ''} aria-label="Karşılaştırmaya seç: ${ad}"> Karşılaştır</label></div></li>`;
  };
  // odak: yeniden çizimden sonra odaklanacak öğe
  function listeCiz(mesaj = '', odak) {
    const l = L.kayitlar().sort((a, b) => Date.parse(b.tarih.degisme) - Date.parse(a.tarih.degisme)), kaydirma = dl.scrollTop;
    secili = secili.filter(id => l.some(k => k.id === id));
    gorunum = 'liste';
    pencere(`<div class="tamam">${plBas('Tasarımlarım')}
    <p class="soluk kucuk">${l.length} / ${L.SINIR} kayıt. Kayıtlar yalnızca bu tarayıcıda durur; tarayıcı verisi silinirse kaybolur, başka cihazda görünmez.</p>
    <div class="kayit-durum"><p class="kucuk" role="status" id="ky-durum"></p>${silinen ? '<button type="button" class="btn bos" id="ky-gerial">Silmeyi geri al</button>' : ''}</div>
    ${l.length ? `<ul class="kayit-liste">${l.map(satir).join('')}</ul>
    <div class="kayit-alt"><button type="button" class="btn" id="ky-kiyas"></button></div>` : '<p>Henüz kayıtlı tasarım yok. Tasarım aracındaki “Kaydet” düğmesini kullanın.</p>'}</div>`, true);
    dl.scrollTop = kaydirma;
    setTimeout(() => { const e = $('#ky-durum'); if (e) e.textContent = mesaj; }, 30); // duyuru, bölge sayfaya girdikten sonra yazılır
    if (silinen) $('#ky-gerial').onclick = () => { const r = L.kayitGeriKoy(silinen); if (r.hata) return listeCiz(r.hata, '#ky-gerial'); const id = silinen.id; silinen = null; listeCiz('Kayıt geri getirildi.', `[data-id="${id}"] [data-is=ac]`); };
    $$('.kayit-liste li').forEach(li => {
      const id = li.dataset.id, k = l.find(q => q.id === id), dugme = is => li.querySelector(`[data-is=${is}]`);
      dugme('ac').onclick = () => { dl.close(); bag.ac(k); };
      dugme('kopya').onclick = () => { const r = L.kayitKopyala(id); listeCiz(r.hata || `“${r.kayit.ad}” oluşturuldu.`, `[data-id="${r.kayit?.id ?? id}"] [data-is=${r.hata ? 'kopya' : 'ac'}]`); };
      dugme('adla').onclick = () => adlandir(li, k);
      const sil = dugme('sil');
      sil.onclick = () => {
        if (!sil.dataset.onay) { sil.dataset.onay = 1; sil.textContent = 'Silmeyi onayla'; sil.setAttribute('aria-label', `Silmeyi onayla: ${k.ad}`); sil.onblur = () => { delete sil.dataset.onay; sil.textContent = 'Sil'; sil.setAttribute('aria-label', `Sil: ${k.ad}`); }; return; }
        const r = L.kayitSil(id); if (r.hata) return listeCiz(r.hata);
        silinen = r.kayit; listeCiz(`“${k.ad}” silindi.`, '#ky-gerial');
      };
      li.querySelector('[data-sec]').onchange = e => { secili = e.target.checked ? [...secili, id] : secili.filter(q => q !== id); secimYaz(); };
    });
    if (l.length) { secimYaz(); $('#ky-kiyas').onclick = kiyasCiz; }
    if (odak) $(odak)?.focus();
  }
  // İki tasarım yan yana; önden resimler aynı ölçekte çizilir
  function kiyasCiz() {
    const l = L.kayitlar(), [a, b] = secili.map(id => l.find(k => k.id === id));
    if (!a || !b) return listeCiz('Karşılaştırılan kayıtlardan biri artık yok.');
    const ikili = [a, b], G = Math.max(...ikili.map(k => resimEni(k.tasarim))) + 8, Y = Math.max(...ikili.map(k => k.tasarim.y)) + 8;
    const resim = k => `<div class="kiyas-resim" style="max-width:${Math.round(300 * G / Y)}px;aspect-ratio:${G}/${Y}">${onResim(k.tasarim).replace('<svg ', `<svg style="width:${((resimEni(k.tasarim) + 8) / G * 100).toFixed(2)}%" `)}</div>`;
    const tr = (ad, h, sinif = '') => `<tr role="row"${sinif && ` class="${sinif}"`}><th role="rowheader" scope="row">${ad}</th>${h.map(v => `<td role="cell">${v}</td>`).join('')}</tr>`;
    const fark = L.fiyatFarki(a.tasarim, b.tasarim);
    gorunum = 'kiyas';
    pencere(`<div class="tamam">${plBas('Karşılaştırma')}
    <div class="dugmeler"><button type="button" class="btn bos" id="ky-don">Listeye dön</button></div>
    <p id="ky-fark"><strong>${fark}</strong></p>
    <table class="kiyas" role="table"><caption class="gizli">İki tasarımın yan yana karşılaştırması</caption>
    <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col"><span class="gizli">Özellik</span></th>${ikili.map((k, i) => `<th role="columnheader" scope="col">${i + 1}. ${kac(k.ad)}</th>`).join('')}</tr></thead>
    <tbody role="rowgroup">${tr('Önden görünüş', ikili.map(resim), 'kiyas-resimler')}
    ${L.karsilastir(a.tasarim, b.tasarim).map(s => tr(`${s.ad}${s.fark ? ' <b class="kiyas-im">≠ Farklı</b>' : ''}`, [kac(s.a), kac(s.b)], s.fark ? 'farkli' : '')).join('')}
    ${tr('<span class="gizli">Aç</span>', ikili.map((k, i) => `<button type="button" class="btn" data-ac="${i}" aria-label="Bunu aç: ${kac(k.ad)}">Bunu aç</button>`))}</tbody></table></div>`, true);
    dl.scrollTop = 0;
    $$('[data-ac]').forEach(d => d.onclick = () => { dl.close(); bag.ac(ikili[+d.dataset.ac]); });
    $('#ky-don').onclick = () => { listeCiz('', '#ky-kiyas'); };
    $('#siparis-bas').tabIndex = -1; $('#siparis-bas').focus();
  }
  function secimYaz() {
    const b = $('#ky-kiyas'); if (!b) return;
    b.disabled = secili.length !== 2; b.textContent = secili.length === 2 ? 'Seçilen iki tasarımı karşılaştır' : `Karşılaştırmak için iki tasarım seçin (${secili.length}/2)`;
    $$('[data-sec]').forEach(c => c.disabled = !c.checked && secili.length >= 2);
  }
  function adlandir(li, k) {
    const h = li.querySelector('h3'), f = document.createElement('form');
    f.className = 'kayit-ad-form'; f.noValidate = true;
    f.innerHTML = `<div class="alan"><label for="ky-yad">Yeni ad</label><input id="ky-yad" maxlength="60" autocomplete="off" value="${kac(k.ad)}"></div><p class="hata" role="alert"></p><div class="dugmeler"><button class="btn">Adı kaydet</button><button type="button" class="btn bos">Vazgeç</button></div>`;
    h.replaceWith(f); f.querySelector('input').select();
    const geri = `[data-id="${k.id}"] [data-is=adla]`;
    f.querySelector('[type=button]').onclick = () => listeCiz('', geri);
    f.onsubmit = e => { e.preventDefault(); const r = L.kayitDegistir(k.id, { ad: f.querySelector('input').value }); if (r.hata) f.querySelector('.hata').textContent = r.hata; else listeCiz('Ad değiştirildi.', geri); };
  }
  addEventListener('storage', e => { // başka sekmede değişirse; ad yazılırken bozulmaz
    if (e.key !== null && e.key !== L.ANAHTAR || !dl.open || $('.kayit-ad-form')) return;
    if (gorunum === 'liste') listeCiz('Liste başka sekmede değişti.');
    else if (gorunum === 'kiyas') kiyasCiz();
  });
  return { kaydet, liste: b => { bag = b; secili = []; silinen = null; listeCiz(); $('#siparis-bas').tabIndex = -1; $('#siparis-bas').focus(); } };
}
