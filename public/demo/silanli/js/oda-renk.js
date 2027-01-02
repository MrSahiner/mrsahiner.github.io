// "Oda rengi" penceresi: duvar ve zemin seçimi. Yalnız görünüşü değiştirir.
import { DUVARLAR, ZEMINLER, VARSAYILAN, odaOku, odaYaz } from './oda-bilgi.js';

export function renkAc(kok, degisti) {
  const dl = document.createElement('dialog'); dl.className = 'oda-pencere'; dl.setAttribute('aria-label', 'Oda rengi');
  let t = odaOku();
  dl.innerHTML = `<div class="tamam"><div class="dl-bas"><h2>Oda rengi</h2><button type="button" class="btn bos" data-kapat>Kapat</button></div>
  <fieldset><legend>Duvar</legend><div class="oda-sec">${DUVARLAR.map(([r, ad]) => `<label><input type="radio" name="oda-duvar" value="${r}"><i style="background:${r}"></i><span>${ad}</span></label>`).join('')}</div>
  <label class="oda-serbest">Başka renk <input type="color" id="oda-renk"></label></fieldset>
  <fieldset><legend>Zemin</legend><div class="oda-sec">${Object.entries(ZEMINLER).map(([v, z]) => `<label><input type="radio" name="oda-zemin" value="${v}"><i style="background:${z.gorunen}"></i><span>${z.ad}</span></label>`).join('')}</div></fieldset>
  <button type="button" class="btn bos" data-don>Varsayılana dön</button>
  <p class="soluk kucuk">Yalnız bu ekrandaki görünüşü değiştirir; fiyata ve siparişe girmez.</p></div>`;
  const isaretle = () => { dl.querySelectorAll('input[type=radio]').forEach(i => i.checked = i.value === (i.name === 'oda-duvar' ? t.duvar : t.zemin)); dl.querySelector('#oda-renk').value = t.duvar; };
  const sec = k => { t = odaYaz(k); degisti(t); isaretle(); };
  dl.addEventListener('change', e => { const i = e.target; sec(i.name === 'oda-zemin' ? { zemin: i.value } : { duvar: i.value }); });
  dl.querySelector('#oda-renk').addEventListener('input', e => { t = odaYaz({ duvar: e.target.value }); degisti(t); });
  dl.querySelector('[data-don]').onclick = () => sec(VARSAYILAN);
  dl.querySelector('[data-kapat]').onclick = () => { dl.close(); dl.remove(); }; // kapandı olayı gecikebilir, beklenmez
  dl.addEventListener('close', () => dl.remove());
  kok.append(dl); isaretle(); dl.showModal();
}
