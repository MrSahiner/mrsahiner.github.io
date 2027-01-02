// Müşteri yorumu: takip sayfasındaki form ve ana sayfadaki bölüm
import { siparisler, yorumYaz } from './depo.js';
import { kisaAd, yayindakiYorumlar, yildiz } from './guven.js';

const kac = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const puanHtml = n => `<span class="yorum-puan" role="img" aria-label="5 üzerinden ${n} puan">${yildiz(n)}</span>`;

// Onaylı yorum yoksa bölüm hiç görünmez
export function anaYorumlar(kok) {
  if (!kok) return;
  const l = yayindakiYorumlar(siparisler());
  kok.hidden = !l.length;
  kok.innerHTML = l.length ? `<div class="orta"><h2>Müşterilerimizin yorumları</h2><ul>${l.map(y => `<li>${y.foto ? `<img src="${kac(y.foto)}" alt="${kac(y.ad)} tarafından eklenen fotoğraf" loading="lazy">` : ''}${puanHtml(y.puan)}<p>${kac(y.metin)}</p><b>${kac(y.ad)}</b></li>`).join('')}</ul></div>` : '';
}

// y: { alanHtml, onayHtml, hataYaz, kucult, kayitHatasi }
export function yorumBolumu(kok, s, y) {
  if (s.durum !== 4 || s.musteri.ad === 'Silindi') return;
  const bolum = document.createElement('section'); bolum.className = 'yorum-bolum'; bolum.setAttribute('aria-labelledby', 'yorum-bas');
  kok.append(bolum);
  const goster = (v, odakla) => {
    bolum.innerHTML = `<h3 id="yorum-bas" tabindex="-1">Yorumunuz alındı</h3>${puanHtml(v.puan)}<p class="yorum-metni">${kac(v.metin)}</p><p class="soluk kucuk">${!v.izin ? 'Yayın izni vermediğiniz için yorumunuz sitede görünmez.' : v.onay === true ? 'Yorumunuz ana sayfada yayında.' : v.onay === false ? 'Yorumunuz şu an sitede görünmüyor.' : 'Atölye onaylarsa ana sayfada görünür.'}</p>`;
    if (odakla) bolum.querySelector('h3').focus();
  };
  if (s.yorum) return goster(s.yorum);
  bolum.innerHTML = `<h3 id="yorum-bas">Yorumunuzu yazın</h3><form id="yorum-form" novalidate>
  <fieldset class="yorum-sec" id="y-puan" tabindex="-1" aria-describedby="y-puan-hata"><legend>Puanınız</legend><div>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="y-puan" value="${n}" aria-label="5 üzerinden ${n}"><span aria-hidden="true">${n} ★</span></label>`).join('')}</div><span class="hata" id="y-puan-hata"></span></fieldset>
  <div class="alan"><label for="y-metin">Kısa yorumunuz</label><textarea id="y-metin" rows="3" maxlength="500" aria-describedby="y-metin-hata"></textarea><span class="hata" id="y-metin-hata"></span></div>
  <div class="alan"><label for="y-foto">Fotoğraf (isteğe bağlı)</label><input id="y-foto" type="file" accept="image/*" aria-describedby="y-foto-not y-foto-hata"><span class="soluk kucuk" id="y-foto-not">Fotoğraf yorumla birlikte yayımlanabilir; yüzlerin ve kişisel eşyaların görünmemesine dikkat edin.</span><span class="hata" id="y-foto-hata" role="alert"></span></div>
  <div class="tk-onizleme" hidden><img alt="Eklediğiniz fotoğraf"><button type="button" class="metin">Fotoğrafı kaldır</button></div>
  ${y.alanHtml('y-ad', 'Görünecek adınız', 'text', 'off')}<p class="soluk kucuk">Yalnız ilk adınız ve soyadınızın baş harfi görünür.</p>
  <label class="onay"><input type="checkbox" id="y-izin"><span>Yorumumun (eklediysem fotoğrafımın) sitede yayımlanmasına izin veriyorum. İsteğe bağlıdır.</span></label>
  ${y.onayHtml('y-onay', 'Aydınlatma metnini okudum.')}
  <button class="btn">Yorumu gönder</button><p class="hata" id="y-genel" role="alert"></p></form>`;
  const $ = q => bolum.querySelector(q), form = $('form'), dosya = $('#y-foto'), onizle = $('.tk-onizleme'), hata = $('#y-foto-hata'), ad = $('#y-ad');
  ad.maxLength = 60; ad.value = kisaAd(s.musteri.ad); ad.onchange = () => { ad.value = kisaAd(ad.value); };
  let foto = null, is = Promise.resolve(), no = 0, gidiyor = false;
  const koy = v => { foto = v; onizle.hidden = !v; if (v) onizle.querySelector('img').src = v; };
  dosya.onchange = () => {
    const n = ++no, f = dosya.files[0]; koy(null); hata.textContent = '';
    is = !f ? Promise.resolve() : y.kucult(f).then(v => { if (n === no) koy(v); }, () => { if (n === no) { dosya.value = ''; hata.textContent = 'Bu dosya açılamadı. JPEG veya PNG bir görsel seçin ya da görsel eklemeden gönderin.'; } });
  };
  onizle.querySelector('button').onclick = () => { no++; is = Promise.resolve(); koy(null); dosya.value = ''; dosya.focus(); };
  form.onsubmit = async e => {
    e.preventDefault(); if (gidiyor) return;
    const v = q => $('#y-' + q).value.trim(), puan = +form.querySelector('[name=y-puan]:checked')?.value || 0;
    if (!y.hataYaz({ 'y-puan': !puan && '1 ile 5 arasında bir puan seçin.', 'y-metin': !v('metin') && 'Yorumunuzu kısaca yazın.', 'y-ad': !kisaAd(v('ad')) && 'Görünecek adınızı yazın.', 'y-onay': !$('#y-onay').checked && 'Aydınlatma metnini okuduğunuzu işaretleyin.' })) return;
    gidiyor = true; await is; gidiyor = false; // fotoğraf hâlâ küçültülüyorsa beklenir
    if (!form.isConnected) return;
    const r = yorumYaz(s.no, { puan, metin: v('metin'), ad: v('ad'), izin: $('#y-izin').checked, tarih: new Date().toISOString(), ...(foto && { foto }) });
    if (r.hata) { $('#y-genel').textContent = r.hata === 'yer' ? `Yorum kaydedilemedi. ${y.kayitHatasi}${foto ? ' Fotoğrafı kaldırıp yeniden deneyin.' : ''}` : r.hata; return; }
    goster(r.yorum, true);
  };
}
